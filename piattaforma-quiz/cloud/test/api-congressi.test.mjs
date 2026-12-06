// Congressi e lezioni in aula (6/12/2026), attraverso il simulatore: il relatore crea una sessione e la guida; la platea
// entra senza accesso con un identificativo casuale, risponde dal telefono e vede soluzione, distribuzione e classifica.
// Soluzioni mai prima di «rivela»; risposte solo nella fase giusta e sul caso giusto; solo il creatore guida. Nomi inventati.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { portaLibera } from './porta.mjs';
const QUI = path.dirname(fileURLToPath(import.meta.url));
const L = await import(pathToFileURL(path.join(QUI, '../api/logica.mjs')).href);
const CG = await import(pathToFileURL(path.join(QUI, '../api/congressi.mjs')).href);
const PORTA = await portaLibera(), BASE = `http://localhost:${PORTA}`;
let sim; const ck = { nessuno: '' };
const chiama = async (chi, url, corpo, metodo) => {
  const r = await fetch(BASE + url, { method: metodo || (corpo ? 'POST' : 'GET'), headers: { 'content-type': 'application/json', ...(ck[chi] ? { cookie: ck[chi] } : {}) }, body: corpo ? JSON.stringify(corpo) : undefined });
  const t = await r.text(); let j = null; try { j = JSON.parse(t); } catch {}
  return { stato: r.status, j, t };
};
const CASI = ['caso-tcia-001', 'caso-tcia-002'];
const casoSuDisco = (id) => JSON.parse(fs.readFileSync(path.join(QUI, '../../casi-free', id, 'caso.json'), 'utf8'));
before(async () => {
  sim = spawn(process.execPath, [path.join(QUI, 'simulatore.mjs')], { env: { ...process.env, PORTA: String(PORTA) }, stdio: ['ignore', 'pipe', 'inherit'] });
  await new Promise((ok, ko) => { const t = setTimeout(() => ko(new Error('simulatore non partito')), 90000); sim.stdout.on('data', (d) => { if (/pronto/.test(d)) { clearTimeout(t); ok(); } }); });
  const entra = async (corpo) => { const r = await fetch(BASE + '/api/accesso', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(corpo) }); return r.headers.get('set-cookie')?.split(';')[0] || ''; };
  ck.admin = await entra({ codice: 'admin-test-0000' });
  const nuovo = async (nome, ruolo) => (await chiama('admin', '/api/account', { nome, ruolo })).j.codice;
  ck.doc = await entra({ codice: await nuovo('Dora Relatrice', 'docente') });
  ck.doc2 = await entra({ codice: await nuovo('Ugo Altro', 'docente') });
  ck.spec = await entra({ codice: await nuovo('Sara Prova', 'specializzando') });
});
after(() => { sim?.kill(); });

test('regole pure: codici leggibili ad alta voce, sessione aperta', () => {
  const codici = new Set(Array.from({ length: 3000 }, () => CG.nuovoCodice()));
  assert.ok(codici.size > 2990); for (const c of codici) { assert.match(c, CG.CODICE_OK); assert.doesNotMatch(c, /[O0I1]/); }
  assert.equal(CG.congressoAperto({ fase: 'domanda', scade: '2099-01-01 00:00' }), true);
  assert.equal(CG.congressoAperto({ fase: 'fine', scade: '2099-01-01 00:00' }), false);
  assert.equal(CG.congressoAperto({ fase: 'domanda', scade: '2000-01-01 00:00' }), false);
});

test('creazione: solo docenti, autori e amministratore; titolo e casi controllati', async () => {
  assert.equal((await chiama('spec', '/api/congressi', { titolo: 'Sessione', casi: CASI })).stato, 403);
  assert.equal((await chiama('nessuno', '/api/congressi', { titolo: 'Sessione', casi: CASI })).stato, 401);
  assert.equal((await chiama('doc', '/api/congressi', { titolo: 'x', casi: CASI })).stato, 400);
  assert.equal((await chiama('doc', '/api/congressi', { titolo: 'Sessione vuota', casi: ['caso-inesistente'] })).stato, 400);
});

