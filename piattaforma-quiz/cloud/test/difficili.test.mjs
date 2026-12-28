// 28/12/2026: pagina dei casi difficili: quali casi entrano e in che ordine
import { test } from 'node:test'; import assert from 'node:assert/strict';
globalThis.window = { fetch() {} }; globalThis.location = { search: '?lang=it', hash: '', hostname: '' }; globalThis.document = { documentElement: { classList: { add() {}, remove() {} } }, querySelector: () => null, getElementById: () => null, body: null, addEventListener() {} };
const { difficili, ordina } = await import('../web/difficili.js');
const c = (id, x = {}) => ({ id, difficolta: 'Avanzato', modalita: 'TC', ...x });
test('entrano solo i casi avanzati e visibili, senza screening, vetrini e commentati', () => {
  const l = [c('a'), c('b', { difficolta: 'Base' }), c('c', { visibile: false }), c('d', { screening: true }), c('e', { modalita: 'Vetrini' }), c('f', { commentato: true }), c('g', { visibile: true })];
  assert.deepEqual(difficili(l).map((x) => x.id), ['a', 'g']); assert.deepEqual(difficili(undefined), []);
});
test('prima quelli da fare, poi per media più bassa; la media vale solo se calcolata dalle risposte', () => {
  const l = [c('a'), c('b', { difficoltaAuto: true, media: 45 }), c('c', { difficoltaAuto: true, media: 20 }), c('d', { media: 5 }), c('e', { difficoltaAuto: true, media: 1 })];
  assert.deepEqual(ordina(l, { e: 0 }).map((x) => x.id), ['c', 'b', 'a', 'd', 'e']);
});
