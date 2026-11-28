// On premise con Active Directory: server.mjs + PostgreSQL vero + AD finto. Accesso con le credenziali di dominio,
// account creato al primo accesso e ritrovato dopo, ruolo dai gruppi (anche annidati) a ogni accesso, utente senza
// gruppo rifiutato, account disattivato dall'amministratore fermo, AD irraggiungibile ≠ password sbagliata,
// codice dell'amministratore sempre valido. Dati INVENTATI.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import net from 'node:net';
import { fileURLToPath } from 'node:url';
import EmbeddedPostgres from 'embedded-postgres';
import { createRequire } from 'node:module';
import { avviaADFinto, ENV_AD, UTENTI } from './ad-finto.mjs';
const QUI = path.dirname(fileURLToPath(import.meta.url));
const porta = () => new Promise((ok) => { const s = net.createServer(); s.listen(0, () => { const p = s.address().port; s.close(() => ok(p)); }); });
const TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'onprem-ad-')), PG = await porta(), CODICE = 'codice-admin-prova-ad-0001';
let pgsrv, finto; const server = [];
async function avvia(adEnv) {
  const P = await porta();
  const p = spawn(process.execPath, [path.join(QUI, '../server.mjs')], { env: { ...process.env, PORTA: String(P), DATABASE_URL: `postgres://quiz:quiz@localhost:${PG}/quiz`,
    SEGRETO: 'segreto-di-prova-accesso-ad-0123456789abc', CODICE_ADMIN: CODICE, CARTELLA_CASI: path.join(TMP, 'casi'), CARTELLA_BACKUP: path.join(TMP, 'backup'),
    MODO: 'azienda', NOME_ISTANZA: 'Ospedale di prova', ...adEnv }, stdio: ['ignore', 'pipe', 'inherit'] });
  server.push(p);
  await new Promise((ok, ko) => { const t = setTimeout(() => ko(new Error('server non partito')), 60000); p.stdout.on('data', (d) => { if (/pronto/.test(d)) { clearTimeout(t); ok(); } }); });
  return `http://localhost:${P}`;
}
let B, BMORTO;
function utente(base = () => B) {
  const jar = new Map();
  return async (u, corpo) => {
    const r = await fetch(base() + u, { method: corpo ? 'POST' : 'GET', headers: { 'content-type': 'application/json', cookie: [...jar].map(([k, v]) => `${k}=${v}`).join('; ') }, body: corpo ? JSON.stringify(corpo) : undefined });
    for (const c of r.headers.getSetCookie?.() || []) { const [kv] = c.split(';'); const i = kv.indexOf('='); jar.set(kv.slice(0, i), kv.slice(i + 1)); }
    let j = null; try { j = await r.json(); } catch {}
    return { stato: r.status, j };
  };
}
before(async () => {
  pgsrv = new EmbeddedPostgres({ databaseDir: path.join(TMP, 'pg'), user: 'quiz', password: 'quiz', port: PG, persistent: false, onLog: () => {}, onError: () => {} });
  await pgsrv.initialise(); await pgsrv.start(); await pgsrv.createDatabase('quiz');
  finto = await avviaADFinto();
  B = await avvia(ENV_AD(finto.url));
  BMORTO = await avvia({ ...ENV_AD('ldap://127.0.0.1:1'), AD_TIMEOUT_MS: '1500' });
});
after(async () => { for (const p of server) p.kill('SIGTERM'); finto?.chiudi(); await new Promise((r) => setTimeout(r, 300)); await pgsrv?.stop(); fs.rmSync(TMP, { recursive: true, force: true }); });

const entra = (sam, pw = UTENTI[sam].pw) => { const u = utente(); return u('/api/accesso', { utente: sam, password: pw }).then((r) => ({ ...r, u })); };

test('la pagina sa che c\'è l\'accesso di dominio (etichetta ed esempio)', async () => {
  const i = (await utente()('/api/istanza')).j;
  assert.deepEqual(i.ad, { etichetta: 'Account dell\'ospedale', esempio: 'nome.cognome@ospedale.test' });
});

