// SPDX-License-Identifier: EUPL-1.2
// Coregistrazione deformabile di due esami (precedente sull'attuale), tutta nel browser.
//
// Parte dalla coregistrazione rigida già fatta dal visualizzatore (traslazione + rotazione, NMI): qui si aggiungono
//  1. piramide multirisoluzione (8 mm → 4 mm per l'affine, 4 mm per la deformabile);
//  2. trasformazione affine a 12 gradi di libertà (scala e taglio oltre a rotazione e traslazione);
//  3. deformazione libera a B-spline cubiche (free-form deformation) su una griglia di punti di controllo
//     (50 mm, poi 25 mm), con un termine di regolarità (energia di membrana) che impedisce pieghe;
// cercando il massimo dell'informazione mutua di Mattes (finestre di Parzen B-spline, gradiente analitico): vale
// anche tra apparecchi e sequenze diversi.
//
// Riferimenti:
//  - Mattes D., Haynor D.R., Vesselle H., Lewellen T.K., Eubank W. «PET-CT image registration in the chest using
//    free-form deformations», IEEE Trans Med Imaging 2003;22(1):120-128.
//  - Rueckert D., Sonoda L.I., Hayes C., Hill D.L.G., Leach M.O., Hawkes D.J. «Nonrigid registration using free-form
//    deformations: application to breast MR images», IEEE Trans Med Imaging 1999;18(8):712-721.
//  - Klein S., Staring M., Murphy K., Viergever M.A., Pluim J.P.W. «elastix: a toolbox for intensity-based medical
//    image registration», IEEE Trans Med Imaging 2010;29(1):196-205 (schema a piramide e parametri di partenza).
//  - Nyúl L.G., Udupa J.K., Zhang X. «New variants of a method of MRI scale standardization», IEEE Trans Med Imaging
//    2000;19(2):143-150 (normalizzazione delle intensità RM prima della sottrazione).
//
// Modulo senza dipendenze: gira nel worker del browser (registra-worker.js) e in node (test).

import { coefficientiBspline } from './interpola.js';

const inv3 = (m) => {
  const [a, b, c, d, e, f, g, h, i] = m, A = e * i - f * h, B = -(d * i - f * g), C = d * h - e * g, det = a * A + b * B + c * C;
  return [A / det, -(b * i - c * h) / det, (b * f - c * e) / det, B / det, (a * i - c * g) / det, -(a * f - c * d) / det, C / det, -(a * h - b * g) / det, (a * e - b * d) / det];
};
const mv = (m, v) => [m[0] * v[0] + m[1] * v[1] + m[2] * v[2], m[3] * v[0] + m[4] * v[1] + m[5] * v[2], m[6] * v[0] + m[7] * v[1] + m[8] * v[2]];

