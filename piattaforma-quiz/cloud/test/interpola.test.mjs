// Interpolazione dei piani ricostruiti (web/interpola.js): B-spline cubica contro trilineare.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
const WEB = path.join(path.dirname(fileURLToPath(import.meta.url)), '../web');
const I = await import(pathToFileURL(path.join(WEB, 'interpola.js')).href);

const volume = (W, H, N, fn, Tipo = Float32Array) => {
  const dati = new Tipo(W * H * N);
  for (let z = 0; z < N; z++) for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) dati[z * W * H + y * W + x] = fn(x, y, z);
  return { W, H, N, dati, sp: [1, 1, 1], assi: [[1, 0, 0], [0, 1, 0], [0, 0, 1]], origine: [0, 0, 0] };
};
const errore = (vol, fn, modo) => {
  const { f } = I.interpolatore(vol, modo); let s = 0, n = 0, mx = 0;
  for (let q = 0; q < 2000; q++) {
    const x = 4 + ((q * 0.6180339) % 1) * (vol.W - 9), y = 4 + ((q * 0.7548776) % 1) * (vol.H - 9), z = 4 + ((q * 0.5698403) % 1) * (vol.N - 9);
    const e = Math.abs(f(x, y, z) - fn(x, y, z)); s += e * e; n++; mx = Math.max(mx, e);
  }
  return { rms: Math.sqrt(s / n), max: mx };
};

test('B-spline cubica: passa per i campioni (è interpolante)', () => {
  const fn = (x, y, z) => Math.sin(x / 3) * 100 + Math.cos(y / 4) * 50 + z * 2 + ((x * 7 + y * 13 + z * 5) % 11);
  const v = volume(24, 20, 16, fn), { f } = I.interpolatore(v, 'cubica');
  for (const [x, y, z] of [[0, 0, 0], [5, 7, 3], [23, 19, 15], [12, 1, 8]]) assert.ok(Math.abs(f(x, y, z) - fn(x, y, z)) < 1e-2, `${x},${y},${z}`);
});
test('B-spline cubica: riproduce esattamente un polinomio di terzo grado all\'interno', () => {
  const fn = (x, y, z) => 0.01 * x ** 3 - 0.2 * y * y + 3 * z + x * y * 0.1;
  const v = volume(40, 40, 40, fn), e = errore(v, fn, 'cubica');
  assert.ok(e.max < 0.05, `errore massimo ${e.max}`);
});
test('segnale con dettagli fini: la B-spline cubica sbaglia molto meno della trilineare', () => {
  const fn = (x, y, z) => 1000 * Math.sin(x * 0.9) * Math.cos(y * 0.7) * Math.sin(z * 0.8 + 0.3);
  const v = volume(48, 48, 48, fn);
  const lin = errore(v, fn, 'lineare'), bs = errore(v, fn, 'cubica'), keys = errore(v, fn, 'keys');
  assert.ok(bs.rms < lin.rms / 4, `rms B-spline ${bs.rms.toFixed(1)} vs lineare ${lin.rms.toFixed(1)}`);
  assert.ok(bs.rms < keys.rms, `B-spline ${bs.rms.toFixed(1)} vs Keys ${keys.rms.toFixed(1)}`);
  assert.ok(keys.rms < lin.rms, 'Keys meglio della trilineare');
});
test('bordo netto (corticale): la cubica conserva meglio il salto', () => {
  // gradino da 0 a 1000 a x = 20.5, campionato a metà tra due voxel vicino al bordo
  const v = volume(40, 8, 8, (x) => (x > 20 ? 1000 : 0));
  const lin = I.interpolatore(v, 'lineare').f, cub = I.interpolatore(v, 'cubica').f;
  const pendenza = (f) => f(20.75, 4, 4) - f(20.25, 4, 4);
  assert.ok(pendenza(cub) > pendenza(lin), `pendenza cubica ${pendenza(cub)} > lineare ${pendenza(lin)}`);
});
test('volume intero (Int16) e fetta singola (N = 1)', () => {
  const v = volume(16, 16, 1, (x, y) => x * 10 + y, Int16Array), { f, metodo } = I.interpolatore(v, 'cubica');
  assert.equal(metodo, 'cubica');
  assert.ok(Math.abs(f(3.5, 4.25, 0) - (35 + 4.25)) < 0.5);
});
test('fettaRegolare: fuori dal volume restituisce il valore di fondo; volume troppo grande → Keys', () => {
  const v = volume(10, 10, 10, () => 5);
  const { pix, metodo } = I.fettaRegolare(v, [-2, 0, 5], [1, 0, 0], [0, 1, 0], 14, 10, -1024, 'cubica');
  assert.equal(metodo, 'cubica'); assert.equal(pix[0], -1024); assert.ok(Math.abs(pix[5] - 5) < 1e-4); assert.equal(pix[13], -1024);
  const grande = { W: 4000, H: 4000, N: 4, dati: new Int16Array(16) };
  assert.equal(I.interpolatore(grande, 'cubica').metodo, 'keys');
});
test('aVoxel: dal punto del paziente agli indici del volume', () => {
  const v = { origine: [10, 20, 30], assi: [[0, 1, 0], [1, 0, 0], [0, 0, -1]], sp: [0.5, 2, 3] };
  assert.deepEqual(I.aVoxel(v, [14, 21, 24]).map((x) => +x.toFixed(6)), [2, 2, 2]);
});
