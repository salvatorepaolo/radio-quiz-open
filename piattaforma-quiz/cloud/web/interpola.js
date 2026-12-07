// SPDX-License-Identifier: EUPL-1.2
// Interpolazione dei volumi per i piani ricostruiti (obliqui, precedente ricostruito sul piano dell'attuale).
//
// Metodi:
//  - 'lineare'  trilineare: veloce, ma sfoca i bordi (vasi piccoli, setti, corticale).
//  - 'cubica'   B-spline cubica interpolante: prefiltro ricorsivo dei coefficienti (polo z = √3 − 2, bordi a specchio),
//               poi somma pesata 4×4×4. A parità di costo è la scelta migliore tra i nuclei cubici.
//               Unser M., Aldroubi A., Eden M. «B-spline signal processing», IEEE Trans Signal Process 1993;41:821-848.
//               Thévenaz P., Blu T., Unser M. «Interpolation revisited», IEEE Trans Med Imaging 2000;19(7):739-758.
//  - 'keys'     convoluzione cubica di Keys (a = −0,5), senza prefiltro: usata al posto della B-spline quando i
//               coefficienti non stanno in memoria (volumi oltre MAX_VOXEL_BS).
//               Keys R. «Cubic convolution interpolation for digital image processing», IEEE TASSP 1981;29:1153-1160.
//
// Modulo senza dipendenze: gira nel browser (sito e client) e in node (test).

export const POLO = Math.sqrt(3) - 2;
export const MAX_VOXEL_BS = 48e6;          // ~190 MB di Float32 per i coefficienti

// ---- prefiltro B-spline cubico su una riga (in posto), bordi a specchio (Thévenaz, Blu, Unser 2000, appendice)
function causaleIniziale(c, o, s, n, z) {
  const orizzonte = Math.ceil(Math.log(1e-7) / Math.log(Math.abs(z)));
  if (orizzonte < n) { let zn = z, somma = c[o]; for (let k = 1; k < orizzonte; k++) { somma += zn * c[o + k * s]; zn *= z; } return somma; }
  let zn = z; const iz = 1 / z; let z2n = Math.pow(z, n - 1), somma = c[o] + z2n * c[o + (n - 1) * s]; z2n *= z2n * iz;
  for (let k = 1; k < n - 1; k++) { somma += (zn + z2n) * c[o + k * s]; zn *= z; z2n *= iz; }
  return somma / (1 - zn * zn);
}
export function prefiltroRiga(c, o, s, n, z = POLO) {
  if (n < 2) return;
  const lambda = (1 - z) * (1 - 1 / z);
  for (let k = 0; k < n; k++) c[o + k * s] *= lambda;
  c[o] = causaleIniziale(c, o, s, n, z);
  for (let k = 1; k < n; k++) c[o + k * s] += z * c[o + (k - 1) * s];
  c[o + (n - 1) * s] = (z / (z * z - 1)) * (z * c[o + (n - 2) * s] + c[o + (n - 1) * s]);
  for (let k = n - 2; k >= 0; k--) c[o + k * s] = z * (c[o + (k + 1) * s] - c[o + k * s]);
}
// coefficienti B-spline del volume (W×H×N), lungo i tre assi
export function coefficientiBspline(dati, W, H, N) {
  const c = Float32Array.from(dati), WH = W * H;
  // in Float64 per riga, poi di nuovo in Float32: meno errori di arrotondamento nella ricorsione
  const riga = new Float64Array(Math.max(W, H, N));
  const passa = (n, s, o) => { for (let k = 0; k < n; k++) riga[k] = c[o + k * s]; prefiltroRiga(riga, 0, 1, n); for (let k = 0; k < n; k++) c[o + k * s] = riga[k]; };
  for (let z = 0; z < N; z++) for (let y = 0; y < H; y++) passa(W, 1, z * WH + y * W);
  for (let z = 0; z < N; z++) for (let x = 0; x < W; x++) passa(H, W, z * WH + x);
  if (N > 1) for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) passa(N, WH, y * W + x);
  return c;
}

// ---- pesi dei quattro campioni (posizioni i0−1 … i0+2) per la parte frazionaria t
export function pesiB3(t, w) {
  const t2 = t * t, t3 = t2 * t, u = 1 - t;
  w[0] = u * u * u / 6; w[1] = (4 - 6 * t2 + 3 * t3) / 6; w[2] = (1 + 3 * t + 3 * t2 - 3 * t3) / 6; w[3] = t3 / 6;
}
export function pesiKeys(t, w) {
  const t2 = t * t, t3 = t2 * t;
  w[0] = -0.5 * t3 + t2 - 0.5 * t; w[1] = 1.5 * t3 - 2.5 * t2 + 1; w[2] = -1.5 * t3 + 2 * t2 + 0.5 * t; w[3] = 0.5 * t3 - 0.5 * t2;
}
const specchio = (i, n) => { if (n === 1) return 0; const p = 2 * n - 2; i = ((i % p) + p) % p; return i < n ? i : p - i; };

