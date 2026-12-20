// Calendar & Weekly Schedule View: Recurring classes/study timetable + Monthly personal calendar + Importer

import { icons } from '../icons.js';
import { parseIcsText, parseJsonSchedule, parseScheduleText } from '../parsers.js';
import {
  SCHEDULE_KINDS,
  WEEKDAYS_FULL,
  WEEKDAYS_SHORT,
  commit,
  getDayAgenda,
  getScheduleHoursBreakdown,
  getScheduleKindLabel,
  getState,
  timeToMinutes,
} from '../store.js';
import {
  escapeHtml,
  formatFullDateRu,
  fromDateKey,
  getMonthLabel,
  toDateKey,
  uid,
} from '../utils.js';

let activeMode = 'week'; // 'week' | 'month'
let monthCursor = new Date();
monthCursor.setDate(1);
let selectedDateKey = toDateKey();

function getTodayMonDay() {
  return (new Date().getDay() + 6) % 7;
}

function isNowSlot(item) {
  const now = new Date();
  const curMin = now.getHours() * 60 + now.getMinutes();
  return Number(item.day) === getTodayMonDay()
    && curMin >= timeToMinutes(item.start)
    && curMin <= timeToMinutes(item.end);
}

function renderWeekSchedule(state) {
  const todayDay = getTodayMonDay();
  const breakdown = getScheduleHoursBreakdown();

  return `
    <div class="sched-summary-strip">
      <div class="sched-chip">
        <span>Всего пар и учёбы</span>
        <strong>${breakdown.studyHours.toFixed(1).replace('.0', '')} ч / нед</strong>
      </div>
      <div class="sched-chip">
        <span>Всего слотов</span>
        <strong>${(state.schedule || []).length}</strong>
      </div>
      ${breakdown.heaviestDayIdx >= 0 ? `
        <div class="sched-chip">
          <span>Самый плотный день</span>
          <strong>${WEEKDAYS_FULL[breakdown.heaviestDayIdx]} (${breakdown.maxHrs.toFixed(1).replace('.0', '')} ч)</strong>
        </div>
      ` : ''}
    </div>

    <div class="week-grid">
      ${WEEKDAYS_SHORT.map((shortLabel, dayIdx) => {
        const items = (state.schedule || [])
          .filter((c) => Number(c.day) === dayIdx)
          .sort((a, b) => timeToMinutes(a.start) - timeToMinutes(b.start));
        const isToday = dayIdx === todayDay;

        return `
          <div class="week-day-col ${isToday ? 'today' : ''}">
            <div class="week-day-head">
              <span class="week-day-name">${shortLabel}</span>
              ${isToday ? '<span class="today-dot-label">сегодня</span>' : `<span class="week-day-count">${items.length || '—'}</span>`}
            </div>
            <div class="week-day-body">
              ${items.length === 0 ? `
                <button type="button" class="week-empty-add" data-add-class-day="${dayIdx}">
                  ${icons.plus(13)} Добавить
                </button>
              ` : items.map((item) => {
                const live = isNowSlot(item);
                return `
                  <button type="button" class="sched-card kind-${escapeHtml(item.kind || 'personal')} ${live ? 'live' : ''}" data-edit-schedule="${item.id}">
                    <div class="sched-card-time">
                      <span>${escapeHtml(item.start)}–${escapeHtml(item.end)}</span>
                      ${live ? '<span class="live-pill">сейчас</span>' : ''}
                    </div>
                    <div class="sched-card-title">${escapeHtml(item.title)}</div>
                    <div class="sched-card-meta">
                      <span>${escapeHtml(getScheduleKindLabel(item.kind))}</span>
                      ${item.location ? `<span>· ${escapeHtml(item.location)}</span>` : ''}
                    </div>
                  </button>
                `;
              }).join('')}
              ${items.length > 0 ? `
                <button type="button" class="week-mini-add" data-add-class-day="${dayIdx}">
                  ${icons.plus(12)} Пара
                </button>
              ` : ''}
            </div>
          </div>
        `;
      }).join('')}
    </div>
  `;
}

