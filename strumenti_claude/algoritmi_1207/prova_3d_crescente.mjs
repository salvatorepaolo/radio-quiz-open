// Prova nel browser (simulatore su PORTA) del volume a risoluzione crescente (10/12): caso con una serie lunga.
// Tempi: anteprima visibile, volume intero; un preset 3D scelto durante l'anteprima resta dopo la sostituzione; una
// segmentazione chiesta durante l'anteprima aspetta il volume intero; viste non nere; nessun errore JavaScript.
// uso: PORTA=8197 CASO=caso-tcia-118 LAT=0 node prova_3d_crescente.mjs
import { createRequire } from 'node:module';
const require = createRequire('/Volumes/Caloggero/piattaforma-quiz/cloud/test/package.json');
const { chromium } = require('playwright');
const B = `http://localhost:${process.env.PORTA || 8197}/?prova`, CASO = process.env.CASO || 'caso-tcia-118';
const log = (...a) => console.log(new Date().toISOString().slice(11, 19), ...a);
const browser = await chromium.launch({ args: ['--enable-unsafe-swiftshader'] });
const ctx = await browser.newContext({ locale: 'it-IT', viewport: { width: 1500, height: 950 } });
const p = await ctx.newPage(), errori = [];
p.on('pageerror', (e) => errori.push(e.message));
p.on('console', (m) => { if (m.type() === 'error') errori.push('console: ' + m.text()); });
if (+process.env.LAT) { const cdp = await ctx.newCDPSession(p); await cdp.send('Network.enable'); await cdp.send('Network.emulateNetworkConditions', { offline: false, latency: +process.env.LAT, downloadThroughput: (+process.env.MBIT || 40) * 125000, uploadThroughput: 1250000 }); await cdp.send('Network.setCacheDisabled', { cacheDisabled: true }); }
await p.addInitScript(() => { setInterval(() => { const d = document.querySelector('#dlg-ann'); if (d?.open) d.close('no'); }, 50); });
await p.goto(B + '#/'); await p.click('[data-vai="codice"]'); await p.fill('#codice', 'admin-test-0000'); await p.press('#codice', 'Enter');
await p.waitForSelector('#vista-elenco:not([hidden])', { timeout: 20000 });
const luce = (sel) => p.evaluate((sel) => { const c = [...document.querySelectorAll(sel + ' canvas')].find((x) => x.width > 50); if (!c) return -1; const t = document.createElement('canvas'); t.width = t.height = 48; const g = t.getContext('2d'); g.drawImage(c, 0, 0, 48, 48); const d = g.getImageData(0, 0, 48, 48).data; let s = 0; for (let i = 0; i < d.length; i += 4) s += d[i] + d[i + 1] + d[i + 2]; return Math.round(s / (48 * 48 * 3)); }, sel);
const esito = {};
try {
  await p.goto(B + '#/caso/' + CASO); await p.waitForSelector('#vista-caso:not([hidden])', { timeout: 20000 });
  await p.waitForFunction(() => window.__dbg?.P(0)?.img, null, { timeout: 60000 });
  const t0 = Date.now(); await p.click('#modo-mpr');
  await p.waitForFunction(() => window.__dbg?.MPR?.modulo?.inAnteprima?.() || (window.__dbg?.MPR?.attivo && document.querySelectorAll('#mpr canvas').length >= 3 && document.querySelector('#mpr-stato').hidden), null, { timeout: 170000 });
  esito.anteprima = { s: (Date.now() - t0) / 1000, attiva: await p.evaluate(() => window.__dbg.MPR.modulo.inAnteprima()), stato: await p.evaluate(() => document.querySelector('#mpr-stato').textContent) };
  await p.waitForTimeout(400); esito.anteprima.luceAssiale = await luce('#vp-assiale');
  log('anteprima', JSON.stringify(esito.anteprima));
  // durante l'anteprima: un preset 3D e una segmentazione (deve aspettare il volume intero)
  await p.evaluate(() => { const s = document.querySelector('#mpr-preset'); const o = [...s.options].find((x) => x.value !== 'mpr'); s.value = o.value; s.dispatchEvent(new Event('change')); });
  const tSeg = Date.now();
  const seg = p.evaluate(async () => { const r = await window.__dbg.MPR.modulo.segmenta('reni'); return { ok: r.ok, volume: Math.round(r.volume || 0), motivo: r.motivo, anteprimaAlTermine: window.__dbg.MPR.modulo.inAnteprima() }; });
  await p.waitForFunction(() => !window.__dbg.MPR.modulo.inAnteprima(), null, { timeout: 170000 });
  esito.intero = { s: (Date.now() - t0) / 1000 };
  await p.waitForTimeout(1500);
  esito.intero.luceAssiale = await luce('#vp-assiale'); esito.intero.luce3D = await luce('#vp-3d'); esito.intero.info = await p.evaluate(() => document.querySelector('#mpr-info').textContent);
  log('intero', JSON.stringify(esito.intero));
  esito.segmenta = { ...(await seg), s: (Date.now() - tSeg) / 1000 };
  log('segmenta durante l\'anteprima', JSON.stringify(esito.segmenta));
  esito.segmentaDopo = await p.evaluate(async () => { const r = await window.__dbg.MPR.modulo.segmenta('reni'); return { ok: r.ok, volume: Math.round(r.volume || 0), componenti: r.componenti ?? r.n ?? null, levelSet: r.levelSet }; });
  log('segmenta sul volume intero', JSON.stringify(esito.segmentaDopo));
  await p.screenshot({ path: '/tmp/prova_3d_crescente.png' });
} catch (e) { esito.errore = e.message; log('ERRORE', e.message); await p.screenshot({ path: '/tmp/prova_3d_errore.png' }).catch(() => {}); }
esito.erroriJS = errori.filter((x) => !/401/.test(x));
console.log('ESITO ' + JSON.stringify(esito));
await browser.close();