// ---- griglia: volume ridotto a circa «mm» per lato, in coordinate comuni (dopo la trasformazione rigida T).
// vol: { W, H, N, dati, assi, sp, origine }; T: { R (9), t (3) }. Restituisce { W, H, N, dati, o, L, Li }:
// punto comune del voxel v = o + L·v.
export function griglia(vol, T, mm) {
  const f = vol.sp.map((s) => Math.max(1, Math.round(mm / s))), W = Math.max(1, Math.floor(vol.W / f[0])), H = Math.max(1, Math.floor(vol.H / f[1])), N = Math.max(1, Math.floor(vol.N / f[2]));
  const dati = new Float32Array(W * H * N), d = vol.dati, WH0 = vol.W * vol.H, n = f[0] * f[1] * f[2];
  for (let k = 0; k < N; k++) for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
    let s = 0;
    for (let c = 0; c < f[2]; c++) for (let b = 0; b < f[1]; b++) { const o = (k * f[2] + c) * WH0 + (j * f[1] + b) * vol.W + i * f[0]; for (let a = 0; a < f[0]; a++) s += d[o + a]; }
    dati[k * W * H + j * W + i] = s / n;
  }
  lisciaBinomiale(dati, W, H, N);   // σ ≈ 1 voxel, come nelle piramidi di elastix: gradienti coerenti con i bordi netti
  const R = T?.R || [1, 0, 0, 0, 1, 0, 0, 0, 1], t = T?.t || [0, 0, 0];
  const col = [0, 1, 2].map((a) => mv(R, vol.assi[a].map((x) => x * vol.sp[a] * f[a])));
  const L = [col[0][0], col[1][0], col[2][0], col[0][1], col[1][1], col[2][1], col[0][2], col[1][2], col[2][2]];
  const centro = [0, 1, 2].map((q) => vol.origine[q] + [0, 1, 2].reduce((s, a) => s + ((f[a] - 1) / 2) * vol.sp[a] * vol.assi[a][q], 0));
  const r = mv(R, centro), o = [r[0] + t[0], r[1] + t[1], r[2] + t[2]];
  return { W, H, N, dati, o, L, Li: inv3(L) };
}
// filtro binomiale [1 4 6 4 1]/16 lungo i tre assi (bordi ripetuti)
function lisciaBinomiale(d, W, H, N) {
  const riga = new Float64Array(Math.max(W, H, N)), K = [1 / 16, 4 / 16, 6 / 16, 4 / 16, 1 / 16];
  const passa = (n, s, o) => { if (n < 3) return; for (let k = 0; k < n; k++) riga[k] = d[o + k * s];
    for (let k = 0; k < n; k++) { let v = 0; for (let q = -2; q <= 2; q++) v += K[q + 2] * riga[Math.min(n - 1, Math.max(0, k + q))]; d[o + k * s] = v; } };
  for (let z = 0; z < N; z++) for (let y = 0; y < H; y++) passa(W, 1, z * W * H + y * W);
  for (let z = 0; z < N; z++) for (let x = 0; x < W; x++) passa(H, W, z * W * H + x);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) passa(N, W * H, y * W + x);
}
const aVox = (G, y) => mv(G.Li, [y[0] - G.o[0], y[1] - G.o[1], y[2] - G.o[2]]);
const daVox = (G, v) => { const r = mv(G.L, v); return [r[0] + G.o[0], r[1] + G.o[1], r[2] + G.o[2]]; };

// valore e gradiente (in passi di voxel) del volume interpolato con B-spline cubiche (coefficienti c): funzione di costo
// liscia e gradiente esatto, come in Mattes 2003. false se il punto è fuori dal volume.
const specchio = (i, n) => { if (n === 1) return 0; const p = 2 * n - 2; i = ((i % p) + p) % p; return i < n ? i : p - i; };
function campionaBS(G, c, x, y, z, out) {
  const { W, H, N } = G;
  // fino a un voxel fuori dal bordo si prende il bordo (i campioni al limite non entrano e escono dal conteggio)
  if (!(x >= -1 && y >= -1 && z >= -1 && x <= W && y <= H && z <= N)) return false;
  x = Math.min(W - 1, Math.max(0, x)); y = Math.min(H - 1, Math.max(0, y)); z = Math.min(N - 1, Math.max(0, z));
  const P = campionaBS.t || (campionaBS.t = { w: [new Float64Array(4), new Float64Array(4), new Float64Array(4)], d: [new Float64Array(4), new Float64Array(4), new Float64Array(4)], i: [new Int32Array(4), new Int32Array(4), new Int32Array(4)] });
  const pos = [x, y, z], dim = [W, H, N], passo = [1, W, W * H];
  for (let a = 0; a < 3; a++) {
    const f = Math.floor(pos[a]), t = pos[a] - f, t2 = t * t, t3 = t2 * t, u = 1 - t, w = P.w[a], d = P.d[a];
    w[0] = u * u * u / 6; w[1] = (4 - 6 * t2 + 3 * t3) / 6; w[2] = (1 + 3 * t + 3 * t2 - 3 * t3) / 6; w[3] = t3 / 6;
    d[0] = -u * u / 2; d[1] = -2 * t + 1.5 * t2; d[2] = 0.5 + t - 1.5 * t2; d[3] = t2 / 2;
    for (let k = 0; k < 4; k++) P.i[a][k] = specchio(f - 1 + k, dim[a]) * passo[a];
  }
  const [wx, wy, wz] = P.w, [dx, dy, dz] = P.d, [ix, iy, iz] = P.i;
  let v = 0, gx = 0, gy = 0, gz = 0;
  for (let k = 0; k < 4; k++) for (let j = 0; j < 4; j++) {
    const o = iz[k] + iy[j]; let r = 0, rd = 0;
    for (let i = 0; i < 4; i++) { const cc = c[o + ix[i]]; r += wx[i] * cc; rd += dx[i] * cc; }
    v += wz[k] * wy[j] * r; gx += wz[k] * wy[j] * rd; gy += wz[k] * dy[j] * r; gz += dz[k] * wy[j] * r;
  }
  out[0] = v; out[1] = gx; out[2] = gy; out[3] = N > 1 ? gz : 0;
  return true;
}
const percentile = (a, p) => a[Math.min(a.length - 1, Math.max(0, Math.floor(a.length * p)))];
function campioniOrdinati(arr, quanti = 20000) { const s = [], passo = Math.max(1, Math.floor(arr.length / quanti)); for (let i = 0; i < arr.length; i += passo) s.push(arr[i]); return s.sort((a, b) => a - b); }

