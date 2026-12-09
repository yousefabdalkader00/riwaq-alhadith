/* عامل خدمة واحد للموقع: إشعارات OneSignal + تخزين للعمل بدون اتصال.
   لازم يكون ده العامل الوحيد المسجَّل على نطاق الموقع، لأن OneSignal بيستخدمه
   عشان يعرض الإشعارات اللي بتوصله. لو اتسجل عامل تاني مكانه، الإشعارات مش بتظهر. */
try {
  importScripts('https://cdn.onesignal.com/sdks/web/v16/OneSignalSDK.sw.js');
} catch (e) { /* لو السكربت محجوب، الموقع يفضل شغال بس من غير إشعارات */ }

const CACHE = 'rawda-v4';
const SHELL = ['./', './index.html'];

self.addEventListener('install', (e) => {
  self.skipWaiting();
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(SHELL)).catch(() => {}));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE && /^rawda/.test(k)).map((k) => caches.delete(k))))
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
    // كاش أولًا: ملفات البيانات الثابتة لا تُنزّل مرة أخرى
    e.respondWith(
      caches.match(req).then((hit) => {
        if (hit) return hit;
        return fetch(req).then((res) => {
          if (res && res.ok && res.status !== 206) {
            const cl = res.clone();
            caches.open(CACHE).then((c) => c.put(req, cl)).catch(() => {});
          }
          return res;
        });
      })
    );
    return;
  }

  if (u.origin === self.location.origin && req.mode === 'navigate') {
    // التنقل: الشبكة أولًا كي يظهر أي نشر جديد فورًا، والكاش عند غياب الشبكة
    e.respondWith(
      fetch(req).then((res) => {
        if (res && res.ok) {
          const cl = res.clone();
          caches.open(CACHE).then((c) => c.put(req, cl)).catch(() => {});
        }
        return res;
      }).catch(() => caches.match(req).then((hit) => hit || caches.match('./index.html')))
    );
    return;
  }

  if (u.origin === self.location.origin) {
    // كاش أولًا للواجهة الثابتة + تحديث في الخلفية (stale-while-revalidate)
    e.respondWith(
      caches.match(req).then((hit) => {
        const net = fetch(req).then((res) => {
          if (res && res.ok && res.status !== 206) {
            const cl = res.clone();
            caches.open(CACHE).then((c) => c.put(req, cl)).catch(() => {});
          }
          return res;
        }).catch(() => hit || caches.match('./index.html'));
        return hit || net;
      })
    );
  }
});
