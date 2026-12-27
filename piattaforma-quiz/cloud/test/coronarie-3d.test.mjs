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