test('sessione completa: platea senza accesso, soluzione solo dopo «rivela», distribuzione e classifica', async () => {
  const r = await chiama('doc', '/api/congressi', { titolo: 'Congresso di prova', casi: CASI });
  assert.equal(r.stato, 200); const C = r.j.codice; assert.match(C, CG.CODICE_OK);
  assert.equal((await chiama('doc', '/api/congressi')).j[0].codice, C);
  assert.equal((await chiama('doc2', `/api/congressi/${C}/regia`)).stato, 403, 'un altro docente non guida la sessione');
  assert.equal((await chiama('doc2', `/api/congressi/${C}/comando`, { azione: 'avvia' })).stato, 403);
  // prima dell'avvio: attesa, nessun caso
  let s = await chiama('nessuno', `/api/congressi/${C}/stato`);
  assert.equal(s.stato, 200); assert.equal(s.j.fase, 'attesa'); assert.equal(s.j.caso, undefined); assert.equal(s.j.relatore, 'Dora Relatrice');
  const P1 = 'aaaaaaaaaaaaaaa1', P2 = 'bbbbbbbbbbbbbbb2', P3 = 'ccccccccccccccc3';
  assert.equal((await chiama('nessuno', `/api/congressi/${C}/risposta`, { pid: P1, idx: 0, scelte: [0] })).stato, 409, 'niente risposte prima dell\'avvio');
  assert.equal((await chiama('doc', `/api/congressi/${C}/comando`, { azione: 'avvia' })).stato, 200);
  s = await chiama('nessuno', `/api/congressi/${C}/stato?pid=${P1}`);
  assert.equal(s.j.fase, 'domanda'); assert.equal(s.j.caso.id, CASI[0]);
  const caso0 = casoSuDisco(CASI[0]);
  assert.equal(s.j.caso.opzioni.length, caso0.opzioni.length);
  assert.ok(!s.t.includes('"corretta"') && !s.t.includes('"nota"') && !s.t.includes('spiegazione') && s.j.soluzione === undefined, 'nessuna soluzione durante la domanda');
  const giuste = caso0.opzioni.map((o, i) => (o.corretta ? i : -1)).filter((i) => i >= 0), sbagliata = caso0.opzioni.findIndex((o) => !o.corretta);
  // risposte: identificativo e indici controllati, caso giusto, una per persona (l'ultima vale)
  assert.equal((await chiama('nessuno', `/api/congressi/${C}/risposta`, { pid: 'x', idx: 0, scelte: [0] })).stato, 400);
  assert.equal((await chiama('nessuno', `/api/congressi/${C}/risposta`, { pid: P1, idx: 1, scelte: [0] })).stato, 409, 'caso sbagliato');
  assert.equal((await chiama('nessuno', `/api/congressi/${C}/risposta`, { pid: P1, idx: 0, scelte: [999] })).stato, 400, 'indici fuori dal caso');
  assert.equal((await chiama('nessuno', `/api/congressi/${C}/risposta`, { pid: P1, idx: 0, scelte: [sbagliata], nome: 'Primo' })).stato, 200);
  assert.equal((await chiama('nessuno', `/api/congressi/${C}/risposta`, { pid: P1, idx: 0, scelte: giuste, nome: 'Anna <b>' })).stato, 200, 'si può cambiare idea');
  assert.equal((await chiama('nessuno', `/api/congressi/${C}/risposta`, { pid: P2, idx: 0, scelte: [sbagliata], nome: 'Bruno' })).stato, 200);
  s = await chiama('nessuno', `/api/congressi/${C}/stato?pid=${P1}`);
  assert.deepEqual(s.j.mia.scelte, giuste); assert.equal(s.j.risposteCaso, 2); assert.equal(s.j.partecipanti, 2);
  const g = await chiama('doc', `/api/congressi/${C}/regia`);
  assert.equal(g.j.dal_vivo.risposte, 2); assert.deepEqual(g.j.caso.corrette, giuste, 'il relatore vede le risposte giuste');
  // rivela: soluzione, distribuzione, esito personale, classifica
  assert.equal((await chiama('doc', `/api/congressi/${C}/comando`, { azione: 'rivela' })).stato, 200);
  assert.equal((await chiama('nessuno', `/api/congressi/${C}/risposta`, { pid: P3, idx: 0, scelte: giuste })).stato, 409, 'dopo «rivela» non si risponde');
  s = await chiama('nessuno', `/api/congressi/${C}/stato?pid=${P1}`);
  assert.equal(s.j.fase, 'risposta'); assert.deepEqual(s.j.soluzione.corrette, giuste); assert.equal(s.j.soluzione.risposte, 2);
  assert.equal(s.j.soluzione.perOpzione[sbagliata], 50); assert.equal(s.j.soluzione.mio.perfetta, true);
  assert.equal(s.j.classifica[0].nome, 'Anna b', 'soprannome ripulito'); assert.equal(s.j.mioPosto.posto, 1);
  assert.equal(s.j.classifica[0].punti, L.valuta(caso0, giuste).punteggio);
  // avanti fino alla fine
  assert.equal((await chiama('doc', `/api/congressi/${C}/comando`, { azione: 'avanti' })).j.idx, 1);
  s = await chiama('nessuno', `/api/congressi/${C}/stato`); assert.equal(s.j.caso.id, CASI[1]); assert.equal(s.j.fase, 'domanda');
  assert.equal((await chiama('doc', `/api/congressi/${C}/comando`, { azione: 'avanti' })).j.fase, 'fine');
  s = await chiama('nessuno', `/api/congressi/${C}/stato?pid=${P2}`);
  assert.equal(s.j.fase, 'fine'); assert.equal(s.j.caso, undefined); assert.equal(s.j.mioPosto.posto, 2);
  assert.equal((await chiama('nessuno', `/api/congressi/${C}/risposta`, { pid: P2, idx: 1, scelte: [0] })).stato, 409);
  // codici sbagliati
  assert.equal((await chiama('nessuno', '/api/congressi/ABC/stato')).stato, 404);
  assert.equal((await chiama('nessuno', '/api/congressi/ZZZZZZ/stato')).stato, 404);
  assert.equal((await chiama('nessuno', `/api/congressi/${C}/regia`)).stato, 401, 'la regia vuole l\'accesso');
  // l'amministratore può guidare (per aiutare in sala)
  assert.equal((await chiama('admin', `/api/congressi/${C}/comando`, { azione: 'riapri' })).stato, 200);
});
