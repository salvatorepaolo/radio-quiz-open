// Attestati condivisibili (11/12/2026): link firmato /a/<codice> solo con i risultati che lo confermano, pagina pubblica di
// verifica con l'anteprima per i social, codice manomesso o account cancellato = non verificabile. Nomi inventati.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import path from 'node:path'; import { fileURLToPath } from 'node:url';
import { portaLibera } from './porta.mjs';
const QUI = path.dirname(fileURLToPath(import.meta.url));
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
let semplici = [];
before(async () => {
  sim = spawn(process.execPath, [path.join(QUI, 'simulatore.mjs')], { env: { ...process.env, PORTA: String(PORTA), CASI, WEB }, stdio: ['ignore', 'pipe', 'inherit'] });
  await new Promise((ok, ko) => { const t = setTimeout(() => ko(new Error('simulatore non partito')), 90000); sim.stdout.on('data', (d) => { if (/pronto/.test(d)) { clearTimeout(t); ok(); } }); });
  assert.equal((await admin('/api/accesso', { metodo: 'POST', corpo: { codice: 'admin-test-0000' } })).stato, 200);
  // casi visibili con le sole risposte a scelta (senza clic sulla figura): «tutte le giuste» = 100
  for (const c of (await admin('/api/casi')).j.filter((x) => x.visibile !== false).slice(0, 15)) {
    const comp = (await admin(`/api/casi/${c.id}/completo`)).j;
    if (comp.scelte === false || comp.localizza || !comp.opzioni?.length) continue;
    semplici.push({ id: c.id, giuste: comp.opzioni.map((o, i) => (o.corretta ? i : -1)).filter((i) => i >= 0) });
    if (semplici.length >= 3) break;
  }
});
after(() => { sim?.kill(); });
const rispondi = async (u, c) => { await u(`/api/casi/${c.id}`); const r = await u(`/api/casi/${c.id}/risposta`, { metodo: 'POST', corpo: { scelte: c.giuste, sicurezza: {}, dettagli: {} } }); assert.equal(r.stato, 200, r.t); return r.j; };

