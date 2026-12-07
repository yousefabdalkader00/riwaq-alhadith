/* روضة الحديث — عامل خدمة: كاش أولًا لملفات البيانات، وشبكة أولًا لواجهة التطبيق */
const CACHE = "rawda-v2";
const SHELL = ["./", "./index.html"];

self.addEventListener("install", (e) => {
  self.skipWaiting();
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(SHELL)).catch(() => {}));
});

self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)))
    ).then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (e) => {
  const req = e.request;
  if (req.method !== "GET") return;
  const u = new URL(req.url);

  // طلبات النطاق الجزئي (شرح OpenITI) تُترك للشبكة
  if (req.headers.get("range")) return;

  const isData = u.hostname === "cdn.jsdelivr.net" || u.hostname === "raw.githubusercontent.com";

  if (isData) {
    // كاش أولًا: الملفات الثابتة لا تُنزّل مرة أخرى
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
        }).catch(() => hit || caches.match("./index.html"));
        return hit || net;
      })
    );
  }
});
