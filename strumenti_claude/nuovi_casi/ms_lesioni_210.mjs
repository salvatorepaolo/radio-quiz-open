// ms_lesioni.mjs (4/12/2026): «Lesioni nuove» del visualizzatore sui casi provvisori di MSValid (ms_prova.py):
// per ogni caso l'elenco delle zone nuove e una schermata sulla più grande. Solo per scegliere i casi.
import { spawn } from 'node:child_process'; import { createRequire } from 'node:module'; import fs from 'node:fs';
const T = '/Volumes/Caloggero/piattaforma-quiz/cloud/test/', CASI = '/Volumes/Caloggero/strumenti_claude/nuovi_casi/casi_210', OUT = '/Volumes/Caloggero/strumenti_claude/tmp_prove/';
const { chromium } = createRequire(T + 'package.json')('playwright');
const PORTA = 24800 + Math.floor(Math.random() * 90), B = `http://localhost:${PORTA}/?prova`;
const sim = spawn(process.execPath, [T + 'simulatore.mjs'], { env: { ...process.env, PORTA: String(PORTA), CASI }, stdio: ['ignore', 'pipe', 'inherit'] });
await new Promise((r) => sim.stdout.on('data', (d) => { if (/pronto/.test(d)) r(); }));
const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
try {
  const p = await (await b.newContext({ viewport: { width: 1400, height: 900 }, locale: 'it-IT' })).newPage();
  await p.goto(B + '#/'); await p.waitForSelector('[data-vai="codice"]'); await p.click('[data-vai="codice"]'); await p.fill('#codice', 'admin-test-0000'); await p.press('#codice', 'Enter');
  await p.waitForSelector('#vista-elenco:not([hidden])');
  for (const c of fs.readdirSync(CASI).filter((x) => x.startsWith('caso-') && (!process.env.SOLO || process.env.SOLO.split(',').includes(x))).sort()) {
    try {
      await p.evaluate((c) => { location.hash = '#/elenco'; setTimeout(() => { location.hash = '#/caso/' + c; }, 300); }, c);
      await p.waitForTimeout(6000);
      await p.evaluate(() => { document.querySelector('#diff-wrap').hidden = false; });
      await p.click('#btn-diffprec');
      for (let i = 0; i < 90 && !(await p.isVisible('#btn-lesioni-nuove')); i++) await p.waitForTimeout(1000);
      await p.click('#btn-lesioni-nuove'); await p.waitForSelector('#diff-lesioni:not([hidden])', { timeout: 120000 });
      const l = await p.evaluate(() => window.__dbg.LES.lista.map((x) => `${x.diam.toFixed(0)}mm/${Math.round(x.mm3)}mm³/${x.fette}f@z${x.z}`));
      console.log(c, l.length, l.slice(0, 8).join(' '));
      for (let i = 0; i < Math.min(3, l.length); i++) {
        await p.evaluate(() => { document.querySelector('#diff-lesioni').hidden = false; });
        await p.click(`#diff-lesioni li[data-i="${i}"]`); await p.waitForTimeout(1500);
        await p.evaluate(() => { document.querySelector('#diff-lesioni').hidden = true; document.querySelector('#diff-modo').value = 'colori'; });
        await p.screenshot({ path: OUT + 'c210_' + c + '_' + i + '.png', clip: { x: 10, y: 230, width: 1020, height: 530 } });
      }
      await p.evaluate(() => document.querySelector('#btn-diffprec').click()); await p.waitForTimeout(500);
    } catch (e) { console.log(c, 'ERRORE', e.message.slice(0, 120)); console.log(await p.evaluate(() => [document.querySelector('#stato')?.textContent, JSON.stringify(window.__dbg?.V?.studi), document.querySelector('#diff-wrap')?.outerHTML.slice(0,600)].join('\n'))); await p.screenshot({ path: OUT + 'c210_err.png' }); }
  }
} finally { await b.close(); sim.kill(); }
