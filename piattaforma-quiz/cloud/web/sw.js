// sw.js (5/12/2026): service worker del sito, solo per le notifiche push (la campanella 🔔 anche a sito chiuso).
// Non intercetta le richieste e non conserva copie delle pagine: il sito funziona esattamente come senza.
// Il messaggio arriva cifrato dal server (Web Push, RFC 8291): { titolo, testo, link, id, da }.
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()));

self.addEventListener('push', (e) => {
  let d = {};
  try { d = e.data ? e.data.json() : {}; } catch { d = { titolo: e.data ? e.data.text() : '' }; }
  const titolo = String(d.titolo || 'Nuova notifica').slice(0, 120);
  e.waitUntil(self.registration.showNotification(titolo, {
    body: [d.testo, d.da ? `— ${d.da}` : ''].filter(Boolean).join('\n').slice(0, 240),
    icon: '/client/icona-192.png', badge: '/client/icona-192.png', lang: 'it',
    tag: d.id || undefined, data: { link: String(d.link || '#/notifiche'), id: d.id || '' },
  }));
});

// clic sulla notifica: porta in primo piano una scheda del sito già aperta (e le dice cosa aprire), altrimenti ne apre una
self.addEventListener('notificationclick', (e) => {
  e.notification.close();
  const { link = '#/notifiche', id = '' } = e.notification.data || {};
  const sicuro = /^(#\/|\/(?!\/))/.test(link) ? link : '#/notifiche';
  // ?nt=<id>: la pagina appena aperta segna letta la notifica e toglie il parametro dall'indirizzo
  const url = new URL((sicuro.startsWith('#') ? '/' : sicuro.split('#')[0]) + (id ? `?nt=${encodeURIComponent(id)}` : '') + (sicuro.startsWith('#') ? sicuro : ''), self.location.origin).href;
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((schede) => {
    const s = schede.find((c) => { const u = new URL(c.url); return u.origin === self.location.origin && !u.pathname.startsWith('/client/'); });
    if (s) { s.postMessage({ tipo: 'notifica', link: sicuro, id }); return s.focus(); }
    return self.clients.openWindow(url);
  }));
});
