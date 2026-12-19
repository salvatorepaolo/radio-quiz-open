/* global document, location, MouseEvent */
// 7/12/2026: prima visita → caso del giorno (non la pagina di accesso); «Condividi su WhatsApp» nei casi;
// riquadro «Cosa dicono i numeri» nella dashboard senza errori.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import path from 'node:path'; import { fileURLToPath } from 'node:url';
import { portaLibera } from './porta.mjs';
const QUI = path.dirname(fileURLToPath(import.meta.url));
const PORTA = await portaLibera(), B = `http://localhost:${PORTA}/`;
let sim, browser, chromium;
try { chromium = (await import('playwright')).chromium; } catch {}
const errori = [];
// «persona vera»: navigator.webdriver falso (i browser automatici restano sulla pagina di accesso)
const pagina = async ({ vera = true, gia = false } = {}) => {
  const p = await (await browser.newContext({ locale: 'it-IT', viewport: { width: 1300, height: 900 } })).newPage();
  p.on('pageerror', (e) => errori.push(`${p.url()} → ${e.message}`));
  if (vera) await p.addInitScript(() => Object.defineProperty(navigator, 'webdriver', { get: () => false }));
  if (gia) await p.addInitScript(() => localStorage.setItem('rq-account', '1'));
  return p;
};
const controllaErrori = (dove) => { const e = errori.splice(0); assert.deepEqual(e, [], `errori JavaScript in ${dove}`); };
const salta = () => (!chromium ? 'Playwright non installato' : false);
const accesso = (p) => p.waitForSelector('[data-vai="codice"]', { timeout: 15000 });

before(async () => {
  if (!chromium) return;
  sim = spawn(process.execPath, [path.join(QUI, 'simulatore.mjs')], { env: { ...process.env, PORTA: String(PORTA) }, stdio: ['ignore', 'pipe', 'inherit'] });
  await new Promise((ok, ko) => { const t = setTimeout(() => ko(new Error('simulatore non partito')), 90000); sim.stdout.on('data', (d) => { if (/pronto/.test(d)) { clearTimeout(t); ok(); } }); });
  browser = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
});
after(async () => { await browser?.close(); sim?.kill(); });

test('prima visita: si apre il caso del giorno da ospite; «Entra» porta all\'accesso', { skip: salta() }, async () => {
  const p = await pagina();
  await p.goto(B + '?da=whatsapp');
  // 18/12: la prima visita apre la pagina di benvenuto con i primi casi gratis; il primo si apre da ospite, semplificato
  await p.waitForSelector('#vista-benvenuto:not([hidden]) #bv-primi .bv-scheda', { timeout: 20000 });
  assert.equal(await p.evaluate(() => location.hash), '#/benvenuto');
  await p.click('#bv-primi .bv-scheda >> nth=0');
  await p.waitForSelector('#vista-caso:not([hidden])', { timeout: 20000 });
  await p.waitForSelector('#guida-barra.ospite:not([hidden])', { timeout: 15000 });
  assert.match(await p.textContent('#guida-barra'), /Stai provando senza account/);
  assert.ok(await p.evaluate(() => document.body.classList.contains('caso-semplice')), 'primo caso semplificato');
  // risposta da ospite: compare «Condividi su WhatsApp» con il link wa.me e la provenienza
  for (let k = 0; k < 15; k++) {
    await p.evaluate(() => { const i = [...document.querySelectorAll('#q-form input[type=checkbox], #q-form input[type=radio]')].find((x) => x.offsetParent); if (i && !i.checked) i.click(); i?.closest('.opz')?.querySelector('button[data-conf]')?.click(); });
    await p.waitForTimeout(300);
    await p.evaluate(() => { const r = document.querySelector('#q-com-blocco:not([hidden]) input[name="com-liv"]'); if (r && !document.querySelector('input[name="com-liv"]:checked')) r.click(); });
    const b = await p.$('#btn-conferma:not([hidden])'); if (b && await b.isVisible()) { await b.evaluate((e) => e.click()); break; }
    const av = await p.$('#q-succ:not([hidden])'); if (av) await av.evaluate((e) => e.click()); else break;
    await p.waitForTimeout(200);
  }
  await p.waitForSelector('#q-esito .manda-caso a.wa', { timeout: 15000 });
  const href = await p.$eval('#q-esito .manda-caso a.wa', (a) => a.href);
  assert.match(href, /^https:\/\/wa\.me\/\?text=/);
  const testo = decodeURIComponent(href.split('text=')[1]);
  assert.match(testo, /\/c\/caso-[a-z0-9-]+\?da=whatsapp$/);
  // «Entra» della barra dell'ospite: la seconda volta nella stessa sessione si va all'accesso, non di nuovo al caso
  await p.goto(B + '#/'); await accesso(p);
  assert.equal(await p.evaluate(() => location.hash), '#/');
  controllaErrori('prima visita');
});

