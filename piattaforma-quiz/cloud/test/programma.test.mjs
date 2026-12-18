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
    if (c.visibile === false || c.sirm) continue;   // i casi SIRM stanno solo nella loro sezione, non nel programma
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
test('programma: curriculum europeo ESR (2025): ogni argomento ha capitoli validi, ogni capitolo ha argomenti, conteggi per capitolo', async () => {
  assert.ok(P.esr?.capitoli?.length >= 13 && /myesr\.org/.test(P.esr.url), 'capitoli ESR e indirizzo del curriculum');
  const codici = new Set(P.esr.capitoli.map((c) => c.codice));
  for (const c of P.esr.capitoli) assert.match(c.codice, /^B-II?-\d{1,2}$/, c.codice);
  for (const t of temi) { assert.ok(t.esr?.length, `«${t.nome}» senza capitolo ESR`); for (const k of t.esr) assert.ok(codici.has(k), `«${t.nome}»: capitolo ${k} non nell'elenco`); }
  for (const k of codici) assert.ok(temi.some((t) => t.esr.includes(k)), `capitolo ${k} senza argomenti`);
  const m = await import(pathToFileURL(path.join(WEB, 'programma.js')).href);
  const Pp = { esr: { capitoli: [{ codice: 'B-I-4' }, { codice: 'B-I-8' }] }, aree: [{ id: 'u', temi: [{ id: 't1', esr: ['B-I-4'], casi: ['a', 'b'] }, { id: 't2', esr: ['B-I-4', 'B-I-8'], casi: ['b'] }, { id: 't3', esr: ['B-I-8'], casi: [] }] }] };
  const r = m.perCapitolo(Pp, [{ id: 'a' }, { id: 'b' }], { casi: { a: 90, b: 90 } }, 60);
  assert.deepEqual(r.map(({ c, temi: n, casi, conCasi, coperti }) => [c.codice, n, casi, conCasi, coperti]), [['B-I-4', 2, 2, 2, 2], ['B-I-8', 2, 1, 1, 1]]);
  // certificato del curriculum (10/12): tutti i capitoli con casi completati; un capitolo senza casi non conta
  assert.deepEqual(m.statoEsr(r), { capitoli: 2, completi: 2, completo: true });
  assert.deepEqual(r.map((x) => x.superati), [2, 1]);
  const r2 = m.perCapitolo(Pp, [{ id: 'a' }, { id: 'b' }], { casi: { a: 90, b: 20 } }, 60);
  assert.deepEqual(m.statoEsr(r2), { capitoli: 2, completi: 0, completo: false });
  assert.equal(m.statoEsr(m.perCapitolo(Pp, [], {}, 60)).completo, false, 'senza casi niente certificato');
});
test('programma: curriculum ESR a due livelli (11/12): capitoli del livello II, certificato per livello', async () => {
  const liv = (c) => c.livello;
  for (const c of P.esr.capitoli) assert.ok([1, 2].includes(liv(c)), `${c.codice}: livello ${liv(c)}`);
  for (const c of P.esr.capitoli) assert.equal(liv(c), c.codice.startsWith('B-II-') ? 2 : 1, `${c.codice}: livello sbagliato`);
  const l2 = P.esr.capitoli.filter((c) => liv(c) === 2).map((c) => c.codice);
  for (let i = 1; i <= 13; i++) assert.ok(l2.includes(`B-II-${i}`), `manca B-II-${i}`);
  // ogni capitolo del livello II ha almeno un argomento con casi pubblicati
  if (fs.existsSync(CASI)) {
    const vis = new Set(fs.readdirSync(CASI).filter((d) => fs.existsSync(path.join(CASI, d, 'caso.json')) && JSON.parse(fs.readFileSync(path.join(CASI, d, 'caso.json'), 'utf8')).visibile !== false));
    for (const k of l2) assert.ok(temi.some((t) => t.esr.includes(k) && t.casi.some((id) => vis.has(id))), `${k}: nessun caso pubblicato`);
  }
  const m = await import(pathToFileURL(path.join(WEB, 'programma.js')).href);
  const Pp = { esr: { capitoli: [{ codice: 'B-I-4', livello: 1 }, { codice: 'B-II-4', livello: 2 }] }, aree: [{ id: 'u', temi: [{ id: 't1', esr: ['B-I-4'], casi: ['a'] }, { id: 't2', esr: ['B-I-4', 'B-II-4'], casi: ['b'] }] }] };
  const r = m.perCapitolo(Pp, [{ id: 'a' }, { id: 'b' }], { casi: { a: 90, b: 20 } }, 60);
  assert.deepEqual(m.statoEsr(r, 1), { capitoli: 1, completi: 0, completo: false }, 'livello I: t2 non coperto');
  assert.deepEqual(m.statoEsr(r, 2), { capitoli: 1, completi: 0, completo: false });
  const r2 = m.perCapitolo(Pp, [{ id: 'a' }, { id: 'b' }], { casi: { a: 20, b: 90 } }, 60);
  assert.deepEqual(m.statoEsr(r2, 2), { capitoli: 1, completi: 1, completo: true }, 'livello II completo anche se il I non lo è');
  assert.equal(m.statoEsr(r2, 1).completo, false);
  assert.equal(m.livelloCap({ codice: 'B-II-11' }), 2); assert.equal(m.livelloCap({ codice: 'B-I-3' }), 1);
});
