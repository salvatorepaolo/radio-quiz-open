// Contorno attivo geodetico (web/levelset.js) sulle segmentazioni a regole: il «fegato» trovato con la crescita di
// regione scappa nel «rene» attraverso un ponte sottile della stessa densità; il level set lo riporta al fegato.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
const WEB = path.join(path.dirname(fileURLToPath(import.meta.url)), '../web');
const LS = await import(pathToFileURL(path.join(WEB, 'levelset.js')).href);

const W = 100, H = 90, N = 60, sp = [1.4, 1.4, 2.5], n = W * H * N;
let seme = 3; const rnd = () => { seme = (seme * 1103515245 + 12345) % 2147483648; return seme / 2147483648; };
const dati = new Float32Array(n), fegato = new Uint8Array(n), rene = new Uint8Array(n);
for (let k = 0; k < N; k++) for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
  const x = i * sp[0], y = j * sp[1], z = k * sp[2], q = (k * H + j) * W + i;
  const fe = ((x - 50) / 38) ** 2 + ((y - 60) / 28) ** 2 + ((z - 75) / 45) ** 2 < 1, re = ((x - 108) / 14) ** 2 + ((y - 62) / 16) ** 2 + ((z - 70) / 25) ** 2 < 1;
  const ponte = Math.abs(x - 90) < 10 && Math.hypot(y - 62, z - 75) < 2.5;
  dati[q] = (fe ? 100 : re || ponte ? 105 : 40) + (rnd() - 0.5) * 30; fegato[q] = fe ? 1 : 0; rene[q] = re ? 1 : 0;
}
// «regole»: soglia 70-135 HU e crescita di regione dal seme nel fegato
const soglia = Uint8Array.from(dati, (v) => (v > 70 && v < 135 ? 1 : 0)), regole = new Uint8Array(n);
{ const s0 = (30 * H + 43) * W + 36, coda = [s0]; regole[s0] = 1;
  while (coda.length) { const q = coda.pop(), i = q % W, j = ((q / W) | 0) % H, k = (q / (W * H)) | 0;
    for (const [r, ok] of [[q - 1, i > 0], [q + 1, i < W - 1], [q - W, j > 0], [q + W, j < H - 1], [q - W * H, k > 0], [q + W * H, k < N - 1]]) if (ok && soglia[r] && !regole[r]) { regole[r] = 1; coda.push(r); } } }
const misura = (m) => { let a = 0, b = 0, c = 0, r = 0; for (let q = 0; q < n; q++) { if (m[q] && fegato[q]) a++; if (m[q]) b++; if (fegato[q]) c++; if (m[q] && rene[q]) r++; } return { dice: 2 * a / (b + c), nelRene: r / b }; };

test('crescita di regione: sconfina nel rene (situazione di partenza del test)', () => {
  const m = misura(regole);
  assert.ok(m.nelRene > 0.05, `nel rene ${m.nelRene}`);
});
test('contorno attivo: resta nel fegato, bordi del fegato conservati', () => {
  const r = LS.affina({ W, H, N, dati, sp }, regole), m = misura(r.maschera);
  console.log(`Dice con il fegato vero: regole ${misura(regole).dice.toFixed(3)} → level set ${m.dice.toFixed(3)}; nel rene ${(100 * misura(regole).nelRene).toFixed(1)}% → ${(100 * m.nelRene).toFixed(1)}% (${r.iter} iterazioni)`);
  assert.ok(m.nelRene < 0.01, `nel rene ${m.nelRene}`);
  assert.ok(m.dice > 0.97, `Dice ${m.dice}`);
});
test('distanza con segno: negativa dentro, positiva fuori, ~distanza vera', () => {
  const m = new Uint8Array(30 * 30 * 30); for (let k = 0; k < 30; k++) for (let j = 0; j < 30; j++) for (let i = 0; i < 30; i++) m[(k * 30 + j) * 30 + i] = Math.hypot(i - 15, j - 15, k - 15) < 8 ? 1 : 0;
  const d = LS.distanzaConSegno(m, 30, 30, 30, [1, 1, 1]);
  assert.ok(d[(15 * 30 + 15) * 30 + 15] < -7); assert.ok(d[(15 * 30 + 15) * 30 + 28] > 4);
});
