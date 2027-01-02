// SPDX-License-Identifier: EUPL-1.2
// Grasso in TC: volume viscerale e sottocutaneo (2/1/2027). Solo calcoli, senza DOM e senza dipendenze.
//
// Grasso = voxel tra −190 e −30 HU, l'intervallo usato negli studi di composizione corporea:
//  - Kvist H. et al., Am J Clin Nutr 1988;48(6):1351-1361 (volumi di tessuto adiposo in TC);
//  - Mitsiopoulos N. et al., J Appl Physiol 1998;85(1):115-122 (confronto della TC con il cadavere);
//  - Mourtzakis M. et al., Appl Physiol Nutr Metab 2008;33(5):997-1006 (TC di routine nei pazienti oncologici, area a L3).
// Strato per strato la parete muscolare si ricostruisce chiudendo i tessuti non adiposi profondi (chiusura morfologica:
// Serra J., Image Analysis and Mathematical Morphology, 1982): il grasso dentro è viscerale, quello fuori sottocutaneo.
// «Viscerale» comprende quindi il retroperitoneo e le sottili strisce di grasso tra i muscoli profondi.
export const HU_GRASSO = [-190, -30];
// Raggio della chiusura: 30 mm; dove la parete resta aperta (muscoli sottili o infiltrati dal grasso, retti distanziati) 60 mm.
// Scelto il 2/1/2027 confrontando 41 TC con le aree a L3 già calcolate con le etichette dei muscoli (segmenta_ia.py).
export const CHIUSURA_MM = [30, 60], PARETE_APERTA = 0.7;

// distanza euclidea approssimata (chamfer 1-1,4) in pixel dai pixel accesi, in un piano
function distanza(da, W, H, d, bordo = null) {
  for (let q = 0; q < da.length; q++) d[q] = da[q] ? 0 : 1e6;
  if (bordo) for (const [q, v] of bordo) d[q] = Math.min(d[q], v);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const q = y * W + x; let v = d[q]; if (!v) continue;
    if (x > 0) v = Math.min(v, d[q - 1] + 1); if (y > 0) { v = Math.min(v, d[q - W] + 1); if (x > 0) v = Math.min(v, d[q - W - 1] + 1.4); if (x < W - 1) v = Math.min(v, d[q - W + 1] + 1.4); } d[q] = v; }
  for (let y = H - 1; y >= 0; y--) for (let x = W - 1; x >= 0; x--) { const q = y * W + x; let v = d[q]; if (!v) continue;
    if (x < W - 1) v = Math.min(v, d[q + 1] + 1); if (y < H - 1) { v = Math.min(v, d[q + W] + 1); if (x < W - 1) v = Math.min(v, d[q + W + 1] + 1.4); if (x > 0) v = Math.min(v, d[q + W - 1] + 1.4); } d[q] = v; }
  return d;
}
function componenti(m, W, H, lab, coda) {
  lab.fill(0); const dim = [0];
  for (let p = 0; p < m.length; p++) { if (!m[p] || lab[p]) continue; const L = dim.length; let qi = 0, qn = 0; coda[qn++] = p; lab[p] = L;
    while (qi < qn) { const q = coda[qi++], x = q % W, y = (q / W) | 0;
      if (x > 0 && m[q - 1] && !lab[q - 1]) { lab[q - 1] = L; coda[qn++] = q - 1; } if (x < W - 1 && m[q + 1] && !lab[q + 1]) { lab[q + 1] = L; coda[qn++] = q + 1; }
      if (y > 0 && m[q - W] && !lab[q - W]) { lab[q - W] = L; coda[qn++] = q - W; } if (y < H - 1 && m[q + W] && !lab[q + W]) { lab[q + W] = L; coda[qn++] = q + W; } }
    dim.push(qn); }
  return dim;
}

/** R = { r, W, H, N, sp }; corpo Uint8Array; polmoni (facoltativa): negli strati con molto polmone il grasso interno è
 *  toracico (mediastino), non viscerale. Restituisce m: 0 niente, 1 viscerale, 2 sottocutaneo, 3 interno al torace. */
