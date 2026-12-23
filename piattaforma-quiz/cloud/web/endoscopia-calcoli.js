// SPDX-License-Identifier: EUPL-1.2
// Endoscopia virtuale del naso su qualsiasi TC (23/12/2026): calcoli senza interfaccia, usati da endoscopia-worker.js e dai test.
// Griglia regolare g = { v: Float32Array (HU), dim: [nx, ny, nz], s: passo in mm }; i punti sono in mm dall'angolo della griglia.
// tipi di lume. soglie: aria/parete, si sale solo se il passaggio non si trova (nelle vie aeree più basse, perché attorno c'è il
// polmone, a circa -850 HU); m0/m1: margine in mm del riquadro prima e dopo i punti (x, y, z); K, Q: scala delle distanze e luce;
// avanti: mm di percorso guardati dalla camera
export const TIPI = {
  naso: { soglie: [-450, -350, -250], m0: [22, 20, 28], m1: [22, 22, 28], K: 1, Q: 420, avanti: 11 },
  aereo: { soglie: [-900, -870, -830], m0: [25, 25, 30], m1: [25, 25, 30], K: 1.5, Q: 1100, avanti: 14 },
  cavo: { soglie: [-700, -550, -400], m0: [50, 50, 50], m1: [50, 50, 50], K: 4, Q: 5000, avanti: 22 },
};
export function sfoca(v, [nx, ny, nz], sigma = 0.6) {
  const r = 2, K = []; let t = 0; for (let q = -r; q <= r; q++) { K.push(Math.exp(-(q * q) / (2 * sigma * sigma))); t += K.at(-1); }
  const asse = (a, n, passo) => { const o = new Float32Array(a.length); for (let p = 0; p < a.length; p++) { const c = Math.floor(p / passo) % n; let x = 0; for (let q = -r; q <= r; q++) { const e = c + q < 0 ? 0 : c + q >= n ? n - 1 : c + q; x += K[q + r] * a[p + (e - c) * passo]; } o[p] = x / t; } return o; };
  return asse(asse(asse(v, nx, 1), ny, nx), nz, nx * ny);
}
// distanza euclidea (mm) di ogni voxel d'aria dal voxel di tessuto più vicino (Felzenszwalb e Huttenlocher, un asse alla volta)
export function distanza(v, [nx, ny, nz], s, soglia) {
  const INF = 1e12, d = new Float64Array(v.length); for (let i = 0; i < v.length; i++) d[i] = v[i] < soglia ? INF : 0;
  const m = Math.max(nx, ny, nz), f = new Float64Array(m), w = new Int32Array(m), z = new Float64Array(m + 1);
  const riga = (o, passo, n) => {
    for (let q = 0; q < n; q++) f[q] = d[o + q * passo];
    let k = 0; w[0] = 0; z[0] = -INF; z[1] = INF;
    for (let q = 1; q < n; q++) { let x; for (;;) { x = ((f[q] + q * q) - (f[w[k]] + w[k] * w[k])) / (2 * q - 2 * w[k]); if (x <= z[k] && k > 0) k--; else break; } if (x <= z[k]) { w[k] = q; z[k + 1] = INF; } else { k++; w[k] = q; z[k] = x; z[k + 1] = INF; } }
    k = 0; for (let q = 0; q < n; q++) { while (z[k + 1] < q) k++; d[o + q * passo] = (q - w[k]) ** 2 + f[w[k]]; }
  };
  for (let k = 0; k < nz; k++) for (let j = 0; j < ny; j++) riga((k * ny + j) * nx, 1, nx);
  for (let k = 0; k < nz; k++) for (let i = 0; i < nx; i++) riga(k * ny * nx + i, nx, ny);
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) riga(j * nx + i, nx * ny, nz);
  const o = new Float32Array(v.length); for (let i = 0; i < o.length; i++) o[i] = Math.min(60, Math.sqrt(d[i])) * s; return o;
}
// voxel d'aria più adatto vicino al punto cliccato: largo e non lontano (entro 5 mm)
export function aggancia(dist, [nx, ny, nz], s, p, raggio = 5) {
  const c = p.map((x) => Math.round(x / s)), R = Math.ceil(raggio / s); let m = -1, mv = -1e9;
  for (let k = Math.max(0, c[2] - R); k <= Math.min(nz - 1, c[2] + R); k++) for (let j = Math.max(0, c[1] - R); j <= Math.min(ny - 1, c[1] + R); j++) for (let i = Math.max(0, c[0] - R); i <= Math.min(nx - 1, c[0] + R); i++) {
    const q = (k * ny + j) * nx + i, l = Math.hypot(i - c[0], j - c[1], k - c[2]) * s; if (l > raggio || !(dist[q] > 0)) continue;
    const x = Math.min(dist[q], 3) - l * 0.6; if (x > mv) { mv = x; m = q; } }
  return m;
}
// percorso nell'aria che tiene la camera lontana dalle pareti (Dijkstra; costo alto dove il lume è stretto)
export function percorso(dist, [nx, ny, nz], s, a, b) {
  const N = dist.length, costo = new Float32Array(N).fill(Infinity), da = new Int32Array(N).fill(-1), fatto = new Uint8Array(N), VX = [];
  for (let k = -1; k <= 1; k++) for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) if (i || j || k) VX.push([i, j, k, (k * ny + j) * nx + i, Math.hypot(i, j, k) * s]);
  let hk = new Float64Array(1 << 16), hv = new Int32Array(1 << 16), n = 0;
  const su = (k, v) => { if (n === hk.length) { const x = new Float64Array(n * 2), y = new Int32Array(n * 2); x.set(hk); y.set(hv); hk = x; hv = y; } let i = n++; while (i) { const p = (i - 1) >> 1; if (hk[p] <= k) break; hk[i] = hk[p]; hv[i] = hv[p]; i = p; } hk[i] = k; hv[i] = v; };
  const giu = () => { const r = hv[0], k = hk[--n], v = hv[n]; let i = 0; for (;;) { let c = 2 * i + 1; if (c >= n) break; if (c + 1 < n && hk[c + 1] < hk[c]) c++; if (hk[c] >= k) break; hk[i] = hk[c]; hv[i] = hv[c]; i = c; } hk[i] = k; hv[i] = v; return r; };
  costo[a] = 0; su(0, a);
  for (;;) {
    if (!n) break; const u = giu(); if (fatto[u]) continue; fatto[u] = 1; if (u === b) break;
    const i = u % nx, j = Math.floor(u / nx) % ny, k = Math.floor(u / (nx * ny));
    for (const [di, dj, dk, o, l] of VX) { if (i + di < 0 || j + dj < 0 || k + dk < 0 || i + di >= nx || j + dj >= ny || k + dk >= nz) continue; const w = u + o; if (fatto[w] || !(dist[w] > 0)) continue;
      const r = Math.min(dist[w], 3), c = costo[u] + l * (1 + 6 / (r * r + 0.15)); if (c < costo[w]) { costo[w] = c; da[w] = u; su(c, w); } }
  }
  if (!fatto[b]) return null;
  const P = []; for (let q = b; q >= 0; q = da[q]) P.push([(q % nx) * s, (Math.floor(q / nx) % ny) * s, Math.floor(q / (nx * ny)) * s]);
  return P.reverse();
}
export const leggi = (v, [nx, ny, nz], s, p) => { const x = p[0] / s, y = p[1] / s, z = p[2] / s, i = Math.floor(x), j = Math.floor(y), k = Math.floor(z); if (i < 0 || j < 0 || k < 0 || i >= nx - 1 || j >= ny - 1 || k >= nz - 1) return null;
  let t = 0; for (let q = 0; q < 8; q++) { const a = q & 1, b = q >> 1 & 1, c = q >> 2; t += v[((k + c) * ny + j + b) * nx + i + a] * (a ? x - i : 1 - x + i) * (b ? y - j : 1 - y + j) * (c ? z - k : 1 - z + k); } return t; };
