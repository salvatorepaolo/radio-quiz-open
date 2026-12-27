// Compressione JPEG Lossless SV1 nel browser di chi carica (web/jpegll.js) e spazio totale nella Dashboard (web/commentati.js)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { dicomFinto, PAZIENTE_FINTO } from './aiuti/dicom-finto.mjs';
const WEB = path.join(path.dirname(fileURLToPath(import.meta.url)), '../web'), url = (f) => pathToFileURL(path.join(WEB, f)).href;
{ const m = { exports: {} }; new Function('module', 'exports', 'require', fs.readFileSync(path.join(WEB, 'lib/dicomParser.min.js'), 'utf8'))(m, m.exports, createRequire(import.meta.url)); globalThis.dicomParser = m.exports; }
const J = await import(url('jpegll.js')), A = await import(url('anonimizza.js')), { Decoder } = await import(url('lib/lossless-min.js'));
const rileggi = (j) => { const r = new Decoder().decompress(j.slice().buffer, 0, j.length); return r.buffer ? new Uint8Array(r.buffer, r.byteOffset, r.byteLength) : new Uint8Array(r); };
let seme = 7; const caso = () => (seme = (seme * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff;
const immagini = {
  'rumore a 16 bit (tutte le categorie)': [Uint16Array.from({ length: 61 * 47 }, () => caso() * 65536), 61, 47, 1, 16],
  'salti di 32768': [Uint16Array.from({ length: 64 }, (_, i) => (i % 2 ? 32768 : 0)), 8, 8, 1, 16],
  'con segno: valori vicini a zero': [new Uint16Array(Int16Array.from({ length: 40 * 30 }, () => caso() * 60 - 30).buffer), 40, 30, 1, 16],
  'costante': [new Uint16Array(900).fill(1024), 30, 30, 1, 16],
  'un solo pixel': [Uint16Array.of(77), 1, 1, 1, 16],
  '8 bit, larghezza dispari': [Uint8Array.from({ length: 33 * 21 }, () => caso() * 256), 33, 21, 1, 8],
  'colore': [Uint8Array.from({ length: 33 * 21 * 3 }, (_, i) => (i * 5 + caso() * 9) & 255), 33, 21, 3, 8],
};
for (const [nome, [pix, c, r, n, b]] of Object.entries(immagini)) test(`JPEG lossless identico: ${nome}`, () => {
  const v = rileggi(J.comprimiPixel(pix, c, r, n, b)); assert.deepEqual(Buffer.from(v.subarray(0, pix.byteLength)), Buffer.from(pix.buffer, pix.byteOffset, pix.byteLength));
});
test('300 immagini a caso, a 8 e 16 bit, grigie e a colori', () => {
  for (let t = 0; t < 300; t++) {
    const c = 1 + Math.floor(caso() * 40), r = 1 + Math.floor(caso() * 30), n = caso() < 0.5 ? 3 : 1, b = n === 1 && caso() < 0.5 ? 16 : 8, k = [1, 9, 60, 256][Math.floor(caso() * 4)];
    const p = (b === 8 ? Uint8Array : Uint16Array).from({ length: c * r * n }, (_, i) => i * 5 + caso() * k), v = rileggi(J.comprimiPixel(p, c, r, n, b));
    assert.ok(Buffer.from(p.buffer).equals(Buffer.from(v.subarray(0, p.byteLength))), `${c}×${r}, ${n} canali, ${b} bit`);
  }
});
const N = 64, sfumata = new Uint8Array(Uint16Array.from({ length: N * N }, (_, i) => 1000 + (i % N) + Math.floor(i / N)).buffer), us = (v) => ['US', Uint8Array.of(v & 255, v >> 8)];
for (const ts of ['1.2.840.10008.1.2.1', '1.2.840.10008.1.2.1 gia compresso']) test(`file anonimo compresso (${ts.includes('gia') ? 'seconda volta: non cambia' : 'esplicito'}): stessi campi, stessi pixel, controlli superati`, async () => {
  const f = dicomFinto({ ...PAZIENTE_FINTO, '00280010': us(N), '00280011': us(N), '7fe00010': ['OW', sfumata] }), out = await A.anonimizza(f.buffer, { idCaso: 'caso-prova-001', sale: 's' }), z = J.comprimiDicom(out);
  assert.ok(z !== out && z.length < out.length * 0.6, `${out.length} → ${z.length}`);
  const a = dicomParser.parseDicom(out), b = dicomParser.parseDicom(z);
  assert.equal(b.string('x00020010'), J.TS_SV1);
  assert.deepEqual(Object.keys(b.elements).sort(), Object.keys(a.elements).sort());
  for (const t of Object.keys(a.elements)) if (!['x00020000', 'x00020010', 'x7fe00010'].includes(t)) assert.equal(b.string(t), a.string(t), t);
  const el = b.elements.x7fe00010, fr = dicomParser.readEncapsulatedPixelDataFromFragments(b, el, 0, el.fragments.length);
  assert.deepEqual(Buffer.from(rileggi(Uint8Array.from(fr)).subarray(0, sfumata.length)), Buffer.from(sfumata));
  assert.equal(A.verifica(z, A.paroleVietate(f.buffer)), null); assert.deepEqual(A.controllaIntestazione(z, 'caso-prova-001'), []);
  if (ts.includes('gia')) assert.equal(J.comprimiDicom(z), z);
});
test('file non adatto o rovinato: torna com\'era', () => { const x = new Uint8Array(300); assert.equal(J.comprimiDicom(x), x); });

globalThis.window ??= globalThis; globalThis.location ??= { pathname: '/', search: '?lang=it', hash: '', origin: 'http://x', href: 'http://x/?lang=it' };
globalThis.document ??= { documentElement: {}, querySelector: () => null, addEventListener() {}, getElementById: () => null };
const { SPAZIO_TOTALE } = await import(url('../api/commentati.mjs'));
test('spazio totale: avviso dagli 80 GB, spesa oltre i 50, stima della data', async () => {
  const C = await import(url('commentati.js'));
  const g = (k) => new Date(Date.UTC(2026, 11, 1 + k)).toISOString().slice(0, 10), d = { totale: SPAZIO_TOTALE, autori: [{ byte: 3e9 }, { byte: 2e9 }] };
  const aws = (da, a) => ({ sito: [[g(0), da], [g(10), a]], dati: [[g(0), 1e9], [g(10), 1e9]] });
  const x = C.spazioTotale(aws(20e9, 30e9), d); assert.equal(x.byte, 31e9); assert.equal(x.autori, 5e9); assert.equal(x.casi, 25e9); assert.equal(x.crescita, 1e9); assert.equal(x.mancano, 49); assert.equal(x.oltre, false); assert.equal(x.spesa, 0);
  assert.equal(C.spazioTotale(aws(70e9, 78.9e9), d).oltre, false);
  const y = C.spazioTotale(aws(70e9, 79e9), d); assert.equal(y.oltre, true); assert.equal(Math.round(y.spesa * 100), 75); assert.equal(y.mancano, null);
  assert.equal(C.spazioTotale(null, d), null); assert.equal(C.spazioTotale(aws(1, 2), { autori: [] }), null);
});
