// prova_esami.mjs (4/12/2026): esame simulato dopo lo spostamento in esami.js. Inizia un esame di 3 casi, risponde al
// primo, ricarica la pagina a metà (modulo non ancora scaricato: ingressi da rimando), risponde agli altri, esito.
import { spawn } from 'node:child_process'; import { createRequire } from 'node:module';
const T = '/Volumes/Caloggero/piattaforma-quiz/cloud/test/', CASI = '/Volumes/Caloggero/piattaforma-quiz/casi-free';
const { chromium } = createRequire(T + 'package.json')('playwright');
const PORTA = 24700 + Math.floor(Math.random() * 90), B = `http://localhost:${PORTA}/?prova`;
const sim = spawn(process.execPath, [T + 'simulatore.mjs'], { env: { ...process.env, PORTA: String(PORTA), CASI }, stdio: ['ignore', 'pipe', 'inherit'] });
await new Promise((r) => sim.stdout.on('data', (d) => { if (/pronto/.test(d)) r(); }));
const b = await chromium.launch(), err = [];
const rispondi = async (p) => {
  await p.waitForSelector('#vista-caso:not([hidden])', { timeout: 20000 }); await p.waitForTimeout(1500);
  for (let k = 0; k < 15; k++) {
    await p.evaluate(() => { const i = [...document.querySelectorAll('#q-form input[type=checkbox], #q-form input[type=radio]')].find((x) => x.offsetParent); if (i && !i.checked) i.click(); i?.closest('.opz')?.querySelector('button[data-conf]')?.click(); });
    await p.waitForTimeout(250);
    await p.evaluate(() => { const r = document.querySelector('#q-com-blocco:not([hidden]) input[name="com-liv"]'); if (r && !document.querySelector('input[name="com-liv"]:checked')) r.click(); });
    const bt = await p.$('#btn-conferma:not([hidden])'); if (bt && await bt.isVisible()) { await bt.evaluate((e) => e.click()); return; }
    const av = await p.$('#q-succ:not([hidden])'); if (av) await av.evaluate((e) => e.click()); else return;
    await p.waitForTimeout(200);
  }
};
try {
  const p = await (await b.newContext({ viewport: { width: 1300, height: 900 }, locale: 'it-IT' })).newPage();
  p.on('pageerror', (e) => err.push(e.message)); p.on('dialog', (d) => d.accept());
  await p.goto(B + '#/'); await p.waitForSelector('[data-vai="codice"]'); await p.click('[data-vai="codice"]'); await p.fill('#codice', 'admin-test-0000'); await p.press('#codice', 'Enter');
  await p.waitForSelector('#vista-elenco:not([hidden])');
  const cod = await p.evaluate(async () => (await (await fetch('/api/account', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ nome: 'Studente Esame', ruolo: 'specializzando' }) })).json()).codice);
  const s = await (await b.newContext({ viewport: { width: 1300, height: 900 }, locale: 'it-IT' })).newPage();
  s.on('pageerror', (e) => err.push(e.message)); s.on('dialog', (d) => d.accept());
  await s.goto(B + '#/'); await s.waitForSelector('[data-vai="codice"]'); await s.click('[data-vai="codice"]'); await s.fill('#codice', cod); await s.press('#codice', 'Enter');
  await s.waitForTimeout(2500);
  await s.goto(B + '#/esame'); await s.waitForSelector('#es-n'); await s.fill('#es-n', '3').catch(() => {}); await s.evaluate(() => { const e = document.querySelector('#es-n'); if (e) { e.value = '3'; e.dispatchEvent(new Event('input', { bubbles: true })); e.dispatchEvent(new Event('change', { bubbles: true })); } });
  await s.click('#es-via'); await s.waitForTimeout(2500);
  console.log('inizio:', s.url().split('#')[1], '·', (await s.textContent('#q-casuale').catch(() => '')).replace(/\s+/g, ' ').slice(0, 90));
  await rispondi(s); await s.waitForTimeout(2500);
  console.log('dopo il 1°:', s.url().split('#')[1]);
  await s.reload(); await s.waitForTimeout(4000);
  console.log('dopo la ricarica:', s.url().split('#')[1], '·', (await s.textContent('#q-casuale').catch(() => '')).replace(/\s+/g, ' ').slice(0, 90));
  for (let i = 0; i < 4 && !s.url().includes('#/esame/esito'); i++) { await rispondi(s); await s.waitForTimeout(2500); console.log('  →', s.url().split('#')[1]); }
  const esito = await s.textContent('#esame-corpo').catch(() => '');
  console.log('esito:', esito.replace(/\s+/g, ' ').slice(0, 160));
  console.log(err.length ? 'ERRORI ' + err.join(' | ') : 'nessun errore nella pagina');
} catch (e) { console.log('INTERROTTO', e.message, err.join(' | ')); } finally { await b.close(); sim.kill(); }
