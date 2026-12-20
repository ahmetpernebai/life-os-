// Utility helpers (local timezone safe dates, Russian formatting, sound chime)

const RU_MONTHS_GEN = [
  'января', 'февраля', 'марта', 'апреля', 'мая', 'июня',
  'июля', 'августа', 'сентября', 'октября', 'ноября', 'декабря',
];

const RU_MONTHS_NOM = [
  'Январь', 'Февраль', 'Март', 'Апрель', 'Май', 'Июнь',
  'Июль', 'Август', 'Сентябрь', 'Октябрь', 'Ноябрь', 'Декабрь',
];

const RU_WEEKDAYS = [
  'Воскресенье', 'Понедельник', 'Вторник', 'Среда',
  'Четверг', 'Пятница', 'Суббота',
];

const RU_WEEKDAYS_SHORT = ['Вс', 'Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб'];

export function toDateKey(date = new Date()) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function fromDateKey(key) {
  const [y, m, d] = key.split('-').map(Number);
  return new Date(y, m - 1, d);
}

export function addDays(key, delta) {
  const dt = fromDateKey(key);
  dt.setDate(dt.getDate() + delta);
  return toDateKey(dt);
}

export function getMonthKey(date = new Date()) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  return `${y}-${m}`;
}

export function getMonthLabel(monthKey) {
  const [y, m] = monthKey.split('-').map(Number);
  return `${RU_MONTHS_NOM[m - 1]} ${y}`;
}

export function getWeekInfo(date = new Date()) {
  const d = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  const dayNum = (d.getDay() + 6) % 7; // Mon = 0 .. Sun = 6
  const start = new Date(d);
  start.setDate(d.getDate() - dayNum);
  const end = new Date(start);
  end.setDate(start.getDate() + 6);

  // ISO week number for a clean stable key
  const isoDate = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()));
  const isoDay = isoDate.getUTCDay() || 7;
  isoDate.setUTCDate(isoDate.getUTCDate() + 4 - isoDay);
  const yearStart = new Date(Date.UTC(isoDate.getUTCFullYear(), 0, 1));
  const weekNo = Math.ceil(((isoDate - yearStart) / 86400000 + 1) / 7);
  const key = `${isoDate.getUTCFullYear()}-W${String(weekNo).padStart(2, '0')}`;

  const sameMonth = start.getMonth() === end.getMonth();
  const rangeLabel = sameMonth
    ? `${start.getDate()}–${end.getDate()} ${RU_MONTHS_GEN[end.getMonth()]}`
    : `${start.getDate()} ${RU_MONTHS_GEN[start.getMonth()]} – ${end.getDate()} ${RU_MONTHS_GEN[end.getMonth()]}`;

  return { key, rangeLabel, startKey: toDateKey(start), endKey: toDateKey(end) };
}

export function formatFullDateRu(key) {
  const d = fromDateKey(key);
  return `${RU_WEEKDAYS[d.getDay()]}, ${d.getDate()} ${RU_MONTHS_GEN[d.getMonth()]}`;
}

export function formatShortDateRu(key) {
  const today = toDateKey();
  if (key === today) return 'Сегодня';
  if (key === addDays(today, -1)) return 'Вчера';
  if (key === addDays(today, 1)) return 'Завтра';
  const d = fromDateKey(key);
  return `${d.getDate()} ${RU_MONTHS_GEN[d.getMonth()]}`;
}

export function getDayShortInfo(key) {
  const d = fromDateKey(key);
  return {
    weekday: RU_WEEKDAYS_SHORT[d.getDay()],
    day: d.getDate(),
  };
}

export function getGreetingRu(date = new Date()) {
  const h = date.getHours();
  if (h >= 5 && h < 12) return 'Доброе утро';
  if (h >= 12 && h < 18) return 'Добрый день';
  if (h >= 18 && h < 23) return 'Добрый вечер';
  return 'Спокойной ночи';
}

export function pluralizeRu(n, one, few, many) {
  const mod10 = Math.abs(n) % 10;
  const mod100 = Math.abs(n) % 100;
  if (mod10 === 1 && mod100 !== 11) return one;
  if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) return few;
  return many;
}

export function uid(prefix = 'id') {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
}

export function escapeHtml(str) {
  return String(str ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

export function formatTimer(seconds) {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export function playSoftChime() {
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const now = ctx.currentTime;
    const freqs = [523.25, 659.25];
    freqs.forEach((f, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(f, now + idx * 0.16);
      gain.gain.setValueAtTime(0.001, now + idx * 0.16);
      gain.gain.exponentialRampToValueAtTime(0.08, now + idx * 0.16 + 0.04);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + idx * 0.16 + 0.7);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + idx * 0.16);
      osc.stop(now + idx * 0.16 + 0.75);
    });
  } catch {
    // Ignore audio errors if blocked by browser autoplay policy
  }
}
