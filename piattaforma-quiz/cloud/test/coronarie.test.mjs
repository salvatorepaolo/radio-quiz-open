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
  // nella placca non calcifica (13-18 mm, parete 1,35 mm, carico ~77%) un punto di calcio lungo 2 mm e di 45°
  const placca = (i, calcio) => (i >= 13 && i <= 18 ? sezione(1.25, 2.6, 60, calcio ? { calcio } : {}) : sezione(1.25, 1.5, 60));
  const sez = Array.from({ length: 31 }, (_, i) => placca(i, i === 15 || i === 16 ? { raggi: 3, hu: 800 } : null));
  assert.equal(C.analisiPlacca(sez, { passo: 1 }).puntiforme, true);
  const lunga = Array.from({ length: 31 }, (_, i) => (i > 5 && i < 20 ? sezione(1.25, 2.2, 60, { calcio: { raggi: 12, hu: 800 } }) : sezione(1.25, 1.5, 60)));
  assert.equal(C.analisiPlacca(lunga, { passo: 1 }).puntiforme, false);
  // un punto di calcio in un vaso senza placca non calcifica: non è una caratteristica della placca ad alto rischio
  const solo = Array.from({ length: 31 }, (_, i) => (i === 15 || i === 16 ? sezione(1.25, 1.8, 60, { calcio: { raggi: 3, hu: 800 } }) : sezione(1.25, 1.5, 60)));
  assert.equal(C.analisiPlacca(solo, { passo: 1 }).hrp, false);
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

// sezione con il miocardio dallo stesso lato (raggi 0-5: tessuto a 80 HU per 2,5 mm prima del grasso)
function conTessuto(rl, { da = 0, a = 6, sp = 2.5, extra = null } = {}) {
  const profili = [], rLume = [];
  for (let t = 0; t < N; t++) {
    const v = []; const est = t >= da && t < a ? rl + sp : rl + 0.4, plac = extra && t >= extra.da && t < extra.a ? rl + extra.sp : rl;
    for (let k = 0; k * DS <= 12; k++) { const d = k * DS; v.push(d < rl ? 400 : d < Math.max(est, plac) ? (d < plac ? extra.hu : 80) : -100); }
    profili.push(v); rLume.push(rl);
  }
  return C.sezionePlacca(profili, DS, rLume, { ic: 400, sd: 20 });
}

test('tessuto accanto al vaso per tutto il tratto (solco atrio-ventricolare): non è placca', () => {
  const sez = Array.from({ length: 41 }, () => conTessuto(1.4));
  assert.ok(sez[20].aree.placca > 2, 'senza correzione sembrerebbe placca');
  const a = C.analisiPlacca(sez, { passo: 1 });
  assert.ok(a.volumi.placca < 1, `placca ${a.volumi.placca}`); assert.equal(a.hrp, false);
  // una placca vera di 6 mm dall'altro lato resta
  const b = C.analisiPlacca(Array.from({ length: 41 }, (_, i) => conTessuto(1.4, { extra: Math.abs(i - 20) <= 3 ? { da: 10, a: 18, sp: 2.2, hu: 60 } : null })), { passo: 1, lesione: 20 });
  assert.ok(b.volumi.placca > 15, `placca vera ${b.volumi.placca}`);
});

test('punte isolate di un solo raggio in una sola sezione (rumore): non sono placca', () => {
  const sez = Array.from({ length: 31 }, (_, i) => conTessuto(1.4, { da: (i * 7) % N, a: (i * 7) % N + 1, sp: 1.6 }));
  const a = C.analisiPlacca(sez, { passo: 1 });
  assert.ok(a.volumi.placca < 0.5, `placca ${a.volumi.placca}`);
});

test('biforcazione: le sezioni sull\'ostio del ramo non si misurano', () => {
  const sez = Array.from({ length: 31 }, (_, i) => (Math.abs(i - 10) <= 1 ? sezione(2.4, 4.5, 60) : sezione(1.4, 1.7, 60)));   // ostio largo 3 mm
  const a = C.analisiPlacca(sez, { passo: 1 });
  // SCCT 2024: la placca della biforcazione si conta (qui la carena 2,4→4,5 mm), ma lì non si prende né lesione né riferimento
  assert.deepEqual(a.biforcazioni, [9, 10, 11]); assert.ok(a.volumi.placca > 30, `placca ${a.volumi.placca}`); assert.ok(Math.abs(a.lesione - 10) > 1); assert.equal(a.rimodellamento, false);
  assert.match(a.avvertenze.join(' '), /biforcazione/);
});

