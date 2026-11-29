// prova_freno.mjs (29/11/2026): freno ai robot nel browser vero. L'amministratore cambia le soglie dalla pagina
// «Iscritti e docenti»; oltre la prima soglia il modulo di iscrizione risolve da solo la verifica anti-robot.
import { spawn } from 'node:child_process'; import { createRequire } from 'node:module';
const T = '/Volumes/Caloggero/piattaforma-quiz/cloud/test/';
const { chromium } = createRequire(T + 'package.json')('playwright');
const PORTA = +process.env.PORTA_PROVA || (19800 + Math.floor(Math.random() * 90)), B = `http://localhost:${PORTA}`;
const sim = spawn(process.execPath, [T + 'simulatore.mjs'], { env: { ...process.env, PORTA: String(PORTA), CASI: '/Volumes/Caloggero/piattaforma-quiz/casi-free' }, stdio: ['ignore', 'pipe', 'inherit'] });
await new Promise((r) => sim.stdout.on('data', (d) => { if (/pronto/.test(d)) r(); }));
const b = await chromium.launch(); let ko = 0; const errori = [];
const ok = (n, c, x = '') => { console.log(`${c ? 'OK ' : 'KO '} ${n}${x !== '' ? ' → ' + JSON.stringify(x) : ''}`); if (!c) ko++; };
try {
  // amministratore: soglie dalla pagina Iscritti e docenti
  const a = await (await b.newContext({ viewport: { width: 1280, height: 860 }, locale: 'it-IT' })).newPage(); a.on('pageerror', (e) => errori.push(e.message));
  await a.goto(B + '/?prova#/'); await a.click('[data-vai="codice"]'); await a.fill('#codice', 'admin-test-0000'); await a.press('#codice', 'Enter'); await a.waitForSelector('#vista-elenco:not([hidden])');
  await a.goto(B + '/?prova#/account'); await a.waitForSelector('#acc-freno:not([hidden])', { timeout: 15000 });
  await a.evaluate(() => { document.querySelector('#acc-freno').open = true; }); await a.waitForFunction(() => document.querySelector('#fr-pow').value !== '', null, { timeout: 10000 });
  const prima = await a.evaluate(() => ['pow', 'blocco', 'giorno'].map((k) => +document.querySelector('#fr-' + k).value));
  ok('1 sezione «Freno ai robot» con le soglie di base', prima.join() === '30,200,20', prima);
  await a.fill('#fr-pow', '1'); await a.fill('#fr-blocco', '50'); await a.fill('#fr-giorno', '100'); await a.click('#form-freno button[type=submit]');
  await a.waitForFunction(() => /salvate/.test(document.querySelector('#fr-msg').textContent), null, { timeout: 10000 }).catch(() => {});
  ok('2 soglie salvate', /salvate/.test(await a.textContent('#fr-msg')), await a.textContent('#fr-msg'));
  // studenti della stessa aula (stesso IP): il secondo passa dalla verifica senza accorgersene
  const iscrivi = async (i) => {
    const ctx = await b.newContext({ viewport: { width: 1000, height: 800 }, locale: 'it-IT', extraHTTPHeaders: { 'x-forwarded-for': '198.51.100.44' } });
    const p = await ctx.newPage(); p.on('pageerror', (e) => errori.push(e.message));
    const risposte = []; p.on('response', (r) => { if (r.url().includes('/api/iscrizione')) risposte.push(r.status()); });
    await p.goto(B + '/?prova#/iscriviti'); await p.waitForSelector('#form-iscrizione:not([hidden])', { timeout: 15000 });
    await p.fill('#isc-nome', `Studente Numero${i}`); await p.fill('#isc-email', `aula${i}@esempio.test`);
    await p.fill('#isc-pw', 'Radiologia2026!'); await p.fill('#isc-pw2', 'Radiologia2026!');
    await p.selectOption('#isc-categoria', 'specializzando'); await p.check('#isc-educativo'); await p.check('#isc-privacy'); await p.check('#isc-maggiorenne');
    await p.click('#form-iscrizione button[type=submit]');
    await p.waitForFunction(() => /inviato un'email/.test(document.body.innerText) || /Troppe|anti-robot: riprova/.test(document.querySelector('#msg-accesso')?.textContent || ''), null, { timeout: 30000 }).catch(() => {});
    const r = { risposte, inviata: await p.evaluate(() => /inviato un'email/.test(document.body.innerText)) };
    await ctx.close(); return r;
  };
  const s1 = await iscrivi(1), s2 = await iscrivi(2);
  ok('3 primo studente: iscrizione diretta', s1.inviata && s1.risposte.join() === '200', s1);
  ok('4 secondo studente dalla stessa rete: verifica risolta dal browser e iscrizione fatta', s2.inviata && s2.risposte.join() === '428,200', s2);
  ok('5 nessun errore JavaScript', !errori.length, errori.slice(0, 3));
} catch (e) { console.log('KO eccezione', e.message); ko++; }
finally { await b.close(); sim.kill(); console.log(ko ? `FALLITI ${ko}` : 'TUTTO OK'); process.exit(ko ? 1 : 0); }
