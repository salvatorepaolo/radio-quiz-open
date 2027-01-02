// 2/1/2027: percorsi clinici dalla richiesta al vetrino: stessa struttura nelle due lingue, immagini presenti, pagine con avvertenze e licenze
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import it from '../web/percorsi-clinici/dati-it.js';
import en from '../web/percorsi-clinici/dati-en.js';
import { SERIE } from '../web/percorsi-clinici/percorsi.js';
const WEB = path.join(path.dirname(fileURLToPath(import.meta.url)), '../web');
test('percorsi clinici: italiano e inglese con le stesse tappe e le stesse risposte giuste', () => {
  assert.deepEqual(Object.keys(it), Object.keys(en)); assert.deepEqual(Object.keys(it), Object.keys(SERIE));
  const forma = (x) => ({ serie: x.serie.map((s) => s && s.length), tappe: x.tappe.map((t) => [t.chi, !!t.nota, t.o.map((o) => o[1])]), sez: x.sez.length, chi: Object.keys(x.chi) });
  for (const k in it) {
    assert.deepEqual(forma(it[k]), forma(en[k]), k);
    for (const d of [it[k], en[k]]) for (const t of d.tappe) { assert.ok(d.chi[t.chi] && t.n && t.d && t.q, t.n); assert.ok(t.o.some((o) => o[1]) && t.o.some((o) => !o[1]), t.n); for (const o of t.o) assert.ok(o[0] && /[.?!]$/.test(o[2]), o[0]); }
    const href = (d) => [...JSON.stringify(d).matchAll(/https:[^"\\]+/g)].map((m) => m[0].replace('deed.it', '')); assert.deepEqual(href(it[k]), href(en[k]), 'stessi riferimenti');
  }
});
test('percorsi clinici: ogni serie ha un nome e tutte le immagini, e il percorso finisce con il vetrino', () => {
  for (const k in SERIE) {
    assert.equal(SERIE[k].length, it[k].tappe.length); const usate = new Set();
    SERIE[k].forEach((s, n) => { assert.equal(s && s.length, it[k].serie[n] && it[k].serie[n].length, `${k} ${n}`); for (const [f, segni] of s || []) { for (const x of f.flatMap((y) => y.split('+'))) { usate.add(x + '.webp'); } for (const g of segni || []) assert.ok(g.length === 6 && g[1] < f.length && g.slice(2).every((v) => v > 0 && v < 100)); } });
    assert.deepEqual([...usate].sort(), fs.readdirSync(path.join(WEB, 'percorsi-clinici', k)).filter((f) => !f.startsWith('.')).sort(), 'né mancanti né di troppo');
    assert.ok(SERIE[k].at(-1)[0][0][0] === 'v0');
  }
});
test('percorsi clinici: le zone del fegato e il sottotipo, non certi nei dati, non decidono una risposta', () => {
  for (const t of it.rene.tappe) for (const o of t.o) assert.doesNotMatch(o[0], /iperplasia|adenoma|cellule chiare|lesioni/i);
});
test('percorsi clinici: pagine senza script in linea, con avvertenza e licenze; carta in Giochi', () => {
  for (const [f, re] of [['percorsi-clinici.html', /non ancora verificati da un medico/], ['percorsi-clinici.en.html', /not yet been checked by a physician/]]) { const s = fs.readFileSync(path.join(WEB, f), 'utf8'); assert.match(s, re); assert.match(s, /id="indietro"/); assert.match(s, /id="esci" href="\/(\?lang=en)?#\/giochi"/); assert.ok(![...s.matchAll(/<script(?![^>]*\bsrc=)/g)].length); }
  for (const d of [it, en]) { assert.match(d.mammella.foot, /ab2nazrp.*licenses\/by\/3\.0/s); assert.match(d.rene.foot, /oblamn27.*licenses\/by\/4\.0/s); }
  assert.match(fs.readFileSync(path.join(WEB, 'giochi.js'), 'utf8'), /\/percorsi-clinici\$\{en\}\.html/);
});
