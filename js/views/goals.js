// Goals View: Month & Week goals with categories, sub-steps & auto progress

import { icons } from '../icons.js';
import {
  CATEGORIES,
  commit,
  getCategoryLabel,
  getGoalProgress,
  getState,
} from '../store.js';
import { escapeHtml, getMonthKey, getMonthLabel, getWeekInfo, toDateKey, uid } from '../utils.js';

let activeScope = 'month'; // 'month' | 'week'

export function renderGoals(container, ctx) {
  const state = getState();
  const monthKey = getMonthKey();
  const weekInfo = getWeekInfo();
  const currentPeriodKey = activeScope === 'month' ? monthKey : weekInfo.key;
  const periodLabel = activeScope === 'month'
    ? getMonthLabel(monthKey)
    : `Неделя · ${weekInfo.rangeLabel}`;

  const goals = state.goals.filter((g) => g.scope === activeScope);
  const avgPct = goals.length
    ? Math.round(goals.reduce((acc, g) => acc + getGoalProgress(g), 0) / goals.length)
    : 0;
  const doneCount = goals.filter((g) => getGoalProgress(g) === 100).length;

  container.innerHTML = `
    <div class="view-enter">
      <header class="page-header">
        <div>
          <div class="page-eyebrow">${escapeHtml(periodLabel)}</div>
          <h1 class="page-title">Цели</h1>
          <p class="page-subtitle">Немного, но по-настоящему важных ориентиров — без бесконечного бэклога.</p>
        </div>

        <div class="segmented" role="tablist" aria-label="Период целей">
          <button type="button" role="tab" aria-selected="${activeScope === 'month'}"
            class="segmented-btn ${activeScope === 'month' ? 'active' : ''}" data-scope="month">На месяц</button>
          <button type="button" role="tab" aria-selected="${activeScope === 'week'}"
            class="segmented-btn ${activeScope === 'week' ? 'active' : ''}" data-scope="week">На неделю</button>
        </div>
      </header>

      <section class="card" style="margin-bottom: 18px;">
        <div class="goals-summary" style="margin-bottom: 10px;">
          <div class="goals-summary-left">
            <div>
              <div class="stat-label">Общий прогресс (${activeScope === 'month' ? 'месяц' : 'неделя'})</div>
              <div class="stat-value">${avgPct}%</div>
            </div>
          </div>
          <div class="card-meta">Завершено: <strong>${doneCount}</strong> из ${goals.length}</div>
        </div>
        <div class="progress-bar">
          <div class="progress-fill" style="width: ${avgPct}%"></div>
        </div>
      </section>

      <section class="card" style="margin-bottom: 18px;">
        <form class="goal-add-form" id="goal-add-form">
          <input class="input" type="text" id="goal-title-input"
            placeholder="Цель ${activeScope === 'month' ? 'на месяц' : 'на неделю'}..." required />
          <select class="select" id="goal-cat-select" aria-label="Категория">
            ${CATEGORIES.map((c) => `<option value="${c.id}">${escapeHtml(c.label)}</option>`).join('')}
          </select>
          <button type="submit" class="btn btn-primary">${icons.plus(15)} Добавить</button>
        </form>
      </section>

      <div class="goals-list">
        ${goals.length === 0 ? `
          <div class="card empty-state">
            <strong>Здесь пока спокойно</strong>
            Сформулируй 2–3 цели ${activeScope === 'month' ? 'на этот месяц' : 'на эту неделю'}, которые реально сдвинут жизнь вперёд.
          </div>
        ` : goals.map((goal) => {
          const pct = getGoalProgress(goal);
          const hasSteps = goal.steps && goal.steps.length > 0;
          return `
            <article class="goal-card ${pct === 100 ? 'completed' : ''}">
              <div class="goal-top">
                <div class="goal-info">
                  <div class="goal-badges">
                    <span class="cat-tag cat-${escapeHtml(goal.category)}">${escapeHtml(getCategoryLabel(goal.category))}</span>
                  </div>
                  <h3 class="goal-title">${escapeHtml(goal.title)}</h3>
                </div>
                <div style="display: flex; align-items: center; gap: 8px;">
                  <span class="goal-pct">${pct}%</span>
                  <button type="button" class="icon-btn sm danger" data-goal-del="${goal.id}" title="Удалить цель" aria-label="Удалить цель">
                    ${icons.trash(14)}
                  </button>
                </div>
              </div>

              <div class="goal-progress-wrap">
                ${hasSteps ? `
                  <div class="progress-bar">
                    <div class="progress-fill" style="width: ${pct}%"></div>
                  </div>
                ` : `
                  <input type="range" class="goal-slider" min="0" max="100" step="5" value="${pct}"
                    data-goal-slider="${goal.id}" aria-label="Прогресс цели" />
                `}
              </div>

              <div class="goal-steps">
                ${(goal.steps || []).map((step) => `
                  <div class="goal-step ${step.done ? 'done' : ''}">
                    <button type="button" class="check-btn ${step.done ? 'checked' : ''}"
                      data-step-toggle="${goal.id}:${step.id}" aria-label="Отметить шаг">
                      ${icons.check(13)}
                    </button>
                    <span>${escapeHtml(step.text)}</span>
                    <button type="button" class="icon-btn sm danger"
                      data-step-del="${goal.id}:${step.id}" aria-label="Удалить шаг">
                      ${icons.x(13)}
                    </button>
                  </div>
                `).join('')}

                <form class="inline-add" data-step-form="${goal.id}" style="margin-top: 6px;">
                  <input type="text" placeholder="Добавить подшаг (прогресс посчитается сам)..." />
                  <button type="submit" class="btn btn-ghost btn-sm">${icons.plus(14)} Шаг</button>
                </form>
              </div>
            </article>
          `;
        }).join('')}
      </div>
    </div>
  `;

  container.querySelectorAll('[data-scope]').forEach((btn) => {
    btn.addEventListener('click', () => {
      activeScope = btn.dataset.scope;
      renderGoals(container, ctx);
    });
  });

  container.querySelector('#goal-add-form').addEventListener('submit', (e) => {
    e.preventDefault();
    const titleEl = container.querySelector('#goal-title-input');
    const catEl = container.querySelector('#goal-cat-select');
    const title = titleEl.value.trim();
    if (!title) return;
    state.goals.unshift({
      id: uid('g'),
      scope: activeScope,
      periodKey: currentPeriodKey,
      title,
      category: catEl.value,
      progress: 0,
      steps: [],
      createdAt: toDateKey(),
    });
    commit(true);
    ctx.toast('Цель добавлена');
  });

  container.querySelectorAll('[data-goal-del]').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.goals = state.goals.filter((g) => g.id !== btn.dataset.goalDel);
      commit(true);
    });
  });

  container.querySelectorAll('[data-goal-slider]').forEach((slider) => {
    slider.addEventListener('input', () => {
      const goal = state.goals.find((g) => g.id === slider.dataset.goalSlider);
      if (!goal) return;
      goal.progress = Number(slider.value);
      commit(false);
      const card = slider.closest('.goal-card');
      const pctEl = card?.querySelector('.goal-pct');
      if (pctEl) pctEl.textContent = `${goal.progress}%`;
      card?.classList.toggle('completed', goal.progress === 100);
    });
    slider.addEventListener('change', () => commit(true));
  });

  container.querySelectorAll('[data-step-toggle]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const [gId, sId] = btn.dataset.stepToggle.split(':');
      const goal = state.goals.find((g) => g.id === gId);
      const step = goal?.steps.find((s) => s.id === sId);
      if (step) {
        step.done = !step.done;
        commit(true);
      }
    });
  });

  container.querySelectorAll('[data-step-del]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const [gId, sId] = btn.dataset.stepDel.split(':');
      const goal = state.goals.find((g) => g.id === gId);
      if (goal) {
        goal.steps = goal.steps.filter((s) => s.id !== sId);
        commit(true);
      }
    });
  });

  container.querySelectorAll('[data-step-form]').forEach((form) => {
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const input = form.querySelector('input');
      const text = input.value.trim();
      if (!text) return;
      const goal = state.goals.find((g) => g.id === form.dataset.stepForm);
      if (goal) {
        goal.steps = goal.steps || [];
        goal.steps.push({ id: uid('s'), text, done: false });
        commit(true);
      }
    });
  });
}
