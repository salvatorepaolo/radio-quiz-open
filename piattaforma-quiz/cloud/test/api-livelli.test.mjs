// Domande per profilo (6/12/2026), attraverso il simulatore: lo stesso caso con le domande per studenti di medicina,
// medici non radiologi e TSRM («livelli» nel caso.json). Le soluzioni della variante non arrivano mai prima della risposta,
// il punteggio si calcola sulla variante scelta, un livello sconosciuto dà il caso intero.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { portaLibera } from './porta.mjs';
const QUI = path.dirname(fileURLToPath(import.meta.url));
const L = await import(pathToFileURL(path.join(QUI, '../api/logica.mjs')).href);
const PORTA = await portaLibera(), BASE = `http://localhost:${PORTA}`;
const ID = 'caso-tcia-166';
const DISCO = JSON.parse(fs.readFileSync(path.join(QUI, '../../casi-free', ID, 'caso.json'), 'utf8'));
let sim; const ck = {};
const chiama = async (chi, url, corpo) => {
  const r = await fetch(BASE + url, { method: corpo ? 'POST' : 'GET', headers: { 'content-type': 'application/json', ...(ck[chi] ? { cookie: ck[chi] } : {}) }, body: corpo ? JSON.stringify(corpo) : undefined });
  const t = await r.text(); let j = null; try { j = JSON.parse(t); } catch {}
  return { stato: r.status, j, t };
};
before(async () => {
  sim = spawn(process.execPath, [path.join(QUI, 'simulatore.mjs')], { env: { ...process.env, PORTA: String(PORTA) }, stdio: ['ignore', 'pipe', 'inherit'] });
  await new Promise((ok, ko) => { const t = setTimeout(() => ko(new Error('simulatore non partito')), 90000); sim.stdout.on('data', (d) => { if (/pronto/.test(d)) { clearTimeout(t); ok(); } }); });
  const entra = async (corpo) => { const r = await fetch(BASE + '/api/accesso', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(corpo) }); return r.headers.get('set-cookie')?.split(';')[0] || ''; };
  ck.admin = await entra({ codice: 'admin-test-0000' });
  const codice = (await chiama('admin', '/api/account', { nome: 'Lia Studentessa', ruolo: 'specializzando' })).j.codice;
  ck.st = await entra({ codice });
});
after(() => { sim?.kill(); });

test('regole pure: variante solo se esiste, senza comunicazione, localizzazione né elenco delle varianti', () => {
  const c = { id: 'x', domanda: 'D', opzioni: [{ testo: 'a', corretta: true }, { testo: 'b' }], comunicazione: { livello: 'urgente' }, localizza: true,
    livelli: { studente: { domanda: 'S', opzioni: [{ testo: 'c', corretta: true }, { testo: 'd' }], sezioni: [{ nome: 'N', domanda: 'q' }] } } };
  assert.equal(L.casoAlLivello(c, ''), c); assert.equal(L.casoAlLivello(c, 'tsrm'), c); assert.equal(L.casoAlLivello(c, 'xyz'), c);
  const v = L.casoAlLivello(c, 'studente');
  assert.equal(v.domanda, 'S'); assert.equal(v.opzioni[0].testo, 'c'); assert.equal(v.livelloDomande, 'studente');
  assert.equal(v.livelli, undefined); assert.equal(v.comunicazione, undefined); assert.equal(v.localizza, undefined);
});
test('il caso su disco ha le tre varianti, ognuna con almeno una risposta giusta per sezione', () => {
  assert.deepEqual(Object.keys(DISCO.livelli).sort(), ['clinico', 'studente', 'tsrm']);
  for (const v of Object.values(DISCO.livelli)) for (const [z] of v.sezioni.entries()) assert.ok(v.opzioni.some((o) => o.sezione === z && o.corretta));
});
test('elenco e apertura: solo i nomi delle varianti; con ?livello le domande della variante, senza soluzioni', async () => {
  const el = await chiama('st', '/api/casi');
  assert.deepEqual(el.j.find((c) => c.id === ID).livelli.sort(), ['clinico', 'studente', 'tsrm']);
  const pieno = await chiama('st', `/api/casi/${ID}`);
  assert.equal(pieno.stato, 200); assert.equal(pieno.j.livello, undefined); assert.equal(pieno.j.opzioni.length, DISCO.opzioni.length);
  assert.deepEqual(pieno.j.livelli.sort(), ['clinico', 'studente', 'tsrm']);
  const st = await chiama('st', `/api/casi/${ID}?livello=studente`);
  assert.equal(st.j.livello, 'studente'); assert.equal(st.j.domanda, DISCO.livelli.studente.domanda);
  assert.equal(st.j.opzioni.length, DISCO.livelli.studente.opzioni.length);
  assert.ok(!st.t.includes('"corretta"') && !st.t.includes(DISCO.livelli.studente.spiegazione.slice(0, 40)), 'niente soluzioni prima della risposta');
  assert.ok(!st.t.includes(DISCO.livelli.tsrm.opzioni[0].testo), 'le altre varianti non viaggiano');
  const strano = await chiama('st', `/api/casi/${ID}?livello=xyz`);
  assert.equal(strano.j.livello, undefined); assert.equal(strano.j.opzioni.length, DISCO.opzioni.length);
});
test('risposta: punteggio sulla variante e livello salvato', async () => {
  const v = DISCO.livelli.studente, giuste = v.opzioni.map((o, i) => (o.corretta ? i : -1)).filter((i) => i >= 0);
  const r = await chiama('st', `/api/casi/${ID}/risposta`, { livello: 'studente', scelte: giuste, dettagli: {} });
  assert.equal(r.stato, 200); assert.equal(r.j.punteggio, 100); assert.equal(r.j.perfetta, true);
  assert.equal(r.j.esito.length, v.opzioni.length);
  const sbagliate = await chiama('st', `/api/casi/${ID}/risposta`, { livello: 'tsrm', scelte: [3, 7], dettagli: {} });
  assert.equal(sbagliate.stato, 200); assert.ok(sbagliate.j.punteggio < 100); assert.equal(sbagliate.j.esito.length, DISCO.livelli.tsrm.opzioni.length);
});
