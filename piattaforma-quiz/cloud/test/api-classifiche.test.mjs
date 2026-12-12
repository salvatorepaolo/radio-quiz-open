// Classifiche per paese e università (11/12/2026): solo chi lo sceglie, sedi con almeno 3 persone, nessun nome nella
// risposta pubblica, prima risposta a ogni caso e periodo di 30 giorni. Nomi inventati.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import path from 'node:path'; import { fileURLToPath, pathToFileURL } from 'node:url';
import { portaLibera } from './porta.mjs';
const QUI = path.dirname(fileURLToPath(import.meta.url));
const L = await import(pathToFileURL(path.join(QUI, '../api/logica.mjs')).href);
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
const nuovoAccount = async (nome) => { const r = await admin('/api/account', { metodo: 'POST', corpo: { nome, ruolo: 'specializzando' } }); assert.equal(r.stato, 200, r.t); const u = utente(); assert.equal((await u('/api/accesso', { metodo: 'POST', corpo: { codice: r.j.codice } })).stato, 200); return u; };
let casi = [];
before(async () => {
  sim = spawn(process.execPath, [path.join(QUI, 'simulatore.mjs')], { env: { ...process.env, PORTA: String(PORTA), CASI, WEB }, stdio: ['ignore', 'pipe', 'inherit'] });
  await new Promise((ok, ko) => { const t = setTimeout(() => ko(new Error('simulatore non partito')), 90000); sim.stdout.on('data', (d) => { if (/pronto/.test(d)) { clearTimeout(t); ok(); } }); });
  assert.equal((await admin('/api/accesso', { metodo: 'POST', corpo: { codice: 'admin-test-0000' } })).stato, 200);
  casi = (await admin('/api/casi')).j.filter((x) => x.visibile !== false).slice(0, 2).map((c) => c.id);
});
after(() => { sim?.kill(); });
const rispondi = async (u, id) => { await u(`/api/casi/${id}`); assert.equal((await u(`/api/casi/${id}/risposta`, { metodo: 'POST', corpo: { scelte: [0], sicurezza: {}, dettagli: {} } })).stato, 200); };

test('classifiche pubbliche: solo chi acconsente, almeno 3 persone per sede, nessun nome', async () => {
  const bo = []; for (const n of ['Ada Uno', 'Bea Due', 'Cleo Tre']) bo.push(await nuovoAccount(n));
  for (const u of bo) {
    const r = await u('/api/io/profilo', { metodo: 'POST', corpo: { paese: 'IT', ateneo: 'Università di Bologna', classificaSedi: true } });
    assert.equal(r.stato, 200, r.t);
    for (const c of casi) await rispondi(u, c);
  }
  // grafia diversa dello stesso ateneo: stesso gruppo
  const d = await nuovoAccount('Dino Quattro'); await d('/api/io/profilo', { metodo: 'POST', corpo: { paese: 'IT', ateneo: '  universita di BOLOGNA ', classificaSedi: true } }); await rispondi(d, casi[0]);
  // senza consenso: non conta; paese non valido: tolto
  const e = await nuovoAccount('Elio Cinque'); await e('/api/io/profilo', { metodo: 'POST', corpo: { paese: 'IT', ateneo: 'Università di Bologna', classificaSedi: false } }); await rispondi(e, casi[0]);
  const f = await nuovoAccount('Fede Sei'); const pf = await f('/api/io/profilo', { metodo: 'POST', corpo: { paese: 'ZZ', ateneo: 'Università di Padova', classificaSedi: true } }); assert.equal(pf.stato, 200);
  await rispondi(f, casi[0]);
  const io = (await f('/api/io')).j; assert.equal(io.paese, ''); assert.equal(io.ateneo, 'Università di Padova'); assert.equal(io.classificaSedi, true);
  const r = await nessuno('/api/classifiche');
  assert.equal(r.stato, 200, 'pubblica, senza accesso: ' + r.t);
  assert.equal(r.j.minimo, 3);
  const bol = r.j.atenei.find((x) => /bologna/i.test(x.ateneo));
  assert.ok(bol, 'Bologna in classifica'); assert.equal(bol.partecipanti, 4); assert.equal(bol.ateneo, 'Università di Bologna', 'grafia più usata'); assert.equal(bol.paese, 'IT'); assert.equal(bol.casi, 7);
  assert.ok(!r.j.atenei.some((x) => /padova/i.test(x.ateneo)), 'Padova: una persona sola');
  const it = r.j.paesi.find((x) => x.paese === 'IT'); assert.equal(it.partecipanti, 4);
  assert.ok(!/Ada|Bea|Cleo|Dino|Elio|Fede/.test(r.t), 'nessun nome');
  assert.deepEqual(Object.keys(bol).sort(), ['ateneo', 'casi', 'media', 'paese', 'partecipanti', 'pos', 'punti']);
});

test('classificheSedi: prima risposta a ogni caso, periodo di 30 giorni', () => {
  const ora = Date.parse('2026-12-11T12:00:00Z');
  const acc = ['a', 'b', 'c'].map((id) => ({ id, paese: 'FR', ateneo: 'Sorbonne', classificaSedi: true }));
  const righe = [
    { account: 'a', caso: 'x', punteggio: 50, data: '2026-11-01 10:00' },   // prima risposta fuori dal periodo: il caso non conta
    { account: 'a', caso: 'x', punteggio: 100, data: '2026-12-10 10:00' },
    { account: 'a', caso: 'y', punteggio: 80, data: '2026-12-10 10:00' },
    { account: 'b', caso: 'y', punteggio: 60, data: '2026-12-09 10:00' }, { account: 'b', caso: 'y', punteggio: 100, data: '2026-12-10 10:00' },
    { account: 'c', caso: 'z', punteggio: 100, data: '2026-12-01 10:00' }];
  const r = L.classificheSedi(acc, righe, 30, ora);
  assert.equal(r.atenei.length, 1); const s = r.atenei[0];
  assert.equal(s.casi, 3); assert.equal(s.punti, 2.4); assert.equal(s.media, 80);
  const tutto = L.classificheSedi(acc, righe, 0, ora).atenei[0]; assert.equal(tutto.casi, 4); assert.equal(tutto.punti, 2.9);
  assert.equal(L.classificheSedi(acc.slice(0, 2), righe, 30, ora).atenei.length, 0, 'due persone: sotto il minimo');
});