test('chi è già entrato da questo browser e i browser automatici vedono la pagina di accesso', { skip: salta() }, async () => {
  for (const opz of [{ gia: true }, { vera: false }]) {
    const p = await pagina(opz);
    await p.goto(B); await accesso(p); await p.waitForTimeout(500);
    assert.ok(!(await p.evaluate(() => location.hash)).includes('prova'), JSON.stringify(opz));
    await p.context().close();
  }
  controllaErrori('accesso');
});

test('dashboard: «Cosa dicono i numeri» non rompe la pagina', { skip: salta() }, async () => {
  const p = await pagina({ vera: false });
  await p.goto(B + '#/'); await accesso(p);
  await p.click('[data-vai="codice"]'); await p.fill('#codice', 'admin-test-0000'); await p.press('#codice', 'Enter');
  // 19/12: dopo l'accesso tutti (anche l'amministratore) vanno alla pagina di benvenuto
  await p.waitForSelector('#vista-benvenuto:not([hidden]) .bv', { timeout: 15000 });
  assert.equal(await p.evaluate(() => location.hash), '#/benvenuto');
  await p.goto(B + '#/statistiche');
  await p.waitForFunction(() => document.querySelector('#tr-corpo')?.dataset.pronto === '1' || /Traffico/.test(document.querySelector('#tr-corpo')?.textContent || ''), null, { timeout: 20000 });
  await p.waitForTimeout(1000);
  assert.doesNotMatch(await p.textContent('#tr-corpo'), /is not a function|undefined/);
  // l'amministratore vede «Condividi» nel caso, e il testo non contiene la parte del titolo dopo i due punti (la diagnosi)
  const casi = await p.evaluate(async () => (await (await fetch('/api/casi')).json()));
  const c = casi.find((x) => /^(TC|RM|RX)[^:]*: .{6,}/.test(x.titolo || '')) || casi[0];
  await p.goto(B + `#/caso/${c.id}`); await p.waitForSelector('#btn-wa-testa:not([hidden])', { timeout: 20000 });
  const testo = decodeURIComponent((await p.$eval('#btn-wa-testa', (x) => x.href)).split('text=')[1]);
  const dopo = (c.titolo.split(': ')[1] || '').trim();
  if (dopo) assert.ok(!testo.includes(dopo), `il testo svela la diagnosi: ${testo}`);
  await p.goto(B + '#/'); await p.waitForTimeout(500);
  assert.equal(await p.$eval('#btn-wa-testa', (x) => x.hidden), true, 'fuori dal caso il pulsante resta');
  controllaErrori('dashboard');
});

// 19/12/2026: dopo ogni accesso si va alla pagina di inizio (benvenuto), per tutti i ruoli e da qualunque pagina;
// restano solo i link a qualcosa di preciso (qui un caso). Anche Google torna alla pagina di inizio.
test('dopo l\'accesso: sempre la pagina di inizio, salvo i link a un caso', { skip: salta() }, async () => {
  const entra = async (da) => {
    const p = await pagina({ vera: false });
    await p.goto(B + da); await accesso(p);
    await p.click('[data-vai="codice"]'); await p.fill('#codice', 'admin-test-0000'); await p.press('#codice', 'Enter');
    return p;
  };
  let id = null;
  for (const da of ['#/', '#/progressi', '#/statistiche']) {
    const p = await entra(da);
    await p.waitForSelector('#vista-benvenuto:not([hidden]) .bv', { timeout: 15000 });
    assert.equal(await p.evaluate(() => location.hash), '#/benvenuto', `accesso da ${da}`);
    id ||= await p.evaluate(async () => {
      const prova = new Set(((await (await fetch('/api/prova')).json()).casi || []).map((c) => c.id));
      return ((await (await fetch('/api/casi')).json()) || []).find((c) => !prova.has(c.id) && !c.sirm)?.id || null;
    });
    await p.context().close();
  }
  if (id) {
    const p = await entra(`#/caso/${id}`);
    await p.waitForFunction(() => !document.querySelector('#vista-caso')?.hidden, null, { timeout: 20000 });
    assert.equal(await p.evaluate(() => location.hash), `#/caso/${id}`);
    await p.context().close();
  }
  // Google: il pulsante porta il ritorno alla pagina di inizio
  const p = await pagina({ vera: false });
  await p.goto(B + '#/progressi'); await accesso(p);
  const href = await p.evaluate(() => { const a = document.querySelector('[data-esterno="google"]'); a.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true })); return a.getAttribute('href'); });
  assert.equal(href, '/api/google/inizia?dopo=' + encodeURIComponent('#/benvenuto'));
  await p.context().close();
  controllaErrori('accesso e pagina di inizio');
});
