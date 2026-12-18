// prova_modo_compatto.mjs (18/12/2026): scelta del modo di risposta compatta (computer e telefono), comunicazione dell'esito
// compatta, e dopo la conferma niente «Riprova».
import { spawn } from 'node:child_process'; import { createRequire } from 'node:module'; import os from 'node:os';
const T = '/Volumes/Caloggero/piattaforma-quiz/cloud/test/';
const { chromium } = createRequire(T + 'package.json')('playwright');
const PORTA = 23743, B = `http://localhost:${PORTA}`, OUT = os.homedir() + '/Documents/Caloggero/_prova_sirm', ID = process.env.CASO || 'caso-tcia-001';
const sim = spawn(process.execPath, [T + 'simulatore.mjs'], { env: { ...process.env, PORTA: String(PORTA), CASI: '/Volumes/Caloggero/piattaforma-quiz/casi-free' }, stdio: ['ignore', 'pipe', 'inherit'] });
await new Promise((ok) => sim.stdout.on('data', (d) => { if (/pronto/.test(d)) ok(); }));
console.log('simulatore pronto');
const ca = (await fetch(B + '/api/accesso', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ codice: 'admin-test-0000' }) })).headers.get('set-cookie').split(';')[0];
const [cn, cv] = ca.split('=');
let ok = 0, ko = 0; const err = [];
const esito = (c, t) => { console.log(`${c ? 'OK' : 'KO'}  ${t}`); c ? ok++ : ko++; };
const b = await chromium.launch({ headless: true, args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
try {
for (const [nome, vp, mob] of [['pc', { width: 1440, height: 900 }, false], ['tel', { width: 390, height: 844 }, true]]) {
  const ctx = await b.newContext({ viewport: vp, isMobile: mob, hasTouch: mob, locale: 'it-IT' });
  await ctx.addCookies([{ name: cn, value: cv, url: B }]); const p = await ctx.newPage(); p.on('pageerror', (e) => err.push(e.message)); p.setDefaultTimeout(30000);
  await p.goto(`${B}/?prova=1#/caso/${ID}`); await p.waitForSelector('#vista-caso:not([hidden])'); await p.waitForTimeout(4000);
  if (await p.$eval('.q-modo', (e) => e.hidden)) { const c = await p.$('#q-modo-cambia'); if (c) await c.click(); await p.waitForTimeout(300); }
  const h = await p.$eval('.q-modo', (e) => Math.round(e.getBoundingClientRect().height));
  esito(h > 0 && h < (mob ? 120 : 90), `${nome}: altezza della scelta ${h}px`);
  await p.$eval('.q-modo', (e) => e.scrollIntoView({ block: 'start' })); await p.waitForTimeout(300);
  await p.screenshot({ path: `${OUT}/modo-${nome}.png` });
  if (!mob) {
    await p.click('#q-modo-scelte'); await p.waitForTimeout(300);
    const n = await p.$$eval('#q-form input', (l) => l.length); esito(n > 0, `opzioni ${n}`);
    // tutte le sezioni: passi successivi finché c'è il pulsante conferma
    for (let k = 0; k < 8; k++) {
      if (await p.$eval('#btn-conferma', (e) => !e.hidden)) break;
      const lab = p.locator('#q-form label:visible').first(); if (await lab.count()) await lab.click().catch(() => {});
      await p.waitForTimeout(200); await p.locator('#q-succ').click(); await p.waitForTimeout(500);
    }
    const com = await p.$('#q-com-blocco:not([hidden])');
    if (com) { esito(true, 'comunicazione: ' + Math.round((await com.boundingBox()).height) + 'px'); await com.scrollIntoViewIfNeeded(); await p.screenshot({ path: `${OUT}/com-${nome}.png` }); await p.check('input[name="com-liv"][value="nessuna"]').catch(() => {}); }
    await p.evaluate(() => { const i = [...document.querySelectorAll('#q-form input[type=checkbox], #q-form input[type=radio]')]; if (!i.some((x) => x.checked) && i[0]) { i[0].checked = true; i[0].dispatchEvent(new Event('change', { bubbles: true })); } });
    console.log('stato prima', await p.evaluate(() => ({ conf: !document.querySelector('#btn-conferma').hidden, succ: document.querySelector('#q-succ')?.textContent, nav: !document.querySelector('#q-nav').hidden, checked: document.querySelectorAll('#q-form input:checked').length })));
    await p.$eval('#btn-conferma', (e) => e.click()); await p.waitForTimeout(1500);
    if (await p.$eval('#btn-conferma', (e) => e.dataset.stato !== 'fatto' && !e.hidden)) { await p.$eval('#btn-conferma', (e) => e.click()); await p.waitForTimeout(1500); }
    const st = await p.$eval('#btn-conferma', (e) => ({ stato: e.dataset.stato, hidden: e.hidden, t: e.textContent }));
    esito(st.stato === 'fatto' && st.hidden, `dopo la conferma niente «Riprova» ${JSON.stringify(st)}`);
    await p.screenshot({ path: `${OUT}/dopo-${nome}.png` });
  }
  await ctx.close();
}
} catch (e) { esito(false, 'errore: ' + e.message.split('\n')[0]); }
esito(!err.length, `nessun errore JS ${err.join(' | ')}`);
console.log(`\n${ok} OK, ${ko} KO`);
await b.close(); sim.kill(); process.exit(ko ? 1 : 0);
