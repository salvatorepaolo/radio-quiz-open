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
