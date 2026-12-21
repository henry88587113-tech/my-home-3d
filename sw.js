// 🏠 우리 집 · 일상 3D — 서비스 워커 (PWA 앱 설치 · 오프라인 재방문용 핵심 파일 캐시)
// · GitHub Pages 하위 경로(/my-home-3d/)에서도 스코프가 정확히 맞도록 모든 경로를 상대 경로로 씁니다.
// · HTML·CSS·JS(앱 껍데기)는 항상 네트워크 우선(no-cache 재검증) → 오프라인일 때만 캐시 사용.
//   (옛 캐시가 폰에 남아 새 배포가 늦게 보이던 문제를 막기 위해 network-first)
// · 나머지 요청(이미지 등)은 서비스 워커가 가로채지 않습니다.
const VERSION = 'myhome3d-v4-2026-12-21-landscape1';
const V = '20261221-landscape1';
const CORE = [
  './',
  './index.html',
  `./css/style.css?v=${V}`,
  `./js/app.js?v=${V}`,
  `./js/core/i18n.js?v=${V}`,
  `./js/data/i18n-dict.js?v=${V}`,
  './js/core/pwa.js?v=' + V,
  `./js/core/tts.js?v=${V}`,
  `./js/core/neural-tts.js?v=${V}`,
  './js/core/webgl-fallback.js?v=' + V,
  `./js/core/error-reporter.js?v=${V}`,
  './js/vendor/three.module.min.js',
  './js/vendor/xlsx.full.min.js',
  './manifest.webmanifest',
  './assets/icon-192.png',
  './assets/icon-512.png',
];
const CORE_PATHS = new Set(CORE.map((p) => new URL(p, self.location.href).pathname));
const SCOPE_PATH = new URL('./', self.location.href).pathname;

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(VERSION)
      .then((cache) => Promise.all(CORE.map((u) => cache.add(new Request(u, { cache: 'reload' })).catch(() => {}))))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== VERSION).map((k) => caches.delete(k)))).then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  const isNav = req.mode === 'navigate' && url.pathname.startsWith(SCOPE_PATH);
  const isAppCode = url.pathname.startsWith(SCOPE_PATH + 'js/') || url.pathname.startsWith(SCOPE_PATH + 'css/');
  const isCore = isNav || CORE_PATHS.has(url.pathname) || isAppCode;
  if (!isCore) return;
  event.respondWith(
    fetch(req, CORE_PATHS.has(url.pathname) || isNav ? { cache: 'no-cache' } : undefined).then((res) => {
      if (res && res.ok) { const copy = res.clone(); caches.open(VERSION).then((c) => c.put(req, copy)).catch(() => {}); }
      return res;
    }).catch(() => caches.match(req)
      .then((hit) => hit || caches.match(req, { ignoreSearch: true }))
      .then((hit) => hit || (isNav ? caches.match('./index.html') : undefined)))
  );
});
