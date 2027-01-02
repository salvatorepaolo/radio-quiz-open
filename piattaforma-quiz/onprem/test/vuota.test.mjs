/* global document, location */
// On premise si parte vuoti (29/12/2026): 1) l'elenco di onprem/senza-casi.mjs e .dockerignore coincidono e ogni file copiato dal
// Dockerfile è ammesso nel contesto; 2) un'installazione nuova non ha casi, percorsi pieni, immagini o pagine dei casi pubblici;
// 3) nel browser l'amministratore e uno specializzando aprono tutte le sezioni: nessun errore, nessun file mancante, nessun
// collegamento visibile a contenuti che non ci sono.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { spawn, execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import net from 'node:net';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import EmbeddedPostgres from 'embedded-postgres';
import { FUORI, fuori, TRASPARENTE } from '../senza-casi.mjs';
const QUI = path.dirname(fileURLToPath(import.meta.url)), RAD = path.join(QUI, '../..');
const libera = () => new Promise((ok) => { const s = net.createServer(); s.listen(0, () => { const p = s.address().port; s.close(() => ok(p)); }); });
const TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'onprem-vuota-')), PORTA = await libera(), PGP = await libera(), B = `http://localhost:${PORTA}`;
const CODICE = 'codice-amministratore-vuota-1';
let pgsrv, srv, browser;
before(async () => {
  pgsrv = new EmbeddedPostgres({ databaseDir: path.join(TMP, 'pg'), user: 'quiz', password: 'quiz', port: PGP, persistent: false, onLog: () => {}, onError: () => {} });
  await pgsrv.initialise(); await pgsrv.start(); await pgsrv.createDatabase('quiz');
  srv = spawn(process.execPath, [path.join(QUI, '../server.mjs')], { env: { ...process.env, PORTA: String(PORTA), DATABASE_URL: `postgres://quiz:quiz@localhost:${PGP}/quiz`, SEGRETO: 'segreto-del-test-installazione-vuota-0123', CODICE_ADMIN: CODICE,
    CARTELLA_CASI: path.join(TMP, 'casi'), CARTELLA_BACKUP: path.join(TMP, 'backup'), NOME_ISTANZA: 'Scuola nuova', CONTATTO: 'scuola@example.org', AGGIORNAMENTI: '0' }, stdio: ['ignore', 'pipe', 'inherit'] });
  await new Promise((ok, ko) => { const t = setTimeout(() => ko(new Error('server non partito')), 90000); srv.stdout.on('data', (d) => { if (/pronto/.test(d)) { clearTimeout(t); ok(); } }); });
  try { const { chromium } = createRequire(path.join(RAD, 'cloud/test/package.json'))('playwright'); browser = await chromium.launch(process.env.CHROMIUM ? { executablePath: process.env.CHROMIUM } : {}); } catch {}
});
after(async () => { await browser?.close(); if (srv && srv.exitCode === null) { srv.kill('SIGTERM'); await new Promise((ok) => srv.once('exit', ok)); } await pgsrv?.stop(); fs.rmSync(TMP, { recursive: true, force: true }); });

test('.dockerignore esclude ogni contenuto dei casi pubblici e ammette ogni file copiato dal Dockerfile', () => {
  const righe = fs.readFileSync(path.join(RAD, '.dockerignore'), 'utf8').split('\n').map((x) => x.trim());
  for (const f of FUORI) assert.ok(righe.includes('cloud/web/' + f), `manca in .dockerignore: cloud/web/${f}`);
  const docker = fs.readFileSync(path.join(QUI, '../Dockerfile'), 'utf8');
  const copiati = [...docker.matchAll(/^COPY (.+)$/gm)].flatMap((m) => m[1].split(/\s+/).slice(0, -1)).filter((f) => f.startsWith('onprem/'));
  assert.ok(copiati.length > 5);
  for (const f of copiati) assert.ok(righe.includes('!' + f), `il Dockerfile copia ${f}, che .dockerignore esclude: la costruzione si ferma`);
});

test('nessun file del sito con l\'immagine di un caso pubblico resta fuori dall\'elenco', () => {
  let file; try { file = execFileSync('git', ['ls-files', '.'], { cwd: path.join(RAD, 'cloud/web'), encoding: 'utf8' }).split('\n').filter(Boolean); } catch { return; }
  const sospetti = file.filter((f) => /caso-(tcia|scr|com)-/.test(f) && !fuori('/' + f));
  assert.deepEqual(sospetti, []);
});

const chi = () => { const jar = new Map(); return async (u, corpo) => {
  const r = await fetch(B + u, { method: corpo ? 'POST' : 'GET', headers: { 'content-type': 'application/json', cookie: [...jar].map(([k, v]) => `${k}=${v}`).join('; ') }, body: corpo ? JSON.stringify(corpo) : undefined });
  for (const c of r.headers.getSetCookie()) { const kv = c.split(';')[0], i = kv.indexOf('='); jar.set(kv.slice(0, i), kv.slice(i + 1)); }
  const t = await r.text(); let j = null; try { j = JSON.parse(t); } catch {} return { stato: r.status, j }; }; };
