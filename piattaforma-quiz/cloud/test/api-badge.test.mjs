// Badge da condividere (16/12/2026): calcolo dai risultati (traguardi, serie, giorni di fila, distretti e metodiche,
// percorsi, ESR, screening, sfide, podio, autore, revisore) e API: elenco, link firmato /b/<codice> solo per i badge
// ottenuti, pagina pubblica verificata, codice manomesso respinto. Nomi e dati inventati.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import path from 'node:path'; import { fileURLToPath } from 'node:url';
import { portaLibera } from './porta.mjs';
import { calcolaBadge, slugBadge } from '../api/badge.mjs';
const QUI = path.dirname(fileURLToPath(import.meta.url));

// ---------------- calcolo (unitario)
const data = (g, h = 10) => `2026-11-${String(g).padStart(2, '0')} ${String(h).padStart(2, '0')}:00`;
const casiFinti = [...Array(30)].map((_, i) => ({ id: `c${i}`, distretto: i < 12 ? 'Torace' : 'Encefalo', modalita: 'TC', ...(i >= 20 ? { screening: { classe: 'normale' } } : {}) }));
const trova = (l, id) => l.find((b) => b.id === id);
test('traguardi, serie e giorni di fila: valgono dalla prima volta e solo una volta per caso', () => {
  const righe = [...Array(12)].map((_, i) => ({ caso: `c${i}`, data: data(i + 1), punteggio: 90, perfetta: true }))
    .concat([{ caso: 'c0', data: data(20), punteggio: 100, perfetta: true }]);   // ripetere un caso non conta
  const l = calcolaBadge({ account: { id: 'x' }, righe, casi: casiFinti });
  assert.equal(trova(l, 'casi-10').ottenuto, true); assert.equal(trova(l, 'casi-10').data, data(10));
  assert.equal(trova(l, 'casi-50').ottenuto, false); assert.equal(trova(l, 'casi-50').val, 12);
  assert.equal(trova(l, 'serie-10').ottenuto, true);
  assert.equal(trova(l, 'giorni-7').ottenuto, true); assert.equal(trova(l, 'giorni-30').val, 12);
  // un giorno saltato interrompe i giorni di fila
  const buco = calcolaBadge({ account: { id: 'x' }, righe: righe.filter((r) => r.data !== data(4)), casi: casiFinti });
  assert.equal(trova(buco, 'giorni-7').ottenuto, true, '5→12 sono 8 giorni');
  const buco2 = calcolaBadge({ account: { id: 'x' }, righe: righe.filter((r) => ![data(4), data(9)].includes(r.data)), casi: casiFinti });
  assert.equal(trova(buco2, 'giorni-7').ottenuto, false); assert.equal(trova(buco2, 'giorni-7').val, 4);
  // un errore interrompe la serie
  const err = righe.map((r, i) => (i === 5 ? { ...r, perfetta: false, punteggio: 20 } : r));
  assert.equal(trova(calcolaBadge({ account: { id: 'x' }, righe: err, casi: casiFinti }), 'serie-10').ottenuto, false);
});
test('distretti e metodiche: almeno 10 casi con media ≥ 80%, solo dove ci sono almeno 10 casi', () => {
  const righe = [...Array(10)].map((_, i) => ({ caso: `c${i}`, data: data(i + 1), punteggio: i === 0 ? 50 : 85 }));
  let l = calcolaBadge({ account: { id: 'x' }, righe, casi: casiFinti });
  assert.equal(trova(l, 'd-torace').ottenuto, true, 'media 81');
  assert.equal(trova(l, 'd-encefalo')?.ottenuto, false, 'encefalo ha 18 casi: il badge esiste ma non è ottenuto');
  assert.equal(trova(l, 'm-tc').ottenuto, true);
  l = calcolaBadge({ account: { id: 'x' }, righe: righe.map((r, i) => (i < 3 ? { ...r, punteggio: 40 } : r)), casi: casiFinti });
  assert.equal(trova(l, 'd-torace').ottenuto, false); assert.equal(trova(l, 'd-torace').media, 72);
  assert.equal(trova(calcolaBadge({ account: { id: 'x' }, righe, casi: casiFinti.slice(0, 9) }), 'd-torace'), undefined, 'meno di 10 casi visibili');
  assert.equal(slugBadge('Muscolo-scheletrico'), 'muscolo-scheletrico'); assert.equal(slugBadge('Età ossea'), 'eta-ossea');
});
test('percorsi, ESR e screening', () => {
  const percorsi = [{ id: 'p1', titolo: 'Torace', casi: ['c0', 'c1', 'c2'] }, { id: 'corto', titolo: 'Corto', casi: ['c0', 'c1'] }];
  const programma = { aree: [{ temi: [{ casi: ['c0', 'c1', 'c2'], esr: ['B-I-3'] }, { casi: ['c3'], esr: ['B-II-3'] }, { casi: [], esr: ['B-I-1'] }] }],
    esr: { capitoli: [{ codice: 'B-I-3', livello: 1 }, { codice: 'B-I-1', livello: 1 }, { codice: 'B-II-3', livello: 2 }] } };
  const righe = ['c0', 'c1', 'c2'].map((c, i) => ({ caso: c, data: data(i + 1), punteggio: 70 }))
    .concat([...Array(10)].map((_, i) => ({ caso: `c${20 + i}`, data: data(15), punteggio: 50 })));
  const l = calcolaBadge({ account: { id: 'x' }, righe, casi: casiFinti, percorsi, programma });
  assert.equal(trova(l, 'p-p1').ottenuto, true); assert.equal(trova(l, 'p-p1').data, data(3));
  assert.equal(trova(l, 'p-corto'), undefined, 'percorsi con meno di 3 casi esclusi');
  assert.equal(trova(l, 'esr-1').ottenuto, true, 'B-I-1 senza casi non conta'); assert.equal(trova(l, 'esr-2').ottenuto, false);
  assert.equal(trova(l, 'screening-20')?.val, undefined, 'solo 10 esami di screening: niente badge da 20');
});
test('sfide, podio, autore e revisore', () => {
  const casi = casiFinti.map((c, i) => ({ ...c, ...(i < 10 ? { revisione: { account: 'x', data: data(i + 1) } } : {}), ...(i === 5 ? { autore: 'x', aggiornato: data(2) } : {}) }));
  const sfide = [{ giocata: true, vinta: false, data: data(1) }, { giocata: true, vinta: true, data: data(9) }];
  const l = calcolaBadge({ account: { id: 'x', classificaSedi: true }, righe: [], casi, sfide, podio: { pos: 2, nome: 'Università di Prova', data: '' } });
  assert.equal(trova(l, 'sfida-vinta').ottenuto, true); assert.equal(trova(l, 'sfida-vinta').data, data(9));
  assert.equal(trova(l, 'sfide-5').val, 2);
  assert.equal(trova(l, 'podio').ottenuto, true); assert.match(trova(l, 'podio').titolo, /Università di Prova/);
  assert.equal(trova(l, 'autore').ottenuto, true); assert.equal(trova(l, 'revisore-10').ottenuto, true);
  const n = calcolaBadge({ account: { id: 'y' }, righe: [], casi });
  assert.ok(!trova(n, 'podio') && !trova(n, 'autore') && !trova(n, 'revisore-10'), 'senza ruolo né consenso non compaiono');
});

