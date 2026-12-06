// Doppia lettura dello screening (6/12/2026) attraverso il simulatore: creazione, adesione del secondo lettore, lettura alla
// cieca, discordanze, consenso, arbitrato del terzo lettore, esito e indicatori. Nomi inventati.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { portaLibera } from './porta.mjs';
const QUI = path.dirname(fileURLToPath(import.meta.url));
const L = await import(pathToFileURL(path.join(QUI, '../api/logica.mjs')).href);
const PORTA = await portaLibera(), BASE = `http://localhost:${PORTA}`;
let sim; const ck = { nessuno: '' };
const chiama = async (chi, url, corpo, metodo) => {
  const r = await fetch(BASE + url, { method: metodo || (corpo ? 'POST' : 'GET'), headers: { 'content-type': 'application/json', ...(ck[chi] ? { cookie: ck[chi] } : {}) }, body: corpo ? JSON.stringify(corpo) : undefined });
  const t = await r.text(); let j = null; try { j = JSON.parse(t); } catch {}
  return { stato: r.status, j, t, tipo: r.headers.get('content-type') || '' };
};
const rispondi = (chi, caso, scelte) => chiama(chi, `/api/casi/${caso}/risposta`, { scelte, dettagli: { tempo: 20 } });
before(async () => {
  sim = spawn(process.execPath, [path.join(QUI, 'simulatore.mjs')], { env: { ...process.env, PORTA: String(PORTA) }, stdio: ['ignore', 'pipe', 'inherit'] });
  await new Promise((ok, ko) => { const t = setTimeout(() => ko(new Error('simulatore non partito')), 90000); sim.stdout.on('data', (d) => { if (/pronto/.test(d)) { clearTimeout(t); ok(); } }); });
  const entra = async (corpo) => { const r = await fetch(BASE + '/api/accesso', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(corpo) }); return r.headers.get('set-cookie')?.split(';')[0] || ''; };
  ck.admin = await entra({ codice: 'admin-test-0000' });
  const nuovo = async (nome) => (await chiama('admin', '/api/account', { nome, ruolo: 'specializzando' })).j.codice;
  for (const [k, n] of [['ada', 'Ada Prova'], ['bea', 'Bea Prova'], ['cleo', 'Cleo Prova'], ['dino', 'Dino Prova']]) ck[k] = await entra({ codice: await nuovo(n) });
});
after(() => { sim?.kill(); });


test('doppia lettura: alla cieca, consenso, arbitrato, esito', async () => {
  let r = await chiama('ada', '/api/doppia', { n: 5, minuti: 3 });
  assert.equal(r.stato, 200, r.t); const C = r.j.codice;
  r = await chiama('bea', `/api/doppia/${C}`); assert.equal(r.j.posto, true); assert.equal(r.j.invitoDa, 'Ada Prova');
  assert.equal((await chiama('bea', `/api/doppia/${C}/consenso`, { caso: 'x', esito: 'positivo' })).stato, 403, 'non partecipa');
  assert.equal((await chiama('bea', `/api/doppia/${C}/partecipa`, {})).stato, 200);
  assert.equal((await chiama('cleo', `/api/doppia/${C}/partecipa`, {})).stato, 400, 'già due lettori');
  assert.equal((await chiama('admin', `/api/doppia/${C}`)).stato, 403);
  r = await chiama('ada', `/api/doppia/${C}`); const casi = r.j.casi.map((c) => c.id);
  // Ada: tutti positivi (0); Bea: positivo il primo, negativi (1) gli altri
  for (const id of casi) assert.equal((await rispondi('ada', id, [0])).stato, 200);
  r = await chiama('ada', `/api/doppia/${C}`); assert.equal(r.j.finiti, false); assert.ok(r.j.casi.every((c) => c.mia && !c.b && !c.classe), 'alla cieca');
  for (const [i, id] of casi.entries()) await rispondi('bea', id, [i === 0 ? 0 : 1]);
  r = await chiama('bea', `/api/doppia/${C}`); assert.equal(r.j.finiti, true); assert.equal(r.j.discordi, 4); assert.ok(r.j.casi.every((c) => !c.classe), 'verità solo alla fine');
  const disc = r.j.casi.filter((c) => !c.concordi).map((c) => c.id);
  assert.equal((await chiama('ada', `/api/doppia/${C}/consenso`, { caso: r.j.casi[0].id, esito: 'negativo' })).stato, 400, 'concordi: niente consenso');
  for (const id of disc.slice(0, 3)) assert.equal((await chiama('ada', `/api/doppia/${C}/consenso`, { caso: id, esito: 'negativo', nota: 'tessuto sovrapposto' })).stato, 200);
  assert.equal((await chiama('bea', `/api/doppia/${C}/consenso`, { caso: disc[3], arbitrato: true })).stato, 200);
  assert.equal((await chiama('ada', `/api/doppia/${C}/consenso`, { caso: disc[3], esito: 'positivo' })).stato, 400, 'all\'arbitrato decide il terzo');
  r = await chiama('cleo', `/api/doppia/${C}`); assert.equal(r.j.postoArbitro, true);
  assert.equal((await chiama('cleo', `/api/doppia/${C}/partecipa`, { ruolo: 'arbitro' })).stato, 200);
  r = await chiama('cleo', `/api/doppia/${C}`); assert.equal(r.j.sonoArbitro, true); assert.equal(r.j.inArbitrato, 1); assert.equal(r.j.consensoFatto, false);
  assert.equal((await chiama('dino', `/api/doppia/${C}/partecipa`, { ruolo: 'arbitro' })).stato, 400, 'un solo terzo lettore');
  assert.equal((await chiama('cleo', `/api/doppia/${C}/consenso`, { caso: disc[0], esito: 'positivo' })).stato, 400, 'solo i casi mandati all\'arbitrato');
  r = await chiama('cleo', `/api/doppia/${C}/consenso`, { caso: disc[3], esito: 'positivo' });
  assert.equal(r.stato, 200); assert.equal(r.j.consensoFatto, true);
  r = await chiama('ada', `/api/doppia/${C}`);
  assert.ok(r.j.casi.every((c) => c.classe), 'esito confermato a fine decisione'); assert.ok(r.j.metriche.consenso);
  assert.equal(r.j.casi.find((c) => c.id === disc[3]).consenso.tipo, 'arbitrato');
  assert.equal(r.j.metriche.a.rr, 100);
  r = await chiama('ada', '/api/doppia'); assert.equal(r.j[0].codice, C); assert.equal(r.j[0].consensoFatto, true);
  r = await chiama('ada', '/api/sfide'); assert.ok(!r.j.some((x) => x.codice === C), 'non tra le sfide');
  assert.equal((await chiama('ada', `/api/sfide/${C}`)).stato, 404);
});
