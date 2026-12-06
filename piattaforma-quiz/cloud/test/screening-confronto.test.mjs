// 6/12/2026: confronto dello screening con la media dei lettori (primo tentativo, niente amministratore, niente chi chiede)
import test from 'node:test';
import assert from 'node:assert/strict';
import { confrontoScreening } from '../api/logica.mjs';

const cl = { 'caso-scr-001': 'cancro', 'caso-scr-002': 'normale' };
const r = (account, caso, scelte, data, ruolo = 'specializzando') => ({ account, caso, scelte, data, ruolo });
test('primo tentativo e richiami (Positivo o Incerto)', () => {
  const righe = [
    r('a', 'caso-scr-001', 'Positivo: richiamo | Mammella sinistra', '2026-12-06 10:00'),
    r('a', 'caso-scr-001', 'Negativo: nessun reperto', '2026-12-06 11:00'),        // secondo tentativo: ignorato
    r('b', 'caso-scr-001', 'Negativo: nessun reperto', '2026-12-06 10:00'),
    r('c', 'caso-scr-001', 'Incerto: reperto dubbio', '2026-12-06 10:00'),
    r('d', 'caso-scr-002', 'Mammella destra | Positivo: richiamo', '2026-12-06 10:00'),
    r('x', 'caso-scr-002', 'Positivo: richiamo', '2026-12-06 10:00', 'admin'),       // amministratore: ignorato
    r('io', 'caso-scr-002', 'Positivo: richiamo', '2026-12-06 10:00'),               // chi chiede: escluso
    r('a', 'caso-tcia-001', 'Positivo', '2026-12-06 10:00'),                          // non screening
  ];
  const o = confrontoScreening(righe, cl, 'io');
  assert.deepEqual(o.casi, { 'caso-scr-001': { n: 3, r: 2 }, 'caso-scr-002': { n: 1, r: 1 } });
  assert.deepEqual(o.lettori, []);   // nessuno con almeno 10 esami
});
test('lettori con almeno 10 esami: sensibilità, specificità e richiami', () => {
  const casi = {}, righe = [];
  for (let i = 0; i < 10; i++) { const id = `caso-scr-0${10 + i}`; casi[id] = i < 4 ? 'cancro' : 'normale';
    righe.push(r('a', id, i < 3 || i === 9 ? 'Positivo' : 'Negativo', '2026-12-06 10:00')); }
  const o = confrontoScreening(righe, casi);
  assert.deepEqual(o.lettori, [{ sens: 75, spec: 83, rr: 40 }]);
});