let CODICE_STUD = '';
test('installazione nuova: zero casi, percorsi senza casi, contenuti pubblici assenti', async () => {
  const a = chi(); assert.equal((await a('/api/accesso', { codice: CODICE })).stato, 200);
  assert.deepEqual((await a('/api/casi')).j, []);
  assert.deepEqual(fs.readdirSync(path.join(TMP, 'casi')), [], 'cartella dei casi vuota');
  const p = (await a('/percorsi.json')).j; assert.ok(p.length > 0); assert.ok(p.every((x) => x.casi.length === 0));
  for (const u of ['/settimana.json', '/sitemap.xml', '/dove-sei.html', '/percorsi-clinici.html', '/percorsi-clinici/rene/a00.webp', '/dovesei/118-38.webp', '/serie-rx/dati.json', '/radiografie-in-serie.html', '/radiografie-in-serie.en.html', '/endoscopia-naso.html', '/endoscopia-naso/dati.json',
    '/referto-perduto.html', '/stanza/enigmi.js', '/casi-clinici/index.html', '/argomenti/index.html', '/lingua/casi/_titoli.json', '/img/primi/caso-tcia-002.webp', '/img/../dovesei/118-38.webp', '/%64ovesei/118-38.webp'])
    { const r = await fetch(B + u); if (/\.webp$/.test(u)) assert.ok(Buffer.from(await r.arrayBuffer()).equals(TRASPARENTE), u); else assert.equal(r.status, 404, u); }
  assert.equal((await fetch(B + '//img/primi/caso-tcia-002.webp')).status, 404);
  for (const u of ['/', '/client/index.html', '/novita.html', '/licenze.html', '/programma.json', '/img/attestato.jpg', '/lingua/en.json']) assert.equal((await fetch(B + u)).status, 200, u);
  const r = await a('/api/account', { nome: 'Specializzando Vuoto', ruolo: 'specializzando' }); assert.equal(r.stato, 200); CODICE_STUD = r.j.codice;
});

const PAGINE = ['', 'benvenuto', 'esame', 'allenamento', 'giochi', 'classifiche', 'progressi', 'mie-statistiche', 'programma', 'sfide', 'badge', 'vetrini', 'screening', 'tc-coronarie', 'difficili', 'commentati', 'community', 'errore', 'aiuto', 'stagione'];
const GESTIONE = ['cruscotto', 'gestione-casi', 'revisione', 'nuovo', 'importa', 'analisi', 'classi', 'account'];
for (const [nome, codice, pagine] of [['amministratore', () => CODICE, [...PAGINE, ...GESTIONE]], ['specializzando', () => CODICE_STUD, PAGINE]])
  test(`browser, ${nome}: ogni sezione si apre vuota, senza errori né collegamenti a ciò che non c'è`, { timeout: 240000 }, async (t) => {
    if (!browser) return t.skip('Playwright non installato');
    const cx = await browser.newContext({ locale: 'it-IT', viewport: { width: 1280, height: 900 } }), p = await cx.newPage(), guai = []; let ora = '';
    p.on('pageerror', (e) => guai.push(`${ora}: errore ${e.message}`)); p.on('dialog', (d) => d.dismiss().catch(() => {}));
    p.on('response', (r) => { const u = new URL(r.url()); if (r.status() === 404 && u.origin === B) guai.push(`${ora}: 404 ${u.pathname}`); });
    await p.goto(B + '/');
    assert.equal(await p.evaluate(async (c) => (await fetch('/api/accesso', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ codice: c }) })).status, codice()), 200);
    for (const x of pagine) {
      ora = '#/' + x; await p.goto(B + '/#/' + x); await p.reload(); await p.waitForLoadState('networkidle', { timeout: 2500 }).catch(() => {}); await p.waitForTimeout(300);
      const l = await p.evaluate(() => [...document.querySelectorAll('a[href]')].filter((e) => e.checkVisibility()).map((e) => ({ u: e.origin === location.origin ? e.pathname : e.href, h: e.hash, t: e.textContent.trim().slice(0, 50) })));
      for (const e of l) if (fuori(e.u) || /caso-(tcia|scr|com)-/.test(e.h)) guai.push(`${ora}: collegamento a ${e.u}${e.h} «${e.t}»`);
      if (!x) assert.ok(await p.locator('#nav-principale').isVisible(), 'menu in alto visibile anche senza casi');
      if (x === 'benvenuto') assert.match(await p.locator('#bv-vuota').innerText(), nome === 'amministratore' ? /comincia da qui[\s\S]*Nuovo caso[\s\S]*Importa casi da disco/ : /Ancora nessun caso/);
      if (process.env.FOTO) await p.screenshot({ path: path.join(process.env.FOTO, `${nome}-${x || 'casi'}.png`) });
      if (process.env.TESTI) fs.appendFileSync(process.env.TESTI, `\n##### ${nome} ${ora} → ${await p.evaluate(() => location.hash)}\n` + await p.evaluate(() => [...document.querySelectorAll('main')].filter((m) => m.checkVisibility()).map((m) => m.innerText).join('\n').slice(0, 1500)));
    }
    await cx.close(); assert.deepEqual(guai, []);
  });

// la stessa verifica che il rilascio fa sull'immagine Docker: se l'API cambia e la prova no, ce ne si accorge qui e non durante il rilascio
test('prova-installazione.mjs passa su un\'installazione vuota e la lascia vuota', async () => {
  const p = spawn(process.execPath, [path.join(QUI, '../prova-installazione.mjs'), B, CODICE], { stdio: ['ignore', 'pipe', 'pipe'] });
  let t = ''; p.stdout.on('data', (d) => { t += d; }); p.stderr.on('data', (d) => { t += d; });
  assert.equal(await new Promise((ok) => p.on('exit', ok)), 0, t);
  const a = chi(); await a('/api/accesso', { codice: CODICE }); assert.deepEqual((await a('/api/casi')).j, []);
});
