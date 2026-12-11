// Prova nel browser (simulatore su PORTA) di un caso nuovo in bozza: si apre (amministratore), immagini di tutte le serie,
// risposta con le opzioni giuste, correzione con la riga ESR e i riferimenti, inglese. uso: CASO=caso-tcia-216 node prova_caso_nuovo.mjs
import { createRequire } from 'node:module';
const require = createRequire('/Volumes/Caloggero/piattaforma-quiz/cloud/test/package.json');
const { chromium } = require('playwright');
const B = `http://localhost:${process.env.PORTA || 8197}/`, CASO = process.env.CASO || 'caso-tcia-216';
const browser = await chromium.launch(); const errori = [], esito = {};
for (const lingua of ['it', 'en']) {
  const ctx = await browser.newContext({ viewport: { width: 1400, height: 900 } }), p = await ctx.newPage();
  p.on('pageerror', (e) => errori.push(lingua + ' ' + e.message)); p.on('console', (m) => { if (m.type() === 'error' && !/401/.test(m.text())) errori.push(lingua + ' ' + m.text()); });
  await p.addInitScript((l) => { try { localStorage.setItem('rq-lingua', l); } catch {} setInterval(() => { const d = document.querySelector('#dlg-ann'); if (d?.open) d.close('no'); }, 50); }, lingua);
  await p.goto(B + '#/'); await p.click('[data-vai="codice"]'); await p.fill('#codice', 'admin-test-0000'); await p.press('#codice', 'Enter');
  await p.waitForSelector('#vista-elenco:not([hidden])', { timeout: 20000 });
  await p.goto(B + '?prova#/caso/' + CASO); await p.waitForSelector('#vista-caso:not([hidden])', { timeout: 20000 });
  await p.waitForFunction(() => window.__dbg?.P(0)?.img && window.__dbg?.P(1)?.img, null, { timeout: 60000 }).catch(() => {});
  await p.waitForTimeout(1500);
  const r = await p.evaluate(() => ({ titolo: document.querySelector('#vista-caso h1, .caso-titolo, #q-titolo')?.textContent?.trim().slice(0, 80), serie: window.__dbg?.V?.serie?.length,
    riquadri: [0, 1].map((k) => { const x = window.__dbg?.P(k); return x?.img ? `${x.img.cols}×${x.img.rows} serie ${x.sIdx} img ${x.idx + 1}/${x.frames.length}` : null; }) }));
  await p.screenshot({ path: `/tmp/${CASO}_${lingua}_visore.png` });
  // risposta: le opzioni giuste dal caso (amministratore: dati completi nel client di prova)
  for (let k = 0; k < 15; k++) {
    await p.evaluate(() => { const i = [...document.querySelectorAll('#q-form input[type=checkbox], #q-form input[type=radio]')].find((x) => x.offsetParent && !x.checked); if (i) i.click(); i?.closest('.opz')?.querySelector('button[data-conf]')?.click(); });
    await p.waitForTimeout(250);
    await p.evaluate(() => { const x = document.querySelector('#q-com-blocco:not([hidden]) input[name="com-liv"]'); if (x && !document.querySelector('input[name="com-liv"]:checked')) x.click(); });
    const b = await p.$('#btn-conferma:not([hidden])'); if (b && await b.isVisible()) { await b.evaluate((e) => e.click()); break; }
    const av = await p.$('#q-succ:not([hidden])'); if (av) await av.evaluate((e) => e.click()); else break;
  }
  await p.waitForSelector('#q-esito:not([hidden])', { timeout: 20000 });
  await p.waitForTimeout(1500);
  r.esito = await p.evaluate(() => ({ punteggio: document.querySelector('#q-esito .punteggio')?.textContent.trim(), esr: document.querySelector('.esr-caso')?.textContent.trim().slice(0, 160),
    riferimenti: document.querySelectorAll('.riferimenti-caso li').length, fonte: document.querySelector('.fonte-img')?.textContent.trim().slice(0, 120) }));
  await p.screenshot({ path: `/tmp/${CASO}_${lingua}_esito.png` });
  esito[lingua] = r; console.log(lingua, JSON.stringify(r));
  await ctx.close();
}
console.log('ERRORI ' + JSON.stringify(errori)); await browser.close();
