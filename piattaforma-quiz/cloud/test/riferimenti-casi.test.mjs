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
  const senza = [];
  for (const d of fs.readdirSync(CASI)) {
    const f = path.join(CASI, d, 'caso.json'); if (!fs.existsSync(f)) continue;
    const c = JSON.parse(fs.readFileSync(f, 'utf8')); if (c.visibile === false) continue;
    const r = c.riferimenti || [];
    if (!r.length || !r.some((x) => x.tipo === 'i' || x.tipo === 'n')) senza.push(c.id);
    assert.deepEqual(L.pulisciRiferimenti(r), r, `${c.id}: riferimenti non puliti`);
  }
  assert.deepEqual(senza, [], 'casi visibili senza linee guida');
});
