/**
 * Șahist — service worker. La fiecare versiune publicată se schimbă VERSION.
 * Motorul Stockfish stă într-un cache separat, ca să nu se descarce din nou la fiecare actualizare.
 */
const VERSION = 'sahist-v8';
const ENGINE = 'sahist-engine-18';
const ASSETS = ['./', 'index.html', 'manifest.json', 'css/app.css',
  'js/theme.js', 'js/rules.js', 'js/store.js', 'js/pieces.js', 'js/engine.js', 'js/sound.js', 'js/board.js', 'js/data-lessons.js', 'js/data-puzzles.js',
  'js/ui.js', 'js/play.js', 'js/review.js', 'js/puzzles.js', 'js/learn.js', 'js/progress.js', 'js/app.js',
  'assets/archivo-latin.woff2', 'assets/archivo-latin-ext.woff2', 'assets/icon.svg', 'assets/icon-180.png', 'assets/icon-192.png', 'assets/icon-512.png', 'assets/icon-maskable.png'];

self.addEventListener('install', e => {
  // cache: 'reload' ocolește cache-ul HTTP: altfel se pot amesteca fișiere vechi cu noi
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(ASSETS.map(u => new Request(u, { cache: 'reload' })))));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('sahist-') && k !== VERSION && k !== ENGINE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('message', e => { if (e.data && e.data.type === 'SKIP_WAITING') self.skipWaiting(); });
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  if (u.pathname.includes('/stockfish/')) {
    e.respondWith(caches.open(ENGINE).then(c => c.match(e.request, { ignoreSearch: true })).then(r => r || fetch(e.request)));
    return;
  }
  e.respondWith(caches.open(VERSION).then(c => c.match(e.request.mode === 'navigate' ? 'index.html' : e.request, { ignoreSearch: true })).then(r => r || fetch(e.request)));
});
