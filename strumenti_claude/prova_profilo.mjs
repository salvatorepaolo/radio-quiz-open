// prova_profilo.mjs (18/12/2026): scheda del profilo con i dati, foto caricata (ridotta) e avatar a emoji; tondo in alto.
import { spawn } from 'node:child_process'; import { createRequire } from 'node:module'; import os from 'node:os';
const T = '/Volumes/Caloggero/piattaforma-quiz/cloud/test/';
const { chromium } = createRequire(T + 'package.json')('playwright');
const PORTA = 23748, B = `http://localhost:${PORTA}`, OUT = os.homedir() + '/Documents/Caloggero/_prova_sirm';
const sim = spawn(process.execPath, [T + 'simulatore.mjs'], { env: { ...process.env, PORTA: String(PORTA) }, stdio: ['ignore', 'pipe', 'inherit'] });
await new Promise((ok) => sim.stdout.on('data', (d) => { if (/pronto/.test(d)) ok(); }));
const post = async (u, b) => fetch(B + u, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(b) });
let ok = 0, ko = 0; const err = []; const esito = (c, t) => { console.log(`${c ? 'OK' : 'KO'}  ${t}`); c ? ok++ : ko++; };
const email = 'profilo@esempio.test';
await post('/api/iscrizione', { nome: 'Giulia Rossi', email, password: 'Radiologia2026!', privacy: true, maggiorenne: true, categoria: 'specializzando' });
const m = (await (await fetch(B + '/__posta')).json()).filter((x) => x.a === email).pop();
const codice = (m?.testo || '').match(/#\/conferma\/([A-Za-z0-9_-]+\.[A-Za-z0-9_-]+)/)?.[1];
const b = await chromium.launch({ headless: true });
for (const [nome, vp, mob] of [['pc', { width: 1280, height: 900 }, false], ['tel', { width: 390, height: 844 }, true]]) {
  const ctx = await b.newContext({ viewport: vp, isMobile: mob, hasTouch: mob, locale: 'it-IT' }); const p = await ctx.newPage();
  p.on('pageerror', (e) => err.push(e.message)); p.setDefaultTimeout(30000); await p.addInitScript(() => Object.defineProperty(navigator, 'webdriver', { get: () => false }));
  if (nome === 'pc') { await p.goto(`${B}/#/conferma/${codice}`); await p.waitForTimeout(4000); }
  else { const ck = (await post('/api/accesso', { email, password: 'Radiologia2026!' })).headers.get('set-cookie').split(';')[0]; const [n, v] = ck.split('='); await ctx.addCookies([{ name: n, value: v, url: B }]); }
  await p.goto(`${B}/#/profilo`); await p.waitForTimeout(3000); console.log(nome, await p.evaluate(() => [location.hash, [...document.querySelectorAll('main')].filter((x) => !x.hidden).map((x) => x.id)])); await p.waitForSelector('#vista-profilo:not([hidden]) #pr-s-nome'); await p.waitForTimeout(1000);
  const s = await p.evaluate(() => ({ nome: document.querySelector('#pr-s-nome').textContent, dati: document.querySelector('#pr-s-lista').innerText.replace(/\s+/g, ' ') }));
  esito(s.nome === 'Giulia Rossi', `${nome}: scheda ${JSON.stringify(s)}`);
  if (nome === 'pc') {
    await p.setInputFiles('#pr-foto', '/Volumes/Caloggero/piattaforma-quiz/cloud/web/img/eroe/rm-lobi.jpg'); await p.waitForTimeout(2500);
    const f = await p.evaluate(() => ({ img: !!document.querySelector('#pr-avatar img'), msg: document.querySelector('#pr-avatar-msg').textContent, testa: document.querySelector('#chi').classList.contains('con-foto') }));
    esito(f.img && f.testa, `foto caricata ${JSON.stringify(f)}`);
    await p.reload(); await p.waitForSelector('#vista-profilo:not([hidden]) #pr-avatar img', { timeout: 15000 }).catch(() => {});
    esito(!!(await p.$('#pr-avatar img')), 'la foto resta dopo aver ricaricato');
    await p.screenshot({ path: `${OUT}/profilo-pc-foto.png` });
    await p.click('#pr-avatar-scegli'); await p.click('.pr-av-opz >> nth=1'); await p.waitForTimeout(1500);
    esito(!!(await p.$('#pr-avatar .pr-av-emoji')), 'avatar a emoji scelto');
  }
  await p.screenshot({ path: `${OUT}/profilo-${nome}.png`, fullPage: false });
  await ctx.close();
}
esito(!err.length, 'nessun errore JS ' + err.join(' | '));
console.log(`\n${ok} OK, ${ko} KO`); await b.close(); sim.kill(); process.exit(0);
