// 28/11: fotografie dell'atlante del corpo (simulatore, casi di casi-free): vertebre in assiale e sagittale, fegato
import { spawn } from 'node:child_process'; import { createRequire } from 'node:module';
const T = '/Volumes/Caloggero/piattaforma-quiz/cloud/test/';
const { chromium } = createRequire(T + 'package.json')('playwright');
const CASO = process.argv[2] || 'caso-tcia-021';
const PORTA = 18500 + Math.floor(Math.random() * 400), BASE = `http://localhost:${PORTA}`, D = '/Volumes/Caloggero/_viste/revisione/';
const sim = spawn(process.execPath, [T + 'simulatore.mjs'], { env: { ...process.env, PORTA: String(PORTA), CASI: '/Volumes/Caloggero/piattaforma-quiz/casi-free' }, stdio: ['ignore', 'pipe', 'inherit'] });
await new Promise((ok) => sim.stdout.on('data', (d) => { if (/pronto/.test(d)) ok(); }));
const ck = (await fetch(BASE + '/api/accesso', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ codice: 'admin-test-0000' }) })).headers.get('set-cookie').split(';')[0];
const [n, v] = ck.split('=');
const b = await chromium.launch(); const err = [];
const ctx = await b.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1.5, locale: 'it-IT' });
await ctx.addCookies([{ name: n, value: v, url: BASE }]);
const p = await ctx.newPage(); p.on('pageerror', (e) => err.push(e.message));
await p.goto(BASE + `/?prova=1#/caso/${CASO}`); await p.waitForSelector('#vista-caso:not([hidden]) #canvas', { timeout: 30000 }); await p.waitForTimeout(5000);
console.log('pulsante', await p.isVisible('#btn-corpo'));
await p.click('#btn-corpo'); await p.waitForTimeout(1500);
console.log('pannello', (await p.textContent('#crp-pannello')).replace(/\s+/g, ' ').slice(0, 300));
// assiale: puntatore al centro della colonna (cerca un pixel con una vertebra)
const cerca = async (re) => p.evaluate(async (re) => {
  const c = document.querySelector('#canvas'), r = c.getBoundingClientRect(), R = new RegExp(re);
  for (let y = r.top + 60; y < r.bottom - 60; y += 6) for (let x = r.left + 60; x < r.right - 60; x += 6) {
    c.dispatchEvent(new PointerEvent('pointermove', { clientX: x, clientY: y, bubbles: true, pointerType: 'mouse' }));
    const s = window.__crp.CRP.sotto; if (s && R.test(s.nome)) return [x, y, s.nome];
  }
  return null;
}, re);
let h = await cerca('vertebra'); console.log('assiale sotto', h);
if (h) await p.mouse.move(h[0], h[1]); await p.waitForTimeout(400);
await p.screenshot({ path: D + 'corpo_assiale.png' });
// sagittale
await p.click('[data-piano="sagittale"]'); await p.waitForTimeout(3500);
h = await cerca('vertebra L'); console.log('sagittale sotto', h);
if (h) await p.mouse.move(h[0], h[1]); await p.waitForTimeout(400);
await p.screenshot({ path: D + 'corpo_sagittale.png' });
// fegato (assiale)
await p.click('[data-piano="assiale"]').catch(() => {}); await p.waitForTimeout(2500);
await p.click('[data-crp-modo="fegato"]'); await p.waitForTimeout(800);
h = await cerca('segmento'); console.log('fegato sotto', h);
if (h) await p.mouse.move(h[0], h[1]); await p.waitForTimeout(400);
await p.screenshot({ path: D + 'corpo_fegato.png' });
await p.click('[data-crp-modo="vasi"]'); await p.waitForTimeout(600); console.log('vasi', !!(await cerca('aorta|vena')));
console.log('errori', JSON.stringify(err)); await b.close(); sim.kill();
