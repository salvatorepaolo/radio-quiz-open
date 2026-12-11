// Tempi di ogni richiesta dal clic sul pulsante del vetrino del caso 003 (sito vero).
import fs from 'node:fs';
import { createRequire } from 'node:module';
const require = createRequire('/Volumes/Caloggero/piattaforma-quiz/cloud/test/package.json');
const { chromium } = require('playwright');
const B = process.env.B || 'https://radio-quiz.it';
const seg = fs.readFileSync('/Volumes/Caloggero/piattaforma-quiz/cloud/.segreti', 'utf8');
const codice = process.env.CODICE || (seg.match(/^CODICE_AMMINISTRATORE="(.*)"/m) || [])[1];
const b = await chromium.launch(), ctx = await b.newContext({ locale: 'it-IT', viewport: { width: 1400, height: 900 } }), p = await ctx.newPage();
let t0 = 0; const righe = [];
const cdp = await ctx.newCDPSession(p); await cdp.send('Network.enable');
if (process.env.LAT) await cdp.send('Network.emulateNetworkConditions', { offline: false, latency: +process.env.LAT, downloadThroughput: (+process.env.MBIT || 40) * 125000, uploadThroughput: 1250000 });
const inizio = new Map();
cdp.on('Network.requestWillBeSent', (e) => { inizio.set(e.requestId, { url: e.request.url, t: Date.now(), metodo: e.request.method, range: e.request.headers.Range || e.request.headers.range || '' }); });
cdp.on('Network.loadingFinished', (e) => { const r = inizio.get(e.requestId); if (r && t0) righe.push(`${((r.t - t0) / 1000).toFixed(2)}→${((Date.now() - t0) / 1000).toFixed(2)} s ${(e.encodedDataLength / 1024).toFixed(0)} kB ${r.metodo} ${r.url.replace(B, '').slice(0, 110)} ${r.range}`); });
cdp.on('Network.loadingFailed', (e) => { const r = inizio.get(e.requestId); if (r && t0) righe.push(`${((r.t - t0) / 1000).toFixed(2)} FALLITA ${e.errorText} ${r.url.slice(0, 110)}`); });
p.on('console', (m) => { if (t0) righe.push(`${((Date.now() - t0) / 1000).toFixed(2)} console.${m.type()} ${m.text().slice(0, 150)}`); });
const colore = () => p.evaluate(() => { for (const c of document.querySelectorAll('#vista-vetrino canvas')) { if (!c.width || !c.offsetWidth) continue; try { const t = document.createElement('canvas'); t.width = 64; t.height = 64; const g = t.getContext('2d'); g.drawImage(c, 0, 0, 64, 64); const d = g.getImageData(0, 0, 64, 64).data; let n = 0; for (let i = 0; i < d.length; i += 4) if (Math.max(d[i], d[i + 1], d[i + 2]) - Math.min(d[i], d[i + 1], d[i + 2]) > 30) n++; if (n) return n / 4096; } catch (e) { return -1; } } return 0; });
await p.goto(B + '#/'); await p.click('[data-vai="codice"]'); await p.fill('#codice', codice); await p.press('#codice', 'Enter');
await p.waitForSelector('#vista-elenco:not([hidden])', { timeout: 30000 });
await p.goto(B + '#/caso/caso-tcia-003');
const btn = await p.waitForSelector('#btn-vetrini:not([hidden])', { timeout: 30000 });
await p.waitForTimeout(3000);
if (process.env.SOPRA) { await btn.hover(); await p.waitForTimeout(+process.env.SOPRA); }
t0 = Date.now(); await btn.click();
let pronto = 0;
for (let k = 0; k < 60 && !pronto; k++) { await p.waitForTimeout(500); if (await colore() > 0.02) pronto = (Date.now() - t0) / 1000; }
righe.push(`TESSUTO VISIBILE a ${pronto} s`);
console.log(righe.join('\n'));
await b.close();
