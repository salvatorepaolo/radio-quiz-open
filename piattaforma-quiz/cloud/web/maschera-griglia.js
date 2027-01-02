// SPDX-License-Identifier: EUPL-1.2
// Correzione a mano delle segmentazioni automatiche nelle viste MPR (2/1/2027): pennello e gomma a sfera o a disco su una
// griglia 3D di etichette, togli un pezzo, tieni solo un pezzo, annulla. Solo calcoli, senza DOM.
// Togliere un pezzo: un organo unito ai vasi da un ponte sottile si stacca con un'apertura morfologica (erosione di 3 mm, parte
// cliccata, riallargamento dentro la maschera: Serra J., Image Analysis and Mathematical Morphology, 1982).
import { distanzaDentro } from './levelset.js';

/** Una pennellata centrata in c = [i, j, k] (anche frazioni). Cambia lab e scrive in diff (Map voxel → valore di prima).
 *  piano: { n: normale del piano in mm lungo gli assi della griglia, meta: semispessore in mm } = solo disco.
 *  valore 0 = gomma. ammesso(p): facoltativa, voxel in cui il pennello può scrivere. Restituisce gli strati cambiati. */
export function colpo(lab, { W, H, N, sp }, c, rmm, { valore = 1, piano = null, ammesso = null, diff = null } = {}) {
  const cambiati = new Set(), r2 = rmm * rmm, a = [0, 1, 2].map((q) => Math.max(0, Math.ceil(c[q] - rmm / sp[q]))), b = [W, H, N].map((d, q) => Math.min(d - 1, Math.floor(c[q] + rmm / sp[q])));
  for (let k = a[2]; k <= b[2]; k++) for (let j = a[1]; j <= b[1]; j++) for (let i = a[0]; i <= b[0]; i++) {
    const x = (i - c[0]) * sp[0], y = (j - c[1]) * sp[1], z = (k - c[2]) * sp[2];
    if (x * x + y * y + z * z > r2) continue;
    if (piano && Math.abs(x * piano.n[0] + y * piano.n[1] + z * piano.n[2]) > piano.meta) continue;
    const p = (k * H + j) * W + i, v = lab[p]; if (v === valore || (valore && ammesso && !ammesso(p))) continue;
    if (diff && !diff.has(p)) diff.set(p, v);
    lab[p] = valore; cambiati.add(k);
  }
  return cambiati;
}
/** tratto da a a b: colpi a mezzo raggio di distanza, senza buchi se il mouse va veloce */
export function trattoGriglia(lab, R, a, b, rmm, opz) {
  const L = Math.hypot(...[0, 1, 2].map((q) => (b[q] - a[q]) * R.sp[q])), n = Math.max(1, Math.ceil(L / Math.max(0.5, rmm / 2))), tutti = new Set();
  for (let s = 0; s <= n; s++) for (const k of colpo(lab, R, [0, 1, 2].map((q) => a[q] + (b[q] - a[q]) * s / n), rmm, opz)) tutti.add(k);
  return tutti;
}

const vicini = (p, W, H, N) => { const WH = W * H, i = p % W, j = ((p / W) | 0) % H, k = (p / WH) | 0, o = [];
  if (i > 0) o.push(p - 1); if (i < W - 1) o.push(p + 1); if (j > 0) o.push(p - W); if (j < H - 1) o.push(p + W); if (k > 0) o.push(p - WH); if (k < N - 1) o.push(p + WH); return o; };
