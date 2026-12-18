// Prova nel browser (simulatore su PORTA) del pulsante «Albero coronarico con IA» su una TC del sito: la rete parte
// nei processi WebAssembly e il risultato diventa un volume modificabile. Uso: PORTA=8197 CASO=caso-tcia-118 node prova_browser_ia.mjs
import { createRequire } from 'node:module';
const require = createRequire('/Volumes/Caloggero/piattaforma-quiz/cloud/test/package.json');
const { chromium } = require('playwright');
const B = `http://localhost:${process.env.PORTA || 8197}/?prova`, CASO = process.env.CASO || 'caso-tcia-118';
const browser = await chromium.launch(), p = await (await browser.newContext({ viewport: { width: 1400, height: 900 } })).newPage(), errori = [];
p.on('pageerror', (e) => errori.push(e.message)); p.on('console', (m) => { if (m.type() === 'error') errori.push('console: ' + m.text()); });
await p.goto(B + '#/'); await p.click('[data-vai="codice"]'); await p.fill('#codice', 'admin-test-0000'); await p.press('#codice', 'Enter');
await p.waitForSelector('#vista-elenco:not([hidden])', { timeout: 20000 });
await p.goto(B + '#/caso/' + CASO); await p.waitForFunction(() => window.__dbg?.P(0)?.img, null, { timeout: 60000 });
const serie = await p.evaluate(() => window.__dbg.V.serie.map((s, i) => [i, s.descrizione, s.files.length]));
console.log(serie);
const si = serie.filter((s) => s[2] >= 60).sort((a, b) => b[2] - a[2])[0][0];
await p.evaluate(async (i) => { const d = window.__dbg; await d.selezionaSerie(i, d.V.attivo, { idx: 50 }); d.V.volumi.length = 0; }, si);
await p.waitForTimeout(1500);
const t0 = Date.now();
await p.evaluate(() => document.querySelector('#btn-coronarie-ia').click());
await p.waitForFunction(() => window.__dbg.V.volumi.some((v) => v.ia) || /non riuscito|non ha trovato/.test(document.body.innerText), null, { timeout: 600000, polling: 2000 });
const r = await p.evaluate(() => { const v = window.__dbg.V.volumi.find((x) => x.ia); return v ? { vol: v.vol, fette: v.maschere.size } : document.querySelector('.avviso-breve, #avviso-breve')?.textContent || 'nessun volume'; });
console.log('ESITO', JSON.stringify(r), ((Date.now() - t0) / 1000).toFixed(0), 's', 'errori', JSON.stringify(errori));
await browser.close();
