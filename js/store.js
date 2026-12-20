// LocalStorage state store (v2) with schedule, events, sleep/morning check-in & analytics

import { addDays, fromDateKey, getMonthKey, getWeekInfo, toDateKey, uid } from './utils.js';

export const STORAGE_KEY = 'yasno_life_os_v1';

export const CATEGORIES = [
  { id: 'study', label: 'Учёба' },
  { id: 'health', label: 'Здоровье' },
  { id: 'work', label: 'Дела' },
  { id: 'life', label: 'Личное' },
  { id: 'money', label: 'Финансы' },
];

export const HABIT_SLOTS = ['Утро', 'День', 'Вечер', 'Любое'];

export const SCHEDULE_KINDS = [
  { id: 'lecture', label: 'Лекция' },
  { id: 'practice', label: 'Практика' },
  { id: 'seminar', label: 'Семинар' },
  { id: 'study', label: 'Учёба' },
  { id: 'personal', label: 'Личное' },
  { id: 'rest', label: 'Отдых' },
];

export const WEEKDAYS_SHORT = ['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Вс'];
export const WEEKDAYS_FULL = [
  'Понедельник', 'Вторник', 'Среда', 'Четверг', 'Пятница', 'Суббота', 'Воскресенье',
];

export function createEmptyState() {
  return {
    version: 2,
    settings: {
      theme: 'system',
    },
    days: {},
    goals: [],
    habits: [],
    habitLogs: {},
    reviews: {},
    schedule: [], // [{ id, day: 0..6 (Mon..Sun), start: '09:00', end: '10:30', title, location, kind }]
    events: [],   // [{ id, date: 'YYYY-MM-DD', start, end, title, location, kind }]
    flashcards: {
      progress: {}, // { [cardId]: { reps, interval, ease, due: 'YYYY-MM-DD' } }
      custom: [],   // [{ id, lesson: 'custom', hanzi, pinyin, ru, pos }]
      reviewedToday: {}, // { [dateKey]: count }
    },
  };
}

export function createDemoSchedule() {
  return [
    { id: uid('cls'), day: 0, start: '09:00', end: '10:30', title: 'Математический анализ', location: 'Ауд. 214', kind: 'lecture' },
    { id: uid('cls'), day: 0, start: '11:00', end: '12:30', title: 'Алгоритмы и структуры', location: 'Ауд. 308', kind: 'practice' },
    { id: uid('cls'), day: 0, start: '15:00', end: '16:30', title: 'Английский язык', location: 'Каб. 112', kind: 'seminar' },
    { id: uid('cls'), day: 1, start: '10:00', end: '11:30', title: 'Базы данных', location: 'Ауд. 405', kind: 'lecture' },
    { id: uid('cls'), day: 1, start: '13:00', end: '14:30', title: 'Веб-разработка', location: 'Лаб. 201', kind: 'practice' },
    { id: uid('cls'), day: 2, start: '09:30', end: '11:00', title: 'Академическое письмо', location: 'Ауд. 118', kind: 'seminar' },
    { id: uid('cls'), day: 2, start: '14:00', end: '15:30', title: 'Самостоятельная учёба', location: 'Библиотека', kind: 'study' },
    { id: uid('cls'), day: 3, start: '10:00', end: '11:30', title: 'Алгоритмы и структуры', location: 'Ауд. 308', kind: 'lecture' },
    { id: uid('cls'), day: 3, start: '12:00', end: '13:30', title: 'Базы данных (лаба)', location: 'Лаб. 204', kind: 'practice' },
    { id: uid('cls'), day: 3, start: '18:00', end: '19:15', title: 'Спорт / прогулка', location: 'Парк', kind: 'rest' },
    { id: uid('cls'), day: 4, start: '09:00', end: '10:30', title: 'Математический анализ', location: 'Ауд. 210', kind: 'practice' },
    { id: uid('cls'), day: 4, start: '11:00', end: '12:30', title: 'Английский язык', location: 'Zoom', kind: 'seminar' },
    { id: uid('cls'), day: 5, start: '11:00', end: '13:00', title: 'Личный проект / учёба', location: 'Дом', kind: 'study' },
    { id: uid('cls'), day: 6, start: '16:00', end: '17:00', title: 'Планирование недели', location: 'Ясно Life OS', kind: 'personal' },
  ];
}

