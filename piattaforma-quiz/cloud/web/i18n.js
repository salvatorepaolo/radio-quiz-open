// Lingua dell'interfaccia: italiano (originale) o inglese.
// In inglese il testo della pagina si traduce con un dizionario IT → EN (lingua/en.json), generato dai testi
// di app.js e index.html; i segnaposto {x} coprono le frasi con valori variabili. Lo stesso dizionario traduce le
// risposte del server (/api/…) e i file di contenuto (aiuto, schede, percorsi, protocolli, modelli di referto),
// e i casi clinici con le coppie testo italiano → inglese che l'API manda insieme alla risposta (23/12/2026: solo per i
// testi già presenti nella risposta; prima erano file pubblici con dentro anche le soluzioni).
// Il testo scritto dall'utente (campi, editor del referto) non si tocca mai.
const CHIAVE = 'rq-lingua';
const leggiPref = () => { try { return localStorage.getItem(CHIAVE); } catch { return null; } };
const q = new URLSearchParams(location.search).get('lang');
const SCELTA = (q === 'en' || q === 'it') ? q : leggiPref(), BROWSER_IT = (navigator.language || 'it').toLowerCase().startsWith('it');
// 1/1/2027: su radio-quiz.it la pagina iniziale, senza una scelta (?lang o preferenza salvata), è sempre in italiano: il robot di
// Google ha il browser in inglese e metteva nei risultati italiani i testi inglesi (per l'inglese c'è /en/). Il visualizzatore
// (/client/) e le installazioni di ospedali e aziende, che hanno un altro indirizzo, seguono ancora la lingua del browser.
const IN_VETRINA = /^(www\.)?radio-quiz\.it$/.test(location.hostname) && !location.pathname.startsWith('/client/') && !new URLSearchParams(location.search).has('client');
export const LINGUA = SCELTA || (IN_VETRINA || BROWSER_IT ? 'it' : 'en');
if (q === 'en' || q === 'it') try { localStorage.setItem(CHIAVE, q); } catch {}
export const EN = LINGUA === 'en';
// la pagina va ricaricata: con un indirizzo che cambia solo dopo il «#» (per es. #/caso/locale nel visualizzatore)
// location.replace non ricarica, e la lingua restava quella di prima
export function cambiaLingua(l) {
  try { localStorage.setItem(CHIAVE, l); } catch {}
  const u = new URL(location.href);
  if (leggiPref() !== l) { u.searchParams.set('lang', l); location.replace(u.href); }   // il browser non conserva la scelta: la porta l'indirizzo
  else if (u.searchParams.has('lang')) { u.searchParams.delete('lang'); location.replace(u.href); } else location.reload();
}
document.documentElement.lang = LINGUA;
// in inglese anche la descrizione per motori di ricerca e anteprime (Google esegue il JavaScript della pagina)
if (LINGUA === 'en') { const d = document.querySelector('meta[name="description"]'); if (d) d.content = 'Free, open-source radiology training on real de-identified cases: in-browser DICOM viewer with MPR and 3D, multiple-choice diagnosis and reporting, learning paths with certificates. For education only.'; }

