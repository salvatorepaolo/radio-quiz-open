// prova.mjs (3/12/2026): «Lesioni nuove» sul caso sintetico di genera.py, nel browser (simulatore, Playwright).
import { spawn } from 'node:child_process'; import { createRequire } from 'node:module';
const T = '/Volumes/Caloggero/piattaforma-quiz/cloud/test/', CASI = '/Volumes/Caloggero/strumenti_claude/prova_lesioni/casi';
const { chromium } = createRequire(T + 'package.json')('playwright');
const PORTA = 23900 + Math.floor(Math.random() * 90), B = `http://localhost:${PORTA}/?prova`;
const sim = spawn(process.execPath, [T + 'simulatore.mjs'], { env: { ...process.env, PORTA: String(PORTA), CASI }, stdio: ['ignore', 'pipe', 'inherit'] });
await new Promise((r) => sim.stdout.on('data', (d) => { if (/pronto/.test(d)) r(); }));
const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
try {
  const p = await (await b.newContext({ viewport: { width: 1400, height: 900 }, locale: 'it-IT' })).newPage();
  const err = []; p.on('pageerror', (e) => err.push(e.message)); p.on('console', (m) => { if (m.type() === 'error') err.push(m.text()); });
  await p.goto(B + '#/'); await p.waitForSelector('[data-vai="codice"]');
  await p.click('[data-vai="codice"]'); await p.fill('#codice', 'admin-test-0000'); await p.press('#codice', 'Enter');
  await p.waitForSelector('#vista-elenco:not([hidden])');
  await p.evaluate(() => { location.hash = '#/caso/caso-prova-lesioni'; });
  await p.waitForTimeout(6000);
  await p.evaluate(() => document.querySelector('#diff-wrap').hidden = false);
  await p.click('#btn-diffprec'); 
  for (let i = 0; i < 60 && !(await p.isVisible('#btn-lesioni-nuove')); i++) await p.waitForTimeout(1000);
  const t0 = Date.now(); await p.click('#btn-lesioni-nuove');
  await p.waitForSelector('#diff-lesioni:not([hidden])', { timeout: 120000 });
  console.log('ricerca', Date.now() - t0, 'ms');
  console.log((await p.textContent('#diff-lesioni')).replace(/\s+/g, ' '));
  console.log(await p.evaluate(() => { try { return JSON.stringify(window.__dbg.LES.lista.map((l) => [l.z, Math.round(l.x), Math.round(l.y), l.fette])); } catch (e) { return 'LES non visibile: ' + e.message; } }));
  await p.click('#diff-lesioni li[data-i="0"]'); await p.waitForTimeout(1200);
  await p.screenshot({ path: '/Volumes/Caloggero/strumenti_claude/tmp_prove/lesioni.png' });
  console.log(err.length ? 'ERRORI ' + err.join(' | ') : 'nessun errore nella pagina');
} finally { await b.close(); sim.kill(); }
