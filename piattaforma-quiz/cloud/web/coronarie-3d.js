// SPDX-License-Identifier: EUPL-1.2
// «Coronarie in evidenza» (27/12/2026): dall'albero coronarico (rete di coronarie-ia.js, o corretto a mano) e dai valori della TC
// prepara un volume a colori per il 3D: aorta e coronarie rosse e piene, calcio bianco, cuore semitrasparente dietro.
// - Superficie dei vasi: viene dai valori HU (passaggio al 50% tra lume e tessuto), non dai voxel di 1 mm della rete, che indica solo dove cercare.
// - Calcio: oltre 350 HU e oltre il lume di 3 deviazioni standard, come nell'analisi del vaso (coronarie.js). Dice dov'è, non quanto stringe:
//   il calcio in TC appare più grande del vero (blooming), per la stenosi si usa la CPR.
// - Aorta: seguita strato per strato dall'alto fino al piano degli osti; niente rete.
// «Cuore pieno, coronarie dorate» (27/12 sera): stessa base, ma il cuore è una superficie rossa e piena. Dove sta il cuore lo dice la rete degli organi
// (corpo-client.js, TotalSegmentator); la superficie viene dai valori HU: si toglie il grasso, così le coronarie si vedono nei loro solchi.
// componi() è un calcolo puro, senza pagina: provato in test/coronarie-3d.test.mjs. Resa illustrativa per la didattica, non per la diagnosi.
export const PASSO = 0.5;
const rampa = (x, a, b) => { const t = x <= a ? 0 : x >= b ? 1 : (x - a) / (b - a); return t * t * (3 - 2 * t); };
const mediana = (a) => { const s = Float32Array.from(a).sort(); return s.length ? s[s.length >> 1] : 0; };

function sfuma(a, W, H, N, giri = 1) {   // media 1-2-1 lungo i tre assi
  const WH = W * H, n = a.length; let b = new Float32Array(n);
  for (let g = 0; g < giri; g++) for (const [d, L, ind] of [[1, W, (p) => p % W], [W, H, (p) => ((p / W) | 0) % H], [WH, N, (p) => (p / WH) | 0]]) {
    for (let p = 0; p < n; p++) { const i = ind(p); b[p] = (a[i > 0 ? p - d : p] + 2 * a[p] + a[i < L - 1 ? p + d : p]) / 4; }
    [a, b] = [b, a];
  }
  return a;
}
function allarga(m, W, H, N, giri) {
  const WH = W * H;
  for (let g = 0; g < giri; g++) { const o = m.slice();
    for (let p = 0; p < m.length; p++) { if (m[p]) continue; const i = p % W, j = ((p / W) | 0) % H, k = (p / WH) | 0;
      if ((i && m[p - 1]) || (i < W - 1 && m[p + 1]) || (j && m[p - W]) || (j < H - 1 && m[p + W]) || (k && m[p - WH]) || (k < N - 1 && m[p + WH])) o[p] = 1; }
    m = o; }
  return m;
}
// componenti di uno strato
function componenti2d(si, W, H) {
  const lab = new Int32Array(W * H), out = [], q = new Int32Array(W * H);
  for (let s = 0; s < W * H; s++) { if (!si[s] || lab[s]) continue; const L = out.length + 1; let a = 0, n = 0, sx = 0, sy = 0, sxx = 0, syy = 0; q[n++] = s; lab[s] = L;
    while (a < n) { const p = q[a++], x = p % W, y = (p / W) | 0; sx += x; sy += y; sxx += x * x; syy += y * y;
      if (x && si[p - 1] && !lab[p - 1]) { lab[p - 1] = L; q[n++] = p - 1; } if (x < W - 1 && si[p + 1] && !lab[p + 1]) { lab[p + 1] = L; q[n++] = p + 1; }
      if (y && si[p - W] && !lab[p - W]) { lab[p - W] = L; q[n++] = p - W; } if (y < H - 1 && si[p + W] && !lab[p + W]) { lab[p + W] = L; q[n++] = p + W; } }
    const cx = sx / n, cy = sy / n; out.push({ L, n, cx, cy, giro: n * n / (2 * Math.PI * Math.max(1e-6, sxx + syy - n * (cx * cx + cy * cy))) }); }   // giro = 1 per un disco
  return { lab, comp: out };
}
/** Aorta ascendente e bulbo: dallo strato più alto si segue la sezione rotonda più vicina alla precedente. Ci si ferma sotto gli osti,
 *  o dove si apre nel ventricolo. h: HU sulla griglia; m: coronarie allargate; su: +1 se gli strati salgono verso la testa. */
