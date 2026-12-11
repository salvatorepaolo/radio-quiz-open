// Prova nel browser (simulatore) del riquadro ESR a due livelli nella pagina Programma, in italiano e in inglese.
import { createRequire } from 'node:module';
const require = createRequire('/Volumes/Caloggero/piattaforma-quiz/cloud/test/package.json');
const { chromium } = require('playwright');
const B = `http://localhost:${process.env.PORTA || 8197}/`;
const browser = await chromium.launch(); const errori = [];
for (const lingua of ['it', 'en']) {
  const ctx = await browser.newContext({ viewport: { width: 1300, height: 1000 } }), p = await ctx.newPage();
  p.on('pageerror', (e) => errori.push(lingua + ' ' + e.message)); p.on('console', (m) => { if (m.type() === 'error' && !/40[14]/.test(m.text())) errori.push(lingua + ' ' + m.text()); });
  await p.addInitScript((l) => { try { localStorage.setItem('rq-lingua', l); } catch {} setInterval(() => { const d = document.querySelector('#dlg-ann'); if (d?.open) d.close('no'); }, 50); }, lingua);
  await p.goto(B + '#/'); await p.click('[data-vai="codice"]'); await p.fill('#codice', 'admin-test-0000'); await p.press('#codice', 'Enter');
  await p.waitForTimeout(2500); await p.goto(B + '#/programma'); await p.waitForSelector('.prg-esr', { timeout: 20000 }); await p.waitForTimeout(1500);
  const t = await p.$$eval('.prg-esr-livello, .prg-esr-cert', (els) => els.map((e) => e.textContent.replace(/\s+/g, ' ').trim()));
  const n = await p.$$eval('.prg-esr-cap', (els) => els.length);
  console.log(lingua, n, 'capitoli', JSON.stringify(t));
  await (await p.$('.prg-esr')).screenshot({ path: `/Volumes/Caloggero/_tmp_schermate/esr_livelli_${lingua}.png` });
  await ctx.close();
}
console.log('ERRORI', JSON.stringify(errori)); await browser.close();
