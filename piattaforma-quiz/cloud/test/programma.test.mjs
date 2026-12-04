// Programma per problemi clinici (web/programma.json, web/programma.js): ogni caso pubblicato sta in almeno un argomento,
// nessun argomento punta a casi inesistenti, gli argomenti non sono diagnosi «esame normale»; stato di un argomento.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath, pathToFileURL } from 'node:url';
const QUI = path.dirname(fileURLToPath(import.meta.url)), WEB = path.join(QUI, '../web'), CASI = path.resolve(process.env.CASI || path.join(QUI, '../../casi-free'));
const P = JSON.parse(fs.readFileSync(path.join(WEB, 'programma.json'), 'utf8'));
const temi = P.aree.flatMap((a) => a.temi), nelProgramma = new Set(temi.flatMap((t) => t.casi));

test('programma: id unici, casi esistenti, argomenti non rivelatori', () => {
  const ids = temi.map((t) => t.id); assert.equal(new Set(ids).size, ids.length, 'id di argomento ripetuti');
  for (const t of temi) assert.doesNotMatch(t.nome, /normale|negativ/i, `«${t.nome}» rivela la risposta`);
  if (!fs.existsSync(CASI)) return;
  const esistenti = new Set(fs.readdirSync(CASI).filter((d) => d.startsWith('caso-') && fs.existsSync(path.join(CASI, d, 'caso.json'))));
  for (const id of nelProgramma) assert.ok(esistenti.has(id), `${id} nel programma ma non nei casi`);
  for (const id of esistenti) {
    const c = JSON.parse(fs.readFileSync(path.join(CASI, id, 'caso.json'), 'utf8'));
    if (c.visibile === false) continue;
    assert.ok(nelProgramma.has(id), `${id} («${c.titolo}») non è in nessun argomento di web/programma.json`);
  }
});
test('programma: stato di un argomento (svolti, superati, prima i nuovi dai più semplici, poi quelli da rifare)', async () => {
  const m = await import(pathToFileURL(path.join(WEB, 'programma.js')).href);
  const elenco = [{ id: 'a', difficolta: 'Avanzato' }, { id: 'b', difficolta: 'Base' }, { id: 'c' }, { id: 'd' }];
  const st = m.statoTema({ casi: ['a', 'b', 'c', 'd', 'x'] }, elenco, { casi: { c: 80, d: 30 } }, 60);
  assert.deepEqual(st.casi, ['a', 'b', 'c', 'd']); assert.deepEqual(st.fatti, ['c', 'd']); assert.deepEqual(st.superati, ['c']);
  assert.deepEqual(st.proposta, ['b', 'a', 'd']);
  assert.deepEqual(m.statoTema({ casi: ['a'] }, elenco, null, 60).proposta, ['a']);
});
test('programma: ogni argomento ha un anno di corso da 1 a 4, e ogni anno ha argomenti', () => {
  for (const t of temi) assert.ok([1, 2, 3, 4].includes(t.anno), `«${t.nome}»: anno ${t.anno}`);
  for (const n of [1, 2, 3, 4]) assert.ok(temi.some((t) => t.anno === n), `nessun argomento del ${n}° anno`);
});
test('programma: coperto, riepilogo per anno e per area, migliori punteggi dai risultati', async () => {
  const m = await import(pathToFileURL(path.join(WEB, 'programma.js')).href);
  const elenco = ['a', 'b', 'c', 'd', 'e'].map((id) => ({ id }));
  // coperto: almeno 3 superati, o tutti se i casi sono meno di 3
  assert.equal(m.statoTema({ casi: ['a', 'b', 'c', 'd'] }, elenco, { casi: { a: 70, b: 80, c: 90 } }, 60).coperto, true);
  assert.equal(m.statoTema({ casi: ['a', 'b', 'c', 'd'] }, elenco, { casi: { a: 70, b: 80, c: 10 } }, 60).coperto, false);
  assert.equal(m.statoTema({ casi: ['a', 'b'] }, elenco, { casi: { a: 70, b: 80 } }, 60).coperto, true);
  assert.equal(m.statoTema({ casi: ['x'] }, elenco, { casi: {} }, 60).coperto, false);
  const P = { aree: [{ id: 'u', nome: 'U', temi: [{ id: 't1', anno: 1, casi: ['a'] }, { id: 't2', anno: 2, casi: ['b', 'c'] }, { id: 't3', anno: 2, casi: ['z'] }] },
    { id: 'v', nome: 'V', temi: [{ id: 't4', anno: 3, casi: ['d', 'e'] }] }] };
  const g = { casi: { a: 100, b: 90, c: 20 } };
  const R = m.riepilogo(P, elenco, g, 60, 2);
  assert.deepEqual(R.perAnno[1], { conCasi: 1, coperti: 1 }); assert.deepEqual(R.perAnno[2], { conCasi: 1, coperti: 0 }); assert.deepEqual(R.perAnno[3], { conCasi: 1, coperti: 0 });
  assert.equal(R.conCasi, 2); assert.equal(R.coperti, 1); assert.equal(R.affrontati, 2);
  assert.equal(R.aree[1].temi.length, 0, 'fino al 2° anno: niente argomenti del 3°');
  assert.equal(R.aree[0].completa, false);
  assert.equal(m.riepilogo(P, elenco, { casi: { a: 100, b: 90, c: 70 } }, 60, 0).aree[0].completa, true, 'area completa: tutti gli argomenti con casi coperti');
  assert.equal(m.annoDi({ anno: '3' }), 3); assert.equal(m.annoDi({ anno: '5' }), 0); assert.equal(m.annoDi(null), 0);
  const righe = [{ account: 'p', caso: 'a', punteggio: 40 }, { account: 'p', caso: 'a', punteggio: 85 }, { account: 'q', caso: 'b', punteggio: 99 }];
  assert.deepEqual(m.migliori(righe, 'p'), { casi: { a: 85 } });
});
