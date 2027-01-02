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
function distanza(da, W, H, d) {
  for (let q = 0; q < da.length; q++) d[q] = da[q] ? 0 : 1e6;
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
export function grasso(R, corpo, polmoni = null, { chiusura = CHIUSURA_MM } = {}) {
  const { r, W, H, N } = R, WH = W * H, px = (R.sp[0] + R.sp[1]) / 2, a2 = R.sp[0] * R.sp[1], out = new Uint8Array(WH * N), torace = new Uint8Array(N);
  const lab = new Int32Array(WH), coda = new Int32Array(WH), d = new Float32Array(WH), B = new Uint8Array(WH), M = new Uint8Array(WH), F = new Uint8Array(WH), C = new Uint8Array(WH);
  const largo = new Uint8Array(WH * N), dentro = [new Float64Array(N), new Float64Array(N)];   // largo: 1 = dentro anche con la chiusura grande
  // parete: chiusura della maschera M (dilatazione ed erosione con la distanza), buchi riempiti; F = fuori dalla parete
  const fuori = (mm) => {
    const rag = mm / px; distanza(M, W, H, d); for (let q = 0; q < WH; q++) F[q] = d[q] > rag ? 1 : 0;
    distanza(F, W, H, d); for (let q = 0; q < WH; q++) C[q] = d[q] > rag ? 1 : 0;
    F.fill(0); let qi = 0, qn = 0; const va = (q) => { if (!C[q] && !F[q]) { F[q] = 1; coda[qn++] = q; } };
    for (let x = 0; x < W; x++) { va(x); va((H - 1) * W + x); } for (let y = 0; y < H; y++) { va(y * W); va(y * W + W - 1); }
    while (qi < qn) { const q = coda[qi++], x = q % W, y = (q / W) | 0; if (x > 0) va(q - 1); if (x < W - 1) va(q + 1); if (y > 0) va(q - W); if (y < H - 1) va(q + W); }
  };
  for (let k = 0; k < N; k++) {
    const o = k * WH;
    for (let q = 0; q < WH; q++) B[q] = corpo[o + q];
    let dim = componenti(B, W, H, lab, coda), g = 1; for (let L = 2; L < dim.length; L++) if (dim[L] > dim[g]) g = L;   // il tronco: le braccia staccate restano fuori
    if (dim.length < 2 || dim[g] * a2 < 5000) continue;
    for (let q = 0; q < WH; q++) { B[q] = lab[q] === g ? 1 : 0; F[q] = B[q] ? 0 : 1; }
    distanza(F, W, H, d);                                            // profondità dalla cute
    for (let q = 0; q < WH; q++) { const v = r[o + q]; M[q] = B[q] && d[q] * px > 5 && (v > HU_GRASSO[1] || v < HU_GRASSO[0]) ? 1 : 0; }
    // vasi e setti del sottocutaneo: pezzi piccoli, via
    dim = componenti(M, W, H, lab, coda); for (let q = 0; q < WH; q++) if (M[q] && dim[lab[q]] * a2 < 300) M[q] = 0;
    if (polmoni) { let c = 0; for (let q = 0; q < WH; q++) c += polmoni[o + q]; if (c * a2 > 3000) torace[k] = 1; }
    fuori(chiusura[0]);
    for (let q = 0; q < WH; q++) { const v = r[o + q]; if (B[q] && v >= HU_GRASSO[0] && v <= HU_GRASSO[1]) { out[o + q] = F[q] ? 2 : 1; if (!F[q]) dentro[0][k]++; } }
    fuori(chiusura[1]);
    for (let q = 0; q < WH; q++) if (out[o + q] && !F[q]) { largo[o + q] = 1; dentro[1][k]++; }
  }
  // la chiusura grande si usa negli strati dove la piccola lascia la parete aperta (somma sui 15 mm vicini, per non saltare da uno strato all'altro)
  const vic = Math.round(15 / R.sp[2]);
  for (let k = 0; k < N; k++) {
    let a = 0, b = 0; for (let j = Math.max(0, k - vic); j <= Math.min(N - 1, k + vic); j++) { a += dentro[0][j]; b += dentro[1][j]; }
    const grande = a < b * PARETE_APERTA, o = k * WH;
    for (let q = 0; q < WH; q++) { if (!out[o + q]) continue; if (grande) out[o + q] = largo[o + q] ? 1 : 2; if (torace[k] && out[o + q] === 1) out[o + q] = 3; }
  }
  return { m: out, torace };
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
