// Main application shell: navigation, theme, timer, settings modal & toasts

import { icons } from './icons.js';
import {
  clearNonCalendarData,
  commit,
  createDemoState,
  createEmptyState,
  exportBackupJson,
  getOverallStreak,
  getState,
  getTodayHabitStats,
  loadPersonalPlan,
  organizeUserCalendar,
  replaceState,
  subscribe,
  validateBackupObject,
} from './store.js';
import { formatTimer, playSoftChime, pluralizeRu } from './utils.js';
import { renderCalendar } from './views/calendar.js';
import { handleChineseSpaceKey, renderChinese } from './views/chinese.js';
import { renderGoals } from './views/goals.js';
import { renderHabits } from './views/habits.js';
import { renderInsights } from './views/insights.js';
import { renderReview } from './views/review.js';
import { renderToday } from './views/today.js';

const TABS = [
  { id: 'today', label: 'Сегодня', shortLabel: 'День', icon: 'sun', key: '1', render: renderToday },
  { id: 'calendar', label: 'Календарь', shortLabel: 'План', icon: 'calendar', key: '2', render: renderCalendar },
  { id: 'goals', label: 'Цели', shortLabel: 'Цели', icon: 'target', key: '3', render: renderGoals },
  { id: 'habits', label: 'Привычки', shortLabel: 'Трек', icon: 'checkSquare', key: '4', render: renderHabits },
  { id: 'chinese', label: 'Китайский', shortLabel: '中文', icon: 'bookOpen', key: '5', render: renderChinese },
  { id: 'insights', label: 'Инсайты', shortLabel: 'Граф', icon: 'barChart', key: '6', render: renderInsights },
  { id: 'review', label: 'Вечер', shortLabel: 'Вечер', icon: 'moon', key: '7', render: renderReview },
];

let activeTab = getInitialTab();
let timerInterval = null;
let confirmResetArmed = null;

const timer = {
  presetMin: 25,
  remaining: 25 * 60,
  running: false,
};

function getInitialTab() {
  const hash = window.location.hash.replace('#', '').trim();
  return TABS.some((t) => t.id === hash) ? hash : 'today';
}

const mainEl = document.getElementById('main-content');
const sidebarNavEl = document.getElementById('sidebar-nav');
const mobileNavEl = document.getElementById('mobile-nav');
const sidebarStreakEl = document.getElementById('sidebar-streak');
const themeToggleBtn = document.getElementById('theme-toggle-btn');
const settingsOpenBtn = document.getElementById('settings-open-btn');
const mobileThemeBtn = document.getElementById('mobile-theme-btn');
const mobileSettingsBtn = document.getElementById('mobile-settings-btn');
const settingsModal = document.getElementById('settings-modal');
const settingsCloseBtn = document.getElementById('settings-close-btn');
const settingsBodyEl = document.getElementById('settings-body');
const toastRegion = document.getElementById('toast-region');

const mediaDark = window.matchMedia('(prefers-color-scheme: dark)');

function resolveTheme(pref) {
  if (pref === 'light' || pref === 'dark') return pref;
  return mediaDark.matches ? 'dark' : 'light';
}

function applyTheme() {
  const pref = getState().settings?.theme || 'system';
  const resolved = resolveTheme(pref);
  document.documentElement.setAttribute('data-theme', resolved);
  const iconHtml = resolved === 'dark' ? icons.sun(18) : icons.moon(18);
  const titleText = resolved === 'dark' ? 'Включить светлую тему' : 'Включить тёмную тему';
  themeToggleBtn.innerHTML = iconHtml;
  themeToggleBtn.title = titleText;
  if (mobileThemeBtn) {
    mobileThemeBtn.innerHTML = iconHtml;
    mobileThemeBtn.title = titleText;
  }
}

function toast(message) {
  const el = document.createElement('div');
  el.className = 'toast';
  el.textContent = message;
  toastRegion.appendChild(el);
  setTimeout(() => {
    el.style.opacity = '0';
    el.style.transform = 'translateY(8px)';
    el.style.transition = 'opacity 0.2s ease, transform 0.2s ease';
    setTimeout(() => el.remove(), 220);
  }, 2400);
}