// campionatore cubico separabile (B-spline sui coefficienti o Keys sui dati): f(x, y, z) in coordinate di voxel
function cubico(c, W, H, N, pesi) {
  const WH = W * H, wx = new Float64Array(4), wy = new Float64Array(4), wz = new Float64Array(4);
  const ix = new Int32Array(4), iy = new Int32Array(4), iz = new Int32Array(4);
  return (x, y, z) => {
    const x0 = Math.floor(x), y0 = Math.floor(y), z0 = Math.floor(z);
    pesi(x - x0, wx); pesi(y - y0, wy);
    for (let k = 0; k < 4; k++) { ix[k] = specchio(x0 - 1 + k, W); iy[k] = specchio(y0 - 1 + k, H) * W; }
    if (N === 1) {
      let s = 0; for (let b = 0; b < 4; b++) { let r = 0; const o = iy[b]; for (let a = 0; a < 4; a++) r += wx[a] * c[o + ix[a]]; s += wy[b] * r; } return s;
    }
    pesi(z - z0, wz); for (let k = 0; k < 4; k++) iz[k] = specchio(z0 - 1 + k, N) * WH;
    let s = 0;
    for (let g = 0; g < 4; g++) {
      if (wz[g] === 0) continue;
      let sp = 0;
      for (let b = 0; b < 4; b++) { let r = 0; const o = iz[g] + iy[b]; for (let a = 0; a < 4; a++) r += wx[a] * c[o + ix[a]]; sp += wy[b] * r; }
      s += wz[g] * sp;
    }
    return s;
  };
}
function lineare(d, W, H, N) {
  const WH = W * H;
  return (x, y, z) => {
    const i0 = Math.min(W - 2, Math.max(0, x | 0)), j0 = Math.min(H - 2, Math.max(0, y | 0)), k0 = Math.min(Math.max(0, N - 2), Math.max(0, z | 0));
    const fx = x - i0, fy = y - j0, fz = N > 1 ? z - k0 : 0, b = k0 * WH + j0 * W + i0;
    const c00 = d[b] + (d[b + 1] - d[b]) * fx, c10 = d[b + W] + (d[b + W + 1] - d[b + W]) * fx, s = c00 + (c10 - c00) * fy;
    if (N < 2 || fz === 0) return s;
    const e = b + WH, c01 = d[e] + (d[e + 1] - d[e]) * fx, c11 = d[e + W] + (d[e + W + 1] - d[e + W]) * fx;
    return s + (c01 + (c11 - c01) * fy - s) * fz;
  };
}

// interpolatore di un volume { W, H, N, dati }: i coefficienti B-spline si calcolano una volta e restano sul volume.
// Restituisce { f(x,y,z), metodo } con metodo = quello usato davvero ('cubica' può diventare 'keys' se manca memoria).
export function interpolatore(vol, modo = 'lineare') {
  const { W, H, N, dati } = vol;
  if (modo === 'cubica' && W * H * N <= MAX_VOXEL_BS) {
    if (!vol._coefBS) Object.defineProperty(vol, '_coefBS', { value: coefficientiBspline(dati, W, H, N), configurable: true, enumerable: false });
    return { f: cubico(vol._coefBS, W, H, N, pesiB3), metodo: 'cubica' };
  }
  if (modo === 'cubica' || modo === 'keys') return { f: cubico(dati, W, H, N, pesiKeys), metodo: 'keys' };
  return { f: lineare(dati, W, H, N), metodo: 'lineare' };
}

// fetta campionata su una griglia regolare: punto (x, y) dell'immagine → voxel q0 + x·dx + y·dy (coordinate di voxel).
// Fuori dal volume: «fuori». Per i volumi interi (Int16) i nuclei cubici possono superare i valori originali vicino ai
// bordi netti (piccolo rimbalzo): è il comportamento atteso, non si taglia.
export function fettaRegolare(vol, q0, dx, dy, cols, rows, fuori, modo = 'lineare') {
  const { f, metodo } = interpolatore(vol, modo), { W, H, N } = vol, pix = new Float32Array(cols * rows);
  for (let y = 0; y < rows; y++) {
    let i = q0[0] + y * dy[0], j = q0[1] + y * dy[1], k = q0[2] + y * dy[2];
    for (let x = 0, w = y * cols; x < cols; x++, w++, i += dx[0], j += dx[1], k += dx[2])
      pix[w] = i < 0 || j < 0 || k < 0 || i > W - 1 || j > H - 1 || k > N - 1 ? fuori : f(i, j, k);
  }
  return { pix, metodo };
}
// coordinate di voxel di un punto del paziente (stesse coordinate di vol.origine e vol.assi)
export function aVoxel(vol, q) {
  const e = [q[0] - vol.origine[0], q[1] - vol.origine[1], q[2] - vol.origine[2]], A = vol.assi, sp = vol.sp;
  return [0, 1, 2].map((a) => (e[0] * A[a][0] + e[1] * A[a][1] + e[2] * A[a][2]) / sp[a]);
}
export const NOMI_METODO = { lineare: 'trilineare', cubica: 'B-spline cubica', keys: 'cubica di Keys' };
