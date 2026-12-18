// prova_caso_sirm.mjs (18/12/2026): un caso SIRM nuovo in anteprima dall'amministratore (CASO=caso-sirm-00N): immagini,
// domande, studio a tappe chiuso prima della risposta e aperto dopo; schermate in ~/Documents/Caloggero/_prova_sirm/
import { spawn } from 'node:child_process'; import { createRequire } from 'node:module'; import os from 'node:os';
const T = '/Volumes/Caloggero/piattaforma-quiz/cloud/test/';
const { chromium } = createRequire(T + 'package.json')('playwright');
const PORTA = 23747, B = `http://localhost:${PORTA}`, OUT = os.homedir() + '/Documents/Caloggero/_prova_sirm', ID = process.env.CASO;
const sim = spawn(process.execPath, [T + 'simulatore.mjs'], { env: { ...process.env, PORTA: String(PORTA), CASI: '/Volumes/Caloggero/piattaforma-quiz/casi-free' }, stdio: ['ignore', 'pipe', 'inherit'] });
await new Promise((ok) => sim.stdout.on('data', (d) => { if (/pronto/.test(d)) ok(); }));
const ca = (await fetch(B + '/api/accesso', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ codice: 'admin-test-0000' }) })).headers.get('set-cookie').split(';')[0];
let ok = 0, ko = 0; const err = []; const esito = (c, t) => { console.log(`${c ? 'OK' : 'KO'}  ${t}`); c ? ok++ : ko++; };
const b = await chromium.launch({ headless: true, args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
const ctx = await b.newContext({ viewport: { width: 1440, height: 900 }, locale: 'it-IT' }); const [n, v] = ca.split('='); await ctx.addCookies([{ name: n, value: v, url: B }]);
const p = await ctx.newPage(); p.on('pageerror', (e) => err.push(e.message)); p.setDefaultTimeout(40000);
try {
  await p.goto(`${B}/?prova=1#/anteprima/${ID}`); await p.waitForSelector('#vista-caso:not([hidden]) #canvas'); await p.waitForTimeout(5000);
  const s = await p.evaluate(() => ({ serie: [...document.querySelectorAll('#lista-serie .s')].map((x) => (x.disabled ? '🔒 ' : '') + (x.querySelector('.s-nome')?.textContent || '').slice(0, 50)), sez: [...document.querySelectorAll('#q-form .sezione legend, #q-passi button')].map((x) => x.textContent.trim().slice(0, 40)) }));
  esito(s.serie.length >= 1, `serie ${JSON.stringify(s.serie)} · sezioni ${JSON.stringify(s.sez)}`);
  await p.screenshot({ path: `${OUT}/${ID}-prima.png` });
  await p.evaluate(() => { const r = document.querySelector('#btn-reperto'); });
  // risposta veloce: modalità rapida, tutte le prime opzioni
  await p.evaluate(() => { if (!document.querySelector('aside.quiz').classList.contains('rapida')) document.querySelector('#q-rapida')?.click(); });
  await p.waitForTimeout(500);
  await p.evaluate(() => { document.querySelectorAll('#q-form .sezione').forEach((f) => { const i = f.querySelector('input'); if (i && !i.checked) i.click(); }); });
  await p.$eval('#btn-conferma', (e) => e.click()); await p.waitForTimeout(3000);
  const d = await p.evaluate(() => ({ fatto: document.querySelector('#btn-conferma').dataset.stato, serie: [...document.querySelectorAll('#lista-serie .s')].map((x) => (x.disabled ? '🔒 ' : '') + (x.querySelector('.s-nome')?.textContent || '').slice(0, 50)), tab: [...document.querySelectorAll('#tab-studi button:not([hidden])')].map((x) => x.textContent.trim()) }));
  esito(d.fatto === 'fatto', `dopo la risposta ${JSON.stringify(d)}`);
  await p.evaluate(() => { const l = document.querySelectorAll('#lista-serie .s'); l[l.length - 1]?.click(); }); await p.waitForTimeout(5000);
  const fu = await p.evaluate(() => ({ fus: window.__dbg?.FUS?.attiva ?? document.querySelector('#btn-fusione')?.classList.contains('on'), serie: window.__dbg?.V?.serie?.[window.__dbg?.P(0)?.sIdx]?.descrizione }));
  esito(fu.fus, `PET dopo la risposta: fusione ${JSON.stringify(fu)}`);
  for (let k = 0; k < 6; k++) { await p.mouse.move(500, 450); await p.mouse.wheel(0, 120); await p.waitForTimeout(250); }
  await p.waitForTimeout(1500);
  await p.screenshot({ path: `${OUT}/${ID}-dopo.png` });
} catch (e) { esito(false, 'errore ' + e.message.split('\n')[0]); }
esito(!err.length, 'nessun errore JS ' + err.join(' | '));
console.log(`\n${ok} OK, ${ko} KO`); await b.close(); sim.kill(); process.exit(0);