export function grasso(R, corpo, polmoni = null, { chiusura = CHIUSURA_MM, su = 1, dietro = 1 } = {}) {
  const { r, W, H, N } = R, WH = W * H, px = (R.sp[0] + R.sp[1]) / 2, a2 = R.sp[0] * R.sp[1], out = new Uint8Array(WH * N), torace = new Uint8Array(N);
  const lab = new Int32Array(WH), coda = new Int32Array(WH), d = new Float32Array(WH), B = new Uint8Array(WH), M = new Uint8Array(WH), F = new Uint8Array(WH), C = new Uint8Array(WH);
  const largo = new Uint8Array(WH * N), dentro = [new Float64Array(N), new Float64Array(N)];   // largo: 1 = dentro anche con la chiusura grande
  // parete: chiusura della maschera M (dilatazione ed erosione con la distanza), buchi riempiti; F = fuori dalla parete
  const fuori = (mm) => {
    const rag = mm / px; distanza(M, W, H, d); for (let q = 0; q < WH; q++) F[q] = d[q] > rag ? 1 : 0;
    // oltre il bordo dell'immagine c'è aria: senza dirlo, la chiusura restava attaccata ai lati e prendeva il grasso della cute
    const bordo = []; const va0 = (q) => { if (!F[q]) bordo.push([q, Math.max(1, rag - d[q] + 1)]); };
    for (let x = 0; x < W; x++) { va0(x); va0((H - 1) * W + x); } for (let y = 1; y < H - 1; y++) { va0(y * W); va0(y * W + W - 1); }
    distanza(F, W, H, d, bordo); for (let q = 0; q < WH; q++) C[q] = d[q] > rag ? 1 : 0;
    F.fill(0); let qi = 0, qn = 0; const va = (q) => { if (!C[q] && !F[q]) { F[q] = 1; coda[qn++] = q; } };
    for (let x = 0; x < W; x++) { va(x); va((H - 1) * W + x); } for (let y = 0; y < H; y++) { va(y * W); va(y * W + W - 1); }
    while (qi < qn) { const q = coda[qi++], x = q % W, y = (q / W) | 0; if (x > 0) va(q - 1); if (x < W - 1) va(q + 1); if (y > 0) va(q - W); if (y < H - 1) va(q + W); }
  };
  // polmone per strato: lo strato più largo separa gli apici (solo polmoni) dalle basi (polmoni e coste)
  const aria = new Float64Array(N); let ariaMax = 0, kMax = 0; if (polmoni) for (let p = 0; p < WH * N; p++) if (polmoni[p]) aria[(p / WH) | 0]++;
  for (let k = 0; k < N; k++) if (aria[k] > ariaMax) { ariaMax = aria[k]; kMax = k; }
  let cima = kMax; for (let k = kMax; k >= 0 && k < N && aria[k] * a2 > 300; k += su) cima = k;   // ultimo strato con polmone
  const inviluppo = (o, coste) => {
    const pt = []; for (let y = 0; y < H; y++) { let a = -1, b = -1; for (let x = 0; x < W; x++) { const q = y * W + x; if (B[q] && (polmoni[o + q] || (coste && r[o + q] > 200 && d0[q] * px > 8))) { if (a < 0) a = x; b = x; } } if (a >= 0) { pt.push([a, y]); if (b > a) pt.push([b, y]); } }
    F.fill(1); if (pt.length < 3) return; pt.sort((u, v) => u[0] - v[0] || u[1] - v[1]);
    const giro = (l) => { const h = []; for (const p of l) { while (h.length > 1 && (h[h.length - 1][0] - h[h.length - 2][0]) * (p[1] - h[h.length - 2][1]) - (h[h.length - 1][1] - h[h.length - 2][1]) * (p[0] - h[h.length - 2][0]) <= 0) h.pop(); h.push(p); } return h; };
    const alto = giro(pt), basso = giro([...pt].reverse()), lim = (h, x) => { for (let i = 1; i < h.length; i++) { const [x0, y0] = h[i - 1], [x1, y1] = h[i]; if (x >= Math.min(x0, x1) && x <= Math.max(x0, x1) && x0 !== x1) return y0 + (y1 - y0) * (x - x0) / (x1 - x0); } return null; };
    for (let x = pt[0][0]; x <= pt[pt.length - 1][0]; x++) { const u = lim(alto, x), v = lim(basso, x); if (u == null || v == null) continue; for (let y = Math.ceil(Math.min(u, v)); y <= Math.max(u, v); y++) F[y * W + x] = 0; }
  };
  const G = new Uint8Array(WH), dx = new Int32Array(H), sx = new Int32Array(H), P = new Uint8Array(WH);
  // strato del bacino: osso largo (i due iliaci o le teste dei femori) ai lati della linea mediana. Restituisce la zona tra le ossa:
  // davanti alle ossa la larghezza è quella tra i loro bordi anteriori, dietro arriva alla linea tra i bordi posteriori
  const bacino = (o) => {
    let mx = 0, tot = 0; for (let q = 0; q < WH; q++) { G[q] = B[q] && r[o + q] > 200 && d0[q] * px > 8 ? 1 : 0; if (B[q]) { mx += q % W; tot++; } } mx /= tot;
    const g = componenti(G, W, H, lab, coda); dx.fill(-1); sx.fill(-1); let lat = [0, 0];
    // pezzi di osso lontani dalla linea mediana, grandi più di una costa, con la corticale (un rene opacizzato non ce l'ha)
    const cx = new Float64Array(g.length), ny = new Float64Array(g.length), duro = new Float64Array(g.length); for (let q = 0; q < WH; q++) if (G[q]) { cx[lab[q]] += q % W; ny[lab[q]]++; if ((R.rmax || r)[o + q] > 450) duro[lab[q]]++; }
    for (let L = 1; L < g.length; L++) { const c = (cx[L] / ny[L] - mx) * R.sp[0]; if (g[L] * a2 < 350 || Math.abs(c) < 45 || duro[L] < g[L] * 0.2) { ny[L] = 0; continue; } lat[c < 0 ? 0 : 1] += g[L] * a2; }
    if (lat[0] < 350 || lat[1] < 350) return null;
    for (let q = 0; q < WH; q++) if (G[q] && ny[lab[q]]) { const x = q % W, y = (q / W) | 0; if (x < mx) { if (sx[y] < 0 || x > sx[y]) sx[y] = x; } else if (dx[y] < 0 || x < dx[y]) dx[y] = x; }
    let y0 = -1, y1 = -1; for (let y = 0; y < H; y++) if (sx[y] >= 0 && dx[y] >= 0) { if (y0 < 0) y0 = y; y1 = y; } if (y0 < 0) return null;
    P.fill(0); let a = sx[y0], b = dx[y0];
    for (let y = 0; y <= y1; y++) { if (sx[y] >= 0) a = sx[y]; if (dx[y] >= 0) b = dx[y]; const l = (dietro > 0 ? y < y0 : y > y1) ? 20 / R.sp[0] : 0; for (let x = Math.max(0, Math.ceil(a - l)); x <= Math.min(W - 1, b + l); x++) P[y * W + x] = 1; }
    return P;
  };
  // volume parziale: il bordo tra il gas (intestino, polmone) e un tessuto molle passa per le densità del grasso
  const gas = (o, q) => r[o + q - 1] < -300 || r[o + q + 1] < -300 || (q >= W && r[o + q - W] < -300) || (q + W < WH && r[o + q + W] < -300);
  const d0 = new Float32Array(WH);
  let tagliato = 0, grave = 0, conCorpo = 0;
  const d0b = (q) => { const x = q % W; return F[q - 1] || F[q + 1] || F[q - W] || F[q + W] || x === 0 || x === W - 1 || q < W || q >= WH - W; };
  for (let k = 0; k < N; k++) {
    const o = k * WH;
    for (let q = 0; q < WH; q++) B[q] = corpo[o + q];
    let dim = componenti(B, W, H, lab, coda), g = 1; for (let L = 2; L < dim.length; L++) if (dim[L] > dim[g]) g = L;   // il tronco: le braccia staccate restano fuori
    if (dim.length < 2 || dim[g] * a2 < 5000) continue;
    for (let q = 0; q < WH; q++) { B[q] = lab[q] === g ? 1 : 0; F[q] = B[q] ? 0 : 1; }
    { let c = 0, t = 0; conCorpo++; for (let q = 0; q < WH; q++) if (B[q]) { if (d0b(q)) t++; const x = q % W, y = (q / W) | 0; if (x < 2 || y < 2 || x > W - 3 || y > H - 3 || (Math.hypot(x - W / 2 + 0.5, y - H / 2 + 0.5) > W / 2 - 2.5 && (F[q - 1] || F[q + 1] || F[q - W] || F[q + W]))) c++; } if (c * px > 60) tagliato++; if (c > (t + c) * 0.2) grave++; }
    distanza(F, W, H, d); d0.set(d);                                 // profondità dalla cute
    for (let q = 0; q < WH; q++) { const v = r[o + q]; M[q] = B[q] && d[q] * px > 5 && (v > HU_GRASSO[1] || v < HU_GRASSO[0]) ? 1 : 0; }
    // vasi e setti del sottocutaneo: pezzi piccoli, via
    dim = componenti(M, W, H, lab, coda); for (let q = 0; q < WH; q++) if (M[q] && dim[lab[q]] * a2 < 300) M[q] = 0;
    if (polmoni) { if (aria[k] * a2 > 3000) torace[k] = 1; }
    // bacino e cosce: la chiusura tra un gluteo e l'altro prendeva il grasso dei fianchi. Dentro = tra le ossa del bacino
    const pelvi = torace[k] ? null : bacino(o);
    // torace: dentro = inviluppo convesso dei polmoni (alle basi anche delle coste). Con i muscoli la mammella, l'ascella e il grasso
    // tra i muscoli del dorso finivano nel mediastino
    if (torace[k]) inviluppo(o, aria[k] < ariaMax * 0.6 && (k - kMax) * su < 0); else fuori(chiusura[0]);
    if (pelvi) for (let q = 0; q < WH; q++) if (!pelvi[q]) F[q] = 1;
    for (let q = 0; q < WH; q++) { const v = r[o + q]; if (B[q] && v >= HU_GRASSO[0] && v <= HU_GRASSO[1] && !gas(o, q)) { out[o + q] = F[q] ? 2 : 1; if (!F[q]) dentro[0][k]++; } }
    if (!torace[k]) fuori(chiusura[1]);
    if (pelvi) for (let q = 0; q < WH; q++) if (!pelvi[q]) F[q] = 1;
    for (let q = 0; q < WH; q++) if (out[o + q] && !F[q]) { largo[o + q] = 1; dentro[1][k]++; }
  }
  // la chiusura grande si usa negli strati dove la piccola lascia la parete aperta (somma sui 15 mm vicini, per non saltare da uno strato all'altro)
  const vic = Math.round(15 / R.sp[2]);
  for (let k = 0; k < N; k++) {
    let a = 0, b = 0; for (let j = Math.max(0, k - vic); j <= Math.min(N - 1, k + vic); j++) { a += dentro[0][j]; b += dentro[1][j]; }
    const grande = a < b * PARETE_APERTA || dentro[0][k] < dentro[1][k] * PARETE_APERTA, o = k * WH;
    // sopra i polmoni (collo, spalle) non c'è grasso viscerale: quello tra i muscoli non si conta
    const collo = ariaMax * a2 > 3000 && (k - cima) * su > 0;
    for (let q = 0; q < WH; q++) { if (!out[o + q]) continue; if (grande) out[o + q] = largo[o + q] ? 1 : 2; if (collo && out[o + q] === 1) out[o + q] = 0; if (torace[k] && out[o + q] === 1) out[o + q] = 3; }
  }
  return { m: out, torace, tagliato: conCorpo ? tagliato / conCorpo : 0, grave: conCorpo ? grave / conCorpo : 0 };
}

/** volumi (cm³) e lunghezza del tratto [k0, k1]; area dello strato k (cm²) */
export function misuraGrasso(m, R, k0 = 0, k1 = R.N - 1) {
  const WH = R.W * R.H, v = [0, 0, 0, 0]; for (let p = k0 * WH; p < (k1 + 1) * WH; p++) v[m[p]]++;
  const f = R.sp[0] * R.sp[1] * R.sp[2] / 1000;
  return { viscerale: v[1] * f, sottocutaneo: v[2] * f, toracico: v[3] * f, rapporto: v[2] ? v[1] / v[2] : null, lunghezza: (k1 - k0 + 1) * R.sp[2] };
}
export function areeGrasso(m, R, k) {
  const WH = R.W * R.H, v = [0, 0, 0, 0]; for (let p = k * WH; p < (k + 1) * WH; p++) v[m[p]]++;
  const f = R.sp[0] * R.sp[1] / 100; return { viscerale: v[1] * f, sottocutaneo: v[2] * f };
}
