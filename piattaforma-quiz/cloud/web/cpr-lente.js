// SPDX-License-Identifier: EUPL-1.2
// Riquadro ingrandito della CPR (27/12/2026): un rettangolo rosso sul vaso disteso e, accanto, lo stesso tratto ricampionato dal volume ogni
// 0,1 mm (non è l'ingrandimento dei pixel sullo schermo). Si sposta con un clic, trascinando o con le frecce. La finestra larga aiuta con calcio e stent.
// Non aggiunge dettagli che la TC non ha: sotto lo spessore degli strati l'immagine è interpolata.
import { EN } from './i18n.js';
const L = (it, en) => (EN ? en : it), ALTO = 16, LARGO = 12, FINE = 0.1;   // mm di vaso nel riquadro
let A = null, S = null;
const STILE = `#cpr-lente-box{position:absolute;right:10px;z-index:7;width:min(46%,340px);border:2px solid #ff5a4d;border-radius:8px;background:#000;color:#e8edf2;font-size:.78rem;overflow:hidden}
#cpr-lente-box canvas{display:block;width:100%;touch-action:none;cursor:grab}#cpr-lente-box .cl-r{display:flex;gap:8px;align-items:center;justify-content:space-between;padding:3px 8px;background:rgba(20,24,30,.92);flex-wrap:wrap}#cpr-lente-box label{display:flex;gap:5px;align-items:center}
#cpr-lente.on{background:var(--acc,#4c8dff);color:#04111f}`;
const n1 = (x) => (EN ? x.toFixed(1) : x.toFixed(1).replace('.', ','));
export function apri(ponte) {
  if (S) { chiudi(); return; }
  A = ponte; const { $ } = A;
  if (!$('#stile-cpr-lente')) document.head.append(Object.assign(document.createElement('style'), { id: 'stile-cpr-lente', textContent: STILE }));
  const box = document.createElement('div'), seg = document.createElement('canvas'), tela = $('#cpr-tela'); box.id = 'cpr-lente-box';
  box.innerHTML = '<div class="cl-r"><span></span><label><input type="checkbox"> <i style="font-style:normal"></i></label></div><canvas tabindex="0"></canvas>';
  box.querySelector('i').textContent = L('finestra larga (calcio, stent)', 'wide window (calcium, stent)'); box.querySelector('canvas').setAttribute('aria-label', L('Tratto di vaso ingrandito: frecce su e giù per spostarlo', 'Enlarged vessel segment: up and down arrows to move it'));
  // il segno sta su una tela propria sopra la CPR: la pagina ridisegna la sua quando vuole
  seg.style.cssText = 'position:absolute;pointer-events:none;z-index:6'; $('#cpr-pannello').append(seg, box);
  S = { box, seg, s: null, x: 0, oss: new MutationObserver(() => chiedi()), via: [] }; $('#cpr-lente').classList.add('on');
  S.oss.observe(tela, { attributes: true, attributeFilter: ['width', 'height'] });   // app.js reimposta la larghezza a ogni disegno della CPR
  const su = (el, ev, f) => { el.addEventListener(ev, f); S.via.push(() => el.removeEventListener(ev, f)); };
  const da = (e) => { const g = S.g; if (!g) return; const r = tela.getBoundingClientRect(); S.s = ((e.clientY - r.top) * (tela.height / r.height) - g.oy) / g.k; S.x = ((e.clientX - r.left) * (tela.width / r.width) - g.ox) / g.k - g.largo / 2; chiedi(); };
  let giu = false; su(tela, 'pointerdown', (e) => { giu = true; da(e); }); su(tela, 'pointermove', (e) => { if (giu) da(e); }); su(window, 'pointerup', () => { giu = false; });
  const z = box.querySelector('canvas'); let y0 = null; su(z, 'pointerdown', (e) => { y0 = [e.clientX, e.clientY]; z.setPointerCapture(e.pointerId); }); su(z, 'pointerup', () => { y0 = null; });
  su(z, 'pointermove', (e) => { if (!y0) return; const f = LARGO / z.clientWidth; S.s -= (e.clientY - y0[1]) * f; S.x -= (e.clientX - y0[0]) * f; y0 = [e.clientX, e.clientY]; chiedi(); });
  su(z, 'keydown', (e) => { const v = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-0.5, 0], ArrowRight: [0.5, 0] }[e.key]; if (!v) return; e.preventDefault(); e.stopPropagation(); S.x += v[0]; S.s += v[1]; chiedi(); });
  su(box.querySelector('input'), 'change', chiedi); disegna();
}
export function chiudi() { if (!S) return; S.oss.disconnect(); S.via.forEach((f) => f()); S.box.remove(); S.seg.remove(); S = null; A.$('#cpr-lente').classList.remove('on'); }
function chiedi() { if (S && !S.rif) S.rif = requestAnimationFrame(() => { if (S) { S.rif = 0; disegna(); } }); }
function disegna() {
  const { $, MPR } = A, tela = $('#cpr-tela'), larg = +$('#cpr-larg').value, ang = +$('#cpr-angolo').value;
  const r = MPR.modulo?.calcolaCPR?.({ angolo: ang, larghezza: larg }); if (!r) { chiudi(); return; }
  // posizione della CPR nella tela: come la disegna app.js (scala unica, centrata)
  const sc = Math.min(tela.width / r.larghezza, tela.height / r.altezza), k = sc / r.passo, ox = (tela.width - r.larghezza * sc) / 2, oy = (tela.height - r.altezza * sc) / 2, tutta = r.lunghezza, alto = Math.min(ALTO, tutta);
  S.g = { k, ox, oy, largo: larg }; if (S.s == null) S.s = tutta * 0.3;
  S.s = Math.max(alto / 2, Math.min(tutta - alto / 2, S.s)); S.x = Math.max(-larg / 2 + LARGO / 2, Math.min(larg / 2 - LARGO / 2, S.x));
  // si ricampiona solo la striscia intorno al centro, larga abbastanza da contenere lo spostamento laterale
  const semi = Math.abs(S.x) + LARGO / 2, f = MPR.modulo.calcolaCPR({ angolo: ang, larghezza: 2 * semi, passo: FINE }), cw = Math.round(LARGO / FINE), ch = Math.round(alto / FINE), c0 = Math.round((S.x + semi - LARGO / 2) / FINE), r0 = Math.max(0, Math.round((S.s - alto / 2) / FINE));
  const larga = S.box.querySelector('input').checked, lo = larga ? -200 : f.voi.lower, hi = larga ? 1500 : f.voi.upper, z = S.box.querySelector('canvas'), kz = z.getContext('2d'), id = new ImageData(cw, ch);
  for (let j = 0; j < ch; j++) for (let i = 0; i < cw; i++) { const v = f.dati[Math.min(f.altezza - 1, r0 + j) * f.larghezza + Math.max(0, Math.min(f.larghezza - 1, c0 + i))], g = Math.max(0, Math.min(255, (v - lo) / Math.max(1, hi - lo) * 255)), p = (j * cw + i) * 4; id.data[p] = id.data[p + 1] = id.data[p + 2] = g; id.data[p + 3] = 255; }
  // il riquadro non supera l'altezza della CPR
  S.box.style.width = `min(46%, 340px, ${Math.max(120, (tela.clientHeight - 110) * cw / ch)}px)`; S.box.style.top = tela.offsetTop + 8 + 'px';   // in alto: in basso a sinistra c'è il testo del 3D
  z.width = cw * 3; z.height = ch * 3; const c = document.createElement('canvas'); c.width = cw; c.height = ch; c.getContext('2d').putImageData(id, 0, 0); kz.imageSmoothingEnabled = true; kz.imageSmoothingQuality = 'high'; kz.drawImage(c, 0, 0, z.width, z.height);
  kz.strokeStyle = kz.fillStyle = '#ffd23c'; kz.lineWidth = 3; const mm5 = 5 / FINE * 3; kz.beginPath(); kz.moveTo(10, 34); kz.lineTo(10 + mm5, 34); kz.stroke(); kz.font = 'bold 20px system-ui'; kz.fillText('5 mm', 10, 24);
  S.box.querySelector('span').textContent = L(`a ${n1(S.s / 10)} cm dall'inizio`, `${n1(S.s / 10)} cm from the start`);
  const g = S.seg, kg = g.getContext('2d'); g.width = tela.width; g.height = tela.height; Object.assign(g.style, { left: tela.offsetLeft + 'px', top: tela.offsetTop + 'px', width: tela.clientWidth + 'px', height: tela.clientHeight + 'px' });
  kg.strokeStyle = '#ff5a4d'; kg.lineWidth = 2; kg.strokeRect(ox + (S.x + larg / 2 - LARGO / 2) * k, oy + (S.s - alto / 2) * k, LARGO * k, alto * k);
}
