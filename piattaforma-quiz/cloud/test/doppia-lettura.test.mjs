// 6/12/2026: doppia lettura dello screening — lettura alla cieca, consenso, arbitrato del terzo lettore, indicatori
import test from 'node:test';
import assert from 'node:assert/strict';
import { statoDoppia, letturaScreening } from '../api/logica.mjs';

const casiPerId = { 'caso-scr-001': { screening: { classe: 'cancro', lesioni: [{ lato: 'sn' }] } }, 'caso-scr-002': { screening: { classe: 'normale' } }, 'caso-scr-003': { screening: { classe: 'normale' } } };
const s = (consenso = {}) => ({ codice: 'ABCDEFGH', creata: '2026-12-06 20:00', casi: ['caso-scr-001', 'caso-scr-002', 'caso-scr-003'], doppia: { minuti: 3, consenso } });
const A = { account: 'a', nome: 'Anna', dal: '2026-12-06 20:00' }, B = { account: 'b', nome: 'Bruno', dal: '2026-12-06 20:05' }, T = { account: 't', nome: 'Tea', dal: '2026-12-06 21:00', ruolo: 'arbitro' };
const r = (account, caso, scelte, data = '2026-12-06 20:10') => ({ account, caso, scelte, data });
const righe = [
  r('a', 'caso-scr-001', 'Positivo: richiamo | Mammella sinistra | Massa o asimmetria'), r('b', 'caso-scr-001', 'Positivo: richiamo | Mammella sinistra | Microcalcificazioni'),
  r('a', 'caso-scr-002', 'Negativo: nessun reperto'), r('b', 'caso-scr-002', 'Incerto: reperto dubbio | Mammella destra'),
  r('a', 'caso-scr-003', 'Negativo: nessun reperto'),
  r('b', 'caso-scr-003', 'Negativo: nessun reperto', '2026-12-06 19:00'),   // prima dell'ingresso: non conta
];
test('lettura dalle scelte', () => {
  assert.deepEqual(letturaScreening('Incerto: x | Mammella destra | Distorsione architetturale'), { esito: 'incerto', richiamo: true, mammella: 'Mammella destra', reperto: 'Distorsione architetturale' });
});
test('alla cieca finché tutti e due non hanno finito', () => {
  const st = statoDoppia(s(), [A, B], righe, casiPerId, 'a');
  assert.equal(st.finiti, false); assert.deepEqual(st.lettori.map((x) => x.fatti), [3, 2]);
  assert.ok(st.casi.every((c) => !('b' in c) && !('classe' in c)));
  assert.equal(st.casi[0].mia.esito, 'positivo');
});
test('discordanze, arbitrato e indicatori', () => {
  const tutte = [...righe, r('b', 'caso-scr-003', 'Negativo: nessun reperto', '2026-12-06 20:20')];
  let st = statoDoppia(s(), [A, B], tutte, casiPerId, 'b');
  assert.equal(st.finiti, true); assert.equal(st.discordi, 1); assert.equal(st.consensoFatto, false); assert.ok(!('classe' in st.casi[0]));
  st = statoDoppia(s({ 'caso-scr-002': { arbitrato: true } }), [A, B, T], tutte, casiPerId, 't');
  assert.equal(st.sonoArbitro, true); assert.equal(st.inArbitrato, 1); assert.equal(st.lettori.length, 2); assert.equal(st.consensoFatto, false);
  st = statoDoppia(s({ 'caso-scr-002': { esito: 'negativo', arbitrato: true, tipo: 'arbitrato', da: 'Tea' } }), [A, B, T], tutte, casiPerId, 'a');
  assert.equal(st.consensoFatto, true); assert.equal(st.casi[0].classe, 'cancro');
  assert.deepEqual([st.metriche.a.spec, st.metriche.b.spec, st.metriche.consenso.spec], [100, 50, 100]);
  assert.equal(st.metriche.consenso.sens, 100);
  assert.deepEqual(st.audit, { discordanza: 33.3, arbitrati: 1, tumoriUnoSolo: 0, recuperati: 0 });
  assert.equal(st.casi[0].latoDiverso, undefined);
});
