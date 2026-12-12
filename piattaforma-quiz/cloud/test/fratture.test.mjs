// Fratture in radiografia con IA (fratture-ia.js): preparazione dell'ingresso e decodifica delle uscite della rete
// (la parte del browser che non dipende dal modello). Il confronto con Python sul modello vero è in
// strumenti_claude/fratture/confronta.mjs.
import test from 'node:test'; import assert from 'node:assert/strict';
import { ingresso, decodifica, pixelNormalizzati } from '../web/fratture-ia.js';

test('ingresso: lato lungo 640 al centro, bordi neri, valori 0..1', () => {
  const W = 300, H = 600, g = new Uint8ClampedArray(W * H).fill(255);
  const { a, sc, x0, y0 } = ingresso(g, W, H);
  assert.equal(a.length, 640 * 640); assert.equal(sc, 640 / 600); assert.equal(y0, 0); assert.equal(x0, (640 - 320) >> 1);
  assert.equal(a[320 * 640 + 320], 1); assert.equal(a[320 * 640 + 10], 0); assert.equal(a[320 * 640 + 630], 0);
});
test('pixelNormalizzati: percentili 0,5-99,5, MONOCHROME1 invertita, slope/intercept', () => {
  const n = 100 * 100, pix = new Uint16Array(n); for (let j = 0; j < n; j++) pix[j] = 1000 + (j % 100) * 30;
  const o = pixelNormalizzati({ rows: 100, cols: 100, pix, slope: 1, inter: 0 });
  assert.ok(o[0] <= 3 && o[99] >= 252);
  const inv = pixelNormalizzati({ rows: 100, cols: 100, pix, slope: 1, inter: 0, mono1: true });
  assert.ok(inv[0] >= 252 && inv[99] <= 3);
  const s2 = pixelNormalizzati({ rows: 100, cols: 100, pix, slope: 2, inter: -500 });
  assert.deepEqual(Array.from(s2.slice(0, 100)), Array.from(o.slice(0, 100)));
});
test('decodifica: picco, dimensioni, scarto, soglia e NMS', () => {
  const G = 80, N = G * G, hm = new Float32Array(N), wh = new Float32Array(2 * N), off = new Float32Array(2 * N);
  const metti = (x, y, p, w, h, ox = 0.5, oy = 0.5) => { const i = y * G + x; hm[i] = p; wh[i] = Math.log(w / 8); wh[N + i] = Math.log(h / 8); off[i] = ox; off[N + i] = oy; };
  metti(10, 20, 0.9, 40, 24); hm[20 * G + 11] = 0.5;            // vicino più basso: non è un picco
  metti(40, 40, 0.3, 64, 64); metti(42, 40, 0.25, 64, 64);      // sovrapposto al precedente → tolto dalla NMS (IoU ≥ 0,4)
  metti(70, 5, 0.04, 16, 16);                                   // sotto soglia
  const b = decodifica(hm, wh, off, G, 0.05);
  assert.equal(b.length, 2);
  assert.ok(Math.abs(b[0].x1 - (84 - 20)) < 1e-4 && Math.abs(b[0].y2 - (164 + 12)) < 1e-4 && b[0].p > 0.89);
  assert.ok(Math.abs((b[1].x1 + b[1].x2) / 2 - 324) < 1e-4);
});
