// Doppler (doppler.js): scala dalle zone ecografiche, PSV, EDV, indice di resistenza, rapporto ICA/CCA, fasce SRU
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as D from '../web/doppler.js';
import { leggiZone } from '../web/decodifica.js';
const Z = { formato: 3, tipo: 3, x0: 27, y0: 296, x1: 767, y1: 658, rifY: 289, ux: 4, uy: 7, dx: 0.005, dy: -0.64, v0: 0 };
const y = (v) => 296 + 289 - v / 0.64;
const vicino = (a, b, t = 1e-6) => assert.ok(Math.abs(a - b) <= t, `${a} ≠ ${b}`);
test('velocità dalla linea dello zero, in qualunque ordine si clicchi', () => {
  for (const [a, b] of [[128, 32], [32, 128]]) {
    const m = D.misura(Z, { x: 100, y: y(a) }, { x: 150, y: y(b) });
    vicino(m.psv, 128); vicino(m.edv, 32); vicino(m.ir, 0.75); vicino(m.sd, 4); assert.equal(m.sotto, false);
  }
});
test('flusso sotto la linea dello zero e flusso invertito in diastole', () => {
  const s = D.misura(Z, { y: y(-40) }, { y: y(-10) }); vicino(s.psv, 40); vicino(s.edv, 10); assert.equal(s.sotto, true);
  const i = D.misura(Z, { y: y(100) }, { y: y(-20) }); vicino(i.edv, -20); vicino(i.ir, 1.2); assert.equal(i.sd, null);
  assert.equal(D.misura(Z, { y: y(0) }, { y: y(0) }), null);
});
test('si misura solo dentro un tracciato con tempo in secondi e cm/s', () => {
  const bm = { ...Z, formato: 1, ux: 3, uy: 3, y0: 69, y1: 288 };
  assert.equal(D.zonaDi([bm, Z], { x: 100, y: 100 }), null);
  assert.equal(D.zonaDi([bm, Z], { x: 100, y: 400 }), Z);
  assert.equal(D.zonaDi([{ ...Z, uy: 3 }], { x: 100, y: 400 }), null);
  assert.equal(D.zonaDi([{ ...Z, rifY: undefined }], { x: 100, y: 400 }), null);
  assert.equal(D.zonaDi(null, { x: 1, y: 1 }), null);
});
const m = (vaso, lato, tratto, psv, edv) => ({ vaso, lato, tratto, psv, edv, ir: (psv - edv) / psv });
test('rapporto ICA/CCA: picco più alto dell\'interna sulla comune distale dello stesso lato', () => {
  const M = [m('cca', 'sx', 'pross', 90, 20), m('cca', 'sx', 'dist', 100, 25), m('ica', 'sx', 'pross', 120, 40), m('ica', 'sx', 'medio', 130, 41), m('ica', 'dx', 'medio', 300, 110)];
  vicino(D.rapporto(M, 'sx').valore, 1.3); assert.equal(D.rapporto(M, 'dx'), null);
});
test('fasce SRU ai confini e parametri discordi', () => {
  assert.deepEqual([124.9, 125, 230, 230.1].map(D.fasciaPsv), [0, 1, 1, 2]);
  assert.deepEqual([39.9, 40, 100, 100.1].map(D.fasciaEdv), [0, 1, 1, 2]);
  assert.deepEqual([1.9, 2, 4, 4.1].map(D.fasciaRapporto), [0, 1, 1, 2]);
  assert.equal(D.giudizioSRU(m('ica', 'sx', '', 130, 41), { valore: 1.2 }).concordi, false);
  assert.equal(D.giudizioSRU(m('ica', 'sx', '', 300, 120), { valore: 5 }).concordi, true);
  assert.equal(D.giudizioSRU(m('ica', 'sx', '', 90, 20), null).concordi, true);
});
test('testo per il referto in italiano e in inglese', () => {
  const M = [m('cca', 'dx', 'dist', 100, 25), m('ica', 'dx', 'medio', 120, 30), m('altro', 'dx', '', 50, 10)];
  assert.equal(D.testoReferto(M), 'Carotide comune destra, tratto distale: PSV 100 cm/s, EDV 25 cm/s, IR 0,75. Carotide interna destra, tratto medio: PSV 120 cm/s, EDV 30 cm/s, IR 0,75. Altro vaso: PSV 50 cm/s, EDV 10 cm/s, IR 0,80. Rapporto ICA/CCA destro 1,2.');
  assert.match(D.testoReferto(M, true), /^Right distal common carotid artery: PSV 100 cm\/s, EDV 25 cm\/s, RI 0\.75\..*Right ICA\/CCA ratio 1\.2\.$/);
});
test('nome breve per la tabella', () => {
  assert.equal(D.nomeBreve(m('ica', 'dx', 'dist', 1, 1)), 'Interna destra, distale');
  assert.equal(D.nomeBreve(m('vert', 'sx', '', 1, 1)), 'Vertebrale sinistra');
  assert.equal(D.nomeBreve(m('ica', 'dx', 'dist', 1, 1), true), 'Right distal internal');
});
test('zone lette dall\'intestazione; zone rovinate o assenti non fanno danni', () => {
  const V = { x00186012: 3, x00186014: 3, x00186018: 27, x0018601a: 296, x0018601c: 767, x0018601e: 658, x00186022: 289, x00186024: 4, x00186026: 7, x0018602c: 0.005, x0018602e: -0.64 };
  const ds = (o) => { const f = (t) => o[t]; return { elements: Object.fromEntries(Object.keys(o).map((k) => [k, { length: 8 }])), uint16: f, uint32: f, int32: f, double: f }; };
  const con = (...z) => ({ elements: { x00186011: { items: z.map((o) => ({ dataSet: ds(o) })) } } });
  const [z] = leggiZone(con(V)); assert.ok(D.misurabile(z)); vicino(D.lineaZero(z), 585); vicino(D.velocita(z, 385), 128);
  assert.equal(leggiZone(con({ ...V, x0018601c: 10 })), null);
  assert.equal(D.misurabile(leggiZone(con({ ...V, x0018602e: undefined }))[0]), false);
  assert.equal(leggiZone({ elements: {} }), null); assert.equal(leggiZone(null), null);
});
test('valvole: un clic dà velocità e gradiente, efflusso su valvola aortica, fasce EACVI/ASE ai confini', () => {
  const g = D.misuraPicco(Z, { y: y(-480) }); vicino(g.psv, 480); vicino(g.grad, 92.16); assert.equal(g.sotto, true); assert.equal(D.misuraPicco(Z, { y: y(0) }), null);
  assert.deepEqual([250, 251, 299, 300, 399, 400].map(D.fasciaAo), [0, 1, 1, 2, 2, 3]);
  assert.deepEqual([0.24, 0.25, 0.5, 0.51].map(D.fasciaRapportoAo), [3, 2, 2, 1]);
  const M = [{ vaso: 'lvot', psv: 70 }, { vaso: 'av', psv: 450, grad: 81 }, { vaso: 'av', psv: 480, grad: 92.16 }];
  vicino(D.rapportoAo(M), 70 / 480); assert.equal(D.rapportoAo([M[1]]), null);
  assert.equal(D.testoReferto([M[0], M[2]]), 'Efflusso del ventricolo sinistro: velocità massima 0,7 m/s. Valvola aortica: velocità massima 4,8 m/s, gradiente massimo 92 mmHg. Rapporto tra velocità dell\'efflusso e della valvola aortica 0,15.');
  assert.match(D.testoReferto([M[2]], true), /^Aortic valve: peak velocity 4\.8 m\/s, peak gradient 92 mmHg\.$/);
});
