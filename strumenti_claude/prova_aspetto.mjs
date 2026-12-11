// prova_aspetto.mjs (11/12/2026): fotografie a pagina intera per rivedere l'aspetto (tema chiaro e scuro, visualizzatore
// chiaro e scuro) sul simulatore già avviato: PORTA=8197 node prova_aspetto.mjs. Foto in _tmp_schermate/aspetto-*.png
import { createRequire } from 'node:module';
const { chromium } = createRequire('/Volumes/Caloggero/piattaforma-quiz/cloud/test/package.json')('playwright');
const B = `http://localhost:${process.env.PORTA || 8197}/`, OUT = '/Volumes/Caloggero/_tmp_schermate/aspetto-';
const b = await chromium.launch(); const err = [];
for (const tema of ['chiaro', 'scuro']) {
  const ctx = await b.newContext({ viewport: { width: 1400, height: 900 } }), p = await ctx.newPage();
  p.on('pageerror', (e) => err.push(e.message));
  await p.addInitScript((t) => { try { localStorage.setItem('quiz-tema', t); localStorage.setItem('quiz-vis-tema', t); } catch {} setInterval(() => { const d = document.querySelector('#dlg-ann'); if (d?.open) d.close('no'); }, 50); }, tema);
  await p.goto(B + '#/'); await p.waitForTimeout(1500); await p.screenshot({ path: OUT + tema + '-vetrina.png', fullPage: true });
  await p.click('[data-vai="codice"]'); await p.fill('#codice', 'admin-test-0000'); await p.press('#codice', 'Enter'); await p.waitForTimeout(2500);
  await p.screenshot({ path: OUT + tema + '-elenco.png', fullPage: true });
  await p.goto(B + '#/programma'); await p.waitForTimeout(2500); await p.screenshot({ path: OUT + tema + '-programma.png' });
  await p.goto(B + '#/caso/caso-tcia-034'); await p.waitForTimeout(5000); await p.screenshot({ path: OUT + tema + '-caso.png' });
  await ctx.close();
}
console.log('errori', JSON.stringify(err)); await b.close();