// volume ridotto a circa «mm» per lato (media dei voxel), nello stesso formato del volume di partenza: si fa nella
// pagina prima di mandare i dati al worker, così non si copiano centinaia di MB
export function ridotto(vol, mm) {
  const f = vol.sp.map((s) => Math.max(1, Math.floor(mm / s))), W = Math.max(1, Math.floor(vol.W / f[0])), H = Math.max(1, Math.floor(vol.H / f[1])), N = Math.max(1, Math.floor(vol.N / f[2]));
  const dati = new Float32Array(W * H * N), d = vol.dati, WH0 = vol.W * vol.H, n = f[0] * f[1] * f[2];
  for (let k = 0; k < N; k++) for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
    let s = 0;
    for (let c = 0; c < f[2]; c++) for (let b = 0; b < f[1]; b++) { const o = (k * f[2] + c) * WH0 + (j * f[1] + b) * vol.W + i * f[0]; for (let a = 0; a < f[0]; a++) s += d[o + a]; }
    dati[k * W * H + j * W + i] = s / n;
  }
  const origine = [0, 1, 2].map((q) => vol.origine[q] + [0, 1, 2].reduce((s, a) => s + ((f[a] - 1) / 2) * vol.sp[a] * vol.assi[a][q], 0));
  return { W, H, N, dati, assi: vol.assi.map((a) => a.slice()), sp: vol.sp.map((s, a) => s * f[a]), origine };
}

// B-spline cubica centrata e derivata (finestre di Parzen di Mattes, pesi della deformazione)
export const beta3 = (t) => { const a = Math.abs(t); return a < 1 ? 2 / 3 - a * a + a * a * a / 2 : a < 2 ? (2 - a) ** 3 / 6 : 0; };
export const dbeta3 = (t) => { const a = Math.abs(t), s = t < 0 ? -1 : 1; return a < 1 ? -2 * t + 1.5 * t * a : a < 2 ? -0.5 * (2 - a) ** 2 * s : 0; };
const pesi4 = (t, w) => { const t2 = t * t, t3 = t2 * t, u = 1 - t; w[0] = u * u * u / 6; w[1] = (4 - 6 * t2 + 3 * t3) / 6; w[2] = (1 + 3 * t + 3 * t2 - 3 * t3) / 6; w[3] = t3 / 6; };

