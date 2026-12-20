// Evening Review View: Fast 3-minute reflection, tomorrow focus handoff & history

import { icons } from '../icons.js';
import { commit, ensureDay, ensureReview, getState } from '../store.js';
import { addDays, escapeHtml, formatFullDateRu, formatShortDateRu, toDateKey } from '../utils.js';

let selectedDateKey = toDateKey();

export function renderReview(container, ctx) {
  const state = getState();
  const todayKey = toDateKey();
  if (!selectedDateKey) selectedDateKey = todayKey;

  const review = ensureReview(selectedDateKey);
  const day = ensureDay(selectedDateKey);
  const wins = [review.wins?.[0] || '', review.wins?.[1] || '', review.wins?.[2] || ''];
  const nextDayKey = addDays(selectedDateKey, 1);

  const historyEntries = Object.entries(state.reviews)
    .filter(([, r]) => r && (r.score > 0 || r.worked?.trim() || r.improve?.trim() || (r.wins || []).some((w) => w.trim())))
    .sort(([a], [b]) => b.localeCompare(a));

  const habitDoneCount = state.habits.filter((h) => state.habitLogs?.[selectedDateKey]?.[h.id]).length;

  container.innerHTML = `
    <div class="view-enter">
      <header class="page-header">
        <div>
          <div class="page-eyebrow">${escapeHtml(formatFullDateRu(selectedDateKey))}</div>
          <h1 class="page-title">Вечерний разбор</h1>
          <p class="page-subtitle">3 спокойные минуты, чтобы закрыть день и освободить голову.</p>
        </div>

        <div class="date-switcher" aria-label="Выбор даты">
          <button type="button" class="icon-btn sm" id="review-prev-day" aria-label="Предыдущий день">${icons.chevronLeft(16)}</button>
          <span class="date-switcher-label">${escapeHtml(formatShortDateRu(selectedDateKey))}</span>
          <button type="button" class="icon-btn sm" id="review-next-day" aria-label="Следующий день" ${selectedDateKey >= todayKey ? 'disabled style="opacity:0.35;cursor:not-allowed"' : ''}>${icons.chevronRight(16)}</button>
        </div>
      </header>

      <div class="review-grid">
        <section class="card">
          <div class="card-header">
            <h2 class="card-title">${icons.moon(16)} Итоги дня</h2>
            <span class="save-status" id="review-save-status"></span>
          </div>

          <div class="form-field">
            <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:10px;">
              <div>
                <div class="field-label">Как прошёл день?</div>
                <div class="field-hint">Привычки за день: ${habitDoneCount}/${state.habits.length}</div>
              </div>
              <div class="rating-dots" role="group" aria-label="Оценка дня">
                ${[1, 2, 3, 4, 5].map((n) => `
                  <button type="button" class="rating-btn amber ${review.score === n ? 'active' : ''}" data-review-score="${n}">${n}</button>
                `).join('')}
              </div>
            </div>
          </div>

          <div class="form-field">
            <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:10px;">
              <div class="field-label">Уровень энергии</div>
              <div class="rating-dots" role="group" aria-label="Энергия">
                ${[1, 2, 3, 4, 5].map((n) => `
                  <button type="button" class="rating-btn ${day.energy === n ? 'active' : ''}" data-review-energy="${n}">${n}</button>
                `).join('')}
              </div>
            </div>
          </div>

          <div class="form-field">
            <label class="field-label">3 маленькие победы или благодарности</label>
            <div class="wins-list">
              ${wins.map((val, i) => `
                <div class="win-row">
                  <span class="win-num">${i + 1}</span>
                  <input type="text" class="input" data-win-idx="${i}" value="${escapeHtml(val)}"
                    placeholder="${i === 0 ? 'Что сегодня порадовало?' : i === 1 ? 'Чем можно себя похвалить?' : 'За что я благодарен сегодня?'}" />
                </div>
              `).join('')}
            </div>
          </div>

          <div class="form-field">
            <label class="field-label" for="review-worked">Что сработало хорошо?</label>
            <textarea class="textarea" id="review-worked" placeholder="Что дало энергию или помогло сфокусироваться?">${escapeHtml(review.worked || '')}</textarea>
          </div>

          <div class="form-field">
            <label class="field-label" for="review-improve">Что улучшить завтра?</label>
            <textarea class="textarea" id="review-improve" placeholder="Один маленький сдвиг без самокритики...">${escapeHtml(review.improve || '')}</textarea>
          </div>

          <div class="form-field">
            <label class="field-label" for="review-tomorrow">Главный фокус на ${escapeHtml(formatShortDateRu(nextDayKey).toLowerCase())}</label>
            <div class="tomorrow-row">
              <input type="text" class="input" id="review-tomorrow" value="${escapeHtml(review.tomorrowFocus || '')}"
                placeholder="Одна главная задача на завтра..." />
              <button type="button" class="btn btn-primary" id="push-tomorrow-btn" title="Перенести в главный фокус следующего дня">
                В фокус ${icons.arrowRight(14)}
              </button>
            </div>
          </div>
        </section>

        <section class="card">
          <div class="card-header">
            <h2 class="card-title">${icons.note(16)} История разборов</h2>
            <span class="card-meta">${historyEntries.length}</span>
          </div>

          ${historyEntries.length === 0 ? `
            <div class="empty-state">
              <strong>Пока пусто</strong>
              Заполни первый вечерний разбор — здесь появится твоя личная лента дней.
            </div>
          ` : `
            <div class="history-list">
              ${historyEntries.map(([dk, r]) => {
                const snippet = (r.wins || []).find((w) => w.trim()) || r.worked || r.improve || 'Заметка сохранена';
                return `
                  <button type="button" class="history-item ${dk === selectedDateKey ? 'active' : ''}" data-open-review="${dk}">
                    <div class="history-top">
                      <span class="history-date">${escapeHtml(formatShortDateRu(dk))}</span>
                      ${r.score ? `<span class="history-score">${r.score}/5</span>` : ''}
                    </div>
                    <div class="history-snippet">${escapeHtml(snippet)}</div>
                  </button>
                `;
              }).join('')}
            </div>
          `}
        </section>
      </div>
    </div>
  `;

  const markSaved = () => {
    review.updatedAt = new Date().toISOString();
    commit(false);
    const el = container.querySelector('#review-save-status');
    if (el) el.textContent = 'Сохранено';
  };

  container.querySelector('#review-prev-day').addEventListener('click', () => {
    selectedDateKey = addDays(selectedDateKey, -1);
    renderReview(container, ctx);
  });

  container.querySelector('#review-next-day').addEventListener('click', () => {
    if (selectedDateKey < todayKey) {
      selectedDateKey = addDays(selectedDateKey, 1);
      renderReview(container, ctx);
    }
  });

  container.querySelectorAll('[data-review-score]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const val = Number(btn.dataset.reviewScore);
      review.score = review.score === val ? 0 : val;
      review.updatedAt = new Date().toISOString();
      commit(true);
    });
  });

  container.querySelectorAll('[data-review-energy]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const val = Number(btn.dataset.reviewEnergy);
      day.energy = day.energy === val ? 0 : val;
      commit(true);
    });
  });

  container.querySelectorAll('[data-win-idx]').forEach((input) => {
    input.addEventListener('input', () => {
      const idx = Number(input.dataset.winIdx);
      if (!Array.isArray(review.wins)) review.wins = ['', '', ''];
      review.wins[idx] = input.value;
      markSaved();
    });
  });

  container.querySelector('#review-worked').addEventListener('input', (e) => {
    review.worked = e.target.value;
    markSaved();
  });

  container.querySelector('#review-improve').addEventListener('input', (e) => {
    review.improve = e.target.value;
    markSaved();
  });

  container.querySelector('#review-tomorrow').addEventListener('input', (e) => {
    review.tomorrowFocus = e.target.value;
    markSaved();
  });

  container.querySelector('#push-tomorrow-btn').addEventListener('click', () => {
    const val = container.querySelector('#review-tomorrow').value.trim();
    if (!val) {
      ctx.toast('Сначала напиши фокус на завтра');
      return;
    }
    const nextDay = ensureDay(nextDayKey);
    nextDay.focus = val;
    nextDay.focusDone = false;
    commit(true);
    ctx.toast(`Перенесено на ${formatShortDateRu(nextDayKey).toLowerCase()}`);
  });

  container.querySelectorAll('[data-open-review]').forEach((btn) => {
    btn.addEventListener('click', () => {
      selectedDateKey = btn.dataset.openReview;
      renderReview(container, ctx);
    });
  });
}