test('specializzando: account creato al primo accesso, ritrovato al secondo (anche scritto come UPN o DOMINIO\\utente)', async () => {
  const a = await entra('mario.rossi');
  assert.equal(a.stato, 200, JSON.stringify(a.j)); assert.equal(a.j.ruolo, 'specializzando'); assert.equal(a.j.nome, 'Mario Rossi'); assert.equal(a.j.email, 'mario.rossi@ospedale.test');
  assert.equal(a.j.conPassword, false, 'la password di dominio non viene salvata');
  const pw = UTENTI['mario.rossi'].pw, b = await entra('mario.rossi@ospedale.test', pw), c = await entra('OSPEDALE\\mario.rossi', pw);
  assert.equal(b.j.id, a.j.id); assert.equal(c.j.id, a.j.id);
  assert.equal((await a.u('/api/casi')).stato, 200, 'la sessione funziona');
});

test('docente da gruppo annidato, autore dal gruppo autori; il ruolo segue AD a ogni accesso', async () => {
  const d = await entra('anna.bianchi'); assert.equal(d.j.ruolo, 'docente'); assert.equal(d.j.autore, false);
  const c = await entra('carlo.verdi'); assert.equal(c.j.ruolo, 'docente'); assert.equal(c.j.autore, true, 'autori vince su specializzandi');
  // l'amministratore lo rende specializzando nella piattaforma: al prossimo accesso AD lo riporta autore
  const adm = utente(); await adm('/api/accesso', { codice: CODICE });
  assert.equal((await adm(`/api/account/${c.j.id}`, { ruolo: 'specializzando' })).stato, 200);
  assert.equal((await entra('carlo.verdi')).j.autore, true);
});

test('senza gruppo: non abilitato; password sbagliata o vuota: 401; nessun account creato', async () => {
  assert.equal((await entra('luca.neri')).stato, 403);
  assert.equal((await entra('mario.rossi', 'sbagliata')).stato, 401);
  assert.equal((await entra('mario.rossi', '')).stato, 401);
  const adm = utente(); await adm('/api/accesso', { codice: CODICE });
  const elenco = (await adm('/api/account')).j, lista = Array.isArray(elenco) ? elenco : elenco.account || [];
  assert.ok(!lista.some((a) => /Luca Neri/.test(a.nome)));
});

test('account disattivato dall\'amministratore: con le credenziali di dominio giuste resta fuori', async () => {
  const m = await entra('mario.rossi');
  const adm = utente(); await adm('/api/accesso', { codice: CODICE });
  assert.equal((await adm(`/api/account/${m.j.id}`, { attivo: false })).stato, 200);
  assert.equal((await entra('mario.rossi')).stato, 403);
  await adm(`/api/account/${m.j.id}`, { attivo: true });
  assert.equal((await entra('mario.rossi')).stato, 200);
});

test('Active Directory irraggiungibile: 503 (non «password sbagliata»); il codice dell\'amministratore funziona sempre', async () => {
  const u = utente(() => BMORTO);
  assert.equal((await u('/api/accesso', { utente: 'mario.rossi', password: UTENTI['mario.rossi'].pw })).stato, 503);
  assert.equal((await u('/api/accesso', { codice: CODICE })).stato, 200);
});

test('nel browser: la pagina propone per primo l\'accesso aziendale e si entra con utente e password di dominio', { timeout: 90000 }, async (t) => {
  let chromium; try { chromium = createRequire(path.join(QUI, '../../cloud/test/package.json'))('playwright').chromium; } catch { return t.skip('Playwright non installato'); }
  let browser; try { browser = await chromium.launch(); } catch { return t.skip('browser di Playwright non installato'); }
  try {
    const p = await browser.newPage({ locale: 'it-IT' }), errori = []; p.on('pageerror', (e) => errori.push(e.message));
    await p.goto(B + '/');
    await p.waitForSelector('#form-dominio:not([hidden])', { timeout: 20000 });
    assert.match(await p.locator('#form-dominio').innerText(), /Account dell'ospedale/);
    assert.match(await p.getAttribute('#ad-utente', 'placeholder'), /nome\.cognome@ospedale\.test/);
    await p.fill('#ad-utente', 'mario.rossi'); await p.fill('#ad-pw', 'sbagliata'); await p.click('#form-dominio button[type=submit]');
    await p.waitForFunction(() => /non corretti/.test(document.querySelector('#msg-accesso')?.textContent || ''));
    assert.equal(await p.inputValue('#ad-pw'), '', 'la password non resta nel campo');
    await p.fill('#ad-pw', UTENTI['mario.rossi'].pw); await p.click('#form-dominio button[type=submit]');
    await p.waitForSelector('#vista-elenco:not([hidden])', { timeout: 20000 });
    assert.deepEqual(errori, []);
  } finally { await browser.close(); }
});
