// prova_sirm_tabella.mjs (17/12/2026): tabella del calendario SIRM leggibile (azioni visibili, note e sezione non tagliate)
import { spawn } from 'node:child_process'; import { createRequire } from 'node:module'; import fs from 'node:fs'; import os from 'node:os';
const T = '/Volumes/Caloggero/piattaforma-quiz/cloud/test/';
const { chromium } = createRequire(T + 'package.json')('playwright');
const PORTA = 23741, B = `http://localhost:${PORTA}`, OUT = os.homedir() + '/Documents/Caloggero/_prova_sirm';
fs.mkdirSync(OUT, { recursive: true });
const sim = spawn(process.execPath, [T + 'simulatore.mjs'], { env: { ...process.env, PORTA: String(PORTA), CASI: '/Volumes/Caloggero/piattaforma-quiz/casi-free' }, stdio: ['ignore', 'pipe', 'inherit'] });
await new Promise((ok) => sim.stdout.on('data', (d) => { if (/pronto/.test(d)) ok(); }));
const ca = (await fetch(B + '/api/accesso', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ codice: 'admin-test-0000' }) })).headers.get('set-cookie').split(';')[0];
const cal = JSON.parse(fs.readFileSync(os.homedir() + '/Documents/Caloggero/casi-sirm-esempio/radio-quiz-sirm.json', 'utf8'));
const r = await fetch(B + '/api/sirm', { method: 'POST', headers: { 'content-type': 'application/json', cookie: ca }, body: JSON.stringify({ voci: cal.voci }) });
console.log('calendario', r.status);
const b = await chromium.launch({ channel: 'chrome' }); let ko = 0;
for (const [w, h, n] of [[1440, 1000, 'largo'], [1100, 900, 'medio'], [390, 844, 'telefono']]) {
  const ctx = await b.newContext({ viewport: { width: w, height: h }, locale: 'it-IT', deviceScaleFactor: 2 });
  const [k, v] = ca.split('='); await ctx.addCookies([{ name: k, value: v, url: B }]);
  const p = await ctx.newPage(); await p.goto(B + '/?prova=1#/sirm'); await p.waitForSelector('.sirm-tab tbody tr', { timeout: 30000 }); await p.waitForTimeout(800);
  const m = await p.evaluate(() => { const a = document.querySelector('.sirm-az a'); const sc = document.querySelector('.sirm-scorri'); const r = a.getBoundingClientRect(), rs = sc.getBoundingClientRect();
    const ta = document.querySelector('.sirm-tab textarea'); return { azioneDentro: r.right <= rs.right + 1, scorre: sc.scrollWidth > sc.clientWidth, nota: ta.scrollHeight - ta.clientHeight }; });
  console.log(n, JSON.stringify(m)); if (w > 1000 && (!m.azioneDentro || m.scorre)) ko++;
  await p.locator('.sirm-scorri').screenshot({ path: `${OUT}/tabella_${n}.png` }); await ctx.close();
}
{ const ctx = await b.newContext({ viewport: { width: 1280, height: 900 }, locale: 'it-IT', deviceScaleFactor: 2 });
  const [k, v] = ca.split('='); await ctx.addCookies([{ name: k, value: v, url: B }]);
  const p = await ctx.newPage(); await p.goto(B + '/?prova=1#/'); await p.waitForSelector('#btn-sirm-pagina:not([hidden])', { timeout: 30000 });
  await p.click('#btn-sirm-pagina'); await p.waitForSelector('.sirm-carta', { timeout: 30000 });
  const n = await p.locator('.sirm-carta').count(); console.log('elenco casi SIRM:', n, n >= 7 ? 'OK' : 'KO'); if (n < 7) ko++;
  await p.screenshot({ path: `${OUT}/elenco_sirm.png` });
  await p.locator('.sirm-carta').last().click(); await p.waitForSelector('#vista-caso:not([hidden]) #canvas', { timeout: 30000 }); await p.waitForTimeout(2500);
  await p.screenshot({ path: `${OUT}/caso_sirm_007.png` }); await ctx.close(); }
await b.close(); sim.kill(); console.log(ko ? 'KO' : 'OK'); process.exit(ko);