// ---- informazione mutua di Mattes con il gradiente rispetto ai parametri della trasformazione.
// Il «modello» di trasformazione fornisce: mappa(s, out) → punto comune del campione s trasformato;
// accumula(s, gm, c, grad) → grad += c · (∇m · ∂y/∂μ) per il campione s.
const B = 32;
function preparaMI(F, M, campioni) {
  const sf = campioniOrdinati(campioni.map((c) => c.f)), sm = campioniOrdinati(M.dati);
  const flo = percentile(sf, 0.01), fhi = Math.max(flo + 1e-6, percentile(sf, 0.99));
  const mlo = percentile(sm, 0.01), mhi = Math.max(mlo + 1e-6, percentile(sm, 0.99));
  for (const c of campioni) c.b = Math.max(0, Math.min(B - 1, Math.floor((c.f - flo) / (fhi - flo) * B)));
  return { mlo, mhi, hm: (mhi - mlo) / (B - 4), coef: coefficientiBspline(M.dati, M.W, M.H, M.N) };
}
function valutaMI(M, P, campioni, modello, nPar, conGradiente, sel = null) {
  const J = new Float64Array(B * B), pM = new Float64Array(B), y = [0, 0, 0], ns = sel ? sel.length : campioni.length;
  const u = new Float64Array(ns), gm = new Float64Array(ns * 3), ok = new Uint8Array(ns), ss = new Int32Array(ns), q4 = new Float64Array(4);
  let n = 0;
  for (let r = 0; r < ns; r++) {
    const s = sel ? sel[r] : r; ss[r] = s;
    modello.mappa(s, y);
    const v = aVox(M, y);
    if (!campionaBS(M, P.coef, v[0], v[1], v[2], q4)) continue;
    const m = q4[0];
    ok[r] = 1; n++;
    const dentro = m > P.mlo && m < P.mhi, mc = Math.min(P.mhi, Math.max(P.mlo, m)), us = (mc - P.mlo) / P.hm + 2; u[r] = us;
    const k0 = Math.floor(us) - 1, rb = campioni[s].b * B;
    for (let k = k0; k < k0 + 4; k++) if (k >= 0 && k < B) { const w = beta3(k - us); J[rb + k] += w; pM[k] += w; }
    if (conGradiente && dentro) {
      const Li = M.Li, g0 = q4[1], g1 = q4[2], g2 = q4[3];
      gm[r * 3] = Li[0] * g0 + Li[3] * g1 + Li[6] * g2; gm[r * 3 + 1] = Li[1] * g0 + Li[4] * g1 + Li[7] * g2; gm[r * 3 + 2] = Li[2] * g0 + Li[5] * g1 + Li[8] * g2;
    }
  }
  if (n < ns * 0.2) return { mi: -1, grad: new Float64Array(nPar), n };
  let tot = 0; for (const x of pM) tot += x;
  const pF = new Float64Array(B); for (let i = 0; i < B; i++) for (let k = 0; k < B; k++) pF[i] += J[i * B + k];
  let mi = 0; const Lg = new Float64Array(B * B);
  for (let i = 0; i < B; i++) for (let k = 0; k < B; k++) { const p = J[i * B + k] / tot; if (p > 0) { mi += p * Math.log(p * tot * tot / (pF[i] * pM[k])); Lg[i * B + k] = Math.log(J[i * B + k] / pM[k]); } }
  const grad = new Float64Array(nPar);
  if (conGradiente) for (let r = 0; r < ns; r++) {
    if (!ok[r] || (gm[r * 3] === 0 && gm[r * 3 + 1] === 0 && gm[r * 3 + 2] === 0)) continue;
    const s = ss[r], us = u[r], k0 = Math.floor(us) - 1, rb = campioni[s].b * B; let c = 0;
    for (let k = k0; k < k0 + 4; k++) if (k >= 0 && k < B && J[rb + k] > 0) c -= Lg[rb + k] * dbeta3(k - us);
    if (c !== 0) modello.accumula(s, [gm[r * 3], gm[r * 3 + 1], gm[r * 3 + 2]], c / (P.hm * tot), grad);
  }
  return { mi, grad, n };
}

// ---- campioni del volume fisso (riferimento): ~quanti punti a passo regolare, con la loro posizione comune
function campioniFissi(F, quanti) {
  // margine di 2 voxel dai bordi del volume
  const m = [Math.min(2, (F.W - 1) / 4), Math.min(2, (F.H - 1) / 4), F.N > 8 ? 2 : 0];
  const tot = (F.W - 2 * m[0]) * (F.H - 2 * m[1]) * Math.max(1, F.N - 2 * m[2]), passo = Math.max(1, Math.cbrt(tot / quanti)), out = [];
  for (let k = m[2]; k <= F.N - 1 - m[2]; k += F.N > 1 ? passo : 1) for (let j = m[1]; j <= F.H - 1 - m[1]; j += passo) for (let i = m[0]; i <= F.W - 1 - m[0]; i += passo) {
    const v = [Math.min(F.W - 1, Math.round(i)), Math.min(F.H - 1, Math.round(j)), Math.min(F.N - 1, Math.round(k))], f = F.dati[v[2] * F.W * F.H + v[1] * F.W + v[0]];
    out.push({ v, x: daVox(F, v), f });
  }
  return out;
}

