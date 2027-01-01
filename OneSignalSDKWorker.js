/* عامل خدمة واحد للموقع: إشعارات OneSignal + تخزين للعمل بدون اتصال.
   لازم يكون ده العامل الوحيد المسجَّل على نطاق الموقع، لأن OneSignal بيستخدمه
   عشان يعرض الإشعارات اللي بتوصله. لو اتسجل عامل تاني مكانه، الإشعارات مش بتظهر.
   ملحوظة بصمة: importScripts ما بيدعمش integrity، ورابط v16 متجدد من OneSignal
   بلا نسخة مثبّتة، فمفيش بصمة ثابتة ممكنة هنا من غير كسر الإشعارات عند تحديثهم. */
try {
  importScripts('https://cdn.onesignal.com/sdks/web/v16/OneSignalSDK.sw.js');
} catch (e) { /* لو السكربت محجوب، الموقع يفضل شغال بس من غير إشعارات */ }

/* ارفع رقم النسخة مع أي نشر يغيّر ملفات الواجهة، عشان الكاش القديم يتمسح كله.
   (كان riwaq-v4 ثابتاً لا يتغير، وsw.js الميت كان شايل riwaq-v5 — اتحذف.) */
const CACHE = 'riwaq-v11';
const SHELL = ['./', './index.html'];
/* سقف عدد مدخلات الكاش: الأقدم يُطرد أولاً، وملفات الهيكل لا تُطرد أبداً. */
const MAX_ENTRIES = 300;
/* بيانات jsDelivr: كاش أولاً مع إعادة تحقق في الخلفية، بس مش أكتر من مرة
   كل ٦ ساعات لكل رابط داخل عمر العامل، عشان تصحيحات المصدر توصل للزائر
   العائد بدل ما تفضل محبوسة في الكاش للأبد، ومن غير إعادة تنزيل متكررة. */
const DATA_REVALIDATE_MS = 6 * 60 * 60 * 1000;
const lastRevalidate = new Map();

function isShell(url) {
  const p = new URL(url).pathname;
  return p.endsWith('/') || p.endsWith('/index.html');
}

function trimCache(cache) {
  return cache.keys().then((keys) => {
    const extra = keys.filter((k) => !isShell(k.url));
    const over = keys.length - MAX_ENTRIES;
    if (over <= 0) return;
    return Promise.all(extra.slice(0, over).map((k) => cache.delete(k)));
  }).catch(() => {});
}

function putAndTrim(req, res) {
  const cl = res.clone();
  return caches.open(CACHE)
    .then((c) => c.put(req, cl).then(() => trimCache(c)))
    .catch(() => {});
}

function cacheable(res) {
  return res && res.ok && res.status !== 206;
}

/* بديل الفشل حسب نوع الطلب: صفحة HTML ما ترجعش مكان JS أو JSON أبداً. */
function offlineFallback(req) {
  const dest = req.destination;
  if (req.mode === 'navigate' || dest === 'document') {
    return caches.match('./index.html').then((hit) =>
      hit || new Response('غير متصل بالإنترنت', {
        status: 503, headers: { 'Content-Type': 'text/plain; charset=utf-8' }
      }));
  }
  if (dest === 'image') {
    return new Response(
      '<svg xmlns="http://www.w3.org/2000/svg" width="1" height="1"></svg>',
      { status: 200, headers: { 'Content-Type': 'image/svg+xml' } });
  }
  if (dest === 'script' || dest === 'style' || dest === 'worker' ||
      dest === 'font' || dest === 'audio' || dest === 'video') {
    return new Response('', { status: 504, statusText: 'Offline' });
  }
  return new Response(JSON.stringify({ error: 'offline' }), {
    status: 504, headers: { 'Content-Type': 'application/json; charset=utf-8' }
  });
}

self.addEventListener('install', (e) => {
  self.skipWaiting();
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(SHELL)).catch(() => {}));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE && /^riwaq/.test(k)).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const u = new URL(req.url);

  // ملفات OneSignal نفسها تُترك للشبكة
  if (u.pathname.indexOf('OneSignal') !== -1) return;
  // طلبات النطاق الجزئي (شرح OpenITI) تُترك للشبكة
  if (req.headers.get('range')) return;

  const isData = u.hostname === 'cdn.jsdelivr.net' || u.hostname === 'raw.githubusercontent.com';

  if (isData) {
    // كاش أولاً + إعادة تحقق دورية في الخلفية (stale-while-revalidate بمهلة)
    e.respondWith(
      caches.match(req).then((hit) => {
        const now = Date.now();
        const due = !hit || now - (lastRevalidate.get(req.url) || 0) > DATA_REVALIDATE_MS;
        if (!due) return hit;
        lastRevalidate.set(req.url, now);
        const net = fetch(req).then((res) => {
          if (cacheable(res)) putAndTrim(req, res);
          return res;
        }).catch(() => hit || offlineFallback(req));
        if (hit) e.waitUntil(net.catch(() => {}));
        return hit || net;
      })
    );
    return;
  }

  if (u.origin === self.location.origin && (u.pathname.endsWith('/manifest.webmanifest') || /\/(?:icon|favicon|logo|apple-touch-icon)[^/]*\.(?:png|svg|ico)$/.test(u.pathname))) {
    // المانيفست: الشبكة أولاً دائماً، حتى لا يحبس الكاش لون شريط قديماً
    // (theme_color الزمردي القديم كان سبب الشريط الأخضر السفلي).
    e.respondWith(
      fetch(req).then((res) => {
        if (cacheable(res)) putAndTrim(req, res);
        return res;
      }).catch(() => caches.match(req).then((hit) => hit || offlineFallback(req)))
    );
    return;
  }

  if (u.origin === self.location.origin && req.mode === 'navigate') {
    // التنقل: الشبكة أولاً كي يظهر أي نشر جديد فورًا، والكاش عند غياب الشبكة.
    // روابط البحث (?q=) لا تُحفظ في الكاش: لا تلوّثه ولا تحبس نص بحث الزائر فيه.
    const hasQuery = u.searchParams.has('q');
    e.respondWith(
      fetch(req).then((res) => {
        if (cacheable(res) && !hasQuery) putAndTrim(req, res);
        return res;
      }).catch(() => caches.match(req).then((hit) => hit || offlineFallback(req)))
    );
    return;
  }

  if (u.origin === self.location.origin) {
    // كاش أولاً للواجهة الثابتة + تحديث في الخلفية (stale-while-revalidate)
    e.respondWith(
      caches.match(req).then((hit) => {
        const net = fetch(req).then((res) => {
          if (cacheable(res)) putAndTrim(req, res);
          return res;
        }).catch(() => hit || offlineFallback(req));
        if (hit) e.waitUntil(net.catch(() => {}));
        return hit || net;
      })
    );
  }
});
