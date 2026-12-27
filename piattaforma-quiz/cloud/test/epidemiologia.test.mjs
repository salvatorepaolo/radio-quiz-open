// 27/12/2026: riga epidemiologica: sede riconosciuta solo quando il tumore è quello del caso; somme e fonti.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { sedeTumore, epidemiologiaDi, DATI, FONTI } from '../api/epidemiologia.mjs';
const c = (titolo_interno, distretto, altro = {}) => ({ titolo_interno, distretto, ...altro });
test('sede del tumore', () => {
  assert.equal(sedeTumore(c('Adenocarcinoma polmonare, frase di prova', 'Torace')), 'polmone');
  assert.equal(sedeTumore(c('Carcinoma della mammella, frase di prova', 'Mammella')), 'mammella');
  assert.equal(sedeTumore(c('Carcinoma del colon, frase di prova', 'Addome')), 'colonretto');
  assert.equal(sedeTumore(c('Carcinoma del retto, frase di prova', 'Pelvi')), 'colonretto');
});
test('niente riga per metastasi, lesioni benigne, dubbi, casi simulati e screening', () => {
  for (const x of [c('Metastasi di prova da carcinoma del colon', 'Fegato'), c('Metastasi di prova da carcinoma polmonare', 'Rachide'), c('Fibroadenoma, non carcinoma', 'Mammella'), c('Fibroadenoma', 'Mammella'),
    c('Massa sospetta per carcinoma', 'Mammella'), c('Caso simulato: carcinoma polmonare', 'Torace'), c('Linfoma', 'Torace'), c("Carcinoma squamoso dell'esofago", 'Esofago'), c('Carcinoma della mammella', 'Mammella', { screening: { livello: 1 } }), {}]) assert.equal(epidemiologiaDi(x), null, JSON.stringify(x));
});
test('i totali sono la somma di uomini e donne; ogni fonte ha un indirizzo sicuro', () => {
  for (const d of Object.values(DATI)) if (d.sessi) assert.equal(d.sessi[0] + d.sessi[1], d.casi);
  for (const f of FONTI) assert.match(f.url, /^https:\/\//);
});