export function seguiAorta(h, m, W, H, N, passo, soglia, su) {
  const WH = W * H, mm2 = passo * passo, ordine = Array.from({ length: N }, (_, t) => (su > 0 ? N - 1 - t : t)); let migliore = null;
  const strato = (k) => { const s = new Uint8Array(WH); for (let q = 0; q < WH; q++) s[q] = h[k * WH + q] > soglia ? 1 : 0; return s; };
  const partenze = [];
  for (const t0 of [0, 1, 2, 3].map((x) => Math.round(x * 6 / passo))) { if (t0 >= N / 2) continue; const { lab, comp } = componenti2d(strato(ordine[t0]), W, H);
    for (const c of comp) if (c.n * mm2 > 300 && c.n * mm2 < 2600 && c.giro > 0.86) partenze.push({ t0, c, lab }); }
  for (const { t0, c, lab } of partenze) {
    const out = new Uint8Array(WH * N); let prec = new Uint8Array(WH), area = c.n, cx = c.cx, cy = c.cy, tocca = 0, ultimo = t0, r = Math.sqrt(c.n / Math.PI);
    for (let q = 0; q < WH; q++) if (lab[q] === c.L) prec[q] = 1;
    const osti = [], scia = []; let dir = null;
    for (let t = t0; t < N; t++) {
      const k = ordine[t], s = strato(k); let n = 0, sx = 0, sy = 0; const ora = new Uint8Array(WH), giu = osti.length ? (t - osti[0]) * passo : 0, chiude = giu > 12 ? Math.sqrt(Math.max(0, 1 - ((giu - 12) / 9) ** 2)) : 1, rm = (r * 1.06 + 1) * chiude;
      // solo dentro un disco poco più largo della sezione precedente: gli atri, il tronco polmonare e le coronarie che toccano restano fuori
      for (let y = Math.max(0, Math.floor(cy - rm)); y <= Math.min(H - 1, Math.ceil(cy + rm)); y++) for (let x = Math.max(0, Math.floor(cx - rm)); x <= Math.min(W - 1, Math.ceil(cx + rm)); x++) {
        const q = y * W + x; if (s[q] && (x - cx) ** 2 + (y - cy) ** 2 <= rm * rm) { ora[q] = 1; n++; sx += x; sy += y; } }
      if (n < area * 0.55 && chiude === 1) break; if (!n || !chiude) break;
      let v = 0; for (let q = 0; q < WH; q++) if (ora[q]) { out[k * WH + q] = 1; if (m[k * WH + q]) v++; }
      if (v) { tocca += v; osti.push(t); }
      // sopra gli osti il centro segue la sezione; sotto prosegue nella stessa direzione, altrimenti scivola nel ventricolo o nell'atrio
      if (osti.length) { if (!dir) { const a = scia[Math.max(0, scia.length - Math.round(12 / passo))] || [cx, cy, t - 1], d = Math.max(1, t - a[2]); dir = [(cx - a[0]) / d, (cy - a[1]) / d]; } cx += dir[0]; cy += dir[1]; }
      else { cx = cx * 0.4 + sx / n * 0.6; cy = cy * 0.4 + sy / n * 0.6; r = Math.min(r * 1.02, 24 / passo, Math.max(9 / passo, Math.sqrt(n / Math.PI))); scia.push([cx, cy, t]); }
      area = n; prec = ora; ultimo = t;
      // il bulbo finisce 21 mm sotto il primo contatto con le coronarie, chiuso a cupola negli ultimi 9: più giù c'è il ventricolo
    }
    if (tocca && (!migliore || tocca > migliore.tocca * (t0 > migliore.t0 ? 2 : 1))) migliore = { m: out, tocca, t0, ultimo };
  }
  return migliore;
}
const punto3 = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const inMondo = (g, i, j, k) => [0, 1, 2].map((q) => g.origine[q] + i * g.sp[0] * g.assi[0][q] + j * g.sp[1] * g.assi[1][q] + k * g.sp[2] * g.assi[2][q]);
/** Cuore pieno sulla griglia del 3D: dentro la maschera della rete e fuori dal grasso; un'apertura di 1,5 mm toglie pericardio e fili sottili, che
 *  coprirebbero le coronarie. cuore: { dim, sp, origine, assi, dati 0…1 }. Restituisce l'opacità 0…1. */
