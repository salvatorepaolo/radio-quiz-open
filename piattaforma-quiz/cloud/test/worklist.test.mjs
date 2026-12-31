// Lista di lavoro come in un RIS (29/12/2026): pazienti e medici inventati, filtri, ordinamento, imprevisti.
import { test } from 'node:test';
import { SEGUITI, TEMI, TELEFONATE_VERE, TELEFONATE_NO, GRAZIE } from '../web/turno-dati.js';
import { GUASTI } from '../web/guasti.js';
import * as TU from '../web/turno.js';
import assert from 'node:assert/strict';
import { pazientiFittizi, colleghiFittizi, filtraRighe, ordinaRighe, etaAl } from '../web/worklist.js';
import { SUONI, suona } from '../web/suoni.js';
import { figuraDi, TELEFONATE, IMPREVISTI, programmaImprevisti, adatto, riferimenti, avatarDi } from '../web/imprevisti.js';
import { semeFresco, partita, punti, leggiSfida, N } from '../web/imprevisti-gioco.js';
import { TSRM } from '../web/tsrm-dati.js';
import { GIOCO_TSRM } from '../web/tsrm-gioco.js';
import { pazienteDalTesto, casoDaTurno } from '../api/logica.mjs';

test('età e sesso letti dall\'anamnesi, senza inventare', () => {
  const p = pazienteDalTesto;
  assert.deepEqual(p('Donna di 56 anni, in menopausa.'), { e: 56, s: 'F' });
  assert.deepEqual(p('Bambino di 18 mesi con soffio.'), { m: 18, s: 'M' });
  assert.deepEqual(p('Paziente di 52 anni con carcinoma.'), { e: 52 });
  assert.deepEqual(p('Uomo adulto. Da due giorni dolore.'), { s: 'M' });
  assert.deepEqual(p('Bambino tra 1 e 5 anni (età precisa e sesso non forniti)'), { f: 'prescolare' });
  assert.equal(p('Paziente con lesione in sorveglianza. Due esami a distanza di circa 3 anni'), null);
  assert.equal(p(''), null);
});
test('paziente inventato: data di nascita coerente con l\'età del caso, sesso coerente col nome, cognomi diversi', () => {
  const casi = {}, ids = [], quando = new Date('2026-12-29T18:00').getTime();
  for (let i = 0; i < 40; i++) { ids.push('c' + i); casi['c' + i] = { distretto: 'Addome', paz: { e: 1 + i * 2, s: i % 2 ? 'F' : 'M' } }; }
  const out = pazientiFittizi(ids, casi, quando);
  ids.forEach((id, i) => { assert.equal(etaAl(out[id].nascita, quando).anni, 1 + i * 2, out[id].nascita); assert.equal(out[id].sesso, i % 2 ? 'F' : 'M'); assert.ok(!out[id].etaInv && !out[id].sessoInv); });
  assert.equal(new Set(ids.map((x) => out[x].cognome)).size, 40);
  const m = pazientiFittizi(['x'], { x: { distretto: 'Cuore', paz: { m: 18, s: 'M' } } }, quando).x; assert.equal(etaAl(m.nascita, quando).mesi, 18);
  // sesso ignoto: non si inventa dove si potrebbe vedere nelle immagini, altrove è segnato come inventato
  const s = pazientiFittizi(['a', 'b', 'd'], { a: { distretto: 'Addome' }, b: { distretto: 'Encefalo' }, d: { distretto: 'Muscolo-scheletrico', quesito: 'trauma dell\'anca' } }, quando);
  assert.equal(s.a.sesso, 'n.d.'); assert.ok(s.a.etaInv); assert.match(s.b.sesso, /^[MF]$/); assert.ok(s.b.sessoInv); assert.equal(s.d.sesso, 'n.d.');
});
test('colleghi inventati: al massimo tre, mai con il cognome di un paziente', () => {
  const v = Object.values(colleghiFittizi(['1', '2', '3', '4', '5'], ['Rossetti', 'Russo'])); assert.equal(v.length, 5); assert.equal(new Set(v).size, 3); assert.ok(v.every((x) => /^Dott/.test(x) && !/Rossetti|Russo/.test(x)));
});
test('filtri e ordinamento', () => {
  const r = [{ id: 1, prov: 'PS', prio: 'urgente', met: 'TC', distretto: 'Torace', stato: 'da', med: 'A', testo: 'Rossi Età', chiavi: { eta: 30, paz: 'Rossi' } }, { id: 2, prov: 'OBI', prio: 'ordinaria', met: 'TC', distretto: 'Addome', stato: 'fatto', med: 'B', testo: 'Bianchi', chiavi: { eta: 9, paz: 'Bianchi' } }];
  const f = (x) => filtraRighe(r, x).map((y) => y.id);
  assert.deepEqual(f({}), [1, 2]); assert.deepEqual(f({ prov: 'OBI' }), [2]); assert.deepEqual(f({ esame: 'TC' }), [1, 2]); assert.deepEqual(f({ esame: 'TC|Torace' }), [1]);
  assert.deepEqual(f({ prio: 'urgente', med: 'B' }), []); assert.deepEqual(f({ med: 'B' }), [2]); assert.deepEqual(f({ cerca: 'eta ROSSI' }), [1]); assert.deepEqual(f({ stato: 'da' }), [1]);
  assert.deepEqual(ordinaRighe(r, { c: 'eta' }).map((x) => x.id), [2, 1]); assert.deepEqual(ordinaRighe(r, { c: 'eta', giu: true }).map((x) => x.id), [1, 2]); assert.equal(ordinaRighe(r, null), r);
});
test('imprevisti: tre scelte complete in due lingue, una sola giusta, riferimenti; programma senza ripetizioni e adatto allo scenario', () => {
  assert.equal(new Set(IMPREVISTI.map((x) => x.id)).size, IMPREVISTI.length);
  for (const x of IMPREVISTI) { assert.equal(x.opz.length, 3, x.id); assert.equal(x.opz.filter((o) => o[0] === 1).length, 1, x.id); assert.ok(riferimenti(x).every(Boolean) && /<svg/.test(avatarDi(x.chi, 1)) && x.titolo[1] && x.testo[1]); for (const o of x.opz) assert.ok(o.length === 5 && o.slice(1).every((t) => t.length > 5), x.id); }
  for (const tipo of ['ps', 'reparto', 'nm']) for (let i = 0; i < 50; i++) {
    const p = programmaImprevisti(7, 42e5, tipo); assert.equal(new Set(p.map((x) => x.id)).size, 7); assert.ok(p.every((x, k) => x.t < 42e5 && (!k || x.t > p[k - 1].t)));
    for (const y of p) { const x = IMPREVISTI.find((z) => z.id === y.id); assert.ok(adatto(x, tipo)); }
  }
  assert.deepEqual(programmaImprevisti(0, 42e5), []);
});
test('gioco Imprevisti!: stesso link, stessa partita; punti e link controllati', () => {
  const ids = (p) => p.map((z) => z.x.id + z.opz.map((o) => o[0]).join()).join('|');
  for (const s of ['ps', 'reparto', 'cup']) { const a = partita(s, 'abc123'); assert.equal(a.length, N); assert.equal(new Set(a.map((z) => z.x.id)).size, N); assert.equal(ids(a), ids(partita(s, 'abc123'))); assert.notEqual(ids(a), ids(partita(s, 'zzz999'))); assert.ok(a.every((z) => adatto(z.x, s))); }
  assert.equal(punti(1, 45), 150); assert.equal(punti(1, 0), 100); assert.equal(punti(0.5, 40), 50); assert.equal(punti(0, 45), 0);
  assert.deepEqual(leggiSfida('cup-abc123-870'), { scenario: 'cup', seme: 'abc123', daBattere: 870 }); assert.equal(leggiSfida('ps-abc123-9999').daBattere, N * 150); assert.equal(leggiSfida('x-<b>'), null);
});
test('imprevisti: la risposta giusta non si indovina dalla lunghezza, in italiano e in inglese', () => {
  for (const k of [1, 2]) { let lunga = 0, corta = 0; for (const x of IMPREVISTI) { const g = x.opz.find((o) => o[0] === 1)[k].length, a = x.opz.filter((o) => o[0] !== 1).map((o) => o[k].length); if (g > Math.max(...a)) lunga++; if (g < Math.min(...a)) corta++; assert.ok(g / ((a[0] + a[1]) / 2) < 1.5, `${x.id}: risposta giusta troppo lunga rispetto alle altre`); }
    assert.ok(lunga <= IMPREVISTI.length * 0.42, `la giusta è la più lunga ${lunga} volte`); assert.ok(corta <= IMPREVISTI.length * 0.42, `la giusta è la più corta ${corta} volte`); }
});
test('gioco «Il turno»: casi aperti senza account solo se visibili, mai SIRM, screening, vetrini o simulati', () => {
  const c = { id: 'caso-x', modalita: 'TC', distretto: 'Torace', difficolta: 'Base', titolo: 'TC del torace', anamnesi: 'Uomo di 50 anni', opzioni: [{}, {}] };
  assert.equal(casoDaTurno(c), true);
  for (const no of [{ visibile: false }, { riservato: {} }, { commentato: true }, { screening: {} }, { scheda_vetrino: {} }, { modalita: 'Mammografia' }, { distretto: 'Informatica' }, { anamnesi: 'CASO SIMULATO: noduli' }, { opzioni: [] }]) assert.equal(casoDaTurno({ ...c, ...no }), false, JSON.stringify(no));
});
test('imprevisti del turno: ogni volta a caso, senza CUP, prima quelli non ancora visti, con attese diverse', () => {
  const ids = IMPREVISTI.filter((x) => adatto(x, 'tutti')).map((x) => x.id), visti = ids.slice(0, 40), fa = (v = []) => programmaImprevisti(999, 1, 'tutti', Math.random, { visti: v, passo: 50e3 }), p = fa(visti);
  assert.equal(new Set(p.map((x) => x.id)).size, ids.length); assert.ok(ids.length > 55); assert.ok(!ids.includes('password'));
  assert.ok(p.slice(0, ids.length - 40).every((x) => !visti.includes(x.id)), 'prima i mai visti');
  const att = p.slice(1).map((x, i) => x.t - p[i].t); assert.ok(att.every((a) => a >= 24e3 && a <= 76e3)); assert.ok(new Set(att).size > 20);
  assert.ok(new Set(Array.from({ length: 40 }, () => fa()[0].id)).size > 12, 'il primo cambia'); assert.notDeepEqual(fa().map((x) => x.id), fa().map((x) => x.id));
});
test('gioco Imprevisti!: partita nuova con imprevisti freschi', () => {
  const v = partita('ps', semeFresco('ps', [])).map((z) => z.x.id), q = partita('ps', semeFresco('ps', v)).map((z) => z.x.id); assert.ok(q.filter((x) => v.includes(x)).length <= 1);
});
test('gioco dei TSRM: imprevisti completi in due lingue, riferimenti, cinque ambienti, stesso link stessa partita', () => {
  const T = GIOCO_TSRM, ids = (p) => p.map((z) => z.x.id + z.opz.map((o) => o[0]).join()).join('|');
  assert.ok(TSRM.length >= 50); assert.equal(new Set([...TSRM, ...IMPREVISTI].map((x) => x.id)).size, TSRM.length + IMPREVISTI.length);
  for (const x of TSRM) { assert.equal(x.opz.length, 3, x.id); assert.equal(x.opz.filter((o) => o[0] === 1).length, 1, x.id); assert.ok(x.opz.every((o) => o.length === 5 && o.slice(1).every((t) => t.length > 5)), x.id); assert.ok(x.titolo[1] && x.testo[1] && T.rif(x).every(Boolean), x.id); assert.ok(x.solo.length && x.solo.every((s) => T.scenari[s]), x.id); assert.notEqual(avatarDi(x.chi, 0), x.chi === 'tsrm' ? '' : avatarDi('tsrm', 0), `${x.id}: personaggio inesistente`); if (x.fx) assert.ok(SUONI[x.fx], x.id); }
  for (const s of Object.keys(T.scenari)) { const a = partita(s, 'abc123', T); assert.equal(new Set(a.map((z) => z.x.id)).size, N); assert.equal(ids(a), ids(partita(s, 'abc123', T))); assert.notEqual(ids(a), ids(partita(s, 'zzz999', T))); assert.ok(T.lista(s).length >= 2 * N, s);
    const v = a.map((z) => z.x.id), q = partita(s, semeFresco(s, v, T), T).filter((z) => v.includes(z.x.id)).length; assert.ok(q <= 3, `${s}: ${q} ripetuti`); }
  assert.deepEqual(leggiSfida('rm-abc123-700', T), { scenario: 'rm', seme: 'abc123', daBattere: 700 }); assert.equal(leggiSfida('cup-abc123', T), null); assert.equal(leggiSfida('rm-abc123'), null); assert.equal(leggiSfida('constructor-abc123', T), null);
  for (const k of [1, 2]) { let lunga = 0, corta = 0; for (const x of TSRM) { const g = x.opz.find((o) => o[0] === 1)[k].length, a = x.opz.filter((o) => o[0] !== 1).map((o) => o[k].length); if (g > Math.max(...a)) lunga++; if (g < Math.min(...a)) corta++; assert.ok(g / ((a[0] + a[1]) / 2) < 1.5, x.id); } assert.ok(lunga <= TSRM.length * 0.42 && corta <= TSRM.length * 0.42, `${lunga} ${corta}`); }
});
test('telefono del turno: ogni battuta in due lingue, senza doppioni', () => {
  assert.ok(TELEFONATE.length >= 20); assert.equal(new Set(TELEFONATE.map((x) => x[0])).size, TELEFONATE.length);
  for (const [it, en] of TELEFONATE) { assert.ok(it.length > 15 && en.length > 15); assert.notEqual(it, en); assert.ok(!/undefined/.test(it + en)); }
});
test('audio dei giochi: ogni effetto degli imprevisti ha il suo suono, e senza Web Audio non si rompe niente', () => {
  for (const x of IMPREVISTI) if (x.fx) assert.ok(SUONI[x.fx], `${x.id}: manca il suono «${x.fx}»`);
  for (const [k, f] of Object.entries(SUONI)) { let n = 0; const conta = (...a) => { n++; assert.ok(a.slice(0, 2).every(Number.isFinite), k); }; f(conta, conta); assert.ok(n > 0, k); }
  assert.doesNotThrow(() => suona('giusto')); assert.doesNotThrow(() => suona('inesistente'));
});
// ---- gioco «Il turno», 30/12: conseguenze, temi, telefonate da gestire, stress, sfida e pagella
globalThis.document ??= undefined;
const conPagina = (f) => { const d = globalThis.document; globalThis.document = { documentElement: { lang: 'it' }, body: { classList: { toggle() {}, remove() {} } } }; try { return f(); } finally { globalThis.document = d; } };
const POOL = Array.from({ length: 160 }, (_, i) => ({ id: `caso-${String(i).padStart(3, '0')}`, modalita: ['TC', 'RX', 'RM', 'Ecografia'][i % 4], difficolta: 'Base' }));
const lista = (n, _t, fonte) => fonte.sort(() => Math.random() - 0.5).slice(0, n).map((c, i) => ({ id: c.id, prio: ['urgente', 'prioritaria', 'ordinaria'][i % 3], prov: 'Reparto', atteso: 12, arrivo: i === 1 ? 9 : 0 }));
const dividi = (tutti, n) => new Set(tutti.slice(0, n).map((x) => x.id));
const partitaDi = (x = {}) => TU.preparaPartita({ seme: 'abc123', tema: 'normale', passo: 120e3, pool: POOL, casiLista: lista, dividiLista: dividi, ...x });
const sessione = (x = {}) => { const p = partitaDi(), ora = Date.now(); return { livello: 'turno', inizio: ora, scadenza: ora + 36e5, risultati: {}, stress: 20, tema: 'normale', ritmoId: 'vero', ...p, seme: 'abc123', info: p.info.map((y) => ({ ...y, mio: p.casi.includes(y.id) })), ...x }; };
test('turno: stesso seme, stessa partita; seme diverso o tema diverso, partita diversa', () => {
  const a = partitaDi(), chiave = (p) => JSON.stringify([p.casi, p.info.map((x) => [x.id, x.arrivo]), p.imprevisti.slice(0, 40).map((x) => [x.id, x.t])]);
  assert.equal(chiave(a), chiave(partitaDi({ pool: [...POOL].reverse() }))); assert.notEqual(chiave(a), chiave(partitaDi({ seme: 'zzz999' }))); assert.notEqual(chiave(a), chiave(partitaDi({ tema: 'notte' })));
  assert.equal(a.casi.length, 10); assert.equal(new Set(a.info.map((x) => x.id)).size, a.info.length); const ps = a.info.filter((x) => x.ps); assert.equal(ps.length, TEMI.normale.ps); assert.ok(ps.every((x) => x.arrivo >= 6 && x.arrivo < 52 && x.via > x.arrivo));
  assert.ok(partitaDi({ tema: 'notte' }).info.filter((x) => x.ps).every((x) => x.via > 1e6), 'di notte nessun collega li prende'); const r = Math.random; partitaDi(); assert.equal(Math.random, r, 'Math.random torna quello vero');
});
test('turno: temi con imprevisti che esistono e che possono capitare', () => {
  for (const [k, t] of Object.entries(TEMI)) { for (const id of t.no) assert.ok(IMPREVISTI.some((y) => y.id === id), `${k}: ${id}`); assert.ok(!t.primi.some((id) => t.no.includes(id)), k); { const p = partitaDi({ tema: k }); assert.ok(!p.imprevisti.some((x) => !x.id || t.no.includes(x.id)), k); assert.ok(p.imprevisti.length > 60, `${k}: ${p.imprevisti.length}`); } for (const id of t.primi) { const x = IMPREVISTI.find((y) => y.id === id); assert.ok(x && adatto(x, 'tutti'), `${k}: ${id}`); } if (t.primi.length) { const p = partitaDi({ tema: k }); assert.ok(p.imprevisti.slice(0, 8).filter((x) => t.primi.includes(x.id)).length >= 4, k); assert.equal(new Set(p.imprevisti.map((x) => x.id)).size, p.imprevisti.length); } }
});
test('turno: conseguenze solo dopo una scelta sbagliata, con origini esistenti; mai sorteggiate', () => {
  for (const s of SEGUITI) { for (const d of s.da) { const [id, n] = d.split(':'), x = IMPREVISTI.find((y) => y.id === id); assert.ok(x && !x.seguito && adatto(x, 'tutti'), `${s.id}: ${d}`); if (n) assert.equal(x.opz[n][0], 0, `${s.id}: ${d} non è una scelta sbagliata`); } for (const t of ['tutti', 'ps', 'reparto', 'cup', 'nm']) assert.ok(!adatto(s, t)); }
  const da = SEGUITI.flatMap((s) => s.da); assert.equal(new Set(da).size, da.length, 'una sola conseguenza per imprevisto');
  let g = sessione(); TU.dopoImprevisto(g, { id: 'allergia' }, 0); assert.equal(g.imprevisti.at(-1).id, 'c-allergia'); assert.equal(g.imprevisti.at(-1).da, 'allergia'); assert.equal(g.stress, 32);
  const n = g.imprevisti.length; TU.dopoImprevisto(g, { id: 'c-allergia', da: 'allergia' }, 0); assert.equal(g.imprevisti.length, n, 'una conseguenza non ne genera altre');
  g = sessione(); const m = g.imprevisti.length; TU.dopoImprevisto(g, { id: 'allergia' }, 1, 0, () => 0.1); assert.equal(g.imprevisti.length, m); assert.ok(g.grazie); assert.equal(g.stress, 14);
  g = sessione(); for (const x of IMPREVISTI.filter((y) => !y.seguito)) TU.dopoImprevisto(g, { id: x.id }, 0); assert.ok(g.seguiti <= 6);
  const segue = (id, n, tema = 'normale') => { const q = sessione({ tema }); TU.dopoImprevisto(q, { id }, 0, n); return q.imprevisti.find((y) => y.da)?.id || ''; };
  assert.equal(segue('torta', 1), 'c-vero'); assert.equal(segue('torta', 2), 'c-direttore', 'chi manda via la festa non dà fuoco al reparto'); assert.equal(segue('vip', 1), 'c-coda'); assert.equal(segue('vip', 2), 'c-direttore'); assert.equal(segue('chirurgo', 1), 'c-chirurgo'); assert.equal(segue('comeva', 1), '', 'il direttore non racconta sé stesso'); assert.equal(segue('peso', 1, 'notte'), '', 'di notte niente direttore');
  g = sessione(); g.scadenza = Date.now() + 6e4; TU.dopoImprevisto(g, { id: 'allergia' }, 0); assert.ok(!g.seguiti, 'a fine turno niente conseguenze');
});
test('turno: telefonate da gestire complete e non riconoscibili dalla lunghezza', () => {
  for (const x of TELEFONATE_VERE) { assert.ok(['persone', 'sicurezza', 'priorita'].includes(x.a)); assert.equal(x.t.length, 2); for (const o of [x.si, x.no]) { assert.equal(o.length, 4); assert.ok(o.every((y) => y.length > 5)); } }
  for (const k of [0, 1]) { const l = TELEFONATE_VERE.filter((x) => x.si[k].length > x.no[k].length).length; assert.ok(l >= 3 && l <= TELEFONATE_VERE.length * 0.65, `${l}`); }
  for (const [it, en] of Object.values(GRAZIE)) assert.ok(it && en);
});
test('turno: stress, pausa, crollo ed esami dal PS', () => conPagina(() => {
  let g = sessione({ stress: 60 }); const s = g.scadenza; g.info.forEach((x) => { x.arrivo = 99; }); assert.ok(TU.faiPausa(g)); assert.equal(g.stress, 30); assert.equal(g.scadenza, s - 12e4); assert.equal(TU.faiPausa(g), '', 'non due di fila');
  g = sessione({ stress: 60 }); g.info.forEach((x) => { x.arrivo = 0; }); g.inizio -= 5 * 6e4; TU.faiPausa(g); assert.equal(g.stress, 50); assert.equal(g.pauseMale, 1);
  g = sessione({ stress: 100 }); const a = TU.battito(g); assert.equal(g.crolli, 1); assert.equal(g.stress, 55); assert.ok(a.length);
  g = sessione(); g.info.forEach((x) => { if (x.ps) x.arrivo = 0; }); assert.match(TU.battito(g).join(), /PS/); assert.equal(TU.battito(g), null, 'un solo avviso');
}));
test('turno: punti, pagella e link della sfida', () => conPagina(() => {
  const g = sessione(); g.info[0].prio = 'urgente'; g.info[0].arrivo = 0; TU.dopoReferto(g, g.info[0].id); TU.dopoTelefonata(g, 'ictus', 1); TU.dopoTelefonata(g, 'pallido', null); TU.dopoTelefonata(g, '', null);
  const e = { casi: g.casi.map((id, i) => ({ id, punteggio: i ? 0 : 100, nonSvolto: !!i })), imprevisti: [{ id: 'allergia', v: 1 }, { id: 'parenti', v: 0 }], turno: TU.riassunto(g) };
  assert.equal(e.turno.telefonate.length, 2); assert.equal(TU.puntiTurno(e), 100 + 50 + 25);
  const { voti, finale } = TU.pagella(e); assert.equal(voti.referti, 10); assert.equal(voti.sicurezza, 100); assert.equal(voti.persone, 0); assert.equal(voti.priorita, 50); assert.ok(finale >= 0 && finale <= 10);
  const h = TU.htmlPagella(e, (x) => String(x)); assert.ok(!/undefined|NaN/.test(h)); assert.match(h, /Da ripassare/);
  assert.deepEqual(TU.leggiSfidaTurno('abc123-notte-vero-640'), { seme: 'abc123', tema: 'notte', ritmo: 'vero', daBattere: 640 }); for (const x of ['', 'esito', 'abc123-boh-vero-1', 'abc-notte-vero-1', 'abc123-notte-vero-<b>']) assert.equal(TU.leggiSfidaTurno(x), null);
}));
test('turno: telefonate escluse esistenti; figura giusta per le battute che la richiedono', () => {
  for (const l of Object.values(TELEFONATE_NO)) for (const id of l) assert.ok(TELEFONATE_VERE.some((x) => x.id === id), id);
  assert.equal(figuraDi('figlio', 1), 0); assert.equal(figuraDi('bimbo', 0), 1); assert.equal(figuraDi('peso', 1), 1); assert.equal(figuraDi('peso'), 0);
  // chi parla al maschile o al femminile di sé deve avere la figura fissa
  for (const x of IMPREVISTI) if (/\b(sono (il figlio|bloccato|stato|stata)|mi ero sedut|mia moglie|mio marito|da solo e)\b/i.test(x.testo[0]) && ['parente', 'paziente', 'direttore', 'infermiere', 'tsrm', 'collega'].includes(x.chi || 'tsrm')) assert.equal(figuraDi(x.id, 0), figuraDi(x.id, 1), x.id);
});
test('turno: guasti del visualizzatore ripetibili, distanziati, assenti nel turno tranquillo', () => {
  const g = partitaDi().guasti; assert.equal(g.length, 6); assert.deepEqual(g, partitaDi().guasti); assert.ok(g.every((x, i) => GUASTI[x.tipo] && x.t > 0 && x.t < 58 * 6e4 && (!i || (x.t > g[i - 1].t && x.tipo !== g[i - 1].tipo)))); assert.equal(partitaDi({ passo: 300e3 }).guasti.length, 0); assert.equal(partitaDi({ passo: 50e3 }).guasti.length, 9);
  const s = sessione(); assert.equal(TU.prossimoGuasto(s), null); s.inizio -= 40 * 6e4; const t = TU.prossimoGuasto(s); assert.equal(t, s.guasti[0].tipo); assert.equal(TU.prossimoGuasto(s), null, 'mai due vicini'); s.guastoDopo = 0; assert.ok(TU.prossimoGuasto(s)); s.guastoDopo = 0; s.scadenza = Date.now() + 6e4; assert.equal(TU.prossimoGuasto(s), null, 'non alla fine');
  for (const x of Object.values(GUASTI)) assert.ok(x.s <= 30 && x.n[1] && x.d[1]);
  // «Aggiornamento in corso» c'è in ogni turno, tra i primi due guasti, e mai due guasti uguali di fila
  for (let i = 0; i < 200; i++) for (const passo of [120e3, 50e3]) { const l = partitaDi({ seme: 's' + String(i).padStart(5, '0'), passo }).guasti; assert.ok(l.slice(0, 2).some((x) => x.tipo === 'aggiorna'), 'seme ' + i); assert.ok(l.every((x, j) => !j || x.tipo !== l[j - 1].tipo)); }
});
test('turno: due alla volta, sempre uno grave e uno che può aspettare', () => conPagina(() => {
  for (const id of IMPREVISTI.map((x) => x.id)) assert.ok([1, 2, 3].includes(TU.gravita(id)));
  const s = sessione(), prendi = (n) => s.imprevisti.find((y) => TU.gravita(y.id) === n); const p = prendi(1); assert.equal(TU.compagno(s, p), null, 'non subito');
  s.imprevisti.filter((y) => TU.gravita(y.id) === 2).slice(0, 2).forEach((y) => { y.v = 1; }); const q = TU.compagno(s, p); assert.equal(TU.gravita(q.id), 3); assert.equal(TU.compagno({ ...s, ritmoId: 'calmo' }, p), null);
  const b = structuredClone(s); assert.match(TU.dopoDoppio(s, p, q, true), /giusto/); assert.equal(s.doppi[0].v, 1); assert.ok(s.imprevisti.find((y) => y.id === q.id).prima); assert.equal(TU.compagno(s, s.imprevisti.find((y) => y.id === p.id)), null, 'lo stesso non due volte');
  assert.match(TU.dopoDoppio(b, p, q, false), /sbagliato/); assert.ok(b.stress > s.stress); const e = { casi: [], imprevisti: [], turno: TU.riassunto(b) }; assert.equal(TU.pagella(e).voti.priorita, 0); assert.match(TU.htmlPagella(e, String), /Due alla volta/); assert.equal(TU.puntiTurno({ ...e, turno: TU.riassunto(s) }), 20);
}));
