// Coregistrazione deformabile (web/registra.js): fantoccio addominale con un movimento simile al respiro.
// L'errore è la distanza tra il punto trovato e quello vero (mm), dentro il corpo.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
const WEB = path.join(path.dirname(fileURLToPath(import.meta.url)), '../web');
const R = await import(pathToFileURL(path.join(WEB, 'registra.js')).href);

// trama casuale liscia (somma di onde con direzioni e frequenze casuali, non periodica): come il parenchima
let seme = 12345; const rnd = () => { seme = (seme * 1103515245 + 12345) % 2147483648; return seme / 2147483648; };
const ONDE = Array.from({ length: 40 }, () => { const th = rnd() * 6.283, ph = rnd() * 3.14, f = 0.15 + rnd() * 0.35; return [f * Math.sin(ph) * Math.cos(th), f * Math.sin(ph) * Math.sin(th), f * Math.cos(ph), rnd() * 6.283]; });
const trama = (x, y, z) => { let s = 0; for (const [a, b, c, d] of ONDE) s += Math.sin(a * x + b * y + c * z + d); return 8 * s; };
const fantoccio = (x, y, z) => {
  const e = (cx, cy, cz, rx, ry, rz) => ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 + ((z - cz) / rz) ** 2;
  let v = -1000;
  if (e(0, 0, 0, 60, 45, 70) < 1) v = 40;                     // corpo
  if (e(-20, -5, 10, 18, 15, 25) < 1) v = 60;                 // fegato
  if (e(25, 10, -5, 10, 12, 15) < 1) v = 150;                 // rene
  if (e(0, 25, 0, 6, 6, 80) < 1) v = 400;                     // colonna
  if (v > -500 && e(0, 0, 0, 50, 36, 60) > 1) v = -100;       // grasso sottocutaneo
  for (const [cx, cy] of [[-25, -10], [-12, 0], [-22, 5], [8, -8]]) if (((x - cx) / 3) ** 2 + ((y - cy) / 3) ** 2 < 1 && Math.abs(z) < 60) v = 180;   // vasi
  return v + (v > -500 ? trama(x, y, z) : 0);
};
const W = 96, H = 96, N = 64, sp = [1.5, 1.5, 2.5];
const volume = (fn) => { const d = new Float32Array(W * H * N); for (let k = 0; k < N; k++) for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) d[k * W * H + j * W + i] = fn(i * sp[0] - 72, j * sp[1] - 72, k * sp[2] - 80);
  return { W, H, N, dati: d, assi: [[1, 0, 0], [0, 1, 0], [0, 0, 1]], sp, origine: [-72, -72, -80] }; };
// respiro: la parte alta scende fino a 8 mm (sigmoide in z), il diametro antero-posteriore cresce del 3%
const g = (x, y, z) => [x, y * 1.03, z + 8 / (1 + Math.exp(-(z + 10) / 8))];
const I = { R: [1, 0, 0, 0, 1, 0, 0, 0, 1], t: [0, 0, 0] };
const errore = (T) => { let s = 0, n = 0;
  for (let q = 0; q < 4000; q++) { const x = [-50 + ((q * 0.618) % 1) * 100, -40 + ((q * 0.7548) % 1) * 80, -55 + ((q * 0.5698) % 1) * 110];
    if ((x[0] / 55) ** 2 + (x[1] / 40) ** 2 + (x[2] / 65) ** 2 > 1) continue; const y = T(x), gx = g(...y); s += Math.hypot(gx[0] - x[0], gx[1] - x[1], gx[2] - x[2]); n++; }
  return s / n; };

test('TC con il respiro: l\'affine riduce l\'errore, la deformabile lo porta sotto il millimetro', async () => {
  const vF = volume(fantoccio), vM = volume((x, y, z) => fantoccio(...g(x, y, z)));
  const e0 = errore((x) => x);
  const ra = await R.registra(vF, vM, I, I, { deformabile: false }), ea = errore((x) => R.applicaRegistrazione(ra, x));
  const rd = await R.registra(vF, vM, I, I, { deformabile: true }), ed = errore((x) => R.applicaRegistrazione(rd, x));
  console.log(`errore medio: rigida ${e0.toFixed(2)} mm, affine ${ea.toFixed(2)} mm, deformabile ${ed.toFixed(2)} mm`);
  assert.ok(e0 > 4);
  assert.ok(ea < e0 / 2, `affine ${ea}`);
  assert.ok(ed < 1, `deformabile ${ed}`);
  assert.ok(rd.miFinale > rd.mi0);
});
test('due «apparecchi» diversi (intensità diverse, monotone): l\'informazione mutua allinea lo stesso', async () => {
  const mappa = (v) => (v < -500 ? 5 : 400 + 300 * Math.tanh((v - 60) / 80));
  const vF = volume(fantoccio), vM = volume((x, y, z) => mappa(fantoccio(...g(x, y, z))));
  const rd = await R.registra(vF, vM, I, I, { deformabile: true }), ed = errore((x) => R.applicaRegistrazione(rd, x));
  assert.ok(ed < 1.2, `deformabile multimodale ${ed}`);
});
test('ridotto: media a blocchi, origine al centro del primo blocco', () => {
  const v = { W: 4, H: 4, N: 2, dati: Float32Array.from({ length: 32 }, (_, i) => i), assi: [[1, 0, 0], [0, 1, 0], [0, 0, 1]], sp: [1, 1, 3], origine: [0, 0, 0] };
  const r = R.ridotto(v, 2);
  assert.deepEqual([r.W, r.H, r.N], [2, 2, 2]); assert.deepEqual(r.sp, [2, 2, 3]); assert.deepEqual(r.origine, [0.5, 0.5, 0]);
  assert.equal(r.dati[0], (0 + 1 + 4 + 5) / 4);
});
test('Nyúl: i percentili del precedente vanno su quelli dell\'attuale', () => {
  const a = Array.from({ length: 1000 }, (_, i) => i), b = a.map((v) => 3 * v + 100);
  const f = R.nyul(a, b);
  for (const v of [0, 250, 500, 999]) assert.ok(Math.abs(f(3 * v + 100) - v) < 2, `${v} → ${f(3 * v + 100)}`);
});
test('B-spline cubica: somma dei pesi = 1, derivata coerente', () => {
  for (const t of [-1.7, -0.3, 0, 0.4, 1.2]) {
    assert.ok(Math.abs([-4, -3, -2, -1, 0, 1, 2, 3, 4].reduce((s, k) => s + R.beta3(t - k), 0) - 1) < 1e-12);
    const h = 1e-5; assert.ok(Math.abs((R.beta3(t + h) - R.beta3(t - h)) / (2 * h) - R.dbeta3(t)) < 1e-6);
  }
});