function syncTimerDom() {
  const clock = document.getElementById('timer-clock');
  if (clock) clock.textContent = formatTimer(timer.remaining);
  const card = document.getElementById('timer-card');
  if (card) card.classList.toggle('running', timer.running);
  const btn = document.getElementById('timer-toggle-btn');
  if (btn) {
    btn.className = `btn ${timer.running ? 'btn-secondary' : 'btn-primary'} btn-sm`;
    btn.innerHTML = `${timer.running ? icons.pause(13) : icons.play(13)} ${timer.running ? 'Пауза' : 'Старт'}`;
  }
  document.querySelectorAll('[data-timer-preset]').forEach((el) => {
    el.classList.toggle('active', Number(el.dataset.timerPreset) === timer.presetMin);
  });
}

function stopTimer() {
  timer.running = false;
  if (timerInterval) {
    clearInterval(timerInterval);
    timerInterval = null;
  }
}

function setTimerPreset(minutes) {
  stopTimer();
  timer.presetMin = minutes;
  timer.remaining = minutes * 60;
  syncTimerDom();
}

function toggleTimer() {
  if (timer.running) {
    stopTimer();
    syncTimerDom();
    return;
  }
  if (timer.remaining <= 0) timer.remaining = timer.presetMin * 60;
  timer.running = true;
  syncTimerDom();
  timerInterval = setInterval(() => {
    timer.remaining -= 1;
    if (timer.remaining <= 0) {
      timer.remaining = 0;
      stopTimer();
      playSoftChime();
      toast(`Таймер завершён (${timer.presetMin} мин)`);
    }
    syncTimerDom();
  }, 1000);
}

function resetTimer() {
  stopTimer();
  timer.remaining = timer.presetMin * 60;
  syncTimerDom();
}

function setTab(tabId) {
  if (!TABS.some((t) => t.id === tabId)) return;
  activeTab = tabId;
  if (window.location.hash !== `#${tabId}`) {
    history.replaceState(null, '', `#${tabId}`);
  }
  renderAll();
  mainEl.focus({ preventScroll: true });
  window.scrollTo({ top: 0, behavior: 'auto' });
}

const ctx = {
  timer,
  setTab,
  toast,
  setTimerPreset,
  toggleTimer,
  resetTimer,
};

function renderNav() {
  const habitStats = getTodayHabitStats();
  const streak = getOverallStreak();

  sidebarNavEl.innerHTML = TABS.map((t) => {
    const badge = t.id === 'habits' && habitStats.total > 0
      ? `<span class="nav-badge">${habitStats.done}/${habitStats.total}</span>`
      : `<span class="nav-shortcut">${t.key}</span>`;
    return `
      <button type="button" class="nav-item ${activeTab === t.id ? 'active' : ''}" data-tab="${t.id}">
        <span class="nav-item-left">${icons[t.icon](17)} <span>${t.label}</span></span>
        ${badge}
      </button>
    `;
  }).join('');

  sidebarNavEl.querySelectorAll('[data-tab]').forEach((btn) => {
    btn.addEventListener('click', () => setTab(btn.dataset.tab));
  });

  sidebarStreakEl.innerHTML = `
    <span class="streak-chip-icon">${icons.flame(16)}</span>
    <span>${streak > 0
      ? `Серия: <strong>${streak}</strong> ${pluralizeRu(streak, 'день', 'дня', 'дней')}`
      : 'Начни серию сегодня'}</span>
  `;

  mobileNavEl.innerHTML = `
    ${TABS.map((t) => `
      <button type="button" class="mobile-nav-btn ${activeTab === t.id ? 'active' : ''}" data-tab="${t.id}">
        ${icons[t.icon](18)}
        <span>${t.shortLabel || t.label}</span>
      </button>
    `).join('')}
  `;

  mobileNavEl.querySelectorAll('[data-tab]').forEach((btn) => {
    btn.addEventListener('click', () => setTab(btn.dataset.tab));
  });
}

