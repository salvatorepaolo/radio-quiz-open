// Prova nel browser (simulatore su PORTA) dei riferimenti ESR del 10/12: pagina iniziale, Guida, riga sotto il titolo prima
// della risposta (senza imaging oncologico e interventistica), voce in bibliografia dopo la risposta; italiano e inglese
import { createRequire } from 'node:module';
const require = createRequire('/Volumes/Caloggero/piattaforma-quiz/cloud/test/package.json');
const { chromium } = require('playwright');
const B = `http://localhost:${process.env.PORTA || 8197}/`;
const browser = await chromium.launch();
const errori = [];
for (const lingua of ['it', 'en']) {
  const ctx = await browser.newContext({ locale: lingua === 'it' ? 'it-IT' : 'en-GB', viewport: { width: 1300, height: 900 } }), p = await ctx.newPage();
  p.on('pageerror', (e) => errori.push(lingua + ' ' + e.message)); p.on('console', (m) => { if (m.type() === 'error' && !/401|404/.test(m.text())) errori.push(lingua + ' console: ' + m.text()); });
  await p.addInitScript((l) => { try { localStorage.setItem('rq-lingua', l); } catch {} }, lingua);
  await p.goto(B + '#/'); await p.waitForTimeout(1500);
  const r = {};
  r.home = await p.evaluate(() => [...document.querySelectorAll('.hv-griglia > div')].map((d) => d.textContent.trim()).find((t) => /ESR/.test(t)));
  await p.evaluate(() => [...document.querySelectorAll('.hv-griglia > div')].find((d) => /ESR/.test(d.textContent))?.scrollIntoView({ block: 'center' }));
  await p.screenshot({ path: `/tmp/esr2_home_${lingua}.png` });
  await p.click('[data-vai="codice"]'); await p.fill('#codice', 'admin-test-0000'); await p.press('#codice', 'Enter');
  await p.waitForSelector('#vista-elenco:not([hidden])', { timeout: 20000 });
  await p.goto(B + '#/aiuto'); await p.waitForTimeout(1500);
  r.guida = await p.evaluate(() => [...document.querySelectorAll('#vista-aiuto p, #vista-aiuto li')].map((x) => x.textContent).filter((t) => /ESR/.test(t)).map((t) => t.slice(-160)));
  for (const caso of ['caso-tcia-118', 'caso-tcia-217']) {
    await p.goto(B + '#/caso/' + caso); await p.waitForSelector('#vista-caso:not([hidden])', { timeout: 20000 });
    await p.waitForSelector('#q-esr:not([hidden])', { timeout: 8000 }).catch(() => {});
    r[caso] = { prima: await p.evaluate(() => { const e = document.querySelector('#q-esr'); return e.hidden ? '(nascosta)' : e.textContent.trim(); }) };
    if (caso === 'caso-tcia-118') await p.screenshot({ path: `/tmp/esr2_prima_${lingua}.png` });
    for (let k = 0; k < 15; k++) {
      await p.evaluate(() => { const i = [...document.querySelectorAll('#q-form input[type=checkbox], #q-form input[type=radio]')].find((x) => x.offsetParent); if (i && !i.checked) i.click(); i?.closest('.opz')?.querySelector('button[data-conf]')?.click(); });
      await p.waitForTimeout(300);
      await p.evaluate(() => { const x = document.querySelector('#q-com-blocco:not([hidden]) input[name="com-liv"]'); if (x && !document.querySelector('input[name="com-liv"]:checked')) x.click(); });
      const b = await p.$('#btn-conferma:not([hidden])'); if (b && await b.isVisible()) { await b.evaluate((e) => e.click()); break; }
      const av = await p.$('#q-succ:not([hidden])'); if (av) await av.evaluate((e) => e.click()); else break;
      await p.waitForTimeout(200);
    }
    await p.waitForSelector('#q-esito:not([hidden]) .riferimenti-caso', { timeout: 20000 }).catch(() => {});
    Object.assign(r[caso], await p.evaluate(() => ({ dopo: document.querySelector('#q-esito .esr-caso')?.textContent.trim(),
      bibliografia: [...document.querySelectorAll('.riferimenti-caso li')].map((li) => li.textContent).filter((t) => /Training Curriculum/.test(t)),
      link: document.querySelector('.riferimenti-caso a[href*="myesr.org"]')?.href,
      gruppo: [...document.querySelectorAll('.riferimenti-caso li')].find((li) => /Training Curriculum/.test(li.textContent))?.closest('ol')?.previousElementSibling?.textContent })));
    if (caso === 'caso-tcia-118') { await p.evaluate(() => document.querySelector('.riferimenti-caso a[href*="myesr.org"]')?.scrollIntoView({ block: 'center' })); await p.screenshot({ path: `/tmp/esr2_bibl_${lingua}.png` }); }
  }
  console.log(lingua, JSON.stringify(r, null, 1));
  await ctx.close();
}
console.log('ERRORI ' + JSON.stringify(errori));
await browser.close();
