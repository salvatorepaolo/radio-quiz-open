// Service worker della versione client di radio-quiz (ambito /client/): il visualizzatore funziona anche senza rete.
// /client/index.html (e ogni pagina sotto /client/) riceve la pagina del sito; /client/<file> → /<file>.
// Prima la rete (aggiornamenti), poi la copia salvata. /api/ e /casi/ non passano di qui. Nessun dato del paziente
// viene salvato: in cache vanno solo i file del sito.
const CACHE = 'rq-client-39';
const PROPRI = /^\/client\/(sw\.js|avvio\.js|manifest\.json|icona-\d+\.png)$/;
const FILE = ['/index.html', '/app.js', '/style.css', '/logo.svg', '/img/avatar-testa.svg', '/versione.json', '/licenze.html', '/anonimizza.js', '/analisi.js', '/cmr.js', '/ecosemi.js',
  '/t2star.js', '/scala.js', '/nodulo-volume.js', '/maschere-modifica.js', '/segmentazioni-3d.js', '/correggi-altri.js', '/andamento-ia.js', '/esporta-stl.js', '/coronarie.js', '/rami.js', '/rami-calcoli.js', '/barra-alta.js', '/testate.js', '/aiuto.js', '/endoscopia-via.js', '/endoscopia-calcoli.js', '/endoscopia-worker.js', '/endoscopia-ombre.js', '/vaso.js', '/funzione-tc.js', '/coronarie-ia.js', '/coronarie-3d.js', '/guida-cardio.js', '/finestra-strumento.js', '/guide-strumenti.js', '/cpr-lente.js', '/cpr-coronarie.js', '/coronarie-percorsi.js', '/controllo-schermo.js', '/corpo-client.js', '/corpo-worker.js', '/eta-ossea-ia.js', '/eta-ossea-finestra.js', '/fratture-sede.js', '/lib/brainchop/mindsnap.js', '/lib/brainchop/worker-mindsnap.js', '/lib/brainchop/brainchop-mindsnap-gl.js', '/lib/brainchop/brainchop-mindsnap-gl.wasm', '/lib/brainchop/models/mindsnap.bin', '/lib/ort/ort.wasm.min.mjs', '/lib/ort/ort-wasm-simd-threaded.mjs', '/coronarie-worker.js', '/omp.js', '/arterie-collo-ia.js', '/arterie-collo-worker.js', '/refertolocale.js', '/marchio-ia.js', '/scale.js', '/scale-dati.js', '/scale-indice.js', '/prima.js', '/rotta.js', '/cmr-ui.js', '/docenti.js', '/programma.js', '/esami.js', '/worklist.js', '/imprevisti.js', '/imprevisti-altri.js', '/suoni.js', '/turno.js', '/turno-dati.js', '/turno-lista.js', '/turno-telefono.js', '/voci-chiave.js', '/guasti.js', '/condividi-gioco.js', '/traccia.js', '/notifiche.js', '/client.js', '/strumenti-extra.js', '/gestione-sito.js', '/noduli-client.js', '/strumenti-clinici.js', '/doppler.js', '/clinici-calcoli.js', '/perfusione-ia.js', '/fratture-ia.js', '/atlante-encefalo.js', '/atlante-tc.js', '/atlante/riferimento.json', '/atlante/arterie-mni-2mm.bin.gz', '/atlante/strutture-mni-2mm.bin.gz', '/atlante/t1-mni-2mm.bin.gz', '/noduli-worker.js', '/interpola.js', '/interpola-worker.js', '/registra.js', '/registra-worker.js', '/synthseg-client.js', '/synthseg-worker.js', '/aiuto.json', '/schede.json', '/modelli-referto.json', '/protocolli.json', '/percorsi.json',
  '/lib/dicomParser.min.js', '/lib/lossless-min.js', '/lib/mpr3d.js', '/lib/mp4-muxer.js', '/lib/openseadragon.min.js', '/vetrini.js', '/vetrini-sop.js', '/vetrini-ann.js', '/vetrini-dec.js', '/vetrini-worker.js', '/vetrini-formati.js', '/vetrini-formati2.js', '/lib/jpegxr.mjs', '/lib/fzstd.mjs', '/lib/isyntax.mjs', '/vetrini-isyntax-worker.js',
  '/lib/codec/openjpegwasm_decode.js', '/lib/codec/openjpegwasm_decode.wasm', '/lib/codec/charlswasm_decode.js', '/lib/codec/charlswasm_decode.wasm',
  '/lib/codec/libjpegturbowasm_decode.js', '/lib/codec/libjpegturbowasm_decode.wasm', '/lib/codec/jpegimage.js',
  '/gsps.js', '/referto.js', '/manuale-client.html', '/manuale-client.en.html', '/i18n.js', '/lingua/en.json', '/lingua/en/modelli-referto.json', '/lingua/en/aiuto.json', '/lingua/en/schede.json', '/decodifica.js', '/decodifica-worker.js', '/client/manifest.json', '/client/icona-192.png', '/client/icona-512.png',
  '/fonts/atkinson-hyperlegible-next-latin-wght-normal.woff2', '/fonts/atkinson-hyperlegible-next-latin-ext-wght-normal.woff2', '/fonts/atkinson-hyperlegible-next-latin-wght-italic.woff2'];
