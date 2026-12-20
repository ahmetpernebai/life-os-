// Today View: Main focus, Rule-of-3 tasks, focus timer, check-in, habits & scratchpad

import { icons } from '../icons.js';
import {
  commit,
  ensureDay,
  getDayAgenda,
  getHabitStreak,
  getScheduleKindLabel,
  getState,
  getTodayHabitStats,
  isHabitDone,
  toggleHabit,
} from '../store.js';
import { openMorningModal } from './morning.js';
import {
  escapeHtml,
  formatFullDateRu,
  formatTimer,
  getGreetingRu,
  pluralizeRu,
  toDateKey,
  uid,
} from '../utils.js';

function renderRing(pct, label) {
  const r = 17;
  const c = 2 * Math.PI * r;
  const offset = c - (pct / 100) * c;
  return `
    <div class="ring-wrap" aria-label="Прогресс ${pct}%">
      <svg viewBox="0 0 42 42" width="42" height="42">
        <circle cx="21" cy="21" r="${r}" fill="none" stroke="var(--surface-muted)" stroke-width="4" />
        <circle cx="21" cy="21" r="${r}" fill="none" stroke="var(--accent)" stroke-width="4"
          stroke-linecap="round" stroke-dasharray="${c.toFixed(2)}" stroke-dashoffset="${offset.toFixed(2)}"
          transform="rotate(-90 21 21)" style="transition: stroke-dashoffset 0.3s ease" />
      </svg>
      <div class="ring-label">${escapeHtml(label)}</div>
    </div>
  `;
}

