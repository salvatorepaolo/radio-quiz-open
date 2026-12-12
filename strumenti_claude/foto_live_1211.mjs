import { createRequire } from 'node:module';
const { chromium, devices } = createRequire('/Volumes/Caloggero/piattaforma-quiz/cloud/test/package.json')('playwright');
const B = 'https://radio-quiz.it', OUT = process.env.HOME + '/Documents/Caloggero/_viste_1211/';
const b = await chromium.launch(); const err = [];
const giri = [
  ['pc-home', {viewport:{width:1440,height:900}}, '/', 'light'],
  ['pc-home-scuro', {viewport:{width:1440,height:900}}, '/', 'dark'],
  ['tel-home', {...devices['iPhone 13']}, '/', 'light'],
  ['pc-casi', {viewport:{width:1440,height:900}}, '/casi-clinici/', 'light'],
  ['pc-argomenti', {viewport:{width:1440,height:900}}, '/argomenti/', 'light'],
  ['pc-qualita', {viewport:{width:1440,height:900}}, '/qualita.html', 'light'],
  ['pc-licenze', {viewport:{width:1440,height:900}}, '/licenze.html', 'light'],
  ['pc-en', {viewport:{width:1440,height:900}}, '/en/', 'light'],
  ['pc-client', {viewport:{width:1440,height:900}}, '/client/index.html', 'light'],
  ['pc-client-scuro', {viewport:{width:1440,height:900}}, '/client/index.html', 'dark'],
  ['tel-casi', {...devices['iPhone 13']}, '/casi-clinici/', 'light'],
];
for (const [n, opz, u, tema] of giri) {
  const c = await b.newContext({ ...opz, colorScheme: tema, locale: 'it-IT' }); const p = await c.newPage();
  p.on('pageerror', (e) => err.push(`${n}: ${e.message}`));
  await p.goto(B + u, { waitUntil: 'load', timeout: 45000 }).catch((e) => err.push(`${n}: ${e.message}`));
  await p.waitForTimeout(1500); await p.screenshot({ path: OUT + n + '.png', fullPage: false }); await c.close();
}
await b.close(); console.log(JSON.stringify(err));
