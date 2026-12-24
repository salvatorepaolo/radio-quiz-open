// 24/12/2026: «Radiografie in serie» (serie rapida e «Prima tu, poi l'IA»): dati, scelta delle immagini, punteggi, pagine
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { serieRapida, serieIA, giudica, riassumi, riassumiIA, spiegaAO } from '../web/serie-rx/calcoli.js';
const WEB = path.join(path.dirname(fileURLToPath(import.meta.url)), '../web'), leggi = (f) => fs.readFileSync(path.join(WEB, f), 'utf8'), D = JSON.parse(leggi('serie-rx/dati.json')), tutte = [...D.A, ...D.B];
const caso = (s) => { s *= 21474837; return () => { s = (s * 1664525 + 1013904223) % 4294967296; return s / 4294967296; }; };
test('serie: ogni immagine esiste, è di un paziente diverso, ha riquadri dentro i bordi e un codice se c\'è frattura', () => {
  assert.equal(new Set(tutte.map((x) => x.f)).size, tutte.length); assert.equal(new Set(tutte.map((x) => x.o.split('/')[0])).size, tutte.length, 'un paziente compare due volte');
  for (const x of tutte) { assert.ok(fs.existsSync(path.join(WEB, 'serie-rx/img', x.f + '.webp')), x.f); for (const b of [...x.b, ...(x.ia || [])]) assert.ok(b[0] < b[2] && b[1] < b[3] && b.every((v) => v >= -0.05 && v <= 1.05), x.f); assert.equal(!!x.b.length, !!x.ao?.length, x.f); }
  for (const x of D.B) { assert.equal(x.k === 'VP' || x.k === 'FN', !!x.b.length); assert.equal(x.k === 'VP' || x.k === 'FP', !!x.ia.length, x.f); }
});
test('serie: 20 e 12 immagini senza doppioni, fratture variabili, errori dell\'IA da 3 a 5, prima quelle mai viste', () => {
  const f = new Set(), n = new Set();
  for (let s = 1; s < 200; s++) { const a = serieRapida(D.A, [], caso(s)), b = serieIA(D.B, [], caso(s)); assert.equal(new Set(a.map((x) => x.f)).size, 20); assert.equal(new Set(b.map((x) => x.f)).size, 12); f.add(a.filter((x) => x.b.length).length); n.add(b.filter((x) => x.k === 'FN' || x.k === 'FP').length); }
  assert.deepEqual([...f].sort((a, b) => a - b), [8, 9, 10, 11, 12]); assert.ok(Math.min(...n) >= 3 && Math.max(...n) <= 5);
  const visti = D.A.filter((x) => x.b.length).slice(0, 40).map((x) => x.f); assert.ok(serieRapida(D.A, visti, caso(3)).every((x) => !visti.includes(x.f)));
});
test('serie: giudizio e conteggi, compreso quanto l\'IA aiuta e inganna', () => {
  const F = { w: 500, h: 900, b: [[0.4, 0.4, 0.6, 0.5]], k: 'FN' }, N = { w: 500, h: 900, b: [], k: 'FP' };
  assert.equal(giudica(F, [0.5, 0.45]), 'vp'); assert.equal(giudica(F, [0.66, 0.45]), 'vp', 'tolleranza per il dito'); assert.equal(giudica(F, [0.9, 0.9]), 'altrove'); assert.equal(giudica(F, null), 'fn'); assert.equal(giudica(N, [0.1, 0.1]), 'fp'); assert.equal(giudica(N, null), 'vn');
  assert.deepEqual(riassumi([{ x: F, g: 'vp' }, { x: F, g: 'altrove' }, { x: N, g: 'vn' }]), { n: 3, f: 2, vp: 1, vn: 1, fp: 0, fn: 0, altrove: 1 });
  const q = riassumiIA([{ x: N, g0: 'vn', g: 'fp' }, { x: F, g0: 'vp', g: 'vp' }, { x: { ...F, k: 'VP' }, g0: 'fn', g: 'vp' }]); assert.deepEqual([q.prima, q.dopo, q.aiuti, q.inganni, q.iaSbaglia, q.resisti], [2, 2, 1, 1, 2, 1]);
});
test('serie: ogni codice AO presente ha una spiegazione in parole, in italiano e in inglese', () => {
  for (const c of new Set(tutte.flatMap((x) => x.ao || []))) for (const en of [false, true]) { const t = spiegaAO(c, en); assert.ok(!t.includes(c) && t.length > 12 && !t.includes('undefined') && !t.includes('null'), `${c}: ${t}`); }
  assert.equal(spiegaAO('23u-E/7'), 'avulsione dello stiloide ulnare'); assert.equal(spiegaAO('23r-E/2.1'), 'distacco epifisario distale del radio, Salter-Harris II');
});
test('serie: pagine senza script in linea, con fonte, avvertenze e collegamenti', () => {
  for (const [f, altra, medico] of [['radiografie-in-serie.html', 'radiografie-in-serie.en.html', /non ancora verificate da un medico/], ['radiografie-in-serie.en.html', 'radiografie-in-serie.html', /not yet verified by a physician/]]) { const s = leggi(f); assert.ok(![...s.matchAll(/<script(?![^>]*\bsrc=)/g)].length); assert.match(s, medico); assert.match(s, /s41597-022-01328-z/); assert.match(s, /CC BY 4\.0/); assert.ok(s.includes(`href="/${altra}"`)); }
  assert.ok(leggi('index.html').includes('/radiografie-in-serie.html'));
});