const ESATTE = new Map(), PREFISSI = new Map(), SUFFISSI = new Map();
const norm = (s) => s.replace(/\s+/g, ' ').trim();
const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
function aggiungi(it, en) {
  if (!it || !en || it === en) return;
  if (!it.includes('{x}')) { ESATTE.set(it, en); return; }
  const parti = it.split('{x}');
  if (parti.every((p) => !p.trim())) return;                 // solo segnaposto: troppo generico
  const re = new RegExp('^' + parti.map(esc).join('([\\s\\S]*?)') + '$'), voce = { re, en };
  const pre = parti[0], suf = parti[parti.length - 1];
  if (pre.length >= 3) { const k = pre.slice(0, 3); (PREFISSI.get(k) || PREFISSI.set(k, []).get(k)).push(voce); }
  else if (suf.length >= 3) { const k = suf.slice(-3); (SUFFISSI.get(k) || SUFFISSI.set(k, []).get(k)).push(voce); }
}
// traduce una stringa intera (senza spazi esterni); null se non la conosce
export function tr(s) {
  if (!EN || !s) return null;
  const n = norm(s); if (!n) return null;
  const t = trIntera(n); if (t != null) return t;
  // frasi composte da pezzi («57 casi · 3 svolti», «Esame · 52 anni»): si traduce pezzo per pezzo
  if (n.includes(' · ')) { const p = n.split(' · '), q = p.map((x) => trIntera(x) ?? x); if (q.some((x, i) => x !== p[i])) return q.join(' · '); }
  return null;
}
function trIntera(n) {
  const e = ESATTE.get(n); if (e) return e;
  if (!/[a-zà-ú]{2}/i.test(n)) return null;
  for (const l of [PREFISSI.get(n.slice(0, 3)), SUFFISSI.get(n.slice(-3))]) {
    if (!l) continue;
    for (const v of l) {
      const m = n.match(v.re); if (!m) continue;
      let i = 1; return v.en.replace(/\{x\}/g, () => { const g = m[i++] ?? ''; return (g.length > 1 && g.length < n.length ? trSpazi(g) : null) ?? g; });
    }
  }
  return null;
}
// stringa con gli spazi esterni conservati
const trSpazi = (s) => { const t = tr(s); return t == null ? null : s.match(/^\s*/)[0] + t + s.match(/\s*$/)[0]; };
// dati (JSON) dei casi: solo i testi dei casi (titoli, anamnesi, opzioni, spiegazioni…), mai i valori brevi che il
// programma confronta (modalità, distretto, ruolo): quelli si traducono solo quando compaiono nella pagina
const TESTI_CASI = new Map();
export function trDati(x, prof = 0) {
  if (!EN || prof > 30) return x;
  if (typeof x === 'string') return TESTI_CASI.get(norm(x)) ?? x;
  if (Array.isArray(x)) return x.map((y) => trDati(y, prof + 1));
  if (x && typeof x === 'object') { const o = {}; for (const [k, v] of Object.entries(x)) o[k] = /^(id|codice|caso|email|url|nome_file|serie|uid|quesito|modalita|distretto|difficolta|ruolo|tipo)$/i.test(k) ? v : trDati(v, prof + 1); return o; }
  return x;
}

// ---- casi: coppie IT → EN, arrivano con le risposte dell'API
// riapre la busta { _d, _en } dell'API: mette le coppie nel dizionario e ridà la risposta com'era
function apriBusta(j) {
  if (!j || typeof j !== 'object' || !('_d' in j) || !('_en' in j)) return j;
  for (const [a, b] of Object.entries(j._en)) { ESATTE.set(norm(a), b); TESTI_CASI.set(norm(a), b); }
  return j._d;
}
// testo di un caso in inglese (per es. la nota per il docente, che i dati dell'editor lasciano in italiano); null se manca
export async function testoCaso(id, testo) {
  if (!EN || !testo) return null;
  const k = norm(testo);
  if (!TESTI_CASI.has(k) && /^[\w-]{1,80}$/.test(id || '')) await window.fetch(`/api/casi/${id}/completo`).catch(() => {});
  return TESTI_CASI.get(k) ?? null;
}

// ---- pagina: nodi di testo e attributi
const ATTR = ['title', 'placeholder', 'aria-label', 'alt'];
const FATTI = new WeakMap();    // nodo → testo inglese messo da qui (per non ritradurre)
const escluso = (el) => !el || el.closest?.('script,style,textarea,[contenteditable="true"],.no-tr,[data-no-tr]');
function testo(n) {
  if (FATTI.get(n) === n.data) return;
  const t = trSpazi(n.data); if (t != null && t !== n.data) { n.data = t; FATTI.set(n, t); }
}
function elemento(el) {
  for (const a of ATTR) { const v = el.getAttribute?.(a); if (v && FATTI.get(el)?.[a] !== v) { const t = tr(v); if (t) { el.setAttribute(a, t); (FATTI.get(el) || FATTI.set(el, {}).get(el))[a] = t; } } }
  if (el.tagName === 'INPUT' && /^(button|submit|reset)$/i.test(el.type) && el.value) { const t = tr(el.value); if (t) el.value = t; }
}
export function traduciAlbero(radice) {
  if (!EN || !radice) return;
  if (radice.nodeType === 3) { if (!escluso(radice.parentElement)) testo(radice); return; }
  if (radice.nodeType !== 1 && radice.nodeType !== 9 && radice.nodeType !== 11) return;
  if (radice.nodeType === 1) { if (escluso(radice)) return; elemento(radice); }
  const w = document.createTreeWalker(radice, NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT, { acceptNode: (n) => (n.nodeType === 1 && /^(SCRIPT|STYLE|TEXTAREA)$/.test(n.tagName)) || (n.nodeType === 1 && (n.isContentEditable || n.classList.contains('no-tr'))) ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT });
  for (let n = w.nextNode(); n; n = w.nextNode()) (n.nodeType === 3 ? testo(n) : elemento(n));
}