// ---------------- API con il simulatore
const PORTA = await portaLibera(), B = `http://localhost:${PORTA}`;
const CASI = path.resolve(process.env.CASI || path.join(QUI, '../../casi-free'));
const WEB = path.resolve(process.env.WEB || path.join(QUI, '../web'));
let sim;
function utente() {
  const jar = new Map();
  return async (u, { metodo = 'GET', corpo } = {}) => {
    const r = await fetch(B + u, { method: metodo, headers: { 'content-type': 'application/json', cookie: [...jar].map(([k, v]) => `${k}=${v}`).join('; ') }, body: corpo === undefined ? undefined : JSON.stringify(corpo), redirect: 'manual' });
    for (const c of r.headers.getSetCookie?.() || []) { const [kv] = c.split(';'); const i = kv.indexOf('='); const k = kv.slice(0, i), v = kv.slice(i + 1); if (/Max-Age=0/i.test(c)) jar.delete(k); else jar.set(k, v); }
    const t = await r.text(); let j = null; try { j = JSON.parse(t); } catch {}
    return { stato: r.status, j, t };
  };
}
const admin = utente(), nessuno = utente();
const nuovoAccount = async (nome, ruolo) => { const r = await admin('/api/account', { metodo: 'POST', corpo: { nome, ruolo } }); assert.equal(r.stato, 200, r.t); const u = utente(); const a = await u('/api/accesso', { metodo: 'POST', corpo: { codice: r.j.codice } }); assert.equal(a.stato, 200, a.t); return { u, id: r.j.account.id }; };
const semplici = [];
before(async () => {
  sim = spawn(process.execPath, [path.join(QUI, 'simulatore.mjs')], { env: { ...process.env, PORTA: String(PORTA), CASI, WEB }, stdio: ['ignore', 'pipe', 'inherit'] });
  await new Promise((ok, ko) => { const t = setTimeout(() => ko(new Error('simulatore non partito')), 90000); sim.stdout.on('data', (d) => { if (/pronto/.test(d)) { clearTimeout(t); ok(); } }); });
  assert.equal((await admin('/api/accesso', { metodo: 'POST', corpo: { codice: 'admin-test-0000' } })).stato, 200);
  for (const c of (await admin('/api/casi')).j.filter((x) => x.visibile !== false).slice(0, 25)) {
    const comp = (await admin(`/api/casi/${c.id}/completo`)).j;
    if (comp.scelte === false || comp.localizza || !comp.opzioni?.length) continue;
    semplici.push({ id: c.id, giuste: comp.opzioni.map((o, i) => (o.corretta ? i : -1)).filter((i) => i >= 0) });
    if (semplici.length >= 3) break;
  }
});
after(() => { sim?.kill(); });
const rispondi = async (u, c) => { await u(`/api/casi/${c.id}`); const r = await u(`/api/casi/${c.id}/risposta`, { metodo: 'POST', corpo: { scelte: c.giuste, sicurezza: {}, dettagli: {} } }); assert.equal(r.stato, 200, r.t); };

