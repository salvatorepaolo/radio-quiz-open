// Misura dei piccoli rami arteriosi (rami-calcoli.js) su tubi sintetici di diametro noto, sfocati come una TC e
// campionati con strati di spessore diverso, da soli e attaccati a una sacca opacizzata.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { misuraRamo, misure, tiraContorno, RAGGI } from '../web/rami-calcoli.js';
const norma = (v) => { const l = Math.hypot(...v); return v.map((x) => x / l); };
// volume: tubo (diametro d, asse T per l'origine), sacca sferica facoltativa; PSF gaussiana (sigma nel piano) e media sullo strato
export function fantoccio({ d, T, sp = [0.6, 0.6, 1], sacca = false, sigma = 0.45, lume = 350, fondo = -60, eccentrico = 1, corto = 0 }) {
  T = norma(T); const L = 13, dim = sp.map((s) => Math.ceil(2 * L / s)), F = 0.3, nf = Math.ceil(2 * L / F) + 1, fine = new Float32Array(nf ** 3), R = d / 2;
  const A = norma(Math.abs(T[2]) < 0.9 ? [T[1], -T[0], 0] : [0, T[2], -T[1]]), B = [T[1] * A[2] - T[2] * A[1], T[2] * A[0] - T[0] * A[2], T[0] * A[1] - T[1] * A[0]];
  for (let k = 0; k < nf; k++) for (let j = 0; j < nf; j++) for (let i = 0; i < nf; i++) {
    const p = [i * F - L, j * F - L, k * F - L], a = (p[0] * A[0] + p[1] * A[1] + p[2] * A[2]) * eccentrico, b = p[0] * B[0] + p[1] * B[1] + p[2] * B[2];
    let f = Math.min(1, Math.max(0, (R - Math.hypot(a, b)) / F + 0.5)); if (corto && Math.abs(p[0] * T[0] + p[1] * T[1] + p[2] * T[2]) > corto / 2) f = 0;   // bordo con volume parziale
    if (sacca) { const c = T.map((x) => -x * 14); f = Math.max(f, Math.min(1, Math.max(0, (10 - Math.hypot(p[0] - c[0], p[1] - c[1], p[2] - c[2])) / F + 0.5))); }
    fine[(k * nf + j) * nf + i] = fondo + (lume - fondo) * f; }
  const sfoca = (v, s, passo, n) => { const r = Math.ceil(3 * s / F), K = []; let t = 0; for (let q = -r; q <= r; q++) { K.push(Math.exp(-((q * F) ** 2) / (2 * s * s))); t += K.at(-1); } const o = new Float32Array(v.length);
    for (let p = 0; p < v.length; p++) { const c = Math.floor(p / passo) % n; let x = 0; for (let q = -r; q <= r; q++) { const e = Math.min(n - 1, Math.max(0, c + q)); x += K[q + r] * v[p + (e - c) * passo]; } o[p] = x / t; } return o; };
  let g = sfoca(fine, sigma, 1, nf); g = sfoca(g, sigma, nf, nf); g = sfoca(g, Math.max(0.3, sp[2] * 0.4), nf * nf, nf);
  const tri = (v, n, x, y, z) => { const m = n.map((q) => q - 1), i = Math.floor(x), j = Math.floor(y), k = Math.floor(z); if (i < 0 || j < 0 || k < 0 || i >= m[0] || j >= m[1] || k >= m[2]) return null; const fx = x - i, fy = y - j, fz = z - k, W = n[0], WH = W * n[1], b = k * WH + j * W + i, l = (a, c, t) => a + (c - a) * t;
    return l(l(l(v[b], v[b + 1], fx), l(v[b + W], v[b + W + 1], fx), fy), l(l(v[b + WH], v[b + WH + 1], fx), l(v[b + WH + W], v[b + WH + W + 1], fx), fy), fz); };
  const vol = new Float32Array(dim[0] * dim[1] * dim[2]);
  for (let k = 0; k < dim[2]; k++) for (let j = 0; j < dim[1]; j++) for (let i = 0; i < dim[0]; i++) vol[(k * dim[1] + j) * dim[0] + i] = tri(g, [nf, nf, nf], i * sp[0] / F, j * sp[1] / F, k * sp[2] / F) ?? fondo;
  return (w) => tri(vol, dim, (w[0] + L) / sp[0], (w[1] + L) / sp[1], (w[2] + L) / sp[2]);
}
const DIR = [[1, 0, 0], [0.6, 0.7, 0.3], [0.3, -0.5, 0.8], [0, 0.1, 1]];
test('strati di 1 mm: diametro da 2 a 4 mm entro 0,5 mm e asse entro 20°, anche accanto alla sacca', () => {
  for (const sacca of [false, true]) for (const d of [2, 3, 4]) for (const T of DIR) {
    const m = misuraRamo(fantoccio({ d, T, sacca }), [0.5, -0.4, 0.3]); const chi = JSON.stringify({ d, T, sacca, trovato: m.ok && m.dArea });
    assert.ok(m.ok, chi + m.motivo); assert.ok(Math.abs(m.dArea - d) <= 0.5, chi);
    const n = norma(T), cos = Math.abs(n[0] * m.T[0] + n[1] * m.T[1] + n[2] * m.T[2]); assert.ok(cos > Math.cos(20 * Math.PI / 180), chi + ' angolo ' + Math.acos(Math.min(1, cos)) * 180 / Math.PI);
  }
});
test('punto senza vaso o dentro la sacca: nessuna misura inventata', () => {
  const v = fantoccio({ d: 3, T: [1, 0, 0], sacca: true });
  assert.equal(misuraRamo(v, [0, 8, 0]).ok, false); assert.equal(misuraRamo(v, [-12, 0, 0]).ok, false);
});
test('misure del contorno: cerchio ed ellisse', () => {
  const c = misure(Array(RAGGI).fill(1.5)); assert.ok(Math.abs(c.area - Math.PI * 2.25) < 0.03); assert.ok(Math.abs(c.perimetro - 3 * Math.PI) < 0.02); assert.ok(Math.abs(c.max - 3) < 0.01);
  const e = misure(Array.from({ length: RAGGI }, (_, t) => { const a = t * 2 * Math.PI / RAGGI; return 1 / Math.hypot(Math.cos(a) / 2, Math.sin(a) / 1.25); }));
  assert.ok(Math.abs(e.max - 4) < 0.05 && Math.abs(e.min - 2.5) < 0.05); assert.ok(Math.abs(e.area - Math.PI * 2.5) < 0.1);
});
test('correzione a mano: il contorno passa dal punto e il lato opposto non si muove', () => {
  const r = tiraContorno(Array(RAGGI).fill(1.5), 2.5, 0); assert.ok(Math.abs(r[0] - 2.5) < 1e-9); assert.ok(Math.abs(r[RAGGI / 2] - 1.5) < 1e-6);
});
test('una calcificazione (granello di 3 mm) non passa per un ramo', () => {
  for (const T of DIR) { const m = misuraRamo(fantoccio({ d: 2.5, T, corto: 3, lume: 900 }), [0.2, 0.2, 0]); assert.equal(m.ok, false, JSON.stringify(T)); assert.equal(m.motivo, 'corto'); }
});
test('rumore dentro la sacca o un organo opacizzato: non diventa un ramo', () => {
  let s = 7; const caso = () => { s = (s * 16807) % 2147483647; return s / 2147483647; }, n = 24, v = Array.from({ length: n ** 3 }, () => 180 + 90 * (caso() + caso() + caso() - 1.5));
  const tri = (w) => { const p = w.map((x) => x / 1.5 + n / 2), i = p.map(Math.floor); if (i.some((x) => x < 0 || x >= n - 1)) return null; let t = 0; for (let k = 0; k < 8; k++) { const d = [k & 1, (k >> 1) & 1, k >> 2]; t += v[((i[2] + d[2]) * n + i[1] + d[1]) * n + i[0] + d[0]] * d.reduce((a, q, e) => a * (q ? p[e] - i[e] : 1 - p[e] + i[e]), 1); } return t; };
  for (let k = 0; k < 40; k++) assert.equal(misuraRamo(tri, [caso() * 8 - 4, caso() * 8 - 4, caso() * 8 - 4]).ok, false);
});