function renderActiveView() {
  const tab = TABS.find((t) => t.id === activeTab) || TABS[0];
  tab.render(mainEl, ctx);
}

function renderAll() {
  applyTheme();
  renderNav();
  renderActiveView();
}

function renderSettingsBody() {
  const themePref = getState().settings?.theme || 'system';
  settingsBodyEl.innerHTML = `
    <div class="settings-group">
      <div class="settings-group-title">Тема оформления</div>
      <div class="segmented">
        ${[
          { id: 'light', label: 'Светлая' },
          { id: 'dark', label: 'Тёмная' },
          { id: 'system', label: 'Системная' },
        ].map((item) => `
          <button type="button" class="segmented-btn ${themePref === item.id ? 'active' : ''}" data-theme-pref="${item.id}">
            ${item.label}
          </button>
        `).join('')}
      </div>
    </div>

    <div class="divider"></div>

    <div class="settings-group">
      <div class="settings-group-title">Резервная копия</div>
      <p class="settings-desc">Все данные хранятся локально в этом браузере. Экспортируй JSON, чтобы не потерять прогресс.</p>
      <div class="settings-row">
        <button type="button" class="btn btn-secondary btn-sm" id="export-json-btn">
          ${icons.download(14)} Скачать JSON
        </button>
        <label class="btn btn-secondary btn-sm" style="cursor:pointer;">
          ${icons.upload(14)} Импорт JSON
          <input type="file" id="import-json-input" accept="application/json,.json" hidden />
        </label>
      </div>
    </div>

    <div class="divider"></div>

    <div class="settings-group">
      <div class="settings-group-title">Управление данными</div>
      <div class="settings-row">
        <button type="button" class="btn btn-primary btn-sm" id="organize-cal-btn">
          Подкрасить пары и убрать 4 демо-события
        </button>
        <button type="button" class="btn btn-secondary btn-sm" id="load-personal-plan-btn">
          ${confirmResetArmed === 'personal' ? 'Загрузить мой план?' : 'Загрузить мой план'}
        </button>
        <button type="button" class="btn btn-secondary btn-sm" id="clear-except-cal-btn">
          ${confirmResetArmed === 'keepCal' ? 'Точно оставить только календарь?' : 'Очистить всё, кроме календаря'}
        </button>
        <button type="button" class="btn btn-secondary btn-sm" id="load-demo-btn">
          ${confirmResetArmed === 'demo' ? 'Точно загрузить демо?' : 'Загрузить демо-данные'}
        </button>
        <button type="button" class="btn btn-danger btn-sm" id="clear-all-btn">
          ${confirmResetArmed === 'clear' ? 'Точно очистить всё?' : 'Очистить всё'}
        </button>
      </div>
      <p class="settings-desc" style="font-size:11.5px;">Горячие клавиши: <code>1</code>–<code>7</code> для переключения разделов, <code>Пробел</code> — перевернуть карточку, <code>Esc</code> закрывает окно.</p>
    </div>
  `;

  settingsBodyEl.querySelectorAll('[data-theme-pref]').forEach((btn) => {
    btn.addEventListener('click', () => {
      getState().settings.theme = btn.dataset.themePref;
      commit(true);
      renderSettingsBody();
    });
  });

  settingsBodyEl.querySelector('#export-json-btn').addEventListener('click', () => {
    const blob = new Blob([exportBackupJson()], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    const date = new Date().toISOString().slice(0, 10);
    a.href = url;
    a.download = `yasno-backup-${date}.json`;
    a.click();
    URL.revokeObjectURL(url);
    toast('Бэкап сохранён');
  });

  settingsBodyEl.querySelector('#import-json-input').addEventListener('change', (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result));
        if (!validateBackupObject(parsed)) {
          toast('Неверный формат файла');
          return;
        }
        replaceState(parsed);
        renderSettingsBody();
        toast('Данные успешно импортированы');
      } catch {
        toast('Не удалось прочитать JSON');
      }
    };
    reader.readAsText(file);
  });

  settingsBodyEl.querySelector('#organize-cal-btn').addEventListener('click', () => {
    const res = organizeUserCalendar();
    closeSettings();
    toast(`Обновлено слотов: ${res.retagged} · убрано демо-событий: ${res.removedDemo}`);
  });

  settingsBodyEl.querySelector('#load-personal-plan-btn').addEventListener('click', () => {
    if (confirmResetArmed !== 'personal') {
      confirmResetArmed = 'personal';
      renderSettingsBody();
      return;
    }
    confirmResetArmed = null;
    loadPersonalPlan();
    closeSettings();
    toast('Твои цели и привычки загружены');
  });

  settingsBodyEl.querySelector('#clear-except-cal-btn').addEventListener('click', () => {
    if (confirmResetArmed !== 'keepCal') {
      confirmResetArmed = 'keepCal';
      renderSettingsBody();
      return;
    }
    confirmResetArmed = null;
    clearNonCalendarData();
    closeSettings();
    toast('Очищено всё, кроме календаря');
  });

  settingsBodyEl.querySelector('#load-demo-btn').addEventListener('click', () => {
    if (confirmResetArmed !== 'demo') {
      confirmResetArmed = 'demo';
      renderSettingsBody();
      return;
    }
    confirmResetArmed = null;
    replaceState(createDemoState());
    closeSettings();
    toast('Демо-данные загружены');
  });

  settingsBodyEl.querySelector('#clear-all-btn').addEventListener('click', () => {
    if (confirmResetArmed !== 'clear') {
      confirmResetArmed = 'clear';
      renderSettingsBody();
      return;
    }
    confirmResetArmed = null;
    const theme = getState().settings.theme;
    const empty = createEmptyState();
    empty.settings.theme = theme;
    replaceState(empty);
    closeSettings();
    toast('Все данные очищены');
  });
}

