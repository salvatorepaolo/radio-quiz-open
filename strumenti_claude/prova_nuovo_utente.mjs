// prova_nuovo_utente.mjs (18/12/2026): che cosa vede uno specializzando appena iscritto, dopo la conferma (computer e telefono).
import { spawn } from 'node:child_process'; import { createRequire } from 'node:module'; import os from 'node:os';
const T = '/Volumes/Caloggero/piattaforma-quiz/cloud/test/';
const { chromium } = createRequire(T + 'package.json')('playwright');
const PORTA = 23744, B = `http://localhost:${PORTA}`, OUT = os.homedir() + '/Documents/Caloggero/_prova_sirm';
const sim = spawn(process.execPath, [T + 'simulatore.mjs'], { env: { ...process.env, PORTA: String(PORTA), CASI: '/Volumes/Caloggero/piattaforma-quiz/casi-free' }, stdio: ['ignore', 'pipe', 'inherit'] });
await new Promise((ok) => sim.stdout.on('data', (d) => { if (/pronto/.test(d)) ok(); }));
const post = async (u, b) => fetch(B + u, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(b) });
const b = await chromium.launch({ headless: true, args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] }); const err = [];
for (const [nome, vp, mob, email] of [['pc', { width: 1440, height: 900 }, false, 'nuovo-pc@esempio.test'], ['tel', { width: 390, height: 844 }, true, 'nuovo-tel@esempio.test']]) {
  await post('/api/iscrizione', { nome: 'Giulia Rossi', email, password: 'Radiologia2026!', privacy: true, maggiorenne: true, categoria: 'specializzando' });
  const m = (await (await fetch(B + '/__posta')).json()).filter((x) => x.a === email).pop();
  const codice = (m?.testo || '').match(/#\/conferma\/([A-Za-z0-9_-]+\.[A-Za-z0-9_-]+)/)?.[1];
  const ctx = await b.newContext({ viewport: vp, isMobile: mob, hasTouch: mob, locale: 'it-IT' });
  const p = await ctx.newPage(); p.on('pageerror', (e) => err.push(e.message));
  await p.addInitScript(() => Object.defineProperty(navigator, 'webdriver', { get: () => false }));
  await p.goto(`${B}/#/conferma/${codice}`); await p.waitForTimeout(7000);
  console.log(nome, 'hash', await p.evaluate(() => location.hash));
  await p.screenshot({ path: `${OUT}/nuovo-${nome}-1.png` });
  await p.goto(`${B}/#/`); await p.waitForTimeout(5000); await p.screenshot({ path: `${OUT}/nuovo-${nome}-home.png` }); await p.screenshot({ path: `${OUT}/nuovo-${nome}-home-tutta.png`, fullPage: true });
  console.log(nome, 'home:', (await p.evaluate(() => document.body.innerText)).replace(/\s+/g, ' ').slice(0, 3000));
  await ctx.close();
}
console.log('errori JS', err);
await b.close(); sim.kill(); process.exit(0);