// file pesanti scaricati solo da chi usa uno strumento IA: non si installano per tutti, ma un aggiornamento del visualizzatore non li perde
const A_RICHIESTA = /^\/(lib\/ort|lib\/eta-ossea|lib\/brainchop|atlante-eta-ossea)\//;
self.addEventListener('install', (e) => {
  e.waitUntil((async () => {
    const c = await caches.open(CACHE);
    await Promise.all(FILE.map(async (u) => { try { const r = await fetch(u, { cache: 'reload' }); if (r.ok) await c.put(u, r); } catch {} }));
    await self.skipWaiting();
  })());
});
self.addEventListener('activate', (e) => {
  e.waitUntil((async () => {
    const nuova = await caches.open(CACHE);
    for (const k of await caches.keys()) if (k.startsWith('rq-client-') && k !== CACHE) {
      try { const v = await caches.open(k); for (const q of await v.keys()) { const u = new URL(q.url).pathname; if (A_RICHIESTA.test(u) && !(await nuova.match(u))) await nuova.put(u, await v.match(q)); } } catch {}
      await caches.delete(k);
    }
    await self.clients.claim();
  })());
});
self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== location.origin || /^\/(api|casi|esempi)\//.test(url.pathname)) return;   // esempi: l'esame di prova non va nella cache dei file del sito
  // modelli IA facoltativi (noduli-client.js): scaricati a richiesta in una cache a parte, letti da lì anche senza rete
  if (url.pathname.startsWith('/modelli-ia/')) { e.respondWith(caches.match(url.pathname).then((r) => r || fetch(req))); return; }
  let dest = url.pathname;
  if (req.mode === 'navigate' && dest.startsWith('/client/')) dest = /^\/client\/manuale-client(\.en)?\.html$/.test(dest) ? dest.slice(7) : '/index.html';   // il manuale è una pagina a sé
  else if (dest.startsWith('/client/') && !PROPRI.test(dest)) dest = dest.slice(7);
  e.respondWith(primaLaRete(dest + url.search, dest).then(sottoClient));
});
// 27/12: un modulo servito con la risposta così com'è si crede in /<file>, e i processi (web worker) che lancia nascono fuori da /client/, cioè
// senza la copia salvata: senza rete non partivano (noduli, coronarie, encefalo, interpolazione…). Una risposta nuova, senza indirizzo, lascia
// al modulo l'indirizzo richiesto, sotto /client/
function sottoClient(r) {
  if (!r.ok || !/javascript/.test(r.headers.get('content-type') || '')) return r;
  const h = new Headers(r.headers); h.delete('content-encoding'); h.delete('content-length');
  return new Response(r.body, { status: r.status, statusText: r.statusText, headers: h });
}
async function primaLaRete(indirizzo, chiave) {
  const c = await caches.open(CACHE), salvata = await c.match(chiave);
  const rete = fetch(indirizzo, { cache: 'no-cache' }).then(async (r) => { if (r.ok) await c.put(chiave, r.clone()); return r; });
  if (!salvata) return rete.catch(() => new Response('Non disponibile senza rete', { status: 503, headers: { 'Content-Type': 'text/plain; charset=utf-8' } }));
  // con una copia salvata: la rete ha 4 secondi, poi si usa la copia (la rete intanto aggiorna la cache)
  return Promise.race([rete.then((r) => (r.ok ? r : salvata)).catch(() => salvata), new Promise((ok) => setTimeout(() => ok(salvata), 4000))]);
}