export function createDemoEvents(todayKey = toDateKey()) {
  return [
    { id: uid('evt'), date: todayKey, start: '19:00', end: '20:00', title: 'Разобрать план на новую неделю', location: 'Дом', kind: 'personal' },
    { id: uid('evt'), date: addDays(todayKey, 2), start: '14:00', end: '15:30', title: 'Контрольная по матанализу', location: 'Ауд. 214', kind: 'study' },
    { id: uid('evt'), date: addDays(todayKey, 4), start: '18:00', end: '19:00', title: 'Встреча с друзьями', location: 'Кофейня', kind: 'rest' },
    { id: uid('evt'), date: addDays(todayKey, 6), start: '', end: '', title: 'Дедлайн практической работы', location: 'LMS', kind: 'study' },
  ];
}

export function createDemoDayMetrics(todayKey = toDateKey()) {
  // Realistic 14-day sleep, energy, mood, and habit pattern so charts feel alive immediately
  const samples = [
    { o: -13, sleep: 6.5, q: 3, energy: 3, mood: 3, score: 3 },
    { o: -12, sleep: 7.5, q: 4, energy: 4, mood: 4, score: 4 },
    { o: -11, sleep: 8.0, q: 5, energy: 5, mood: 4, score: 5 },
    { o: -10, sleep: 6.0, q: 2, energy: 2, mood: 3, score: 3 },
    { o: -9,  sleep: 7.0, q: 3, energy: 3, mood: 3, score: 3 },
    { o: -8,  sleep: 8.0, q: 4, energy: 4, mood: 5, score: 4 },
    { o: -7,  sleep: 7.5, q: 4, energy: 4, mood: 4, score: 4 },
    { o: -6,  sleep: 8.0, q: 5, energy: 4, mood: 4, score: 4 },
    { o: -5,  sleep: 6.0, q: 3, energy: 3, mood: 3, score: 3 },
    { o: -4,  sleep: 8.5, q: 5, energy: 5, mood: 5, score: 5 },
    { o: -3,  sleep: 7.5, q: 4, energy: 4, mood: 4, score: 4 },
    { o: -2,  sleep: 8.0, q: 4, energy: 4, mood: 5, score: 4 },
    { o: -1,  sleep: 8.0, q: 5, energy: 5, mood: 4, score: 4 },
    { o: 0,   sleep: 7.5, q: 4, energy: 4, mood: 4, score: 0 },
  ];
  return samples.map((s) => ({ ...s, key: addDays(todayKey, s.o) }));
}