function openSettings() {
  confirmResetArmed = null;
  renderSettingsBody();
  settingsModal.hidden = false;
}

function closeSettings() {
  confirmResetArmed = null;
  settingsModal.hidden = true;
}

// Shell event bindings
settingsOpenBtn.innerHTML = icons.settings(18);
if (mobileSettingsBtn) mobileSettingsBtn.innerHTML = icons.settings(18);
settingsCloseBtn.innerHTML = icons.x(17);

const toggleThemeHandler = () => {
  const currentResolved = resolveTheme(getState().settings?.theme || 'system');
  getState().settings.theme = currentResolved === 'dark' ? 'light' : 'dark';
  commit(true);
};

themeToggleBtn.addEventListener('click', toggleThemeHandler);
mobileThemeBtn?.addEventListener('click', toggleThemeHandler);

settingsOpenBtn.addEventListener('click', openSettings);
mobileSettingsBtn?.addEventListener('click', openSettings);
settingsCloseBtn.addEventListener('click', closeSettings);
settingsModal.addEventListener('click', (e) => {
  if (e.target === settingsModal) closeSettings();
});

mediaDark.addEventListener('change', () => {
  if ((getState().settings?.theme || 'system') === 'system') applyTheme();
});

window.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && !settingsModal.hidden) {
    closeSettings();
    return;
  }
  const tag = document.activeElement?.tagName;
  if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || document.activeElement?.isContentEditable) {
    return;
  }
  if (!settingsModal.hidden || e.metaKey || e.ctrlKey || e.altKey) return;
  if (e.code === 'Space' && activeTab === 'chinese') {
    if (handleChineseSpaceKey()) e.preventDefault();
    return;
  }
  const tab = TABS.find((t) => t.key === e.key);
  if (tab) setTab(tab.id);
});

window.addEventListener('hashchange', () => {
  const next = getInitialTab();
  if (next !== activeTab) {
    activeTab = next;
    renderAll();
  }
});

subscribe(() => {
  applyTheme();
  renderNav();
  renderActiveView();
});

renderAll();

if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js').catch(() => {
      // Ignore SW errors in restricted preview contexts
    });
  });
}
