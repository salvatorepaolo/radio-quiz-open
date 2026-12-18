// prova_anteprima.mjs (17/12/2026): «▶ Anteprima» dalla gestione dei casi (amministratore): il caso come lo vede uno
// studente online (fascia gialla, scelta della modalità come al primo caso, correzione), nulla salvato, «Esci» torna indietro.
import { spawn } from 'node:child_process'; import { createRequire } from 'node:module'; import fs from 'node:fs'; import os from 'node:os';
const T = '/Volumes/Caloggero/piattaforma-quiz/cloud/test/';
const { chromium } = createRequire(T + 'package.json')('playwright');
const PORTA = 23713, B = `http://localhost:${PORTA}`, OUT = os.homedir() + '/Documents/Caloggero/_prova_modi';
fs.mkdirSync(OUT, { recursive: true });
const sim = spawn(process.execPath, [T + 'simulatore.mjs'], { env: { ...process.env, PORTA: String(PORTA), CASI: '/Volumes/Caloggero/piattaforma-quiz/casi-free' }, stdio: ['ignore', 'pipe', 'inherit'] });
await new Promise((ok) => sim.stdout.on('data', (d) => { if (/pronto/.test(d)) ok(); }));
const ca = (await fetch(B + '/api/accesso', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ codice: 'admin-test-0000' }) })).headers.get('set-cookie').split(';')[0];
let ok = 0, ko = 0; const err = [];
const esito = (c, t) => { console.log(`${c ? 'OK' : 'KO'}  ${t}`); c ? ok++ : ko++; };
const b = await chromium.launch({ channel: 'chrome' });
const ctx = await b.newContext({ viewport: { width: 1280, height: 900 }, locale: 'it-IT' });
const [n, v] = ca.split('='); await ctx.addCookies([{ name: n, value: v, url: B }]);
const p = await ctx.newPage(); p.on('pageerror', (e) => err.push(e.message));
await p.goto(B + '/?prova=1#/gestione-casi'); await p.waitForSelector('a[href^="#/anteprima/"]', { timeout: 30000 });
esito(true, 'Gestione dei casi: pulsante «Anteprima» presente');
await p.goto(B + '/?prova=1#/anteprima/caso-tcia-228'); await p.waitForSelector('#vista-caso:not([hidden]) #canvas', { timeout: 30000 }); await p.waitForTimeout(2500);
const s = await p.evaluate(() => ({ fascia: !!document.querySelector('#fascia-anteprima:not([hidden])'), cls: document.body.classList.contains('anteprima'),
  scelta: !!document.querySelector('.q-modo:not([hidden])'), editor: (() => { const e = document.querySelector('#btn-editor'); return !!e && !!e.offsetParent; })(), hash: location.hash }));
esito(s.fascia && s.cls && s.scelta && !s.editor && s.hash === '#/caso/caso-tcia-228', `anteprima: fascia, scelta della modalità, senza comandi da autore (${JSON.stringify(s)})`);
await p.screenshot({ path: `${OUT}/a_anteprima.png` });
await p.evaluate(() => { const x = document.querySelector('#q-form input'); x.checked = true; x.dispatchEvent(new Event('change', { bubbles: true })); });
for (let k = 0; k < 3 && !(await p.isVisible('#q-esito .esito-testa')); k++) { await p.evaluate(() => document.querySelector('#btn-conferma').click()); await p.waitForTimeout(1300); }
const dbg = await p.evaluate(() => ({ esito: document.querySelector('#q-esito')?.textContent.slice(0, 200), com: document.querySelector('#com-stato')?.textContent, btn: document.querySelector('#btn-conferma')?.textContent, modo: document.querySelector('.q-modo button.on')?.dataset.modo }));
esito(await p.isVisible('#q-esito .esito-testa'), `correzione mostrata ${JSON.stringify(dbg)}`);
const tot = (await (await fetch(B + '/api/formazione?categoria=', { headers: { cookie: ca } })).json()).totale.tentativi;
esito(tot === 0, `nessuna risposta salvata (${tot})`);
await p.click('#esci-anteprima'); await p.waitForTimeout(1500);
esito(!(await p.evaluate(() => document.body.classList.contains('anteprima'))), `uscita dall'anteprima (${await p.evaluate(() => location.hash)})`);
esito(!err.length, `nessun errore JS ${err.join(' | ')}`);
console.log(`\n${ok} OK, ${ko} KO`);
await b.close(); sim.kill(); process.exit(ko ? 1 : 0);
