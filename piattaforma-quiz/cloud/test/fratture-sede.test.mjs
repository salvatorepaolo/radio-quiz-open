// Sede delle fratture segnalate dall'IA e frase per il referto (2/1/2027); finestra «Età ossea»: riquadro della mano e testi
import test from 'node:test'; import assert from 'node:assert/strict';
import { DISTRETTI, distrettoDaEsame, latoDaEsame, frasePerReferto, sedeInParole } from '../web/fratture-sede.js';
import { riquadroMano, ritaglia } from '../web/eta-ossea-ia.js';
import { testoEta, anniMesi } from '../web/eta-ossea-finestra.js';

test('distretto e lato dall\'esame; se il testo è ambiguo non si sceglie', () => {
  assert.equal(distrettoDaEsame({ parte: 'HAND', serie: 'RX polso sinistro AP' }), 'polso'); assert.equal(distrettoDaEsame({ parte: 'WRIST' }), 'polso');
  assert.equal(distrettoDaEsame({ parte: 'ANKLE' }), 'caviglia'); assert.equal(distrettoDaEsame({ studio: 'RX AVAMBRACCIO DX' }), 'avambraccio');
  assert.equal(distrettoDaEsame({ serie: 'mano e polso' }), ''); assert.equal(distrettoDaEsame({ parte: 'CHEST' }), ''); assert.equal(distrettoDaEsame({}), '');
  assert.equal(latoDaEsame({ lato: 'R' }), 'dx'); assert.equal(latoDaEsame({ serie: 'RX polso sinistro' }), 'sx'); assert.equal(latoDaEsame({ studio: 'mani dx e sx' }), ''); assert.equal(latoDaEsame({}), '');
});
test('frase per il referto: osso, lato e concordanza; senza osso la sede resta da precisare', () => {
  const o = { distr: 'polso', lato: 'dx' };
  assert.match(frasePerReferto([{ osso: 'radio distale', nel: true }], o), /^Possibile frattura del radio distale destro\. /);
  assert.match(frasePerReferto([{ osso: 'radio distale', nel: true }, { osso: 'ulna distale', nel: true }, { osso: 'radio distale', nel: true }], o), /^Possibile frattura del radio distale destro e dell'ulna distale destra\. /);
  const s = frasePerReferto([{ osso: '', nel: true }], o); assert.match(s, /sede da precisare: \[…\]/); assert.ok(!/radio distale|ulna/.test(s));
  assert.equal(frasePerReferto([{ osso: 'radio distale', nel: false }], o), '');
  assert.match(frasePerReferto([{ osso: 'radio distale', nel: true }], { ...o, en: true }), /^Possible fracture of the right distal radius\. /);
  assert.equal(sedeInParole({ osso: 'sacro' }, { distr: 'anca', lato: 'dx' }), 'del sacro');      // osso mediano: niente lato
  assert.equal(sedeInParole({ osso: 'malleolo laterale' }, { distr: 'polso', lato: 'dx' }), '');  // osso di un altro distretto
});
test('ogni osso ha preposizione, genere e nome inglese', () => { for (const d of DISTRETTI) for (const x of d.ossa) assert.ok(/^(del|dello|della|dell')$/.test(x.di) && /^[mf]$/.test(x.g) && x.en, d.k + ' ' + x.it); });
test('età ossea: il riquadro prende la mano e lascia fuori il marcatore; rotazione', () => {
  const W = 600, H = 800, g = new Uint8ClampedArray(W * H); const pieno = (x0, y0, x1, y1, v) => { for (let y = y0; y < y1; y++) g.fill(v, y * W + x0, y * W + x1); };
  pieno(200, 150, 450, 700, 200); pieno(20, 20, 70, 60, 255);
  const r = riquadroMano(g, W, H); assert.ok(r.x0 > 120 && r.x0 < 200 && r.x1 > 450 && r.x1 < 530 && r.y0 > 70 && r.y0 < 150 && r.y1 > 700, JSON.stringify(r));
  const p = ritaglia(new Uint8ClampedArray([1, 2, 3, 4, 5, 6]), 3, 2, { x0: 0, y0: 0, x1: 3, y1: 2 }, 1); assert.deepEqual([p.W, p.H, [...p.g]], [2, 3, [4, 1, 5, 2, 6, 3]]);
});
test('età ossea: testo per il referto', () => {
  const v = (x, d) => x.toFixed(d).replace('.', ',');
  assert.equal(anniMesi(109), '9 anni e 1 mese'); assert.equal(anniMesi(12), '1 anno'); assert.equal(anniMesi(7), '7 mesi'); assert.equal(anniMesi(119.7), '10 anni');
  assert.match(testoEta({ fonte: 'ia', mesi: 109, mae: 6.48, sesso: 'M', eta: 9 }, v), /^Età ossea stimata: 9 anni e 1 mese \(sesso maschile\), errore medio del metodo 6,5 mesi\. Età anagrafica 9,0 anni: età ossea concordante/);
  assert.match(testoEta({ fonte: 'atlante', rif: [12, 13], sesso: 'F', eta: null }, v), /circa 12,5 anni \(sesso femminile\), tra i riferimenti di 12,0 e 13,0 anni\. Metodo/);
  const en = testoEta({ fonte: 'ia', mesi: 109, mae: 6.48, sesso: 'M', eta: 6 }, v, true); assert.match(en, /9 years 1 months \(male\).*advanced by 3,1 years, probably significant/); assert.ok(!/età|anni|mesi/i.test(en));
});
test('correzioni a mano: la frase cita l\'IA solo se una zona scelta viene da lei, e dice se è stata rivista', () => {
  const o = { distr: 'polso', lato: 'dx' }, z = { osso: 'radio distale', nel: true };
  assert.ok(!/IA/.test(frasePerReferto([{ ...z, manuale: true }], o))); assert.ok(!/AI/.test(frasePerReferto([{ ...z, manuale: true }], { ...o, en: true })));
  assert.match(frasePerReferto([{ ...z, corretta: true }], o), /con IA e rivisto da chi legge/); assert.ok(!/rivisto/.test(frasePerReferto([z], o)));
});
test('età ossea corretta a mano: valore di chi legge, stima automatica citata, differenza dal valore corretto', () => {
  const v = (x, d) => x.toFixed(d).replace('.', ','), t = testoEta({ fonte: 'mano', mano: 162, mesi: 169, mae: 6.48, sesso: 'F', eta: 11 }, v);
  assert.match(t, /13 anni e 6 mesi \(sesso femminile\), valore indicato da chi legge dopo la stima automatica \(14 anni e 1 mese\)/); assert.match(t, /2,5 anni/);
  assert.ok(!/automatica/.test(testoEta({ fonte: 'mano', mano: 162, mesi: null, sesso: 'F', eta: 11 }, v)));
});
