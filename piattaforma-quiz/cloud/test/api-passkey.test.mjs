// Passkey (WebAuthn) attraverso il simulatore: creazione dal profilo, accesso, rifiuti, elenco ed eliminazione (29/11/2026).
// L'autenticatore è finto (node:crypto, vedi passkey.test.mjs); l'origine è quella del simulatore (http://localhost:PORTA).
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { portaLibera } from './porta.mjs';
import { autenticatore } from './aiuti/passkey-finta.mjs';
const QUI = path.dirname(fileURLToPath(import.meta.url));
const PORTA = await portaLibera(), BASE = `http://localhost:${PORTA}`;
let sim;
before(async () => {
  sim = spawn(process.execPath, [path.join(QUI, 'simulatore.mjs')], { env: { ...process.env, PORTA: String(PORTA) }, stdio: ['ignore', 'pipe', 'inherit'] });
  await new Promise((ok, ko) => { const t = setTimeout(() => ko(new Error('simulatore non partito')), 90000); sim.stdout.on('data', (d) => { if (/pronto/.test(d)) { clearTimeout(t); ok(); } }); });
});
after(() => { sim?.kill(); });

// un «browser» che tiene i cookie per nome
function persona() {
  const biscotti = new Map();
  const chiama = async (url, corpo) => {
    const r = await fetch(BASE + url, { method: corpo ? 'POST' : 'GET', headers: { 'content-type': 'application/json', cookie: [...biscotti].map(([n, v]) => `${n}=${v}`).join('; ') }, body: corpo ? JSON.stringify(corpo) : undefined });
    for (const sc of r.headers.getSetCookie()) { const [nv] = sc.split(';'); const i = nv.indexOf('='); const n = nv.slice(0, i), v = nv.slice(i + 1); if (!v || /Max-Age=0/.test(sc)) biscotti.delete(n); else biscotti.set(n, v); }
    const t = await r.text(); let j = null; try { j = JSON.parse(t); } catch {}
    return { stato: r.status, j };
  };
  chiama.biscotti = biscotti;
  return chiama;
}
const posta = async () => (await (await fetch(BASE + '/__posta')).json());
const PW = 'Radiologia2026!';
async function iscritto(email) {
  const p = persona();
  assert.equal((await p('/api/iscrizione', { nome: 'Grace Hopper', email, password: PW, privacy: true, maggiorenne: true, categoria: 'specializzando' })).stato, 200);
  const m = (await posta()).filter((x) => x.a === email).pop(), codice = (m?.testo || '').match(/#\/conferma\/([A-Za-z0-9_-]+\.[A-Za-z0-9_-]+)/)?.[1];
  assert.equal((await p('/api/conferma', { codice })).stato, 200);
  return p;
}
const ORIGINE = () => BASE;
const crea = async (p, a, nome = 'MacBook') => {
  const o = await p('/api/passkey/opzioni', { scopo: 'registra' }); assert.equal(o.stato, 200);
  return p('/api/passkey/registra', { ...a.crea(o.j.challenge, { origin: ORIGINE() }), nome });
};
const accedi = async (p, a, opz = {}) => {
  const o = await p('/api/passkey/opzioni', { scopo: 'accedi' }); assert.equal(o.stato, 200);
  return p('/api/passkey/accedi', { ...a.firma(o.j.challenge, { origin: ORIGINE(), ...opz }), ...(opz.extra || {}) });
};

test('istanza: passkey attive', async () => {
  assert.equal((await (await fetch(BASE + '/api/istanza')).json()).passkey, true);
});

test('creazione dal profilo, poi accesso con la passkey da un altro browser; elenco ed eliminazione', async () => {
  const p = await iscritto('grace@esempio.test'), a = autenticatore('ec', 'localhost', BASE);
  const r = await crea(p, a, 'MacBook di Grace'); assert.equal(r.stato, 200, JSON.stringify(r.j));
  assert.deepEqual(r.j.passkey.map((x) => x.nome), ['MacBook di Grace']);
  assert.ok(!('spki' in r.j.passkey[0]), 'la chiave non torna alla pagina');
  const io = (await p('/api/io')).j; assert.equal(io.passkey.length, 1); assert.equal(io.passkey[0].usata, '');
  // altro browser, senza sessione: si entra con la passkey
  const q = persona(), e = await accedi(q, a);
  assert.equal(e.stato, 200, JSON.stringify(e.j)); assert.ok(q.biscotti.get('quiz'), 'sessione aperta');
  assert.equal((await q('/api/io')).j.nome, 'Grace Hopper');
  assert.ok((await q('/api/io')).j.passkey[0].usata, 'data dell\'ultimo uso');
  // la sfida vale una volta: il cookie qp è stato tolto
  assert.ok(!q.biscotti.has('qp'));
  // eliminata dal profilo: non entra più
  const el = await q('/api/passkey/elimina', { id: a.id }); assert.equal(el.stato, 200); assert.deepEqual(el.j.passkey, []);
  assert.equal((await accedi(persona(), a)).stato, 401);
});

test('rifiuti: senza sessione non si crea, sfida d\'accesso usata per creare, firma sbagliata, origine sbagliata, utente sbagliato', async () => {
  const anonimo = persona(), a = autenticatore('ec', 'localhost', BASE);
  assert.equal((await anonimo('/api/passkey/opzioni', { scopo: 'registra' })).stato, 401);
  const p = await iscritto('linus@esempio.test');
  // sfida data per l'accesso, usata per la creazione → rifiutata
  const o = await p('/api/passkey/opzioni', { scopo: 'accedi' });
  assert.equal((await p('/api/passkey/registra', { ...a.crea(o.j.challenge, { origin: ORIGINE() }) })).stato, 400);
  // origine di un altro sito
  const o2 = await p('/api/passkey/opzioni', { scopo: 'registra' });
  const r2 = await p('/api/passkey/registra', { ...a.crea(o2.j.challenge, { origin: 'https://radio-quiz.it.esempio.test' }) });
  assert.equal(r2.stato, 400); assert.match(r2.j.errore, /origine/);
  assert.equal((await crea(p, a)).stato, 200);
  assert.equal((await crea(p, a)).stato, 409, 'la stessa passkey due volte');
  // un altro autenticatore firma al posto di a
  const b = autenticatore('ec', 'localhost', BASE), q = persona(), o3 = await q('/api/passkey/opzioni', { scopo: 'accedi' });
  assert.equal((await q('/api/passkey/accedi', { ...b.firma(o3.j.challenge, { origin: ORIGINE() }), id: a.id })).stato, 401);
  assert.ok(!q.biscotti.get('quiz'));
  // userHandle di un altro account
  assert.equal((await accedi(persona(), a, { extra: { userHandle: Buffer.from('altro').toString('base64url') } })).stato, 401);
  // senza il cookie della sfida
  const z = persona(), o4 = await z('/api/passkey/opzioni', { scopo: 'accedi' }); z.biscotti.delete('qp');
  assert.equal((await z('/api/passkey/accedi', a.firma(o4.j.challenge, { origin: ORIGINE() }))).stato, 400);
  // e con tutto in regola si entra
  assert.equal((await accedi(persona(), a)).stato, 200);
});

test('17/12: anche l\'amministratore (quello del codice) crea una passkey e poi entra con impronta o volto; il codice resta valido', async () => {
  const p = persona(); assert.equal((await p('/api/accesso', { codice: 'admin-test-0000' })).stato, 200);
  const a = autenticatore('ec', 'localhost', BASE);
  const r = await crea(p, a, 'Mac dell\'amministratore'); assert.equal(r.stato, 200, JSON.stringify(r.j));
  assert.deepEqual((await p('/api/io')).j.passkey.map((x) => x.nome), ['Mac dell\'amministratore']);
  // un altro browser entra come amministratore con la passkey
  const q = persona(), e = await accedi(q, a); assert.equal(e.stato, 200, JSON.stringify(e.j));
  const io = (await q('/api/io')).j; assert.equal(io.ruolo, 'admin'); assert.ok(io.passkey[0].usata);
  assert.equal((await q('/api/account')).stato, 200, 'ha i permessi dell\'amministratore');
  // la passkey dell'amministratore non è di nessun account e non compare nelle impostazioni pubbliche
  assert.ok(!JSON.stringify((await (await fetch(BASE + '/api/impostazioni')).json().catch(() => ({})))).includes('passkey'));
  // il codice resta valido; eliminata la passkey, non si entra più con quella
  assert.equal((await persona()('/api/accesso', { codice: 'admin-test-0000' })).stato, 200);
  assert.deepEqual((await q('/api/passkey/elimina', { id: a.id })).j.passkey, []);
  assert.equal((await accedi(persona(), a)).stato, 401);
});
