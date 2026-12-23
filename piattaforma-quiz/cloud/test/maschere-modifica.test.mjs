// Correzione delle segmentazioni e superficie STL (web/maschere-modifica.js), 16/12/2026
import { test } from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
const QUI = path.dirname(fileURLToPath(import.meta.url));
const M = await import(pathToFileURL(path.join(QUI, '../web/maschere-modifica.js')).href);
const C = 64, R = 64;

test('pennello: sfera 3D con il volume atteso, gomma che la svuota', () => {
  const m = new Map(), opz = { idx: 20, x: 32, y: 32, raggioMm: 10, sx: 0.5, sy: 0.5, passo: 1, cols: C * 2, rows: R * 2, nFette: 60 };
  M.pennello(m, { ...opz, x: 64, y: 64 });
  const vol = M.contaVoxel(m) * 0.5 * 0.5 * 1, atteso = 4 / 3 * Math.PI * 1000;
  assert.ok(Math.abs(vol - atteso) / atteso < 0.05, `volume ${vol.toFixed(0)} contro ${atteso.toFixed(0)} mm³`);
  assert.equal(Math.min(...m.keys()), 11); assert.equal(Math.max(...m.keys()), 29);
  M.pennello(m, { ...opz, x: 64, y: 64, gomma: true });
  assert.equal(M.contaVoxel(m), 0); assert.equal(m.size, 0, 'fette vuote tolte');
});

test('pennello senza sfera: solo la fetta corrente; tratto continuo senza buchi', () => {
  const m = new Map();
  M.tratto(m, { x: 5, y: 10 }, { x: 55, y: 10 }, { idx: 3, raggioMm: 2, sx: 1, sy: 1, passo: 1, cols: C, rows: R, sfera: false });
  assert.deepEqual([...m.keys()], [3]);
  const s = new Set(m.get(3)); for (let x = 5; x <= 55; x++) assert.ok(s.has(10 * C + x), `buco a x=${x}`);
});

test('interpolazione di forma: tra un disco di raggio 6 e uno di raggio 12 le fette intermedie crescono', () => {
  const m = new Map(), o = { x: 32, y: 32, sx: 1, sy: 1, passo: 1, cols: C, rows: R, sfera: false };
  M.pennello(m, { ...o, idx: 0, raggioMm: 6 }); M.pennello(m, { ...o, idx: 6, raggioMm: 12 });
  const create = M.interpolaFette(m, C, R);
  assert.deepEqual(create, [1, 2, 3, 4, 5]);
  const aree = [0, 1, 2, 3, 4, 5, 6].map((j) => m.get(j).length);
  for (let j = 1; j < aree.length; j++) assert.ok(aree[j] >= aree[j - 1], `aree crescenti ${aree}`);
  const r3 = Math.sqrt(aree[3] / Math.PI); assert.ok(r3 > 7.5 && r3 < 10.5, `raggio a metà ${r3.toFixed(1)} (atteso ~9)`);
});

test('isole: tiene la più grande o quella del punto indicato', () => {
  const m = new Map(), o = { x: 16, y: 16, sx: 1, sy: 1, passo: 1, cols: C, rows: R, nFette: 30 };
  M.pennello(m, { ...o, idx: 10, raggioMm: 6 });                 // grande
  M.pennello(m, { ...o, idx: 10, x: 50, y: 50, raggioMm: 2 });    // isola
  const n0 = M.contaVoxel(m), tolti = M.rimuoviIsole(new Map(m), C);
  assert.ok(tolti > 0 && tolti < n0 / 4);
  const m2 = new Map(m); M.rimuoviIsole(m2, C, { seme: { idx: 10, i: 50 * C + 50 } });
  assert.ok(M.contaVoxel(m2) < n0 / 4, 'resta solo l\'isola indicata');
  assert.equal(M.rimuoviIsole(new Map([[1, [5]]]), C), 0);
});

test('superficie STL: sfera chiusa, coordinate del paziente, volume vicino a quello dei voxel', () => {
  const m = new Map(), sp = 0.8, passo = 1.5;
  M.pennello(m, { idx: 20, x: 32, y: 32, raggioMm: 12, sx: sp, sy: sp, passo, cols: C, rows: R, nFette: 40 });
  const geom = { cols: C, rows: R, riga: [1, 0, 0], col: [0, 1, 0], sx: sp, sy: sp, nFette: 40, ipp: (k) => [-100, -50, 30 + k * passo] };
  for (const liscia of [0, 1]) {
    const s = M.superficie(m, geom, { liscia });
    assert.ok(s.n > 500, `${s.n} triangoli`);
    const v = M.volumeSuperficie(s.triangoli), vox = M.contaVoxel(m) * sp * sp * passo;
    assert.ok(Math.abs(v - vox) / vox < 0.12, `liscia ${liscia}: superficie ${v.toFixed(0)} contro voxel ${vox.toFixed(0)} mm³ (normali verso l'esterno)`);
    // centro in coordinate del paziente: x = −100 + 32·0,8, z = 30 + 20·1,5
    let cx = 0, cz = 0; for (let k = 0; k < s.triangoli.length; k += 3) { cx += s.triangoli[k]; cz += s.triangoli[k + 2]; }
    cx /= s.triangoli.length / 3; cz /= s.triangoli.length / 3;
    assert.ok(Math.abs(cx - (-100 + 32 * sp)) < 1.5 && Math.abs(cz - (30 + 20 * passo)) < 1.5, `centro ${cx.toFixed(1)}, ${cz.toFixed(1)}`);
  }
  const buf = M.stlBinario(M.superficie(m, geom).triangoli), dv = new DataView(buf);
  assert.equal(buf.byteLength, 84 + dv.getUint32(80, true) * 50);
});

test('tratto con insiemi: le fette restano Set e ordina le riporta a elenchi ordinati', () => {
  const m = new Map([[2, [10 * C + 10]]]);
  M.pennello(m, { idx: 2, x: 30, y: 30, raggioMm: 3, cols: C, rows: R, sfera: false, insiemi: true });
  assert.ok(m.get(2) instanceof Set);
  M.pennello(m, { idx: 4, x: 30, y: 30, raggioMm: 3, cols: C, rows: R, sfera: false, insiemi: true });
  M.ordina(m); assert.deepEqual([...m.keys()], [2, 4]);
  const l = m.get(2); assert.ok(Array.isArray(l) && l.every((v, i) => !i || v > l[i - 1]) && l[0] === 10 * C + 10);
});
