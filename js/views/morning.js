// Morning Day-Setup Modal: 1-minute ritual (carryover tasks, sleep, energy, focus & intention)

import { icons } from '../icons.js';
import {
  commit,
  ensureDay,
  getYesterdayUnfinishedTasks,
} from '../store.js';
import { escapeHtml, formatFullDateRu, toDateKey, uid } from '../utils.js';

const SLEEP_PRESETS = [5, 6, 7, 7.5, 8, 9];

export function openMorningModal(ctx) {
  const todayKey = toDateKey();
  const day = ensureDay(todayKey);
  const unfinishedYesterday = getYesterdayUnfinishedTasks(todayKey);
  const selectedCarryIds = new Set(unfinishedYesterday.map((t) => t.id));

  let sleepHours = day.sleepHours || 7.5;
  let sleepQuality = day.sleepQuality || 0;
  let energy = day.energy || 0;
  let mood = day.mood || 0;

  const existing = document.getElementById('morning-modal');
  if (existing) existing.remove();

  const backdrop = document.createElement('div');
  backdrop.className = 'modal-backdrop';
  backdrop.id = 'morning-modal';

  function render() {
    backdrop.innerHTML = `
      <div class="modal modal-lg" role="dialog" aria-modal="true" aria-labelledby="morning-title">
        <div class="modal-header">
          <div style="display:flex; align-items:center; gap:10px;">
            <span class="modal-accent-icon">${icons.sunrise(18)}</span>
            <div>
              <h2 id="morning-title">Утренняя настройка дня</h2>
              <div class="field-hint">${escapeHtml(formatFullDateRu(todayKey))} · займёт 1 минуту</div>
            </div>
          </div>
          <button type="button" class="icon-btn" id="morning-close" aria-label="Закрыть">${icons.x(17)}</button>
        </div>

        <div class="modal-body" style="gap: 16px;">
          ${unfinishedYesterday.length > 0 ? `
            <div class="morning-block">
              <div class="field-label">Не завершено вчера — перенести на сегодня?</div>
              <div class="carry-list">
                ${unfinishedYesterday.map((t) => {
                  const checked = selectedCarryIds.has(t.id);
                  return `
                    <button type="button" class="carry-item ${checked ? 'checked' : ''}" data-carry-id="${t.id}">
                      <span class="check-btn ${checked ? 'checked' : ''}">${icons.check(13)}</span>
                      <span>${escapeHtml(t.text)}</span>
                    </button>
                  `;
                }).join('')}
              </div>
            </div>
          ` : ''}

          <div class="morning-grid-2">
            <div class="morning-block">
              <div class="field-label" style="display:flex; align-items:center; gap:6px;">
                ${icons.bed(15)} Сколько часов спал(а)?
              </div>
              <div class="chip-group">
                ${SLEEP_PRESETS.map((h) => `
                  <button type="button" class="pill-btn ${sleepHours === h ? 'active' : ''}" data-sleep-h="${h}">${h} ч</button>
                `).join('')}
              </div>
            </div>

            <div class="morning-block">
              <div class="field-label">Качество сна</div>
              <div class="rating-dots">
                ${[1, 2, 3, 4, 5].map((n) => `
                  <button type="button" class="rating-btn ${sleepQuality === n ? 'active' : ''}" data-sleep-q="${n}">${n}</button>
                `).join('')}
              </div>
            </div>
          </div>

          <div class="morning-grid-2">
            <div class="morning-block">
              <div class="field-label">Энергия с утра</div>
              <div class="rating-dots">
                ${[1, 2, 3, 4, 5].map((n) => `
                  <button type="button" class="rating-btn ${energy === n ? 'active' : ''}" data-m-energy="${n}">${n}</button>
                `).join('')}
              </div>
            </div>

            <div class="morning-block">
              <div class="field-label">Настроение</div>
              <div class="rating-dots">
                ${[1, 2, 3, 4, 5].map((n) => `
                  <button type="button" class="rating-btn amber ${mood === n ? 'active' : ''}" data-m-mood="${n}">${n}</button>
                `).join('')}
              </div>
            </div>
          </div>

          <div class="form-field" style="margin-bottom:0;">
            <label class="field-label" for="morning-focus">Главный фокус дня</label>
            <input type="text" class="input" id="morning-focus" value="${escapeHtml(day.focus || '')}"
              placeholder="Одна главная вещь, которую важно сделать сегодня..." />
          </div>

          <div class="form-field" style="margin-bottom:0;">
            <label class="field-label" for="morning-intention">Намерение / темп дня</label>
            <input type="text" class="input" id="morning-intention" value="${escapeHtml(day.intention || '')}"
              placeholder="Например: спокойно, без спешки и лишних вкладок" />
          </div>

          <div class="modal-footer-actions">
            <button type="button" class="btn btn-ghost" id="morning-skip">Позже</button>
            <button type="button" class="btn btn-primary" id="morning-save">
              ${icons.sparkles(15)} Начать день
            </button>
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

    backdrop.querySelector('#morning-close').addEventListener('click', close);
    backdrop.querySelector('#morning-skip').addEventListener('click', close);
    backdrop.addEventListener('click', (e) => {
      if (e.target === backdrop) close();
    });

    backdrop.querySelectorAll('[data-carry-id]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.dataset.carryId;
        if (selectedCarryIds.has(id)) selectedCarryIds.delete(id);
        else selectedCarryIds.add(id);
        btn.classList.toggle('checked', selectedCarryIds.has(id));
        btn.querySelector('.check-btn').classList.toggle('checked', selectedCarryIds.has(id));
      });
    });

    backdrop.querySelectorAll('[data-sleep-h]').forEach((btn) => {
      btn.addEventListener('click', () => {
        sleepHours = Number(btn.dataset.sleepH);
        backdrop.querySelectorAll('[data-sleep-h]').forEach((b) => b.classList.toggle('active', Number(b.dataset.sleepH) === sleepHours));
      });
    });

    backdrop.querySelectorAll('[data-sleep-q]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const val = Number(btn.dataset.sleepQ);
        sleepQuality = sleepQuality === val ? 0 : val;
        backdrop.querySelectorAll('[data-sleep-q]').forEach((b) => b.classList.toggle('active', Number(b.dataset.sleepQ) === sleepQuality));
      });
    });

    backdrop.querySelectorAll('[data-m-energy]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const val = Number(btn.dataset.mEnergy);
        energy = energy === val ? 0 : val;
        backdrop.querySelectorAll('[data-m-energy]').forEach((b) => b.classList.toggle('active', Number(b.dataset.mEnergy) === energy));
      });
    });

    backdrop.querySelectorAll('[data-m-mood]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const val = Number(btn.dataset.mMood);
        mood = mood === val ? 0 : val;
        backdrop.querySelectorAll('[data-m-mood]').forEach((b) => b.classList.toggle('active', Number(b.dataset.mMood) === mood));
      });
    });

    backdrop.querySelector('#morning-save').addEventListener('click', () => {
      day.sleepHours = sleepHours;
      day.sleepQuality = sleepQuality;
      day.energy = energy;
      day.mood = mood;
      day.focus = backdrop.querySelector('#morning-focus').value.trim();
      day.intention = backdrop.querySelector('#morning-intention').value.trim();
      day.morningDone = true;

      // Move selected unfinished tasks from yesterday into today (avoid duplicates by text)
      const existingTexts = new Set(day.tasks.map((t) => t.text.trim().toLowerCase()));
      let moved = 0;
      unfinishedYesterday.forEach((t) => {
        if (selectedCarryIds.has(t.id) && !existingTexts.has(t.text.trim().toLowerCase())) {
          day.tasks.push({ id: uid('t'), text: t.text, done: false });
          existingTexts.add(t.text.trim().toLowerCase());
          moved += 1;
        }
      });

      commit(true);
      close();
      ctx.toast(moved > 0 ? `День настроен · перенесено задач: ${moved}` : 'Хорошего дня');
    });
  }

  document.body.appendChild(backdrop);
  render();
}
