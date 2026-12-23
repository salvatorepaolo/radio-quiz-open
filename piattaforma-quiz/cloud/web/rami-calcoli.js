// SPDX-License-Identifier: EUPL-1.2
// Misura di un piccolo ramo arterioso vicino alla sua origine (23/12/2026): sezione perpendicolare al vaso, contorno,
// diametri, perimetro e area. Pensata per i rami della sacca di un aneurisma dell'aorta addominale (mesenterica inferiore
// e lombari), come in: «Evaluation of Total Patent Branch Vessel Ostial Area at Preoperative CT Angiography for
// Predicting Type II Endoleak after Endovascular Aneurysm Repair», Radiology 2026;321(2), doi 10.1148/radiol.260941.
//
//  1. Piano: tra molte direzioni si tiene quella in cui la sezione del lume è più piccola. Per un tubo la sezione più
//     piccola è quella perpendicolare all'asse; un piano che entra nella sacca vicina ha un'area grande e viene scartato.
//  2. Centro: spostato nel centro del lume in ogni sezione (r(θ) ≈ R + o·u(θ), quindi o = (2/n)·Σ r·u).
//  3. Bordo: metà altezza tra lume e tessuto attorno (FWHM, vaso.js). È una proposta: chi misura corregge il contorno.
// Funzioni pure: «campiona(w)» dà il valore del volume nel punto w (mm) o null. Nessuna dipendenza dalla pagina.
import { bordoFWHM } from './vaso.js';
export const RAGGI = 48;
const norma = (v) => { const l = Math.hypot(...v) || 1; return v.map((x) => x / l); };
const croce = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const piu = (c, A, x, B, y) => [c[0] + A[0] * x + B[0] * y, c[1] + A[1] * x + B[1] * y, c[2] + A[2] * x + B[2] * y];
export function assi(T) { const A = norma(croce(T, Math.abs(T[2]) < 0.9 ? [0, 0, 1] : [0, 1, 0])); return { A, B: croce(T, A) }; }
const mediana = (a) => { const b = [...a].sort((x, y) => x - y); return b[b.length >> 1]; };

