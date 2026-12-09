#!/usr/bin/env node
// 7/12/2026: dati che identificano il paziente nei TESTI dei casi preparati sul Mac (caso.json di casi-free o di
// un'altra cartella). Stesse regole del sito (cloud/api/dati-personali.mjs), così i casi pubblicati dal Mac sono puliti
// come quelli salvati dall'editor online.
//   node strumenti/pulisci_dati_casi.mjs [cartella dei casi]            → elenco (solo forme mascherate), nessuna modifica
//   node strumenti/pulisci_dati_casi.mjs [cartella] --applica [caso…]   → sostituisce con [nome], [data]… (copia .bak_dp)
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
const QUI = path.dirname(fileURLToPath(import.meta.url));
const { controllaCaso, pulisciTestiCaso, riassunto, daDatasetPubblico } = await import(pathToFileURL(path.join(QUI, '../cloud/api/dati-personali.mjs')).href);
const arg = process.argv.slice(2);
const applica = arg.includes('--applica');
const resto = arg.filter((x) => x !== '--applica');
const CARTELLA = path.resolve(resto[0] && !resto[0].startsWith('caso-') ? resto.shift() : path.join(QUI, '../casi-free'));
const scelti = new Set(resto);
let n = 0, puliti = 0;
for (const d of fs.readdirSync(CARTELLA).sort()) {
  const f = path.join(CARTELLA, d, 'caso.json');
  if (!fs.existsSync(f) || (scelti.size && !scelti.has(d))) continue;
  const caso = JSON.parse(fs.readFileSync(f, 'utf8'));
  if (daDatasetPubblico(caso) && !process.env.ANCHE_PUBBLICI) continue;   // dataset pubblici: restano come sono (ANCHE_PUBBLICI=1 per vederli)
  const voci = controllaCaso(caso);
  if (!voci.length) continue;
  n++;
  console.log(`${d}: ${riassunto(voci)}`);
  for (const v of voci) console.log(`   ${v.campo}  ${v.tipo}  ${v.forma}`);
  if (applica) {
    fs.copyFileSync(f, f + '.bak_dp');
    fs.writeFileSync(f, JSON.stringify(pulisciTestiCaso(caso).caso, null, 2) + '\n');
    puliti++;
  }
}
console.log(n ? `\n${n} casi con possibili dati personali${applica ? `; puliti ${puliti} (copia in caso.json.bak_dp)` : ' — per toglierli: --applica [casi]'}` : 'Nessun dato personale nei testi dei casi.');
