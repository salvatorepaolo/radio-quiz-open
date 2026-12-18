// prova_formazione.mjs (17/12/2026): pagina «Dati sulla formazione» (amministratore), con 6 specializzandi finti che
// rispondono allo stesso caso; tabella per distretto, errori più frequenti, CSV, nessun nome, niente errori JS.
import { spawn } from 'node:child_process'; import { createRequire } from 'node:module'; import fs from 'node:fs'; import os from 'node:os';
const T = '/Volumes/Caloggero/piattaforma-quiz/cloud/test/';
const { chromium } = createRequire(T + 'package.json')('playwright');
const PORTA = 23698, B = `http://localhost:${PORTA}`, OUT = os.homedir() + '/Documents/Caloggero/_prova_modi';
fs.mkdirSync(OUT, { recursive: true });
const sim = spawn(process.execPath, [T + 'simulatore.mjs'], { env: { ...process.env, PORTA: String(PORTA), CASI: '/Volumes/Caloggero/piattaforma-quiz/casi-free' }, stdio: ['ignore', 'pipe', 'inherit'] });
await new Promise((ok) => sim.stdout.on('data', (d) => { if (/pronto/.test(d)) ok(); }));
const ck = async (codice) => (await fetch(B + '/api/accesso', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ codice }) })).headers.get('set-cookie').split(';')[0];
const post = (cookie, url, corpo) => fetch(B + url, { method: 'POST', headers: { 'content-type': 'application/json', cookie }, body: JSON.stringify(corpo) });
const ca = await ck('admin-test-0000');
let ok = 0, ko = 0; const err = [];
const esito = (c, t) => { console.log(`${c ? 'OK' : 'KO'}  ${t}`); c ? ok++ : ko++; };
for (let k = 0; k < 6; k++) {
  const a = await (await post(ca, '/api/account', { nome: 'Specializzando Prova' + k, ruolo: 'specializzando' })).json();
  const c = await ck(a.codice);
  await post(c, '/api/io/profilo', { categoria: 'specializzando', anno: String(1 + (k % 2)) });
  await post(c, '/api/casi/caso-tcia-228/risposta', { modo: 'scelte', scelte: [k % 3], sicurezza: {}, dettagli: {} });
}
const api = await (await fetch(B + '/api/formazione', { headers: { cookie: ca } })).json();
esito(api.totale.persone === 6 && api.distretti.length >= 1, `API: ${api.totale.persone} persone, distretti ${api.distretti.map((x) => x.nome)}`);
esito(!JSON.stringify(api).includes('Prova'), 'API: nessun nome');
const st = await fetch(B + '/api/formazione');
esito(st.status === 401 || st.status === 403, `senza accesso: ${st.status}`);
const b = await chromium.launch({ channel: 'chrome' });
const ctx = await b.newContext({ viewport: { width: 1280, height: 900 }, locale: 'it-IT', acceptDownloads: true });
const [n, v] = ca.split('='); await ctx.addCookies([{ name: n, value: v, url: B }]);
const p = await ctx.newPage(); p.on('pageerror', (e) => err.push(e.message));
await p.goto(B + '/?prova=1#/formazione'); await p.waitForSelector('.fm-kpi', { timeout: 20000 }); await p.waitForTimeout(500);
const righe = await p.$$eval('.fm-tab tbody tr', (l) => l.map((r) => r.textContent.replace(/\s+/g, ' ').trim()));
esito(righe.length >= 2, `tabelle: ${righe.slice(0, 2).join(' || ')}`);
await p.screenshot({ path: `${OUT}/12_formazione.png`, fullPage: true });
const [dl] = await Promise.all([p.waitForEvent('download'), p.click('#fm-csv')]);
const testo = fs.readFileSync(await dl.path(), 'utf8');
esito(/Distretto/.test(testo) && /Punteggio medio/.test(testo), 'CSV scaricato');
esito(await p.$eval('#mg-formazione', (x) => !x.hidden), 'voce nel menu Gestione');
esito(!err.length, `nessun errore JS ${err.join(' | ')}`);
console.log(`\n${ok} OK, ${ko} KO`);
await b.close(); sim.kill(); process.exit(ko ? 1 : 0);
