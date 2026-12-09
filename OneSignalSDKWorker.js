/* عامل خدمة واحد لنطاق /rawdat-alhadith/ : تخزين صفحة الموقع للعمل دون اتصال + عامل OneSignal للإشعارات. */
try { importScripts("https://cdn.onesignal.com/sdks/web/v16/OneSignalSDK.sw.js"); } catch (e) { /* إن حُجب السكربت يبقى التطبيق يعمل بدون إشعارات */ }

const CACHE = "rawdat-v1";
const ASSETS = ["manifest.webmanifest", "icon-192.png", "icon-512.png", "favicon-48.png"];

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(ASSETS)).catch(() => {}));
  self.skipWaiting();
});
self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches.keys().then((ks) => Promise.all(ks.filter((k) => k.startsWith("rawdat-") && k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});
/* الشبكة أولًا (حتى لا تبقى نسخة قديمة)، وعند الانقطاع أو البطء الشديد تُقدَّم النسخة المخزنة. لا يُعترض إلا طلبات GET من نفس الموقع داخل النطاق. */
self.addEventListener("fetch", (e) => {
  const r = e.request;
  if (r.method !== "GET") return;
  const u = new URL(r.url);
  if (u.origin !== self.location.origin || !u.pathname.startsWith("/rawdat-alhadith/")) return;
  if (u.pathname.includes("OneSignal")) return;
  e.respondWith((async () => {
    const cache = await caches.open(CACHE);
    const key = r.mode === "navigate" ? "./" : r;
    const cached = await cache.match(key, { ignoreSearch: true });
    const net = fetch(r).then((resp) => { if (resp && resp.ok) cache.put(key, resp.clone()); return resp; });
    if (!cached) return net;
    return Promise.race([net.catch(() => cached), new Promise((res) => setTimeout(() => res(cached), 6000))]);
  })());
});