export function createDemoState() {
  const today = toDateKey();
  const yesterday = addDays(today, -1);
  const monthKey = getMonthKey();
  const weekKey = getWeekInfo().key;

  const h1 = 'hab_water';
  const h2 = 'hab_read';
  const h3 = 'hab_walk';
  const h4 = 'hab_study';
  const h5 = 'hab_sleep';

  const habitLogs = {};
  const setLogs = (offset, ids) => {
    const key = addDays(today, offset);
    habitLogs[key] = {};
    ids.forEach((id) => {
      habitLogs[key][id] = true;
    });
  };

  setLogs(-13, [h1, h3]);
  setLogs(-12, [h1, h2, h4]);
  setLogs(-11, [h1, h2, h3, h4, h5]);
  setLogs(-10, [h1]);
  setLogs(-9, [h1, h2, h3]);
  setLogs(-8, [h1, h2, h3, h5]);
  setLogs(-7, [h1, h2, h4, h5]);
  setLogs(-6, [h1, h2, h3, h4]);
  setLogs(-5, [h1, h2, h5]);
  setLogs(-4, [h1, h2, h3, h4, h5]);
  setLogs(-3, [h1, h3, h4, h5]);
  setLogs(-2, [h1, h2, h3, h5]);
  setLogs(-1, [h1, h2, h3, h4, h5]);
  setLogs(0, [h1, h2]);

  const days = {};
  const reviews = {};
  createDemoDayMetrics(today).forEach((s) => {
    days[s.key] = {
      focus: s.key === today ? 'Закрыть одну важную учебную тему без отвлечений' : '',
      focusDone: false,
      tasks: s.key === today
        ? [
            { id: uid('t'), text: 'Разобрать заметки и выписать 3 главные мысли', done: true },
            { id: uid('t'), text: 'Пройтись 25 минут на свежем воздухе', done: false },
            { id: uid('t'), text: 'Сделать короткий вечерний разбор перед сном', done: false },
          ]
        : s.key === yesterday
          ? [
              { id: uid('t'), text: 'Подготовить вопросы к семинару по английскому', done: false },
              { id: uid('t'), text: 'Проверить дедлайны на следующую неделю', done: true },
            ]
          : [],
      energy: s.energy,
      mood: s.mood,
      sleepHours: s.sleep,
      sleepQuality: s.q,
      intention: s.key === today ? 'Спокойно, без спешки и телефона в руках' : '',
      morningDone: false,
      scratchpad: s.key === today ? 'Идея: попробовать учить новые термины по 10 минут утром за кофе.' : '',
    };

    if (s.score > 0 && s.key !== yesterday) {
      reviews[s.key] = {
        score: s.score,
        wins: [],
        worked: '',
        improve: '',
        tomorrowFocus: '',
        updatedAt: new Date().toISOString(),
      };
    }
  });

  reviews[yesterday] = {
    score: 4,
    wins: [
      'Закрыл все 5 привычек впервые за неделю',
      'Спокойно позанимался без телефона в руке',
      'Успел хорошо погулять днём',
    ],
    worked: 'Очень помогло выбрать одну главную задачу с утра и не распыляться на мелкие.',
    improve: 'Лечь пораньше, чтобы с утра не было тяжелого старта.',
    tomorrowFocus: 'Закрыть одну важную учебную тему без отвлечений',
    updatedAt: new Date().toISOString(),
  };

  return {
    version: 2,
    settings: {
      theme: 'system',
    },
    days,
    goals: [
      {
        id: uid('g'),
        scope: 'month',
        periodKey: monthKey,
        title: 'Выстроить стабильный режим сна и утренней энергии',
        category: 'health',
        progress: 0,
        steps: [
          { id: uid('s'), text: 'Ложиться до 23:30 минимум 5 дней подряд', done: true },
          { id: uid('s'), text: 'Убирать телефон за 30 минут до сна', done: false },
          { id: uid('s'), text: 'Продержать 14 дней утреннюю прогулку или зарядку', done: false },
        ],
        createdAt: today,
      },
      {
        id: uid('g'),
        scope: 'month',
        periodKey: monthKey,
        title: 'Закрыть текущий курс и собрать личный конспект',
        category: 'study',
        progress: 0,
        steps: [
          { id: uid('s'), text: 'Посмотреть и законспектировать модули 1–3', done: true },
          { id: uid('s'), text: 'Решить практическое задание по модулю 4', done: false },
          { id: uid('s'), text: 'Повторить ключевые карточки перед итогом', done: false },
        ],
        createdAt: today,
      },
      {
        id: uid('g'),
        scope: 'week',
        periodKey: weekKey,
        title: 'Три сессии глубокого фокуса по 45 минут',
        category: 'work',
        progress: 33,
        steps: [
          { id: uid('s'), text: 'Сессия #1 — разобрать теорию', done: true },
          { id: uid('s'), text: 'Сессия #2 — практика', done: false },
          { id: uid('s'), text: 'Сессия #3 — итог и заметки', done: false },
        ],
        createdAt: today,
      },
      {
        id: uid('g'),
        scope: 'week',
        periodKey: weekKey,
        title: 'Привести в порядок личные траты и подписки',
        category: 'money',
        progress: 0,
        steps: [
          { id: uid('s'), text: 'Отключить лишние подписки', done: false },
          { id: uid('s'), text: 'Записать бюджет на следующую неделю', done: false },
        ],
        createdAt: today,
      },
    ],
    habits: [
      { id: h1, title: 'Стакан воды утром', slot: 'Утро', createdAt: addDays(today, -14) },
      { id: h2, title: '20 минут чтения', slot: 'День', createdAt: addDays(today, -14) },
      { id: h3, title: 'Прогулка / движение 30 мин', slot: 'День', createdAt: addDays(today, -14) },
      { id: h4, title: 'Учебный фокус 45 мин', slot: 'Утро', createdAt: addDays(today, -14) },
      { id: h5, title: 'Без экранов перед сном', slot: 'Вечер', createdAt: addDays(today, -14) },
    ],
    habitLogs,
    reviews,
    schedule: createDemoSchedule(),
    events: createDemoEvents(today),
  };
}

let state = loadState();
const listeners = new Set();

function migrateState(raw) {
  const base = createEmptyState();
  const next = {
    ...base,
    ...raw,
    version: 2,
    settings: { ...base.settings, ...(raw.settings || {}) },
    days: raw.days && typeof raw.days === 'object' ? raw.days : {},
    goals: Array.isArray(raw.goals) ? raw.goals : [],
    habits: Array.isArray(raw.habits) ? raw.habits : [],
    habitLogs: raw.habitLogs && typeof raw.habitLogs === 'object' ? raw.habitLogs : {},
    reviews: raw.reviews && typeof raw.reviews === 'object' ? raw.reviews : {},
    schedule: Array.isArray(raw.schedule) ? raw.schedule : createDemoSchedule(),
    events: Array.isArray(raw.events) ? raw.events : createDemoEvents(toDateKey()),
    flashcards: {
      progress: raw.flashcards?.progress && typeof raw.flashcards.progress === 'object' ? raw.flashcards.progress : {},
      custom: Array.isArray(raw.flashcards?.custom) ? raw.flashcards.custom : [],
      reviewedToday: raw.flashcards?.reviewedToday && typeof raw.flashcards.reviewedToday === 'object' ? raw.flashcards.reviewedToday : {},
    },
  };
  return next;
}

