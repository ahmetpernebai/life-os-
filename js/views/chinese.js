// Chinese Flashcards View: Boya Chinese Elementary 1 (Ch. 13–15) + SM-2-lite SRS + Speech

import { BOYA_CARDS, BOYA_LESSONS } from '../data/boya.js';
import { icons } from '../icons.js';
import {
  commit,
  getState,
  isHabitDone,
  reviewFlashcard,
  toggleHabit,
} from '../store.js';
import { escapeHtml, toDateKey, uid } from '../utils.js';

let activeLesson = 'all'; // 'all' | 13 | 14 | 15 | 'custom'
let mode = 'zh-ru'; // 'zh-ru' | 'ru-zh'
let showPinyin = true;
let isFlipped = false;
let currentCardId = null;
let sessionQueue = [];
let showAddForm = false;

function speakChinese(text) {
  try {
    if (!window.speechSynthesis) return;
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(text);
    utter.lang = 'zh-CN';
    utter.rate = 0.85;
    window.speechSynthesis.speak(utter);
  } catch {
    // Ignore speech synthesis errors
  }
}

function getAllCards(state) {
  const custom = Array.isArray(state.flashcards?.custom) ? state.flashcards.custom : [];
  return [...BOYA_CARDS, ...custom];
}

function getFilteredCards(state) {
  const all = getAllCards(state);
  if (activeLesson === 'all') return all;
  if (activeLesson === 'custom') return all.filter((c) => c.lesson === 'custom');
  return all.filter((c) => c.lesson === activeLesson);
}

function getCardStatus(progressMap, cardId, todayKey) {
  const p = progressMap[cardId];
  if (!p || p.reps === 0) return 'new';
  if (p.interval >= 7) return 'mastered';
  if (p.due <= todayKey) return 'due';
  return 'learning';
}

function pickNextCard(filtered, progressMap, todayKey) {
  // Prioritize session re-queue (cards marked "Снова")
  while (sessionQueue.length > 0) {
    const nextId = sessionQueue[0];
    const match = filtered.find((c) => c.id === nextId);
    if (match) return match;
    sessionQueue.shift();
  }

  // Due cards first, then unseen cards
  const due = filtered.filter((c) => {
    const p = progressMap[c.id];
    return p && p.due <= todayKey;
  });
  if (due.length > 0) return due[0];

  const unseen = filtered.filter((c) => !progressMap[c.id]);
  if (unseen.length > 0) return unseen[0];

  return null;
}