// punti ogni 0,5 mm, addolciti; dove la curva addolcita uscirebbe dal lume si torna verso il percorso di partenza
export function liscia(P, dist, dim, s, passo = 0.5) {
  const L = [0]; for (let i = 1; i < P.length; i++) L.push(L[i - 1] + Math.hypot(...P[i].map((x, k) => x - P[i - 1][k])));
  const n = Math.max(2, Math.round(L.at(-1) / passo) + 1), R = []; let j = 0;
  for (let i = 0; i < n; i++) { const t = L.at(-1) * i / (n - 1); while (j < L.length - 2 && L[j + 1] < t) j++; const f = (t - L[j]) / ((L[j + 1] - L[j]) || 1); R.push(P[j].map((x, k) => x + (P[j + 1][k] - x) * f)); }
  const W = 10, o = R.map((_, i) => { const c = [0, 0, 0]; let t = 0; const w = Math.min(W, i, n - 1 - i); for (let q = -w; q <= w; q++) { const g = Math.exp(-(q * q) / 32); t += g; for (let k = 0; k < 3; k++) c[k] += g * R[i + q][k]; } return c.map((x) => x / t); });
  return o.map((p, i) => { for (const f of [1, 0.6, 0.3, 0]) { const q = p.map((x, k) => R[i][k] + (x - R[i][k]) * f); if ((leggi(dist, dim, s, q) ?? 0) > Math.min(0.5, 0.7 * (leggi(dist, dim, s, R[i]) ?? 0)) || !f) return q; } });
}
// tutto insieme: { ok, via, soglia, minimo } oppure { ok: false, motivo: 'inizio' | 'fine' | 'chiuso' }
// fronte (facoltativo): per ogni colonna x,z la profondità y in mm fino a cui, venendo da davanti, c'è solo aria esterna. Senza,
// il percorso potrebbe uscire da una narice e rientrare dall'altra, che è più larga.
export function calcola({ v, dim, s, a, b, punti = [a, b], tipo = 'naso', fronte = null }) {
  a = punti[0]; b = punti.at(-1);
  const m = sfoca(v, dim), [nx, ny] = dim; let motivo = 'chiuso', d = null;
  for (const soglia of TIPI[tipo].soglie) {
    d = distanza(m, dim, s, soglia); const lib = fronte ? d.slice() : d;   // lib: aria dove si può passare
    if (fronte) for (let q = 0; q < lib.length; q++) if ((Math.floor(q / nx) % ny) * s < fronte[Math.floor(q / (nx * ny)) * nx + q % nx]) lib[q] = 0;
    // dal davanti al dietro (naso): sotto la narice c'è l'aria davanti al labbro, da cui si rientrerebbe dall'altro lato
    if (fronte && b[1] - a[1] > Math.abs(b[2] - a[2])) { const zm = Math.floor((a[2] - 3) / s), ym = Math.min(ny, Math.ceil((a[1] + 6) / s)); for (let k = 0; k < Math.min(zm, dim[2]); k++) for (let j = 0; j < ym; j++) lib.fill(0, (k * ny + j) * nx, (k * ny + j + 1) * nx); }
    const nodi = punti.map((p) => aggancia(lib, dim, s, p, tipo === 'cavo' ? 8 : 5)), i = nodi[0], f = nodi.at(-1);
    if (nodi.some((q) => q < 0)) { motivo = i < 0 ? 'inizio' : 'fine'; continue; } motivo = 'chiuso';
    let P = []; for (let q = 1; q < nodi.length && P; q++) { const t = nodi[q] === nodi[q - 1] ? [] : percorso(lib, dim, s, nodi[q - 1], nodi[q]); P = t && P.concat(P.length ? t.slice(1) : t); } if (!P || P.length < 4) continue;
    const via = liscia(P, d, dim, s); let minimo = 99; for (const p of via) minimo = Math.min(minimo, leggi(d, dim, s, p) ?? 99);
    return { ok: true, via, soglia, minimo, v: m, d };
  }
  return { ok: false, motivo };
}
// volume per la scheda grafica: rosso = densità (-1024…876 HU), verde = distanza dalla parete (fino a 12,75 mm × K)
export const codificaHU = (h) => (h + 1024) / 1900;
export function perGrafica(v, d, K = 1) { const o = new Uint8Array(v.length * 2); for (let i = 0; i < v.length; i++) { o[2 * i] = Math.max(0, Math.min(255, codificaHU(v[i]) * 255)); o[2 * i + 1] = Math.min(255, d[i] * 20 / K); } return o; }
// riquadro attorno a una lista di punti, sugli assi del paziente (x verso sinistra, y verso dietro, z verso l'alto), dentro l'esame
export function riquadro(leggi, punti, m0, m1) {
  const lo = [0, 0, 0], hi = [0, 0, 0], c = punti[punti.length >> 1];
  for (let k = 0; k < 3; k++) { const v = punti.map((p) => p[k]), fino = (x, d) => { let t = c[k]; const w = [...c]; while ((x - t) * d > 1) { w[k] = t + d; if (leggi(w) == null) break; t += d; } return t; }; lo[k] = fino(Math.min(...v) - m0[k], -1); hi[k] = fino(Math.max(...v) + m1[k], 1); }
  return { lo, hi };
}
// campiona il riquadro a passo regolare, al massimo circa «tetto» punti e 250 per lato; lascia respirare la pagina ogni tanto
export async function campiona(leggi, { lo, hi }, tetto = 5e6, fermo = () => false) {
  const l = hi.map((x, k) => x - lo[k]), s = Math.max(0.5, Math.cbrt(l[0] * l[1] * l[2] / tetto), ...l.map((x) => x / 250)), dim = l.map((x) => Math.max(4, Math.floor(x / s) + 1)), [nx, ny, nz] = dim, v = new Float32Array(nx * ny * nz), w = [0, 0, 0];
  let t = performance.now();
  for (let k = 0, q = 0; k < nz; k++) { w[2] = lo[2] + k * s; for (let j = 0; j < ny; j++) { w[1] = lo[1] + j * s; for (let i = 0; i < nx; i++, q++) { w[0] = lo[0] + i * s; const h = leggi(w); v[q] = h == null ? 0 : h; } }
    if (performance.now() - t > 24) { await new Promise((r) => setTimeout(r)); t = performance.now(); if (fermo()) return null; } }
  return { v, dim, s, lo };
}
// aria esterna davanti al viso: per ogni colonna x,z del volume, a che profondità (mm) comincia il viso
export function davanti(leggi, { dim, s, lo }, c) {
  const [nx, , nz] = dim, yf = lo[1] + dim[1] * s, f = new Float32Array(nx * nz); let y0 = lo[1]; while (leggi([c[0], y0 - 2, c[2]]) != null) y0 -= 2;
  for (let k = 0; k < nz; k += 2) for (let i = 0; i < nx; i += 2) { let y = y0; while (y < yf) { const h = leggi([lo[0] + i * s, y, lo[2] + k * s]); if (h != null && h > -450) break; y += 1; }
    for (const kk of [k, k + 1]) for (const ii of [i, i + 1]) if (kk < nz && ii < nx) f[kk * nx + ii] = Math.max(0, y - lo[1]); }
  return f;
}
// percorsi lunghi (colon, stomaco): il disegno usa blocchi più fini, uno ogni «lungo» mm; qui quali punti del percorso copre ognuno
export function blocchi(via, lungo = 60, passo = 0.5) { const n = Math.max(1, Math.round((via.length - 1) * passo / lungo)), q = (via.length - 1) / n; return Array.from({ length: n }, (_, i) => [Math.round(i * q), Math.round((i + 1) * q)]); }
