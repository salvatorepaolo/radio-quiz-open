// SPDX-License-Identifier: EUPL-1.2
// Endoscopia virtuale del naso su qualsiasi TC (23/12/2026): calcoli senza interfaccia, usati da endoscopia-worker.js e dai test.
// Griglia regolare g = { v: Float32Array (HU), dim: [nx, ny, nz], s: passo in mm }; i punti sono in mm dall'angolo della griglia.
export const SOGLIE = [-450, -350, -250];     // aria/mucosa: si sale solo se il passaggio non si trova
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
export function calcola({ v, dim, s, a, b, fronte = null }) {
  const m = sfoca(v, dim), [nx, ny] = dim; let motivo = 'chiuso', d = null;
  for (const soglia of SOGLIE) {
    d = distanza(m, dim, s, soglia); const lib = fronte ? d.slice() : d;   // lib: aria dove si può passare
    if (fronte) for (let q = 0; q < lib.length; q++) if ((Math.floor(q / nx) % ny) * s < fronte[Math.floor(q / (nx * ny)) * nx + q % nx]) lib[q] = 0;
    // dal davanti al dietro (naso): sotto la narice c'è l'aria davanti al labbro, da cui si rientrerebbe dall'altro lato
    if (fronte && b[1] - a[1] > Math.abs(b[2] - a[2])) { const zm = Math.floor((a[2] - 3) / s), ym = Math.min(ny, Math.ceil((a[1] + 6) / s)); for (let k = 0; k < Math.min(zm, dim[2]); k++) for (let j = 0; j < ym; j++) lib.fill(0, (k * ny + j) * nx, (k * ny + j + 1) * nx); }
    const i = aggancia(lib, dim, s, a), f = aggancia(lib, dim, s, b);
    if (i < 0 || f < 0) { motivo = i < 0 ? 'inizio' : 'fine'; continue; } motivo = 'chiuso';
    const P = percorso(lib, dim, s, i, f); if (!P || P.length < 4) continue;
    const via = liscia(P, d, dim, s); let minimo = 99; for (const p of via) minimo = Math.min(minimo, leggi(d, dim, s, p) ?? 99);
    return { ok: true, via, soglia, minimo, v: m, d };
  }
  return { ok: false, motivo };
}
// volume per la scheda grafica: rosso = densità (-1024…876 HU), verde = distanza dalla parete (fino a 12,75 mm)
export const codificaHU = (h) => (h + 1024) / 1900;
export function perGrafica(v, d) { const o = new Uint8Array(v.length * 2); for (let i = 0; i < v.length; i++) { o[2 * i] = Math.max(0, Math.min(255, codificaHU(v[i]) * 255)); o[2 * i + 1] = Math.min(255, d[i] * 20); } return o; }
// volume attorno ai due punti, sugli assi del paziente (x verso sinistra, y verso dietro, z verso l'alto)
export function ritaglia(leggi, a, b, passo = 0.5) {
  const c = a.map((x, k) => (x + b[k]) / 2), M0 = [22, 20, 28], M1 = [22, 22, 28], lo = [0, 0, 0], hi = [0, 0, 0];
  for (let k = 0; k < 3; k++) { const fino = (v, d) => { let t = c[k]; const w = [...c]; while ((v - t) * d > 1) { w[k] = t + d; if (leggi(w) == null) break; t += d; } return t; }; lo[k] = fino(Math.min(a[k], b[k]) - M0[k], -1); hi[k] = fino(Math.max(a[k], b[k]) + M1[k], 1); }
  const s = Math.max(passo, ...hi.map((x, k) => (x - lo[k]) / 250)), dim = hi.map((x, k) => Math.max(4, Math.floor((x - lo[k]) / s) + 1)), [nx, ny, nz] = dim, v = new Float32Array(nx * ny * nz), w = [0, 0, 0];
  for (let k = 0, q = 0; k < nz; k++) { w[2] = lo[2] + k * s; for (let j = 0; j < ny; j++) { w[1] = lo[1] + j * s; for (let i = 0; i < nx; i++, q++) { w[0] = lo[0] + i * s; const h = leggi(w); v[q] = h == null ? 0 : h; } } }
  // aria esterna: per ogni colonna, venendo dal davanti del volume, dove comincia il viso
  let y0 = lo[1]; while (leggi([c[0], y0 - 2, c[2]]) != null) y0 -= 2;
  const fronte = new Float32Array(nx * nz);
  for (let k = 0; k < nz; k += 2) for (let i = 0; i < nx; i += 2) { let y = y0; while (y < hi[1]) { const h = leggi([lo[0] + i * s, y, lo[2] + k * s]); if (h != null && h > -450) break; y += 1; }
    const f = Math.max(0, y - lo[1]); for (const kk of [k, k + 1]) for (const ii of [i, i + 1]) if (kk < nz && ii < nx) fronte[kk * nx + ii] = f; }
  return { v, dim, s, lo, fronte, a: a.map((x, k) => x - lo[k]), b: b.map((x, k) => x - lo[k]) };
}
