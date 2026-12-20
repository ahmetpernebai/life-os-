// Schedule parsers: free-form text lines, CSV, and .ics (iCalendar)

import { toDateKey, uid } from './utils.js';

// Weekday mapping: 0 = Mon .. 6 = Sun
const DAY_TOKENS = {
  'пн': 0, 'пон': 0, 'понедельник': 0, 'mon': 0, 'mo': 0, 'monday': 0,
  'вт': 1, 'вторник': 1, 'tue': 1, 'tu': 1, 'tuesday': 1,
  'ср': 2, 'среда': 2, 'среду': 2, 'wed': 2, 'we': 2, 'wednesday': 2,
  'чт': 3, 'четверг': 3, 'thu': 3, 'th': 3, 'thursday': 3,
  'пт': 4, 'пятница': 4, 'пятницу': 4, 'fri': 4, 'fr': 4, 'friday': 4,
  'сб': 5, 'суббота': 5, 'субботу': 5, 'sat': 5, 'sa': 5, 'saturday': 5,
  'вс': 6, 'воскресенье': 6, 'sun': 6, 'su': 6, 'sunday': 6,
};

function detectKind(text = '') {
  const lower = text.toLowerCase();
  if (/перерыв|окно|зухр|джума|магриб|иша|фаджр|обед|ужин|спорт|трен|зал|йог|прогул|отдых|gym|rest/.test(lower)) return 'rest';
  if (/практик|лаб|prac|lab|аудирован|пробн|разбор|задач|трассир/.test(lower)) return 'practice';
  if (/семин|sem|listening|outline of china|китайский.*слуш/.test(lower)) return 'seminar';
  if (/лекц|lect|calculus|linear algebra|elementary chinese|computer science|programming|汉语|微积分|线性代数|计算机/.test(lower)) return 'lecture';
  if (/учёб|учеб|самоп|курс|study|exam|подгот|нед\.|старт|chinese|c \(/.test(lower)) return 'study';
  return 'personal';
}

function normTime(h, m) {
  const hh = String(Math.min(23, Math.max(0, Number(h)))).padStart(2, '0');
  const mm = String(Math.min(59, Math.max(0, Number(m || 0)))).padStart(2, '0');
  return `${hh}:${mm}`;
}

export function addMinutesToTime(hhmm, minutes = 90) {
  const [h, m] = hhmm.split(':').map(Number);
  const total = Math.min(23 * 60 + 59, h * 60 + m + minutes);
  return normTime(Math.floor(total / 60), total % 60);
}

/**
 * Parses pasted schedule lines. Supports examples like:
 *   Пн 09:00-10:30 Матанализ | Ауд. 214 | лекция
 *   Вт, 11:00–12:30, Английский язык, Zoom
 *   Ср 14:00 Программирование (практика)
 */
export function parseScheduleText(raw) {
  const lines = String(raw || '')
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l && !l.startsWith('#'));

  const weekly = [];
  const errors = [];

  lines.forEach((line, idx) => {
    // Support CSV or pipe or comma separated tail
    const normalized = line.replace(/[—–]/g, '-');
    const timeMatch = normalized.match(/(\d{1,2}):(\d{2})(?:\s*-\s*(\d{1,2}):(\d{2}))?/);
    if (!timeMatch) {
      errors.push(`Строка ${idx + 1}: не найдено время («${line.slice(0, 40)}»)`);
      return;
    }

    const prefix = normalized.slice(0, timeMatch.index).toLowerCase().replace(/[,;|]/g, ' ').trim();
    const dayWord = prefix.split(/\s+/).find((w) => Object.prototype.hasOwnProperty.call(DAY_TOKENS, w));
    if (dayWord === undefined) {
      errors.push(`Строка ${idx + 1}: не найден день недели («${line.slice(0, 40)}»)`);
      return;
    }

    const day = DAY_TOKENS[dayWord];
    const start = normTime(timeMatch[1], timeMatch[2]);
    const end = timeMatch[3] ? normTime(timeMatch[3], timeMatch[4]) : addMinutesToTime(start, 90);

    const rest = normalized.slice(timeMatch.index + timeMatch[0].length).replace(/^[,;|\s-]+/, '').trim();
    const parts = rest.split(/\s*[|;]\s*|\s*,\s*/).map((p) => p.trim()).filter(Boolean);

    const title = parts[0] || 'Занятие';
    let location = '';
    let kind = '';

    for (let i = 1; i < parts.length; i += 1) {
      const p = parts[i];
      if (/^(лекц|практик|лаб|семин|учёб|учеб|самоп|личн|отдых|спорт|lect|prac|lab|sem|study|personal|rest)/i.test(p)) {
        kind = detectKind(p);
      } else if (!location) {
        location = p;
      }
    }

    if (!kind) kind = detectKind(`${title} ${parts.slice(1).join(' ')}`);

    weekly.push({
      id: uid('cls'),
      day,
      start,
      end,
      title,
      location,
      kind,
    });
  });

  return { weekly, events: [], errors };
}