// raggi del lume nella sezione (c; A, B); aperti = quanti non trovano il bordo entro dmax
function raggi(campiona, c, A, B, n, dmax, ds = 0.1) {
  let ic = 0, k = 0; for (const [x, y] of [[0, 0], [0.3, 0], [-0.3, 0], [0, 0.3], [0, -0.3]]) { const v = campiona(piu(c, A, x, B, y)); if (v != null) { ic += v; k++; } }
  if (!k) return null; ic /= k;
  const prof = [], r0 = []; let aperti = 0;
  for (let t = 0; t < n; t++) {
    const a = t * 2 * Math.PI / n, x = Math.cos(a), y = Math.sin(a), v = [];
    for (let d = 0; d <= dmax + 4; d += ds) { const q = campiona(piu(c, A, x * d, B, y * d)); if (q == null) break; v.push(q); }
    prof.push(v);
    // primo giro: fin dove il valore scende sotto metà del lume (fondo provvisorio 40 HU: tessuti molli)
    const s = (ic + 40) / 2; let i = 0; while (i < v.length && v[i] >= s) i++; r0.push(i * ds); if (i * ds > dmax) aperti++;
  }
  const m = mediana(r0), fuori = []; prof.forEach((v, t) => { if (r0[t] > dmax) return; for (let d = r0[t] + 0.8; d <= r0[t] + 2; d += ds) { const q = v[Math.round(d / ds)]; if (q != null) fuori.push(q); } });
  if (fuori.length < n) return { ic, r: r0, aperti, fondo: null, m };
  const fondo = mediana(fuori), r = prof.map((v, t) => { const b = bordoFWHM(v, ds, ic, fondo); return b == null ? r0[t] : b; });
  return { ic, fondo, r, aperti: r.filter((x) => x > dmax).length, m };
}
const areaDi = (r) => { let a = 0; const n = r.length, s = Math.sin(2 * Math.PI / n) / 2; for (let t = 0; t < n; t++) a += r[t] * r[(t + 1) % n] * s; return a; };
// misure del contorno (raggi equispaziati in mm): diametri min e max per il centro della figura, perimetro, area
export function misure(r) {
  const n = r.length, P = r.map((x, t) => [x * Math.cos(t * 2 * Math.PI / n), x * Math.sin(t * 2 * Math.PI / n)]);
  let per = 0; for (let t = 0; t < n; t++) { const q = P[(t + 1) % n]; per += Math.hypot(q[0] - P[t][0], q[1] - P[t][1]); }
  // larghezza della figura (calibro) in 180 direzioni: minima e massima
  let min = Infinity, max = 0, tMin = 0, tMax = 0;
  for (let g = 0; g < 180; g++) { const x = Math.cos(g * Math.PI / 180), y = Math.sin(g * Math.PI / 180); let lo = Infinity, hi = -Infinity; for (const p of P) { const d = p[0] * x + p[1] * y; if (d < lo) lo = d; if (d > hi) hi = d; }
    const l = hi - lo; if (l < min) { min = l; tMin = g; } if (l > max) { max = l; tMax = g; } }
  const area = areaDi(r);
  return { min, max, tMin, tMax, perimetro: per, area, dPerimetro: per / Math.PI, dArea: 2 * Math.sqrt(area / Math.PI) };
}
// direzioni sparse su mezza sfera (spirale di Fibonacci)
const mezzaSfera = (n) => Array.from({ length: n }, (_, i) => { const z = (i + 0.5) / n, r = Math.sqrt(1 - z * z), a = i * 2.399963229728653; return [r * Math.cos(a), r * Math.sin(a), z]; });
function sezione(campiona, c0, T, dmax, n) {
  const { A, B } = assi(T); let c = c0, s = null;
  for (let g = 0; g < 4; g++) {
    s = raggi(campiona, c, A, B, n, dmax); if (!s || s.aperti) return null;
    let x = 0, y = 0; s.r.forEach((r, t) => { x += r * Math.cos(t * 2 * Math.PI / n); y += r * Math.sin(t * 2 * Math.PI / n); }); x *= 2 / n; y *= 2 / n;
    const o = Math.hypot(x, y); if (o < 0.05) break; const k = Math.min(1, 1 / o); c = piu(c, A, x * k, B, y * k);
  }
  if (Math.hypot(c[0] - c0[0], c[1] - c0[1], c[2] - c0[2]) > 3) return null;   // è scappato in un altro vaso
  return { c, T, A, B, ...s, area: areaDi(s.r) };
}
// lunghezza (mm) su cui il vaso prosegue lungo l'asse, seguendo il punto più chiaro: una calcificazione della parete è un
// granello, un ramo continua
function prosegue(campiona, s, soglia) {
  let tot = 0;
  for (const verso of [1, -1]) {
    let c = s.c, T = s.T.map((x) => x * verso);
    for (let l = 0.5; l <= 6; l += 0.5) {
      const { A, B } = assi(T); let best = -Infinity, w = null;
      for (let x = -0.6; x <= 0.61; x += 0.3) for (let y = -0.6; y <= 0.61; y += 0.3) { const q = piu(c.map((v, i) => v + T[i] * 0.5), A, x, B, y), v = campiona(q); if (v != null && v - 20 * (x * x + y * y) > best) { best = v - 20 * (x * x + y * y); w = q; } }
      if (!w || campiona(w) < soglia) break;
      T = norma(T.map((v, i) => v * 0.6 + (w[i] - c[i]) / 0.5 * 0.4)); c = w; tot += 0.5;
    }
  }
  return tot;
}
/** misura il ramo nel punto cliccato; { ok:false, motivo } se il vaso non si distingue */
export function misuraRamo(campiona, punto, { dmax = 5 } = {}) {
  // aggancio: il punto più chiaro entro 1,2 mm (chi clicca non è mai al centro di un vaso di 2 mm)
  let c = punto, best = -Infinity;
  for (let z = -1.2; z <= 1.21; z += 0.4) for (let y = -1.2; y <= 1.21; y += 0.4) for (let x = -1.2; x <= 1.21; x += 0.4) { const w = [punto[0] + x, punto[1] + y, punto[2] + z], v = campiona(w); if (v != null && v - 25 * (x * x + y * y + z * z) > best) { best = v - 25 * (x * x + y * y + z * z); c = w; } }
  const v0 = campiona(c); if (v0 == null || v0 < 110) return { ok: false, motivo: 'scuro' };
  let mig = null;
  for (const T of mezzaSfera(140)) { const s = sezione(campiona, c, T, dmax, 16); if (s && s.fondo != null && (!mig || s.area < mig.area)) mig = s; }
  if (!mig) return { ok: false, motivo: 'aperto' };
  // rifinitura: direzioni entro 12° e poi 5° da quella trovata
  for (const ang of [0.2, 0.09]) { const { T, A, B } = mig; for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4, s = sezione(campiona, mig.c, norma(piu(T, A, Math.cos(a) * ang, B, Math.sin(a) * ang)), dmax, 24); if (s && s.fondo != null && s.area < mig.area) mig = s; } }
  const f = sezione(campiona, mig.c, mig.T, dmax, RAGGI); if (!f || f.fondo == null) return { ok: false, motivo: 'aperto' };
  // intorno a un ramo ci sono grasso (−100 HU), muscolo (60) o trombo (40): se è chiaro anche il fondo si è dentro la sacca
  // o un organo opacizzato, e il «vaso» è solo rumore
  if (f.fondo > 100) return { ok: false, motivo: 'dentro' };
  if (f.ic - f.fondo < 60) return { ok: false, motivo: 'scuro' };
  const lungo = prosegue(campiona, f, (f.ic + f.fondo) / 2); if (lungo < 5) return { ok: false, motivo: 'corto', lungo };
  // un raggio isolato che sfugge non fa il contorno: mediana di 5
  const n = f.r.length, r = f.r.map((_, t) => mediana([-2, -1, 0, 1, 2].map((d) => f.r[(t + d + n) % n])));
  return { ok: true, c: f.c, T: f.T, A: f.A, B: f.B, r, lume: f.ic, fondo: f.fondo, lungo, ...misure(r) };
}
/** correzione a mano: il contorno passa per il punto (x, y) in mm dal centro; i raggi vicini seguono (gaussiana di ~20°) */
export function tiraContorno(r, x, y) {
  const n = r.length, a = Math.atan2(y, x), d = Math.max(0.2, Math.hypot(x, y)), t0 = ((a / (2 * Math.PI) * n) % n + n) % n, prima = r[Math.round(t0) % n];
  return r.map((v, t) => { let q = Math.abs(t - t0); q = Math.min(q, n - q) * 360 / n; return Math.max(0.2, v + (d - prima) * Math.exp(-q * q / (2 * 20 * 20))); });
}
