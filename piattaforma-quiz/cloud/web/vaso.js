// SPDX-License-Identifier: EUPL-1.2
// Analisi del vaso nel browser: filtro di «vesselness», linea centrale come percorso minimo, bordo a metà altezza.
//
//  1. Vesselness di Frangi: autovalori dell'hessiana a più scale (gaussiane di 1,5-8 mm, normalizzate per σ²):
//     una struttura tubolare chiara ha due autovalori grandi e negativi e uno piccolo (lungo l'asse).
//     Frangi A.F., Niessen W.J., Vincken K.L., Viergever M.A. «Multiscale vessel enhancement filtering»,
//     MICCAI 1998, LNCS 1496:130-137.
//  2. Linea centrale = percorso di costo minimo tra i punti cliccati, con costo 1/(ε + vesselness): mappa dei tempi
//     d'arrivo con il fast marching (equazione iconale, schema upwind del primo ordine, voxel anisotropi), poi discesa
//     lungo il gradiente dal punto d'arrivo. Segue il centro del lume anche nelle curve, senza tagliarle.
//     Sethian J.A. «A fast marching level set method for monotonically advancing fronts», PNAS 1996;93:1591-1595.
//     Deschamps T., Cohen L.D. «Fast extraction of minimal paths in 3D images and applications to virtual
//     endoscopy», Med Image Anal 2001;5(4):281-299.
//  3. Bordo del lume a metà altezza (FWHM): soglia = (lume + tessuto attorno)/2, misurati in ogni sezione,
//     con il punto di passaggio interpolato tra due campioni; non dipende da una soglia fissa in HU.
//  Valutazione delle linee centrali: Schaap M. et al. «Standardized evaluation methodology and reference database for
//  evaluating coronary artery centerline extraction algorithms», Med Image Anal 2009;13(5):701-714.
//
// Modulo senza dipendenze (sito, client, node).

