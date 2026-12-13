/* 알지톡 웹앱(서버 /app/) 오프라인 캐시 — 아이폰 "홈 화면에 추가" 로 쓸 때 인터넷이 끊겨도 앱이 열리게 한다.
   이 폴더(scope) 안의 파일만 다룬다. 서버 API(/api/)·관리자(/admin/) 요청은 건드리지 않는다.
   전략: 캐시에 있으면 바로 쓰고 뒤에서 새 파일로 바꿔 둔다(stale-while-revalidate). 버전이 바뀌면 옛 캐시를 지운다. */
const CACHE = 'algetalk-app-0.12.0';
const SHELL = ['./', './index.html', './app.css', './features.css', './config.js', './assets.js', './screens.js', './talisman-data.js', './talisman.js', './naming.js', './pang.js', './sns.js',
  './engine.js', './app.js', './sync.js', './native-bridge.js', './img/dosa-face.webp', './img/dosa-hero.webp', './img/tal/cover.webp',
  './fonts/fonts.css', './manifest.webmanifest', './icons/icon-180.png', './icons/icon-192.png', './icons/icon-512.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k.startsWith('algetalk-app-') && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET' || !req.url.startsWith(self.registration.scope)) return;
  e.respondWith(caches.open(CACHE).then(async c => {
    const hit = await c.match(req, { ignoreSearch: true });
    const net = fetch(req).then(r => { if (r && r.ok && r.type === 'basic') c.put(req, r.clone()); return r; }).catch(() => null);
    if (hit) { e.waitUntil(net); return hit; }
    const r = await net;
    if (r) return r;
    if (req.mode === 'navigate') { const idx = await c.match('./index.html'); if (idx) return idx; }
    return new Response('오프라인', { status: 503, headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
  }));
});
