// 電波がないときも開けるよう、画面の部品を端末に置く（記録は扱わない）
// app の中を直して公開するときは、必ず下の番号を上げる
const PRE = 'yaritaikoto-board-', NAME = PRE + '1.1.0';
const FILES = ['./', 'index.html', 'store.js', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png', 'icon-180.png',
  'p1.webp', 'p2.webp', 'p3.webp', 's1.webp', 's2.webp', 's3.webp', 'c1.webp', 'c2.webp', 'c3.webp',
  'fonts/zen-maru-gothic-500.woff2', 'fonts/zen-maru-gothic-700.woff2', 'fonts/zen-maru-gothic-latin-500.woff2', 'fonts/zen-maru-gothic-latin-700.woff2'];
addEventListener('install', e => { skipWaiting(); e.waitUntil(caches.open(NAME).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' }))))); });
addEventListener('activate', e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith(PRE) && k !== NAME).map(k => caches.delete(k)))).then(() => clients.claim())));
addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  e.respondWith(caches.open(NAME).then(c => c.match(e.request, { ignoreSearch: true })).then(r => r || fetch(e.request)));
});