// ---- ritaglio di un volume (Int16/Float32, W×H×N) nel riquadro [lo, hi] (indici inclusi)
export function ritaglia(v, lo, hi) {
  const W = hi[0] - lo[0] + 1, H = hi[1] - lo[1] + 1, N = hi[2] - lo[2] + 1, dati = new Float32Array(W * H * N);
  for (let k = 0; k < N; k++) for (let j = 0; j < H; j++) { const o = ((k + lo[2]) * v.H + j + lo[1]) * v.W + lo[0], q = (k * H + j) * W; for (let i = 0; i < W; i++) dati[q + i] = v.dati[o + i]; }
  return { W, H, N, dati, sp: v.sp.slice(), lo: lo.slice() };
}
// ---- gaussiana separabile (σ in voxel per asse), bordi ripetuti
export function gaussiana(d, W, H, N, sig) {
  const out = Float32Array.from(d), riga = new Float64Array(Math.max(W, H, N));
  const assi = [[W, 1, (f) => { for (let k = 0; k < N; k++) for (let j = 0; j < H; j++) f((k * H + j) * W); }],
    [H, W, (f) => { for (let k = 0; k < N; k++) for (let i = 0; i < W; i++) f(k * H * W + i); }],
    [N, W * H, (f) => { for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) f(j * W + i); }]];
  assi.forEach(([n, s, ogni], a) => {
    const sg = sig[a]; if (!(sg > 0.3) || n < 2) return;
    const r = Math.ceil(3 * sg), K = new Float64Array(2 * r + 1); let tot = 0;
    for (let q = -r; q <= r; q++) { K[q + r] = Math.exp(-q * q / (2 * sg * sg)); tot += K[q + r]; }
    for (let q = 0; q < K.length; q++) K[q] /= tot;
    ogni((o) => { for (let t = 0; t < n; t++) riga[t] = out[o + t * s];
      for (let t = 0; t < n; t++) { let v = 0; for (let q = -r; q <= r; q++) v += K[q + r] * riga[Math.min(n - 1, Math.max(0, t + q))]; out[o + t * s] = v; } });
  });
  return out;
}
// autovalori di una matrice simmetrica 3×3 (metodo trigonometrico), ordinati per valore assoluto crescente
export function autovalori(a, b, c, d, e, f) {   // [[a d e],[d b f],[e f c]]
  const p1 = d * d + e * e + f * f, q = (a + b + c) / 3;
  let l;
  if (p1 < 1e-20) l = [a, b, c];
  else {
    const p2 = (a - q) ** 2 + (b - q) ** 2 + (c - q) ** 2 + 2 * p1, p = Math.sqrt(p2 / 6);
    const B = [(a - q) / p, d / p, e / p, d / p, (b - q) / p, f / p, e / p, f / p, (c - q) / p];
    const r = (B[0] * (B[4] * B[8] - B[5] * B[7]) - B[1] * (B[3] * B[8] - B[5] * B[6]) + B[2] * (B[3] * B[7] - B[4] * B[6])) / 2;
    const phi = r <= -1 ? Math.PI / 3 : r >= 1 ? 0 : Math.acos(r) / 3;
    const l1 = q + 2 * p * Math.cos(phi), l3 = q + 2 * p * Math.cos(phi + 2 * Math.PI / 3);
    l = [l1, 3 * q - l1 - l3, l3];
  }
  return l.sort((x, y) => Math.abs(x) - Math.abs(y));
}
// ---- vesselness di Frangi (vasi chiari: lume opacizzato), massimo sulle scale; restituisce valori in [0, 1]
export function frangi(box, { scale = [1.5, 3, 5, 8], alfa = 0.5, beta = 0.5, c = null } = {}) {
  const { W, H, N, sp } = box, n = W * H * N, V = new Float32Array(n), WH = W * H;
  for (const s of scale) {
    const L = gaussiana(box.dati, W, H, N, sp.map((x) => s / x)), s2 = s * s;
    const at = (i, j, k) => L[(Math.min(N - 1, Math.max(0, k)) * H + Math.min(H - 1, Math.max(0, j))) * W + Math.min(W - 1, Math.max(0, i))];
    // hessiana con differenze centrali (in mm), normalizzata per σ²
    const Hs = new Float32Array(n * 6); let maxS = 0;
    for (let k = 0; k < N; k++) for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
      const v = at(i, j, k), q = (k * H + j) * W + i;
      const xx = (at(i + 1, j, k) - 2 * v + at(i - 1, j, k)) / (sp[0] * sp[0]), yy = (at(i, j + 1, k) - 2 * v + at(i, j - 1, k)) / (sp[1] * sp[1]), zz = N > 2 ? (at(i, j, k + 1) - 2 * v + at(i, j, k - 1)) / (sp[2] * sp[2]) : 0;
      const xy = (at(i + 1, j + 1, k) - at(i + 1, j - 1, k) - at(i - 1, j + 1, k) + at(i - 1, j - 1, k)) / (4 * sp[0] * sp[1]);
      const xz = N > 2 ? (at(i + 1, j, k + 1) - at(i + 1, j, k - 1) - at(i - 1, j, k + 1) + at(i - 1, j, k - 1)) / (4 * sp[0] * sp[2]) : 0;
      const yz = N > 2 ? (at(i, j + 1, k + 1) - at(i, j + 1, k - 1) - at(i, j - 1, k + 1) + at(i, j - 1, k - 1)) / (4 * sp[1] * sp[2]) : 0;
      const o = q * 6; Hs[o] = xx * s2; Hs[o + 1] = yy * s2; Hs[o + 2] = zz * s2; Hs[o + 3] = xy * s2; Hs[o + 4] = xz * s2; Hs[o + 5] = yz * s2;
      const S = Math.hypot(Hs[o], Hs[o + 1], Hs[o + 2], Hs[o + 3], Hs[o + 3], Hs[o + 4], Hs[o + 4], Hs[o + 5], Hs[o + 5]); if (S > maxS) maxS = S;
    }
    const cc = c ?? maxS / 2;   // «c» a metà della norma massima dell'hessiana (Frangi 1998)
    for (let q = 0; q < n; q++) {
      const o = q * 6, [l1, l2, l3] = autovalori(Hs[o], Hs[o + 1], Hs[o + 2], Hs[o + 3], Hs[o + 4], Hs[o + 5]);
      if (l2 >= 0 || l3 >= 0) continue;
      const Ra = Math.abs(l2) / Math.abs(l3), Rb = Math.abs(l1) / Math.sqrt(Math.abs(l2 * l3)), S2 = l1 * l1 + l2 * l2 + l3 * l3;
      const v = (1 - Math.exp(-Ra * Ra / (2 * alfa * alfa))) * Math.exp(-Rb * Rb / (2 * beta * beta)) * (1 - Math.exp(-S2 / (2 * cc * cc)));
      if (v > V[q]) V[q] = v;
    }
  }
  let mx = 0; for (const v of V) if (v > mx) mx = v;
  if (mx > 0) for (let q = 0; q < n; q++) V[q] /= mx;
  return V;
}
// ---- fast marching: tempi d'arrivo T dalla sorgente con velocità F (> 0); si ferma quando raggiunge «arrivo»
export function marciaVeloce(box, F, sorgente, arrivo = -1) {
  const { W, H, N, sp } = box, n = W * H * N, WH = W * H, T = new Float64Array(n).fill(Infinity), stato = new Uint8Array(n);
  let hv = new Float64Array(1024), hi = new Int32Array(1024), hn = 0;
  const push = (t, q) => { if (hn === hv.length) { const a = new Float64Array(hn * 2), b = new Int32Array(hn * 2); a.set(hv); b.set(hi); hv = a; hi = b; }
    let i = hn++; while (i) { const p = (i - 1) >> 1; if (hv[p] <= t) break; hv[i] = hv[p]; hi[i] = hi[p]; i = p; } hv[i] = t; hi[i] = q; };
  const pop = () => { if (!hn) return -1; const q = hi[0], t = hv[--hn], qq = hi[hn]; let i = 0;
    for (;;) { let c = 2 * i + 1; if (c >= hn) break; if (c + 1 < hn && hv[c + 1] < hv[c]) c++; if (hv[c] >= t) break; hv[i] = hv[c]; hi[i] = hi[c]; i = c; }
    hv[i] = t; hi[i] = qq; return q; };
  const h2 = sp.map((x) => 1 / (x * x));
  const risolvi = (q) => {
    const i = q % W, j = ((q / W) | 0) % H, k = (q / WH) | 0, t = [], w = [];
    const nb = (a, b) => Math.min(a >= 0 && stato[a] === 2 ? T[a] : Infinity, b >= 0 && stato[b] === 2 ? T[b] : Infinity);
    const ta = [nb(i > 0 ? q - 1 : -1, i < W - 1 ? q + 1 : -1), nb(j > 0 ? q - W : -1, j < H - 1 ? q + W : -1), nb(k > 0 ? q - WH : -1, k < N - 1 ? q + WH : -1)];
    const ord = [0, 1, 2].filter((a) => ta[a] < Infinity).sort((a, b) => ta[a] - ta[b]);
    const inv = 1 / (F[q] * F[q]); let sol = Infinity, A = 0, B = 0, C = -inv;
    for (const a of ord) {
      if (sol <= ta[a]) break;
      A += h2[a]; B += -2 * ta[a] * h2[a]; C += ta[a] * ta[a] * h2[a];
      const disc = B * B - 4 * A * C; sol = disc >= 0 ? (-B + Math.sqrt(disc)) / (2 * A) : ta[a] + Math.sqrt(inv) / Math.sqrt(h2[a]);
    }
    return sol;
  };
  T[sorgente] = 0; stato[sorgente] = 1; push(0, sorgente);
  for (let q = pop(); q >= 0; q = pop()) {
    if (stato[q] === 2) continue; stato[q] = 2;
    if (q === arrivo) break;
    const i = q % W, j = ((q / W) | 0) % H, k = (q / WH) | 0;
    for (const [r, ok] of [[q - 1, i > 0], [q + 1, i < W - 1], [q - W, j > 0], [q + W, j < H - 1], [q - WH, k > 0], [q + WH, k < N - 1]]) {
      if (!ok || stato[r] === 2) continue;
      const t = risolvi(r); if (t < T[r]) { T[r] = t; stato[r] = 1; push(t, r); }
    }
  }
  return T;
}
// ---- discesa lungo il gradiente di T da «b» verso la sorgente «a» (coordinate di voxel, in virgola mobile)
export function discesa(box, T, a, b) {
  const { W, H, N, sp } = box, WH = W * H, idx = (i, j, k) => (k * H + j) * W + i;
  const Tv = (i, j, k) => (i < 0 || j < 0 || k < 0 || i >= W || j >= H || k >= N ? Infinity : T[idx(i, j, k)]);
  const gradVox = (i, j, k) => {   // gradiente in mm, differenze centrali o unilaterali dove l'altro lato è infinito
    const g = [0, 0, 0], c = Tv(i, j, k), d = [[1, 0, 0], [0, 1, 0], [0, 0, 1]];
    for (let a_ = 0; a_ < 3; a_++) { const [x, y, z] = d[a_], p = Tv(i + x, j + y, k + z), m = Tv(i - x, j - y, k - z);
      g[a_] = (p < Infinity && m < Infinity ? (p - m) / 2 : p < Infinity ? p - c : m < Infinity ? c - m : 0) / sp[a_]; }
    return g;
  };
  const via = [b.slice()], hmm = 0.4 * Math.min(...sp), mxPassi = 20 * (W + H + N);
  let p = b.slice(), minT = Infinity, fermo = 0, discreti = 0;
  for (let s = 0; s < mxPassi; s++) {
    if (Math.hypot((p[0] - a[0]) * sp[0], (p[1] - a[1]) * sp[1], (p[2] - a[2]) * sp[2]) < 1.2 * Math.max(...sp)) break;
    // gradiente interpolato (trilineare) dagli 8 voxel attorno
    const i0 = Math.floor(p[0]), j0 = Math.floor(p[1]), k0 = Math.floor(p[2]), fx = p[0] - i0, fy = p[1] - j0, fz = p[2] - k0, g = [0, 0, 0];
    let tq = 0, ok = true;
    for (let c = 0; c < 8; c++) {
      const ii = i0 + (c & 1), jj = j0 + ((c >> 1) & 1), kk = k0 + ((c >> 2) & 1), w = ((c & 1) ? fx : 1 - fx) * (((c >> 1) & 1) ? fy : 1 - fy) * (((c >> 2) & 1) ? fz : 1 - fz);
      if (w === 0) continue; const t = Tv(ii, jj, kk); if (!(t < Infinity)) { ok = false; break; }
      const gg = gradVox(ii, jj, kk); g[0] += w * gg[0]; g[1] += w * gg[1]; g[2] += w * gg[2]; tq += w * t;
    }
    const ng = Math.hypot(...g);
    // 26/12: se per 15 passi il tempo non scende sotto il minimo già visto la discesa è inceppata (il gradiente rimbalza
    // tra i due bordi di un vaso piccolo): si prosegue per 6 passi discreti, dove T cala sempre. Prima un solo passo
    // discreto la rimetteva nello stesso punto, finivano i passi e la linea saltava dritta alla sorgente
    if (fermo > 15) { discreti = 6; fermo = 0; }
    if (!ok || !(ng > 0) || discreti > 0) {   // passo discreto verso il vicino (26) con T minimo
      const i = Math.round(p[0]), j = Math.round(p[1]), k = Math.round(p[2]); let best = Tv(i, j, k), bq = null;
      for (let z = -1; z <= 1; z++) for (let y = -1; y <= 1; y++) for (let x = -1; x <= 1; x++) { const t = Tv(i + x, j + y, k + z); if (t < best) { best = t; bq = [i + x, j + y, k + z]; } }
      if (!bq) break; if (discreti > 0) discreti--; p = bq; via.push(p.slice()); if (best < minT) minT = best; continue;
    }
    p = [0, 1, 2].map((q) => p[q] - hmm * g[q] / ng / sp[q]);
    if (tq >= minT - 1e-9) fermo++; else { fermo = 0; minT = tq; }
    via.push(p.slice());
  }
  via.push(a.slice());
  return via.reverse();
}
// ---- linea centrale tra a e b (voxel interi del riquadro): vesselness → velocità (ε + V⁴: il percorso resta al
// centro anche nelle curve; con V¹ taglia verso l'interno, prova su un arco di 25 mm: 0,67 → 0,46 mm) → fast marching → discesa
export function percorsoMinimo(box, V, a, b, { eps = 0.01, potenza = 4 } = {}) {
  const { W, H } = box, idx = (p) => (p[2] * H + p[1]) * W + p[0], F = new Float32Array(V.length);
  for (let q = 0; q < V.length; q++) F[q] = eps + Math.pow(V[q], potenza);
  const T = marciaVeloce(box, F, idx(a), idx(b));
  if (!(T[idx(b)] < Infinity)) return null;
  return discesa(box, T, a, b);
}
// ---- punto del riquadro con vesselness massima entro «r» mm da p (aggancio del clic al centro del vaso)
export function aggancia(box, V, p, r = 6) {
  const { W, H, N, sp } = box, rr = sp.map((s) => Math.ceil(r / s)); let best = -1, bp = null;
  for (let k = Math.max(0, p[2] - rr[2]); k <= Math.min(N - 1, p[2] + rr[2]); k++) for (let j = Math.max(0, p[1] - rr[1]); j <= Math.min(H - 1, p[1] + rr[1]); j++) for (let i = Math.max(0, p[0] - rr[0]); i <= Math.min(W - 1, p[0] + rr[0]); i++) {
    const d2 = ((i - p[0]) * sp[0]) ** 2 + ((j - p[1]) * sp[1]) ** 2 + ((k - p[2]) * sp[2]) ** 2; if (d2 > r * r) continue;
    const v = V[(k * H + j) * W + i] - 1e-4 * d2; if (v > best) { best = v; bp = [i, j, k]; }
  }
  return bp;
}
// ---- bordo a metà altezza lungo un raggio: valori campionati a passo «ds» dal centro, soglia (picco + fondo)/2,
// distanza del primo passaggio sotto la soglia interpolata tra i due campioni (null se non scende)
export function bordoFWHM(valori, ds, picco, fondo) {
  const s = (picco + fondo) / 2;
  for (let t = 1; t < valori.length; t++) {
    const a = valori[t - 1], b = valori[t];
    if (a == null || b == null) return (t - 1) * ds;
    if (b < s) return (t - 1 + (a - s) / Math.max(1e-9, a - b)) * ds;
  }
  return null;
}
