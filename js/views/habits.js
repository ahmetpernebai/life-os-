// Habits View: 14-day interactive matrix, streaks & quick habit management

import { icons } from '../icons.js';
import {
  HABIT_SLOTS,
  commit,
  getHabitRate,
  getHabitStreak,
  getState,
  getTodayHabitStats,
  isHabitDone,
  toggleHabit,
} from '../store.js';
import { addDays, escapeHtml, getDayShortInfo, toDateKey, uid } from '../utils.js';

export function renderHabits(container, ctx) {
  const state = getState();
  const todayKey = toDateKey();
  const days = [];
  for (let i = 13; i >= 0; i -= 1) {
    days.push(addDays(todayKey, -i));
  }

  const todayStats = getTodayHabitStats();
  const bestStreak = state.habits.reduce(
    (max, h) => Math.max(max, getHabitStreak(h.id, todayKey)),
    0,
  );

  // 7-day completion rate across all habits
  let weekDone = 0;
  const weekTotal = state.habits.length * 7;
  if (weekTotal > 0) {
    for (let i = 0; i < 7; i += 1) {
      const k = addDays(todayKey, -i);
      state.habits.forEach((h) => {
        if (isHabitDone(h.id, k)) weekDone += 1;
      });
    }
  }
  const weekPct = weekTotal ? Math.round((weekDone / weekTotal) * 100) : 0;

  container.innerHTML = `
    <div class="view-enter">
      <header class="page-header">
        <div>
          <div class="page-eyebrow">Последние 14 дней</div>
          <h1 class="page-title">Привычки</h1>
          <p class="page-subtitle">Маленькие регулярные действия. Кликни любую клетку, чтобы отметить день.</p>
        </div>
      </header>

      <div class="stats-row">
        <div class="stat-card">
          <div class="stat-label">Сегодня</div>
          <div class="stat-value">${todayStats.done}/${todayStats.total}</div>
        </div>
        <div class="stat-card">
          <div class="stat-label">За 7 дней</div>
          <div class="stat-value">${weekPct}%</div>
        </div>
        <div class="stat-card">
          <div class="stat-label">Лучшая серия</div>
          <div class="stat-value">${bestStreak} д</div>
        </div>
      </div>

      <section class="card">
        ${state.habits.length === 0 ? `
          <div class="empty-state">
            <strong>Пока нет ни одной привычки</strong>
            Начни с 2–3 простых привычек, которые легко делать каждый день.
          </div>
        ` : `
          <div class="habit-matrix-wrap">
            <table class="habit-matrix">
              <thead>
                <tr>
                  <th class="habit-col-name">Привычка</th>
                  ${days.map((dk) => {
                    const info = getDayShortInfo(dk);
                    const isToday = dk === todayKey;
                    return `
                      <th class="${isToday ? 'today-col' : ''}">
                        <span>${info.weekday}</span>
                        <span class="th-day-num ${isToday ? 'today' : ''}">${info.day}</span>
                      </th>
                    `;
                  }).join('')}
                  <th>Серия</th>
                  <th>14 д</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                ${state.habits.map((h) => {
                  const streak = getHabitStreak(h.id, todayKey);
                  const rate = getHabitRate(h.id, 14, todayKey);
                  return `
                    <tr class="habit-row">
                      <td>
                        <div class="habit-name-cell">
                          <span class="habit-title-text">${escapeHtml(h.title)}</span>
                          <span class="habit-slot-text">${escapeHtml(h.slot || 'Любое')}</span>
                        </div>
                      </td>
                      ${days.map((dk) => {
                        const done = isHabitDone(h.id, dk);
                        const isToday = dk === todayKey;
                        return `
                          <td class="td-center">
                            <button type="button" class="matrix-cell-btn ${done ? 'done' : ''} ${isToday ? 'today' : ''}"
                              data-matrix-toggle="${h.id}|${dk}"
                              title="${escapeHtml(h.title)} · ${dk}"
                              aria-label="${escapeHtml(h.title)} за ${dk}">
                              ${icons.check(13)}
                            </button>
                          </td>
                        `;
                      }).join('')}
                      <td class="td-center">
                        <span class="habit-stat-pill ${streak >= 3 ? 'hot' : ''}">${streak} д</span>
                      </td>
                      <td class="td-center">
                        <span class="habit-stat-pill">${rate}%</span>
                      </td>
                      <td class="td-center">
                        <button type="button" class="icon-btn sm danger" data-habit-del="${h.id}" title="Удалить привычку" aria-label="Удалить привычку">
                          ${icons.trash(14)}
                        </button>
                      </td>
                    </tr>
                  `;
                }).join('')}
              </tbody>
            </table>
          </div>
        `}

        <form class="habit-add-form" id="habit-add-form">
          <input class="input" type="text" id="habit-title-input" placeholder="Новая привычка (например, 15 минут английского)" required />
          <select class="select" id="habit-slot-select" aria-label="Время дня">
            ${HABIT_SLOTS.map((slot) => `<option value="${slot}">${slot}</option>`).join('')}
          </select>
          <button type="submit" class="btn btn-primary">${icons.plus(15)} Добавить</button>
        </form>
      </section>
    </div>
  `;

  // Keep today's column and streak metrics visible on narrower viewports
  const matrixWrap = container.querySelector('.habit-matrix-wrap');
  if (matrixWrap) {
    matrixWrap.scrollLeft = matrixWrap.scrollWidth;
  }

  container.querySelectorAll('[data-matrix-toggle]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const [hId, dk] = btn.dataset.matrixToggle.split('|');
      toggleHabit(hId, dk);
    });
  });

  container.querySelectorAll('[data-habit-del]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const id = btn.dataset.habitDel;
      state.habits = state.habits.filter((h) => h.id !== id);
      Object.keys(state.habitLogs).forEach((dk) => {
        if (state.habitLogs[dk]?.[id]) delete state.habitLogs[dk][id];
      });
      commit(true);
      ctx.toast('Привычка удалена');
    });
  });

  container.querySelector('#habit-add-form').addEventListener('submit', (e) => {
    e.preventDefault();
    const titleEl = container.querySelector('#habit-title-input');
    const slotEl = container.querySelector('#habit-slot-select');
    const title = titleEl.value.trim();
    if (!title) return;
    state.habits.push({
      id: uid('hab'),
      title,
      slot: slotEl.value,
      createdAt: todayKey,
    });
    commit(true);
    ctx.toast('Привычка добавлена');
  });
}
