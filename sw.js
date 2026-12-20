// Lightweight network-first service worker for offline PWA support (relative paths for GitHub Pages)

const CACHE_NAME = 'yasno-life-os-v1';
const CORE_ASSETS = [
  './',
  './index.html',
  './styles.css',
  './manifest.json',
  './icon.svg',
  './js/app.js',
  './js/store.js',
  './js/icons.js',
  './js/utils.js',
  './js/parsers.js',
  './js/data/boya.js',
  './js/views/today.js',
  './js/views/morning.js',
  './js/views/calendar.js',
  './js/views/goals.js',
  './js/views/habits.js',
  './js/views/chinese.js',
  './js/views/insights.js',
  './js/views/review.js',
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(CORE_ASSETS)).then(() => self.skipWaiting()),
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;
  event.respondWith(
    fetch(event.request)
      .then((res) => {
        if (res && res.ok && res.type === 'basic') {
          const clone = res.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(event.request, clone));
        }
        return res;
      })
      .catch(() => caches.match(event.request).then((cached) => cached || caches.match('./index.html'))),
  );
});
