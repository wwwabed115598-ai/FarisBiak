/* فارس بيك: تخزين مؤقت يجعل الموقع يفتح بسرعة وحتى بدون إنترنت (قراءة آخر بيانات شاهدتها) */
const VERSION = 'v2';
const SHELL = `faris-shell-${VERSION}`;
const STATIC = `faris-static-${VERSION}`;
const API = `faris-api-${VERSION}`;
const KEEP = [SHELL, STATIC, API];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(SHELL)
      .then((cache) => Promise.allSettled(['/', '/index.html', '/manifest.json'].map((u) => cache.add(u))))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => !KEEP.includes(k)).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

const cacheable = (res) => res && (res.ok || res.type === 'opaque');

/* البيانات: الشبكة أولاً، وإذا تأخر الخادم (يستيقظ من النوم) نعرض آخر نسخة محفوظة بعد 4 ثوانٍ */
function apiStrategy(event) {
  const req = event.request;
  const network = caches.open(API).then((cache) =>
    fetch(req).then((res) => {
      if (res.ok) cache.put(req, res.clone());
      return res;
    })
  );
  event.waitUntil(network.catch(() => {}));

  return caches.open(API).then((cache) =>
    cache.match(req).then((cached) => {
      if (!cached) return network;
      const slow = new Promise((resolve) => setTimeout(() => resolve(cached), 4000));
      return Promise.race([network.catch(() => cached), slow]);
    })
  );
}

/* الملفات الثابتة: من الذاكرة أولاً */
function cacheFirst(req) {
  return caches.open(STATIC).then((cache) =>
    cache.match(req).then(
      (hit) =>
        hit ||
        fetch(req).then((res) => {
          if (cacheable(res)) cache.put(req, res.clone());
          return res;
        })
    )
  );
}

/* الصفحة: الشبكة أولاً، وبدون إنترنت نعرض الصفحة المحفوظة */
function navigation(req) {
  return fetch(req).catch(() => caches.match('/index.html').then((r) => r || caches.match('/')));
}

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);

  if (url.pathname.startsWith('/api/auth')) return; // لا نخزّن أي شيء متعلق بالدخول
  // صور الوجبات: معرّفها ثابت ولا يتغيّر محتواها، فنخزّنها ولا نسأل الشبكة مجدداً
  if (url.pathname.startsWith('/api/images/')) return event.respondWith(cacheFirst(req));
  if (url.pathname.startsWith('/api/')) return event.respondWith(apiStrategy(event));

  if (req.mode === 'navigate') return event.respondWith(navigation(req));

  const sameOrigin = url.origin === self.location.origin;
  const isFont = url.hostname === 'fonts.googleapis.com' || url.hostname === 'fonts.gstatic.com';
  if ((sameOrigin && /\.(js|css|png|jpg|jpeg|svg|ico|woff2?)$/.test(url.pathname)) || isFont) {
    return event.respondWith(cacheFirst(req));
  }
});
