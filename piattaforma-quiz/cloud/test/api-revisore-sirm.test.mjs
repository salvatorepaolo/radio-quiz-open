// 18/12/2026: il revisore SIRM (profilo SIRM) modifica tutto di un caso SIRM e ne conferma la revisione
// (revisione_sirm scritta dal server: chi e quando); gli altri iscritti no; il caso resta SIRM.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { portaLibera } from './porta.mjs';
const QUI = path.dirname(fileURLToPath(import.meta.url));
const PORTA = await portaLibera(), BASE = `http://localhost:${PORTA}`;
let sim; const ck = {};
const chiama = async (chi, url, corpo) => {
  const r = await fetch(BASE + url, { method: corpo ? 'POST' : 'GET', headers: { 'content-type': 'application/json', ...(ck[chi] ? { cookie: ck[chi] } : {}) }, body: corpo ? JSON.stringify(corpo) : undefined });
  const t = await r.text(); let j = null; try { j = JSON.parse(t); } catch {}
  return { stato: r.status, j };
};
before(async () => {
  sim = spawn(process.execPath, [path.join(QUI, 'simulatore.mjs')], { env: { ...process.env, PORTA: String(PORTA) }, stdio: ['ignore', 'pipe', 'inherit'] });
  await new Promise((ok, ko) => { const t = setTimeout(() => ko(new Error('simulatore non partito')), 90000); sim.stdout.on('data', (d) => { if (/pronto/.test(d)) { clearTimeout(t); ok(); } }); });
  const entra = async (corpo) => { const r = await fetch(BASE + '/api/accesso', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(corpo) }); return r.headers.get('set-cookie')?.split(';')[0]; };
  ck.admin = await entra({ codice: 'admin-test-0000' });
  const nuovo = async (nome) => (await chiama('admin', '/api/account', { nome, ruolo: 'specializzando' })).j.codice;
  ck.rev = await entra({ codice: await nuovo('Rita Revisora') });
  ck.altro = await entra({ codice: await nuovo('Ugo Iscritto') });
  const acc = (await chiama('admin', '/api/account')).j;
  const lista = Array.isArray(acc) ? acc : acc.account || [];
  const rita = lista.find((a) => a.nome === 'Rita Revisora');
  assert.equal((await chiama('admin', `/api/account/${rita.id}`, { sirm: true })).stato, 200);
});
after(() => { sim?.kill(); });

test('revisore SIRM: modifica il caso SIRM, conferma la revisione; gli altri no', async () => {
  const id = (await chiama('admin', '/api/casi')).j[0].id;
  const c = (await chiama('admin', `/api/casi/${id}/completo`)).j;
  assert.equal((await chiama('admin', `/api/casi/${id}`, { ...c, sirm: true, visibile: true })).stato, 200);
  assert.equal((await chiama('altro', `/api/casi/${id}/completo`)).stato >= 400, true, 'un iscritto qualunque non vede il caso SIRM completo');
  const r = await chiama('rev', `/api/casi/${id}/completo`); assert.equal(r.stato, 200, 'il revisore SIRM legge il caso completo');
  assert.equal(r.j.revisione_sirm, undefined);
  const s = await chiama('rev', `/api/casi/${id}`, { ...r.j, spiegazione: 'Spiegazione corretta dal revisore.', sirm: false, revisione_sirm_ok: true, revisione_sirm: { da: 'falso', data: '2000-01-01 00:00' } });
  assert.equal(s.stato, 200, JSON.stringify(s.j));
  const d = (await chiama('admin', `/api/casi/${id}/completo`)).j;
  assert.equal(d.spiegazione, 'Spiegazione corretta dal revisore.');
  assert.equal(d.sirm, true, 'il revisore non toglie il caso dalla sezione SIRM');
  assert.equal(d.revisione_sirm.da, 'Rita Revisora', 'chi ha revisionato lo scrive il server');
  assert.notEqual(d.revisione_sirm.data, '2000-01-01 00:00');
  // togliere la spunta toglie la revisione
  assert.equal((await chiama('rev', `/api/casi/${id}`, { ...d, revisione_sirm_ok: false })).stato, 200);
  assert.equal((await chiama('admin', `/api/casi/${id}/completo`)).j.revisione_sirm, undefined);
  // l'iscritto senza profilo SIRM non salva
  assert.equal((await chiama('altro', `/api/casi/${id}`, { ...d })).stato >= 400, true);
  // 18/12: la sfida su un caso SIRM tra chi ha il profilo SIRM
  const sf = await chiama('rev', '/api/sfide', { titolo: 'Caso SIRM', casi: [id], durata: 7, unita: 'giorni', daCaso: true });
  assert.equal(sf.stato, 200, JSON.stringify(sf.j));
  const vista = await chiama('rev', `/api/sfide/${sf.j.codice}`); assert.equal(vista.stato, 200, JSON.stringify(vista.j));
  assert.ok(JSON.stringify(vista.j).includes(id), 'il caso SIRM è nella sfida');
  assert.equal((await chiama('altro', '/api/sfide', { titolo: 'Caso SIRM', casi: [id], durata: 7, unita: 'giorni', daCaso: true })).stato, 400, 'senza profilo SIRM no');
  // eliminare resta agli autori
  assert.equal((await chiama('rev', `/api/casi/${id}/elimina`, { conferma: id })).stato, 403);
});
