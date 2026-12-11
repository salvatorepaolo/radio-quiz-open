// Prova nel browser (simulatore su PORTA) del certificato del curriculum ESR (10/12): con i progressi «tutti i casi
// superati» (risposta del server simulata) il Programma mostra il pulsante; il certificato si apre e si salva in PDF.
// Senza progressi: il pulsante non c'è e c'è il conteggio dei capitoli. Esce /tmp/certificato_esr.pdf e .png
import { createRequire } from 'node:module';
const require = createRequire('/Volumes/Caloggero/piattaforma-quiz/cloud/test/package.json');
const { chromium } = require('playwright');
const B = `http://localhost:${process.env.PORTA || 8197}/`;
const browser = await chromium.launch();
const errori = [], esito = {};
for (const tutto of [false, true]) {
  const ctx = await browser.newContext({ locale: 'it-IT', viewport: { width: 1200, height: 900 } }), p = await ctx.newPage();
  p.on('pageerror', (e) => errori.push(e.message));
  if (tutto) await p.route('**/api/io/progressi', async (r) => { const res = await r.fetch(); const g = await res.json();
    const el = await (await r.fetch({ url: B + 'api/casi' }).catch(() => null))?.json?.().catch(() => null);
    const ids = JSON.parse(require('node:fs').readFileSync('/tmp/ids_casi.json', 'utf8'));
    g.casi = Object.fromEntries(ids.map((id) => [id, 100])); g.nome = 'Maria Rossi'; g.storico = ids.map((id, i) => ({ caso: id, punteggio: 100, data: '2026-12-' + String(1 + (i % 9)).padStart(2, '0') + ' 10:00' }));
    await r.fulfill({ response: res, json: g }); });
  await p.addInitScript(() => { try { localStorage.setItem('rq-lingua', 'it'); } catch {} });
  await p.goto(B + '#/'); await p.click('[data-vai="codice"]'); await p.fill('#codice', 'admin-test-0000'); await p.press('#codice', 'Enter');
  await p.waitForSelector('#vista-elenco:not([hidden])', { timeout: 20000 });
  await p.goto(B + '#/programma'); await p.waitForSelector('.prg-esr-cap', { timeout: 20000 }); await p.waitForTimeout(800);
  const r = { riga: await p.evaluate(() => document.querySelector('.prg-esr-cert')?.textContent.trim()), pulsante: !!(await p.$('[data-cert-esr]')) };
  if (tutto && r.pulsante) {
    const [w] = await Promise.all([ctx.waitForEvent('page'), p.click('[data-cert-esr]')]);
    await w.waitForLoadState(); await w.waitForTimeout(500);
    r.certificato = await w.evaluate(() => document.querySelector('.att')?.innerText.slice(0, 400));
    r.righe = await w.evaluate(() => document.querySelectorAll('.att tbody tr').length);
    await w.emulateMedia({ media: 'print' });
    await w.pdf({ path: '/Volumes/Caloggero/_tmp_schermate/certificato_esr.pdf', format: 'A4', printBackground: true });
    await w.screenshot({ path: '/Volumes/Caloggero/_tmp_schermate/certificato_esr.png', fullPage: true });
  }
  esito[tutto ? 'completo' : 'vuoto'] = r; await ctx.close();
}
console.log(JSON.stringify(esito, null, 1)); console.log('ERRORI ' + JSON.stringify(errori));
await browser.close();