function renderMonthCalendar(state) {
  const year = monthCursor.getFullYear();
  const month = monthCursor.getMonth();
  const monthKey = `${year}-${String(month + 1).padStart(2, '0')}`;
  const firstDay = new Date(year, month, 1);
  const startOffset = (firstDay.getDay() + 6) % 7; // Mon = 0
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const todayKey = toDateKey();

  const cells = [];
  for (let i = 0; i < startOffset; i += 1) {
    cells.push({ empty: true });
  }
  for (let d = 1; d <= daysInMonth; d += 1) {
    const dk = `${monthKey}-${String(d).padStart(2, '0')}`;
    const dt = new Date(year, month, d);
    const monDay = (dt.getDay() + 6) % 7;
    const hasEvent = (state.events || []).some((e) => e.date === dk);
    const hasClass = (state.schedule || []).some((c) => Number(c.day) === monDay);
    const hasReview = Boolean(state.reviews?.[dk]?.score);
    cells.push({ empty: false, d, dk, hasEvent, hasClass, hasReview });
  }

  const agenda = getDayAgenda(selectedDateKey);

  return `
    <div class="month-layout">
      <section class="card">
        <div class="card-header" style="margin-bottom: 16px;">
          <button type="button" class="icon-btn sm" id="cal-prev-month" aria-label="Предыдущий месяц">${icons.chevronLeft(17)}</button>
          <h2 class="card-title" style="font-size: 16px;">${escapeHtml(getMonthLabel(monthKey))}</h2>
          <button type="button" class="icon-btn sm" id="cal-next-month" aria-label="Следующий месяц">${icons.chevronRight(17)}</button>
        </div>

        <div class="month-weekdays">
          ${WEEKDAYS_SHORT.map((w) => `<span>${w}</span>`).join('')}
        </div>

        <div class="month-grid">
          ${cells.map((c) => {
            if (c.empty) return '<div class="month-cell empty"></div>';
            const isToday = c.dk === todayKey;
            const isSel = c.dk === selectedDateKey;
            return `
              <button type="button" class="month-cell ${isToday ? 'today' : ''} ${isSel ? 'selected' : ''}" data-cal-date="${c.dk}">
                <span class="month-cell-num">${c.d}</span>
                <span class="month-dots">
                  ${c.hasClass ? '<i class="dot dot-study"></i>' : ''}
                  ${c.hasEvent ? '<i class="dot dot-event"></i>' : ''}
                  ${c.hasReview ? '<i class="dot dot-review"></i>' : ''}
                </span>
              </button>
            `;
          }).join('')}
        </div>

        <div class="month-legend">
          <span><i class="dot dot-study"></i> Пары / расписание</span>
          <span><i class="dot dot-event"></i> Событие / дедлайн</span>
          <span><i class="dot dot-review"></i> Разбор дня</span>
        </div>
      </section>

      <section class="card">
        <div class="card-header">
          <div>
            <h2 class="card-title">${escapeHtml(formatFullDateRu(selectedDateKey))}</h2>
            <div class="card-meta" style="margin-top:2px;">План на день (${agenda.length})</div>
          </div>
          <button type="button" class="btn btn-primary btn-sm" id="add-event-for-date">
            ${icons.plus(14)} Событие
          </button>
        </div>

        ${agenda.length === 0 ? `
          <div class="empty-state" style="padding: 20px 10px;">
            <strong>Свободный день</strong>
            Ни пар, ни событий — можно выдохнуть или поставить личную задачу.
          </div>
        ` : `
          <div class="agenda-list">
            ${agenda.map((item) => `
              <div class="agenda-item kind-${escapeHtml(item.kind || 'personal')}">
                <div class="agenda-time">${item.start ? `${escapeHtml(item.start)}${item.end ? `–${escapeHtml(item.end)}` : ''}` : 'Весь день'}</div>
                <div class="agenda-content">
                  <div class="agenda-title">${escapeHtml(item.title)}</div>
                  <div class="agenda-meta">
                    ${escapeHtml(getScheduleKindLabel(item.kind))}
                    ${item.location ? ` · ${escapeHtml(item.location)}` : ''}
                    ${item.source === 'schedule' ? ' · каждую неделю' : ''}
                  </div>
                </div>
                <button type="button" class="icon-btn sm" data-edit-agenda="${item.source}:${item.id}" aria-label="Редактировать">
                  ${icons.edit(13)}
                </button>
              </div>
            `).join('')}
          </div>
        `}
      </section>
    </div>
  `;
}

