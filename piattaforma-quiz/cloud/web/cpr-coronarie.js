// SPDX-License-Identifier: EUPL-1.2
// CPR delle coronarie (2/1/2027): un pulsante trova l'albero con la rete (o usa quello già corretto a mano), segue i vasi dall'aorta
// (coronarie-percorsi.js) e passa i punti alla CPR e all'«Analisi vaso» dell'MPR, che ricentrano la linea e misurano il lume.
// Percorsi e nomi sono una proposta da controllare. Strumento didattico: non è un dispositivo medico.
import { EN } from './i18n.js';
import { percorsi, lungo } from './coronarie-percorsi.js';
const L = (it, en) => (EN ? en : it);
const VASI = { CDX: L('Coronaria destra', 'Right coronary'), IVA: L('Discendente anteriore', 'Left anterior descending'), CX: L('Circonflessa', 'Circumflex') };
// ---- dall'MPR (pulsanti «Coronarie» e «CPR delle coronarie», app.js): A = funzioni e stato della pagina
let A = null, S = null;
const tick = (ms = 30) => new Promise((r) => setTimeout(r, ms));
const finche = async (f, ms = 180000) => { for (const t0 = Date.now(); Date.now() - t0 < ms; await tick(200)) if (f()) return true; return false; };
export async function apri(ponte) {
  A = ponte; const { $, MPR, V, P, statoMPR, avvisoBreve, volumeDi, alberoCoronaricoIA } = A;
  if (S?.calcolo) return;
  const p = P(), img = p?.img, si = p?.sIdx;
  if (!img || img.modalita !== 'CT' || p.frames.length < 40) { avvisoBreve(L('CPR delle coronarie: apri un\'angio-TC coronarica (TC con mezzo di contrasto)', 'Coronary CPR: open a coronary CT angiogram (contrast-enhanced CT)')); return; }
  togli(); S = { calcolo: true }; const info = (t) => { $('#mpr-info').textContent = t; avvisoBreve(t); };
  try {
    if (!MPR.attivo) $('#modo-mpr').click();
    if (!(await finche(() => MPR.attivo && MPR.modulo?.puntiCPR && $('#mpr-stato').hidden))) { info(L('MPR non pronto: riprova', 'MPR not ready: try again')); return; }
    const mio = MPR.token;
    let v = V.volumi.filter((x) => x.albero && x.sIdx === si && x.maschere?.size).pop();
    if (!v) {
      const M = await import('./coronarie-ia.js');
      if (!(await M.giaScaricato()) && !confirm(L(`Per trovare le coronarie serve scaricare la rete (${M.DIMENSIONE}, una volta sola). Le immagini restano su questo dispositivo. Continuo?`, 'To find the coronaries the network must be downloaded (about 20 MB, once only). The images stay on this device. Continue?'))) return;
      statoMPR(L('Cerco le coronarie…', 'Looking for the coronaries…'));
      const box = $('#caricamento'), oss = new MutationObserver(() => { if (!box.hidden && box.textContent) statoMPR(box.textContent); }); oss.observe(box, { childList: true, characterData: true, subtree: true, attributes: true });
      try { await alberoCoronaricoIA(); } finally { oss.disconnect(); }
      v = V.volumi.filter((x) => x.albero && x.sIdx === si && x.maschere?.size).pop(); if (!v || mio !== MPR.token) return;   // il motivo lo ha già scritto l'albero
    }
    statoMPR(L('Seguo i vasi dall\'aorta…', 'Following the vessels from the aorta…')); await tick();
    const vol = await volumeDi(si), WH = vol.W * vol.H, m = new Uint8Array(WH * vol.N);
    for (let k = 0; k < vol.N; k++) for (const q of v.maschere.get(vol.kSerie ? vol.kSerie[k] : k) || []) m[k * WH + q] = 1;
    const e = percorsi(vol, m); if (mio !== MPR.token) return;
    if (!$('#btn-cpr').classList.contains('on')) $('#btn-cpr').click();
    if (!e.ok) { info(L('Percorso automatico: ', 'Automatic path: ') + (EN ? 'not found. Click the start and the end of the vessel by hand.' : e.motivo)); return; }
    S = { e, token: mio }; barra(); await mostra(Object.keys(e.vasi).find((k) => k === 'IVA') || Object.keys(e.vasi)[0] || 'r0');
  } catch (x) { console.error(x); info(L('Percorso automatico non riuscito: ', 'Automatic path failed: ') + (x?.message || x)); }
  finally { if (S?.calcolo) S = null; statoMPR(''); }
}
function togli() { S?.box?.remove(); A.$('#cpr-guida').classList.remove('coro'); S?.via?.forEach((f) => f()); S = null; }
function barra() {
  const { $ } = A, { e } = S, box = document.createElement('span'); box.id = 'cpr-vasi'; box.style.cssText = 'display:inline-flex;gap:4px;flex-wrap:wrap;align-items:center';
  // aorta dubbia: niente nomi, solo i rami in ordine di lunghezza
  const nomi = e.dubbio ? [] : Object.keys(VASI).filter((k) => e.vasi[k]), altri = e.rami.map((r, i) => [i, r]).filter(([, r]) => e.dubbio || !nomi.some((k) => Math.hypot(...e.vasi[k].punti.at(-1).map((x, q) => x - r.punti.at(-1)[q])) < 1)).sort((a, b) => b[1].lunghezza - a[1].lunghezza);
  box.innerHTML = nomi.map((k) => `<button type="button" class="ghost" data-v="${k}" title="${L('Nome proposto dalla posizione: controllalo sulle immagini', 'Name suggested from its position: check it on the images')}">${VASI[k]}</button>`).join('')
    + (altri.length ? `<select class="compatto" aria-label="${L('Altri rami', 'Other branches')}"><option value="">${e.dubbio ? L('Vasi trovati…', 'Vessels found…') : L('Altri rami…', 'Other branches…')}</option>${altri.map(([i, r]) => `<option value="r${i}">${r.sin && !e.dubbio ? L('Sinistra', 'Left') : e.dubbio ? L('Vaso', 'Vessel') : L('Destra', 'Right')}, ${Math.round(r.lunghezza / 10)} cm</option>`).join('')}</select>` : '');
  // con i vasi già trovati i comandi per i punti a mano non servono: la barra resta su una riga (Chiudi e poi CPR per i clic a mano)
  const st = document.createElement('style'); st.textContent = '#cpr-guida.coro>:not(#cpr-vasi):not(#cpr-esci){display:none!important}#cpr-vasi .on{outline:2px solid #ffd23c}'
    // schermo largo: il vaso disteso prende tutta l\'altezza a sinistra, grafico e misure stanno a destra
    + '@media(min-width:1100px){.mpr:has(#cpr-guida.coro) .grande .cpr-pannello:not([hidden]):has(#cpr-analisi:not([hidden])){display:grid;grid-template:auto minmax(0,1fr)/minmax(0,1fr) minmax(0,1fr)}.mpr:has(#cpr-guida.coro) .grande .cpr-barra{grid-column:1/-1}.mpr:has(#cpr-guida.coro) .grande #cpr-tela{height:100%;min-width:0}.mpr:has(#cpr-guida.coro) .grande .cpr-analisi{max-height:none}}'; box.append(st);
  $('#cpr-guida').classList.add('coro'); $('#cpr-guida').prepend(box); S.box = box; S.via = [];
  box.onclick = (ev) => { const b = ev.target.closest('[data-v]'); if (b) mostra(b.dataset.v); }; const sel = box.querySelector('select'); if (sel) sel.onchange = () => { if (sel.value) mostra(sel.value); };
  // un clic sulla CPR porta i tre piani in quel punto del vaso
  const tela = $('#cpr-tela'), clic = (ev) => { if (S && !$('#cpr-lente').classList.contains('on')) vai(ev); }; tela.addEventListener('click', clic); S.via.push(() => tela.removeEventListener('click', clic));
  const oss = new MutationObserver(() => { if (!$('#btn-cpr').classList.contains('on')) togli(); }); oss.observe($('#btn-cpr'), { attributes: true, attributeFilter: ['class'] }); S.via.push(() => oss.disconnect());
}
function vai(ev) {
  const { $, MPR } = A, t = $('#cpr-tela'), r = MPR.modulo.calcolaCPR({ angolo: +$('#cpr-angolo').value, larghezza: +$('#cpr-larg').value }), b = t.getBoundingClientRect(); if (!r) return;
  const sc = Math.min(t.width / r.larghezza, t.height / r.altezza), y = (ev.clientY - b.top) * t.height / b.height, s = Math.max(0, Math.min(r.lunghezza, (y - (t.height - r.altezza * sc) / 2) / sc * r.passo)), P = MPR.modulo.puntiCPR();
  const w = lungo(P, s); if (w) MPR.modulo.vaiAlPunto(w);
}
async function mostra(k) {
  const { $, MPR, statoMPR } = A, io = S, v = k[0] === 'r' ? io.e.rami[+k.slice(1)] : io.e.vasi[k]; if (!v || io.occupato) return; io.occupato = true;
  try {
    io.box.querySelectorAll('[data-v]').forEach((b) => { b.classList.toggle('on', b.dataset.v === k); b.setAttribute('aria-pressed', b.dataset.v === k); }); const sel = io.box.querySelector('select'); if (sel && k[0] !== 'r') sel.value = '';
    $('#cpr-larg').value = '40'; MPR.modulo.puntiCPR(v.punti); $('#mpr-info').textContent = '';
    $('#cpr-vaso').click(); await tick(60); await finche(() => $('#mpr-stato').hidden); if (S !== io) return;
    // se l'analisi non trova un vaso continuo resta la CPR lungo il percorso della rete, senza misure
    const nome = VASI[k] || L('Ramo', 'Branch'); let nota = '';
    if ($('#cpr-analisi').hidden || /:/.test($('#mpr-info').textContent)) { MPR.modulo.puntiCPR(v.punti); $('#cpr-crea').click(); nota = L(' Misure non disponibili: il lume non si segue con continuità.', ' No measurements: the lumen cannot be followed continuously.'); }
    else if ($('#coro-vaso') && VASI[k]) $('#coro-vaso').value = k;
    if (v.salti.length) nota += L(` Attenzione: tra i pezzi trovati dalla rete c'è un salto a ${v.salti.map((x) => Math.round(x / 10)).join(' e ')} cm: controlla che il vaso sia lo stesso.`, ` Caution: the network left a gap at ${v.salti.map((x) => Math.round(x / 10)).join(' and ')} cm: check that the vessel is the same.`);
    if (v.fermata) nota += L(` La linea si ferma dove il vaso perde il contrasto: può essere troppo sottile o chiuso, guarda più a valle.`, ` The path stops where the vessel loses contrast: it may be too thin or occluded, look further downstream.`);
    nota = `${nome}: ${L('percorso proposto dall\'IA, da controllare sulle immagini. Clic sulla CPR: i piani vanno in quel punto.', 'path suggested by AI, to be checked on the images. Click the CPR to move the planes there.')}${nota}`;
    // sotto le misure, non sopra: la scritta dell'MPR coprirebbe «Copia nel referto»
    if ($('#cpr-analisi').hidden) $('#mpr-info').textContent = nota; else { $('#mpr-info').textContent = ''; const q = document.createElement('p'); q.id = 'cpr-nota'; q.className = 'muted small'; q.textContent = nota; $('#cpr-esito').prepend(q); }
    $('#cpr-angolo').dispatchEvent(new Event('input')); MPR.modulo.vaiAlPunto(lungo(MPR.modulo.puntiCPR(), v.lunghezza * 0.25));
  } finally { io.occupato = false; }
}
