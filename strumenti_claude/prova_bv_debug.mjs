import { spawn } from 'node:child_process'; import { createRequire } from 'node:module';
const T = '/Volumes/Caloggero/piattaforma-quiz/cloud/test/';
const { chromium } = createRequire(T + 'package.json')('playwright');
const PORTA = 23746, B = `http://localhost:${PORTA}`;
const sim = spawn(process.execPath, [T + 'simulatore.mjs'], { env: { ...process.env, PORTA: String(PORTA), CASI: '/Volumes/Caloggero/piattaforma-quiz/casi-free' }, stdio: ['ignore', 'pipe', 'inherit'] });
await new Promise((ok) => sim.stdout.on('data', (d) => { if (/pronto/.test(d)) ok(); }));
const b = await chromium.launch({ headless: true, args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
const p = await (await b.newContext({ locale: 'it-IT' })).newPage();
p.on('pageerror', (e) => console.log('ERR', e.message)); p.on('console', (m) => { if (m.type() === 'error') console.log('CONSOLE', m.text().slice(0, 200)); });
await p.addInitScript(() => Object.defineProperty(navigator, 'webdriver', { get: () => false }));
for (const u of ['/', '/#/benvenuto']) {
  await p.goto(B + u); await p.waitForTimeout(6000);
  console.log(u, '→', await p.evaluate(() => location.hash), await p.evaluate(() => ({ bv: !document.querySelector('#vista-benvenuto')?.hidden, acc: !document.querySelector('#vista-accesso')?.hidden, txt: document.querySelector('#benvenuto-corpo')?.innerText.slice(0, 200) })));
}
await b.close(); sim.kill(); process.exit(0);
