// Percorso automatico delle coronarie (web/coronarie-percorsi.js) su un fantoccio: aorta, coronaria destra, tronco comune che si divide
import { test } from 'node:test';
import assert from 'node:assert/strict';
const { percorsi, lungo, NOMI } = await import(new URL('../web/coronarie-percorsi.js', import.meta.url).href);
const W = 150, H = 150, N = 130, sp = [0.8, 0.8, 0.8], ax = 70, ay = 75;   // LPS: x verso la sinistra del paziente, y verso il dorso, z verso la testa
const SPEZZATE = { CDX: [[ax - 8, ay - 15, 95], [ax - 35, ay - 25, 80], [ax - 45, ay, 45], [ax - 25, ay + 35, 25]], TC: [[ax + 16, ay, 95], [ax + 26, ay, 93]],
  IVA: [[ax + 26, ay, 93], [ax + 32, ay - 35, 75], [ax + 40, ay - 50, 30]], CX: [[ax + 26, ay, 93], [ax + 40, ay + 20, 75], [ax + 25, ay + 45, 50]] };
function fantoccio({ su = 1, buco = false } = {}) {
  const dati = new Int16Array(W * H * N).fill(40), m = new Uint8Array(W * H * N), P = (i, j, k) => ((su > 0 ? k : N - 1 - k) * H + j) * W + i;
  for (let k = 60; k < N; k++) for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) if (Math.hypot(i - ax, j - ay) < 16) dati[P(i, j, k)] = 400;
  for (const [nome, l] of Object.entries(SPEZZATE)) for (let s = 1; s < l.length; s++) for (let t = 0; t <= 200; t++) { const c = l[s - 1].map((v, q) => v + (l[s][q] - v) * t / 200);
    if (buco && nome === 'IVA' && s === 2 && t > 60 && t < 90) continue;   // tratto perso dalla rete
    for (let z = -2; z <= 2; z++) for (let y = -2; y <= 2; y++) for (let x = -2; x <= 2; x++) if (Math.hypot(x, y, z) <= 2.2) { const q = P(...c.map((v, a) => Math.round(v) + [x, y, z][a])); dati[q] = 400; m[q] = 1; } }
  return { vol: { W, H, N, dati, sp, assi: [[1, 0, 0], [0, 1, 0], [0, 0, su]], origine: [0, 0, su > 0 ? 0 : (N - 1) * sp[2]] }, m };
}
const dist = (a, b) => Math.hypot(...a.map((v, q) => v - b[q])), mm = (p) => p.map((v) => v * 0.8);
for (const su of [1, -1]) test(`strati ${su > 0 ? 'dai piedi alla testa' : 'dalla testa ai piedi'}: tre vasi con il nome giusto, dall'aorta alla punta`, () => {
  const { vol, m } = fantoccio({ su }), r = percorsi(vol, m); assert.equal(r.ok, true, r.motivo); assert.equal(r.dubbio, false); assert.deepEqual(Object.keys(r.vasi).sort(), [...NOMI].sort());
  for (const k of NOMI) { const P = r.vasi[k].punti, l = SPEZZATE[k]; assert.ok(dist(P.at(-1), mm(l.at(-1))) < 4, `${k}: la fine è a ${dist(P.at(-1), mm(l.at(-1))).toFixed(1)} mm`);
    assert.ok(dist(P[0], mm(k === 'CDX' ? l[0] : SPEZZATE.TC[0])) < 6, `${k}: comincia dall'ostio`); assert.equal(r.vasi[k].salti.length, 0);
    for (let i = 1; i < l.length - 1; i++) { let d = 1e9; for (let s = 0; s < r.vasi[k].lunghezza; s++) d = Math.min(d, dist(lungo(P, s), mm(l[i]))); assert.ok(d < 3, `${k}: passa dal punto ${i} (${d.toFixed(1)} mm)`); } }
});
test('un tratto perso dalla rete si scavalca e il salto è segnalato', () => { const { vol, m } = fantoccio({ buco: true }), r = percorsi(vol, m); assert.equal(r.ok, true); assert.equal(r.vasi.IVA.salti.length, 1); assert.ok(dist(r.vasi.IVA.punti.at(-1), mm(SPEZZATE.IVA.at(-1))) < 4); });
test('senza coronarie o senza aorta: motivo, nessun errore', () => { const { vol, m } = fantoccio(); assert.match(percorsi(vol, new Uint8Array(m.length)).motivo, /non trovate/); const buio = { ...vol, dati: vol.dati.map((v, q) => (m[q] ? v : 40)) }; assert.match(percorsi(buio, m).motivo, /aorta/); });
test('lungo: punto a una certa distanza sulla spezzata', () => { assert.deepEqual(lungo([[0, 0, 0], [10, 0, 0], [10, 10, 0]], 15), [10, 5, 0]); assert.deepEqual(lungo([[0, 0, 0], [10, 0, 0]], 99), [10, 0, 0]); });
