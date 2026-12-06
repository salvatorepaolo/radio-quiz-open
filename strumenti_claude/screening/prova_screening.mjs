// prova_screening.mjs (6/12/2026): pagina «Screening», sessione di 3 esami (positivo, negativo, incerto), esito
import { spawn } from 'node:child_process'; import { createRequire } from 'node:module';
const T = '/Volumes/Caloggero/piattaforma-quiz/cloud/test/';
const { chromium } = createRequire(T + 'package.json')('playwright');
const OUT = '/Volumes/Caloggero/_viste/screening/';
const PORTA = 18500 + Math.floor(Math.random() * 400), B = `http://localhost:${PORTA}/?prova`;
const log = (...a) => console.log(new Date().toISOString().slice(11, 19), ...a);
const sim = spawn(process.execPath, [T + 'simulatore.mjs'], { env: { ...process.env, PORTA: String(PORTA), CASI: '/Volumes/Caloggero/piattaforma-quiz/casi-free' }, stdio: ['ignore', 'pipe', 'inherit'] });
await new Promise((ok, ko) => { const t = setTimeout(() => ko(new Error('simulatore non partito')), 90000); sim.stdout.on('data', (d) => { if (/pronto/.test(d)) { clearTimeout(t); ok(); } }); });
const browser = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
const err = [];
try {
  const p = await (await browser.newContext({ viewport: { width: 1400, height: 900 }, locale: 'it-IT' })).newPage();
  p.on('dialog', (d) => { log('dialogo:', d.message().slice(0, 160)); d.accept(); });
  p.on('response', (r) => { if (r.status() >= 400) err.push(r.status() + ' ' + new URL(r.url()).pathname); });
  p.on('pageerror', (e) => err.push(e.message)); p.on('console', (m) => { if (m.type() === 'error') err.push('console: ' + m.text()); });
  await p.goto(B + '#/'); await p.waitForSelector('[data-vai="codice"]', { timeout: 15000 });
  await p.click('[data-vai="codice"]'); await p.fill('#codice', 'admin-test-0000'); await p.press('#codice', 'Enter');
  await p.waitForSelector('#vista-elenco:not([hidden])', { timeout: 15000 });
  log('menu screening visibile:', await p.isVisible('#btn-screening-pagina'));
  log('casi scr nell\'elenco principale:', await p.evaluate(() => document.querySelectorAll('#vista-elenco .card[data-id^="caso-scr"]').length));
  await p.goto(B + '#/screening'); await p.waitForSelector('#scr-inizia', { timeout: 15000 }); await p.waitForTimeout(800);
  await p.screenshot({ path: OUT + '1_pagina.png', fullPage: true });
  await p.selectOption('#scr-n', '10'); await p.click('#scr-inizia');
  const scelte = ['Positivo', 'Negativo', 'Incerto'];
  for (let k = 0; k < 3; k++) {
    await p.waitForSelector('#vista-caso:not([hidden])', { timeout: 15000 });
    await p.waitForFunction(() => window.__dbg?.V?.img, null, { timeout: 40000 }); await p.waitForTimeout(1500);
    if (k === 0) await p.screenshot({ path: OUT + '2_caso.png' });
    const id = await p.evaluate(() => window.__dbg?.V?.caso?.id);
    const scegli = async (re) => p.evaluate((r) => { const R = new RegExp(r); const opz = window.__dbg.V.caso.opzioni; const i = opz.findIndex((o) => R.test(o.testo)); if (i < 0) return false;
      const l = document.querySelector(`#q-form .opz[data-i="${i}"]`); l.closest('.sezione').hidden = false; l.querySelector('input').click(); l.querySelector('[data-conf="sicuro"]')?.click(); return true; }, re);
    const ok = await scegli('^' + scelte[k]);
    if (await p.isVisible('#q-succ')) await p.click('#q-succ');
    if (await p.isVisible('#q-succ')) await p.click('#q-succ');
    await scegli(scelte[k] === 'Negativo' ? '^Nessuna mammella' : '^Mammella sinistra');
    if (await p.isVisible('#q-succ')) await p.click('#q-succ');
    await scegli(scelte[k] === 'Negativo' ? '^Nessun reperto' : '^Massa o asimmetria');
    log('caso', id, scelte[k], ok);
    const h0 = await p.evaluate(() => location.hash);
    await p.click('#btn-conferma');
    await p.waitForFunction((h) => location.hash !== h, h0, { timeout: 15000 }).catch(() => log('il caso non è cambiato dopo la conferma'));
    await p.waitForTimeout(1000);
  }
  await p.evaluate(() => { const a = document.querySelector('#esci-giro'); a?.click(); });
  await p.waitForSelector('#vista-esame:not([hidden]) h1', { timeout: 20000 }); await p.waitForTimeout(800);
  log('esito:', (await p.textContent('#esame-corpo')).slice(0, 600).replace(/\s+/g, ' '));
  await p.screenshot({ path: OUT + '3_esito.png', fullPage: true });
} catch (e) { log('ERRORE', e.message); }
finally { log('errori JS:', JSON.stringify(err.filter((x) => !/^console/.test(x)).slice(0, 20))); await browser.close(); sim.kill(); }