export function superficieCuore(cuore, hu, { W, H, N, passo, a0, assi, origine }) {
  const WH = W * H, n = WH * N, [cw, ch, cn] = cuore.dim, M = sfuma(Float32Array.from(cuore.dati), cw, ch, cn, 1), t = new Uint8Array(n);
  // passo della griglia del 3D espresso nella griglia della rete
  const inC = (w) => [0, 1, 2].map((a) => (punto3(w, cuore.assi[a]) - punto3(cuore.origine, cuore.assi[a])) / cuore.sp[a]);
  const g0 = { origine, sp: [1, 1, 1], assi }, o = inC(inMondo(g0, ...a0)), d = [0, 1, 2].map((a) => inC(inMondo(g0, ...a0.map((v, q) => v + (q === a ? passo : 0)))).map((v, q) => v - o[q]));
  for (let k = 0; k < N; k++) for (let j = 0; j < H; j++) { let x = o[0] + k * d[2][0] + j * d[1][0], y = o[1] + k * d[2][1] + j * d[1][1], z = o[2] + k * d[2][2] + j * d[1][2];
    for (let i = 0; i < W; i++, x += d[0][0], y += d[0][1], z += d[0][2]) {
      if (x < 0 || y < 0 || z < 0 || x >= cw - 1 || y >= ch - 1 || z >= cn - 1) continue; const q = (k * H + j) * W + i; if (hu[q] < -15) continue;
      const i0 = x | 0, j0 = y | 0, k0 = z | 0, fx = x - i0, fy = y - j0, fz = z - k0, s = (k0 * ch + j0) * cw + i0, S = s + cw * ch;
      const a = (M[s] * (1 - fx) + M[s + 1] * fx) * (1 - fy) + (M[s + cw] * (1 - fx) + M[s + cw + 1] * fx) * fy, b = (M[S] * (1 - fx) + M[S + 1] * fx) * (1 - fy) + (M[S + cw] * (1 - fx) + M[S + cw + 1] * fx) * fy;
      if (a * (1 - fz) + b * fz > 0.45) t[q] = 1; } }
  const giri = Math.max(1, Math.round(1.5 / passo)), vuoto = allarga(Uint8Array.from(t, (x) => 1 - x), W, H, N, giri);
  // il pezzo più grande dopo l'erosione, poi si ricresce dentro il tessuto
  const lab = new Uint8Array(n), coda = new Int32Array(n); let meglio = null, quanti = 0;
  for (let s = 0; s < n; s++) { if (vuoto[s] || lab[s]) continue; let a = 0, b = 0; coda[b++] = s; lab[s] = 1;
    while (a < b) { const p = coda[a++], i = p % W, j = ((p / W) | 0) % H, k = (p / WH) | 0;
      for (const [ok, r] of [[i > 0, p - 1], [i < W - 1, p + 1], [j > 0, p - W], [j < H - 1, p + W], [k > 0, p - WH], [k < N - 1, p + WH]]) if (ok && !vuoto[r] && !lab[r]) { lab[r] = 1; coda[b++] = r; } }
    if (b > quanti) { quanti = b; meglio = coda.slice(0, b); } }
  let m = new Uint8Array(n); if (meglio) for (const p of meglio) m[p] = 1;
  for (let g = 0; g < giri + 1; g++) { m = allarga(m, W, H, N, 1); for (let q = 0; q < n; q++) if (!t[q]) m[q] = 0; }
  return sfuma(Float32Array.from(m), W, H, N, 3);
}
/** vol: { W, H, N, dati (HU), sp, assi, origine }; maschera: Uint8Array delle coronarie sulla stessa griglia.
 *  Restituisce { dim, sp, origine, rgba, est, info } sulla griglia isotropa del riquadro del cuore, oppure { motivo }. */
