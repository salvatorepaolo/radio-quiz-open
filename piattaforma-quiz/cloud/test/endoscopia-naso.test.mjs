// 23/12/2026: pagina «Endoscopia del naso» (italiano e inglese), dati e collegamenti
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const WEB = path.join(path.dirname(fileURLToPath(import.meta.url)), '../web'), leggi = (f) => fs.readFileSync(path.join(WEB, f), 'utf8');
test('endoscopia del naso: pagine senza script in linea, con avvertenze, fonte e collegamenti tra le lingue', () => {
  for (const [f, altra, medico] of [['endoscopia-naso.html', 'endoscopia-naso.en.html', /non ancora verificati da un medico/], ['endoscopia-naso.en.html', 'endoscopia-naso.html', /not yet verified by a physician/]]) {
    const s = leggi(f); assert.ok(![...s.matchAll(/<script(?![^>]*\bsrc=)/g)].length, 'niente script in linea (CSP)'); assert.match(s, medico);
    assert.match(s, /dispositivo medico|medical device/); assert.match(s, /zenodo\.13893419/); assert.match(s, /CC BY 4\.0/); assert.ok(s.includes(`href="/${altra}"`)); assert.ok(!/https:\/\/(fonts|cdn)/.test(s));
    const ids = new Set([...s.matchAll(/id="([^"]+)"/g)].map((m) => m[1])); for (const [, id] of leggi('endoscopia-naso/naso.js').matchAll(/\$\('([a-z-]+)'\)/g)) assert.ok(ids.has(id), `${f}: manca #${id}`);
  }
  assert.ok(leggi('index.html').includes('/endoscopia-naso.html')); assert.ok(leggi('licenze.html').includes('NasalSeg'));
});
test('endoscopia del naso: percorsi ed etichette dentro il volume; il margine posteriore del setto sta alla coana', () => {
  const { VIE, ANC } = JSON.parse(leggi('endoscopia-naso/dati.json')), MM = [66.5, 101.5, 76.5], js = leggi('endoscopia-naso/naso.js');
  assert.deepEqual(Object.keys(VIE).sort(), ['dx', 'sx', 'sxm']);
  for (const v of Object.keys(VIE)) {
    for (const p of [...VIE[v], ...Object.values(ANC[v]).flat()]) p.forEach((x, k) => assert.ok(x >= 0 && x <= MM[k], `${v}: ${p}`));
    assert.ok(ANC[v].coana.every((p) => p[1] > 70 && p[1] < 76), 'coana'); assert.ok(ANC[v].toroS.every((p) => p[0] > 40) && (ANC[v].toroD || []).every((p) => p[0] < 25), 'lato dei tori tubarici');
    for (const n of Object.keys(ANC[v])) assert.ok(js.includes(`${n}:L(`), `nome per ${n}`);
  }
});
