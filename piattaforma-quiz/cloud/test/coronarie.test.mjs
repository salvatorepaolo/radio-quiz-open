// Coronarie (web/coronarie.js): placca nelle sezioni, caratteristiche ad alto rischio, CAD-RADS 2.0
import { test } from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
const QUI = path.dirname(fileURLToPath(import.meta.url));
const C = await import(pathToFileURL(path.join(QUI, '../web/coronarie.js')).href);
const DS = 0.1, N = 24;

// sezione sintetica: lume (400 HU) fino a rl, parete/placca (valore pv) fino a rv, poi grasso (−100 HU)
function sezione(rl, rv, pv, { calcio = null } = {}) {
  const profili = [], rLume = [];
  for (let t = 0; t < N; t++) {
    const v = []; for (let k = 0; k * DS <= 12; k++) { const d = k * DS; v.push(d < rl ? 400 : d < rv ? (calcio && t < calcio.raggi ? calcio.hu : pv) : -100); }
    profili.push(v); rLume.push(rl);
  }
  return C.sezionePlacca(profili, DS, rLume, { ic: 400, sd: 20 });
}

test('sezione: aree di lume, vaso e placca vicine a quelle geometriche; componente giusta', () => {
  const s = sezione(1.5, 3.0, 60);
  const aL = Math.PI * 1.5 ** 2, aV = Math.PI * 3.0 ** 2;
  assert.ok(Math.abs(s.aree.lume - aL) / aL < 0.05, `lume ${s.aree.lume}`);
  assert.ok(Math.abs(s.aree.vaso - aV) / aV < 0.06, `vaso ${s.aree.vaso}`);
  assert.ok(s.aree.fibroadiposa > 0.95 * s.aree.placca && s.aree.lap === 0 && s.aree.calcio === 0);
  const t = sezione(1.5, 3.0, 10); assert.ok(t.aree.lap > 0.95 * t.aree.placca, 'sotto 30 HU: bassa attenuazione');
  const f = sezione(1.5, 3.0, 200); assert.ok(f.aree.fibrosa > 0.95 * f.aree.placca, '131-350 HU: fibrosa');
});

test('parete normale (fino a 1 mm) e volume parziale: nessuna placca in un vaso sano', () => {
  const s = sezione(1.5, 2.3, 60);
  assert.equal(s.aree.placca, 0); assert.ok(Math.abs(s.deqVaso - s.deqLume) < 0.01);
  // bordo sfumato come nella TC: lume 400 → grasso −100 in 1 mm, nessuna placca vera
  const profili = [], rLume = [];
  for (let t = 0; t < N; t++) { const v = []; for (let k = 0; k * DS <= 12; k++) { const d = k * DS; v.push(d < 1.0 ? 400 : d < 2.0 ? 400 - 500 * (d - 1.0) : -100); } profili.push(v); rLume.push(1.5); }
  const b = C.sezionePlacca(profili, DS, rLume, { ic: 400, sd: 20 });
  assert.equal(b.aree.lap, 0, 'la sfumatura del bordo non è placca a bassa attenuazione');
  const a = C.analisiPlacca(Array.from({ length: 31 }, () => C.sezionePlacca(profili, DS, rLume, { ic: 400, sd: 20 })), { passo: 1 });
  assert.equal(a.hrp, false); assert.equal(a.lap, false);
});

test('calcio a contatto con il lume: resta fuori dal lume e conta come placca calcifica', () => {
  const profili = [], rLume = [];
  for (let t = 0; t < N; t++) { const v = []; for (let k = 0; k * DS <= 12; k++) { const d = k * DS; v.push(d < 1.5 ? 400 : d < 2.5 ? (t < 4 ? 900 : 60) : -100); } profili.push(v); rLume.push(t < 4 ? 2.5 : 1.5); }
  const s = C.sezionePlacca(profili, DS, rLume, { ic: 400, sd: 20 });
  assert.ok(s.rL.slice(0, 4).every((r) => r < 1.6), `lume fermato prima del calcio: ${s.rL.slice(0, 4)}`);
  assert.ok(s.aree.calcio > 0 && s.arcoCalcio > 40 && s.arcoCalcio < 80, `arco ${s.arcoCalcio}`);
});

