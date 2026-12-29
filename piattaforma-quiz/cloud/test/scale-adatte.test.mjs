// Scale proposte coerenti con l'esame (scale-indice.js, 29/12/2026): prima la zona esaminata, poi l'organo
import { test } from 'node:test'; import assert from 'node:assert/strict';
import { SCALE_INDICE, scalaAdatta } from '../web/scale-indice.js';
const s = (metodica, distretto, testo = '', client = false) => Object.keys(SCALE_INDICE).filter((k) => scalaAdatta(k, { metodica, distretto, testo, client }));
test('un tumore citato nel quesito non porta le scale del suo organo in un altro esame', () => {
  assert.deepEqual(s('RM', 'Encefalo', 'RM encefalo, carcinoma a cellule renali noto'), ['fazekas']);
  assert.deepEqual(s('TC', 'Rachide', 'metastasi da carcinoma renale'), ['genant']);
  assert.deepEqual(s('TC', 'Encefalo', 'trauma cranico, ischemia?'), []);
});
test('i vasi del collo non propongono la tiroide né il cuore', () => {
  assert.deepEqual(s('Ecografia', 'Collo', 'carotidi, rischio cardiovascolare'), []);
  assert.deepEqual(s('Ecografia', 'Collo', 'nodulo della tiroide'), ['tirads']);
});
test('addome: l\'organo decide, l\'occlusione non propone i segmenti del fegato', () => {
  assert.deepEqual(s('TC', 'Addome', 'Vomito e addome teso da un giorno'), []);
  assert.deepEqual(s('TC', 'Addome', 'trauma dopo caduta'), ['aast']);
  assert.deepEqual(s('TC', 'Addome', 'ipotensione, nessun trauma'), []); assert.deepEqual(s('TC', 'Addome', 'colica renale?'), []); assert.ok(!s('TC', 'Fegato', 'lesione incidentale').includes('aast'));
  const d = s('TC', 'Addome', 'TC torace-addome: massa renale destra e noduli polmonari'); assert.ok(d.includes('fleischner') && d.includes('bosniak') && !d.includes('segmenti'));
  assert.ok(s('TC', 'Fegato', 'lesione').includes('lirads') && !s('TC', 'Fegato', 'lesione').includes('bosniak'));
  assert.ok(s('TC', 'Rene', 'massa').includes('bosniak') && !s('TC', 'Rene', 'massa').includes('segmenti'));
});
test('la metodica conta sempre', () => {
  assert.deepEqual(s('Mammografia', 'Mammella'), ['mammella']); assert.deepEqual(s('RX', 'Torace', 'nodulo'), []); assert.deepEqual(s('RM', 'Prostata'), ['pirads']);
  assert.deepEqual(s('TC', 'Torace', 'tosse'), ['lungrads', 'fleischner']);
});
test('visualizzatore scaricabile: basta la zona, letta dalle descrizioni delle serie', () => {
  const a = s('TC', '', 'CT ABDOMEN addome', true); assert.ok(a.includes('bosniak') && a.includes('segmenti') && !a.includes('fleischner'));
  assert.deepEqual(s('RM', '', 'brain encefalo', true), ['fazekas', 'mcdonald']); assert.deepEqual(s('TC', '', 'Serie 1', true), []);
});
