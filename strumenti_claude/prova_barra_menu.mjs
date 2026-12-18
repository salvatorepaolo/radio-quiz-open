// prova_barra_menu.mjs (18/12/2026): barra in alto con le etichette sotto le icone e «Casi» in evidenza; dentro un caso «← Casi».
// Controlla che nulla sbordi a destra a varie larghezze. Schermate in ~/Documents/Caloggero/_prova_barra
import { spawn } from 'node:child_process'; import { createRequire } from 'node:module'; import fs from 'node:fs'; import os from 'node:os';
const T = '/Volumes/Caloggero/piattaforma-quiz/cloud/test/';
const { chromium } = createRequire(T + 'package.json')('playwright');
const PORTA = 23751, B = `http://localhost:${PORTA}`, OUT = os.homedir() + '/Documents/Caloggero/_prova_barra';
fs.mkdirSync(OUT, { recursive: true });
const sim = spawn(process.execPath, [T + 'simulatore.mjs'], { env: { ...process.env, PORTA: String(PORTA), CASI: '/Volumes/Caloggero/piattaforma-quiz/casi-free' }, stdio: ['ignore', 'pipe', 'inherit'] });
await new Promise((ok) => sim.stdout.on('data', (d) => { if (/pronto/.test(d)) ok(); }));
const ca = (await fetch(B + '/api/accesso', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ codice: 'admin-test-0000' }) })).headers.get('set-cookie').split(';')[0];
const b = await chromium.launch({ channel: 'chrome' }); let ko = 0;
for (const w of [1680, 1470, 1280, 1100, 900, 390]) {
  const ctx = await b.newContext({ viewport: { width: w, height: 800 }, locale: 'it-IT', deviceScaleFactor: 2 });
  const [k, v] = ca.split('='); await ctx.addCookies([{ name: k, value: v, url: B }]);
  const p = await ctx.newPage(); await p.goto(B + '/?prova=1#/'); await p.waitForSelector('#nav-principale:not([hidden]) a[data-nav="elenco"]', { timeout: 30000 }); await p.waitForTimeout(800);
  const m = await p.evaluate(() => { const h = document.querySelector('header.top'); const e = document.querySelector('a[data-nav="elenco"] .et');
    const fuori = [...h.querySelectorAll('a,button')].filter((x) => x.offsetParent && x.getBoundingClientRect().right > innerWidth + 1).map((x) => x.id || x.dataset.nav || x.textContent.trim().slice(0, 15));
    return { etichettaCasi: e.getBoundingClientRect().width > 5, fuori, scorre: document.documentElement.scrollWidth > innerWidth + 1, altezza: Math.round(h.getBoundingClientRect().height) }; });
  console.log(w, 'elenco', JSON.stringify(m)); if ((w > 700 && m.fuori.length) || m.scorre || !m.etichettaCasi) ko++;
  await p.screenshot({ path: `${OUT}/barra_${w}.png`, clip: { x: 0, y: 0, width: w, height: 110 } });
  await p.goto(B + '/?prova=1#/caso/caso-tcia-005'); await p.waitForSelector('#vista-caso:not([hidden]) #canvas', { timeout: 30000 }); await p.waitForTimeout(1500);
  const c = await p.evaluate(() => { const x = document.querySelector('#btn-indietro'); const r = x.getBoundingClientRect(); return { visibile: !!x.offsetParent && r.width > 30, testo: getComputedStyle(x, '::before').content, larg: Math.round(r.width) }; });
  console.log(w, 'caso', JSON.stringify(c)); if (!c.visibile) ko++;
  await p.screenshot({ path: `${OUT}/caso_${w}.png`, clip: { x: 0, y: 0, width: w, height: 110 } }); await ctx.close();
}
await b.close(); sim.kill(); console.log(ko ? `KO ${ko}` : 'OK'); process.exit(ko ? 1 : 0);
