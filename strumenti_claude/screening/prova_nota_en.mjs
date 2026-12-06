// prova_nota_en.mjs (6/12/2026): in inglese la nota per il docente tradotta nell'editor e nella revisione delle bozze
import { spawn } from 'node:child_process'; import { createRequire } from 'node:module';
const T = '/Volumes/Caloggero/piattaforma-quiz/cloud/test/';
const { chromium } = createRequire(T + 'package.json')('playwright');
const PORTA = 18500 + Math.floor(Math.random() * 400), B = `http://localhost:${PORTA}/?prova&lang=en`;
const sim = spawn(process.execPath, [T + 'simulatore.mjs'], { env: { ...process.env, PORTA: String(PORTA), CASI: '/Volumes/Caloggero/piattaforma-quiz/casi-free' }, stdio: ['ignore', 'pipe', 'inherit'] });
await new Promise((ok, ko) => { const t = setTimeout(() => ko(new Error('simulatore non partito')), 90000); sim.stdout.on('data', (d) => { if (/pronto/.test(d)) { clearTimeout(t); ok(); } }); });
const browser = await chromium.launch();
try {
  const p = await (await browser.newContext({ viewport: { width: 1400, height: 900 }, locale: 'en-US' })).newPage();
  const err = []; p.on('pageerror', (e) => err.push(e.message));
  await p.goto(B + '#/'); await p.waitForSelector('[data-vai="codice"]', { timeout: 15000 });
  await p.click('[data-vai="codice"]'); await p.fill('#codice', 'admin-test-0000'); await p.press('#codice', 'Enter');
  await p.waitForSelector('#vista-elenco:not([hidden])', { timeout: 15000 });
  await p.goto(B + '#/editor/caso-scr-002'); await p.waitForFunction(() => (document.querySelector('#ed-nota-en')?.textContent || '').length > 20, null, { timeout: 30000 }).catch(() => {});
  console.log('editor:', (await p.textContent('#ed-nota-en').catch(() => '(manca)')).slice(0, 200));
  console.log('campo italiano:', (await p.inputValue('#ed-nota-docente')).slice(0, 80));
  await p.goto(B + '#/revisione'); await p.waitForSelector('.rv-caso[data-id="caso-scr-023"] .rv-nota', { timeout: 30000 }).catch(() => {}); await p.waitForTimeout(2500);
  console.log('revisione 023:', (await p.textContent('.rv-caso[data-id="caso-scr-023"] .rv-nota').catch(() => '(manca)')).slice(0, 300));
  console.log('errori:', err);
} catch (e) { console.log('ERRORE', e.message.slice(0, 300)); }
await browser.close(); sim.kill();
