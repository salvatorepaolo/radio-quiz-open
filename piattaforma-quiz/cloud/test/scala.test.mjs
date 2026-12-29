// Scala vera delle misure, lettere di lato e indirizzi del visualizzatore scaricabile (29/12/2026)
import { test } from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs';
import { scalaDi, calibrata, testoMm, testoArea, ultimaDi, lettere } from '../web/scala.js';
const zona = (x0, y0, x1, y1, p = {}) => ({ formato: 1, tipo: 1, ux: 3, uy: 3, dx: 0.025, dy: 0.025, x0, y0, x1, y1, ...p });
test('la scala: file, rivelatore, zone dell\'ecografia, altrimenti non nota', () => {
  assert.deepEqual(scalaDi({ ps: [0.5, 0.4], rivelatore: [1, 1] }), { sp: [0.5, 0.4], cal: 'file' });
  assert.deepEqual(scalaDi({ ps: [undefined, undefined], rivelatore: [0.2, 0.2] }), { sp: [0.2, 0.2], cal: 'riv' });
  assert.deepEqual(scalaDi({ zone: [zona(0, 0, 9, 9)] }), { sp: [0.25, 0.25], cal: 'eco' });
  assert.equal(scalaDi({ zone: [zona(0, 0, 9, 9), zona(10, 0, 19, 9, { dx: 0.05 })] }).cal, '', 'due ingrandimenti diversi: non si sceglie a caso');
  assert.equal(scalaDi({ zone: [zona(0, 0, 9, 9, { formato: 3, ux: 4, uy: 7 })] }).cal, '', 'solo tracciato');
  assert.deepEqual(scalaDi({ ps: [undefined, undefined] }), { sp: [1, 1], cal: '' });
});
test('senza scala niente millimetri; sul tracciato Doppler nemmeno', () => {
  const no = { cal: '', spCol: 1, spRow: 1 }, m = { a: { x: 0, y: 0 }, b: { x: 30, y: 40 } };
  assert.equal(testoMm(no, 50), '50 px (scala non nota)'); assert.equal(testoArea(no, 3), '300 px²'); assert.equal(ultimaDi(no, m), null);
  const eco = { cal: 'eco', spCol: 0.25, spRow: 0.25, zone: [zona(0, 0, 99, 99), zona(0, 100, 99, 199, { formato: 3 })] };
  assert.equal(testoMm(eco, 12.5, m.a, m.b), '12.5 mm'); assert.equal(calibrata(eco, { x: 5, y: 150 }), false);
  assert.equal(testoMm({ cal: 'riv', modalita: 'DX', spCol: 0.2, spRow: 0.2 }, 40), '40.0 mm sul rivelatore'); assert.equal(testoMm({ cal: 'riv', modalita: 'MG', spCol: 0.1, spRow: 0.1 }, 40), '40.0 mm');
});
test('lettere di lato: assiale, prono, coronale, ruotata e specchiata, piano obliquo, radiografia', () => {
  const ax = { iop: [1, 0, 0, 0, 1, 0] };   // destra, sotto, sinistra, sopra dello schermo
  assert.deepEqual(lettere(ax), ['L', 'P', 'R', 'A']); assert.deepEqual(lettere({ iop: [-1, 0, 0, 0, -1, 0] }), ['R', 'A', 'L', 'P']);
  assert.deepEqual(lettere({ iop: [1, 0, 0, 0, 0, -1] }), ['L', 'I', 'R', 'S']); assert.deepEqual(lettere(ax, 0, true), ['R', 'P', 'L', 'A']);
  assert.deepEqual(lettere(ax, 1), ['A', 'L', 'P', 'R']); assert.deepEqual(lettere(ax, 1, true), ['A', 'R', 'P', 'L']);
  assert.deepEqual(lettere({ iop: [0.8, 0.6, 0, 0, 0, -1] })[0], 'LP'); assert.deepEqual(lettere({ verso: 'L\\F' }), ['L', 'I', 'R', 'S']); assert.equal(lettere({}), null);
});
test('/client/<modulo> risponde anche dal server (Safari non passa dal service worker nei processi)', () => {
  const s = fs.readFileSync(new URL('../lib/stack.mjs', import.meta.url), 'utf8'), i = s.indexOf('function handler(event) {\n  var r = event.request, u = r.uri;'), corpo = s.slice(i, s.indexOf('`)', i)).replace(/\\\\/g, '\\');
  const f = new Function(corpo + '; return handler;')(), v = (uri) => { const r = f({ request: { uri } }); return r.uri || r.statusCode; };
  assert.equal(v('/client/decodifica.js'), '/decodifica.js'); assert.equal(v('/client/lib/ort/a.wasm'), '/lib/ort/a.wasm'); assert.equal(v('/client/'), '/client/index.html');
  for (const u of ['/client/sw.js', '/client/avvio.js', '/client/manifest.json', '/client/icona-192.png', '/app.js']) assert.equal(v(u), u);
});