function openItemModal({ mode, item, defaultDay, defaultDate }, ctx) {
  const state = getState();
  const isSchedule = mode === 'schedule';
  const isEdit = Boolean(item);

  const backdrop = document.createElement('div');
  backdrop.className = 'modal-backdrop';

  backdrop.innerHTML = `
    <div class="modal" role="dialog" aria-modal="true">
      <div class="modal-header">
        <h2>${isEdit ? 'Редактировать запись' : isSchedule ? 'Новая пара / слот недели' : 'Новое событие'}</h2>
        <button type="button" class="icon-btn" id="item-modal-close" aria-label="Закрыть">${icons.x(17)}</button>
      </div>
      <form class="modal-body" id="item-modal-form" style="gap: 14px;">
        <div class="form-field" style="margin:0;">
          <label class="field-label">Название</label>
          <input class="input" type="text" id="item-title" value="${escapeHtml(item?.title || '')}"
            placeholder="${isSchedule ? 'Например: Математический анализ' : 'Например: Контрольная работа'}" required />
        </div>

        <div class="morning-grid-2">
          ${isSchedule ? `
            <div class="form-field" style="margin:0;">
              <label class="field-label">День недели</label>
              <select class="select" id="item-day">
                ${WEEKDAYS_FULL.map((name, idx) => `
                  <option value="${idx}" ${(item ? Number(item.day) : defaultDay ?? getTodayMonDay()) === idx ? 'selected' : ''}>${name}</option>
                `).join('')}
              </select>
            </div>
          ` : `
            <div class="form-field" style="margin:0;">
              <label class="field-label">Дата</label>
              <input class="input" type="date" id="item-date" value="${escapeHtml(item?.date || defaultDate || toDateKey())}" required />
            </div>
          `}

          <div class="form-field" style="margin:0;">
            <label class="field-label">Тип</label>
            <select class="select" id="item-kind">
              ${SCHEDULE_KINDS.map((k) => `
                <option value="${k.id}" ${(item?.kind || (isSchedule ? 'lecture' : 'personal')) === k.id ? 'selected' : ''}>${k.label}</option>
              `).join('')}
            </select>
          </div>
        </div>

        <div class="morning-grid-2">
          <div class="form-field" style="margin:0;">
            <label class="field-label">Начало${isSchedule ? '' : ' (необяз.)'}</label>
            <input class="input" type="time" id="item-start" value="${escapeHtml(item?.start ?? (isSchedule ? '09:00' : ''))}" ${isSchedule ? 'required' : ''} />
          </div>
          <div class="form-field" style="margin:0;">
            <label class="field-label">Конец${isSchedule ? '' : ' (необяз.)'}</label>
            <input class="input" type="time" id="item-end" value="${escapeHtml(item?.end ?? (isSchedule ? '10:30' : ''))}" ${isSchedule ? 'required' : ''} />
          </div>
        </div>

        <div class="form-field" style="margin:0;">
          <label class="field-label">Аудитория / место / ссылка</label>
          <input class="input" type="text" id="item-location" value="${escapeHtml(item?.location || '')}" placeholder="Ауд. 214, Zoom, Библиотека..." />
        </div>

        <div class="modal-footer-actions" style="justify-content: ${isEdit ? 'space-between' : 'flex-end'};">
          ${isEdit ? `<button type="button" class="btn btn-danger btn-sm" id="item-delete-btn">${icons.trash(14)} Удалить</button>` : ''}
          <div style="display:flex; gap:8px;">
            <button type="button" class="btn btn-ghost" id="item-cancel-btn">Отмена</button>
            <button type="submit" class="btn btn-primary">${isEdit ? 'Сохранить' : 'Добавить'}</button>
          </div>
        </div>
      </form>
    </div>
  `;

  const close = () => {
    document.removeEventListener('keydown', onKey);
    backdrop.remove();
  };
  const onKey = (e) => {
    if (e.key === 'Escape') close();
  };
  document.addEventListener('keydown', onKey);

  backdrop.querySelector('#item-modal-close').addEventListener('click', close);
  backdrop.querySelector('#item-cancel-btn').addEventListener('click', close);
  backdrop.addEventListener('click', (e) => {
    if (e.target === backdrop) close();
  });

  backdrop.querySelector('#item-delete-btn')?.addEventListener('click', () => {
    if (isSchedule) state.schedule = state.schedule.filter((x) => x.id !== item.id);
    else state.events = state.events.filter((x) => x.id !== item.id);
    commit(true);
    close();
    ctx.toast('Удалено');
  });

  backdrop.querySelector('#item-modal-form').addEventListener('submit', (e) => {
    e.preventDefault();
    const title = backdrop.querySelector('#item-title').value.trim();
    if (!title) return;
    const kind = backdrop.querySelector('#item-kind').value;
    const start = backdrop.querySelector('#item-start').value;
    const end = backdrop.querySelector('#item-end').value;
    const location = backdrop.querySelector('#item-location').value.trim();

    if (isSchedule) {
      const day = Number(backdrop.querySelector('#item-day').value);
      if (isEdit) {
        Object.assign(item, { day, start, end, title, location, kind });
      } else {
        state.schedule.push({ id: uid('cls'), day, start, end, title, location, kind });
      }
    } else {
      const date = backdrop.querySelector('#item-date').value;
      if (isEdit) {
        Object.assign(item, { date, start, end, title, location, kind });
      } else {
        state.events.push({ id: uid('evt'), date, start, end, title, location, kind });
      }
      selectedDateKey = date;
      monthCursor = new Date(fromDateKey(date).getFullYear(), fromDateKey(date).getMonth(), 1);
    }

    commit(true);
    close();
    ctx.toast(isEdit ? 'Сохранено' : 'Добавлено в календарь');
  });

  document.body.appendChild(backdrop);
  backdrop.querySelector('#item-title').focus();
}