// ---- modelli di trasformazione (coordinate comuni del fisso → coordinate comuni del mobile)
// affine: y = A·(x − c) + c + t; parametri [A riga per riga (9), t (3)]
function modelloAffine(campioni, c, p) {
  return {
    mappa(s, y) { const x = campioni[s].x, d0 = x[0] - c[0], d1 = x[1] - c[1], d2 = x[2] - c[2];
      y[0] = p[0] * d0 + p[1] * d1 + p[2] * d2 + c[0] + p[9]; y[1] = p[3] * d0 + p[4] * d1 + p[5] * d2 + c[1] + p[10]; y[2] = p[6] * d0 + p[7] * d1 + p[8] * d2 + c[2] + p[11]; },
    accumula(s, g, k, grad) { const x = campioni[s].x, d = [x[0] - c[0], x[1] - c[1], x[2] - c[2]];
      for (let i = 0; i < 3; i++) { for (let j = 0; j < 3; j++) grad[i * 3 + j] += k * g[i] * d[j]; grad[9 + i] += k * g[i]; } },
  };
}
export function applicaAffine(A, x) {
  const { p, c } = A, d0 = x[0] - c[0], d1 = x[1] - c[1], d2 = x[2] - c[2];
  return [p[0] * d0 + p[1] * d1 + p[2] * d2 + c[0] + p[9], p[3] * d0 + p[4] * d1 + p[5] * d2 + c[1] + p[10], p[6] * d0 + p[7] * d1 + p[8] * d2 + c[2] + p[11]];
}
// deformazione B-spline: griglia di controllo nelle coordinate di voxel del fisso (passo sv voxel per asse, un punto in
// più ai bordi); spostamento u(x) = Σ β(·)β(·)β(·)·C, in mm comuni; y = affine(x) + u(x)
export function grigliaControllo(F, passoMm) {
  const lato = [0, 1, 2].map((a) => Math.hypot(F.L[a], F.L[3 + a], F.L[6 + a]));
  const sv = lato.map((l) => Math.max(1, passoMm / l)), dim = [F.W, F.H, F.N];
  const n = dim.map((d, a) => Math.ceil((d - 1) / sv[a]) + 4);
  return { o: F.o, L: F.L, Li: F.Li, sv, n, C: new Float32Array(n[0] * n[1] * n[2] * 3) };
}
// indici e pesi dei 64 punti di controllo che agiscono sul punto di voxel v (null se fuori dalla griglia)
function supporto(Gc, v, idx, w) {
  const wx = [0, 0, 0, 0], wy = [0, 0, 0, 0], wz = [0, 0, 0, 0], b = [0, 0, 0], W_ = [wx, wy, wz];
  for (let a = 0; a < 3; a++) { const t = v[a] / Gc.sv[a] + 1, i0 = Math.floor(t); b[a] = i0 - 1; pesi4(t - i0, W_[a]); }
  const [nx, ny, nz] = Gc.n; let q = 0;
  for (let c = 0; c < 4; c++) for (let bb = 0; bb < 4; bb++) for (let a = 0; a < 4; a++, q++) {
    const i = b[0] + a, j = b[1] + bb, k = b[2] + c;
    if (i < 0 || j < 0 || k < 0 || i >= nx || j >= ny || k >= nz) { idx[q] = -1; w[q] = 0; continue; }
    idx[q] = (k * ny + j) * nx + i; w[q] = wx[a] * wy[bb] * wz[c];
  }
}
export function spostamento(Gc, x) {
  const v = mv(Gc.Li, [x[0] - Gc.o[0], x[1] - Gc.o[1], x[2] - Gc.o[2]]), idx = new Int32Array(64), w = new Float64Array(64), u = [0, 0, 0];
  supporto(Gc, v, idx, w);
  for (let q = 0; q < 64; q++) if (idx[q] >= 0) { const o = idx[q] * 3; u[0] += w[q] * Gc.C[o]; u[1] += w[q] * Gc.C[o + 1]; u[2] += w[q] * Gc.C[o + 2]; }
  return u;
}
function modelloBspline(campioni, A, Gc) {
  const ns = campioni.length, IDX = new Int32Array(ns * 64), PES = new Float32Array(ns * 64), base = new Float64Array(ns * 3);
  const idx = new Int32Array(64), w = new Float64Array(64);
  for (let s = 0; s < ns; s++) {
    supporto(Gc, campioni[s].v, idx, w); IDX.set(idx, s * 64); PES.set(w, s * 64);
    const y = applicaAffine(A, campioni[s].x); base[s * 3] = y[0]; base[s * 3 + 1] = y[1]; base[s * 3 + 2] = y[2];
  }
  // le tabelle (punti di controllo e pesi di ogni campione) non cambiano: con(p) dà il modello per i parametri p
  return { con: (p) => ({
    mappa(s, y) { y[0] = base[s * 3]; y[1] = base[s * 3 + 1]; y[2] = base[s * 3 + 2];
      for (let q = s * 64, e = q + 64; q < e; q++) { const i = IDX[q]; if (i < 0) continue; const ww = PES[q], o = i * 3; y[0] += ww * p[o]; y[1] += ww * p[o + 1]; y[2] += ww * p[o + 2]; } },
    accumula(s, g, k, grad) { for (let q = s * 64, e = q + 64; q < e; q++) { const i = IDX[q]; if (i < 0) continue; const ww = k * PES[q], o = i * 3; grad[o] += ww * g[0]; grad[o + 1] += ww * g[1]; grad[o + 2] += ww * g[2]; } },
  }) };
}
// energia di membrana: somma dei quadrati delle differenze tra punti di controllo vicini (e il suo gradiente)
function membrana(p, n, grad, lambda) {
  const [nx, ny, nz] = n; let E = 0;
  const coppia = (a, b) => { for (let d = 0; d < 3; d++) { const df = p[a * 3 + d] - p[b * 3 + d]; E += df * df; if (grad) { grad[a * 3 + d] -= 2 * lambda * df; grad[b * 3 + d] += 2 * lambda * df; } } };
  for (let k = 0; k < nz; k++) for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
    const q = (k * ny + j) * nx + i;
    if (i + 1 < nx) coppia(q, q + 1); if (j + 1 < ny) coppia(q, q + nx); if (k + 1 < nz) coppia(q, q + nx * ny);
  }
  return lambda * E;
}

