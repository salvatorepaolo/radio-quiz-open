// SPDX-License-Identifier: EUPL-1.2
// Affinamento delle segmentazioni a regole (fegato, aorta, reni…) con un contorno attivo geodetico a level set.
//
// Le regole classiche (seme + soglie + crescita di regione) «scappano» attraverso i ponti sottili verso organi con la
// stessa densità (rene, milza, cuore) e lasciano bordi a gradini. Qui:
//  1. nucleo: la maschera erosa di ~5 mm (i ponti sottili si rompono), si tiene la componente più grande;
//  2. il contorno parte dal nucleo e si espande dove la densità è quella dell'organo (media e deviazione del nucleo),
//     si ferma sui bordi (funzione di arresto g = 1/(1 + |∇(G_σ * I)|²/k²) e termine di avvezione ∇g·∇φ che lo tiene
//     sul bordo) e la curvatura impedisce di passare per strettoie più piccole di qualche millimetro;
//  3. risultato: la parte di partenza che il contorno raggiunge (non esce mai dalla maschera allargata di 5 mm).
// Calcolo in una banda stretta attorno al contorno, reinizializzazione periodica della distanza con segno.
//
// Riferimenti:
//  - Caselles V., Kimmel R., Sapiro G. «Geodesic active contours», Int J Comput Vis 1997;22(1):61-79.
//  - Osher S., Sethian J.A. «Fronts propagating with curvature-dependent speed», J Comput Phys 1988;79:12-49
//    (schema upwind del termine di propagazione).
//  - Whitaker R.T. «A level-set approach to 3D reconstruction from range data», Int J Comput Vis 1998;29:203-231
//    (banda stretta).
//
// Modulo senza dipendenze (sito, client, node).
import { gaussiana } from './vaso.js';

// distanza (mm) dal bordo della maschera, 0 fuori: due passate con la metrica di chamfer 3×3×3
export function distanzaDentro(m, W, H, N, sp, fuoriVolume = 0) {   // fuoriVolume: valore oltre i bordi del riquadro
  const n = W * H * N, d = new Float32Array(n), WH = W * H;
  for (let q = 0; q < n; q++) d[q] = m[q] ? 1e9 : 0;
  const X = [], Y = [], Z = [], C = [];
  for (let z = -1; z <= 0; z++) for (let y = -1; y <= 1; y++) for (let x = -1; x <= 1; x++) if (z < 0 || y < 0 || (y === 0 && x < 0)) { X.push(x); Y.push(y); Z.push(z); C.push(Math.hypot(x * sp[0], y * sp[1], z * sp[2])); }
  const nv = X.length;
  for (let passata = 0; passata < 2; passata++) {
    const s = passata ? -1 : 1;
    for (let kk = 0; kk < N; kk++) { const k = s > 0 ? kk : N - 1 - kk;
      for (let jj = 0; jj < H; jj++) { const j = s > 0 ? jj : H - 1 - jj;
        for (let ii = 0; ii < W; ii++) { const i = s > 0 ? ii : W - 1 - ii, q = (k * H + j) * W + i; let dq = d[q]; if (!dq) continue;
          for (let t = 0; t < nv; t++) {
            const a = i + X[t] * s, b = j + Y[t] * s, c = k + Z[t] * s;
            const v = a < 0 || b < 0 || c < 0 || a >= W || b >= H || c >= N ? fuoriVolume : d[(c * H + b) * W + a];
            if (v + C[t] < dq) dq = v + C[t];
          }
          d[q] = dq;
        } } }
  }
  return d;
}
// distanza con segno (mm): negativa dentro, positiva fuori
export function distanzaConSegno(m, W, H, N, sp) {
  const dent = distanzaDentro(m, W, H, N, sp), fuori = distanzaDentro(Uint8Array.from(m, (v) => (v ? 0 : 1)), W, H, N, sp, 1e9), phi = new Float32Array(m.length);
  const mezzo = 0.5 * Math.min(...sp);
  for (let q = 0; q < m.length; q++) phi[q] = m[q] ? -dent[q] + mezzo : fuori[q] - mezzo;
  return phi;
}
function componentePiuGrande(m, W, H, N) {
  const lab = new Int32Array(m.length), coda = new Int32Array(m.length); let migl = 0, mn = 0, L = 0;
  for (let p = 0; p < m.length; p++) {
    if (!m[p] || lab[p]) continue;
    L++; let qi = 0, qn = 0; coda[qn++] = p; lab[p] = L;
    while (qi < qn) { const q = coda[qi++], i = q % W, j = ((q / W) | 0) % H, k = (q / (W * H)) | 0;
      for (const [r, ok] of [[q - 1, i > 0], [q + 1, i < W - 1], [q - W, j > 0], [q + W, j < H - 1], [q - W * H, k > 0], [q + W * H, k < N - 1]]) if (ok && m[r] && !lab[r]) { lab[r] = L; coda[qn++] = r; } }
    if (qn > mn) { mn = qn; migl = L; }
  }
  return Uint8Array.from(lab, (l) => (l === migl && migl ? 1 : 0));
}

