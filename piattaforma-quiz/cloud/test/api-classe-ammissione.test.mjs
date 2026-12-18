// 17/12/2026: il docente decide chi sta nella classe (ammette, rifiuta, toglie), invita per email; lo studente chiede di
// seguire un docente dall'elenco e il docente o l'amministratore lo ammette. Attraverso il simulatore, nomi inventati.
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
  for (const [k, nome, ruolo, email] of [['doc', 'Dario Docente', 'docente', 'dario@esempio.test'], ['doc2', 'Diana Altra', 'docente', ''], ['s1', 'Sara Prima', 'specializzando', 'sara@esempio.test'], ['s2', 'Silvio Secondo', 'specializzando', 'silvio@esempio.test'], ['s3', 'Teo Terzo', 'specializzando', 'teo@esempio.test']]) {
    const a = (await chiama('admin', '/api/account', { nome, ruolo, ...(email ? { email } : {}) })).j; assert.ok(a?.codice || a?.account, nome + ': ' + JSON.stringify(a));
    id[k] = a.account.id; ck[k] = await entra({ codice: a.codice });
  }
});
after(() => { sim?.kill(); });
const posta = async () => (await (await fetch(BASE + '/__posta')).json());

test('lo studente chiede di seguire un docente: il docente o l\'amministratore lo ammette o no', async () => {
  const r = (await ok('s1', '/api/io/profilo', { docenti: [id.doc, id.doc2] })).j;
  assert.deepEqual(r.docenti, [], 'nessun docente ammesso subito');
  assert.deepEqual(r.docentiInAttesa.map((x) => x.id).sort(), [id.doc, id.doc2].sort());
  assert.ok((await posta()).some((m) => m.a === 'dario@esempio.test' && /chiede di seguirti/.test(m.o)), 'avviso al docente');
  // ogni docente vede solo le sue richieste, l'amministratore tutte
  assert.deepEqual((await ok('doc', '/api/richieste-docenti')).j.map((x) => [x.account, x.docente]), [[id.s1, id.doc]]);
  assert.equal((await ok('admin', '/api/richieste-docenti')).j.length, 2);
  assert.equal((await chiama('s2', '/api/richieste-docenti')).stato, 403, 'solo docenti');
  assert.equal((await chiama('doc', '/api/richieste-docenti', { account: id.s1, docente: id.doc2, azione: 'ammetti' })).stato, 403, 'non decide per un altro docente');
  await ok('doc', '/api/richieste-docenti', { account: id.s1, docente: id.doc, azione: 'ammetti' });
  await ok('admin', '/api/richieste-docenti', { account: id.s1, docente: id.doc2, azione: 'rifiuta' });
  const io = (await ok('s1', '/api/io')).j;
  assert.deepEqual([io.docenti.map((x) => x.id), io.docentiInAttesa], [[id.doc], []]);
  assert.ok((await posta()).some((m) => m.a === 'sara@esempio.test' && /è il tuo docente/.test(m.o)), 'avviso allo studente ammesso');
  // salvare il profilo con il docente già ammesso non lo rimette in attesa; toglierlo è immediato
  assert.deepEqual((await ok('s1', '/api/io/profilo', { docenti: [id.doc] })).j.docenti.map((x) => x.id), [id.doc]);
  // ritirare una richiesta
  await ok('s2', '/api/io/profilo', { docenti: [id.doc2] });
  assert.deepEqual((await ok('s2', '/api/io/profilo', { docenti: [] })).j.docentiInAttesa, []);
  assert.equal((await ok('doc2', '/api/richieste-docenti')).j.length, 0);
});