function openImportModal(ctx) {
  const state = getState();
  let parsed = { weekly: [], events: [], errors: [] };
  let replaceExisting = true;
  let clearArmed = false;

  const backdrop = document.createElement('div');
  backdrop.className = 'modal-backdrop';

  const exampleText = [
    'Пн 09:00-10:30 Матанализ | Ауд. 214 | лекция',
    'Пн 11:00-12:30 Английский | Каб. 112 | семинар',
    'Вт 10:00-11:30 Алгоритмы | Лаб. 308 | практика',
    'Ср 14:00-15:30 Самостоятельная учёба | Библиотека | учёба',
  ].join('\n');

  function updatePreview() {
    const previewEl = backdrop.querySelector('#import-preview');
    const saveBtn = backdrop.querySelector('#import-apply-btn');
    const total = parsed.weekly.length + parsed.events.length;
    saveBtn.disabled = total === 0;
    saveBtn.textContent = total > 0 ? `Импортировать (${total})` : 'Импортировать';

    if (total === 0 && parsed.errors.length === 0) {
      previewEl.innerHTML = `<div class="field-hint">Вставь строки расписания или выбери файл <code>.ics</code> / <code>.json</code> — здесь сразу появится предпросмотр.</div>`;
      return;
    }

    previewEl.innerHTML = `
      <div class="import-stats">
        Найдено: <strong>${parsed.weekly.length}</strong> пар недели, <strong>${parsed.events.length}</strong> событий
      </div>
      ${parsed.errors.length ? `<div class="import-errors">${parsed.errors.slice(0, 3).map((e) => escapeHtml(e)).join('<br/>')}</div>` : ''}
      ${parsed.weekly.length ? `
        <div class="import-preview-list">
          ${parsed.weekly.slice(0, 6).map((c) => `
            <div class="import-preview-row">
              <strong>${WEEKDAYS_SHORT[c.day]} ${escapeHtml(c.start)}–${escapeHtml(c.end)}</strong>
              <span>${escapeHtml(c.title)}</span>
            </div>
          `).join('')}
          ${parsed.weekly.length > 6 ? `<div class="field-hint">…и ещё ${parsed.weekly.length - 6}</div>` : ''}
        </div>
      ` : ''}
    `;
  }

  backdrop.innerHTML = `
    <div class="modal modal-lg" role="dialog" aria-modal="true">
      <div class="modal-header">
        <div>
          <h2>Загрузить своё расписание</h2>
          <div class="field-hint">Вставь списком текстом или загрузи .ics из университета / Google / Apple Calendar</div>
        </div>
        <button type="button" class="icon-btn" id="import-close" aria-label="Закрыть">${icons.x(17)}</button>
      </div>

      <div class="modal-body" style="gap: 14px;">
        <div style="display:flex; gap:8px; flex-wrap:wrap; align-items:center;">
          <label class="btn btn-secondary btn-sm" style="cursor:pointer;">
            ${icons.upload(14)} Загрузить файл (.ics / .json)
            <input type="file" id="import-file-input" accept=".ics,.json,text/calendar,application/json" hidden />
          </label>
          <button type="button" class="btn btn-ghost btn-sm" id="fill-example-btn">${icons.fileText(14)} Вставить пример</button>
        </div>

        <textarea class="textarea" id="import-textarea" rows="6" style="font-family:var(--font-mono); font-size:12.5px;"
          placeholder="По одной паре в строке:&#10;Пн 09:00-10:30 Матанализ | Ауд. 214 | лекция&#10;Вт 13:00-14:30 Программирование | Лаб. 302 | практика"></textarea>

        <label class="checkbox-line">
          <input type="checkbox" id="import-replace-chk" checked />
          <span>Заменить текущее расписание недели (снять галочку, чтобы добавить поверх)</span>
        </label>

        <div id="import-preview" class="import-preview-box"></div>

        <div class="modal-footer-actions" style="justify-content:space-between;">
          <button type="button" class="btn btn-danger btn-sm" id="import-clear-sched">
            ${icons.trash(13)} Очистить расписание
          </button>
          <div style="display:flex; gap:8px;">
            <button type="button" class="btn btn-ghost" id="import-cancel">Отмена</button>
            <button type="button" class="btn btn-primary" id="import-apply-btn" disabled>Импортировать</button>
          </div>
        </div>
      </div>
    </div>
  `;

  const close = () => {
    document.removeEventListener('keydown', onKey);
    backdrop.remove();
  };
  const onKey = (e) => {
    if (e.key === 'Escape') close();
  };
  document.addEventListener('keydown', onKey);

  backdrop.querySelector('#import-close').addEventListener('click', close);
  backdrop.querySelector('#import-cancel').addEventListener('click', close);
  backdrop.addEventListener('click', (e) => {
    if (e.target === backdrop) close();
  });

  const textarea = backdrop.querySelector('#import-textarea');
  textarea.addEventListener('input', () => {
    const val = textarea.value.trim();
    if (!val) {
      parsed = { weekly: [], events: [], errors: [] };
    } else if (val.includes('BEGIN:VCALENDAR')) {
      parsed = parseIcsText(val);
    } else {
      parsed = parseScheduleText(val);
    }
    updatePreview();
  });

  backdrop.querySelector('#fill-example-btn').addEventListener('click', () => {
    textarea.value = exampleText;
    parsed = parseScheduleText(exampleText);
    updatePreview();
  });

  backdrop.querySelector('#import-file-input').addEventListener('change', (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const content = String(reader.result || '');
      try {
        if (file.name.toLowerCase().endsWith('.ics') || content.includes('BEGIN:VCALENDAR')) {
          parsed = parseIcsText(content);
        } else if (file.name.toLowerCase().endsWith('.json')) {
          parsed = parseJsonSchedule(content);
        } else {
          parsed = parseScheduleText(content);
          textarea.value = content;
        }
        updatePreview();
        ctx.toast(`Файл «${file.name}» разобран`);
      } catch {
        ctx.toast('Не удалось разобрать файл');
      }
    };
    reader.readAsText(file);
  });

  backdrop.querySelector('#import-replace-chk').addEventListener('change', (e) => {
    replaceExisting = e.target.checked;
  });

  backdrop.querySelector('#import-clear-sched').addEventListener('click', (e) => {
    if (!clearArmed) {
      clearArmed = true;
      e.currentTarget.textContent = 'Точно очистить всё?';
      return;
    }
    state.schedule = [];
    commit(true);
    close();
    ctx.toast('Расписание очищено');
  });

  backdrop.querySelector('#import-apply-btn').addEventListener('click', () => {
    if (parsed.weekly.length > 0) {
      state.schedule = replaceExisting ? parsed.weekly : [...state.schedule, ...parsed.weekly];
    }
    if (parsed.events.length > 0) {
      state.events = [...state.events, ...parsed.events];
    }
    commit(true);
    close();
    ctx.toast(`Импортировано: ${parsed.weekly.length} пар, ${parsed.events.length} событий`);
  });

  document.body.appendChild(backdrop);
  updatePreview();
}