export function renderToday(container, ctx) {
  const state = getState();
  const todayKey = toDateKey();
  const day = ensureDay(todayKey);
  const habitStats = getTodayHabitStats();
  const activeTasks = day.tasks.filter((t) => !t.done).length;
  const timer = ctx.timer;
  const agenda = getDayAgenda(todayKey);

  container.innerHTML = `
    <div class="view-enter">
      <header class="page-header">
        <div>
          <div class="page-eyebrow">${escapeHtml(formatFullDateRu(todayKey))}</div>
          <h1 class="page-title">${escapeHtml(getGreetingRu())}</h1>
          <p class="page-subtitle">Держи день простым: один главный фокус и до трёх ключевых дел.</p>
          ${day.intention?.trim() || day.sleepHours ? `
            <div class="today-pills">
              ${day.sleepHours ? `<span class="meta-pill">${icons.bed(13)} Сон: ${day.sleepHours} ч</span>` : ''}
              ${day.intention?.trim() ? `<span class="meta-pill accent">${icons.sparkles(12)} ${escapeHtml(day.intention)}</span>` : ''}
            </div>
          ` : ''}
        </div>
        <div style="display:flex; gap:8px; flex-wrap:wrap;">
          <button type="button" class="btn btn-secondary btn-sm" id="open-morning-btn">
            ${icons.sunrise(15)}
            ${day.morningDone ? 'Изменить настрой' : 'Утренний настрой'}
          </button>
          <button type="button" class="btn btn-secondary btn-sm" data-go-tab="review">
            ${icons.moon(15)}
            Вечерний разбор
          </button>
        </div>
      </header>

      ${!day.morningDone ? `
        <button type="button" class="morning-banner" id="morning-banner-btn">
          <div class="morning-banner-left">
            <span class="modal-accent-icon">${icons.sunrise(17)}</span>
            <div>
              <strong>Настрой день за 1 минуту</strong>
              <span>Отметь сон, энергию, намерение и перенеси незавершённые дела со вчера.</span>
            </div>
          </div>
          <span class="btn btn-primary btn-sm">Начать ${icons.arrowRight(13)}</span>
        </button>
      ` : ''}

      <div class="today-grid">
        <div class="today-col">
          <!-- Main Focus -->
          <section class="focus-hero ${day.focusDone && day.focus.trim() ? 'done' : ''}">
            <div class="focus-label">${icons.sparkles(13)} Главный фокус дня</div>
            <div class="focus-row">
              <button type="button" class="check-btn lg ${day.focusDone ? 'checked' : ''}" id="toggle-focus-btn"
                aria-label="Отметить главный фокус выполненным">
                ${icons.check(15)}
              </button>
              <textarea class="focus-input" id="focus-input" rows="2"
                placeholder="Что сделает этот день по-настоящему успешным?">${escapeHtml(day.focus)}</textarea>
            </div>
            <div class="focus-hint">
              <span>${day.focusDone && day.focus.trim() ? 'Отлично сделано — день уже удался.' : 'Если успеешь только это, день уже не зря.'}</span>
              <span id="focus-save-hint"></span>
            </div>
          </section>

          <!-- Focus Timer -->
          <section class="timer-card ${timer.running ? 'running' : ''}" id="timer-card">
            <div class="timer-display-wrap">
              <div class="timer-clock" id="timer-clock">${formatTimer(timer.remaining)}</div>
              <div class="timer-presets" role="group" aria-label="Длительность таймера">
                ${[25, 45, 5].map((m) => `
                  <button type="button" class="pill-btn ${timer.presetMin === m ? 'active' : ''}" data-timer-preset="${m}">
                    ${m} мин
                  </button>
                `).join('')}
              </div>
            </div>
            <div class="timer-controls">
              <button type="button" class="btn ${timer.running ? 'btn-secondary' : 'btn-primary'} btn-sm" id="timer-toggle-btn">
                ${timer.running ? icons.pause(13) : icons.play(13)}
                ${timer.running ? 'Пауза' : 'Старт'}
              </button>
              <button type="button" class="icon-btn sm" id="timer-reset-btn" title="Сбросить таймер" aria-label="Сбросить таймер">
                ${icons.rotateCcw(15)}
              </button>
            </div>
          </section>

          <!-- Rule of 3 Tasks -->
          <section class="card">
            <div class="card-header">
              <h2 class="card-title">${icons.listChecks(16)} Задачи дня</h2>
              <span class="card-meta">${activeTasks ? `${activeTasks} в работе` : 'Всё спокойно'}</span>
            </div>

            <div class="task-list" id="today-task-list">
              ${day.tasks.length === 0 ? `
                <div class="empty-state" style="padding: 16px 10px;">
                  Пока пусто. Добавь 1–3 конкретных дела на сегодня.
                </div>
              ` : day.tasks.map((task) => `
                <div class="task-item ${task.done ? 'done' : ''}">
                  <button type="button" class="check-btn ${task.done ? 'checked' : ''}" data-task-toggle="${task.id}" aria-label="Выполнить задачу">
                    ${icons.check(13)}
                  </button>
                  <span class="task-item-text">${escapeHtml(task.text)}</span>
                  <button type="button" class="icon-btn sm danger" data-task-del="${task.id}" title="Удалить" aria-label="Удалить задачу">
                    ${icons.trash(14)}
                  </button>
                </div>
              `).join('')}
            </div>

            <form class="inline-add" id="task-add-form">
              <input type="text" id="task-add-input" placeholder="Добавить задачу на сегодня..." autocomplete="off" />
              <button type="submit" class="btn btn-primary btn-sm">${icons.plus(14)} Добавить</button>
            </form>

            ${day.tasks.length > 3 ? `
              <div class="rule-note">
                ${icons.alert(14)}
                <span>Задач больше трёх — если тяжело, перенеси лишнее на потом.</span>
              </div>
            ` : ''}
          </section>
        </div>

        <div class="today-col">
          <!-- Today Schedule / Agenda -->
          <section class="card">
            <div class="card-header">
              <h2 class="card-title">${icons.calendar(16)} Сегодня по расписанию</h2>
              <button type="button" class="btn btn-ghost btn-sm" data-go-tab="calendar">Открыть</button>
            </div>
            ${agenda.length === 0 ? `
              <div class="empty-state" style="padding: 12px 6px;">
                Свободный день — пар и событий нет.
              </div>
            ` : `
              <div class="agenda-list compact">
                ${agenda.map((item) => `
                  <div class="agenda-item compact kind-${escapeHtml(item.kind || 'personal')}">
                    <div class="agenda-time">${item.start ? escapeHtml(item.start) : 'День'}</div>
                    <div class="agenda-content">
                      <div class="agenda-title">${escapeHtml(item.title)}</div>
                      <div class="agenda-meta">${escapeHtml(getScheduleKindLabel(item.kind))}${item.location ? ` · ${escapeHtml(item.location)}` : ''}</div>
                    </div>
                  </div>
                `).join('')}
              </div>
            `}
          </section>

          <!-- Energy & Mood Check-in -->
          <section class="card">
            <div class="card-header">
              <h2 class="card-title">${icons.activity(16)} Состояние сейчас</h2>
              <span class="card-meta">10 сек</span>
            </div>
            <div class="checkin-rows">
              <div class="checkin-row">
                <span class="checkin-label">Энергия</span>
                <div class="rating-dots" role="group" aria-label="Уровень энергии">
                  ${[1, 2, 3, 4, 5].map((n) => `
                    <button type="button" class="rating-btn ${day.energy === n ? 'active' : ''}" data-energy="${n}">${n}</button>
                  `).join('')}
                </div>
              </div>
              <div class="checkin-row">
                <span class="checkin-label">Настроение</span>
                <div class="rating-dots" role="group" aria-label="Настроение">
                  ${[1, 2, 3, 4, 5].map((n) => `
                    <button type="button" class="rating-btn amber ${day.mood === n ? 'active' : ''}" data-mood="${n}">${n}</button>
                  `).join('')}
                </div>
              </div>
            </div>
          </section>

          <!-- Today Habits -->
          <section class="card">
            <div class="card-header">
              <div>
                <h2 class="card-title">${icons.checkSquare(16)} Привычки сегодня</h2>
              </div>
              ${renderRing(habitStats.pct, `${habitStats.done}/${habitStats.total}`)}
            </div>

            ${state.habits.length === 0 ? `
              <div class="empty-state" style="padding: 14px 8px;">
                Нет привычек.
                <button type="button" class="btn btn-secondary btn-sm" style="margin-top: 8px;" data-go-tab="habits">Добавить</button>
              </div>
            ` : `
              <div class="task-list">
                ${state.habits.map((h) => {
                  const done = isHabitDone(h.id, todayKey);
                  const streak = getHabitStreak(h.id, todayKey);
                  return `
                    <button type="button" class="today-habit-item ${done ? 'done' : ''}" data-habit-toggle="${h.id}">
                      <span class="check-btn ${done ? 'checked' : ''}">${icons.check(13)}</span>
                      <span class="today-habit-name">${escapeHtml(h.title)}</span>
                      ${streak > 0 ? `<span class="today-habit-streak ${streak >= 3 ? 'hot' : ''}">${streak} ${pluralizeRu(streak, 'д', 'д', 'д')}</span>` : ''}
                    </button>
                  `;
                }).join('')}
              </div>
            `}
          </section>

          <!-- Quick Scratchpad / Parking Lot -->
          <section class="card">
            <div class="card-header">
              <h2 class="card-title">${icons.note(16)} Парковка мыслей</h2>
              <span class="card-meta" id="scratch-status"></span>
            </div>
            <textarea class="scratchpad" id="scratchpad-input"
              placeholder="Выгрузи сюда всё, что отвлекает от фокуса: идеи, заметки, мелочи...">${escapeHtml(day.scratchpad)}</textarea>
            <div class="scratchpad-footer">
              <span>Сохраняется автоматически</span>
              ${day.scratchpad.trim() ? `<button type="button" class="btn btn-ghost btn-sm" id="scratch-clear-btn">Очистить</button>` : ''}
            </div>
          </section>
        </div>
      </div>
    </div>
  `;

  // Morning modal triggers
  container.querySelector('#open-morning-btn')?.addEventListener('click', () => openMorningModal(ctx));
  container.querySelector('#morning-banner-btn')?.addEventListener('click', () => openMorningModal(ctx));

  // Navigation buttons
  container.querySelectorAll('[data-go-tab]').forEach((btn) => {
    btn.addEventListener('click', () => ctx.setTab(btn.dataset.goTab));
  });

  // Main focus input & toggle
  const focusInput = container.querySelector('#focus-input');
  const focusHero = container.querySelector('.focus-hero');
  const focusHint = container.querySelector('#focus-save-hint');

  const autoResize = (el) => {
    el.style.height = 'auto';
    el.style.height = `${Math.max(28, el.scrollHeight)}px`;
  };
  autoResize(focusInput);

  focusInput.addEventListener('input', () => {
    autoResize(focusInput);
    day.focus = focusInput.value;
    commit(false);
    focusHint.textContent = 'Сохранено';
  });

  container.querySelector('#toggle-focus-btn').addEventListener('click', () => {
    if (!day.focus.trim()) {
      focusInput.focus();
      ctx.toast('Сначала запиши главный фокус дня');
      return;
    }
    day.focusDone = !day.focusDone;
    focusHero.classList.toggle('done', day.focusDone);
    commit(true);
    if (day.focusDone) ctx.toast('Главный фокус закрыт');
  });

  // Timer controls
  container.querySelectorAll('[data-timer-preset]').forEach((btn) => {
    btn.addEventListener('click', () => ctx.setTimerPreset(Number(btn.dataset.timerPreset)));
  });
  container.querySelector('#timer-toggle-btn').addEventListener('click', () => ctx.toggleTimer());
  container.querySelector('#timer-reset-btn').addEventListener('click', () => ctx.resetTimer());

  // Tasks
  container.querySelectorAll('[data-task-toggle]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const task = day.tasks.find((t) => t.id === btn.dataset.taskToggle);
      if (task) {
        task.done = !task.done;
        commit(true);
      }
    });
  });

  container.querySelectorAll('[data-task-del]').forEach((btn) => {
    btn.addEventListener('click', () => {
      day.tasks = day.tasks.filter((t) => t.id !== btn.dataset.taskDel);
      commit(true);
    });
  });

  container.querySelector('#task-add-form').addEventListener('submit', (e) => {
    e.preventDefault();
    const input = container.querySelector('#task-add-input');
    const text = input.value.trim();
    if (!text) return;
    day.tasks.push({ id: uid('t'), text, done: false });
    commit(true);
    const nextInput = container.querySelector('#task-add-input');
    if (nextInput) nextInput.focus();
  });

  // Energy & Mood
  container.querySelectorAll('[data-energy]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const val = Number(btn.dataset.energy);
      day.energy = day.energy === val ? 0 : val;
      commit(true);
    });
  });

  container.querySelectorAll('[data-mood]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const val = Number(btn.dataset.mood);
      day.mood = day.mood === val ? 0 : val;
      commit(true);
    });
  });

  // Habits toggle
  container.querySelectorAll('[data-habit-toggle]').forEach((btn) => {
    btn.addEventListener('click', () => toggleHabit(btn.dataset.habitToggle, todayKey));
  });

  // Scratchpad
  const scratchInput = container.querySelector('#scratchpad-input');
  const scratchStatus = container.querySelector('#scratch-status');
  scratchInput.addEventListener('input', () => {
    day.scratchpad = scratchInput.value;
    commit(false);
    scratchStatus.textContent = 'Сохранено';
  });

  const clearBtn = container.querySelector('#scratch-clear-btn');
  if (clearBtn) {
    clearBtn.addEventListener('click', () => {
      day.scratchpad = '';
      commit(true);
    });
  }
}
