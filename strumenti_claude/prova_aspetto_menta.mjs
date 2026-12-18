// prova_aspetto_menta.mjs (17/12/2026): fotografie dell'aspetto «Menta fresca» su smartphone (iPhone 13, Chrome del Mac),
// tema chiaro e scuro: home, caso con la scelta della modalità, correzione, progressi. Controlla gli errori JS e il
// contrasto del testo dei pulsanti principali. Schermate in ~/Documents/Caloggero/_prova_modi.
import { spawn } from 'node:child_process'; import { createRequire } from 'node:module'; import fs from 'node:fs'; import os from 'node:os';
const T = '/Volumes/Caloggero/piattaforma-quiz/cloud/test/';
const { chromium, devices } = createRequire(T + 'package.json')('playwright');
const PORTA = 23699, B = `http://localhost:${PORTA}`, OUT = os.homedir() + '/Documents/Caloggero/_prova_modi';
fs.mkdirSync(OUT, { recursive: true });
const sim = spawn(process.execPath, [T + 'simulatore.mjs'], { env: { ...process.env, PORTA: String(PORTA), CASI: '/Volumes/Caloggero/piattaforma-quiz/casi-free' }, stdio: ['ignore', 'pipe', 'inherit'] });
await new Promise((ok) => sim.stdout.on('data', (d) => { if (/pronto/.test(d)) ok(); }));
const ck = async (codice) => (await fetch(B + '/api/accesso', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ codice }) })).headers.get('set-cookie').split(';')[0];
const ca = await ck('admin-test-0000');
const r = await (await fetch(B + '/api/account', { method: 'POST', headers: { 'content-type': 'application/json', cookie: ca }, body: JSON.stringify({ nome: 'Giulia Prova', ruolo: 'specializzando' }) })).json();
const cookie = await ck(r.codice);
const b = await chromium.launch({ channel: 'chrome' }), err = []; let ok = 0, ko = 0;
const esito = (c, t) => { console.log(`${c ? 'OK' : 'KO'}  ${t}`); c ? ok++ : ko++; };
// contrasto WCAG tra due colori rgb()
const lum = (c) => { const v = c.match(/[\d.]+/g).slice(0, 3).map((x) => { x /= 255; return x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4; }); return 0.2126 * v[0] + 0.7152 * v[1] + 0.0722 * v[2]; };
const contrasto = (a, c) => { const [x, y] = [lum(a), lum(c)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
for (const tema of ['chiaro', 'scuro']) {
  const [n, v] = cookie.split('=');
  const ctx = await b.newContext({ ...devices['iPhone 13'], locale: 'it-IT' });
  await ctx.addCookies([{ name: n, value: v, url: B }]);
  await ctx.addInitScript((t) => { try { localStorage.setItem('quiz-tema', t); } catch {} }, tema);
  const p = await ctx.newPage(); p.on('pageerror', (e) => err.push(e.message));
  await p.goto(B + '/?prova=1#/'); await p.waitForTimeout(3500);
  await p.screenshot({ path: `${OUT}/m_${tema}_1_home.png` });
  await p.goto(B + '/?prova=1#/caso/caso-tcia-228'); await p.reload(); await p.waitForSelector('#vista-caso:not([hidden]) #canvas', { timeout: 30000 }); await p.waitForTimeout(2500);
  await p.evaluate(() => document.querySelector('.q-modo:not([hidden])')?.scrollIntoView({ block: 'start' })); await p.waitForTimeout(300);
  await p.screenshot({ path: `${OUT}/m_${tema}_2_caso.png` });
  const c1 = await p.evaluate(() => { const b = document.querySelector('#btn-conferma'), s = getComputedStyle(b); return [s.color, s.backgroundColor]; });
  esito(contrasto(...c1) >= 4.5, `${tema}: testo del pulsante «Conferma» leggibile (${contrasto(...c1).toFixed(1)}:1)`);
  const c2 = await p.evaluate(() => { const b = document.querySelector('.q-modo button.on'), s = getComputedStyle(b); return [s.color, s.backgroundColor]; });
  esito(contrasto(...c2) >= 4.5, `${tema}: modalità scelta leggibile (${contrasto(...c2).toFixed(1)}:1)`);
  await p.evaluate(() => { const x = document.querySelector('#q-form input'); x.checked = true; x.dispatchEvent(new Event('change', { bubbles: true })); });
  for (let k = 0; k < 3 && !(await p.isVisible('#q-esito .esito-testa')); k++) { await p.evaluate(() => document.querySelector('#btn-conferma').click()); await p.waitForTimeout(1300); }
  await p.evaluate(() => document.querySelector('#q-esito .esito-testa')?.scrollIntoView({ block: 'start' })); await p.waitForTimeout(400);
  await p.screenshot({ path: `${OUT}/m_${tema}_3_correzione.png` });
  const c3 = await p.evaluate(() => { const b = document.querySelector('#btn-prossimo'), s = getComputedStyle(b); return [s.color, s.backgroundColor]; });
  esito(contrasto(...c3) >= 4.5, `${tema}: «Prossimo caso» leggibile (${contrasto(...c3).toFixed(1)}:1)`);
  await p.goto(B + '/?prova=1#/progressi'); await p.reload(); await p.waitForTimeout(3500);
  await p.screenshot({ path: `${OUT}/m_${tema}_4_progressi.png` });
  await ctx.close();
}
esito(!err.length, `nessun errore JS ${err.join(' | ')}`);
console.log(`\n${ok} OK, ${ko} KO`);
await b.close(); sim.kill(); process.exit(ko ? 1 : 0);