export function renderChinese(container, ctx) {
  const state = getState();
  if (!state.flashcards) {
    state.flashcards = { progress: {}, custom: [], reviewedToday: {} };
  }
  const progressMap = state.flashcards.progress || {};
  const todayKey = toDateKey();
  const reviewedToday = state.flashcards.reviewedToday?.[todayKey] || 0;

  const allCards = getAllCards(state);
  const filtered = getFilteredCards(state);
  const dueCount = filtered.filter((c) => {
    const p = progressMap[c.id];
    return !p || p.due <= todayKey;
  }).length;
  const masteredCount = allCards.filter((c) => (progressMap[c.id]?.interval || 0) >= 7).length;

  let card = filtered.find((c) => c.id === currentCardId) || null;
  if (!card) {
    card = pickNextCard(filtered, progressMap, todayKey);
    currentCardId = card ? card.id : null;
    isFlipped = false;
  }

  const chineseHabit = state.habits.find((h) => /иероглиф|boya|китайск/i.test(h.title));
  const habitAlreadyDone = chineseHabit ? isHabitDone(chineseHabit.id, todayKey) : false;

  const customCount = (state.flashcards.custom || []).length;

  container.innerHTML = `
    <div class="view-enter">
      <header class="page-header">
        <div>
          <div class="page-eyebrow">Boya Chinese Elementary 1 · Ch. 13–15</div>
          <h1 class="page-title">Тренажёр иероглифов</h1>
          <p class="page-subtitle">Интервальное повторение: клик или пробел — перевернуть карточку.</p>
        </div>

        <button type="button" class="btn btn-secondary btn-sm" id="zh-toggle-add">
          ${icons.plus(14)} Своё слово
        </button>
      </header>

      <div class="stats-row">
        <div class="stat-card">
          <div class="stat-label">К повторению</div>
          <div class="stat-value">${dueCount}</div>
        </div>
        <div class="stat-card">
          <div class="stat-label">Сегодня</div>
          <div class="stat-value">${reviewedToday}<span class="stat-unit">/15</span></div>
        </div>
        <div class="stat-card">
          <div class="stat-label">Освоено</div>
          <div class="stat-value">${masteredCount}<span class="stat-unit">/${allCards.length}</span></div>
        </div>
      </div>

      ${reviewedToday >= 15 && chineseHabit && !habitAlreadyDone ? `
        <div class="morning-banner" style="cursor:default; margin-bottom:16px;">
          <div class="morning-banner-left">
            <span class="modal-accent-icon">${icons.sparkles(16)}</span>
            <div>
              <strong>Норма на сегодня выполнена (${reviewedToday} повторений)</strong>
              <span>Отметить привычку «${escapeHtml(chineseHabit.title)}»?</span>
            </div>
          </div>
          <button type="button" class="btn btn-primary btn-sm" id="zh-mark-habit">Отметить</button>
        </div>
      ` : ''}

      ${showAddForm ? `
        <section class="card" style="margin-bottom:16px;">
          <form class="zh-add-form" id="zh-add-form">
            <input class="input" type="text" id="zh-new-hanzi" placeholder="Иероглиф (напр. 复习)" required />
            <input class="input" type="text" id="zh-new-pinyin" placeholder="Пиньинь (fùxí)" required />
            <input class="input" type="text" id="zh-new-ru" placeholder="Перевод (повторять)" required />
            <button type="submit" class="btn btn-primary btn-sm">${icons.plus(14)} Добавить</button>
          </form>
        </section>
      ` : ''}

      <!-- Controls -->
      <div class="zh-toolbar">
        <div class="chip-group">
          <button type="button" class="pill-btn ${activeLesson === 'all' ? 'active' : ''}" data-zh-lesson="all">Все (13–15)</button>
          ${BOYA_LESSONS.map((l) => `
            <button type="button" class="pill-btn ${activeLesson === l.id ? 'active' : ''}" data-zh-lesson="${l.id}">${l.title}</button>
          `).join('')}
          ${customCount > 0 ? `
            <button type="button" class="pill-btn ${activeLesson === 'custom' ? 'active' : ''}" data-zh-lesson="custom">Мои (${customCount})</button>
          ` : ''}
        </div>

        <div style="display:flex; gap:8px; align-items:center; flex-wrap:wrap;">
          <div class="segmented" style="padding:3px;">
            <button type="button" class="segmented-btn ${mode === 'zh-ru' ? 'active' : ''}" style="padding:4px 10px; font-size:12px;" data-zh-mode="zh-ru">字 → RU</button>
            <button type="button" class="segmented-btn ${mode === 'ru-zh' ? 'active' : ''}" style="padding:4px 10px; font-size:12px;" data-zh-mode="ru-zh">RU → 字</button>
          </div>
          <label class="checkbox-line" style="font-size:12px;">
            <input type="checkbox" id="zh-pinyin-chk" ${showPinyin ? 'checked' : ''} />
            <span>Пиньинь</span>
          </label>
        </div>
      </div>

      <!-- Flashcard Stage -->
      <section class="flashcard-stage">
        ${!card ? `
          <div class="card empty-state" style="padding: 40px 24px;">
            <strong>На сегодня в этом разделе всё повторено</strong>
            Отличная работа! Можно переключиться на другой урок, добавить своё слово или повторить карточки вручную.
            <div style="margin-top: 14px;">
              <button type="button" class="btn btn-secondary btn-sm" id="zh-practice-any">Потренировать случайные ещё</button>
            </div>
          </div>
        ` : `
          <div class="flashcard ${isFlipped ? 'flipped' : ''}" id="zh-card" role="button" tabindex="0" aria-label="Перевернуть карточку">
            <div class="flashcard-top">
              <span class="cat-tag cat-study">${card.lesson === 'custom' ? 'Моё слово' : `Урок ${card.lesson}`}</span>
              <button type="button" class="icon-btn sm" id="zh-speak-btn" title="Озвучить" aria-label="Озвучить слово">
                ${icons.volume(16)}
              </button>
            </div>

            <div class="flashcard-center">
              ${mode === 'zh-ru' ? `
                <div class="zh-hanzi">${escapeHtml(card.hanzi)}</div>
                ${showPinyin || isFlipped ? `<div class="zh-pinyin">${escapeHtml(card.pinyin)}</div>` : ''}
                ${isFlipped ? `
                  <div class="zh-answer">
                    <div class="zh-ru">${escapeHtml(card.ru)}</div>
                    ${card.pos ? `<div class="zh-pos">${escapeHtml(card.pos)}</div>` : ''}
                  </div>
                ` : `<div class="zh-tap-hint">Нажми на карточку или пробел</div>`}
              ` : `
                <div class="zh-ru-prompt">${escapeHtml(card.ru)}</div>
                ${card.pos ? `<div class="zh-pos" style="margin-top:4px;">${escapeHtml(card.pos)}</div>` : ''}
                ${isFlipped ? `
                  <div class="zh-answer">
                    <div class="zh-hanzi" style="font-size:48px;">${escapeHtml(card.hanzi)}</div>
                    <div class="zh-pinyin">${escapeHtml(card.pinyin)}</div>
                  </div>
                ` : `<div class="zh-tap-hint">Вспомни иероглиф и пиньинь · пробел</div>`}
              `}
            </div>
          </div>

          <div class="srs-actions">
            ${!isFlipped ? `
              <button type="button" class="btn btn-primary" id="zh-flip-btn" style="min-width: 210px;">Показать ответ</button>
            ` : `
              <button type="button" class="srs-btn again" data-zh-grade="0">
                <strong>Снова</strong><span>сейчас</span>
              </button>
              <button type="button" class="srs-btn hard" data-zh-grade="1">
                <strong>Сложно</strong><span>1 д</span>
              </button>
              <button type="button" class="srs-btn good" data-zh-grade="2">
                <strong>Хорошо</strong><span>${(progressMap[card.id]?.reps || 0) === 0 ? '1 д' : (progressMap[card.id]?.reps || 0) === 1 ? '3 д' : `${Math.round((progressMap[card.id]?.interval || 3) * (progressMap[card.id]?.ease || 2.5))} д`}</span>
              </button>
              <button type="button" class="srs-btn easy" data-zh-grade="3">
                <strong>Легко</strong><span>${(progressMap[card.id]?.reps || 0) === 0 ? '4 д' : `${Math.round((progressMap[card.id]?.interval || 3) * (progressMap[card.id]?.ease || 2.5) * 1.3)} д`}</span>
              </button>
            `}
          </div>
        `}
      </section>

      <!-- Vocabulary List -->
      <section class="card" style="margin-top: 22px;">
        <div class="card-header">
          <h2 class="card-title">${icons.bookOpen(16)} Словарь (${filtered.length})</h2>
          <div class="zh-status-legend">
            <span><i class="dot" style="background:var(--border-strong)"></i> Новое</span>
            <span><i class="dot dot-event"></i> Повтор</span>
            <span><i class="dot dot-review"></i> Освоено</span>
          </div>
        </div>
        <div class="zh-vocab-grid">
          ${filtered.map((item) => {
            const st = getCardStatus(progressMap, item.id, todayKey);
            return `
              <div class="zh-vocab-item ${currentCardId === item.id ? 'active' : ''}" data-zh-pick="${item.id}">
                <div class="zh-vocab-main">
                  <span class="zh-vocab-hz">${escapeHtml(item.hanzi)}</span>
                  <span class="zh-vocab-py">${escapeHtml(item.pinyin)}</span>
                </div>
                <div class="zh-vocab-sub">
                  <span>${escapeHtml(item.ru)}</span>
                  <span class="zh-vocab-icons">
                    <i class="dot zh-dot-${st}"></i>
                    <button type="button" class="icon-btn sm" data-zh-vocab-speak="${escapeHtml(item.hanzi)}" aria-label="Озвучить">
                      ${icons.volume(13)}
                    </button>
                    ${item.lesson === 'custom' ? `
                      <button type="button" class="icon-btn sm danger" data-zh-vocab-del="${item.id}" aria-label="Удалить слово">
                        ${icons.x(12)}
                      </button>
                    ` : ''}
                  </span>
                </div>
              </div>
            `;
          }).join('')}
        </div>
      </section>
    </div>
  `;

  // Bindings
  container.querySelector('#zh-toggle-add').addEventListener('click', () => {
    showAddForm = !showAddForm;
    renderChinese(container, ctx);
  });

  container.querySelector('#zh-add-form')?.addEventListener('submit', (e) => {
    e.preventDefault();
    const hanzi = container.querySelector('#zh-new-hanzi').value.trim();
    const pinyin = container.querySelector('#zh-new-pinyin').value.trim();
    const ru = container.querySelector('#zh-new-ru').value.trim();
    if (!hanzi || !ru) return;
    const newCard = { id: uid('zhc'), lesson: 'custom', hanzi, pinyin, ru, pos: '' };
    state.flashcards.custom = state.flashcards.custom || [];
    state.flashcards.custom.unshift(newCard);
    currentCardId = newCard.id;
    isFlipped = false;
    showAddForm = false;
    commit(true);
    ctx.toast(`Добавлено «${hanzi}»`);
  });

  container.querySelector('#zh-mark-habit')?.addEventListener('click', () => {
    if (chineseHabit) {
      toggleHabit(chineseHabit.id, todayKey);
      ctx.toast('Привычка отмечена');
    }
  });

  container.querySelectorAll('[data-zh-lesson]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const val = btn.dataset.zhLesson;
      activeLesson = val === 'all' || val === 'custom' ? val : Number(val);
      currentCardId = null;
      isFlipped = false;
      renderChinese(container, ctx);
    });
  });

  container.querySelectorAll('[data-zh-mode]').forEach((btn) => {
    btn.addEventListener('click', () => {
      mode = btn.dataset.zhMode;
      isFlipped = false;
      renderChinese(container, ctx);
    });
  });

  container.querySelector('#zh-pinyin-chk').addEventListener('change', (e) => {
    showPinyin = e.target.checked;
    renderChinese(container, ctx);
  });

  const flipCard = () => {
    isFlipped = !isFlipped;
    renderChinese(container, ctx);
  };

  container.querySelector('#zh-card')?.addEventListener('click', (e) => {
    if (e.target.closest('#zh-speak-btn')) return;
    flipCard();
  });

  container.querySelector('#zh-flip-btn')?.addEventListener('click', flipCard);

  container.querySelector('#zh-speak-btn')?.addEventListener('click', (e) => {
    e.stopPropagation();
    if (card) speakChinese(card.hanzi);
  });

  container.querySelectorAll('[data-zh-grade]').forEach((btn) => {
    btn.addEventListener('click', () => {
      if (!card) return;
      const grade = Number(btn.dataset.zhGrade);
      reviewFlashcard(card.id, grade);
      if (sessionQueue[0] === card.id) sessionQueue.shift();
      if (grade === 0) {
        sessionQueue.push(card.id);
        ctx.toast('Верну карточку чуть позже');
      }
      currentCardId = null;
      isFlipped = false;
      renderChinese(container, ctx);
    });
  });

  container.querySelector('#zh-practice-any')?.addEventListener('click', () => {
    if (filtered.length === 0) return;
    const pool = [...filtered].sort(() => Math.random() - 0.5).slice(0, 10);
    sessionQueue = pool.map((c) => c.id);
    currentCardId = sessionQueue[0];
    isFlipped = false;
    renderChinese(container, ctx);
  });

  container.querySelectorAll('[data-zh-pick]').forEach((el) => {
    el.addEventListener('click', (e) => {
      if (e.target.closest('button')) return;
      currentCardId = el.dataset.zhPick;
      isFlipped = false;
      renderChinese(container, ctx);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });
  });

  container.querySelectorAll('[data-zh-vocab-speak]').forEach((btn) => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      speakChinese(btn.dataset.zhVocabSpeak);
    });
  });

  container.querySelectorAll('[data-zh-vocab-del]').forEach((btn) => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      const id = btn.dataset.zhVocabDel;
      state.flashcards.custom = (state.flashcards.custom || []).filter((c) => c.id !== id);
      if (currentCardId === id) currentCardId = null;
      commit(true);
    });
  });
}

export function handleChineseSpaceKey() {
  const cardEl = document.getElementById('zh-card');
  if (!cardEl) return false;
  cardEl.click();
  return true;
}