// box: { W, H, N, dati (densità), sp }; maschera: Uint8Array della stessa griglia. Restituisce { maschera, iter, info }.
export function affina(box, maschera, { erosione = 5, margine = 5, iter = 160, alfa = 1, beta = 0.35, gamma = 1, finestra = 2.5 } = {}) {
  const { W, H, N, sp } = box, n = W * H * N, WH = W * H, h = Math.min(...sp);
  // 1. nucleo
  const dIn = distanzaDentro(maschera, W, H, N, sp);
  let nucleo = Uint8Array.from(dIn, (d) => (d > erosione ? 1 : 0)); let nn = 0; for (const v of nucleo) nn += v;
  if (nn < 50) { nucleo = Uint8Array.from(dIn, (d) => (d > erosione / 2 ? 1 : 0)); nn = 0; for (const v of nucleo) nn += v; }
  if (nn < 50) return { maschera, iter: 0, info: 'organo troppo piccolo per il contorno attivo' };
  nucleo = componentePiuGrande(nucleo, W, H, N);
  // densità dell'organo: mediana e deviazione robusta (MAD) nel nucleo
  const v = []; for (let q = 0; q < n; q += 3) if (nucleo[q]) v.push(box.dati[q]); v.sort((a, b) => a - b);
  const med = v[v.length >> 1], mad = v.map((x) => Math.abs(x - med)).sort((a, b) => a - b)[v.length >> 1] * 1.4826 || 10, sd = Math.max(mad, 8);
  // 2. funzione di arresto sui bordi e termine di regione P ∈ [−1, 1]
  const L = gaussiana(box.dati, W, H, N, sp.map((s) => 1 / s)), G = new Float32Array(n), P = new Float32Array(n);
  const at = (a, i, j, k) => a[(Math.min(N - 1, Math.max(0, k)) * H + Math.min(H - 1, Math.max(0, j))) * W + Math.min(W - 1, Math.max(0, i))];
  const gm = new Float32Array(n);
  for (let k = 0; k < N; k++) for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
    const q = (k * H + j) * W + i;
    gm[q] = Math.hypot((at(L, i + 1, j, k) - at(L, i - 1, j, k)) / (2 * sp[0]), (at(L, i, j + 1, k) - at(L, i, j - 1, k)) / (2 * sp[1]), N > 1 ? (at(L, i, j, k + 1) - at(L, i, j, k - 1)) / (2 * sp[2]) : 0);
    const z = Math.abs(box.dati[q] - med) / (finestra * sd); P[q] = z < 1 ? 1 - z : -Math.min(1, z - 1);
  }
  const kk = 1.5 * sd / 1;   // gradiente «significativo»: una volta e mezza la deviazione dell'organo per mm
  for (let q = 0; q < n; q++) G[q] = 1 / (1 + (gm[q] / kk) ** 2);
  // vincolo: non oltre la maschera allargata di «margine» mm
  const fuori = distanzaDentro(Uint8Array.from(maschera, (x) => (x ? 0 : 1)), W, H, N, sp, 1e9), ammesso = Uint8Array.from(fuori, (d) => (d <= margine ? 1 : 0));
  // 3. evoluzione
  let phi = distanzaConSegno(nucleo, W, H, N, sp);
  // passo nel tempo (CFL con propagazione, curvatura e avvezione; 0,5: sul fantoccio 0,4 e 0,55 danno lo stesso risultato)
  const banda = 3 * h, dt = 0.5 * h / (alfa + 2 * beta / h + gamma);
  const ph = (i, j, k) => at(phi, i, j, k);
  let it = 0, cambiati = Infinity, calmi = 0, nuovo = Float32Array.from(phi), lista = null;
  const faiLista = () => { const l = []; for (let q = 0; q < n; q++) if (Math.abs(phi[q]) <= banda) l.push(q); return Int32Array.from(l); };
  lista = faiLista();
  for (; it < iter; it++) {
    cambiati = 0;
    for (const q of lista) {
      const i = q % W, j = ((q / W) | 0) % H, k = (q / WH) | 0, c = phi[q];
      // differenze avanti e indietro
      const dxm = (c - ph(i - 1, j, k)) / sp[0], dxp = (ph(i + 1, j, k) - c) / sp[0], dym = (c - ph(i, j - 1, k)) / sp[1], dyp = (ph(i, j + 1, k) - c) / sp[1];
      const dzm = N > 1 ? (c - ph(i, j, k - 1)) / sp[2] : 0, dzp = N > 1 ? (ph(i, j, k + 1) - c) / sp[2] : 0;
      // propagazione (upwind, Osher-Sethian): F > 0 espande
      const F = ammesso[q] ? alfa * G[q] * P[q] : -alfa;
      const up = F > 0
        ? Math.sqrt(Math.max(dxm, 0) ** 2 + Math.min(dxp, 0) ** 2 + Math.max(dym, 0) ** 2 + Math.min(dyp, 0) ** 2 + Math.max(dzm, 0) ** 2 + Math.min(dzp, 0) ** 2)
        : Math.sqrt(Math.min(dxm, 0) ** 2 + Math.max(dxp, 0) ** 2 + Math.min(dym, 0) ** 2 + Math.max(dyp, 0) ** 2 + Math.min(dzm, 0) ** 2 + Math.max(dzp, 0) ** 2);
      // curvatura media (differenze centrali)
      const px = (dxp + dxm) / 2, py = (dyp + dym) / 2, pz = (dzp + dzm) / 2, g2 = px * px + py * py + pz * pz;
      let kurv = 0;
      if (g2 > 1e-12) {
        const pxx = (dxp - dxm) / sp[0], pyy = (dyp - dym) / sp[1], pzz = N > 1 ? (dzp - dzm) / sp[2] : 0;
        const pxy = (ph(i + 1, j + 1, k) - ph(i + 1, j - 1, k) - ph(i - 1, j + 1, k) + ph(i - 1, j - 1, k)) / (4 * sp[0] * sp[1]);
        const pxz = N > 1 ? (ph(i + 1, j, k + 1) - ph(i + 1, j, k - 1) - ph(i - 1, j, k + 1) + ph(i - 1, j, k - 1)) / (4 * sp[0] * sp[2]) : 0;
        const pyz = N > 1 ? (ph(i, j + 1, k + 1) - ph(i, j + 1, k - 1) - ph(i, j - 1, k + 1) + ph(i, j - 1, k - 1)) / (4 * sp[1] * sp[2]) : 0;
        kurv = ((pyy + pzz) * px * px + (pxx + pzz) * py * py + (pxx + pyy) * pz * pz - 2 * (px * py * pxy + px * pz * pxz + py * pz * pyz)) / Math.pow(g2, 1.5);
        kurv = Math.max(-2 / h, Math.min(2 / h, kurv));
      }
      // avvezione verso il bordo: ∇g · ∇φ (upwind)
      const gx = (at(G, i + 1, j, k) - at(G, i - 1, j, k)) / (2 * sp[0]), gy = (at(G, i, j + 1, k) - at(G, i, j - 1, k)) / (2 * sp[1]), gz = N > 1 ? (at(G, i, j, k + 1) - at(G, i, j, k - 1)) / (2 * sp[2]) : 0;
      const adv = (gx > 0 ? gx * dxp : gx * dxm) + (gy > 0 ? gy * dyp : gy * dym) + (gz > 0 ? gz * dzp : gz * dzm);
      const v_ = c + dt * (-F * up + beta * G[q] * kurv * Math.sqrt(g2) + gamma * adv * 10);
      if ((v_ < 0) !== (c < 0)) cambiati++;
      nuovo[q] = v_;
    }
    for (const q of lista) phi[q] = nuovo[q];
    if (it % 25 === 24) { phi = distanzaConSegno(Uint8Array.from(phi, (x) => (x < 0 ? 1 : 0)), W, H, N, sp); nuovo = Float32Array.from(phi); lista = faiLista(); }
    // fermo: per 5 iterazioni di fila quasi nessun voxel cambia lato (il rumore ne fa oscillare sempre qualcuno)
    calmi = cambiati <= Math.max(3, lista.length * 1e-3) ? calmi + 1 : 0;
    if (it > 20 && calmi >= 5) break;
  }
  let out = Uint8Array.from(phi, (x, q) => (x < 0 && ammesso[q] ? 1 : 0));
  out = componentePiuGrande(out, W, H, N);
  return { maschera: out, iter: it, info: { mediana: med, deviazione: sd } };
}
