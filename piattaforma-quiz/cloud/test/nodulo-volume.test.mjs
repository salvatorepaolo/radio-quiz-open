// 25/12/2026: volume dei noduli polmonari su TC sintetiche (sfere di diametro noto, nessuna immagine di pazienti): nodulo nel
// parenchima, nodulo appoggiato alla parete toracica (prima la misura invadeva la parete), punto nei tessuti molli.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { segmentaNodulo } from '../web/nodulo-volume.js';
const N = 100, NZ = 70, S = 1;   // voxel di 1 mm
// polmone −850 HU; parete (+40 HU) da x ≥ parete; sfera di raggio r nel centro c
function tac({ parete = 200, c = [50, 50, 35], r = 6 }) {
  const fette = [];
  for (let z = 0; z < NZ; z++) { const pix = new Int16Array(N * N);
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) pix[y * N + x] = x >= parete ? 40 : Math.hypot(x - c[0], y - c[1], z - c[2]) <= r ? 30 : -850 + ((x * 7 + y * 13 + z * 5) % 21) - 10;
    fette.push({ cols: N, rows: N, pix, slope: 1, inter: 0, spCol: S, spRow: S, ipp: [0, 0, z], iop: [1, 0, 0, 0, 1, 0], modalita: 'CT', spessore: 1 }); }
  return fette;
}
const misura = (f, x, y, z) => segmentaNodulo({ frames: f }, z, x, y, async (p, j) => f[j], () => [0, 0, 1]);
const sfera = (r) => 4 / 3 * Math.PI * r ** 3;
test('nodulo nel parenchima: volume della sfera entro il 25%', async () => {
  for (const r of [3, 6, 9]) { const m = await misura(tac({ r }), 50, 50, 35); assert.ok(m && !m.sconfina && !m.staccato); assert.ok(Math.abs(m.vol * 1000 / sfera(r) - 1) < 0.25, `r ${r}: ${m.vol * 1000} mm³ contro ${sfera(r)}`); }
});
test('nodulo appoggiato alla parete toracica: la parete resta fuori', async () => {
  for (const [r, dentro] of [[5, 1], [6, 2], [8, 2]]) {   // il nodulo entra nella parete di «dentro» mm
    const m = await misura(tac({ r, parete: 50 + r - dentro }), 50, 50, 35);
    assert.ok(m && !m.sconfina, `r ${r}: nessuna misura affidabile`); const q = m.vol * 1000 / sfera(r); assert.ok(q > 0.5 && q < 1.6, `r ${r}: ${Math.round(m.vol * 1000)} mm³ contro ${Math.round(sfera(r))}`); }
});
test('punto dentro la parete: non è un nodulo (si usa il metodo generale)', async () => {
  const m = await misura(tac({ parete: 40, c: [10, 10, 5], r: 2 }), 60, 50, 35); assert.ok(!m || m.errore || m.sconfina);
});
