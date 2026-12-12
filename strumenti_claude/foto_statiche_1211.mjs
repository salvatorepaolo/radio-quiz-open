import { createRequire } from 'node:module';
const { chromium, devices } = createRequire('/Volumes/Caloggero/piattaforma-quiz/cloud/test/package.json')('playwright');
const B = 'http://127.0.0.1:21990', OUT = process.env.HOME + '/Documents/Caloggero/_viste_1211/';
const b = await chromium.launch(); const err = [];
for (const [n, opz, u, tema] of [['st-qualita',{viewport:{width:1440,height:900}},'/qualita.html','light'],['st-licenze-scuro',{viewport:{width:1440,height:900}},'/licenze.html','dark'],['st-installa-tel',{...devices['iPhone 13']},'/installa.html','light'],['st-vetrini-en',{viewport:{width:1440,height:900}},'/vetrini-aperti.en.html','light']]) {
  const c = await b.newContext({ ...opz, colorScheme: tema }); const p = await c.newPage();
  p.on('pageerror', (e) => err.push(`${n}: ${e.message}`)); p.on('console', (m) => { if (m.type() === 'error') err.push(`${n}: ${m.text()}`); });
  await p.goto(B + u, { waitUntil: 'load' }); await p.waitForTimeout(600);
  const largo = await p.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1); if (largo) err.push(`${n}: scorrimento orizzontale`);
  await p.screenshot({ path: OUT + n + '.png' }); await c.close();
}
await b.close(); console.log(JSON.stringify(err));
