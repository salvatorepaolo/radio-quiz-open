// vedi_caso.mjs <caso> <immagine 0-based> [wc ww]: apre un caso nel simulatore (amministratore) e fotografa l'immagine
import { spawn } from 'node:child_process'; import { createRequire } from 'node:module';
const T = '/Volumes/Caloggero/piattaforma-quiz/cloud/test/', CASI = process.env.CASI || '/Volumes/Caloggero/piattaforma-quiz/casi-free', OUT = '/Volumes/Caloggero/strumenti_claude/tmp_prove/';
const { chromium } = createRequire(T + 'package.json')('playwright');
const [caso, idx = '0', wc, ww] = process.argv.slice(2);
const PORTA = 24900 + Math.floor(Math.random() * 90), B = `http://localhost:${PORTA}/?prova`;
const sim = spawn(process.execPath, [T + 'simulatore.mjs'], { env: { ...process.env, PORTA: String(PORTA), CASI }, stdio: ['ignore', 'pipe', 'inherit'] });
await new Promise((r) => sim.stdout.on('data', (d) => { if (/pronto/.test(d)) r(); }));
const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] }), err = [];
try {
  const p = await (await b.newContext({ viewport: { width: 1400, height: 900 }, locale: 'it-IT' })).newPage(); p.on('pageerror', (e) => err.push(e.message));
  await p.goto(B + '#/'); await p.waitForSelector('[data-vai="codice"]'); await p.click('[data-vai="codice"]'); await p.fill('#codice', 'admin-test-0000'); await p.press('#codice', 'Enter');
  await p.waitForSelector('#vista-elenco:not([hidden])');
  await p.evaluate((c) => { location.hash = '#/caso/' + c; }, caso); await p.waitForTimeout(7000);
  await p.evaluate(async ([i, wc, ww]) => { const d = window.__dbg; await d.mostraDi(d.V.attivo, +i); const q = d.P(d.V.attivo); if (wc) { q.wc = +wc; q.ww = +ww; } d.disegna(); }, [idx, wc, ww]);
  await p.waitForTimeout(1500); await p.screenshot({ path: `${OUT}${caso}_${idx}.png` });
  console.log(err.length ? 'ERRORI ' + err.join(' | ') : 'ok');
} finally { await b.close(); sim.kill(); }