// ---- ottimizzazione: L-BFGS (Liu & Nocedal, Math Program 1989) sulla funzione liscia (interpolazione B-spline del
// precedente, gradiente esatto), con ricerca lineare all'indietro (condizione di Armijo). Variabili in mm: ogni
// parametro è diviso per la sua «scala» (per la matrice affine: 1/raggio del volume).
export async function lbfgs(funzione, p, scala, { iter = 100, passo = 2, memoria = 7, avanza, cedi } = {}) {
  const n = p.length, z = Float64Array.from(p, (x, i) => x / scala[i]);
  const valuta = (zz) => { const pp = Float64Array.from(zz, (x, i) => x * scala[i]), r = funzione(pp); return { f: r.f, g: Float64Array.from(r.grad, (x, i) => x * scala[i]), r }; };
  let cur = valuta(z); const S = [], Y = [], RHO = [];
  const dot = (a, b) => { let s_ = 0; for (let i = 0; i < n; i++) s_ += a[i] * b[i]; return s_; };
  for (let it = 0; it < iter; it++) {
    // direzione di salita: H·g con la memoria degli ultimi passi (due cicli)
    const q = Float64Array.from(cur.g), al = [];
    for (let k = S.length - 1; k >= 0; k--) { const a = RHO[k] * dot(S[k], q); al[k] = a; for (let i = 0; i < n; i++) q[i] -= a * Y[k][i]; }
    let gamma = 1;
    if (S.length) gamma = dot(S[S.length - 1], Y[S.length - 1]) / dot(Y[Y.length - 1], Y[Y.length - 1]);
    else { let mx = 0; for (const x of cur.g) mx = Math.max(mx, Math.abs(x)); gamma = mx > 0 ? passo / mx : 0; }
    for (let i = 0; i < n; i++) q[i] *= gamma;
    for (let k = 0; k < S.length; k++) { const b = RHO[k] * dot(Y[k], q); for (let i = 0; i < n; i++) q[i] += S[k][i] * (al[k] - b); }
    let pend = dot(cur.g, q);
    if (!(pend > 0)) { S.length = Y.length = RHO.length = 0; let mx = 0; for (const x of cur.g) mx = Math.max(mx, Math.abs(x)); if (!(mx > 0)) break; for (let i = 0; i < n; i++) q[i] = cur.g[i] * passo / mx; pend = dot(cur.g, q); }
    // il passo non sposta nessun parametro di più di «passo» mm
    let mxq = 0; for (const x of q) mxq = Math.max(mxq, Math.abs(x)); let t = mxq > passo ? passo / mxq : 1, nuovo = null, z2 = null;
    for (let k = 0; k < 12; k++, t *= 0.5) {
      z2 = Float64Array.from(z, (x, i) => x + t * q[i]); nuovo = valuta(z2);
      if (nuovo.f >= cur.f + 1e-4 * t * pend) break; nuovo = null;
    }
    if (!nuovo) { if (!S.length) break; S.length = Y.length = RHO.length = 0; continue; }
    const s_ = Float64Array.from(z2, (x, i) => x - z[i]), y_ = Float64Array.from(cur.g, (x, i) => x - nuovo.g[i]);   // salita: y = −Δg
    const sy = dot(s_, y_);
    if (sy > 1e-12) { S.push(s_); Y.push(y_); RHO.push(1 / sy); if (S.length > memoria) { S.shift(); Y.shift(); RHO.shift(); } }
    const guad = nuovo.f - cur.f; z.set(z2); cur = nuovo;
    if (it % 3 === 0) { avanza?.(it, cur.f); if (cedi) await cedi(); }
    if (guad < 1e-6 * Math.max(1, Math.abs(cur.f))) break;
  }
  for (let i = 0; i < n; i++) p[i] = z[i] * scala[i];
  return cur.r;
}

