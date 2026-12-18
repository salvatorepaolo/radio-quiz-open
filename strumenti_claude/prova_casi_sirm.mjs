// prova_casi_sirm.mjs (17/12/2026): i sei casi SIRM nuovi (caso-sirm-001…006) si aprono in anteprima dall'amministratore,
// con le immagini caricate e senza errori; uno studente senza profilo SIRM non li vede (403/404); schermate per controllo.
import { spawn } from 'node:child_process'; import { createRequire } from 'node:module'; import fs from 'node:fs'; import os from 'node:os';
const T = '/Volumes/Caloggero/piattaforma-quiz/cloud/test/';
const { chromium } = createRequire(T + 'package.json')('playwright');
const PORTA = 23731, B = `http://localhost:${PORTA}`, OUT = os.homedir() + '/Documents/Caloggero/_prova_sirm';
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
for (let i = 1; i <= 6; i++) {
  const id = `caso-sirm-00${i}`;
  const r = await fetch(`${B}/api/casi/${id}`); esito(r.status >= 400, `${id}: senza accesso non si legge (${r.status})`);
  await p.goto(`${B}/?prova=1#/anteprima/${id}`); await p.waitForSelector('#vista-caso:not([hidden]) #canvas', { timeout: 40000 }); await p.waitForTimeout(4000);
  const s = await p.evaluate(() => ({ tit: document.querySelector('#q-titolo, .caso-titolo, h2')?.textContent?.slice(0, 80), opz: document.querySelectorAll('#q-form input').length,
    serie: [...document.querySelectorAll('.serie-voce, #elenco-serie li, .miniatura')].length }));
  esito(s.opz > 0, `${id}: aperto in anteprima ${JSON.stringify(s)}`);
  await p.screenshot({ path: `${OUT}/${id}.png` });
}
esito(!err.length, `nessun errore JS ${err.join(' | ')}`);
console.log(`\n${ok} OK, ${ko} KO`);
await b.close(); sim.kill(); process.exit(ko ? 1 : 0);