export function componi(vol, maschera, { passo = PASSO, margine = 22, cuore = null } = {}) {
  const { W: W0, H: H0, N: N0, dati, sp, assi, origine } = vol, WH0 = W0 * H0, lo = [1e9, 1e9, 1e9], hi = [-1, -1, -1];
  for (let p = 0; p < maschera.length; p++) if (maschera[p]) { const c = [p % W0, ((p / W0) | 0) % H0, (p / WH0) | 0]; for (let a = 0; a < 3; a++) { if (c[a] < lo[a]) lo[a] = c[a]; if (c[a] > hi[a]) hi[a] = c[a]; } }
  if (hi[0] < 0) return { motivo: 'coronarie non segmentate' };
  // riquadro in mm lungo gli assi del volume: coronarie più un margine, più tutto quello che c'è sopra per l'aorta
  const su = assi[2][2] >= 0 ? 1 : -1, D0 = [W0, H0, N0], a0 = lo.map((v, a) => Math.max(0, v * sp[a] - margine)), a1 = hi.map((v, a) => Math.min((D0[a] - 1) * sp[a], v * sp[a] + margine));
  if (cuore) {   // anche tutto il cuore, con 8 mm attorno
    const [cw, ch, cn] = cuore.dim;
    for (let k = 0; k < cn; k++) for (let j = 0; j < ch; j++) for (let i = 0; i < cw; i++) if (cuore.dati[(k * ch + j) * cw + i] > 0.5) { const w = inMondo(cuore, i, j, k);
      for (let a = 0; a < 3; a++) { const v = punto3(w, assi[a]) - punto3(origine, assi[a]); a0[a] = Math.max(0, Math.min(a0[a], v - 8)); a1[a] = Math.min((D0[a] - 1) * sp[a], Math.max(a1[a], v + 8)); } }
    passo = Math.max(passo, Math.cbrt((a1[0] - a0[0]) * (a1[1] - a0[1]) * (a1[2] - a0[2]) / 16e6));   // al massimo 16 milioni di punti
  }
  const [W, H, N] = a0.map((v, a) => Math.max(2, Math.floor((a1[a] - v) / passo) + 1)), WH = W * H, n = WH * N;
  const h = new Float32Array(n), mm = new Float32Array(n);
  for (let k = 0; k < N; k++) { const z = (a0[2] + k * passo) / sp[2], k0 = Math.min(N0 - 1, z | 0), k1 = Math.min(N0 - 1, k0 + 1), fz = z - k0;
    for (let j = 0; j < H; j++) { const y = (a0[1] + j * passo) / sp[1], j0 = Math.min(H0 - 1, y | 0), j1 = Math.min(H0 - 1, j0 + 1), fy = y - j0;
      for (let i = 0; i < W; i++) { const x = (a0[0] + i * passo) / sp[0], i0 = Math.min(W0 - 1, x | 0), i1 = Math.min(W0 - 1, i0 + 1), fx = x - i0, q = (k * H + j) * W + i;
        const tri = (d) => { const f = (kk) => { const o = kk * WH0, u = d[o + j0 * W0 + i0] * (1 - fx) + d[o + j0 * W0 + i1] * fx, v = d[o + j1 * W0 + i0] * (1 - fx) + d[o + j1 * W0 + i1] * fx; return u * (1 - fy) + v * fy; }; return f(k0) * (1 - fz) + f(k1) * fz; };
        h[q] = tri(dati); mm[q] = tri(maschera); } } }
  const liscio = sfuma(h.slice(), W, H, N, 1);
  // lume: valori nel cuore della maschera
  const camp = []; for (let q = 0; q < n; q += 3) if (mm[q] > 0.95 && h[q] > 120) camp.push(h[q]);
  if (camp.length < 100) return { motivo: 'coronarie con poco contrasto' };
  const lume = mediana(camp), ds = 1.4826 * mediana(camp.map((v) => Math.abs(v - lume)));
  let m = new Uint8Array(n); for (let q = 0; q < n; q++) if (mm[q] > 0.5) m[q] = 1;
  const vicino = allarga(m, W, H, N, Math.round(1 / passo)), attorno = allarga(vicino, W, H, N, Math.round(1 / passo));
  const ao = seguiAorta(liscio, vicino, W, H, N, passo, Math.max(150, lume * 0.62), su);
  const mAo = ao ? allarga(ao.m, W, H, N, 2) : null, aoLume = ao ? (() => { const c = []; for (let q = 0; q < n; q += 11) if (ao.m[q]) c.push(liscio[q]); return mediana(c); })() : lume;
  // calcio: rispetto al sangue dell'aorta (lume largo, senza volume parziale), sulle stesse immagini lisciate
  const rum = ao ? (() => { const c = []; for (let q = 0; q < n; q += 7) if (ao.m[q]) c.push(Math.abs(liscio[q] - aoLume)); return 1.4826 * mediana(c); })() : ds;
  const sCalcio = Math.max(350, aoLume + 3 * Math.max(rum, 15));
  // vasi: opacità piena dove HU supera metà strada tra tessuto e lume, solo vicino alla maschera della rete (rami sottili: anche la maschera sfumata)
  const zona = sfuma(Float32Array.from(vicino), W, H, N, 1), dentro = sfuma(Float32Array.from(m), W, H, N, 1), zAo = mAo ? sfuma(Float32Array.from(mAo), W, H, N, 2) : null, largo = ao ? sfuma(liscio.slice(), W, H, N, 4) : null;
  const v = new Float32Array(n), calcio = new Uint8Array(n); let nCalcio = 0;
  for (let q = 0; q < n; q++) {
    let a = 0;
    if (zona[q] > 0.02) a = Math.max(rampa(liscio[q], lume * 0.3, lume * 0.7) * Math.min(1, zona[q] * 1.6), rampa(dentro[q], 0.2, 0.8) * rampa(liscio[q], 60, 160));
    if (zAo && zAo[q] > 0.02) a = Math.max(a, rampa(largo[q], aoLume * 0.3, aoLume * 0.75) * Math.min(1, zAo[q] * 1.15));
    v[q] = a;
    if (attorno[q] && liscio[q] > sCalcio && !(ao && ao.m[q] && !vicino[q])) { calcio[q] = 1; nCalcio++; }
  }
  // punti isolati di rumore: il calcio resta solo in gruppi di almeno 0,5 mm³
  { const lab = new Uint8Array(n), coda = []; const min = Math.ceil(0.5 / passo ** 3); for (let s = 0; s < n; s++) { if (!calcio[s] || lab[s]) continue; coda.length = 0; coda.push(s); lab[s] = 1;
    for (let t = 0; t < coda.length; t++) for (const d of [1, -1, W, -W, WH, -WH]) { const r = coda[t] + d; if (r >= 0 && r < n && calcio[r] && !lab[r]) { lab[r] = 1; coda.push(r); } }
    if (coda.length < min) { for (const r of coda) calcio[r] = 0; nCalcio -= coda.length; } } }
  // il colore bianco copre anche il guscio di 1 mm attorno, che è volume parziale del calcio: altrimenti resterebbe nascosto sotto il rosso
  const cal = sfuma(Float32Array.from(calcio), W, H, N, 1), calCol = sfuma(Float32Array.from(allarga(calcio, W, H, N, Math.round(1 / passo))), W, H, N, 1);
  // cuore: ellissoide attorno alle coronarie, sfumato al bordo; fuori niente (coste, colonna, polmoni)
  const med = [0, 0, 0], S = [0, 0, 0, 0, 0, 0], pti = []; for (let q = 0; q < n; q += 5) if (m[q]) pti.push([q % W, ((q / W) | 0) % H, (q / WH) | 0]);
  for (const p of pti) for (let a = 0; a < 3; a++) med[a] += p[a] / pti.length;
  for (const p of pti) { const [x, y, z] = p.map((c, a) => c - med[a]); [x * x, y * y, z * z, x * y, x * z, y * z].forEach((c, t) => { S[t] += c / pti.length; }); }
  const [a, b, c, d, e, f] = S, det = a * (b * c - f * f) - d * (d * c - f * e) + e * (d * f - b * e), I = [(b * c - f * f) / det, (a * c - e * e) / det, (a * b - d * d) / det, (e * f - d * c) / det, (d * f - e * b) / det, (d * e - a * f) / det];
  const r2 = (x, y, z) => I[0] * x * x + I[1] * y * y + I[2] * z * z + 2 * (I[3] * x * y + I[4] * x * z + I[5] * y * z);
  const dist = pti.map(([x, y, z]) => r2(x - med[0], y - med[1], z - med[2])).sort((x, y) => x - y), R = dist[Math.floor(dist.length * 0.97)];
  const pieno = cuore ? superficieCuore(cuore, liscio, { W, H, N, passo, a0, assi, origine }) : null;
  const rgba = new Uint8Array(n * 4), vCol = allarga(Uint8Array.from(v, (x) => (x > 0.35 ? 1 : 0)), W, H, N, 2), nucleo = ao ? sfuma(Float32Array.from(ao.m), W, H, N, 2) : null;
  for (let k = 0; k < N; k++) for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
    const q = (k * H + j) * W + i, t = q * 4, x = liscio[q]; let R0, G0, B0, al = 0;
    // tessuto: grasso giallo pallido, miocardio bruno, sangue arancio; opacità bassissima
    // il velo sfuma anche verso i lati del riquadro e verso il basso, dove comincia il fegato
    const lato = Math.min(i, W - 1 - i, j, H - 1 - j, (su > 0 ? k : N - 1 - k) - (margine - 9) / passo) * passo, w = (1 - rampa(r2(i - med[0], j - med[1], k - med[2]) / R, 0.65, 1.05)) * rampa(lato, 0, 10);
    const g = rampa(x, -160, -60) * (1 - rampa(x, -20, 40)), mio = rampa(x, 0, 80), sg = rampa(x, lume * 0.45, lume * 0.8);
    R0 = 205 * (1 - mio) + (150 + 75 * sg) * mio; G0 = 175 * (1 - mio) + (62 + 38 * sg) * mio; B0 = 120 * (1 - mio) + (34 + 16 * sg) * mio;
    al = w * (10 * g + 30 * mio + 6 * sg);
    if (pieno) { R0 = 136 + 44 * sg; G0 = 24 + 16 * sg; B0 = 20 + 10 * sg; al = 255 * pieno[q]; }   // muscolo rosso scuro, più chiaro dove sotto c'è il sangue
    if (vCol[q]) { R0 = cuore ? 226 : 200; G0 = cuore ? 158 : 48; B0 = cuore ? 58 : 44; }
    if (nucleo && nucleo[q] > 0.97 && ao.m[q]) { R0 = 246; G0 = 214; B0 = 205; }   // interno dell'aorta: si vede solo sul taglio in alto
    al = Math.max(al, 255 * v[q]);
    if (calCol[q] > 0.3) { const u = rampa(calCol[q], 0.3, 0.7); R0 += (255 - R0) * u; G0 += (255 - G0) * u; B0 += (248 - B0) * u; al = Math.max(al, 255 * rampa(cal[q], 0.1, 0.45)); }
    { const b = Math.min(i, W - 1 - i, j, H - 1 - j, k, N - 1 - k); if (b < 4) al *= b / 4; }   // bordo vuoto: il taglio dell'aorta prende luce
    rgba[t] = R0; rgba[t + 1] = G0; rgba[t + 2] = B0; rgba[t + 3] = al;
  }
  return { dim: [W, H, N], sp: [passo, passo, passo], origine: origine.map((o, q) => o + a0[0] * assi[0][q] + a0[1] * assi[1][q] + a0[2] * assi[2][q]), rgba, est: lo.map((x, q) => [Math.max(a0[q], x * sp[q] - 6), Math.min(a1[q], hi[q] * sp[q] + (q === 2 && su > 0 ? margine : 6))]),
    info: { lume: Math.round(aoLume), ds: Math.round(rum), sogliaCalcio: Math.round(sCalcio), calcio: nCalcio * passo ** 3, aorta: !!ao } };
}

