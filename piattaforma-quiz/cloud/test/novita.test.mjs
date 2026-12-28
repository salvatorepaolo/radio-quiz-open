// 16/12/2026: novità di ogni pubblicazione (cloud/novita.mjs, pagina web/novita.html)
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
const N = await import('../novita.mjs');
const QUI = new URL('..', import.meta.url);

test('novità: una voce per commit, traduzione dalla riga EN:, «Novità: no» e merge esclusi', () => {
  assert.deepEqual(N.voceDaCommit('Pagina nuova', 'dettagli\nEN: New page\n'), { it: 'Pagina nuova', en: 'New page' });
  assert.deepEqual(N.voceDaCommit('Correzione'), { it: 'Correzione' });
  assert.equal(N.voceDaCommit('Pulizia interna', 'Novità: no'), null);
  assert.equal(N.voceDaCommit("Merge branch 'x'"), null);
  assert.equal(N.voceDaCommit(''), null);
});

test('novità: la pubblicazione nuova va in cima solo se ci sono commit, lo storico resta', () => {
  const prima = { pubblicazioni: [{ versione: '1.532', commit: 'aaa', voci: [{ it: 'x' }] }] };
  const dopo = N.aggiorna(prima, { versione: '1.533', numero: 533, data: '2026-12-16 23:00', commit: 'bbb' }, [{ oggetto: 'Pagina delle novità', corpo: 'EN: What\'s new page' }]);
  assert.equal(dopo.pubblicazioni.length, 2);
  assert.equal(dopo.pubblicazioni[0].versione, '1.533');
  assert.deepEqual(dopo.pubblicazioni[0].voci, [{ it: 'Pagina delle novità', en: "What's new page" }]);
  assert.equal(N.aggiorna(prima, { versione: '1.533', commit: 'aaa' }, []).pubblicazioni.length, 1);
});

test('novità: lo storico in git è valido e la pagina legge novita.json', () => {
  const s = JSON.parse(fs.readFileSync(new URL('novita-storico.json', QUI), 'utf8'));
  assert.ok(Array.isArray(s.pubblicazioni) && s.pubblicazioni.length > 0);
  assert.ok(s.pubblicazioni[0].commit, 'la pubblicazione più recente dello storico deve avere il commit (base per le successive)');
  for (const p of s.pubblicazioni) { assert.ok(p.data); assert.ok(p.voci.length); for (const v of p.voci) { assert.ok(v.it); assert.ok(v.en, 'storico tradotto'); } }
  const h = fs.readFileSync(new URL('web/novita.html', QUI), 'utf8');
  assert.match(h, /src="novita\.js"/); assert.match(fs.readFileSync(new URL('web/novita.js', QUI), 'utf8'), /fetch\('novita\.json'/);
  assert.match(fs.readFileSync(new URL('web/index.html', QUI), 'utf8'), /href="\/novita\.html"/);
});

test('novità: i commit sui casi non svelano diagnosi (riga generica)', () => {
  for (const t of ['Caso 250 in bozza: appendicite complicata', 'Casi 251, 254 visibili', "Revisione «da radiologo» dei casi in bozza 216-221", 'Vetrini: 138 (adenocarcinoma del colon pT1)', 'Tre casi in bozza per le lacune'])
    assert.deepEqual(N.voceDaCommit(t), N.VOCE_CASI, t);
  assert.equal(N.voceDaCommit('Accesso con Microsoft').it, 'Accesso con Microsoft');
  assert.equal(N.voceDaCommit('Pagina «Nuovo caso» a passi').it, 'Pagina «Nuovo caso» a passi', 'il nome della pagina non è un caso');
  // la voce persa della 1.632 si rimette una volta sola
  let e = { pubblicazioni: [{ versione: '1.632', commit: 'aaa', voci: [{ ...N.VOCE_CASI }] }] };
  for (let i = 0; i < 2; i++) e = N.aggiorna(e, { versione: '1.700', commit: 'bbb' }, []);
  assert.deepEqual(e.pubblicazioni[0].voci, [N.RIMESSE['1.632'], N.VOCE_CASI]);
  e = N.aggiorna({ pubblicazioni: [{ versione: '1.660', commit: 'aaa', voci: [{ ...N.VOCE_CASI }] }] }, { versione: '1.700', commit: 'bbb' }, []);
  assert.deepEqual(e.pubblicazioni[0].voci, [N.RIMESSE['1.660']]);
});

test('novità: le voci riservate non entrano e si tolgono da quelle già in elenco', () => {
  assert.equal(N.voceDaCommit('Sezione RISERVATO: calendario'), null);
  const prima = { pubblicazioni: [{ versione: '1.2', commit: 'bbb', voci: [{ it: 'Profilo RISERVATO' }, { it: 'Pagina nuova' }] }, { versione: '1.1', commit: 'aaa', voci: [{ it: 'Casi RISERVATO' }] }] };
  const dopo = N.aggiorna(prima, { versione: '1.3', commit: 'ccc' }, [{ oggetto: 'Bollino RISERVATO', corpo: '' }]);
  assert.deepEqual(dopo.pubblicazioni, [{ versione: '1.2', commit: 'bbb', voci: [{ it: 'Pagina nuova' }] }]);
});

test('una voce sui casi non dice le diagnosi, nemmeno se è già in elenco; le altre hanno l\'inglese', () => {
  const brutta = 'Cinque casi nuovi di urgenza addominale: trauma, sanguinamento, occlusione e colecistite';
  assert.deepEqual(N.voceDaCommit(brutta), N.VOCE_CASI);
  assert.deepEqual(N.aggiorna({ pubblicazioni: [{ versione: '1', voci: [{ it: brutta }] }] }, {}, []).pubblicazioni[0].voci, [N.VOCE_CASI]);
  assert.ok(N.ripulisci({ it: 'Canale WhatsApp tra i link social (20/12)' }).en);
  assert.equal(N.ripulisci({ it: 'Come rispondere ai casi: trova il reperto, scelta multipla o referto, scelti una volta nel profilo' }).it.startsWith('Come'), true);
});
test('novità: «Novità: no» unito all\'oggetto non compare, nemmeno se è già in elenco; il gioco ha il nome nuovo (24/12/2026)', async () => {
  const { voceDaCommit: voce, aggiorna: agg } = await import('../novita.mjs');
  assert.equal(voce('Cambio interno Novità: no'), null);
  const e = agg({ pubblicazioni: [{ versione: '1', voci: [{ it: '«Stanza chiusa» diventa «Il referto perduto» Novità: no' }] }, { versione: '0', voci: [{ it: 'Stanza chiusa: un\'escape room' }] }] }, { versione: '2' }, []);
  assert.equal(e.pubblicazioni.length, 1); assert.match(e.pubblicazioni[0].voci[0].it, /^Il referto perduto/);
});

test('«EN:» senza riga vuota dopo l\'oggetto: italiano e inglese restano separati', () => {
  assert.deepEqual(N.voceDaCommit('Spazio degli autori: 2 GB EN: Author storage: 2 GB', 'nota'), { it: 'Spazio degli autori: 2 GB', en: 'Author storage: 2 GB' });
  assert.deepEqual(N.voceDaCommit('Solo italiano', ''), { it: 'Solo italiano' });
});