function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      const demo = createDemoState();
      localStorage.setItem(STORAGE_KEY, JSON.stringify(demo));
      return demo;
    }
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') throw new Error('Invalid state');
    const migrated = migrateState(parsed);
    if ((parsed.version || 1) < 2) {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(migrated));
    }
    return migrated;
  } catch {
    return createDemoState();
  }
}

function saveState() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore quota errors gracefully
  }
}

export function getState() {
  return state;
}

export function subscribe(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

export function commit(notify = true) {
  saveState();
  if (notify) {
    listeners.forEach((fn) => fn(state));
  }
}

export function replaceState(next) {
  state = migrateState(next);
  commit(true);
}

export function clearNonCalendarData() {
  state = {
    version: 2,
    settings: { ...(state.settings || { theme: 'system' }) },
    days: {},
    goals: [],
    habits: [],
    habitLogs: {},
    reviews: {},
    schedule: Array.isArray(state.schedule) ? state.schedule : [],
    events: Array.isArray(state.events) ? state.events : [],
  };
  commit(true);
}

/** Loads the user's tailored exam, Boya Chinese Ch.13+, gym & iman goals/habits without touching calendar data */
export function loadPersonalPlan() {
  const today = toDateKey();
  const monthKey = getMonthKey();
  const weekKey = getWeekInfo().key;

  const newGoals = [
    // Month goals (through exams ~ Jan 10)
    {
      id: uid('g'),
      scope: 'month',
      periodKey: monthKey,
      title: 'Уверенно сдать Calculus I и Linear Algebra',
      category: 'study',
      progress: 0,
      steps: [
        { id: uid('s'), text: 'Неделя 2/4: MVT, Лопиталь, ранг и базис', done: false },
        { id: uid('s'), text: 'Неделя 3/4: интегралы, собств. значения и Грам–Шмидт', done: false },
        { id: uid('s'), text: 'Пройти по 1 пробному экзамену на время', done: false },
        { id: uid('s'), text: 'Разобрать ошибки пробников и собрать лист формул', done: false },
      ],
      createdAt: today,
    },
    {
      id: uid('g'),
      scope: 'month',
      periodKey: monthKey,
      title: 'Подготовиться к экзамену по C Programming',
      category: 'study',
      progress: 0,
      steps: [
        { id: uid('s'), text: 'Массивы, указатели (* и &) и строки (string.h)', done: false },
        { id: uid('s'), text: 'Структуры (struct) и работа с файлами', done: false },
        { id: uid('s'), text: 'Прорешать Sample Test и трассировку кода', done: false },
        { id: uid('s'), text: 'Написать пробный экзамен на время', done: false },
      ],
      createdAt: today,
    },
    {
      id: uid('g'),
      scope: 'month',
      periodKey: monthKey,
      title: 'Boya Chinese I: с 13 урока до готовности к экзамену',
      category: 'study',
      progress: 0,
      steps: [
        { id: uid('s'), text: 'Урок 13: 我去图书馆借书 — слова и иероглифы', done: false },
        { id: uid('s'), text: 'Урок 14: 我喜欢浅颜色的 — слова и иероглифы', done: false },
        { id: uid('s'), text: 'Урок 15: 明天是我朋友的生日 (повтор Unit 3)', done: false },
        { id: uid('s'), text: 'Повторить иероглифы и лексику уроков 1–12', done: false },
        { id: uid('s'), text: 'Пройти пробный тест по аудированию и лексике', done: false },
      ],
      createdAt: today,
    },
    {
      id: uid('g'),
      scope: 'month',
      periodKey: monthKey,
      title: 'Зал через день — 4 раза в неделю (старт с Пн)',
      category: 'health',
      progress: 0,
      steps: [
        { id: uid('s'), text: 'Неделя 21–27 дек: Пн, Ср, Пт, Вс', done: false },
        { id: uid('s'), text: 'Неделя 28 дек–3 янв: 4 тренировки через день', done: false },
        { id: uid('s'), text: 'Удержать ритм на экзаменационной неделе (4–10 янв)', done: false },
      ],
      createdAt: today,
    },
    {
      id: uid('g'),
      scope: 'month',
      periodKey: monthKey,
      title: 'Укрепить иман: намазы, азкары и Коран',
      category: 'life',
      progress: 0,
      steps: [
        { id: uid('s'), text: '7 дней подряд все 5 намазов вовремя', done: false },
        { id: uid('s'), text: '7 дней подряд утренние азкары', done: false },
        { id: uid('s'), text: '14 дней чтения Корана перед сном', done: false },
      ],
      createdAt: today,
    },
    // Week goals (Week 2/4: Dec 21–27)
    {
      id: uid('g'),
      scope: 'week',
      periodKey: weekKey,
      title: 'Закрыть учебные блоки Недели 2/4',
      category: 'study',
      progress: 0,
      steps: [
        { id: uid('s'), text: 'C: массивы, указатели и строки (string.h)', done: false },
        { id: uid('s'), text: 'Calculus I: MVT, Лопиталь, экстремумы, интеграл', done: false },
        { id: uid('s'), text: 'Linear Algebra: ранг, векторные пространства, базис', done: false },
        { id: uid('s'), text: 'Boya Chinese: уроки 13–15 (иероглифы и аудирование)', done: false },
      ],
      createdAt: today,
    },
    {
      id: uid('g'),
      scope: 'week',
      periodKey: weekKey,
      title: 'Зал через день: Пн, Ср, Пт, Вс',
      category: 'health',
      progress: 0,
      steps: [
        { id: uid('s'), text: 'Пн (21 дек) — тренировка #1', done: false },
        { id: uid('s'), text: 'Ср (23 дек) — тренировка #2', done: false },
        { id: uid('s'), text: 'Пт (25 дек) — тренировка #3', done: false },
        { id: uid('s'), text: 'Вс (27 дек) — тренировка #4', done: false },
      ],
      createdAt: today,
    },
    {
      id: uid('g'),
      scope: 'week',
      periodKey: weekKey,
      title: 'Неделя спокойного имана без пропусков',
      category: 'life',
      progress: 0,
      steps: [
        { id: uid('s'), text: '7/7 утренние азкары', done: false },
        { id: uid('s'), text: '7/7 чтение Корана перед сном', done: false },
        { id: uid('s'), text: 'Джума в пятницу (12:00)', done: false },
      ],
      createdAt: today,
    },
  ];

  const newHabits = [
    { id: uid('hab'), title: 'Азкары утром', slot: 'Утро', createdAt: today },
    { id: uid('hab'), title: 'Иероглифы Boya Ch.13+ (15–20 шт.)', slot: 'Утро', createdAt: today },
    { id: uid('hab'), title: 'Мини-практика: C / Calculus / Алгебра', slot: 'День', createdAt: today },
    { id: uid('hab'), title: '5 намазов вовремя', slot: 'Любое', createdAt: today },
    { id: uid('hab'), title: 'Зал (через день: Пн, Ср, Пт, Вс)', slot: 'Вечер', createdAt: today },
    { id: uid('hab'), title: 'Чтение Корана перед сном', slot: 'Вечер', createdAt: today },
  ];

  state.goals = newGoals;
  state.habits = newHabits;
  state.habitLogs = {};
  commit(true);
}

/** Auto-colorizes classes/breaks/study events and removes the 4 leftover December demo events */
export function organizeUserCalendar() {
  const demoEventPairs = new Set([
    '2026-12-20|Разобрать план на новую неделю',
    '2026-12-22|Контрольная по матанализу',
    '2026-12-24|Встреча с друзьями',
    '2026-12-26|Дедлайн практической работы',
  ]);

  const beforeEvents = state.events.length;
  state.events = state.events.filter((e) => !demoEventPairs.has(`${e.date}|${e.title}`));
  const removedDemo = beforeEvents - state.events.length;

  let retagged = 0;

  const classifyScheduleTitle = (title = '') => {
    const t = title.toLowerCase();
    if (/перерыв|окно|зухр|джума|магриб|иша|фаджр|обед|ужин|зал|отдых|свободн/.test(t)) return 'rest';
    if (/listening|outline of china|аудирован|семин/.test(t)) return 'seminar';
    if (/elementary chinese|calculus|linear algebra|computer science|programming|лекц/.test(t)) return 'lecture';
    if (/практик|лаб/.test(t)) return 'practice';
    if (/учёб|учеб|самоп/.test(t)) return 'study';
    return null;
  };

  state.schedule.forEach((item) => {
    const nextKind = classifyScheduleTitle(item.title);
    if (nextKind && item.kind !== nextKind) {
      item.kind = nextKind;
      retagged += 1;
    }
  });

  state.events.forEach((ev) => {
    const t = (ev.title || '').toLowerCase();
    let nextKind = null;
    if (/elementary chinese i\b.*初级/.test(t) || /微积分|线性代数|计算机/.test(t)) {
      nextKind = 'lecture';
    } else if (/практик|аудирован|пробн|разбор|трассир|кода на время/.test(t)) {
      nextKind = 'practice';
    } else if (/^(c |calculus|linear algebra|chinese)/.test(t)) {
      nextKind = 'study';
    }
    if (nextKind && ev.kind !== nextKind) {
      ev.kind = nextKind;
      retagged += 1;
    }
  });

  commit(true);
  return { retagged, removedDemo };
}

/** Spaced repetition grading (SM-2 lite): grade = 0 (again) | 1 (hard) | 2 (good) | 3 (easy) */
export function reviewFlashcard(cardId, grade) {
  if (!state.flashcards) {
    state.flashcards = { progress: {}, custom: [], reviewedToday: {} };
  }
  const today = toDateKey();
  const prev = state.flashcards.progress[cardId] || { reps: 0, interval: 0, ease: 2.5, due: today };

  let { reps, interval, ease } = prev;
  if (grade === 0) {
    reps = 0;
    interval = 0;
    ease = Math.max(1.3, ease - 0.2);
  } else if (grade === 1) {
    reps += 1;
    interval = reps === 1 ? 1 : Math.max(1, Math.round(interval * 1.2));
    ease = Math.max(1.3, ease - 0.15);
  } else if (grade === 2) {
    reps += 1;
    interval = reps === 1 ? 1 : reps === 2 ? 3 : Math.round(interval * ease);
  } else {
    reps += 1;
    interval = reps === 1 ? 4 : Math.round(interval * ease * 1.3);
    ease = Math.min(3.0, ease + 0.15);
  }

  state.flashcards.progress[cardId] = {
    reps,
    interval,
    ease: Number(ease.toFixed(2)),
    due: interval === 0 ? today : addDays(today, interval),
  };

  state.flashcards.reviewedToday[today] = (state.flashcards.reviewedToday[today] || 0) + 1;
  commit(true);
  return state.flashcards.progress[cardId];
}

export function seedHistoryMetricsIfEmpty() {
  const today = toDateKey();
  const samples = createDemoDayMetrics(today);
  samples.forEach((s) => {
    const day = ensureDay(s.key);
    if (!day.sleepHours) day.sleepHours = s.sleep;
    if (!day.sleepQuality) day.sleepQuality = s.q;
    if (!day.energy) day.energy = s.energy;
    if (!day.mood) day.mood = s.mood;
    if (s.score > 0 && !state.reviews[s.key]) {
      state.reviews[s.key] = {
        score: s.score,
        wins: [],
        worked: '',
        improve: '',
        tomorrowFocus: '',
        updatedAt: new Date().toISOString(),
      };
    }
  });
  commit(true);
}

export function ensureDay(dateKey = toDateKey()) {
  if (!state.days[dateKey]) {
    state.days[dateKey] = {
      focus: '',
      focusDone: false,
      tasks: [],
      energy: 0,
      mood: 0,
      sleepHours: 0,
      sleepQuality: 0,
      intention: '',
      morningDone: false,
      scratchpad: '',
    };
  } else {
    const d = state.days[dateKey];
    if (d.sleepHours === undefined) d.sleepHours = 0;
    if (d.sleepQuality === undefined) d.sleepQuality = 0;
    if (d.intention === undefined) d.intention = '';
    if (d.morningDone === undefined) d.morningDone = false;
  }
  return state.days[dateKey];
}

export function ensureReview(dateKey = toDateKey()) {
  if (!state.reviews[dateKey]) {
    state.reviews[dateKey] = {
      score: 0,
      wins: ['', '', ''],
      worked: '',
      improve: '',
      tomorrowFocus: '',
      updatedAt: '',
    };
  }
  return state.reviews[dateKey];
}

export function getYesterdayUnfinishedTasks(todayKey = toDateKey()) {
  const yKey = addDays(todayKey, -1);
  const yDay = state.days[yKey];
  if (!yDay || !Array.isArray(yDay.tasks)) return [];
  return yDay.tasks.filter((t) => t && !t.done && t.text?.trim());
}

export function isHabitDone(habitId, dateKey = toDateKey()) {
  return Boolean(state.habitLogs?.[dateKey]?.[habitId]);
}

export function toggleHabit(habitId, dateKey = toDateKey()) {
  if (!state.habitLogs[dateKey]) state.habitLogs[dateKey] = {};
  if (state.habitLogs[dateKey][habitId]) {
    delete state.habitLogs[dateKey][habitId];
  } else {
    state.habitLogs[dateKey][habitId] = true;
  }
  commit(true);
}

export function getHabitStreak(habitId, refKey = toDateKey()) {
  let streak = 0;
  let cursor = refKey;
  if (!isHabitDone(habitId, cursor)) {
    cursor = addDays(cursor, -1);
  }
  for (let i = 0; i < 365; i += 1) {
    if (isHabitDone(habitId, cursor)) {
      streak += 1;
      cursor = addDays(cursor, -1);
    } else {
      break;
    }
  }
  return streak;
}

export function getOverallStreak(refKey = toDateKey()) {
  if (!state.habits.length) return 0;
  let streak = 0;
  let cursor = refKey;
  const anyDone = (key) => state.habits.some((h) => isHabitDone(h.id, key));
  if (!anyDone(cursor)) cursor = addDays(cursor, -1);
  for (let i = 0; i < 365; i += 1) {
    if (anyDone(cursor)) {
      streak += 1;
      cursor = addDays(cursor, -1);
    } else {
      break;
    }
  }
  return streak;
}

export function getHabitRate(habitId, days = 14, refKey = toDateKey()) {
  let done = 0;
  for (let i = 0; i < days; i += 1) {
    if (isHabitDone(habitId, addDays(refKey, -i))) done += 1;
  }
  return Math.round((done / days) * 100);
}

export function getGoalProgress(goal) {
  if (goal.steps && goal.steps.length > 0) {
    const done = goal.steps.filter((s) => s.done).length;
    return Math.round((done / goal.steps.length) * 100);
  }
  return Math.max(0, Math.min(100, Number(goal.progress) || 0));
}

export function getTodayHabitStats() {
  const today = toDateKey();
  const total = state.habits.length;
  const done = state.habits.filter((h) => isHabitDone(h.id, today)).length;
  return { done, total, pct: total ? Math.round((done / total) * 100) : 0 };
}

export function getCategoryLabel(catId) {
  return CATEGORIES.find((c) => c.id === catId)?.label || 'Личное';
}

export function getScheduleKindLabel(kindId) {
  return SCHEDULE_KINDS.find((k) => k.id === kindId)?.label || 'Личное';
}

export function timeToMinutes(hhmm) {
  if (!hhmm || !hhmm.includes(':')) return 0;
  const [h, m] = hhmm.split(':').map(Number);
  return (h || 0) * 60 + (m || 0);
}

export function getDurationHours(start, end) {
  const diff = timeToMinutes(end) - timeToMinutes(start);
  return diff > 0 ? diff / 60 : 0;
}

/** Merged agenda for a specific YYYY-MM-DD (recurring weekly schedule + one-off events), sorted by time */
export function getDayAgenda(dateKey = toDateKey()) {
  const dt = fromDateKey(dateKey);
  const monDay = (dt.getDay() + 6) % 7;

  const classes = (state.schedule || [])
    .filter((c) => Number(c.day) === monDay)
    .map((c) => ({ ...c, source: 'schedule' }));

  const events = (state.events || [])
    .filter((e) => e.date === dateKey)
    .map((e) => ({ ...e, source: 'event' }));

  return [...classes, ...events].sort((a, b) => {
    if (!a.start && !b.start) return 0;
    if (!a.start) return -1;
    if (!b.start) return 1;
    return timeToMinutes(a.start) - timeToMinutes(b.start);
  });
}

export function getScheduleHoursBreakdown() {
  const totals = {};
  SCHEDULE_KINDS.forEach((k) => { totals[k.id] = 0; });
  const byDay = [0, 0, 0, 0, 0, 0, 0];

  (state.schedule || []).forEach((item) => {
    const hrs = getDurationHours(item.start, item.end);
    const kind = totals[item.kind] !== undefined ? item.kind : 'personal';
    totals[kind] += hrs;
    if (item.day >= 0 && item.day <= 6) byDay[item.day] += hrs;
  });

  const totalHours = Object.values(totals).reduce((a, b) => a + b, 0);
  const studyHours = (totals.lecture || 0) + (totals.practice || 0) + (totals.seminar || 0) + (totals.study || 0);
  let heaviestDayIdx = -1;
  let maxHrs = 0;
  byDay.forEach((h, i) => {
    if (h > maxHrs) {
      maxHrs = h;
      heaviestDayIdx = i;
    }
  });

  return { totals, byDay, totalHours, studyHours, heaviestDayIdx, maxHrs };
}

export function getAnalytics(numDays = 14) {
  const today = toDateKey();
  const series = [];
  const totalHabits = state.habits.length;

  for (let i = numDays - 1; i >= 0; i -= 1) {
    const key = addDays(today, -i);
    const d = state.days[key] || {};
    const r = state.reviews[key] || {};
    const habitDone = totalHabits ? state.habits.filter((h) => isHabitDone(h.id, key)).length : 0;
    const habitPct = totalHabits ? Math.round((habitDone / totalHabits) * 100) : 0;
    series.push({
      key,
      energy: d.energy || 0,
      mood: d.mood || 0,
      sleepHours: d.sleepHours || 0,
      sleepQuality: d.sleepQuality || 0,
      score: r.score || 0,
      habitDone,
      habitPct,
    });
  }

  const avg = (arr) => (arr.length ? arr.reduce((a, b) => a + b, 0) / arr.length : 0);

  const energyDays = series.filter((s) => s.energy > 0);
  const moodDays = series.filter((s) => s.mood > 0);
  const sleepDays = series.filter((s) => s.sleepHours > 0);
  const scoreDays = series.filter((s) => s.score > 0);

  const avgEnergy = avg(energyDays.map((s) => s.energy));
  const avgMood = avg(moodDays.map((s) => s.mood));
  const avgSleep = avg(sleepDays.map((s) => s.sleepHours));
  const avgScore = avg(scoreDays.map((s) => s.score));
  const avgHabitPct = totalHabits ? Math.round(avg(series.map((s) => s.habitPct))) : 0;

  // Computed insights from actual correlations
  const insights = [];

  const goodSleep = series.filter((s) => s.sleepHours >= 7.5 && s.energy > 0);
  const lowSleep = series.filter((s) => s.sleepHours > 0 && s.sleepHours < 7.5 && s.energy > 0);
  if (goodSleep.length >= 2 && lowSleep.length >= 1) {
    const eHigh = avg(goodSleep.map((s) => s.energy));
    const eLow = avg(lowSleep.map((s) => s.energy));
    const diff = eHigh - eLow;
    insights.push({
      tone: diff >= 0.3 ? 'accent' : 'neutral',
      title: diff >= 0.3 ? 'Сон реально даёт энергию' : 'Стабильный сон',
      body: diff >= 0.3
        ? `После ≥ 7.5 ч сна средняя энергия ${eHigh.toFixed(1)}/5 против ${eLow.toFixed(1)}/5 после короткого сна (+${diff.toFixed(1)}).`
        : `При сне ≥ 7.5 ч энергия в среднем ${eHigh.toFixed(1)}/5, при меньшем — ${eLow.toFixed(1)}/5.`,
    });
  }

  const highHabit = series.filter((s) => s.habitPct >= 60 && s.mood > 0);
  const lowHabit = series.filter((s) => s.habitPct < 60 && s.mood > 0);
  if (totalHabits > 0 && highHabit.length >= 2 && lowHabit.length >= 1) {
    const mHigh = avg(highHabit.map((s) => s.mood));
    const mLow = avg(lowHabit.map((s) => s.mood));
    const diff = mHigh - mLow;
    insights.push({
      tone: diff >= 0.2 ? 'amber' : 'neutral',
      title: 'Привычки и настроение',
      body: `В дни с ≥ 60% привычек настроение в среднем ${mHigh.toFixed(1)}/5 (против ${mLow.toFixed(1)}/5 в остальные дни).`,
    });
  }

  if (state.habits.length > 0) {
    const ranked = state.habits
      .map((h) => ({ ...h, rate: getHabitRate(h.id, numDays, today), streak: getHabitStreak(h.id, today) }))
      .sort((a, b) => b.rate - a.rate);
    const best = ranked[0];
    const weakest = ranked[ranked.length - 1];
    insights.push({
      tone: 'accent',
      title: `Самая устойчивая привычка`,
      body: `«${best.title}» держится на ${best.rate}% за ${numDays} дней (серия: ${best.streak} д).`,
    });
    if (ranked.length > 1 && weakest.rate < best.rate) {
      insights.push({
        tone: 'neutral',
        title: 'Точка роста',
        body: `«${weakest.title}» — ${weakest.rate}%. Попробуй уменьшить шаг до 2 минут, чтобы легче начинать.`,
      });
    }
  }

  const sched = getScheduleHoursBreakdown();
  if (sched.studyHours > 0) {
    insights.push({
      tone: 'neutral',
      title: 'Учебная нагрузка недели',
      body: `В расписании ${sched.studyHours.toFixed(1).replace('.0', '')} ч пар и учёбы. Самый плотный день — ${WEEKDAYS_FULL[sched.heaviestDayIdx]} (${sched.maxHrs.toFixed(1).replace('.0', '')} ч).`,
    });
  }

  return {
    series,
    avgEnergy,
    avgMood,
    avgSleep,
    avgScore,
    avgHabitPct,
    hasMetrics: energyDays.length >= 2 || sleepDays.length >= 2,
    scheduleBreakdown: sched,
    insights,
  };
}

export function exportBackupJson() {
  return JSON.stringify(state, null, 2);
}

export function validateBackupObject(data) {
  if (!data || typeof data !== 'object') return false;
  if (!Array.isArray(data.habits) || !Array.isArray(data.goals)) return false;
  if (typeof data.days !== 'object' || typeof data.habitLogs !== 'object') return false;
  return true;
}
