// Guasti di macchine e sistemi nel turno del medico e del TSRM (31/12): ruoli, seguiti, ripartenze, lunghezza delle risposte
import { test } from 'node:test'; import assert from 'node:assert/strict';
import { riferimenti, titoloImprevisto, trova, avatarDi, effetto } from '../web/imprevisti.js';
import * as TU from '../web/turno.js'; import { carica } from '../web/turno-tsrm.js';
import { SEGUITI_TELEFONO, annotaTelefonata } from '../web/turno-telefono.js'; import { GUASTI } from '../web/guasti.js';
import * as G from '../web/turno-guasti.js';
globalThis.document ??= { documentElement: { lang: 'it' } };
carica(); G.registraGuasti(titoloImprevisto);
const MED = [...G.GUASTI_MEDICO, ...G.RIPARTENZE_MEDICO], TEC = [...G.GUASTI_TSRM, ...G.RIPARTENZE_TSRM], TUTTI = [...MED, ...TEC];
const g0 = (piu = {}) => ({ inizio: Date.now() - 5 * 6e4, scadenza: Date.now() + 50 * 6e4, info: [], elenco: [], casi: [], risultati: {}, imprevisti: [], tema: 'normale', stress: 10, ...piu });
test('ogni guasto: due lingue, una sola risposta giusta, perché e fonte', () => {
  assert.equal(new Set(TUTTI.map((x) => x.id)).size, TUTTI.length);
  for (const x of TUTTI) { assert.equal(x.opz.filter((o) => o[0] === 1).length, 1, x.id); assert.equal(x.opz.length, 3); for (const o of x.opz) assert.ok(o.length === 5 && o.slice(1).every((t) => t && !/undefined/.test(t)), x.id); for (const y of [x.titolo, x.testo]) assert.ok(y[0] && y[1] && y[0] !== y[1], x.id); const r = riferimenti(x); assert.ok(r.length && r.every((y) => typeof y === 'string' && y.length > 20), x.id); assert.ok(avatarDi(x.chi, 0).length > 50, x.id); assert.equal(typeof effetto(x.fx), 'string'); }
});
test('la risposta giusta non si indovina dalla lunghezza', () => {
  for (const l of [MED, TEC]) for (const k of [1, 2]) { const n = l.filter((x) => { const a = x.opz.find((o) => o[0] === 1)[k].length; return x.opz.every((o) => o[k].length <= a); }).length; assert.ok(n <= l.length * 0.6, `la più lunga è giusta ${n} volte su ${l.length} (${k})`); }
});
test('ogni guasto continua o finisce al telefono, dopo la risposta giusta e dopo quella sbagliata', () => {
  for (const id of [...G.TUTTI_GUASTI.medico, ...G.TUTTI_GUASTI.tsrm]) { assert.ok(trova(id), id); for (const v of [1, 0]) { const g = g0(), r = G.dopoGuasto(g, id, v, () => 0.5); assert.ok(r && (r.seguito || r.fine != null), id + v); if (r.seguito) { const y = g.imprevisti[0]; assert.equal(y.da, id); assert.ok(trova(y.id)); y.v = null; g.imprevisti.push({ id, v }); assert.ok(G.filoGuasto(g, y, 0, titoloImprevisto)?.ponte, id + v); assert.ok(G.filoGuasto(g, y, 1, titoloImprevisto)?.ponte); } else assert.ok(SEGUITI_TELEFONO[G.chiaveGuasto(id)][r.fine ? 'si' : 'no'][1], id); } }
  for (const x of [...G.RIPARTENZE_MEDICO, ...G.RIPARTENZE_TSRM]) for (const v of [1, 0]) { const r = G.dopoGuasto(g0(), x.id, v, () => 0.5); assert.ok(r.seguito || r.fine === v, x.id); }
  assert.equal(G.dopoGuasto(g0(), 'acciughe', 1), null);
});
test('cryptolocker solo se la mail è stata aperta o girata', () => {
  for (const [m, c] of [['g-mail', 'g-cripto'], ['tg-mail', 'tg-cripto']]) { assert.deepEqual(G.dopoGuasto(g0(), m, 1), { fine: 1 }); assert.equal(G.dopoGuasto(g0(), m, 0).seguito, c); for (const id of [m, c]) assert.ok(trova(id).gioco && trova(id).rif.includes('cisa')); }
});
test('durante il fermo gli esami di quella metodica aspettano la ripartenza, gli altri no', () => {
  const g = g0({ info: [{ id: 'a', arrivo: 6 }, { id: 'b', arrivo: 6 }, { id: 'c', arrivo: 30 }], elenco: [{ id: 'a', modalita: 'TC' }, { id: 'b', modalita: 'RM' }, { id: 'c', modalita: 'TC' }] });
  G.dopoGuasto(g, 'macchina', 1, () => 0.5); assert.ok(g.info[0].arrivo > 8 && g.info[1].arrivo === 6 && g.info[2].arrivo === 30); const f = G.inCorso(g, 0); assert.equal(f.length, 1); assert.equal(f[0].che, 'TC'); assert.ok(f[0].resta > 2 * 6e4);
  assert.deepEqual(G.dopoGuasto(g0({ scadenza: Date.now() + 2 * 6e4 }), 'macchina', 1), { niente: 1 });
});
test('scelta dei guasti: una macchina della lista, di notte niente sportello', () => {
  for (let i = 0; i < 300; i++) { const m = G.scegliGuasti('medico', ['TC']), t = G.scegliGuasti('tsrm', ['RM']); assert.equal(m.length, 3); assert.ok(!m.includes('g-rm') && !m.includes('rxrotto')); assert.ok(t.includes('tg-rm')); assert.ok(!G.scegliGuasti('tsrm', ['Mammografia'], [], true).some((x) => /cd|stampante|monitor/.test(x))); }
  assert.deepEqual(G.senzaGuasti(['pacs', 'phishing', 'torta'], ['g-mail']), ['torta']);
});
test('TSRM: ogni imprevisto con la metodica giusta, i guasti della macchina solo con il paziente in sala', () => {
  const a = (id, met, sala) => G.adattoAlCaso(id, trova(id), met, sala);
  assert.ok(a('tg-tc', 'TC', true) && !a('tg-tc', 'TC', false) && !a('tg-tc', 'RM', true) && !a('tg-tc', '', false)); assert.ok(a('tg-rx', 'Mammografia', true)); assert.ok(a('tg-pacs', 'RM', true) && a('tg-pacs', '', false)); assert.ok(a('tr-tc', 'RM', false));
  for (const x of TEC) assert.ok(!/refert(o|a|iamo) io/i.test(x.opz.find((o) => o[0] === 1)[1]), x.id);
});
test('partita: tre guasti nel programma dei due giochi, ripetibile; monitor guasto senza lampeggi', () => {
  const pool = Array.from({ length: 40 }, (_, i) => ({ id: 'c' + i, modalita: ['TC', 'RX', 'RM', 'Ecografia'][i % 4] })), lista = (n, t, f) => f.slice(0, n).map((c, i) => ({ id: c.id, prio: i % 3 ? 'ordinaria' : 'urgente', atteso: 5, arrivo: i > n - 3 ? 5 : 0 })), dividi = (l, n) => new Set(l.slice(0, n).map((x) => x.id));
  for (const [tema, gioco, durata, n] of [['normale', 'medico', 60, 10], ['tecnico', 'tsrm', 45, 8]]) for (let i = 0; i < 60; i++) { const d = { seme: 's' + String(i).padStart(5, '0'), tema, passo: 120e3, pool, casiLista: lista, dividiLista: dividi, durata, n }, p = TU.preparaPartita(d); assert.equal(p.imprevisti.filter((x) => G.TUTTI_GUASTI[gioco].includes(x.id)).length, 3, tema + i); assert.deepEqual(p.imprevisti, TU.preparaPartita(d).imprevisti); assert.equal(new Set(p.imprevisti.map((x) => x.id)).size, p.imprevisti.length); assert.ok(p.imprevisti.filter((x) => G.TUTTI_GUASTI[gioco].includes(x.id)).every((x) => x.t < (durata - 8) * 6e4), 'in tempo'); assert.ok(p.guasti.every((x) => GUASTI[x.tipo])); }
  assert.equal(Object.values(GUASTI).filter((x) => x.mon).length, 5);
});
test('monitor: una telefonata sola per turno, con le parole del ruolo', () => {
  for (const [gioco, id] of [[undefined, 'gu-mon-medico'], ['tsrm', 'gu-mon-tsrm']]) { const g = g0({ gioco }); G.dopoMonitor(g, 1, annotaTelefonata); G.dopoMonitor(g, 0, annotaTelefonata); assert.equal(g.richiami.length, 1); assert.equal(g.richiami[0].id, id); }
  const g = g0(); TU.dopoImprevisto(g, { id: 'pacs' }, 1, 0, () => 0.5); assert.equal(g.imprevisti[0].id, 'r-pacs'); TU.dopoImprevisto(g, { id: 'r-pacs' }, 0, 1, () => 0.5); assert.equal(g.richiami[0].id, 'gu-r-pacs');
});
test('imprevisti che c\'erano già: nessuno resta senza seguito, in due lingue', async () => {
  const { FINALI_GIA, chiaveGia, registraSeguiti } = await import('../web/turno-seguiti.js'); registraSeguiti();
  for (const [id, x] of Object.entries(FINALI_GIA)) { assert.ok(trova(id) && !trova(id).seguito, id); for (const t of [...x.si, ...x.no]) assert.ok(t.length > 40, id); for (const v of [1, 0]) { const g = g0({ tema: id.startsWith('t-') ? 'tecnico' : 'normale' }); TU.dopoImprevisto(g, { id }, v, 1, () => 0.5); assert.ok(g.richiami.some((y) => y.id === chiaveGia(id) && y.v === v), id + v); } }
  const { IMPREVISTI } = await import('../web/imprevisti.js'), { TSRM } = await import('../web/tsrm-dati.js'), { SEGUITI } = await import('../web/turno-dati.js'), { SEGUITI_TSRM } = await import('../web/turno-tsrm.js'), con = new Set([...SEGUITI, ...SEGUITI_TSRM].flatMap((x) => x.da.map((y) => y.split(':')[0])));
  for (const x of IMPREVISTI) if (!x.da) assert.ok(con.has(x.id) || FINALI_GIA[x.id] || G.TUTTI_GUASTI.medico.includes(x.id), x.id + ' senza seguito'); for (const x of TSRM) if (!x.da) assert.ok(con.has(x.id) || FINALI_GIA[x.id], x.id + ' senza seguito');
});
// voci: quelle delle parti nuove, e chi parla al telefono ha la voce giusta. Chi cambia una battuta deve registrarla di nuovo (strumenti_claude/voci)
test('voci: ogni battuta nuova è registrata in due lingue; le signore non parlano con voce da uomo', async () => {
  const doc = globalThis.document; globalThis.window ??= { addEventListener() {} }; doc.addEventListener ??= () => {}; doc.querySelectorAll ??= () => [];
  const [fs, { chiaveVoce }, { voceDonna }, N, Q] = await Promise.all([import('node:fs'), import('../web/voci-chiave.js'), import('../web/imprevisti.js'), import('../web/turno-urgenze-imprevisti.js'), import('../web/turno-seguiti.js')]); await import('../web/turno-urgenze.js'); Q.registraSeguiti();
  const V = new URL('../web/voci/', import.meta.url).pathname, l = new Set(JSON.parse(fs.readFileSync(V + 'elenco.json', 'utf8'))), manca = [];
  const su = (t) => { for (const k of [0, 1]) { const c = chiaveVoce(t, k); if (!l.has(c) || !fs.existsSync(`${V}${c}.mp3`) || fs.statSync(`${V}${c}.mp3`).size < 3000) manca.push(c); } };
  for (const x of [...TUTTI, ...N.NUOVI, ...N.SEGUITI_NUOVI]) su(x.testo[0]);
  for (const s of Object.values(SEGUITI_TELEFONO)) for (const r of [s.si, s.no]) if (r) su(r[0]);
  assert.deepEqual(manca, []);
  for (const t of ['La signora: «Sì»', 'La ragazza: «Sì»', 'La radiologa: «Sì»', 'Tua suocera: «Sì»', 'L\'oncologa: «Sì»']) assert.equal(voceDonna(t), true, t);
  for (const t of ['Il signore: «Sì»', 'Lo studente: «Sì»', 'L\'idraulico: «Sì»', 'I vigili del fuoco: «Sì»']) assert.equal(voceDonna(t), false, t);
});