// cuore dalla rete degli organi: a 3 mm quando il campo è piccolo (basta un blocco) e c'è memoria, altrimenti a 6 mm. Un risultato per serie.
const CUORI = new WeakMap();
async function trovaCuore(vol, serie, { statoMPR, telefono }) {
  if (CUORI.has(serie)) return CUORI.get(serie);
  const C = await import('./corpo-client.js'), lato = Math.max(vol.W * vol.sp[0], vol.H * vol.sp[1]);
  let q = lato < 300 && !telefono() && (navigator.deviceMemory || 8) >= 8 ? 'preciso' : 'veloce';
  if (!(await C.giaScaricato(q)) && q === 'preciso' && (await C.giaScaricato('veloce'))) q = 'veloce';
  if (!(await C.giaScaricato(q))) {
    if (!confirm(`Per il cuore pieno serve scaricare la rete degli organi (circa ${C.MODELLI[q].mb} MB, una volta sola). Le immagini restano su questo dispositivo. Continuo?`)) return null;
    await C.scarica(q, (f, t) => statoMPR(t));
  }
  const s = await C.segmenta(vol, { qualita: q, avanza: (f, t) => statoMPR(`Cerco il cuore: ${t}`) }); C.chiudi();
  const vuoi = new Set(Object.entries(s.geo.etichette).filter(([, n]) => n === 'heart' || n === 'atrial_appendage_left').map(([k]) => +k)); if (!vuoi.size) return null;
  const r = { dim: s.geo.dim, sp: s.geo.sp, origine: s.geo.origine, assi: s.geo.assi, dati: Uint8Array.from(s.lab, (x) => (vuoi.has(x) ? 1 : 0)) };
  CUORI.set(serie, r); return r;
}
// ---- dal menu del 3D (app.js, aggiorna3d)
// 27/12: «Coronarie in evidenza»: aorta e coronarie rosse, calcio bianco, cuore semitrasparente (A = funzioni della pagina). Usa l'albero coronarico
// già presente sulle immagini, anche corretto a mano; se non c'è, lo calcola con la rete, dopo un sì alla prima volta (circa 20 MB)
export async function apri(A) {
  const { $, qs1, qsAll, MPR, V, P, pausa, telefono, foglio, statoMPR, aggiornaTagli, resa3d, volumeDi, alberoCoronaricoIA } = A;
  const sel = $('#mpr-preset'), mio = MPR.token, info = (t) => { $('#mpr-info').textContent = t; }, tipo = sel.value, pieno = tipo === 'QR-cuore', qui = () => mio === MPR.token && sel.value === tipo;
  const p = P(), si = p.sIdx; let v = V.volumi.filter((x) => x.albero && x.sIdx === si && x.maschere?.size).pop();
  try {
    if (!v) {
      const M = await import('./coronarie-ia.js');
      if (!(await M.giaScaricato()) && !confirm(`Per trovare le coronarie serve scaricare la rete (${M.DIMENSIONE}, una volta sola). Le immagini restano su questo dispositivo. Continuo?`)) { info('3D: coronarie non calcolate'); return; }
      statoMPR('Cerco le coronarie…');
      const oss = new MutationObserver(() => { const b = $('#caricamento'); if (!b.hidden && b.textContent) statoMPR(b.textContent); }); oss.observe($('#caricamento'), { childList: true, characterData: true, subtree: true, attributes: true });
      try { await alberoCoronaricoIA(); } finally { oss.disconnect(); }
      v = V.volumi.filter((x) => x.albero && x.sIdx === si && x.maschere?.size).pop();
      if (!v) { info('3D: ' + (qs1('.avviso-breve')?.textContent || 'coronarie non trovate: serve un\'angio-TC coronarica con buon contrasto')); return; }
    }
    if (!qui()) return;
    const vol = await volumeDi(si), cuore = pieno ? await trovaCuore(vol, V.serie[si], { statoMPR, telefono }) : null; if (pieno && !cuore) { info('3D: cuore non trovato in questa serie'); return; }
    if (!qui()) return;
    statoMPR('Coloro aorta, coronarie e calcio…'); await pausa(30);
    const m = new Uint8Array(vol.W * vol.H * vol.N), WH = vol.W * vol.H;
    // le maschere sono per immagine della serie; vol.kSerie dice a quale immagine corrisponde ogni strato del volume
    for (let k = 0; k < vol.N; k++) for (const q of v.maschere.get(vol.kSerie ? vol.kSerie[k] : k) || []) m[k * WH + q] = 1;
    const r = componi(vol, m, { passo: innerWidth < 760 || matchMedia('(pointer:coarse)').matches ? 0.7 : 0.5, cuore });
    if (r.motivo) { info('3D: ' + r.motivo); return; }
    if (!qui()) return;
    // smartphone: domanda ridotta e 3D a tutto spazio (doppio tocco sul 3D per tornare ai quattro riquadri)
    if (telefono()) { foglio(0); qsAll('.mpr-cella').forEach((c) => c.classList.toggle('scelta', !!c.querySelector('#vp-3d'))); $('#mpr').classList.add('solo'); MPR.modulo.ridimensiona(); await pausa(350); }
    const e = await MPR.modulo.volumeColori({ ...r, tipo }); if (!e?.ok) { info('3D: disegno non riuscito'); return; }
    resa3d(); A.usato();
    if (pieno) info(telefono() ? 'Bianco = calcio. Vista per orientarsi: per la stenosi usa la CPR.' : `Bianco = calcio o metallo (oltre ${r.info.sogliaCalcio} HU). Vista per orientarsi: cuore e coronarie trovati con IA, superficie dai valori della TC; vene e arteria polmonare si vedono solo in parte. Per la stenosi usa la CPR.`); else
    if (telefono()) info(`Bianco = calcio: dov'è, non quanto stringe. Vasi trovati con IA.`); else
    info(`Bianco = calcio (oltre ${r.info.sogliaCalcio} HU): mostra dov'è, non quanto stringe il vaso; in TC appare più grande del vero. Vasi trovati con IA (rete 3D U-Net, ImageCAS, Zeng 2023) e disegnati dai valori della TC: i rami sottili possono mancare. Per la stenosi usa la CPR.${r.info.aorta ? '' : ' Aorta non riconosciuta.'}`);
  } catch (e) { console.error(e); info('3D: coronarie non riuscite: ' + (e?.message || e)); }
  finally { if (mio === MPR.token) { statoMPR(''); aggiornaTagli(); } }
}
