// «Il turno del TSRM» (30/12/2026): contenuti completi, partita ripetibile, casi aperti a tutti, niente mescolanze con il gioco del medico.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { carica, SEGUITI_TSRM, TEMI_TSRM, TELEFONATE_TSRM, BATTUTE_TSRM, GRAZIE_TSRM, N_TSRM, MINUTI_TSRM } from '../web/turno-tsrm.js';
import { TSRM, RIF_TSRM } from '../web/tsrm-dati.js';
import { IMPREVISTI, RIF, trova, avatarDi, riferimenti, programmaImprevisti, titoloImprevisto } from '../web/imprevisti.js';
import * as TU from '../web/turno.js';
import { TEMI, TELEFONATE_VERE } from '../web/turno-dati.js';
import { SUONI } from '../web/suoni.js';
import { casoDaTurnoTsrm } from '../api/logica.mjs';
globalThis.document ??= { documentElement: { lang: 'it' }, body: { classList: { toggle() {}, remove() {} } } };
const doppie = Object.keys(RIF_TSRM).filter((k) => k in RIF), temiMedico = Object.keys(TEMI);
carica(); carica();
const POOL = Array.from({ length: 20 }, (_, i) => ({ id: `caso-${i}`, modalita: ['TC', 'RX', 'RM', 'Mammografia'][i % 4] }));
const lista = (n, tipo, fonte) => { assert.equal(tipo, 'tsrm'); return fonte.sort(() => Math.random() - 0.5).slice(0, n).map((c, i) => ({ id: c.id, prio: i % 3 ? 'ordinaria' : 'urgente', prov: 'Reparto', atteso: 6, arrivo: 0 })); };
const partita = (x = {}) => TU.preparaPartita({ seme: 'abc123', tema: 'tecnico', passo: 50e3, pool: POOL, casiLista: lista, dividiLista: (t, n) => new Set(t.slice(0, n).map((y) => y.id)), durata: MINUTI_TSRM, n: N_TSRM, ...x });
const sessione = (x = {}) => { const p = partita(x), ora = Date.now(); return { livello: 'turno', gioco: 'tsrm', inizio: ora, scadenza: ora + MINUTI_TSRM * 60e3, risultati: {}, stress: 20, tema: 'tecnico', ritmoId: 'vero', seme: 'abc123', ...p, ...x }; };
test('conseguenze complete, con origini esistenti e sbagliate; personaggi, suoni e riferimenti esistono', () => {
  assert.deepEqual(doppie, [], 'riferimenti con lo stesso nome');
  for (const x of SEGUITI_TSRM) { assert.equal(x.opz.length, 3); assert.equal(x.opz.filter((o) => o[0] === 1).length, 1, x.id); assert.ok(x.opz.every((o) => o.length === 5 && o.slice(1).every((t) => t.length > 5)), x.id); assert.ok(riferimenti(x).every(Boolean), x.id); assert.notEqual(avatarDi(x.chi, 0), avatarDi('tsrm', 0), x.id); if (x.fx) assert.ok(SUONI[x.fx]);
    for (const d of x.da) { const [id, n] = d.split(':'), y = TSRM.find((z) => z.id === id); assert.ok(y, d); if (n) assert.equal(y.opz[n][0], 0, d); } }
  const da = SEGUITI_TSRM.flatMap((x) => x.da); assert.equal(new Set(da).size, da.length);
  const tutti = [...TSRM, ...SEGUITI_TSRM]; for (const k of [1, 2]) { let l = 0; for (const x of tutti) { const g = x.opz.find((o) => o[0] === 1)[k].length, a = x.opz.filter((o) => o[0] !== 1).map((o) => o[k].length); if (g > Math.max(...a)) l++; assert.ok(g / ((a[0] + a[1]) / 2) < 1.5, x.id); } assert.ok(l <= tutti.length * 0.42, `${l}`); }
});
test('turni a tema e telefonate: id esistenti, testi in due lingue, risposta non riconoscibile dalla lunghezza', () => {
  for (const [k, t] of Object.entries(TEMI_TSRM)) { assert.match(k, /^[a-z]+$/); for (const id of [...t.primi, ...t.no]) assert.ok(trova(id), `${k}: ${id}`); assert.ok(!t.primi.some((id) => t.no.includes(id))); }
  assert.equal(new Set([...TELEFONATE_TSRM, ...TELEFONATE_VERE].map((x) => x.id)).size, TELEFONATE_TSRM.length + TELEFONATE_VERE.length);
  for (const x of TELEFONATE_TSRM) { assert.ok(['persone', 'sicurezza', 'priorita'].includes(x.a)); for (const o of [x.si, x.no]) assert.ok(o.length === 4 && o.every((y) => y.length > 5), x.id); }
  for (const k of [0, 1]) { const l = TELEFONATE_TSRM.filter((x) => x.si[k].length > x.no[k].length).length; assert.ok(l >= 3 && l <= 7, `${l}`); }
  for (const [a, b] of [...BATTUTE_TSRM, ...Object.values(GRAZIE_TSRM)]) assert.ok(a.length > 12 && b.length > 12);
});
test('partita: stesso seme uguale, otto esami, solo imprevisti da TSRM, esclusi quelli del tema', () => {
  const ch = (p) => JSON.stringify([p.casi, p.imprevisti.map((x) => [x.id, x.t])]), a = partita();
  assert.equal(ch(a), ch(partita({ pool: [...POOL].reverse() }))); assert.notEqual(ch(a), ch(partita({ seme: 'zzz999' }))); assert.equal(a.casi.length, N_TSRM); assert.equal(a.info.length, N_TSRM + TEMI_TSRM.tecnico.ps);
  for (const [tema, t] of Object.entries(TEMI_TSRM)) { const p = partita({ tema }); assert.ok(p.imprevisti.length >= 35 && p.imprevisti.every((x) => TSRM.some((y) => y.id === x.id) && !t.no.includes(x.id)), tema); assert.equal(new Set(p.imprevisti.map((x) => x.id)).size, p.imprevisti.length); if (t.primi.length) assert.ok(p.imprevisti.slice(0, 8).filter((x) => t.primi.includes(x.id)).length >= 4); }
});
test('conseguenze, telefonate e pagella del TSRM', () => {
  let g = sessione(); TU.dopoImprevisto(g, { id: 't-gialla' }, 0, 1); assert.equal(g.imprevisti.at(-1).id, 'tc-stravaso');
  g = sessione(); TU.dopoImprevisto(g, { id: 't-gonadi' }, 0, 1); assert.equal(g.imprevisti.at(-1).id, 'tc-coordinatore');
  g = sessione({ tema: 'tecniconotte' }); const n = g.imprevisti.length; TU.dopoImprevisto(g, { id: 't-gonadi' }, 0, 1); assert.equal(g.imprevisti.length, n, 'di notte niente coordinatore');
  assert.equal(TU.gravita('t-gola'), 3); assert.equal(TU.gravita('t-tatuaggio'), 1); assert.equal(TU.gravita('t-lato'), 2);
  g = sessione(); TU.dopoTelefonata(g, 'tt-ictus', 1); TU.dopoTelefonata(g, 'tt-nomi', null);
  const e = { gioco: 'tsrm', casi: g.casi.map((id, i) => ({ id, punteggio: i ? 0 : 100 })), imprevisti: [{ id: 't-gola', v: 1 }, { id: 't-dica', v: 0 }], turno: TU.riassunto(g) };
  const { voti } = TU.pagella(e); assert.equal(voti.sicurezza, 50); assert.equal(voti.persone, 0); assert.equal(voti.priorita, 100);
  const h = TU.htmlPagella(e, String); assert.match(h, /Qualità, protocollo e dose/); assert.ok(!/undefined|NaN/.test(h)); assert.match(TU.rottaTurno(e.turno), /turno-tsrm$/);
});
test('il gioco del medico resta com\'era', () => {
  assert.deepEqual(TU.temiDi('').map((x) => x[0]), temiMedico); assert.deepEqual(TU.temiDi('tsrm').map((x) => x[0]), Object.keys(TEMI_TSRM));
  assert.ok(!IMPREVISTI.some((x) => /^t-|^tc-/.test(x.id))); assert.ok(programmaImprevisti(999, 1, 'tutti').every((x) => !/^tc?-/.test(x.id)));
  assert.equal(TU.leggiSfidaTurno('abc123-tecnico-vero-100'), null); assert.equal(TU.leggiSfidaTurno('abc123-notte-vero-100', 'tsrm'), null); assert.equal(TU.leggiSfidaTurno('abc123-tecnico-vero-100', 'tsrm').daBattere, 100);
  assert.equal(TU.rottaTurno({ tema: 'notte' }), '#/giochi/turno'); assert.notEqual(titoloImprevisto('t-gola'), 't-gola');
});
test('casi aperti a tutti: solo visibili e con le domande per TSRM, mai SIRM, screening o simulati', () => {
  const c = { id: 'caso-x', modalita: 'RX', distretto: 'Torace', titolo: 'RX', anamnesi: 'Uomo', livelli: { tsrm: { opzioni: [{}, {}] } } };
  assert.equal(casoDaTurnoTsrm(c), true); assert.equal(casoDaTurnoTsrm({ ...c, acquisizione: true, modalita: 'Mammografia' }), true);
  for (const no of [{ visibile: false }, { riservato: {} }, { commentato: true }, { screening: {} }, { livelli: { clinico: { opzioni: [{}, {}] } } }, { livelli: undefined }, { anamnesi: 'CASO SIMULATO' }]) assert.equal(casoDaTurnoTsrm({ ...c, ...no }), false, JSON.stringify(no));
});