test('tratto: rimodellamento positivo, bassa attenuazione, carico di placca e HRP', () => {
  // 30 mm: riferimento esterno 3 mm (lume 1,25), lesione al centro con vaso 4 mm e lume 1 mm, placca 10 HU
  const sez = Array.from({ length: 31 }, (_, i) => (Math.abs(i - 15) <= 2 ? sezione(0.5, 2.0, 10) : sezione(1.25, 1.5, 60)));
  const a = C.analisiPlacca(sez, { passo: 1, lesione: 15 });
  assert.ok(a.indiceRimodellamento > 1.2, `IR ${a.indiceRimodellamento}`);
  assert.ok(a.rimodellamento && a.lap && a.hrp, JSON.stringify(a.caratteristiche));
  assert.ok(a.caricoLesione > 0.9 && a.composizione.lap > 0.4);
  // senza lesione: niente HRP
  const b = C.analisiPlacca(Array.from({ length: 31 }, () => sezione(1.25, 1.5, 60)), { passo: 1 });
  assert.equal(b.hrp, false); assert.ok(Math.abs(b.indiceRimodellamento - 1) < 0.02);
});

test('calcificazione puntiforme: tratto breve con arco piccolo', () => {
  const sez = Array.from({ length: 31 }, (_, i) => (i === 15 || i === 16 ? sezione(1.25, 1.8, 60, { calcio: { raggi: 3, hu: 800 } }) : sezione(1.25, 1.5, 60)));
  assert.equal(C.analisiPlacca(sez, { passo: 1 }).puntiforme, true);
  const lunga = Array.from({ length: 31 }, (_, i) => (i > 5 && i < 20 ? sezione(1.25, 1.8, 60, { calcio: { raggi: 12, hu: 800 } }) : sezione(1.25, 1.5, 60)));
  assert.equal(C.analisiPlacca(lunga, { passo: 1 }).puntiforme, false);
});

test('CAD-RADS 2.0: categorie, 4B, carico P dal calcio, modificatori', () => {
  assert.equal(C.cadrads([{ vaso: 'IVA', stenosi: 0 }]).sigla, 'CAD-RADS 0');
  assert.equal(C.cadrads([{ vaso: 'IVA', stenosi: 0, placca: true }], { cac: 50 }).sigla, 'CAD-RADS 1/P1');
  assert.equal(C.cadrads([{ vaso: 'CDX', stenosi: 35, hrp: true }], { cac: 150 }).sigla, 'CAD-RADS 2/P2/HRP');
  assert.equal(C.cadrads([{ vaso: 'IVA', stenosi: 60 }], { cac: 400 }).categoria, '3');
  assert.equal(C.cadrads([{ vaso: 'IVA', stenosi: 75 }, { vaso: 'CX', stenosi: 30 }]).categoria, '4A');
  assert.equal(C.cadrads([{ vaso: 'TC', stenosi: 55 }]).categoria, '4B');
  assert.equal(C.cadrads([{ vaso: 'IVA', stenosi: 80 }, { vaso: 'CX', stenosi: 72 }, { vaso: 'CDX', stenosi: 90 }]).categoria, '4B');
  assert.equal(C.cadrads([{ vaso: 'CDX', stenosi: 100 }, { vaso: 'TC', stenosi: 60 }]).categoria, '5');
  assert.equal(C.cadrads([{ vaso: 'IVA', stenosi: 40 }], { cac: 1500, stent: true }).sigla, 'CAD-RADS 2/P4/S');
  assert.match(C.cadrads([{ vaso: 'IVA', stenosi: 40 }]).nota, /calcio coronarico/);
  assert.equal(C.caricoDaCAC(100), 1); assert.equal(C.caricoDaCAC(101), 2); assert.equal(C.caricoDaCAC(1000), 4);
});
