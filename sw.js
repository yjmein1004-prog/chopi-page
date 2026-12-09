/* 초이의 대시보드 — 오프라인에서도 열리게 하는 캐시 우선 서비스 워커 */
/* index.html이나 그림을 고친 뒤에는 아래 CACHE_VERSION을 v7, v8로 올려 주세요.
   그래야 폰에 예전 화면이 남지 않습니다. */
const CACHE_VERSION = 'v28';
const CACHE_NAME = 'choi-dashboard-' + CACHE_VERSION;

/* 캐시할 파일: 대시보드 본문, 매니페스트, 그림/아이콘 */
const PRECACHE_URLS = [
  './',
  './index.html',
  './manifest.webmanifest',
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

/* 요청: 화면(문서)은 항상 네트워크 최신을 먼저 보고, 실패할 때만 캐시를 쓴다.
   그림·아이콘 같은 파일은 캐시를 먼저 주고 뒤에서 조용히 갱신한다.
   같은 출처(우리 사이트) 요청만 다룬다 — Firebase(gstatic/firebaseio) 같은
   바깥 요청은 그대로 네트워크로 흘려보내 실시간 동기화를 막지 않는다. */
self.addEventListener('fetch', (event) => {
  const req = event.request;

  if (req.method !== 'GET') return;

  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  if (req.mode === 'navigate') {
    event.respondWith(
      fetch(req).then((res) => {
        if (res && res.status === 200) {
          const copy = res.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put('./index.html', copy));
        }
        return res;
      }).catch(() => caches.match(req).then((hit) => hit || caches.match('./index.html')))
    );
    return;
  }

  event.respondWith(
    caches.match(req).then((cached) => {
      const network = fetch(req).then((res) => {
        if (res && res.status === 200 && res.type === 'basic') {
          const copy = res.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(req, copy));
        }
        return res;
      }).catch(() => cached);

      return cached || network;
    })
  );
});