test('lume molto opacizzato (700 HU): il bordo sfumato non è calcio; vaso sano = nessuna placca presente', () => {
  const profili = [], rLume = [];
  for (let t = 0; t < N; t++) { const v = []; for (let k = 0; k * DS <= 12; k++) { const d = k * DS; v.push(d < 1.2 ? 700 : d < 2.2 ? 700 - 800 * (d - 1.2) : -100); } profili.push(v); rLume.push(1.7); }
  const s = C.sezionePlacca(profili, DS, rLume, { ic: 700, sd: 30 });
  assert.equal(s.aree.calcio, 0, 'il bordo del lume a 400-600 HU non è calcio');
  const a = C.analisiPlacca(Array.from({ length: 31 }, () => C.sezionePlacca(profili, DS, rLume, { ic: 700, sd: 30 })), { passo: 1 });
  assert.equal(a.presente, false); assert.match(a.avvertenze.join(' '), /molto opacizzato/);
  // il calcio vero (1200 HU) resta calcio
  const c = sezione(1.25, 2.6, 60, { calcio: { raggi: 4, hu: 1200 } }); assert.ok(c.aree.calcio > 0);
});

test('letteratura: placca presente da 1 mm² in due sezioni (SCCT), rimodellamento > 1,1, riferimento entro 10 mm, sotto 45 HU', () => {
  // 1 mm² in una sola sezione non basta; in due sezioni di seguito sì
  const una = Array.from({ length: 31 }, (_, i) => (i === 15 ? sezione(1.25, 2.6, 60) : sezione(1.25, 1.5, 60)));
  assert.equal(C.analisiPlacca(una, { passo: 1 }).presente, false);
  const due = Array.from({ length: 31 }, (_, i) => (i === 15 || i === 16 ? sezione(1.25, 2.6, 60) : sezione(1.25, 1.5, 60)));
  assert.equal(C.analisiPlacca(due, { passo: 1 }).presente, true);
  // vaso che si allarga lontano (oltre 10 mm): il riferimento vicino alla lesione non ne risente
  const sez = Array.from({ length: 61 }, (_, i) => (Math.abs(i - 30) <= 2 ? sezione(1.0, 2.5, 60) : i < 10 ? sezione(2.5, 2.8, 60) : sezione(1.25, 1.5, 60)));
  const a = C.analisiPlacca(sez, { passo: 1, lesione: 30 });
  assert.equal(a.riferimentoEsterno.vicino, true); assert.ok(Math.abs(a.riferimentoEsterno.prossimale - 2.5) < 0.1, JSON.stringify(a.riferimentoEsterno));   // non i 5 mm del tratto largo
  // indice esattamente 1,1: non è rimodellamento positivo (CAD-RADS 2.0: maggiore di 1,1)
  const conIR = (rv) => C.analisiPlacca(Array.from({ length: 41 }, (_, i) => (Math.abs(i - 20) <= 2 ? sezione(0.3, rv, 60) : sezione(1.25, 1.5, 60))), { passo: 1, lesione: 20 });
  const b = conIR(1.37); assert.ok(b.indiceRimodellamento <= 1.1, `IR ${b.indiceRimodellamento}`); assert.equal(b.rimodellamento, false);
  const b2 = conIR(1.5); assert.ok(b2.indiceRimodellamento > 1.1 && b2.rimodellamento, `IR ${b2.indiceRimodellamento}`);
  // la componente sotto 45 HU comprende quella sotto 30 HU
  const c = sezione(1.25, 2.6, 40); assert.ok(c.aree.lap45 > 0.9 * c.aree.placca && c.aree.lap === 0);
});

// 26/12: prova sui pazienti ImageCAS-X: il computer dichiara solo la placca calcifica, con il picco ben sopra il lume
test('placca calcifica: picco almeno 200 HU sopra il lume iniziale', () => {
  const s = (ic, calcio = 0, piccoCalcio = 0) => ({ ic, piccoCalcio, aree: { calcio } }), sani = Array.from({ length: 60 }, (_, i) => s(420 - 2 * i));
  assert.equal(C.placcaCalcifica(sani).presente, false);
  const camera = sani.slice(); camera[50] = s(320, 4, 480); camera[51] = s(318, 4, 500);   // camera opacizzata accanto, più chiara del lume a valle
  assert.equal(C.placcaCalcifica(camera).presente, false);
  const vera = sani.slice(); vera[12] = s(400, 2, 900); vera[13] = s(400, 3, 1000);
  const p = C.placcaCalcifica(vera); assert.equal(p.presente, true); assert.equal(p.volume, 5); assert.equal(p.picco, 1000); assert.equal(p.focolai.length, 1);
});

test('stenosi sotto il limite dello strumento: nel CAD-RADS solo se si vede placca', () => {
  assert.equal(C.stenosiCadrads(30, false), 0); assert.equal(C.stenosiCadrads(30, true), 30); assert.equal(C.stenosiCadrads(60, false), 60); assert.equal(C.stenosiCadrads(null, true), 0);
  assert.match(C.notaStenosi({ incerta: true, stenosi: 80, placca: {} }), /coro-ok/); assert.equal(C.notaStenosi({ incerta: false, stenosi: 60, placca: {} }), '');
});
