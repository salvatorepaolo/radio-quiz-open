// Finestra «Età ossea» (2/1/2027, chiesta da Salvatore Buemi): a tutto schermo come il referto, 1/3 all'immagine originale e
// 2/3 alle funzioni: dati del paziente, stima automatica, atlante di confronto e testo per il referto, tutto in vista.
// La stima non usa più la finestra scelta nel visualizzatore: i valori sono portati a 0-255 tra i percentili 0,5 e 99,5
// (pixelNormalizzati), e alla rete va solo il riquadro della mano, che si vede sull'immagine e si può correggere, ruotare
// e invertire. Il sesso non si dà mai per scontato: se l'esame non lo dice, va scelto prima della stima.
import * as MI from './marchio-ia.js';
import { datiEtaImmagine, stimaEtaOssea, BIBLIO_ETA, METODO_ETA } from './strumenti-clinici.js';
let A = null, E = null, IA = null;
const MODELLO = 'Deeplasia (RSNA)', $ = (s) => document.querySelector('#dlg-eta ' + s);
const anni = (x, d = 1) => A.virgola(x, d), segno = (x) => (x > 0 ? '+' : '') + anni(x);
// mesi → «9 anni e 1 mese», come si legge in un referto
export function anniMesi(m) {
  const t = Math.round(m), a = Math.floor(t / 12), r = t % 12, aa = a === 1 ? '1 anno' : `${a} anni`, mm = r === 1 ? '1 mese' : `${r} mesi`;
  return !a ? mm : r ? `${aa} e ${mm}` : aa;
}
// testo per il referto: fonte 'ia' (stima in mesi, errore medio) o 'atlante' (uno o due riferimenti in anni)
export function testoEta({ fonte, mesi, mae, rif, sesso, eta, mano }, virgola, en = false) {
  const r = stimaEtaOssea(fonte === 'mano' ? [mano / 12] : fonte === 'ia' ? [mesi / 12] : rif, eta);
  if (en) {
    const sx = sesso === 'M' ? 'male' : sesso === 'F' ? 'female' : '', t = Math.round(mesi), a = Math.abs(r.diff), v = r.diff > 0 ? 'advanced' : 'delayed';
    const diff = r.diff == null ? '' : ` Chronological age ${virgola(eta, 1)} years: bone age ${a < 1 ? 'consistent with chronological age' : `${v} by ${virgola(a, 1)} years, ${a <= 2 ? 'borderline, to be assessed with the full atlas and the clinical picture' : 'probably significant (more than about 2 standard deviations; Zhang et al. 2013)'}`}.`;
    if (fonte === 'mano') return `Bone age: ${Math.floor(mano / 12)} years ${mano % 12} months${sx ? ` (${sx})` : ''}, set by the reader${mesi != null ? ` after the automatic estimate (${Math.floor(t / 12)} years ${t % 12} months)` : ''}.${diff}`;
    return fonte === 'ia'
      ? `Estimated bone age: ${Math.floor(t / 12)} years ${t % 12} months (${sx}), mean error of the method ${virgola(mae, 1)} months.${diff} Method: neural network trained on hand radiographs with Greulich and Pyle bone ages (RSNA), to be confirmed by reading the atlas.`
      : `Estimated bone age: about ${virgola(r.stima, 1)} years${sx ? ` (${sx})` : ''}${r.intervallo ? `, between the references of ${virgola(rif[0], 1)} and ${virgola(rif[1], 1)} years` : ''}.${diff} Method: visual comparison with an atlas of wrist radiographs (GRAZPEDWRI-DX, children without fractures), not the whole-hand Greulich and Pyle atlas.`;
  }
  const sx = sesso === 'M' ? 'maschile' : sesso === 'F' ? 'femminile' : '';
  const diff = r.diff != null ? ` Età anagrafica ${virgola(eta, 1)} anni: età ossea ${r.giudizio}.` : '';
  if (fonte === 'mano') return `Età ossea: ${anniMesi(mano)}${sx ? ` (sesso ${sx})` : ''}, valore indicato da chi legge${mesi != null ? ` dopo la stima automatica (${anniMesi(mesi)})` : ''}.${diff}`;
  return fonte === 'ia'
    ? `Età ossea stimata: ${anniMesi(mesi)} (sesso ${sx}), errore medio del metodo ${virgola(mae, 1)} mesi.${diff} Metodo: rete neurale addestrata su radiografie della mano con età ossea di Greulich e Pyle (RSNA), da confermare con la lettura dell'atlante.`
    : `Età ossea stimata: circa ${virgola(r.stima, 1)} anni${sx ? ` (sesso ${sx})` : ''}${r.intervallo ? `, tra i riferimenti di ${virgola(rif[0], 1)} e ${virgola(rif[1], 1)} anni` : ''}.${diff} Metodo: ${METODO_ETA}.`;
}
function finestra() {
  let d = document.querySelector('#dlg-eta'); if (d) return d;
  d = document.createElement('dialog'); d.id = 'dlg-eta'; d.className = 'dlg-eta'; d.setAttribute('aria-labelledby', 'eta-titolo');
  const azienda = document.body.classList.contains('azienda');
  d.innerHTML = `<div class="ref-testa"><h3 id="eta-titolo">✋ Età ossea</h3><span class="spacer"></span><a class="small" href="/riferimenti.html#eta-ossea" target="_blank" rel="noopener">📚 Riferimenti</a><button type="button" class="ghost" id="eta-chiudi">✕ Chiudi</button></div>
  <div class="eta-griglia">
    <section class="eta-img" aria-label="Immagine originale"><canvas id="eta-tela" aria-label="Radiografia del paziente"></canvas>
      <div class="riga"><button type="button" class="ghost piccolo" id="eta-ruota" title="Ruota di 90° in senso orario">↻ Ruota</button><button type="button" class="ghost piccolo" id="eta-inverti" title="Scambia bianco e nero: l'osso deve essere chiaro">◐ Inverti</button>${azienda ? '' : '<button type="button" class="ghost piccolo" id="eta-auto">Riquadro automatico</button><button type="button" class="ghost piccolo" id="eta-tutta">Immagine intera</button>'}</div>
      <p class="small muted">Rotella: ingrandisci. Trascina: sposta. Doppio clic: tutta l'immagine.</p>${azienda ? '' : '<p class="small" id="eta-aiuto-riq">Il riquadro azzurro è quello che legge la rete: deve contenere una sola mano con il polso, dita in alto. Trascina i bordi per correggerlo.</p>'}</section>
    <div class="eta-funz">
      <section class="eta-blocco" id="eta-dati"><h4>1 · Paziente</h4><div class="clin-scelte"><span>Sesso</span><button type="button" data-eta-sesso="M">Maschio</button><button type="button" data-eta-sesso="F">Femmina</button>
        <label>Età anagrafica <input id="eta-anni" type="number" min="0" max="19" step="0.1"> anni</label><span class="small muted" id="eta-fonte"></span></div></section>
      <div class="eta-due">
        ${azienda ? '' : `<section class="eta-blocco" id="eta-rete"><h4>2 · Stima automatica</h4><button type="button" id="eta-stima">🤖 Calcola la stima</button><div id="eta-ris" aria-live="polite"></div></section>`}
        <section class="eta-blocco" id="eta-ref"><h4>${azienda ? '3' : '4'} · Testo per il referto</h4><div class="clin-scelte eta-mano"><span>Età ossea</span><label><input id="eta-m-anni" type="number" min="0" max="19" step="1"> anni</label><label><input id="eta-m-mesi" type="number" min="0" max="11" step="1"> mesi</label><span class="small muted" id="eta-m-nota"></span></div><textarea id="eta-testo" rows="6" placeholder="Il testo compare dopo la stima automatica o dopo la scelta nell'atlante. Si può modificare."></textarea><div class="riga"><button type="button" id="eta-copia" disabled>Copia nel referto</button></div></section>
        <section class="eta-blocco" id="eta-atl"><h4>${azienda ? '2' : '3'} · Atlante di confronto</h4><div class="clin-atlante"><button type="button" class="ghost" id="eta-prec" aria-label="Più giovane">◀</button><figure><img id="eta-rif" alt=""><figcaption id="eta-rif-t"></figcaption></figure><button type="button" class="ghost" id="eta-succ" aria-label="Più grande">▶</button></div>
          <input type="range" id="eta-scorri" min="0" step="1" aria-label="Età di riferimento"><div class="riga"><button type="button" class="piccolo" id="eta-scegli">È la più simile</button><button type="button" class="piccolo ghost" id="eta-meta"></button></div>
          <p class="small muted">Confronta i nuclei del carpo e le epifisi distali di radio e ulna: forma, larghezza rispetto alla metafisi, fusione.</p></section>
      </div>
      <details class="small"><summary>Metodo, limiti e bibliografia</summary><div id="eta-metodo"></div></details>
    </div></div>`;
  document.body.append(d);
  const q = (s) => d.querySelector(s);
  q('#eta-chiudi').onclick = () => d.close();
  d.addEventListener('keydown', (e) => e.stopPropagation());   // le scorciatoie del visualizzatore restano ferme
  d.querySelectorAll('[data-eta-sesso]').forEach((b) => { b.onclick = () => { const rif = voci()[E.i]?.eta; E.sesso = b.dataset.etaSesso; vicino(rif ?? E.eta); cambiato(); }; });
  q('#eta-anni').onchange = (e) => { E.eta = e.target.value === '' ? null : Math.max(0, Math.min(19, +e.target.value)); E.fonteEta = ''; mostra(); scrivi(); };
  q('#eta-prec').onclick = () => { E.i--; mostra(); }; q('#eta-succ').onclick = () => { E.i++; mostra(); };
  q('#eta-scorri').oninput = (e) => { E.i = +e.target.value; mostra(); };
  q('#eta-scegli').onclick = () => { E.fonte = 'atlante'; E.rif = [voci()[E.i].eta]; scrivi(); };
  q('#eta-meta').onclick = () => { const v = voci(); E.fonte = 'atlante'; E.rif = [v[E.i].eta, v[E.i + 1].eta]; scrivi(); };
  q('#eta-m-anni').onchange = q('#eta-m-mesi').onchange = () => {
    const a = q('#eta-m-anni').value, m = q('#eta-m-mesi').value; if (a === '' && m === '') return;
    E.mano = Math.max(0, Math.min(19 * 12 + 11, Math.round(+a || 0) * 12 + Math.round(+m || 0))); E.fonte = 'mano'; scrivi();
  };
  q('#eta-testo').oninput = () => { q('#eta-copia').disabled = !q('#eta-testo').value.trim(); };
  q('#eta-copia').onclick = () => { const t = q('#eta-testo').value.trim(); if (!t) return; d.close(); A.copiaNelReferto(E.fonte === 'ia' ? MI.testoIA(t, MODELLO) : t, 'Età ossea copiata nel referto'); };
  q('#eta-ruota').onclick = () => { E.giri = (E.giri + 1) % 4; E.vista = null; disegna(); cambiato(); };
  q('#eta-inverti').onclick = () => { for (let j = 0; j < E.g.length; j++) E.g[j] = 255 - E.g[j]; E.tela = null; if (E.auto) riquadroAuto(); disegna(); cambiato(); };
  if (!azienda) {
    q('#eta-auto').onclick = () => { riquadroAuto(); disegna(); cambiato(); };
    q('#eta-tutta').onclick = () => { E.auto = false; E.r = { x0: 0, y0: 0, x1: E.W, y1: E.H }; disegna(); cambiato(); };
    q('#eta-stima').onclick = () => { E.attiva = true; stima(); };
  }
  puntatore(q('#eta-tela'));
  new ResizeObserver(() => { if (E && d.open) disegna(); }).observe(q('.eta-img'));
  return d;
}
const voci = () => E.indice.immagini.filter((x) => x.sesso === (E.sesso || 'M')).sort((a, b) => a.eta - b.eta);
function vicino(eta) { const v = voci(); if (eta == null) return; E.i = v.reduce((m, x, j) => (Math.abs(x.eta - eta) < Math.abs(v[m].eta - eta) ? j : m), 0); }
function mostra() {
  const v = voci(); E.i = Math.max(0, Math.min(v.length - 1, E.i)); const x = v[E.i], n = v[E.i + 1];
  document.querySelectorAll('#dlg-eta [data-eta-sesso]').forEach((b) => { const su = b.dataset.etaSesso === E.sesso; b.classList.toggle('on', su); b.setAttribute('aria-pressed', su); });
  $('#eta-dati').classList.toggle('manca', !E.sesso);
  $('#eta-fonte').textContent = [!E.sesso && 'Scegli il sesso: cambia molto la stima.', E.fonteEta && '(letta dall\'esame)'].filter(Boolean).join(' ');
  $('#eta-anni').value = E.eta ?? '';
  $('#eta-rif').src = `/atlante-eta-ossea/${encodeURIComponent(x.file)}`; $('#eta-rif').alt = `Polso di riferimento, ${anni(x.eta)} anni`;
  $('#eta-rif-t').textContent = `${anni(x.eta)} ${MI.inglese() ? `years · ${x.sesso === 'M' ? 'male' : 'female'}` : `anni · ${x.sesso === 'M' ? 'maschio' : 'femmina'}`} · ${E.i + 1} / ${v.length}`;
  $('#eta-prec').disabled = !E.i; $('#eta-succ').disabled = !n; $('#eta-scorri').max = v.length - 1; $('#eta-scorri').value = E.i;
  $('#eta-scegli').disabled = !E.sesso; $('#eta-meta').hidden = !n; $('#eta-meta').disabled = !E.sesso; if (n) $('#eta-meta').textContent = `A metà con la successiva (${anni(n.eta)} anni)`;
  if ($('#eta-stima')) { $('#eta-stima').disabled = !E.sesso; $('#eta-stima').hidden = !!E.attiva && !!E.sesso; }
}
// cambiato qualcosa che cambia la stima (sesso, riquadro, rotazione): quella vecchia non resta mai a schermo
let attesa = 0;
function cambiato() {
  E.giro++; E.mesi = null; if (E.fonte === 'mano') scrivi(); else if (E.fonte) { E.fonte = ''; E.rif = null; $('#eta-testo').value = ''; $('#eta-copia').disabled = true; valoreAMano(null); }
  const el = $('#eta-ris'); if (el) { MI.smarca(el); el.textContent = ''; }
  mostra(); clearTimeout(attesa); if (E.attiva && E.sesso) attesa = setTimeout(stima, 250);
}
async function stima() {
  const el = $('#eta-ris'); if (!el || !E.sesso) return;
  const io = ++E.giro, mio = E; mostra(); MI.smarca(el); el.textContent = 'Calcolo in corso nel browser (l\'immagine non esce dal computer)…';
  try {
    const info = await IA.infoModello(), p = IA.ritaglia(E.g, E.W, E.H, E.r, E.giri), m = await IA.stimaPixel(p.g, p.W, p.H, E.sesso === 'M');
    if (mio !== E || io !== E.giro) return;
    E.mesi = m; E.mae = info.errore_medio_mesi; if (E.fonte !== 'mano') E.fonte = 'ia';   // un valore corretto a mano non si sovrascrive
    el.innerHTML = `<p class="eta-num"><b>${A.esc(anniMesi(m))}</b></p><p>${MI.inglese() ? `${anni(m / 12)} years, mean error ± ${anni(E.mae)} months` : `${anni(m / 12)} anni, errore medio ± ${anni(E.mae)} mesi`}</p><p id="eta-diff"></p>
      <p class="small">Vale solo per una mano intera con il polso, in proiezione PA. Su un polso da solo, una proiezione laterale o due mani insieme non è affidabile.</p><button type="button" class="ghost piccolo" id="eta-usa">Usa questa stima nel testo</button>`;
    $('#eta-usa').onclick = () => { E.fonte = 'ia'; scrivi(); };
    MI.marca(el, MODELLO, 'stima'); vicino(m / 12); mostra(); scrivi();
  } catch (e) { console.error(e); if (io === E.giro) el.textContent = 'Stima automatica non disponibile: ' + e.message; }
}
function valoreAMano(m) {
  $('#eta-m-anni').value = m == null ? '' : Math.floor(m / 12); $('#eta-m-mesi').value = m == null ? '' : m % 12;
  $('#eta-m-nota').textContent = E.fonte === 'mano' ? 'corretta a mano' : E.fonte === 'ia' ? 'dalla stima automatica, si può correggere' : E.fonte ? 'dall\'atlante, si può correggere' : 'si può scrivere a mano';
}
function scrivi() {
  const d = $('#eta-diff'); if (d) { const r = E.mesi != null ? stimaEtaOssea([E.mesi / 12], E.eta) : null; d.textContent = r?.diff != null ? `Differenza ${segno(r.diff)} anni: ${r.giudizio}.` : 'Scrivi l\'età anagrafica per avere la differenza.'; }
  if (!E.fonte) return;
  $('#eta-testo').value = testoEta({ fonte: E.fonte, mesi: E.mesi, mae: E.mae, rif: E.rif, mano: E.mano, sesso: E.sesso, eta: E.eta }, A.virgola, MI.inglese()); $('#eta-copia').disabled = false;
  valoreAMano(Math.round(E.fonte === 'mano' ? E.mano : E.fonte === 'ia' ? E.mesi : (E.rif.reduce((a, b) => a + b, 0) / E.rif.length) * 12));
}
function riquadroAuto() { E.auto = true; E.r = IA ? IA.riquadroMano(E.g, E.W, E.H) : { x0: 0, y0: 0, x1: E.W, y1: E.H }; }
// ---- immagine originale: adattata al riquadro, con zoom, spostamento e riquadro della mano
function telaSorgente() {
  if (E.tela) return E.tela;
  const c = document.createElement('canvas'), x = (c.width = E.W, c.height = E.H, c.getContext('2d')), d = x.createImageData(E.W, E.H);
  for (let j = 0; j < E.g.length; j++) { d.data[4 * j] = d.data[4 * j + 1] = d.data[4 * j + 2] = E.g[j]; d.data[4 * j + 3] = 255; }
  x.putImageData(d, 0, 0); return (E.tela = c);
}
function geom() {
  const c = $('#eta-tela'), W = c.clientWidth, H = c.clientHeight, q = E.giri % 2, iw = q ? E.H : E.W, ih = q ? E.W : E.H;
  E.vista ||= { z: 1, px: 0, py: 0 }; const s = Math.min(W / iw, H / ih) * E.vista.z;
  return { c, W, H, s, cx: W / 2 + E.vista.px, cy: H / 2 + E.vista.py, a: (E.giri * Math.PI) / 2 };
}
const aTela = (g, x, y) => { const u = (x - E.W / 2) * g.s, v = (y - E.H / 2) * g.s, k = Math.round(Math.cos(g.a)), n = Math.round(Math.sin(g.a)); return [g.cx + u * k - v * n, g.cy + u * n + v * k]; };
const daTela = (g, X, Y) => { const u = X - g.cx, v = Y - g.cy, k = Math.round(Math.cos(g.a)), n = Math.round(Math.sin(g.a)); return [(u * k + v * n) / g.s + E.W / 2, (-u * n + v * k) / g.s + E.H / 2]; };
function disegna() {
  const g = geom(), r = devicePixelRatio || 1, x = g.c.getContext('2d'); if (!g.W || !g.H) return;
  g.c.width = Math.round(g.W * r); g.c.height = Math.round(g.H * r); x.setTransform(r, 0, 0, r, 0, 0); x.fillStyle = '#000'; x.fillRect(0, 0, g.W, g.H);
  x.save(); x.translate(g.cx, g.cy); x.rotate(g.a); x.scale(g.s, g.s); x.drawImage(telaSorgente(), -E.W / 2, -E.H / 2); x.restore();
  if (!IA) return;
  const [a, b] = aTela(g, E.r.x0, E.r.y0), [c, d] = aTela(g, E.r.x1, E.r.y1);
  x.strokeStyle = '#4cc9f0'; x.lineWidth = 2; x.strokeRect(Math.min(a, c), Math.min(b, d), Math.abs(c - a), Math.abs(d - b));
}
function puntatore(c) {
  let t = null;
  const pos = (e) => { const b = c.getBoundingClientRect(); return [e.clientX - b.left, e.clientY - b.top]; };
  // lati del riquadro vicini al puntatore (in pixel dell'immagine originale)
  const lati = (X, Y) => { if (!IA) return []; const g = geom(), [x, y] = daTela(g, X, Y), k = 10 / g.s, r = E.r, l = []; if (x < r.x0 - k || x > r.x1 + k || y < r.y0 - k || y > r.y1 + k) return l;
    if (Math.abs(x - r.x0) < k) l.push('x0'); else if (Math.abs(x - r.x1) < k) l.push('x1'); if (Math.abs(y - r.y0) < k) l.push('y0'); else if (Math.abs(y - r.y1) < k) l.push('y1'); return l; };
  c.onpointerdown = (e) => { const [X, Y] = pos(e); t = { X, Y, l: lati(X, Y), px: E.vista?.px || 0, py: E.vista?.py || 0, mosso: false }; c.setPointerCapture(e.pointerId); };
  c.onpointermove = (e) => {
    const [X, Y] = pos(e); if (!t) { c.style.cursor = lati(X, Y).length ? 'move' : 'grab'; return; }
    t.mosso = true;
    if (!t.l.length) { E.vista.px = t.px + X - t.X; E.vista.py = t.py + Y - t.Y; } else {
      const [x, y] = daTela(geom(), X, Y), r = E.r, min = 32;
      for (const l of t.l) {
        if (l === 'x0') r.x0 = Math.round(Math.max(0, Math.min(r.x1 - min, x))); else if (l === 'x1') r.x1 = Math.round(Math.min(E.W, Math.max(r.x0 + min, x)));
        else if (l === 'y0') r.y0 = Math.round(Math.max(0, Math.min(r.y1 - min, y))); else r.y1 = Math.round(Math.min(E.H, Math.max(r.y0 + min, y)));
      }
      E.auto = false;
    }
    disegna();
  };
  c.onpointerup = c.onpointercancel = () => { const s = t; t = null; if (s?.mosso && s.l.length) cambiato(); };
  c.onwheel = (e) => { e.preventDefault(); const [X, Y] = pos(e), g = geom(), z = Math.max(1, Math.min(12, E.vista.z * Math.exp(-e.deltaY * 0.0015))), k = z / E.vista.z;
    E.vista = z === 1 ? null : { z, px: X - (X - g.cx) * k - g.W / 2, py: Y - (Y - g.cy) * k - g.H / 2 }; disegna(); };
  c.ondblclick = () => { E.vista = null; disegna(); };
}
export async function apri(ponte) {
  A = ponte; const img = A.P()?.img;
  if (A.MPR.attivo || !img?.pix || !['CR', 'DX', 'RX', 'RG', 'DR', 'PX', 'OT', 'RF', 'XA', 'SC', ''].includes(String(img.modalita || '').toUpperCase())) { A.avvisoBreve('Apri nel riquadro attivo la radiografia della mano.'); return; }
  let indice; try { const r = await fetch('/atlante-eta-ossea/indice.json'); if (!r.ok) throw new Error(String(r.status)); indice = await r.json(); }
  catch { A.avvisoBreve('Atlante dell\'età ossea non disponibile'); return; }
  const { pixelNormalizzati } = await import('./fratture-ia.js'), d = datiEtaImmagine(img);
  IA = null; if (!document.body.classList.contains('azienda')) try { const M = await import('./eta-ossea-ia.js'); await M.infoModello(); IA = M; } catch {}
  E = { indice, g: pixelNormalizzati(img), W: img.cols, H: img.rows, sesso: d.sesso, eta: d.eta, fonteEta: d.fonte, i: 0, giri: 0, giro: 0, fonte: '', vista: null, attiva: !!A.CLIENT };
  const dlg = finestra(); riquadroAuto(); vicino(d.eta);
  $('#eta-testo').value = ''; $('#eta-copia').disabled = true; valoreAMano(null);
  if ($('#eta-ris')) { MI.smarca($('#eta-ris')); $('#eta-ris').textContent = ''; }
  if ($('#eta-rete')) { $('#eta-rete').hidden = !IA; $('#eta-auto').hidden = $('#eta-tutta').hidden = $('#eta-aiuto-riq').hidden = !IA; }
  const info = IA ? await IA.infoModello() : null, biblio = (l) => l.map(([t, x]) => `<li>${A.esc(t)}${x ? ` <a href="https://doi.org/${x}" target="_blank" rel="noopener">doi:${x}</a>` : ''}</li>`).join('');
  $('#eta-metodo').innerHTML = `${info ? `<p>Stima automatica: rete neurale con il metodo di Deeplasia (Rassmann et al. 2024), riaddestrata da radio-quiz sul dataset RSNA Pediatric Bone Age (Halabi et al. 2019, età ossee di Greulich e Pyle); errore medio ${anni(info.errore_medio_mesi)} mesi su ${info.immagini} radiografie di verifica. Licenza non commerciale: solo uso didattico.</p>` : ''}
    <p>Atlante: ${A.esc(METODO_ETA)}. Precisione limitata dal passo dell'atlante (circa 6 mesi) e dal giudizio di chi legge. Immagini di ${A.esc(indice.fonte)} (${A.esc(indice.licenza)}).</p><ol>${biblio([...(IA ? IA.BIBLIO_IA : []), ...BIBLIO_ETA])}</ol>`;
  mostra(); if (!dlg.open) dlg.showModal(); disegna();
  if (E.attiva && E.sesso && IA) stima();
}
