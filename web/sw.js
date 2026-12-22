/* 알지톡 오프라인 캐시 — 서버 /app/ 웹앱 전용. 새 버전 배포 시 CACHE 이름 변경 */
const CACHE = 'algetalk-0.41.30'; /* 0.41.30 캐시 이름 갱신 — 0.41.25에 멈춰 옛 화면이 한 번 더 떴다 */
self.addEventListener('install', e => { self.skipWaiting(); });
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(caches.match(e.request).then(hit => {
    const net = fetch(e.request).then(res => {
      if (res && res.ok) { const copy = res.clone(); caches.open(CACHE).then(c => c.put(e.request, copy)); }
      return res;
    }).catch(() => hit);
    return hit || net;
  }));
});
