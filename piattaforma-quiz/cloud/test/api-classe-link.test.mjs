// Link della classe (6/12/2026), attraverso il simulatore. Nomi inventati.
// Il docente condivide #/classe/<codice>; chi lo apre entra da solo e il docente si aggiunge ai suoi riferimenti.
// Il docente può creare un link nuovo (il vecchio smette di funzionare) o disattivarlo; gli studenti non vedono il codice.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { portaLibera } from './porta.mjs';
const QUI = path.dirname(fileURLToPath(import.meta.url));
const PORTA = await portaLibera(), BASE = `http://localhost:${PORTA}`;
let sim; const ck = {}, id = {};
const chiama = async (chi, url, corpo) => {
  const r = await fetch(BASE + url, { method: corpo ? 'POST' : 'GET', headers: { 'content-type': 'application/json', ...(ck[chi] ? { cookie: ck[chi] } : {}) }, body: corpo ? JSON.stringify(corpo) : undefined });
  const t = await r.text(); let j = null; try { j = JSON.parse(t); } catch {}
  return { stato: r.status, j, t };
};
const ok = async (...a) => { const r = await chiama(...a); assert.equal(r.stato, 200, a[1] + ': ' + r.t); return r; };
before(async () => {
  sim = spawn(process.execPath, [path.join(QUI, 'simulatore.mjs')], { env: { ...process.env, PORTA: String(PORTA) }, stdio: ['ignore', 'pipe', 'inherit'] });
  await new Promise((ok, ko) => { const t = setTimeout(() => ko(new Error('simulatore non partito')), 90000); sim.stdout.on('data', (d) => { if (/pronto/.test(d)) { clearTimeout(t); ok(); } }); });
  const entra = async (corpo) => (await fetch(BASE + '/api/accesso', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(corpo) })).headers.get('set-cookie')?.split(';')[0] || '';
  ck.admin = await entra({ codice: 'admin-test-0000' });
  for (const [k, nome, ruolo] of [['doc', 'Dario Docente', 'docente'], ['doc2', 'Diana Altra', 'docente'], ['s1', 'Sara Prima', 'specializzando'], ['s2', 'Silvio Secondo', 'specializzando']]) {
    const a = (await chiama('admin', '/api/account', { nome, ruolo })).j; assert.ok(a?.codice, nome);
    id[k] = a.account.id; ck[k] = await entra({ codice: a.codice });
  }
  await ok('s2', '/api/io/profilo', { docenti: [id.doc2] });     // Silvio chiede di seguire Diana
  await ok('doc2', '/api/richieste-docenti', { account: id.s2, docente: id.doc2, azione: 'ammetti' });   // 17/12: Diana lo ammette
});
after(() => { sim?.kill(); });

test('link della classe: anteprima, ingresso, docente aggiunto ai riferimenti, nuovo link e disattivazione', async () => {
  const cl = (await ok('doc', '/api/classi', { nome: 'Gruppo B', membri: [], compiti: [{ titolo: 'Torace', casi: [], scadenza: '' }], avvisa: false })).j;
  assert.match(cl.codice, /^[A-HJKMNP-Z2-9]{8}$/, 'una classe nuova ha già il suo link');
  const url = '/api/classi/entra/' + cl.codice;

  // codice sbagliato o malformato; senza accesso niente anteprima
  assert.equal((await chiama('s1', '/api/classi/entra/ZZZZZZZZ')).stato, 404);
  assert.equal((await chiama('s1', '/api/classi/entra/abc')).stato, 404);
  assert.equal((await chiama('anonimo', url)).stato, 401);

  // anteprima: nome, docente, numero di compiti; minuscole accettate
  const a = (await ok('s2', '/api/classi/entra/' + cl.codice.toLowerCase())).j;
  assert.deepEqual([a.nome, a.docente, a.compiti, a.dentro, a.tua], ['Gruppo B', 'Dario Docente', 1, false, false]);
  // il docente non entra nella propria classe
  assert.equal((await chiama('doc', url, {})).stato, 400);
  assert.equal((await ok('doc', url)).j.tua, true);

  // Silvio entra: diventa membro e Dario si aggiunge ai suoi docenti (Diana resta)
  assert.equal((await ok('s2', url, {})).j.dentro, true);
  const io = (await ok('s2', '/api/io')).j;
  assert.deepEqual(io.docenti.map((d) => d.id).sort(), [id.doc, id.doc2].sort());
  assert.equal((await ok('s2', url, {})).j.dentro, true, 'entrare due volte non cambia nulla');
  const perS2 = (await ok('s2', '/api/classi')).j;
  assert.deepEqual(perS2.map((c) => c.nome), ['Gruppo B']);
  assert.equal(perS2[0].codice, undefined, 'lo studente non vede il codice');
  let mie = (await ok('doc', '/api/classi')).j.filter((c) => c.gestita);
  assert.deepEqual(mie[0].membri.map((m) => m.nome), ['Silvio Secondo']);

  // salvando la classe dall'editor il link resta lo stesso e Silvio resta nella classe
  const salvata = (await ok('doc', '/api/classi/' + cl.id, { nome: 'Gruppo B', membri: [id.s2], compiti: mie[0].compiti.map(({ stato, ...k }) => k), avvisa: false })).j;
  assert.equal(salvata.codice, cl.codice);
  assert.deepEqual(salvata.membri, [id.s2]);

  // un altro docente non cambia il link della classe di Dario
  assert.equal((await chiama('doc2', `/api/classi/${cl.id}/codice`, { azione: 'nuovo' })).stato, 404);
  // link nuovo: il vecchio non funziona più
  const nuovo = (await ok('doc', `/api/classi/${cl.id}/codice`, { azione: 'nuovo' })).j.codice;
  assert.notEqual(nuovo, cl.codice);
  assert.equal((await chiama('s1', url)).stato, 404);
  assert.equal((await ok('s1', '/api/classi/entra/' + nuovo)).j.nome, 'Gruppo B');
  // disattivato: nessuno entra, e salvando la classe non se ne crea uno da solo
  await ok('doc', `/api/classi/${cl.id}/codice`, { azione: 'spegni' });
  assert.equal((await chiama('s1', '/api/classi/entra/' + nuovo, {})).stato, 404);
  const dopo = (await ok('doc', '/api/classi/' + cl.id, { nome: 'Gruppo B', membri: [id.s2], compiti: [], avvisa: false })).j;
  assert.equal(dopo.codice, '');
  // Sara non è entrata; Silvio è ancora nella classe
  mie = (await ok('doc', '/api/classi')).j.filter((c) => c.gestita);
  assert.deepEqual(mie[0].membri.map((m) => m.nome), ['Silvio Secondo']);
  assert.deepEqual((await ok('s1', '/api/classi')).j, []);
});
