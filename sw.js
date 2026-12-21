// FINANSE: praca bez internetu. Pliki aplikacji z pamięci podręcznej, gdy brak sieci.
// Zapytania do Apps Script (inny adres) nie są tu obsługiwane: kolejka zapisów jest w IndexedDB w aplikacji.
const C = 'finanse_v1', F = ['./', 'index.html', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png', 'apple-touch-icon.png'];
self.addEventListener('install', e => { e.waitUntil(caches.open(C).then(c => Promise.all(F.map(u => c.add(u).catch(() => {}))))); self.skipWaiting(); });
// Usuwa wyłącznie STARE wersje własnej pamięci (finanse_…). Na github.io Workly i Rejestrator mają ten sam adres
// główny i wspólną pamięć podręczną: ich kopii offline nie wolno ruszać.
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x.startsWith('finanse_') && x != C).map(x => caches.delete(x))))); self.clients.claim(); });
// sieć najpierw (maks. 4 s), potem pamięć podręczna; zapisywane są tylko poprawne odpowiedzi
self.addEventListener('fetch', e => {
  if (e.request.method != 'GET' || new URL(e.request.url).origin != location.origin) return;
  e.respondWith((async () => {
    try {
      const r = await Promise.race([fetch(e.request), new Promise((_, no) => setTimeout(() => no(new Error('timeout')), 4000))]);
      if (r && r.ok) { const c = r.clone(); e.waitUntil(caches.open(C).then(x => x.put(e.request, c))); }
      return r;
    } catch (x) {
      const m = await caches.match(e.request);
      if (m) return m;
      if (e.request.mode === 'navigate') { const i = await caches.match('index.html'); if (i) return i; }
      return Response.error();
    }
  })());
});