function connessi(dentro, seme, W, H, N, limite = Infinity) {
  const visti = new Uint8Array(W * H * N), l = [seme]; visti[seme] = 1;
  for (let q = 0; q < l.length && l.length < limite; q++) for (const r of vicini(l[q], W, H, N)) if (!visti[r] && dentro(r)) { visti[r] = 1; l.push(r); }
  return { l, visti };
}
/** voxel acceso più vicino a c = [i, j, k] entro «mm», o −1 */
export function accesoVicino(lab, { W, H, N, sp }, c, mm = 4) {
  let best = mm * mm, p = -1; const R = sp.map((s) => Math.ceil(mm / s)), C = c.map(Math.round);
  for (let k = C[2] - R[2]; k <= C[2] + R[2]; k++) for (let j = C[1] - R[1]; j <= C[1] + R[1]; j++) for (let i = C[0] - R[0]; i <= C[0] + R[0]; i++) {
    if (i < 0 || j < 0 || k < 0 || i >= W || j >= H || k >= N) continue; const q = (k * H + j) * W + i; if (!lab[q]) continue;
    const d = ((i - c[0]) * sp[0]) ** 2 + ((j - c[1]) * sp[1]) ** 2 + ((k - c[2]) * sp[2]) ** 2; if (d <= best) { best = d; p = q; } }
  return p;
}
/** elenco dei voxel del pezzo che contiene p (stessa etichetta). stacca: mm dell'erosione che rompe i ponti sottili (0 = tutto il connesso) */
export function pezzo(lab, { W, H, N, sp }, p, { stacca = 3 } = {}) {
  const v = lab[p]; if (!v) return [];
  const tutto = connessi((q) => lab[q] === v, p, W, H, N).l; if (!stacca) return tutto;
  // riquadro della parte connessa: la distanza si calcola solo lì
  const WH = W * H, lo = [W, H, N], hi = [0, 0, 0];
  for (const q of tutto) { const c = [q % W, ((q / W) | 0) % H, (q / WH) | 0]; for (let a = 0; a < 3; a++) { if (c[a] < lo[a]) lo[a] = c[a]; if (c[a] > hi[a]) hi[a] = c[a]; } }
  const w = hi[0] - lo[0] + 1, h = hi[1] - lo[1] + 1, n = hi[2] - lo[2] + 1, m = new Uint8Array(w * h * n), loc = (q) => ((((q / WH) | 0) - lo[2]) * h + (((q / W) | 0) % H) - lo[1]) * w + (q % W) - lo[0];
  const glob = (q) => ((((q / (w * h)) | 0) + lo[2]) * H + (((q / w) | 0) % h) + lo[1]) * W + (q % w) + lo[0];
  for (const q of tutto) m[loc(q)] = 1;
  const d = distanzaDentro(m, w, h, n, sp, 0), P = loc(p), nucleo = (q) => m[q] && d[q] > stacca;
  // nucleo cliccato: quello raggiungibile dal clic entro pochi millimetri
  const passi = (mm) => Math.max(1, Math.ceil(mm / Math.min(sp[0], sp[1], Math.max(sp[2], 1))));
  const allarga = (semi, dentro, volte) => { const visti = new Uint8Array(m.length); let fronte = semi.slice(); const l = semi.slice(); for (const q of semi) visti[q] = 1;
    for (let t = 0; t < volte && fronte.length; t++) { const nuovo = []; for (const q of fronte) for (const r of vicini(q, w, h, n)) if (!visti[r] && dentro(r)) { visti[r] = 1; nuovo.push(r); l.push(r); } fronte = nuovo; } return l; };
  let seme = nucleo(P) ? P : -1; if (seme < 0) for (const q of allarga([P], (q) => m[q], passi(stacca + 1))) if (nucleo(q)) { seme = q; break; }
  if (seme >= 0 && (nucleo(P) || d[P] > 0.5 * stacca)) return allarga(connessi(nucleo, seme, w, h, n).l, (q) => m[q] && !nucleo(q), passi(stacca + 1)).map(glob);
  // clic su un ramo sottile: il ramo, senza i nuclei grossi a cui è attaccato
  const grossi = new Uint8Array(m.length); { const s = []; for (let q = 0; q < m.length; q++) if (nucleo(q)) s.push(q); for (const q of allarga(s, (q) => m[q], passi(stacca + 1))) grossi[q] = 1; }
  if (grossi[P]) return seme >= 0 ? allarga(connessi(nucleo, seme, w, h, n).l, (q) => m[q] && !nucleo(q), passi(stacca + 1)).map(glob) : tutto;
  return connessi((q) => m[q] && !grossi[q], P, w, h, n).l.map(glob);
}
/** conta i voxel di ogni etichetta */
export function conta(lab) { const c = new Float64Array(256); for (let p = 0; p < lab.length; p++) c[lab[p]]++; c[0] = 0; return c; }
