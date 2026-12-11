// Prova nel browser (simulatore su PORTA) del curriculum ESR (10/12): pagina Programma (riquadro dei capitoli, filtro per
// capitolo, etichette sugli argomenti), riga ESR nella correzione di un caso, inglese. Schermate in /tmp/esr_*.png
import { createRequire } from 'node:module';
const require = createRequire('/Volumes/Caloggero/piattaforma-quiz/cloud/test/package.json');
const { chromium } = require('playwright');
const B = `http://localhost:${process.env.PORTA || 8197}/`;
const log = (...a) => console.log(new Date().toISOString().slice(11, 19), ...a);
const browser = await chromium.launch();
const esito = {}, errori = [];
for (const lingua of ['it', 'en']) {
  const ctx = await browser.newContext({ locale: lingua === 'it' ? 'it-IT' : 'en-GB', viewport: { width: 1300, height: 900 } }), p = await ctx.newPage();
  p.on('pageerror', (e) => errori.push(lingua + ' ' + e.message)); p.on('console', (m) => { if (m.type() === 'error' && !/401/.test(m.text())) errori.push(lingua + ' console: ' + m.text()); });
  await p.addInitScript((l) => { try { localStorage.setItem('rq-lingua', l); } catch {} }, lingua);
  await p.goto(B + '#/'); await p.click('[data-vai="codice"]'); await p.fill('#codice', 'admin-test-0000'); await p.press('#codice', 'Enter');
  await p.waitForSelector('#vista-elenco:not([hidden])', { timeout: 20000 });
  await p.goto(B + '#/programma'); await p.waitForSelector('.prg-esr-cap', { timeout: 20000 });
  const r = await p.evaluate(() => ({ capitoli: document.querySelectorAll('.prg-esr-cap').length, scoperti: [...document.querySelectorAll('.prg-esr-cap.scoperto b')].map((b) => b.textContent),
    chip: document.querySelectorAll('.prg-esr-chip').length, titolo: document.querySelector('.prg-esr summary')?.textContent.trim().slice(0, 90), temiPrima: document.querySelectorAll('.prg-tema').length }));
  await p.screenshot({ path: `/tmp/esr_programma_${lingua}.png`, fullPage: false });
  await p.click('.prg-esr-cap[data-esr="B-I-4"]'); await p.waitForTimeout(500);
  r.temiB_I_4 = await p.evaluate(() => document.querySelectorAll('.prg-tema').length);
  r.tuttiB_I_4 = await p.evaluate(() => [...document.querySelectorAll('.prg-tema')].every((li) => li.querySelector('.prg-esr-chip[data-esr="B-I-4"]')));
  await p.screenshot({ path: `/tmp/esr_filtro_${lingua}.png` });
  // un caso risposto: la riga ESR nella correzione
  await p.goto(B + '#/caso/caso-tcia-118'); await p.waitForSelector('#vista-caso:not([hidden])', { timeout: 20000 });
  for (let k = 0; k < 15; k++) {
    await p.evaluate(() => { const i = [...document.querySelectorAll('#q-form input[type=checkbox], #q-form input[type=radio]')].find((x) => x.offsetParent); if (i && !i.checked) i.click(); i?.closest('.opz')?.querySelector('button[data-conf]')?.click(); });
    await p.waitForTimeout(300);
    await p.evaluate(() => { const x = document.querySelector('#q-com-blocco:not([hidden]) input[name="com-liv"]'); if (x && !document.querySelector('input[name="com-liv"]:checked')) x.click(); });
    const b = await p.$('#btn-conferma:not([hidden])'); if (b && await b.isVisible()) { await b.evaluate((e) => e.click()); break; }
    const av = await p.$('#q-succ:not([hidden])'); if (av) await av.evaluate((e) => e.click()); else break;
    await p.waitForTimeout(200);
  }
  await p.waitForSelector('#q-esito:not([hidden])', { timeout: 20000 });
  await p.waitForSelector('.esr-caso', { timeout: 10000 }).catch(() => {});
  r.rigaCaso = await p.evaluate(() => document.querySelector('.esr-caso')?.textContent.trim());
  await p.evaluate(() => document.querySelector('.esr-caso')?.scrollIntoView({ block: 'center' }));
  await p.screenshot({ path: `/tmp/esr_caso_${lingua}.png` });
  esito[lingua] = r; log(lingua, JSON.stringify(r));
  await ctx.close();
}
console.log('ERRORI ' + JSON.stringify(errori));
await browser.close();