test('attestato di percorso: solo se completato, pagina pubblica verificata, codice manomesso e account cancellato respinti', async () => {
  assert.ok(semplici.length >= 2, 'servono due casi semplici');
  const doc = await nuovoAccount('Docente Prova Attestati', 'docente'), s = await nuovoAccount('Ada Prova', 'specializzando');
  const p = await doc.u('/api/percorsi', { metodo: 'POST', corpo: { titolo: 'Percorso «attestato» & prove', casi: semplici.slice(0, 2).map((c) => c.id) } });
  assert.equal(p.stato, 200, p.t);
  await rispondi(s.u, semplici[0]);
  const presto = await s.u('/api/io/attestato', { metodo: 'POST', corpo: { tipo: 'percorso', id: p.j.id, nome: 'Ada Verdi' } });
  assert.equal(presto.stato, 400, 'percorso non ancora completato'); assert.match(presto.j.errore, /non risulta completato/);
  await rispondi(s.u, semplici[1]);
  assert.equal((await s.u('/api/io/attestato', { metodo: 'POST', corpo: { tipo: 'percorso', id: p.j.id, nome: 'A' } })).stato, 400, 'nome troppo corto');
  assert.equal((await s.u('/api/io/attestato', { metodo: 'POST', corpo: { tipo: 'percorso', id: 'non-esiste' } })).stato, 400);
  assert.equal((await admin('/api/io/attestato', { metodo: 'POST', corpo: { tipo: 'percorso', id: p.j.id } })).stato, 403, 'amministratore');
  const r = await s.u('/api/io/attestato', { metodo: 'POST', corpo: { tipo: 'percorso', id: p.j.id, nome: 'Ada <b>Verdi</b>' } });
  assert.equal(r.stato, 200, r.t);
  assert.equal(r.j.n, 2); assert.equal(r.j.media, 100); assert.equal(r.j.nome, 'Ada b Verdi /b'); assert.match(r.j.link, /\/a\/[A-Za-z0-9_-]+\.[0-9a-f]{24}$/);
  assert.equal(r.j.frase, 'Ada b Verdi /b ha completato il percorso «Percorso «attestato» & prove» su Quiz Radiologia');
  const codice = r.j.link.split('/a/')[1];
  // pagina pubblica, senza accesso: anteprima per i social, nessun dato dell'account
  const pg = await nessuno(`/a/${codice}`);
  assert.equal(pg.stato, 200, pg.t.slice(0, 200));
  assert.match(pg.t, /<meta property="og:title" content="Ada b Verdi \/b ha completato il percorso «Percorso «attestato» &amp; prove» su Quiz Radiologia">/);
  assert.match(pg.t, /og:image" content="[^"]+\/img\/attestato\.jpg"/); assert.match(pg.t, /Verificato sui risultati registrati/);
  assert.ok(!pg.t.includes(s.id) && !/Ada Prova/.test(pg.t) && !/<b>/.test(pg.t), 'né id né nome dell\'account né HTML');
  assert.equal((await nessuno(`/a/${codice}`, { metodo: 'HEAD' })).stato, 200, 'HEAD per i social');
  // codice manomesso: altro account o altro nome con la stessa firma
  const [dati, firma] = codice.split('.');
  const altro = Buffer.from(JSON.stringify({ ...JSON.parse(Buffer.from(dati, 'base64url').toString()), n: 'Qualcun Altro' })).toString('base64url');
  const falso = await nessuno(`/a/${altro}.${firma}`);
  assert.equal(falso.stato, 404); assert.match(falso.t, /non verificabile/); assert.ok(!/Qualcun Altro/.test(falso.t));
  assert.equal((await nessuno('/a/abc')).stato, 404);
  // account cancellato: l'attestato non è più verificabile
  const el = await s.u('/api/io/elimina', { metodo: 'POST', corpo: { conferma: true } });
  if (el.stato === 200) assert.equal((await nessuno(`/a/${codice}`)).stato, 404, 'dopo la cancellazione dell\'account');
});

test('attestato di esame: solo un esame salvato e superato dello stesso account', async () => {
  const s = await nuovoAccount('Bea Prova', 'specializzando'), t = await nuovoAccount('Cleo Prova', 'specializzando');
  const inizio = new Date(Date.now() - 120000).toISOString().slice(0, 16).replace('T', ' ');
  for (const c of semplici.slice(0, 2)) await rispondi(s.u, c);
  const e = await s.u('/api/esami', { metodo: 'POST', corpo: { livello: 'Base', casi: semplici.slice(0, 2).map((c) => c.id), inizio, minuti: 3 } });
  assert.equal(e.stato, 200, e.t); assert.equal(e.j.punteggio, 100);
  const r = await s.u('/api/io/attestato', { metodo: 'POST', corpo: { tipo: 'esame', id: e.j.data, nome: 'Bea Rossi' } });
  assert.equal(r.stato, 200, r.t); assert.equal(r.j.frase, 'Bea Rossi ha superato l\'esame simulato di livello «Base» su Quiz Radiologia');
  const pg = await nessuno('/a/' + r.j.link.split('/a/')[1]); assert.equal(pg.stato, 200); assert.match(pg.t, /2 casi clinici reali/);
  assert.equal((await t.u('/api/io/attestato', { metodo: 'POST', corpo: { tipo: 'esame', id: e.j.data, nome: 'Cleo' } })).stato, 400, 'esame di un altro account');
  // esame non superato
  const no = await t.u('/api/esami', { metodo: 'POST', corpo: { livello: 'Base', casi: semplici.slice(0, 2).map((c) => c.id), inizio, minuti: 3 } });
  assert.equal(no.j.punteggio, 0);
  assert.equal((await t.u('/api/io/attestato', { metodo: 'POST', corpo: { tipo: 'esame', id: no.j.data, nome: 'Cleo Neri' } })).stato, 400, 'esame non superato');
});

test('attestato di un percorso del sito (percorsi.json): completato solo con tutti i suoi casi', async () => {
  const s = await nuovoAccount('Dino Prova', 'specializzando');
  const r = await s.u('/api/io/attestato', { metodo: 'POST', corpo: { tipo: 'percorso', id: 'base', nome: 'Dino Bianchi' } });
  assert.equal(r.stato, 400, 'percorso «base» non svolto'); assert.match(r.j.errore, /non risulta completato/);
});
