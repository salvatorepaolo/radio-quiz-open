// Percorsi clinici (2/1/2027): dalla richiesta del medico al vetrino, su esami ed esito della stessa persona. La pagina usa solo file suoi;
// l'avanzamento resta nel browser. Testi in dati-it.js e dati-en.js, qui le immagini, i segni e la grafica.
const EN = globalThis.document?.documentElement.lang === 'en', T = (a, b) => (EN ? b : a), $ = (s, r = document) => r.querySelector(s), QUI = '/percorsi-clinici/';
const nn = (p, n) => Array.from({ length: n }, (_, k) => p + String(k).padStart(2, '0'));
// serie di ogni tappa: [immagini, segni [da, a, x %, y %, larghezza %, altezza %]]; i segni compaiono dopo la risposta giusta
const MG = [[['mg0+mg1']], [['mg2+mg3']], [['mg1']], [['mg3']]], VT = [[['v0']], [['v1']], [['v2']]];
const RMM = [[nn('rl', 30), [[8, 9, 31, 43, 38, 40], [10, 12, 35, 41, 49, 45], [13, 15, 36, 41, 48, 46], [16, 18, 38, 40, 43, 46], [19, 22, 40, 38, 42, 46], [23, 25, 43, 37, 39, 35]]], [['mip']], [['lati']]];
const TC = [[nn('a', 33), [[18, 24, 33.6, 66.5, 12, 15.4]]], [nn('p', 33), [[18, 24, 33.6, 66.5, 12, 15.4]]], [nn('t', 33)]];
export const SERIE = {
  mammella: [0, MG, MG, RMM, RMM, VT, VT],
  rene: [0, [[nn('n', 33), [[18, 24, 36.7, 64.5, 13, 16.6]]]], TC, TC, [[nn('h', 35)], [nn('x', 35)], [nn('w', 20)]], TC, VT, VT],
};
const COPERTA = { mammella: 'rl14', rene: 'a21' }, VOLTI = { fam: 'famiglia', rad: 'radiologo', tec: 'tsrm', chi: 'chirurgo', pat: 'patologa' };
let D = null, id = '', S = null, tasti = null;
const chiave = (x) => `rq-percorso-clinico-${x}`, url = (f) => `${QUI}${id}/${f}.webp`;
export function leggi(x, tappe) {   // avanzamento salvato, scartato se non torna con le tappe di oggi
  try {
    const s = JSON.parse(localStorage.getItem(chiave(x)));
    if (s && Number.isInteger(s.p) && s.p >= 0 && s.p <= tappe.length && Array.isArray(s.r) && tappe.slice(0, s.p).every((t, k) => Array.isArray(s.r[k]) && s.r[k].some((n) => t.o[n]?.[1]))) return s;
  } catch { /* browser senza memoria */ }
  return { p: 0, r: [] };
}
const salva = () => { try { localStorage.setItem(chiave(id), JSON.stringify(S)); } catch { /* come sopra */ } };
const parla = (chi, t) => `<div class="parla"><img src="${QUI}av/${VOLTI[chi]}.svg" alt="" width="104" height="124"><div class="fum"><b>${D[id].chi[chi]}</b>${t}</div></div>`;
function elenco() {
  $('#inizio').hidden = false; $('#percorso').hidden = true; tasti = null; $('main').classList.remove('largo');
  $('#scelta').innerHTML = Object.keys(SERIE).map((x) => { const s = leggi(x, D[x].tappe), n = D[x].tappe.length;
    return `<a href="#${x}"><img src="${QUI}${x}/${COPERTA[x]}.webp" alt="" width="120" height="120"><span><b>${D[x].tit}</b><span>${D[x].che}</span><small>${s.p >= n ? T('Finito: rivedi il risultato', 'Completed: see the result') : s.p ? T(`Continua dalla tappa ${s.p + 1} di ${n}`, `Continue from step ${s.p + 1} of ${n}`) : T(`${n} tappe`, `${n} steps`)}</small></span></a>`; }).join('');
}
function visore(el, tappa, k, fatto) {
  const serie = SERIE[id][k], nomi = D[id].serie[k]; let s = 0, i = 0, zoom = false, luce = 100;
  el.innerHTML = `<div class="vis"><nav>${nomi.map((n, j) => `<button type="button" data-s="${j}">${n}</button>`).join('')}<button type="button" data-z aria-pressed="false">${T('Ingrandisci', 'Zoom in')}</button></nav><div class="sch"></div><div class="cur"></div>${tappa.nota ? `<p>${tappa.nota}</p>` : ''}</div>`;
  const v = el.firstChild, sch = $('.sch', v), cur = $('.cur', v);
  const disegna = () => {
    const f = serie[s][0][i].split('+'), segni = fatto() ? (serie[s][1] || []).filter((g) => i >= g[0] && i <= g[1]) : [];
    sch.innerHTML = `<div class="gri${f.length > 1 ? ' coppia' : ''}">${f.map((x) => `<img src="${url(x)}" alt="${nomi[s]}${serie[s][0].length > 1 ? `, ${i + 1}` : ''}" style="filter:brightness(${luce}%)">`).join('')}${segni.map((g) => `<i class="seg" style="left:${g[2]}%;top:${g[3]}%;width:${g[4]}%;height:${g[5]}%"></i>`).join('')}</div>`;
    const o = $('output', cur), r = $('#strato', cur); if (o) o.textContent = T(`Strato ${i + 1} di ${serie[s][0].length}`, `Slice ${i + 1} of ${serie[s][0].length}`); if (r) r.value = i;
  };
  const vai = (n) => { i = Math.max(0, Math.min(serie[s][0].length - 1, n)); disegna(); };
  const scegli = (j) => {
    s = j; i = 0; v.querySelectorAll('[data-s]').forEach((b, n) => { b.classList.toggle('on', n === j); b.setAttribute('aria-pressed', n === j); });
    const n = serie[j][0].length;
    cur.innerHTML = `${n > 1 ? `<output></output><input id="strato" type="range" min="0" max="${n - 1}" aria-label="${T('Strato', 'Slice')}">` : ''}<span>${T('Luminosità', 'Brightness')}</span><input id="luce" type="range" min="50" max="260" value="${luce}" aria-label="${T('Luminosità', 'Brightness')}">`;
    if (n > 1) { $('#strato', cur).oninput = (e) => vai(+e.target.value); serie[j][0].forEach((f) => { new Image().src = url(f); }); }
    $('#luce', cur).oninput = (e) => { luce = +e.target.value; disegna(); }; disegna();
  };
  $('nav', v).onclick = (e) => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.s) { scegli(+b.dataset.s); return; }
    zoom = !zoom; v.classList.toggle('zoom', zoom); b.classList.toggle('on', zoom); b.setAttribute('aria-pressed', zoom); b.textContent = zoom ? T('Riduci', 'Zoom out') : T('Ingrandisci', 'Zoom in');
  };
  sch.addEventListener('wheel', (e) => { if (zoom || serie[s][0].length < 2) return; e.preventDefault(); vai(i + Math.sign(e.deltaY)); }, { passive: false });
  tasti = (e) => { const d = { ArrowUp: -1, ArrowDown: 1 }[e.key]; if (!d || e.target.matches?.('input') || serie[s][0].length < 2) return; e.preventDefault(); vai(i + d); };
  scegli(0); return disegna;
}
function testa() {
  $('#inizio').hidden = true; $('#percorso').hidden = false; $('main').classList.add('largo'); tasti = null;
  // 2/1/2027, chiesto da Salvatore: tasti per tornare indietro e per uscire, sempre in vista. Le risposte già date restano
  const ind = $('#indietro'); ind.innerHTML = `<span aria-hidden="true">←</span> ${S.p ? T('Tappa precedente', 'Previous step') : T('Tutti i percorsi', 'All pathways')}`;
  ind.onclick = () => { if (S.p) { S.p--; avanti(); } else location.hash = ''; };
  $('#titolo').textContent = D[id].tit; $('#fonte').innerHTML = D[id].foot;
  $('#via').innerHTML = [...D[id].tappe.map((t) => t.n), T('Esito', 'Outcome')].map((n, k) => `<li class="${k < S.p ? 'si' : k === S.p ? 'ora' : ''}"${k === S.p ? ' aria-current="step"' : ''}>${n}</li>`).join('');
}
function avanti() { salva(); mostra(); scrollTo(0, 0); $('#titolo').focus({ preventScroll: true }); }
function mostra() {
  testa(); const tappe = D[id].tappe, p = S.p, m = $('#tappa'); if (p >= tappe.length) { fine(m); return; }
  const t = tappe[p], v = SERIE[id][p], mia = (S.r[p] ??= []), fatto = () => mia.some((n) => t.o[n][1]);
  m.className = `tappa${v ? ' due' : ''}`;
  m.innerHTML = `<div class="tutta">${parla(t.chi, t.d)}</div>${v ? '<div id="v"></div>' : ''}<section>${p === tappe.length - 1 ? `<div class="ref"><p><b>${T('Referto istologico', 'Histology report')}</b></p>${D[id].ref}</div>` : ''}<h2>${t.q}</h2><div class="op" aria-live="polite"></div><div id="poi"></div></section>`;
  const ridisegna = v ? visore($('#v'), t, p, fatto) : null, op = $('.op', m);
  const risposte = () => {
    const f = fatto();
    op.innerHTML = t.o.map((o, k) => { const x = mia.includes(k); return `<button type="button" data-k="${k}" class="${x ? (o[1] ? 'giu' : 'sba') : ''}"${f || x ? ' disabled' : ''}>${o[0]}${x ? `<small><em>${o[1] ? T('Giusto.', 'Right.') : T('Non qui.', 'Not here.')}</em> ${o[2]}</small>` : ''}</button>`; }).join('');
    $('#poi').innerHTML = f ? `<button type="button" class="si">${p < tappe.length - 1 ? T('Avanti', 'Next') : T('Vai all\'esito', 'See the outcome')}</button>` : mia.length ? `<p class="mut">${T('Riprova: il percorso aspetta la scelta giusta.', 'Try again: the pathway waits for the right choice.')}</p>` : '';
    if (f) $('#poi button').onclick = () => { S.p++; avanti(); };
  };
  op.onclick = (e) => { const b = e.target.closest('button'); if (!b || b.disabled) return; mia.push(+b.dataset.k); salva(); risposte(); ridisegna?.(); $('#poi button')?.focus({ preventScroll: true }); };
  risposte();
}
function fine(m) {
  const x = D[id], prima = (k) => x.tappe[k].o[S.r[k][0]], g = x.tappe.filter((_, k) => prima(k)[1]).length; m.className = 'tappa';
  m.innerHTML = `<section>${parla('rad', T(`Percorso finito: ${g} scelte su ${x.tappe.length} giuste al primo colpo. `, `Pathway completed: ${g} of ${x.tappe.length} choices right at the first try. `) + x.esito)}</section>
  <div class="fin"><section><h2>${T('Le tue scelte', 'Your choices')}</h2><ul>${x.tappe.map((t, k) => `<li><b>${t.n}</b><br>${prima(k)[0]} <span class="mut">${prima(k)[1] ? T('giusta subito', 'right away') : T('poi corretta', 'then corrected')}</span></li>`).join('')}</ul></section><section>${x.sez.map(([a, b]) => `<h2>${a}</h2><p>${b}</p>`).join('')}</section></div>
  <div class="riga"><button type="button" class="si" id="altri">${T('Scegli un altro percorso', 'Choose another pathway')}</button><button type="button" id="capo">${T('Ricomincia', 'Start again')}</button></div>`;
  $('#altri').onclick = () => { location.hash = ''; }; $('#capo').onclick = () => { S = { p: 0, r: [] }; avanti(); };
}
function instrada() { const x = location.hash.slice(1); if (Object.hasOwn(SERIE, x)) { id = x; S = leggi(x, D[x].tappe); mostra(); } else elenco(); scrollTo(0, 0); }
if (typeof document !== 'undefined' && $('#scelta')) {
  D = (await import(EN ? './dati-en.js' : './dati-it.js')).default;
  addEventListener('keydown', (e) => tasti?.(e)); addEventListener('hashchange', instrada); instrada();
}
