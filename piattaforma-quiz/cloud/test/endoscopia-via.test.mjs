// 23/12/2026: endoscopia del naso su qualsiasi TC (endoscopia-calcoli.js, endoscopia-via.js) su un naso sintetico: due fosse
// strette e curve separate dal setto, unite dietro nel rinofaringe, con l'aria esterna davanti al viso
import test from 'node:test';
import assert from 'node:assert/strict';
import { calcola, distanza, aggancia, perGrafica, riquadro, campiona, davanti, blocchi, TIPI } from '../web/endoscopia-calcoli.js';
const DIM = [100, 160, 100], S = 0.5;   // 50 × 80 × 50 mm
function naso({ chiusaDx = false, raggio = 1.6 } = {}) {
  const [nx, ny, nz] = DIM, v = new Float32Array(nx * ny * nz).fill(40);
  for (let k = 0; k < nz; k++) for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
    const x = i * S, y = j * S, z = k * S; let aria = y < 8 || (z < 12 && y < 14);   // davanti al viso e davanti al labbro
    if (y >= 6 && y < 60) for (const lato of [-1, 1]) { const cx = 25 + lato * 6, cz = 18 + 8 * Math.sin(Math.min(1, (y - 6) / 40) * Math.PI / 2), r = lato < 0 ? raggio * 0.7 : raggio; if (Math.hypot(x - cx, (z - cz) / 2) < r && !(chiusaDx && lato < 0 && y > 30 && y < 36)) aria = true; if (y < 14 && z > 9 && z < 19 && Math.abs(x - cx) < 1.5) aria = true; }
    if (Math.hypot(x - 25, y - 64, z - 26) < 9) aria = true;
    if (aria) v[(k * ny + j) * nx + i] = -1000; }
  return v;
}
const tri = (v) => (w) => { const [nx, ny, nz] = DIM, q = w.map((x) => x / S), f = q.map(Math.floor); if (f.some((x, k) => x < 0 || x >= DIM[k] - 1)) return null; let t = 0; for (let c = 0; c < 8; c++) { const d = [c & 1, c >> 1 & 1, c >> 2]; t += v[((f[2] + d[2]) * ny + f[1] + d[1]) * nx + f[0] + d[0]] * d.reduce((a, b, k) => a * (b ? q[k] - f[k] : 1 - q[k] + f[k]), 1); } return t; };
const prova = async (v, a, b) => { const l = tri(v), g = await campiona(l, riquadro(l, [a, b], TIPI.naso.m0, TIPI.naso.m1)); return { g, r: calcola({ ...g, punti: [a, b].map((p) => p.map((x, k) => x - g.lo[k])), fronte: davanti(l, g, a) }) }; };
test('distanza dalla parete: esatta al centro di un tubo', () => {
  const n = 41, v = new Float32Array(n ** 3).fill(0); for (let k = 0; k < n; k++) for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) if (Math.hypot(i - 20, j - 20) < 8) v[(k * n + j) * n + i] = -1000;
  const d = distanza(v, [n, n, n], 0.5, -450); assert.ok(Math.abs(d[(20 * n + 20) * n + 20] - 4) < 0.3); assert.equal(d[0], 0);
  assert.equal(aggancia(d, [n, n, n], 0.5, [0, 0, 10], 2), -1, 'lontano dall\'aria non si aggancia');
});
test('il percorso va dalla narice al rinofaringe restando nella fossa scelta e lontano dalle pareti', async () => {
  const v = naso();
  for (const [lato, x] of [['destra', 19], ['sinistra', 31]]) {
    const { g, r } = await prova(v, [x, 11, 16], [25, 64, 26]); assert.ok(r.ok, `${lato}: ${r.motivo}`);
    const P = r.via.map((p) => p.map((c, k) => c + g.lo[k])), dentro = P.filter((p) => p[1] > 16 && p[1] < 52);
    assert.ok(dentro.length > 50 && dentro.every((p) => (x < 25 ? p[0] < 23 : p[0] > 27)), `${lato}: passa dall'altra parte`); assert.ok(Math.abs(P.at(-1)[1] - 64) < 6);
    assert.ok(P.every((p, i) => !i || Math.hypot(...p.map((c, k) => c - P[i - 1][k])) < 1.2), 'curva continua'); assert.ok(r.minimo > 0.35, `minimo ${r.minimo}`);
  }
});
test('fossa chiusa: lo dice, invece di uscire dalla narice e rientrare dall\'altra', async () => {
  const { r } = await prova(naso({ chiusaDx: true }), [19, 11, 16], [25, 64, 26]); assert.equal(r.ok, false); assert.equal(r.motivo, 'chiuso');
});
test('volume per la scheda grafica: densità e distanza in due canali', () => {
  const g = perGrafica(new Float32Array([-1024, 876, -450]), new Float32Array([2, 0, 30])); assert.deepEqual([...g], [0, 40, 255, 0, 77, 255]);
});
// tubo a U in un tessuto di densità h, con aria a -1000: colon (parete molle) o via aerea (polmone attorno)
function tubo(h, r = 6, tappo = 0) {
  const n = [80, 30, 80], v = new Float32Array(80 * 30 * 80).fill(h);
  for (let k = 0; k < 80; k++) for (let j = 0; j < 30; j++) for (let i = 0; i < 80; i++) { const c = k < 40 ? Math.hypot(Math.min(Math.abs(i - 20), Math.abs(i - 60)), j - 15) : Math.hypot(Math.hypot(i - 40, k - 40) - 20, j - 15), t = tappo && k >= 40 && Math.abs(i - 40) < 4; if (c < r / 1 && !t && k > 3) v[(k * 30 + j) * 80 + i] = -1000; }
  return { v, dim: n, s: 1 };
}
test('colon e via aerea: il percorso segue la curva a U, anche con punti intermedi, e non taglia la parete', () => {
  for (const [tipo, h] of [['cavo', 40], ['aereo', -780]]) for (const punti of [[[20, 15, 8], [60, 15, 8]], [[20, 15, 8], [40, 15, 60], [60, 15, 8]]]) {
    const r = calcola({ ...tubo(h), punti, tipo }); assert.ok(r.ok, `${tipo}: ${r.motivo}`);
    assert.ok(r.via.some((p) => p[2] > 54), `${tipo}: non passa dalla curva`); assert.ok(r.minimo > 2, `${tipo}: minimo ${r.minimo}`); assert.equal(r.soglia, TIPI[tipo].soglie[0]);
  }
});
test('lume collassato: nessun percorso inventato', () => { const r = calcola({ ...tubo(40, 6, 1), punti: [[20, 15, 8], [60, 15, 8]], tipo: 'cavo' }); assert.equal(r.ok, false); assert.equal(r.motivo, 'chiuso'); });
test('percorsi lunghi: i blocchi coprono tutto senza buchi', () => { const via = Array.from({ length: 700 }, (_, i) => [0, 0, i / 2]), b = blocchi(via); assert.ok(b.length > 1); assert.equal(b[0][0], 0); assert.equal(b.at(-1)[1], 699); assert.ok(b.every((x, i) => !i || x[0] <= b[i - 1][1] + 1)); });
