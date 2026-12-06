// Modelli di referto strutturato (6/12/2026): linee guida internazionali (ESR, ACR, RSNA, sistemi RADS) e SIRM.
// Generati da strumenti_claude/modelli_referto/genera_modelli.py. Qui si controlla che:
//  - i titoli e i «…» non contino nella correzione (togliModello svuota il modello, in italiano e in inglese);
//  - gli esami con radiazioni ionizzanti chiedano la classe di dose (D.Lgs. 101/2020, art. 161 c. 5);
//  - ogni modello abbia conclusioni che rispondono al quesito e i suoi riferimenti in riferimenti.html e riferimenti.en.html.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
const QUI = path.dirname(fileURLToPath(import.meta.url)), WEB = path.join(QUI, '../web');
const { togliModello } = await import(pathToFileURL(path.join(QUI, '../api/logica.mjs')).href);
const IT = JSON.parse(fs.readFileSync(path.join(WEB, 'modelli-referto.json'), 'utf8')).modelli;
const EN = JSON.parse(fs.readFileSync(path.join(WEB, 'lingua/en/modelli-referto.json'), 'utf8')).modelli;
const IONIZZANTI = ['TC', 'RX', 'Mammografia', 'Medicina nucleare'];

test('modelli: titoli e segnaposto non contano nella correzione del referto', () => {
  for (const m of [...IT, ...EN]) assert.equal(togliModello(m.testo), '', `${m.id}: resta del testo dopo togliModello`);
});
test('modelli: classe di dose negli esami con radiazioni ionizzanti', () => {
  for (const [lista, voce] of [[IT, 'CLASSE DI DOSE'], [EN, 'DOSE CLASS']])
    for (const m of lista) if (m.metodiche.some((x) => IONIZZANTI.includes(x))) assert.ok(m.testo.includes(voce), `${m.id}: manca ${voce}`);
});
test('modelli: conclusioni e riferimenti delle linee guida', () => {
  const rif = fs.readFileSync(path.join(WEB, 'riferimenti.html'), 'utf8'), rifEn = fs.readFileSync(path.join(WEB, 'riferimenti.en.html'), 'utf8');
  assert.equal(IT.length, EN.length);
  for (const [i, m] of IT.entries()) {
    assert.equal(EN[i].id, m.id);
    assert.match(m.testo, /^(CONCLUSIONI|DIAGNOSI)\b/m, `${m.id}: mancano le conclusioni`);
    const ancora = (m.fonti || '').split('#')[1];
    assert.ok(ancora && rif.includes(`id="${ancora}"`) && rifEn.includes(`id="${ancora}"`), `${m.id}: riferimenti mancanti (${m.fonti})`);
  }
  for (const id of ['referto-struttura', 'referto-sirm', 'referto-dose', 'referto-urgenti']) assert.ok(rif.includes(`id="${id}"`), id);
});