const origFetch = window.fetch.bind(window);
const CONTENUTI = /^\/?(aiuto|schede|percorsi|protocolli|modelli-referto)\.json$/;
if (EN) {
  document.documentElement.classList.add('lingua-attesa');
  try {
    const d = await origFetch('/lingua/en.json').then((r) => r.json());
    for (const [a, b] of Object.entries(d)) aggiungi(a, b);
  } catch (e) { console.warn('dizionario inglese non disponibile', e); }
  // risposte del server e file di contenuto
  window.fetch = async (input, init) => {
    const url = new URL(typeof input === 'string' ? input : input.url, location.href);
    if (url.origin === location.origin && CONTENUTI.test(url.pathname.replace(/^\/client\//, '/'))) {
      const r = await origFetch('/lingua/en/' + url.pathname.split('/').pop(), init);
      if (r.ok) return r;
    }
    const api = url.origin === location.origin && url.pathname.startsWith('/api/');
    if (api) { const h = new Headers(init?.headers || (input instanceof Request ? input.headers : undefined)); h.set('x-lingua', 'en'); init = { ...init, headers: h }; }
    const r = await origFetch(input, init);
    if (url.origin !== location.origin || !url.pathname.startsWith('/api/') || !(r.headers.get('content-type') || '').includes('json')) return r;
    // si traduce solo ciò che si legge (casi per lo studente, correzioni, elenchi); mai i dati che l'editor
    // rimanda indietro (/completo), così un autore in inglese non salva testo inglese nel caso italiano
    const p = url.pathname, metodo = (init?.method || (typeof input === 'object' && input.method) || 'GET').toUpperCase();
    const tutto = (metodo === 'GET' && (p === '/api/casi' || /^\/api\/casi\/[\w-]+(\/(atteso|errore))?$/.test(p) || /^\/api\/(esame|errori|percorsi|ripasso|consigli)/.test(p)))
      || (metodo === 'POST' && /^\/api\/casi\/[\w-]+\/(risposta|errore)$/.test(p));
    try {
      const busta = await r.clone().json(), j = apriBusta(busta);
      let out;
      if (tutto) out = trDati(j);
      else if (j && typeof j === 'object' && !Array.isArray(j) && (j.errore || j.messaggio)) out = { ...j, ...(typeof j.errore === 'string' ? { errore: tr(j.errore) || j.errore } : {}), ...(typeof j.messaggio === 'string' ? { messaggio: tr(j.messaggio) || j.messaggio } : {}) };
      else if (j !== busta) out = j;
      else return r;
      return new Response(JSON.stringify(out), { status: r.status, statusText: r.statusText, headers: r.headers });
    } catch { return r; }
  };
  for (const k of ['alert', 'confirm', 'prompt']) { const f = window[k].bind(window); window[k] = (m, ...a) => f(typeof m === 'string' ? (m.split('\n').map((r) => trSpazi(r) ?? r).join('\n')) : m, ...a); }
  const avvia = () => {
    // manuale del client in inglese
    document.querySelectorAll('a[href="/client/manuale-client.html"]').forEach((a) => { a.href = '/client/manuale-client.en.html'; });
    // pagina sulla qualità del software in inglese
    document.querySelectorAll('a[href="/qualita.html"]').forEach((a) => { a.href = '/qualita.en.html'; });
    document.querySelectorAll('a[href="/vetrini-aperti.html"]').forEach((a) => { a.href = '/vetrini-aperti.en.html'; });
    document.querySelectorAll('a[href="/endoscopia-naso.html"]').forEach((a) => { a.href = '/endoscopia-naso.en.html'; });
    document.querySelectorAll('a[href="/referto-perduto.html"]').forEach((a) => { a.href = '/referto-perduto.en.html'; });
    document.querySelectorAll('a[href="/radiografie-in-serie.html"]').forEach((a) => { a.href = '/radiografie-in-serie.en.html'; });
    document.querySelectorAll('a[href="/installa.html"]').forEach((a) => { a.href = '/installa.en.html'; });
    // riferimenti scientifici in inglese (5/12/2026); anche i collegamenti dei pannelli, creati dopo: al clic
    document.querySelectorAll('a[href^="/riferimenti.html"]').forEach((a) => { a.href = a.getAttribute('href').replace('/riferimenti.html', '/riferimenti.en.html'); });
    document.addEventListener('click', (e) => { const a = e.target.closest?.('a[href^="/riferimenti.html"]'); if (a) a.href = a.getAttribute('href').replace('/riferimenti.html', '/riferimenti.en.html'); }, true);
    // dal visualizzatore e dalle pagine in inglese la pagina iniziale si apre in inglese anche senza una preferenza salvata (1/1/2027)
    document.querySelectorAll('a[href="/"]').forEach((a) => { a.href = '/?lang=en'; });
    traduciAlbero(document.body); document.title = tr(document.title) || document.title;
    new MutationObserver((ms) => {
      for (const m of ms) {
        if (m.type === 'childList') m.addedNodes.forEach((n) => traduciAlbero(n));
        else if (m.type === 'characterData') { if (!escluso(m.target.parentElement)) testo(m.target); }
        else if (m.type === 'attributes' && !escluso(m.target)) elemento(m.target);
      }
    }).observe(document.body, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ATTR });
    new MutationObserver(() => { const t = tr(document.title); if (t && t !== document.title) document.title = t; }).observe(document.querySelector('title'), { childList: true, characterData: true, subtree: true });
    document.documentElement.classList.remove('lingua-attesa');
  };
  if (document.body) avvia(); else document.addEventListener('DOMContentLoaded', avvia);
  setTimeout(() => document.documentElement.classList.remove('lingua-attesa'), 3000);
}

// pulsante IT / EN nella barra in alto (mostra la lingua in cui si passa)
{ const b = document.getElementById('btn-lingua');
  if (b) { b.textContent = EN ? 'IT' : 'EN'; b.title = EN ? 'Passa all\'italiano' : 'Switch to English'; b.setAttribute('aria-label', b.title); b.onclick = () => cambiaLingua(EN ? 'it' : 'en'); } }
// invito in inglese per chi ha il browser in un'altra lingua e non ha ancora scelto; chiuderlo vale come scelta dell'italiano
if (IN_VETRINA && !SCELTA && !BROWSER_IT && !new URLSearchParams(location.search).has('incorpora')) {
  const d = document.createElement('div'), t = document.createElement('span'), si = document.createElement('button'), no = document.createElement('button');
  d.id = 'invito-lingua'; d.className = 'invito-lingua no-tr'; d.lang = 'en'; d.setAttribute('role', 'region'); d.setAttribute('aria-label', 'Language'); d.setAttribute('data-nosnippet', '');
  t.textContent = 'This site is in Italian.';
  si.type = no.type = 'button'; si.textContent = 'English version'; si.onclick = () => cambiaLingua('en');
  no.className = 'ghost'; no.textContent = '✕'; no.title = 'Keep Italian'; no.setAttribute('aria-label', no.title);
  no.onclick = () => { try { localStorage.setItem(CHIAVE, 'it'); } catch {} d.remove(); document.getElementById('btn-lingua')?.focus(); };
  d.append(t, si, no); document.querySelector('header.top')?.after(d);
}
if (/^(localhost|127\.0\.0\.1)$/.test(location.hostname)) window.__i18n = { tr, traduciAlbero, n: () => ESATTE.size };
