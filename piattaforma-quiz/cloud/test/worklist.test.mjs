// Lista di lavoro come in un RIS (29/12/2026): pazienti e medici inventati, filtri, ordinamento, imprevisti.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { pazientiFittizi, colleghiFittizi, filtraRighe, ordinaRighe, etaAl } from '../web/worklist.js';
import { SUONI, suona } from '../web/suoni.js';
import { TELEFONATE, IMPREVISTI, programmaImprevisti, adatto, riferimenti, avatarDi } from '../web/imprevisti.js';
import { semeFresco, partita, punti, leggiSfida, N } from '../web/imprevisti-gioco.js';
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
test('telefono del turno: ogni battuta in due lingue, senza doppioni', () => {
  assert.ok(TELEFONATE.length >= 20); assert.equal(new Set(TELEFONATE.map((x) => x[0])).size, TELEFONATE.length);
  for (const [it, en] of TELEFONATE) { assert.ok(it.length > 15 && en.length > 15); assert.notEqual(it, en); assert.ok(!/undefined/.test(it + en)); }
});
test('audio dei giochi: ogni effetto degli imprevisti ha il suo suono, e senza Web Audio non si rompe niente', () => {
  for (const x of IMPREVISTI) if (x.fx) assert.ok(SUONI[x.fx], `${x.id}: manca il suono «${x.fx}»`);
  for (const [k, f] of Object.entries(SUONI)) { let n = 0; const conta = (...a) => { n++; assert.ok(a.slice(0, 2).every(Number.isFinite), k); }; f(conta, conta); assert.ok(n > 0, k); }
  assert.doesNotThrow(() => suona('giusto')); assert.doesNotThrow(() => suona('inesistente'));
});
