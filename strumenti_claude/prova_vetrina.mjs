// prova_vetrina.mjs (11/12/2026): pagina iniziale per chi non è iscritto, a pagina intera, chiaro, scuro e telefono
import { createRequire } from 'node:module';
const { chromium } = createRequire('/Volumes/Caloggero/piattaforma-quiz/cloud/test/package.json')('playwright');
const B = `http://localhost:${process.env.PORTA || 8197}/`, OUT = '/Volumes/Caloggero/_tmp_schermate/vetrina-';
const b = await chromium.launch(); const err = [];
for (const [nome, tema, vp] of [['chiaro', 'chiaro', { width: 1400, height: 900 }], ['scuro', 'scuro', { width: 1400, height: 900 }], ['telefono', 'chiaro', { width: 390, height: 844 }]]) {
  const ctx = await b.newContext({ viewport: vp, locale: 'it-IT' }), p = await ctx.newPage();
  p.on('pageerror', (e) => err.push(e.message));
  await p.addInitScript((t) => { try { localStorage.setItem('quiz-tema', t); localStorage.setItem('rq-lingua', 'it'); } catch {} }, tema);
  await p.goto(B + '#/'); await p.waitForTimeout(2000);
  await p.screenshot({ path: OUT + nome + '.png', fullPage: true });
  await ctx.close();
}
console.log('errori', JSON.stringify(err)); await b.close();