// ---- registrazione completa. vF, vM: volumi { W, H, N, dati, assi, sp, origine }; TF, TM: trasformazioni rigide
// già trovate (coordinate di ogni studio → comuni). Restituisce { affine, bspline, mi0, miAffine, miFinale } (mi0 e miFinale allo stesso livello, l'ultimo):
// la trasformazione va da coordinate comuni del riferimento a coordinate comuni del precedente.
export async function registra(vF, vM, TF, TM, { deformabile = true, avanza, cedi, campioni: quanti = 20000 } = {}) {
  const stato = (t) => avanza?.(t);
  const ID = Float64Array.from([1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0]), affine = { p: Float64Array.from(ID), c: null };
  let mi0 = null, miAffine = null;
  for (const mm of [8, 4]) {
    const F = griglia(vF, TF, mm), M = griglia(vM, TM, mm), cs = campioniFissi(F, quanti);
    if (!affine.c) { affine.c = daVox(F, [(F.W - 1) / 2, (F.H - 1) / 2, (F.N - 1) / 2]); }
    const P = preparaMI(F, M, cs), raggio = Math.max(20, Math.hypot(F.W * Math.hypot(F.L[0], F.L[3], F.L[6]), F.H * Math.hypot(F.L[1], F.L[4], F.L[7]), F.N * Math.hypot(F.L[2], F.L[5], F.L[8])) / 4);
    const scala = Float64Array.from({ length: 12 }, (_, i) => (i < 9 ? 1 / raggio : 1));
    const fn = (p) => { const r = valutaMI(M, P, cs, modelloAffine(cs, affine.c, p), 12, true); return { f: r.mi, grad: r.grad }; };
    mi0 = valutaMI(M, P, cs, modelloAffine(cs, affine.c, ID), 12, false).mi;   // senza nulla di nuovo, allo stesso livello
    const r = await lbfgs(fn, affine.p, scala, { passo: mm / 2, iter: 60, cedi, avanza: (it, f) => stato(`Affine a ${mm} mm: informazione mutua ${f.toFixed(3)}`) });
    miAffine = r.f;
  }
  let bspline = null, miFinale = miAffine;
  if (deformabile) {
    let prec = null;
    for (const [mm, passoMm] of [[4, 50], [2, 25]]) {
      const F = griglia(vF, TF, mm), M = griglia(vM, TM, mm), cs = campioniFissi(F, quanti), P = preparaMI(F, M, cs);
      const Gc = grigliaControllo(F, passoMm);
      if (prec) for (let k = 0; k < Gc.n[2]; k++) for (let j = 0; j < Gc.n[1]; j++) for (let i = 0; i < Gc.n[0]; i++) {   // dal livello grosso
        const v = [(i - 1) * Gc.sv[0], (j - 1) * Gc.sv[1], (k - 1) * Gc.sv[2]], u = spostamento(prec, daVox(F, v)), o = ((k * Gc.n[1] + j) * Gc.n[0] + i) * 3;
        Gc.C[o] = u[0]; Gc.C[o + 1] = u[1]; Gc.C[o + 2] = u[2];
      }
      mi0 = valutaMI(M, P, cs, modelloAffine(cs, affine.c, ID), 12, false).mi;
      const p = Float64Array.from(Gc.C), mod = modelloBspline(cs, affine, Gc), lambda = 5e-7 * (50 / passoMm) ** 2;
      const fn = (q) => { const m = mod.con(q); const r = valutaMI(M, P, cs, m, q.length, true); const E = membrana(q, Gc.n, r.grad, lambda); return { f: r.mi - E, mi: r.mi, grad: r.grad }; };
      const r = await lbfgs(fn, p, new Float64Array(p.length).fill(1), { passo: passoMm / 5, iter: 80, cedi, avanza: (it, f) => stato(`Deformabile, griglia ${passoMm} mm: ${f.toFixed(3)}`) });
      Gc.C.set(p); prec = Gc; miFinale = r.mi;
    }
    bspline = prec;
  }
  return { affine: { p: Array.from(affine.p), c: affine.c }, bspline: bspline && { o: bspline.o, L: bspline.L, Li: bspline.Li, sv: bspline.sv, n: bspline.n, C: bspline.C }, mi0, miAffine, miFinale };
}
// trasformazione trovata, applicata a un punto comune del riferimento → punto comune del precedente
export function applicaRegistrazione(R, x) {
  const y = applicaAffine(R.affine, x);
  if (!R.bspline) return y;
  const u = spostamento(R.bspline, x);
  return [y[0] + u[0], y[1] + u[1], y[2] + u[2]];
}

// ---- normalizzazione delle intensità RM (Nyúl, Udupa, Zhang 2000): punti di riferimento dell'istogramma del tessuto
// (percentili 1, 10, 20 … 90, 99) del precedente portati su quelli dell'attuale, lineare a tratti tra un punto e l'altro.
const PERC = [0.01, 0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9, 0.99];
export function nyul(valoriRif, valoriMov) {
  const a = Float64Array.from(valoriRif).sort(), b = Float64Array.from(valoriMov).sort();
  if (a.length < 50 || b.length < 50) return (v) => v;
  const la = PERC.map((p) => percentile(a, p)), lb = PERC.map((p) => percentile(b, p));
  for (let i = 1; i < lb.length; i++) if (lb[i] <= lb[i - 1]) lb[i] = lb[i - 1] + 1e-6;
  return (v) => {
    let i = 0; while (i < lb.length - 2 && v > lb[i + 1]) i++;
    return la[i] + (v - lb[i]) * (la[i + 1] - la[i]) / (lb[i + 1] - lb[i]);
  };
}
