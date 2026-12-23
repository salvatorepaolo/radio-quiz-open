// formazione.test.mjs (17/12/2026): dati anonimi sulla formazione (api/formazione.mjs)
import test from 'node:test'; import assert from 'node:assert/strict';
import { datiFormazione } from '../api/formazione.mjs';

const casi = new Map([['c1', { id: 'c1', distretto: 'Torace', modalita: 'TC' }], ['c2', { id: 'c2', distretto: 'Addome', modalita: 'TC' }]]);
const persone = Array.from({ length: 6 }, (_, i) => ({ id: 'p' + i, categoria: 'specializzando', anno: String(1 + (i % 2)), nome: 'Nome ' + i }));
const account = new Map([...persone, { id: 'r', categoria: 'radiologo' }].map((a) => [a.id, a]));
const op = (manca, distr) => [{ t: 'Embolia', tipo: 'principale', s: !manca }, { t: 'Polmonite', tipo: 'distrattore', s: distr }];

test('primo tentativo, soglia minima, reperto mancato e distrattori più scelti, per anno', () => {
  const righe = [];
  persone.forEach((p, i) => {
    righe.push({ account: p.id, caso: 'c1', data: `2026-12-01 10:0${i}`, punteggio: i < 3 ? 0 : 100, perfetta: i >= 3, opzioni: op(i < 3, i < 4), dettagli: {} });
    righe.push({ account: p.id, caso: 'c1', data: `2026-12-02 10:0${i}`, punteggio: 100, perfetta: true, opzioni: op(false, false), dettagli: {} });   // secondo tentativo: non conta
    righe.push({ account: p.id, caso: 'c1', data: `2026-12-03 10:0${i}`, punteggio: i % 2 ? 100 : 0, loc: i % 2 ? 'centrato' : 'mancato', dettagli: { modo: 'reperto' } });
  });
  righe.push({ account: 'p0', caso: 'c2', data: '2026-12-01 11:00', punteggio: 50, opzioni: [], dettagli: {} });   // Addome: 1 persona → nascosto
  righe.push({ account: 'r', caso: 'c1', data: '2026-12-01 09:00', punteggio: 0, opzioni: op(true, true), dettagli: {} });   // radiologo: fuori
  const d = datiFormazione(righe, account, casi);
  const t = d.distretti.find((x) => x.nome === 'Torace');
  assert.equal(t.persone, 6); assert.equal(t.tentativi, 12);
  assert.equal(t.principaleMancato, 50); assert.equal(t.repertoTrovato, 50);
  assert.deepEqual(t.errori, [{ testo: 'Polmonite', quota: 67 }]);
  assert.ok(!d.distretti.some((x) => x.nome === 'Addome'), 'gruppi con meno di 5 persone nascosti'); assert.equal(d.nascosti, 1);
  assert.equal(d.anni.length, 0, 'anni con 3 persone ciascuno: sotto la soglia');
  assert.ok(!JSON.stringify(d).includes('Nome '), 'mai nomi');
  const tutti = datiFormazione(righe, account, casi, { categoria: '' });
  assert.equal(tutti.distretti.find((x) => x.nome === 'Torace').persone, 7);
});
