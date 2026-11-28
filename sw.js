/* 서비스워커 — 오프라인에서도 앱이 열리도록.
 * 온라인일 때는 항상 최신 파일을 먼저 시도(network-first)해서,
 * 단어장을 갱신해 올리면 다음 실행에 바로 반영됩니다. */
const VERSION = 'jvt-v1.1.0';
const CORE = [
  './',
  './index.html',
  './styles.css',
  './manifest.webmanifest',
  './data/vocab.js',
  './js/quiz.js',
  './js/speech.js',
  './js/gemini.js',
  './js/app.js',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/apple-touch-icon.png'
];

self.addEventListener('install', function (e) {
  e.waitUntil(
    caches.open(VERSION).then(function (c) {
      return Promise.all(CORE.map(function (u) {
        return c.add(new Request(u, { cache: 'reload' })).catch(function () {});
      }));
    }).then(function () { return self.skipWaiting(); })
  );
});

self.addEventListener('activate', function (e) {
  e.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(keys.map(function (k) {
        return k === VERSION ? null : caches.delete(k);
      }));
    }).then(function () { return self.clients.claim(); })
  );
});

self.addEventListener('fetch', function (e) {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return; // Gemini API 등은 그대로 통과

  e.respondWith(
    // HTTP 캐시를 재검증해서, 단어장을 갱신해 올리면 바로 반영되게 한다
    fetch(req, { cache: 'no-cache' }).then(function (res) {
      if (res && res.status === 200) {
        const copy = res.clone();
        caches.open(VERSION).then(function (c) { c.put(req, copy); }).catch(function () {});
      }
      return res;
    }).catch(function () {
      return caches.match(req).then(function (hit) {
        return hit || caches.match('./index.html');
      });
    })
  );
});