function parseIcsDate(val) {
  // Supports YYYYMMDD, YYYYMMDDTHHMMSS, YYYYMMDDTHHMMSSZ
  const clean = String(val || '').trim();
  const m = clean.match(/^(\d{4})(\d{2})(\d{2})(?:T(\d{2})(\d{2})(\d{2})?(Z)?)?/);
  if (!m) return null;
  const [, y, mo, d, h, mi, s, isUtc] = m;
  if (h !== undefined) {
    if (isUtc) {
      return { date: new Date(Date.UTC(+y, +mo - 1, +d, +h, +mi, +(s || 0))), allDay: false };
    }
    return { date: new Date(+y, +mo - 1, +d, +h, +mi, +(s || 0)), allDay: false };
  }
  return { date: new Date(+y, +mo - 1, +d), allDay: true };
}

function unescapeIcs(str = '') {
  return str
    .replace(/\\n/gi, ' ')
    .replace(/\\,/g, ',')
    .replace(/\\;/g, ';')
    .replace(/\\\\/g, '\\')
    .trim();
}

/**
 * Parses standard .ics iCalendar files (university timetables, Google/Apple Calendar exports).
 * Recurring FREQ=WEEKLY events go into weekly schedule; one-off events go into calendar events.
 */
export function parseIcsText(raw) {
  // Unfold RFC 5545 folded lines
  const unfolded = String(raw || '').replace(/\r?\n[ \t]/g, '');
  const lines = unfolded.split(/\r?\n/);

  const weekly = [];
  const events = [];
  const errors = [];

  let current = null;

  for (const line of lines) {
    if (line === 'BEGIN:VEVENT') {
      current = {};
      continue;
    }
    if (line === 'END:VEVENT') {
      if (current && current.summary && current.dtstart) {
        const startInfo = parseIcsDate(current.dtstart);
        const endInfo = current.dtend ? parseIcsDate(current.dtend) : null;
        if (!startInfo) {
          errors.push(`Пропущено событие с неверной датой: ${current.summary}`);
          current = null;
          continue;
        }
        const startStr = startInfo.allDay
          ? '09:00'
          : normTime(startInfo.date.getHours(), startInfo.date.getMinutes());
        const endStr = endInfo && !endInfo.allDay
          ? normTime(endInfo.date.getHours(), endInfo.date.getMinutes())
          : addMinutesToTime(startStr, startInfo.allDay ? 60 : 90);
        const title = unescapeIcs(current.summary);
        const location = unescapeIcs(current.location || '');
        const kind = detectKind(`${title} ${unescapeIcs(current.description || '')}`);

        if (current.rrule && /FREQ=WEEKLY/i.test(current.rrule)) {
          const byDayMatch = current.rrule.match(/BYDAY=([A-Z,]+)/i);
          if (byDayMatch) {
            const tokens = byDayMatch[1].split(',');
            tokens.forEach((tok) => {
              const idx = DAY_TOKENS[tok.toLowerCase().slice(-2)];
              if (idx !== undefined) {
                weekly.push({ id: uid('cls'), day: idx, start: startStr, end: endStr, title, location, kind });
              }
            });
          } else {
            const monDay = (startInfo.date.getDay() + 6) % 7;
            weekly.push({ id: uid('cls'), day: monDay, start: startStr, end: endStr, title, location, kind });
          }
        } else {
          events.push({
            id: uid('evt'),
            date: toDateKey(startInfo.date),
            start: startInfo.allDay ? '' : startStr,
            end: startInfo.allDay ? '' : endStr,
            title,
            location,
            kind,
          });
        }
      }
      current = null;
      continue;
    }

    if (!current) continue;
    const colonIdx = line.indexOf(':');
    if (colonIdx === -1) continue;
    const keyPart = line.slice(0, colonIdx).toUpperCase();
    const keyName = keyPart.split(';')[0];
    const value = line.slice(colonIdx + 1);

    if (keyName === 'SUMMARY') current.summary = value;
    else if (keyName === 'DTSTART') current.dtstart = value;
    else if (keyName === 'DTEND') current.dtend = value;
    else if (keyName === 'LOCATION') current.location = value;
    else if (keyName === 'DESCRIPTION') current.description = value;
    else if (keyName === 'RRULE') current.rrule = value;
  }

  return { weekly, events, errors };
}

export function parseJsonSchedule(raw) {
  const data = JSON.parse(raw);
  const weekly = Array.isArray(data.schedule)
    ? data.schedule
    : Array.isArray(data)
      ? data
      : [];
  const events = Array.isArray(data.events) ? data.events : [];
  return {
    weekly: weekly
      .filter((x) => x && x.title && x.start && x.day !== undefined)
      .map((x) => ({
        id: uid('cls'),
        day: Number(x.day) % 7,
        start: x.start,
        end: x.end || addMinutesToTime(x.start, 90),
        title: String(x.title),
        location: String(x.location || ''),
        kind: x.kind || detectKind(x.title),
      })),
    events: events
      .filter((e) => e && e.title && e.date)
      .map((e) => ({
        id: uid('evt'),
        date: String(e.date),
        start: String(e.start || ''),
        end: String(e.end || ''),
        title: String(e.title),
        location: String(e.location || ''),
        kind: e.kind || 'personal',
      })),
    errors: [],
  };
}