test('classe: il docente ammette o rifiuta chi entra con il link, toglie uno studente quando vuole, invita per email', async () => {
  const cl = (await ok('doc', '/api/classi', { nome: 'Gruppo A', membri: [], compiti: [], avvisa: false, approvazione: true })).j;
  assert.equal(cl.approvazione, true);
  const url = '/api/classi/entra/' + cl.codice;
  // Silvio apre il link: richiesta in attesa, non entra
  assert.equal((await ok('s2', url)).j.approvazione, true);
  const r = (await ok('s2', url, {})).j; assert.deepEqual([r.dentro, r.inAttesa], [false, true]);
  assert.equal((await ok('s2', url, {})).j.inAttesa, true, 'chiedere due volte non duplica');
  assert.deepEqual((await ok('s2', '/api/classi')).j, [], 'non vede la classe');
  let mia = (await ok('doc', '/api/classi')).j.find((c) => c.id === cl.id);
  assert.deepEqual(mia.richieste.map((x) => x.nome), ['Silvio Secondo']);
  assert.equal(mia.tolti, undefined); assert.equal(typeof mia.invitati, 'number', 'le impronte degli invitati non escono');
  // un altro docente non decide sulla classe di Dario
  assert.equal((await chiama('doc2', `/api/classi/${cl.id}/ammetti`, { account: id.s2 })).stato, 404);
  await ok('doc', `/api/classi/${cl.id}/ammetti`, { account: id.s2 });
  assert.equal((await ok('s2', url)).j.dentro, true);
  assert.ok((await ok('s2', '/api/io')).j.docenti.some((x) => x.id === id.doc), 'il docente è tra i suoi riferimenti');
  assert.ok((await posta()).some((m) => m.a === 'silvio@esempio.test' && /Sei nella classe/.test(m.o)));
  // Dario lo toglie: non vede più la classe e con il link può solo chiedere di rientrare (anche senza approvazione)
  await ok('doc', `/api/classi/${cl.id}/approvazione`, { attiva: false });
  await ok('doc', `/api/classi/${cl.id}/togli`, { account: id.s2 });
  assert.deepEqual((await ok('s2', '/api/classi')).j, []);
  assert.equal((await ok('s2', url, {})).j.inAttesa, true, 'tolto: rientra solo se il docente lo ammette');
  await ok('doc', `/api/classi/${cl.id}/rifiuta`, { account: id.s2 });
  mia = (await ok('doc', '/api/classi')).j.find((c) => c.id === cl.id);
  assert.deepEqual([mia.membri.length, mia.richieste.length], [0, 0]);
  // inviti per email: indirizzi non validi scartati, invito una volta al giorno per indirizzo, l'invitato entra subito
  await ok('doc', `/api/classi/${cl.id}/approvazione`, { attiva: true });
  assert.equal((await chiama('doc', `/api/classi/${cl.id}/invita`, { email: 'non-valido' })).stato, 400);
  const inv = (await ok('doc', `/api/classi/${cl.id}/invita`, { email: 'teo@esempio.test, TEO@esempio.test; altra@esempio.test' })).j;
  assert.equal(inv.inviati, 2);
  const m = (await posta()).filter((x) => x.a === 'teo@esempio.test' && /ti invita nella classe/.test(x.o));
  assert.equal(m.length, 1); assert.ok(m[0].testo.includes('/#/classe/' + cl.codice));
  assert.equal((await ok('doc', `/api/classi/${cl.id}/invita`, { email: 'teo@esempio.test' })).j.giaOggi, 1, 'non rimandato lo stesso giorno');
  assert.equal((await chiama('s2', `/api/classi/${cl.id}/invita`, { email: 'x@esempio.test' })).stato, 403, 'solo docenti');
  const t = (await ok('s3', url, {})).j; assert.equal(t.dentro, true, 'l\'invitato entra senza attendere');
  assert.equal((await ok('s1', url, {})).j.inAttesa, true, 'chi non è invitato chiede');
  // salvare la classe dall'editor non perde richieste e impostazione
  mia = (await ok('doc', '/api/classi')).j.find((c) => c.id === cl.id);
  const salvata = (await ok('doc', '/api/classi/' + cl.id, { nome: 'Gruppo A', membri: mia.membri.map((x) => x.id), compiti: [], avvisa: false })).j;
  assert.equal(salvata.approvazione, true); assert.deepEqual(salvata.richieste.map((x) => x.id), [id.s1]);
});