test('API: elenco, link solo per i badge ottenuti, pagina pubblica, manomissione', async () => {
  assert.equal(semplici.length, 3, 'servono tre casi semplici');
  const doc = await nuovoAccount('Docente Prova Badge', 'docente'), s = await nuovoAccount('Ugo Prova', 'specializzando');
  const p = await doc.u('/api/percorsi', { metodo: 'POST', corpo: { titolo: 'Badge & prove', casi: semplici.map((c) => c.id) } });
  assert.equal(p.stato, 200, p.t);
  const vuoto = await s.u('/api/io/badge'); assert.equal(vuoto.stato, 200, vuoto.t);
  assert.ok(vuoto.j.badge.length > 10 && vuoto.j.badge.every((b) => !b.ottenuto), 'all\'inizio nessun badge');
  assert.ok(vuoto.j.badge.some((b) => b.id === 'esr-1'), 'il programma ESR è letto dal disco nel simulatore');
  const idP = `p-${slugBadge(p.j.id)}`;
  const presto = await s.u('/api/io/badge', { metodo: 'POST', corpo: { id: idP, nome: 'Ugo Bianchi' } });
  assert.equal(presto.stato, 400); assert.match(presto.j.errore, /non risulta ancora ottenuto/);
  for (const c of semplici) await rispondi(s.u, c);
  const l = (await s.u('/api/io/badge')).j.badge;
  assert.equal(l.find((b) => b.id === idP)?.ottenuto, true, 'percorso completato');
  assert.equal((await s.u('/api/io/badge', { metodo: 'POST', corpo: { id: 'non-esiste', nome: 'Ugo' } })).stato, 400);
  assert.equal((await s.u('/api/io/badge', { metodo: 'POST', corpo: { id: idP, nome: 'U' } })).stato, 400, 'nome troppo corto');
  assert.equal((await admin('/api/io/badge', { metodo: 'POST', corpo: { id: idP } })).stato, 403, 'amministratore');
  assert.deepEqual((await admin('/api/io/badge')).j.badge, []);
  const r = await s.u('/api/io/badge', { metodo: 'POST', corpo: { id: idP, nome: 'Ugo <i>Bianchi</i>' } });
  assert.equal(r.stato, 200, r.t); assert.match(r.j.link, /\/b\/[A-Za-z0-9_-]+\.[0-9a-f]{24}$/);
  assert.equal(r.j.frase, 'Ugo i Bianchi /i ha ottenuto il badge «Percorso «Badge & prove»» su Quiz Radiologia');
  const codice = r.j.link.split('/b/')[1];
  const pg = await nessuno(`/b/${codice}`);
  assert.equal(pg.stato, 200, pg.t.slice(0, 300));
  assert.match(pg.t, /og:image" content="[^"]+\/img\/badge-percorsi\.jpg"/); assert.match(pg.t, /Verificato sui risultati registrati/);
  assert.match(pg.t, /&amp; prove/); assert.ok(!pg.t.includes(s.id) && !/Ugo Prova/.test(pg.t) && !/<i>/.test(pg.t));
  assert.equal((await nessuno(`/b/${codice}`, { metodo: 'HEAD' })).stato, 200);
  // il codice di un attestato non vale come badge e viceversa; codice manomesso respinto
  const [dati, firma] = codice.split('.'), d = JSON.parse(Buffer.from(dati, 'base64url').toString());
  const altro = Buffer.from(JSON.stringify({ ...d, i: 'casi-250' })).toString('base64url');
  assert.equal((await nessuno(`/b/${altro}.${firma}`)).stato, 404);
  assert.equal((await nessuno(`/a/${codice}`)).stato, 404, 'un badge non è un attestato');
  assert.equal((await nessuno('/b/abc')).stato, 404);
});
