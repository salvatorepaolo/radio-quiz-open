// «Coronarie in evidenza» (web/coronarie-3d.js) su un fantoccio: aorta, una coronaria con una placca calcifica, tessuto
import { test } from 'node:test';
import assert from 'node:assert/strict';
const { componi } = await import(new URL('../web/coronarie-3d.js', import.meta.url).href);
const W = 100, H = 100, N = 90, sp = [0.8, 0.8, 0.8], ax = 40, ay = 40;
const linea = (k) => [ax + 17 + (70 - k) * 0.35, ay + 4];   // la coronaria nasce dal bordo dell'aorta (strato 70) e scende
function fantoccio(su = 1) {
  const dati = new Int16Array(W * H * N).fill(40), m = new Uint8Array(W * H * N), Z = (k) => (su > 0 ? k : N - 1 - k), P = (i, j, k) => (Z(k) * H + j) * W + i;
  for (let k = 0; k < N; k++) for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
    const p = P(i, j, k); if (k > 40 && Math.hypot(i - ax, j - ay) < 16) dati[p] = 400;                        // aorta, raggio 12,8 mm
    if (k <= 40 && Math.hypot(i - ax, j - ay) < 34) dati[p] = 400;                                              // «ventricolo» molto più largo
    const [x, y] = linea(k), r = Math.hypot(i - x, j - y); if (k > 12 && k <= 70 && r < 2.6) { dati[p] = 400; m[p] = 1; }
    if (k >= 50 && k <= 54 && Math.hypot(i - x - 2, j - y) < 1.8) dati[p] = 1100; }
  return { vol: { W, H, N, dati, sp, assi: [[1, 0, 0], [0, 1, 0], [0, 0, su]], origine: [0, 0, 0] }, m };
}
for (const su of [1, -1]) test(`strati ${su > 0 ? 'dai piedi alla testa' : 'dalla testa ai piedi'}: aorta trovata, calcio bianco al suo posto, vaso rosso e pieno`, () => {
  const { vol, m } = fantoccio(su), r = componi(vol, m); assert.equal(r.motivo, undefined);
  assert.equal(r.info.aorta, true); assert.ok(Math.abs(r.info.lume - 400) < 15); assert.ok(r.info.sogliaCalcio >= 400 && r.info.sogliaCalcio < 700);
  assert.ok(r.info.calcio > 10 && r.info.calcio < 60, `calcio ${r.info.calcio} mm³`);
  const [w, h, n] = r.dim; assert.equal(r.rgba.length, w * h * n * 4);
  const col = (i, j, k) => { const z = su > 0 ? k : N - 1 - k, q = [i, j, z].map((v, a) => Math.round((v * sp[a] - (r.origine[a] * (a === 2 ? su : 1))) / r.sp[a])); const p = ((q[2] * h + q[1]) * w + q[0]) * 4; return [...r.rgba.subarray(p, p + 4)]; };
  const vaso = col(Math.round(linea(30)[0]), Math.round(linea(30)[1]), 30); assert.ok(vaso[3] > 200 && vaso[0] > 170 && vaso[1] < 90, 'vaso ' + vaso);
  const cal = col(Math.round(linea(52)[0] + 2), Math.round(linea(52)[1]), 52); assert.ok(cal[3] > 200 && Math.min(cal[0], cal[1], cal[2]) > 220, 'calcio ' + cal);
  const vent = col(ax - 25, ay, 25); assert.ok(vent[3] < 60, 'il ventricolo resta un velo ' + vent);
});
test('senza coronarie o senza contrasto: motivo, nessun errore', () => {
  const { vol, m } = fantoccio(); assert.match(componi(vol, new Uint8Array(m.length)).motivo, /non segmentate/);
  assert.match(componi({ ...vol, dati: new Int16Array(vol.dati.length).fill(40) }, m).motivo, /poco contrasto/);
});
test('cuore pieno: superficie rossa e piena, grasso e pericardio tolti, coronaria dorata in vista', () => {
  const w = 110, sp1 = [0.8, 0.8, 0.8], dati = new Int16Array(w ** 3).fill(-90), m = new Uint8Array(w ** 3), P = (i, j, k) => (k * w + j) * w + i, c = 55;   // tutto grasso
  for (let k = 0; k < w; k++) for (let j = 0; j < w; j++) for (let i = 0; i < w; i++) { const r = Math.hypot(i - c, j - c, k - c), p = P(i, j, k);
    if (r < 30) dati[p] = 100;                                                // muscolo, raggio 24 mm
    if (r >= 38 && r < 39.2) dati[p] = 30;                                    // pericardio: velo di 1 mm staccato, fuori dal grasso
    if (k > 35 && k < 75 && Math.hypot(i - c - 33, j - c) < 2.4) { dati[p] = 420; m[p] = 1; } }   // coronaria nel grasso
  const g = 3, n = 30, cuore = { dim: [n, n, n], sp: [g, g, g], origine: [87, 87, 0], assi: [[-1, 0, 0], [0, -1, 0], [0, 0, 1]], dati: new Uint8Array(n ** 3) };   // assi della rete diversi da quelli della TC
  for (let k = 0; k < n; k++) for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) if (Math.hypot(87 - i * g - c * 0.8, 87 - j * g - c * 0.8, k * g - c * 0.8) < 34) cuore.dati[(k * n + j) * n + i] = 1;   // la rete prende anche il grasso
  const r = componi({ W: w, H: w, N: w, dati, sp: sp1, assi: [[1, 0, 0], [0, 1, 0], [0, 0, 1]], origine: [0, 0, 0] }, m, { cuore }); assert.equal(r.motivo, undefined);
  const [W1, H1] = r.dim, col = (i, j, k) => { const q = [i, j, k].map((v, a) => Math.round((v * 0.8 - r.origine[a]) / r.sp[a])); const p = ((q[2] * H1 + q[1]) * W1 + q[0]) * 4; return [...r.rgba.subarray(p, p + 4)]; };
  const mus = col(c - 20, c, c); assert.ok(mus[3] > 230 && mus[0] > 120 && mus[1] < 60, 'muscolo ' + mus);
  assert.ok(col(c - 34, c, c)[3] < 40, 'grasso ' + col(c - 34, c, c)); assert.ok(col(c, c - 38, c)[3] < 90, 'pericardio ' + col(c, c - 38, c));
  const v = col(c + 33, c, c); assert.ok(v[3] > 200 && v[0] > 200 && v[1] > 130 && v[2] < 90, 'coronaria ' + v);
});
