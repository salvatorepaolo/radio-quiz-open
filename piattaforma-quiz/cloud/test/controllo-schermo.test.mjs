// Controllo dello schermo (29/12/2026): le sei prove, il giudizio e i testi in inglese
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { PROVE, valuta, sottile, zona, mescola } from '../web/controllo-schermo.js';
const tutte = (f) => PROVE.map((prova) => ({ prova, giusta: f(prova) }));
test('schermo: tre fondi, due differenze ciascuno, livelli tra 0 e 255', () => {
  for (const z of ['scuri', 'medi', 'chiari']) assert.deepEqual(PROVE.filter((p) => zona(p) === z).map(sottile), [false, true], z);
  for (const p of PROVE) { assert.notEqual(p.fondo, p.segno); assert.ok(p.segno >= 0 && p.segno <= 255); }
});
test('schermo: giudizio', () => {
  assert.deepEqual(valuta(tutte(() => true)), { livello: 'ok', zone: [] });
  assert.deepEqual(valuta(tutte((p) => !(sottile(p) && zona(p) === 'scuri'))), { livello: 'sottili', zone: ['scuri'] });
  assert.deepEqual(valuta(tutte((p) => zona(p) !== 'chiari')), { livello: 'grossi', zone: ['chiari'] });
  assert.equal(valuta(tutte(() => false)).zone.length, 3);
});
test('schermo: mescola conserva le prove', () => { assert.deepEqual(new Set(mescola(PROVE)), new Set(PROVE)); assert.equal(mescola(PROVE).length, 6); });
test('schermo: ogni testo ha la traduzione, modulo nella cache del client, riferimenti nelle due lingue', () => {
  const leggi = (f) => fs.readFileSync(new URL('../web/' + f, import.meta.url), 'utf8'), js = leggi('controllo-schermo.js'), en = JSON.parse(leggi('lingua/en.json'));
  const testi = [...js.matchAll(/>([^<>${}`]*[a-zà-ù]{3}[^<>${}`]*)</g)].map((m) => m[1].trim()).concat([...js.matchAll(/: ?\['([^']+)', '([^']+)'\]/g)].flatMap((m) => [m[1], m[2]]), [...js.matchAll(/(?:scuri|medi|chiari): '([^']+)'/g)].map((m) => m[1])).filter((t) => t && !/[();=]|^p\.|p\.fondo/.test(t));
  assert.ok(testi.length > 20, String(testi.length)); assert.deepEqual(testi.filter((t) => !(t in en)), []);
  assert.ok(leggi('client/sw.js').includes("'/controllo-schermo.js'"));
  for (const f of ['riferimenti.html', 'riferimenti.en.html']) assert.ok(leggi(f).includes('id="schermo"'));
});
