// «Analisi e IA»: solo gli strumenti della zona esaminata; calcio coronarico senza risultato finché non si misura (2/1/2027)
import { test } from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs';
import { strumentoAdatto, organi } from '../web/scale-indice.js';
const TUTTI = ['btn-coronarie-ia', 'ftc', 'calcio', 'btn-costole', 'btn-perfusione'], s = (distretto, testo = '') => TUTTI.filter((k) => strumentoAdatto(k, { distretto, testo: testo + ' ' + organi(testo) }));
test('ogni zona ha i suoi strumenti', () => {
  assert.deepEqual(s('Addome', 'Vomito e addome teso da un giorno'), []);
  assert.deepEqual(s('Torace', 'TC del torace'), ['calcio', 'btn-costole']); assert.deepEqual(s('Cuore', 'Cardio-TC'), ['btn-coronarie-ia', 'ftc', 'calcio']);
  assert.deepEqual(s('Encefalo'), ['btn-perfusione']); assert.ok(s('Addome', 'TC torace-addome').includes('btn-costole'));
});
test('zona non riconosciuta: restano tutti', () => { assert.deepEqual(s('Informatica'), TUTTI); assert.deepEqual(s('', 'Serie 1'), TUTTI); });
test('visualizzatore scaricabile: zona dalle descrizioni in inglese', () => { assert.deepEqual(s('', 'CT ABDOMEN'), []); assert.deepEqual(s('', 'CHEST 1.0'), ['calcio', 'btn-costole']); });
test('età ossea solo per il polso e la mano', () => {
  const e = (d, t) => strumentoAdatto('btn-eta-ossea', { distretto: d, testo: t });
  assert.ok(e('Muscolo-scheletrico', 'RX polso destro')); assert.ok(e('Muscolo-scheletrico', 'Trauma')); assert.ok(!e('Torace', 'RX del torace')); assert.ok(!e('Muscolo-scheletrico', 'RX del femore'));
});
test('gli altri strumenti non dipendono dalla zona', () => { for (const k of ['btn-vertebre', 'anatomia', 'btn-fratture', 'cobb']) assert.ok(strumentoAdatto(k, { distretto: 'Addome' })); });
test('calcio coronarico: le arterie partono senza valore', () => {
  const a = fs.readFileSync(new URL('../web/app.js', import.meta.url), 'utf8'); assert.equal(a.split('{ TCS: null, IVA: null, CX: null, CD: null }').length, 3); assert.ok(!a.includes('{ TCS: 0, IVA: 0'));
});
