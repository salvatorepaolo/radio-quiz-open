// Arterie del collo con IA nel browser (web/arterie-collo-ia.js), senza rete vera: griglia, finestre, pulizia, controlli
import test from 'node:test'; import assert from 'node:assert/strict';
const A = await import('../web/arterie-collo-ia.js');
// cilindro di 400 HU (raggio 5 mm) in (x, y) = (40, 80) mm, tessuto a 40 HU; gira: strati salvati dalla testa ai piedi
function volume(gira = false) {
  const W = 200, H = 200, N = 200, sp = [0.8, 0.8, 1.2], dati = new Int16Array(W * H * N).fill(40);
  for (let k = 8; k < 192; k++) for (let j = 90; j < 111; j++) for (let i = 40; i < 61; i++) if (Math.hypot(i * 0.8 - 40, j * 0.8 - 80) <= 5) dati[(k * H + j) * W + i] = 400;
  return { W, H, N, dati, sp, assi: [[1, 0, 0], [0, 1, 0], [0, 0, gira ? -1 : 1]], origine: [0, 0, gira ? 199 * 1.2 : 0] };
}
const finta = async (f) => Float32Array.from(f, (v) => (v > 2 ? 1 : 0));   // «rete»: arteria ciò che è molto sopra la media
async function giro(vol) {
  const prep = A.prepara(vol), sp = [A.PASSO[2], A.PASSO[0], A.PASSO[1]], dim = [prep.d[2], prep.d[0], prep.d[1]], p = await A.segmenta(prep, finta), r = A.pulisci(p, dim, sp);
  let c = [0, 0, 0], n = 0; for (let k = 0, q = 0; k < dim[2]; k++) for (let j = 0; j < dim[1]; j++) for (let i = 0; i < dim[0]; i++, q++) if (r.prob[q] > 127) { c[0] += i; c[1] += j; c[2] += k; n++; }
  return { ...r, prep, sp, dim, c: c.map((v, a) => prep.origine[a] + v / n * sp[a]) };
}
test('il vaso resta al suo posto nel mondo, anche con gli strati in ordine inverso', async () => {
  for (const g of [false, true]) { const r = await giro(volume(g)); assert.ok(Math.abs(r.c[0] - 40) < 0.7 && Math.abs(r.c[1] - 80) < 0.7 && Math.abs(r.c[2] - 199 * 0.6) < 1.5, r.c.join(' ')); assert.equal(r.pezzi.length, 1); assert.equal(A.controlla(r.prob, r.dim, r.sp, r.prep), null); }
});
test('senza contrasto, tratto breve o niente: motivo chiaro', async () => {
  const v = volume(); for (let p = 0; p < v.dati.length; p++) if (v.dati[p] === 400) v.dati[p] = 100;
  let r = await giro(v); assert.match(A.controlla(r.prob, r.dim, r.sp, r.prep), /contrasto/);
  r = await giro(volume()); assert.match(A.controlla(r.prob.map((x, q) => (q / (r.dim[0] * r.dim[1]) > 60 ? 0 : x)), r.dim, r.sp, r.prep), /breve/); assert.match(A.controlla(r.prob.fill(0), r.dim, r.sp, r.prep), /nessuna/);
});
test('pulizia: via i frammenti, restano i due pezzi oltre un\'occlusione', () => {
  const d = [40, 40, 80], p = new Float32Array(d[0] * d[1] * d[2]), metti = (x, y, z, l, a) => { for (let k = z; k < z + a; k++) for (let j = y; j < y + l; j++) for (let i = x; i < x + l; i++) p[(k * 40 + j) * 40 + i] = 1; };
  metti(10, 10, 2, 5, 30); metti(10, 10, 45, 5, 30); metti(30, 30, 38, 1, 1); const r = A.pulisci(p, d, [1.2, 1.2, 1.2]);
  assert.equal(r.pezzi.length, 2); assert.equal(r.prob[(38 * 40 + 30) * 40 + 30], 0); assert.equal(r.prob[(50 * 40 + 12) * 40 + 12], 255);
});
test('finestre: coprono tutto; processi entro memoria e processori', () => {
  for (const n of [60, 112, 113, 208, 314, 500]) for (const p of [112, 192]) { const s = A.inizi(n, p); assert.equal(s[0], 0); assert.ok(s.at(-1) + p >= n); for (let i = 1; i < s.length; i++) assert.ok(s[i] - s[i - 1] <= p); }
  assert.equal(A.quantiWorker(8, 8), 3); assert.equal(A.quantiWorker(4, 8), 1); assert.equal(A.quantiWorker(8, 2), 1);
});
