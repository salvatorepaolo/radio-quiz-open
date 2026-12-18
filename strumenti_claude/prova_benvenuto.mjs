// prova_benvenuto.mjs (18/12/2026): pagina di benvenuto per ospite (profilo, primi casi gratis semplificati), nuovo iscritto
// e iscritto che torna; computer e telefono; schermate in ~/Documents/Caloggero/_prova_sirm/bv-*.png
import { spawn } from 'node:child_process'; import { createRequire } from 'node:module'; import os from 'node:os';
const T = '/Volumes/Caloggero/piattaforma-quiz/cloud/test/';
const { chromium } = createRequire(T + 'package.json')('playwright');
const PORTA = 23745, B = `http://localhost:${PORTA}`, OUT = os.homedir() + '/Documents/Caloggero/_prova_sirm';
const sim = spawn(process.execPath, [T + 'simulatore.mjs'], { env: { ...process.env, PORTA: String(PORTA), CASI: '/Volumes/Caloggero/piattaforma-quiz/casi-free' }, stdio: ['ignore', 'pipe', 'inherit'] });
await new Promise((ok) => sim.stdout.on('data', (d) => { if (/pronto/.test(d)) ok(); }));
const post = async (u, b) => fetch(B + u, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(b) });
let ok = 0, ko = 0; const err = [];
const esito = (c, t) => { console.log(`${c ? 'OK' : 'KO'}  ${t}`); c ? ok++ : ko++; };
const b = await chromium.launch({ headless: true, args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
const nuovaPagina = async (vp, mob) => { const ctx = await b.newContext({ viewport: vp, isMobile: mob, hasTouch: mob, locale: 'it-IT' }); const p = await ctx.newPage();
  p.on('pageerror', (e) => err.push(e.message)); await p.addInitScript(() => Object.defineProperty(navigator, 'webdriver', { get: () => false })); p.setDefaultTimeout(30000); return [ctx, p]; };
try {
for (const [nome, vp, mob] of [['pc', { width: 1440, height: 900 }, false], ['tel', { width: 390, height: 844 }, true]]) {
  // ospite: prima visita → benvenuto
  let [ctx, p] = await nuovaPagina(vp, mob);
  await p.goto(`${B}/`); await p.waitForSelector('#vista-benvenuto:not([hidden]) .bv'); await p.waitForTimeout(800);
  esito(true, `${nome} ospite: prima visita → ${await p.evaluate(() => location.hash)}`);
  await p.screenshot({ path: `${OUT}/bv-${nome}-ospite.png` });
  { const ar = await p.$$eval('#bv-aree .bv-scheda', (l) => l.map((x) => x.getAttribute('href'))); esito(ar.includes('#/screening') && ar.includes('#/vetrini') && ar.includes('#/errore'), `${nome} ospite: altre sezioni ${ar.join(' ')}`); }
  await p.click('[data-cat="studente"]'); await p.waitForTimeout(800);
  const primi = await p.$$eval('#bv-primi .bv-scheda', (l) => l.map((x) => x.getAttribute('href')));
  esito(primi.length >= 3, `${nome} ospite studente: primi casi ${primi.join(' ')}`);
  await p.screenshot({ path: `${OUT}/bv-${nome}-ospite-studente.png`, fullPage: true });
  await p.click('#bv-primi .bv-scheda >> nth=0'); await p.waitForSelector('#vista-caso:not([hidden])'); await p.waitForTimeout(4000);
  const sem = await p.evaluate(() => ({ sem: document.body.classList.contains('caso-semplice'), modo: !!document.querySelector('.q-modo:not([hidden])')?.offsetParent, opz: document.querySelectorAll('#q-form input').length }));
  esito(sem.sem && !sem.modo && sem.opz > 0, `${nome} primo caso da ospite semplificato ${JSON.stringify(sem)}`);
  await p.screenshot({ path: `${OUT}/bv-${nome}-caso-ospite.png` });
  esito(await p.$eval('#q-com-blocco', (e) => !e.hidden), `${nome}: comunicazione dell'esito visibile nel primo caso`);
  if (!mob) {
    await p.evaluate(() => { const i = document.querySelector('#q-form input'); i.checked = true; i.dispatchEvent(new Event('change', { bubbles: true })); });
    await p.$eval('#btn-conferma', (e) => e.click()); await p.waitForTimeout(800); await p.evaluate(() => { const b = document.querySelector('#btn-conferma'); if (b.dataset.stato !== 'fatto') b.click(); }); await p.waitForTimeout(2500);
    const e = await p.evaluate(() => ({ esito: !document.querySelector('#q-esito').hidden, voto: document.querySelector('#q-esito .esito-riga, #q-esito .esito-testa')?.innerText?.slice(0, 80), rif: /letteratura|Riferimenti|Linee guida|doi/i.test(document.querySelector('#q-esito').innerText), riprova: !document.querySelector('#btn-conferma').hidden }));
    esito(e.esito && !e.riprova, `${nome} ospite: voto subito ${JSON.stringify(e)}`);
    await p.screenshot({ path: `${OUT}/bv-${nome}-esito-ospite.png` });
  }
  await ctx.close();
  // nuovo iscritto: conferma → benvenuto
  const email = `bv-${nome}@esempio.test`;
  await post('/api/iscrizione', { nome: 'Giulia Rossi', email, password: 'Radiologia2026!', privacy: true, maggiorenne: true, categoria: 'specializzando' });
  const m = (await (await fetch(B + '/__posta')).json()).filter((x) => x.a === email).pop();
  const codice = (m?.testo || '').match(/#\/conferma\/([A-Za-z0-9_-]+\.[A-Za-z0-9_-]+)/)?.[1];
  [ctx, p] = await nuovaPagina(vp, mob);
  await p.goto(`${B}/#/conferma/${codice}`); await p.waitForSelector('#vista-benvenuto:not([hidden]) .bv', { timeout: 40000 }); await p.waitForTimeout(1500);
  const sez = await p.$$eval('.bv-sez h2', (l) => l.map((x) => x.textContent.trim().slice(0, 30)));
  esito(sez.length >= 4, `${nome} nuovo iscritto → benvenuto: ${sez.join(' | ')}`);
  { const ar = await p.$$eval('#bv-aree .bv-scheda', (l) => l.map((x) => x.getAttribute('href'))); esito(ar.includes('#/screening') && ar.includes('#/errore'), `${nome} iscritto: altre sezioni ${ar.join(' ')}`); }
  await p.screenshot({ path: `${OUT}/bv-${nome}-iscritto.png` }); await p.screenshot({ path: `${OUT}/bv-${nome}-iscritto-tutta.png`, fullPage: true });
  await p.click('#bv-primi .bv-scheda >> nth=0'); await p.waitForSelector('#vista-caso:not([hidden])'); await p.waitForTimeout(4000);
  esito(await p.evaluate(() => document.body.classList.contains('caso-semplice')), `${nome} iscritto: primo caso semplificato`);
  await p.evaluate(() => { const i = document.querySelector('#q-form input'); i.checked = true; i.dispatchEvent(new Event('change', { bubbles: true })); });
  await p.$eval('#btn-conferma', (e) => e.click()); await p.waitForTimeout(800); await p.evaluate(() => { const b = document.querySelector('#btn-conferma'); if (b.dataset.stato !== 'fatto') b.click(); }); await p.waitForTimeout(2500);
  await p.goto(`${B}/#/benvenuto`); await p.waitForSelector('#vista-benvenuto:not([hidden]) .bv'); await p.waitForTimeout(1500);
  esito(await p.$('.bv-continua') !== null, `${nome} iscritto che torna: ${await p.$eval('.bv-testa h1', (e) => e.textContent)} · «Continua» presente`);
  await p.screenshot({ path: `${OUT}/bv-${nome}-ritorno.png` });
  await ctx.close();
}
} catch (e) { esito(false, 'errore: ' + e.message.split('\n')[0]); }
esito(!err.length, `nessun errore JS ${err.join(' | ')}`);
console.log(`\n${ok} OK, ${ko} KO`);
await b.close(); sim.kill(); process.exit(ko ? 1 : 0);
