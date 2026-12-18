// prova nel browser della pagina delle novità (simulatore su PORTA): italiano e inglese, schermate in _viste_1216
import { createRequire } from 'node:module';
const require = createRequire('/Volumes/Caloggero/piattaforma-quiz/cloud/test/package.json');
const { chromium } = require('playwright');
const B = `http://localhost:${process.env.PORTA || 8197}/`;
const br = await chromium.launch(); const err = [];
for (const q of ['', '?en']) {
  const p = await br.newPage({ viewport: { width: 1100, height: 900 } }); p.on('pageerror', (e) => err.push(e.message));
  await p.goto(B + 'novita.html' + q); await p.waitForTimeout(3000); console.log('elenco:', (await p.$eval('#elenco', (e) => e.innerText)).slice(0, 200));
  console.log(q || 'it', await p.$$eval('.pub', (l) => l.length));
  await p.screenshot({ path: `/Volumes/Caloggero/_viste_1216/novita${q ? '_en' : ''}.png` });
}
const p = await br.newPage(); await p.goto(B); await p.waitForTimeout(2500);
console.log('versione:', await p.$eval('.versione-sito', (e) => e.innerHTML).catch(() => 'assente'));
console.log('errori', err); await br.close();
