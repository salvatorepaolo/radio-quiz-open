// Riferimenti dei casi (7/12): linee guida nazionali, internazionali e letteratura, puliti e visibili solo dopo la risposta.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
const QUI = path.dirname(fileURLToPath(import.meta.url));
const L = await import(pathToFileURL(path.join(QUI, '../api/logica.mjs')).href);
const CASI = path.join(QUI, '../../casi-free');

test('pulisciRiferimenti: tipo, testo, DOI e indirizzo controllati', () => {
  const r = L.pulisciRiferimenti([
    { tipo: 'n', testo: 'AIOM <b>linee guida</b>', url: 'https://www.aiom.it/' },
    { tipo: 'x', testo: 'Articolo', doi: '10.1148/radiol.2017161659' },
    { tipo: 'i', testo: 'Cattivo', doi: 'javascript:alert(1)', url: 'http://non-sicuro.it' },
    { tipo: 'i', testo: '   ' }, null]);
  assert.equal(r.length, 3);
  assert.deepEqual(r[0], { tipo: 'n', testo: 'AIOM  b linee guida /b', url: 'https://www.aiom.it/' });
  assert.equal(r[1].tipo, 'l'); assert.equal(r[1].doi, '10.1148/radiol.2017161659');
  assert.equal(r[2].doi, undefined); assert.equal(r[2].url, undefined);
  assert.equal(L.pulisciRiferimenti(Array(30).fill({ testo: 'x' })).length, 20);
});

test('ogni caso visibile ha linee guida o letteratura, con DOI e indirizzi validi', () => {
  const senza = [], diverse = [];
  for (const d of fs.readdirSync(CASI)) {
    const f = path.join(CASI, d, 'caso.json'); if (!fs.existsSync(f)) continue;
    const c = JSON.parse(fs.readFileSync(f, 'utf8')); if (c.visibile === false) continue;
    // 8/12: riferimenti propri (assegna_casi.py) oppure predefiniti dalle regole: un caso nuovo non ferma più i test
    const r = c.riferimenti?.length ? c.riferimenti : L.riferimentiPredefiniti(c);
    if (!r.length || !r.some((x) => x.tipo === 'i' || x.tipo === 'n')) senza.push(c.id);
    assert.deepEqual(L.pulisciRiferimenti(r), r, `${c.id}: riferimenti non puliti`);
    // le regole (usate per i casi nuovi) danno, sui casi già curati, almeno una voce in comune con quelle scelte a mano
    if (c.riferimenti?.length && !c.sirm) {   // 18/12: i casi SIRM citano il documento SIRM del loro modello di referto
      const pred = new Set(L.riferimentiPredefiniti(c).map((x) => x.testo));
      if (!c.riferimenti.some((x) => pred.has(x.testo))) diverse.push(c.id);
    }
  }
  assert.deepEqual(senza, [], 'casi visibili senza linee guida');
  assert.deepEqual(diverse, [], 'regole dei casi nuovi in disaccordo con i riferimenti scelti a mano');
});

test('caso nuovo senza riferimenti: linee guida predefinite dalle regole (8/12)', () => {
  const testi = (c) => L.riferimentiPredefiniti(c).map((x) => x.testo).join(' | ');
  assert.match(testi({ titolo_interno: 'Nodulo polmonare solido di 7 mm del lobo superiore destro', distretto: 'Torace' }), /Fleischner/);
  assert.match(testi({ titolo_interno: 'Massa surrenalica sinistra di 3 cm', distretto: 'Addome' }), /adrenal/i);
  assert.match(testi({ titolo_interno: 'Carcinoma renale a cellule chiare con metastasi polmonari', distretto: 'Addome' }), /renal cell carcinoma/);
  assert.match(testi({ titolo: 'Caso', distretto: 'Mammella', modalita: 'Mammografia' }), /BI-RADS/);
  assert.match(testi({ titolo: 'Caso', screening: { livello: 2 } }), /EUSOBI/);
  const generico = L.riferimentiPredefiniti({ titolo: 'Caso senza parole note', distretto: 'Altro' });
  assert.ok(generico.length >= 2 && generico.some((x) => x.tipo === 'n'), 'raccomandazioni generali con almeno una nazionale');
});