export function renderCalendar(container, ctx) {
  const state = getState();

  container.innerHTML = `
    <div class="view-enter">
      <header class="page-header">
        <div>
          <div class="page-eyebrow">${activeMode === 'week' ? 'Повторяющееся расписание' : 'Личный календарь'}</div>
          <h1 class="page-title">Календарь и учёба</h1>
          <p class="page-subtitle">Пары недели, самоподготовка и личные события в одном спокойном окне.</p>
        </div>

        <div style="display:flex; gap:8px; flex-wrap:wrap; align-items:center;">
          <button type="button" class="btn btn-secondary btn-sm" id="cal-import-btn">
            ${icons.upload(14)} Загрузить расписание
          </button>
          <button type="button" class="btn btn-primary btn-sm" id="cal-add-btn">
            ${icons.plus(14)} ${activeMode === 'week' ? 'Пара / слот' : 'Событие'}
          </button>
        </div>
      </header>

      <div style="margin-bottom: 18px;">
        <div class="segmented" role="tablist">
          <button type="button" role="tab" aria-selected="${activeMode === 'week'}"
            class="segmented-btn ${activeMode === 'week' ? 'active' : ''}" data-cal-mode="week">Неделя (пары)</button>
          <button type="button" role="tab" aria-selected="${activeMode === 'month'}"
            class="segmented-btn ${activeMode === 'month' ? 'active' : ''}" data-cal-mode="month">Месяц</button>
        </div>
      </div>

      ${activeMode === 'week' ? renderWeekSchedule(state) : renderMonthCalendar(state)}
    </div>
  `;

  container.querySelectorAll('[data-cal-mode]').forEach((btn) => {
    btn.addEventListener('click', () => {
      activeMode = btn.dataset.calMode;
      renderCalendar(container, ctx);
    });
  });

  container.querySelector('#cal-import-btn').addEventListener('click', () => openImportModal(ctx));

  container.querySelector('#cal-add-btn').addEventListener('click', () => {
    if (activeMode === 'week') openItemModal({ mode: 'schedule', defaultDay: getTodayMonDay() }, ctx);
    else openItemModal({ mode: 'event', defaultDate: selectedDateKey }, ctx);
  });

  // Week bindings
  container.querySelectorAll('[data-add-class-day]').forEach((btn) => {
    btn.addEventListener('click', () => {
      openItemModal({ mode: 'schedule', defaultDay: Number(btn.dataset.addClassDay) }, ctx);
    });
  });

  container.querySelectorAll('[data-edit-schedule]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const item = state.schedule.find((c) => c.id === btn.dataset.editSchedule);
      if (item) openItemModal({ mode: 'schedule', item }, ctx);
    });
  });

  // Month bindings
  container.querySelector('#cal-prev-month')?.addEventListener('click', () => {
    monthCursor = new Date(monthCursor.getFullYear(), monthCursor.getMonth() - 1, 1);
    renderCalendar(container, ctx);
  });
  container.querySelector('#cal-next-month')?.addEventListener('click', () => {
    monthCursor = new Date(monthCursor.getFullYear(), monthCursor.getMonth() + 1, 1);
    renderCalendar(container, ctx);
  });
  container.querySelectorAll('[data-cal-date]').forEach((btn) => {
    btn.addEventListener('click', () => {
      selectedDateKey = btn.dataset.calDate;
      renderCalendar(container, ctx);
    });
  });
  container.querySelector('#add-event-for-date')?.addEventListener('click', () => {
    openItemModal({ mode: 'event', defaultDate: selectedDateKey }, ctx);
  });
  container.querySelectorAll('[data-edit-agenda]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const [source, id] = btn.dataset.editAgenda.split(':');
      if (source === 'schedule') {
        const item = state.schedule.find((c) => c.id === id);
        if (item) openItemModal({ mode: 'schedule', item }, ctx);
      } else {
        const item = state.events.find((e) => e.id === id);
        if (item) openItemModal({ mode: 'event', item }, ctx);
      }
    });
  });
}
