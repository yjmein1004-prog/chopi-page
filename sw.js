/* 초이의 대시보드 — 오프라인에서도 열리게 하는 캐시 우선 서비스 워커 */
/* index.html이나 그림을 고친 뒤에는 아래 CACHE_VERSION을 v2, v3로 올려 주세요.
   그래야 폰에 예전 화면이 남지 않습니다. */
const CACHE_VERSION = 'v1';
const CACHE_NAME = 'choi-dashboard-' + CACHE_VERSION;

/* 캐시할 파일: 대시보드 본문, 매니페스트, 그림/아이콘 */
const PRECACHE_URLS = [
  './',
  './index.html',
  './manifest.webmanifest',
  './assets/hero.png',
  './assets/icon-192.png',
  './assets/icon-512.png',
  './assets/icon-180.png'
];

/* 설치: 필요한 파일을 미리 받아 둔다 */
self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => cache.addAll(PRECACHE_URLS))
      .then(() => self.skipWaiting())
  );
});

/* 활성화: 이전 버전 캐시를 지운다 */
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(
        keys
          .filter((key) => key.startsWith('choi-dashboard-') && key !== CACHE_NAME)
          .map((key) => caches.delete(key))
      ))
      .then(() => self.clients.claim())
  );
});

/* 요청: 캐시 우선, 없으면 네트워크. 성공한 응답은 캐시에 담아 둔다 */
self.addEventListener('fetch', (event) => {
  const req = event.request;

  if (req.method !== 'GET') return;

  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  event.respondWith(
    caches.match(req).then((cached) => {
      if (cached) return cached;

      return fetch(req).then((res) => {
        if (res && res.status === 200 && res.type === 'basic') {
          const copy = res.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(req, copy));
        }
        return res;
      }).catch(() => {
        /* 오프라인에서 문서를 찾을 때는 캐시된 index.html을 보여 준다 */
        if (req.mode === 'navigate') return caches.match('./index.html');
        return Response.error();
      });
    })
  );
});
