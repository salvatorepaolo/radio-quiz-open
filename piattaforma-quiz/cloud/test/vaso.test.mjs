// Analisi del vaso (web/vaso.js): vesselness di Frangi, linea centrale con il fast marching, bordo a metà altezza.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
const WEB = path.join(path.dirname(fileURLToPath(import.meta.url)), '../web');
const V = await import(pathToFileURL(path.join(WEB, 'vaso.js')).href);

// vaso curvo (arco 3D con raggio di curvatura 25 mm, lume di 3 mm, 350 HU su 40 HU, rumore ±20 HU)
const W = 90, H = 90, N = 40, sp = [0.8, 0.8, 1.0], RL = 3;
const centro = (t) => [36 + 25 * Math.cos(t), 36 + 25 * Math.sin(t), 20 + 6 * Math.sin(2 * t)];
const LINEA = Array.from({ length: 1600 }, (_, i) => centro(i * Math.PI / 1599));
const distanza = (p) => { let m = Infinity; for (const c of LINEA) m = Math.min(m, Math.hypot(p[0] - c[0], p[1] - c[1], p[2] - c[2])); return m; };
let seme = 7; const rnd = () => { seme = (seme * 1103515245 + 12345) % 2147483648; return seme / 2147483648; };
const dati = new Float32Array(W * H * N);
for (let k = 0; k < N; k++) for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
  const d = distanza([i * sp[0], j * sp[1], k * sp[2]]);
  dati[(k * H + j) * W + i] = 40 + 310 / (1 + Math.exp((d - RL) / 0.4)) + (rnd() - 0.5) * 40;
}
const box = { W, H, N, dati, sp };
const vox = (mm) => mm.map((x, a) => Math.round(x / sp[a]));
const VS = V.frangi(box, { scale: [1.5, 2.5, 4] });

test('autovalori: matrice diagonale e matrice qualsiasi (traccia e determinante)', () => {
  assert.deepEqual(V.autovalori(-3, 1, 2, 0, 0, 0), [1, 2, -3]);
  const l = V.autovalori(2, -1, 4, 0.5, -1, 0.3), tr = l[0] + l[1] + l[2], det = l[0] * l[1] * l[2];
  assert.ok(Math.abs(tr - 5) < 1e-9);
  const D = 2 * (-1 * 4 - 0.09) - 0.5 * (0.5 * 4 - 0.3 * -1) + -1 * (0.5 * 0.3 - -1 * -1);
  assert.ok(Math.abs(det - D) < 1e-9);
});
test('Frangi: massimo al centro del vaso, quasi zero fuori', () => {
  const c = centro(1.2), dir = [Math.cos(1.2), Math.sin(1.2), 0], val = (d) => { const q = vox([c[0] + dir[0] * d, c[1] + dir[1] * d, c[2]]); return VS[(q[2] * H + q[1]) * W + q[0]]; };
  assert.ok(val(0) > 0.8, `centro ${val(0)}`);
  assert.ok(val(8) < 0.1, `fuori ${val(8)}`);
});
test('linea centrale nel vaso curvo: in media entro mezzo millimetro dal centro vero', () => {
  const a = V.aggancia(box, VS, vox(centro(0.05).map((x, i) => x + (i === 0 ? 2 : 0)))), b = V.aggancia(box, VS, vox(centro(Math.PI - 0.05)));
  const via = V.percorsoMinimo(box, VS, a, b);
  assert.ok(via && via.length > 50);
  let s = 0, mx = 0; for (const p of via) { const d = distanza(p.map((x, i) => x * sp[i])); s += d; mx = Math.max(mx, d); }
  console.log(`distanza dalla linea vera: media ${(s / via.length).toFixed(2)} mm, massima ${mx.toFixed(2)} mm (voxel di 0,8 mm)`);
  assert.ok(s / via.length < 0.55, `media ${s / via.length}`);
  assert.ok(mx < 1.2, `massima ${mx}`);
});
test('fast marching: tempi d\'arrivo = distanza con velocità 1 (voxel anisotropi)', () => {
  const b = { W: 30, H: 30, N: 10, sp: [1, 1, 2] }, F = new Float32Array(9000).fill(1);
  const T = V.marciaVeloce(b, F, (5 * 30 + 15) * 30 + 15);
  const t = (i, j, k) => T[(k * 30 + j) * 30 + i];
  assert.ok(Math.abs(t(25, 15, 5) - 10) < 0.01);
  assert.ok(Math.abs(t(15, 15, 9) - 8) < 0.01);
  assert.ok(Math.abs(t(25, 25, 5) - Math.hypot(10, 10)) < 1.2);   // primo ordine: un po' più lungo in diagonale
});
test('bordo FWHM: raggio giusto anche con il tessuto attorno a 40 HU, non con la soglia fissa', () => {
  const r = 3, prof = []; for (let d = 0; d <= 10; d += 0.1) prof.push(40 + 310 / (1 + Math.exp((d - r) / 0.5)));
  assert.ok(Math.abs(V.bordoFWHM(prof, 0.1, prof[0], 40) - r) < 0.05);
  assert.ok(Math.abs(V.bordoFWHM(prof, 0.1, prof[0], 0) - r) > 0.05);   // fondo sbagliato → raggio sbagliato
  assert.equal(V.bordoFWHM([100, 100, 100], 1, 100, 0), null);
});

// 26/12: nei vasi piccoli e rumorosi la discesa si inceppava e la linea saltava dritta alla sorgente, fuori dal vaso
test('vaso sottile e tortuoso: la linea non salta e resta nel lume', () => {
  let q0 = 1; const casuale = () => { q0 = (q0 * 1103515245 + 12345) % 2147483648; return q0 / 2147483648; };
  const w = 90, h = 60, n = 60, s = [0.7, 0.7, 0.5], cen = (x) => [x, 21 + 5 * Math.sin(x / 5), 15 + 4 * Math.cos(x / 6)], R = 0.7, d = new Float32Array(w * h * n);
  for (let k = 0; k < n; k++) for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    const p = [i * s[0], j * s[1], k * s[2]]; let m = Infinity; for (let x = p[0] - 4; x <= p[0] + 4; x += 0.4) { const c = cen(x); m = Math.min(m, Math.hypot(p[0] - c[0], p[1] - c[1], p[2] - c[2])); }
    d[(k * h + j) * w + i] = 400 / (1 + Math.exp((m - R) / 0.3)) + (casuale() - 0.5) * 300;
  }
  const b = { W: w, H: h, N: n, dati: d, sp: s }, F = V.frangi(b, { scale: [0.8, 1.2, 1.8] }), v = (x) => cen(x).map((c, q) => Math.round(c / s[q]));
  const via = V.percorsoMinimo(b, F, v(6), v(55)); assert.ok(via);
  const mm = via.map((p) => p.map((c, q) => c * s[q]));
  let salto = 0, fuori = 0; mm.forEach((p, i) => { if (i) salto = Math.max(salto, Math.hypot(...p.map((c, q) => c - mm[i - 1][q]))); let m = Infinity; for (let x = p[0] - 4; x <= p[0] + 4; x += 0.2) { const c = cen(x); m = Math.min(m, Math.hypot(p[0] - c[0], p[1] - c[1], p[2] - c[2])); } if (m > 1.5) fuori++; });
  assert.ok(salto < 2, `salto di ${salto.toFixed(1)} mm`); assert.ok(fuori / mm.length < 0.05, `${fuori} punti su ${mm.length} fuori dal lume`);
  assert.ok(mm.length < 1500, `${mm.length} punti: discesa inceppata`);
});
