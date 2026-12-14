// prova_ia_errore.mjs (14/12/2026): «Trova l'errore dell'IA». Uno studente, prima della risposta: nei casi 248 e 249 (ia_prima)
// lo strumento delle fratture è aperto e dà gli errori attesi; nel 097 (caso normale) resta «dopo la risposta».
// Editor: spunta «Trova l'errore dell'IA» per l'amministratore. Inglese. Niente errori JS.
import { spawn } from 'node:child_process'; import { createRequire } from 'node:module';
const T = '/Volumes/Caloggero/piattaforma-quiz/cloud/test/';
const { chromium } = createRequire(T + 'package.json')('playwright');
const PORTA = 23681, B = `http://localhost:${PORTA}`;
const sim = spawn(process.execPath, [T + 'simulatore.mjs'], { env: { ...process.env, PORTA: String(PORTA), CASI: '/Volumes/Caloggero/piattaforma-quiz/casi-free' }, stdio: ['ignore', 'pipe', 'inherit'] });
await new Promise((ok) => sim.stdout.on('data', (d) => { if (/pronto/.test(d)) ok(); }));
const ck = async (codice) => (await fetch(B + '/api/accesso', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ codice }) })).headers.get('set-cookie').split(';')[0];
const ca = await ck('admin-test-0000');
const r = await (await fetch(B + '/api/account', { method: 'POST', headers: { 'content-type': 'application/json', cookie: ca }, body: JSON.stringify({ nome: 'Studente IA', ruolo: 'specializzando' }) })).json();
const b = await chromium.launch(), err = []; let ok = 0, ko = 0;
const esito = (c, t) => { console.log(`${c ? 'OK' : 'KO'}  ${t}`); c ? ok++ : ko++; };
async function pagina(cookie, lingua = 'it') {
  const [n, v] = cookie.split('='), ctx = await b.newContext({ viewport: { width: 1440, height: 900 }, locale: lingua === 'en' ? 'en-GB' : 'it-IT' });
  await ctx.addCookies([{ name: n, value: v, url: B }]); const p = await ctx.newPage(); p.on('pageerror', (e) => err.push(e.message));
  if (lingua === 'en') await p.addInitScript(() => { try { localStorage.setItem('rq-lingua', 'en'); } catch {} });
  return p;
}
async function fratture(p, caso, q = '') {
  await p.goto(B + `/?prova=1${q}#/caso/${caso}`); await p.waitForSelector('#vista-caso:not([hidden]) #canvas', { timeout: 30000 }); await p.waitForTimeout(3000);
  await p.evaluate(() => { document.querySelector('#menu-misure').open = true; }); await p.click('#btn-fratture'); await p.waitForTimeout(1500);
  if (!(await p.isVisible('#clin-fr-cerca'))) return { aperto: false, testo: (await p.textContent('#clin-pannello')).replace(/\s+/g, ' ') };
  await p.click('#clin-fr-cerca');
  await p.waitForFunction(() => /Tempo|Time/.test(document.querySelector('#clin-fr-ris')?.textContent || ''), null, { timeout: 120000 });
  return { aperto: true, testo: (await p.textContent('#clin-fr-ris')).replace(/\s+/g, ' ') };
}
const s = await pagina(await ck(r.codice));
let x = await fratture(s, 'caso-tcia-248');
esito(x.aperto && /Una zona sospetta/.test(x.testo), `248, studente prima della risposta: strumento aperto, una zona sospetta (${x.testo.slice(0, 80)})`);
await s.screenshot({ path: '/tmp/ia_errore_248.png' });
x = await fratture(s, 'caso-tcia-249');
esito(x.aperto && /Zone sospette \(riquadro arancione\): 0/.test(x.testo) && /Zone dubbie[^:]*: 1/.test(x.testo), `249: nessuna zona sospetta, una dubbia (${x.testo.slice(0, 120)})`);
await s.check('#clin-fr-dubbie'); await s.waitForTimeout(400); await s.screenshot({ path: '/tmp/ia_errore_249.png' });
x = await fratture(s, 'caso-tcia-097');
esito(!x.aperto && /dopo la risposta/.test(x.testo), '097 (caso normale): lo strumento resta chiuso fino alla risposta');
const a = await pagina(ca);
await a.goto(B + '/?prova=1#/editor/caso-tcia-248'); await a.waitForSelector('#ed-ia-prima', { state: 'attached', timeout: 20000 }).catch(() => {});
esito(await a.locator('#ed-ia-prima').count() === 1 && await a.isChecked('#ed-ia-prima').catch(() => false), 'editor: spunta «Trova l\'errore dell\'IA» presente e attiva nel 248');
const e = await pagina(await ck(r.codice), 'en');
await e.goto(B + '/?prova=1&lang=en#/caso/caso-tcia-248'); await e.waitForSelector('#vista-caso:not([hidden]) #canvas', { timeout: 30000 }); await e.waitForTimeout(2500);
esito(/Find the AI's error/.test(await e.textContent('body')), 'inglese: titolo del caso tradotto');
esito(!err.length, 'nessun errore JavaScript' + (err.length ? ': ' + err.join(' | ') : ''));
console.log(`ℹ pass ${ok}\nℹ fail ${ko}`); await b.close(); sim.kill(); process.exit(ko ? 1 : 0);
