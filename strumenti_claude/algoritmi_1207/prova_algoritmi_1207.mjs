// Prova nel browser (Chromium, simulatore già avviato su PORTA) degli algoritmi del 7/12:
//  1. caso 110 (TC torace T0/T1): Confronta fino a 4 → precedente ricostruito; interpolazione cubica (Keys poi B-spline);
//     coregistrazione deformabile 〰; nessun errore JavaScript.
//  2. caso 068 (TC addome arteriosa): MPR, Segmenta → reni e fegato con il contorno attivo (level set).
// uso: PORTA=8197 node prova_algoritmi_1207.mjs
import { createRequire } from 'node:module';
const require = createRequire('/Volumes/Caloggero/piattaforma-quiz/cloud/test/package.json');
const { chromium } = require('playwright');
const B = `http://localhost:${process.env.PORTA || 8197}/?prova`;
const log = (...a) => console.log(new Date().toISOString().slice(11, 19), ...a);
const browser = await chromium.launch({ args: ['--enable-unsafe-swiftshader'] });
const ctx = await browser.newContext({ locale: 'it-IT', viewport: { width: 1500, height: 950 } });
const p = await ctx.newPage(), errori = [];
p.on('pageerror', (e) => errori.push(e.message));
p.on('console', (m) => { if (m.type() === 'error') errori.push('console: ' + m.text() + ' ' + (m.location()?.url || '')); });
p.on('response', (r) => { if (r.status() >= 400) errori.push(r.status() + ' ' + r.url()); });
await p.addInitScript(() => { try { localStorage.setItem('rq-preferenze', JSON.stringify({ interp: 'cubica' })); } catch {} setInterval(() => { const d = document.querySelector('#dlg-ann'); if (d?.open) d.close('no'); }, 50); });
await p.goto(B + '#/'); await p.waitForSelector('[data-vai="codice"]', { timeout: 20000 });
await p.click('[data-vai="codice"]'); await p.fill('#codice', 'admin-test-0000'); await p.press('#codice', 'Enter');
await p.waitForSelector('#vista-elenco:not([hidden])', { timeout: 20000 });
const esito = {};
try {
  // ---- 1. confronto, cubica, deformabile
  if (process.env.SOLO !== 'seg') {
  await p.goto(B + '#/caso/caso-tcia-110'); await p.waitForSelector('#vista-caso:not([hidden])', { timeout: 20000 });
  await p.waitForFunction(() => window.__dbg?.P(0)?.img, null, { timeout: 60000 });
  log('caso 110 aperto');
  await p.click('#btn-confronta-tutti');
  await p.waitForFunction(() => window.__dbg?.P(1)?.piano === 'riallineato' && window.__dbg.P(1).img, null, { timeout: 170000 });
  esito.riallineato = await p.evaluate(() => ({ interp: window.__dbg.P(1).img.interpolazione, def: window.__dbg.P(1).img.deformabile }));
  log('precedente ricostruito', esito.riallineato);
  await p.waitForFunction(() => window.__dbg.P(1).img?.interpolazione === 'cubica', null, { timeout: 120000 }).catch(() => {});
  esito.cubica = await p.evaluate(() => window.__dbg.P(1).img?.interpolazione);
  log('interpolazione dopo i coefficienti:', esito.cubica);
  const t0 = Date.now();
  await p.click('#btn-deforma');
  await p.waitForFunction(() => document.querySelector('#btn-deforma').classList.contains('on') || /non riuscita/.test(document.querySelector('.avviso-breve')?.textContent || ''), null, { timeout: 600000 });
  esito.deformabile = await p.evaluate(() => ({ on: document.querySelector('#btn-deforma').classList.contains('on'), avviso: document.querySelector('.avviso-breve')?.textContent, def: window.__dbg.P(1).img?.deformabile }));
  esito.deformabile.secondi = Math.round((Date.now() - t0) / 1000);
  log('deformabile', esito.deformabile);
  await p.screenshot({ path: '/tmp/prova1207_confronto.png' });
  }
  // ---- 2. segmentazione con contorno attivo
  await p.goto(B + '#/caso/caso-tcia-068'); await p.waitForSelector('#vista-caso:not([hidden])', { timeout: 20000 });
  await p.waitForFunction(() => window.__dbg?.P(0)?.img, null, { timeout: 60000 });
  await p.evaluate(() => window.__dbg.selezionaSerie(0)); await p.waitForTimeout(1500);
  await p.click('#modo-mpr');
  await p.waitForFunction(() => window.__dbg?.MPR?.attivo && window.__dbg.MPR.modulo?.segmenta && document.querySelectorAll('#mpr canvas').length >= 3, null, { timeout: 170000 });
  await p.waitForSelector('#mpr-preset optgroup option', { state: 'attached', timeout: 170000 });
  await p.waitForFunction(() => document.querySelector('#mpr-stato').hidden, null, { timeout: 170000 }); await p.waitForTimeout(1000);
  log('MPR pronto');
  for (const t of ['reni', 'fegato']) {
    const t1 = Date.now(); const r = await p.evaluate((t) => window.__dbg.MPR.modulo.segmenta(t), t);
    esito[t] = { ok: r.ok, volume: Math.round(r.volume || 0), levelSet: r.levelSet, motivo: r.motivo, ms: Date.now() - t1 };
    log(t, esito[t]);
  }
  await p.screenshot({ path: '/tmp/prova1207_seg.png' });
} catch (e) { esito.errore = e.message; log('ERRORE', e.message); await p.screenshot({ path: '/tmp/prova1207_errore.png' }).catch(() => {}); }
esito.erroriJS = errori;
console.log('ESITO ' + JSON.stringify(esito));
await browser.close();
