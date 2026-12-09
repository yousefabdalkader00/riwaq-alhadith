/* عامل خدمة قديم للنسخة التجريبية — بيلغي نفسه وبيعيد تحميل أي صفحة مفتوحة
   عشان مايفضلش حد على نسخة قديمة من الكاش. بعد كده الصفحة بتاخد نسختها من الشبكة. */
self.addEventListener('install', (e) => {
  self.skipWaiting();
});

self.addEventListener('activate', (e) => {
  e.waitUntil((async () => {
    try { await self.registration.unregister(); } catch (err) {}
    try {
      const cs = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
      cs.forEach((c) => { try { c.navigate(c.url); } catch (err) {} });
    } catch (err) {}
  })());
});

self.addEventListener('fetch', (e) => {
  e.respondWith(fetch(e.request).catch(() => new Response('', { status: 504 })));
});
