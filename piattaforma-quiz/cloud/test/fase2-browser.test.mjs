/* global document, location */
// Fase 2 (28/11/2026), percorso completo nel browser, piattaforma di una scuola (MODO=azienda, nessun caso open):
// il docente carica 3 immagini TC con dati del paziente INVENTATI → senza checklist non parte → con la checklist il caso
// nasce in bozza «da controllare» → in Revisione delle bozze controlla l'anonimato (intestazioni, testo, OCR) e lo
// registra → il registro dei caricamenti mostra caricamento e controllo → ora si può pubblicare. Nessun errore JS.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { portaLibera } from './porta.mjs';
import { dicomFinto, PAZIENTE_FINTO } from './aiuti/dicom-finto.mjs';
const QUI = path.dirname(fileURLToPath(import.meta.url));
const PORTA = await portaLibera(), B = `http://localhost:${PORTA}/`;
const VUOTA = fs.mkdtempSync(path.join(os.tmpdir(), 'casi-scuola-b-')), FILE = fs.mkdtempSync(path.join(os.tmpdir(), 'dicom-scuola-'));
let chromium, sim, browser, p; const errori = [];
try { chromium = (await import('playwright')).chromium; } catch {}

before(async () => {
  if (!chromium) return;
  for (let k = 1; k <= 3; k++) fs.writeFileSync(path.join(FILE, `img${k}.dcm`), dicomFinto({ ...PAZIENTE_FINTO, '00080018': ['UI', `1.2.3.4.5.6.7.1${k}`], '00200013': ['IS', String(k)], '00200032': ['DS', `-100\\-100\\${-50 + k * 2}`], '00201041': ['DS', String(-50 + k * 2)] }));
  sim = spawn(process.execPath, [path.join(QUI, 'simulatore.mjs')], { env: { ...process.env, PORTA: String(PORTA), CASI: VUOTA, MODO: 'azienda', NOME_ISTANZA: 'Scuola di prova', CONTATTO: 'scuola@example.org' }, stdio: ['ignore', 'pipe', 'inherit'] });
  await new Promise((ok, ko) => { const t = setTimeout(() => ko(new Error('simulatore non partito')), 90000); sim.stdout.on('data', (d) => { if (/pronto/.test(d)) { clearTimeout(t); ok(); } }); });
  try { browser = await chromium.launch(process.env.CHROMIUM ? { executablePath: process.env.CHROMIUM } : {}); } catch { return; }
  p = await browser.newPage({ locale: 'it-IT' }); p.on('pageerror', (e) => errori.push(e.message)); if (process.env.DEBUG_F2) p.on('console', (m) => console.log('[pagina]', m.type(), m.text().slice(0, 300))); p.on('dialog', (d) => d.accept());
  await p.goto(B);
  assert.equal(await p.evaluate(async () => (await fetch('/api/accesso', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ codice: 'admin-test-0000' }) })).status), 200);
});
after(async () => { await browser?.close(); sim?.kill(); for (const d of [VUOTA, FILE]) fs.rmSync(d, { recursive: true, force: true }); });

test('scuola: caricamento con checklist, controllo dell\'anonimato, registro, pubblicazione', { skip: !chromium && 'Playwright non installato', timeout: 180000 }, async (t) => {
  if (!browser) return t.skip('browser di Playwright non installato');
  await p.goto(B + '#/nuovo'); await p.reload();
  await p.waitForSelector('#vista-nuovo:not([hidden]) #nc-file', { state: 'attached', timeout: 20000 });
  await p.setInputFiles('#nc-file', [1, 2, 3].map((k) => path.join(FILE, `img${k}.dcm`)));
  await p.waitForSelector('#nc-serie:not([hidden]) .serie-card', { timeout: 60000 });
  await p.waitForFunction(() => /pronte per l'anonimizzazione/.test(document.querySelector('#nc-stato')?.textContent || ''), null, { timeout: 60000 })
    .catch(async (e) => { throw new Error(`stato: «${await p.locator('#nc-stato').innerText().catch(() => '?')}» — ${e.message}`); });
  assert.equal(await p.locator('.nc-ck').count(), 4);
  await p.fill('#nc-titolo', 'TC torace, tosse');
  await p.click('#nc-carica');
  await p.waitForFunction(() => /checklist/.test(document.querySelector('#nc-stato')?.textContent || ''));
  for (const c of await p.locator('.nc-ck').all()) await c.check();
  await p.click('#nc-carica');   // 14/12: senza la spunta su condizioni e titolarità non parte
  await p.waitForFunction(() => /titolarità/.test(document.querySelector('#nc-stato')?.textContent || ''));
  await p.check('#nc-condizioni');
  await p.click('#nc-carica');
  await p.waitForFunction(() => /#\/editor\//.test(location.hash), null, { timeout: 60000 });
  const id = await p.evaluate(() => decodeURIComponent(location.hash.split('/').pop()));
  const c = await p.evaluate(async (id) => (await fetch(`/api/casi/${id}/completo`)).json(), id);
  assert.equal(c.visibile, false); assert.equal(c.anonimato.stato, 'da controllare');
  assert.deepEqual(c.anonimato.registro[0].checklist, ['anteprime', 'testo', 'testi', 'autorizzazione']);
  assert.equal(c.anonimato.registro[0].file, 3);
  assert.match(c.anonimato.registro[0].condizioni || '', /titolarità/, 'condizioni registrate');
  assert.ok(!JSON.stringify(c).match(/ROSSIGNOLI|RSSMRC|SANTACROCE|GARIBALDI/), 'nessun dato inventato del paziente nel caso');
  // revisione: controllo dell'anonimato nel browser, poi registrazione
  await p.goto(B + '#/revisione');
  const sec = p.locator(`.rv-caso[data-id="${id}"]`);
  await sec.waitFor({ timeout: 30000 });
  assert.ok(await sec.locator('.rv-ok').isDisabled(), 'pubblicazione chiusa prima del controllo');
  await sec.locator('button.rv-anon').click();
  await sec.locator('.rv-anon-ok').waitFor({ timeout: 90000 });
  assert.match(await sec.locator('.rv-anon-esito').innerText(), /Intestazioni anonime in tutti i 3 file/);
  await sec.locator('.rv-anon-ok').check(); await sec.locator('.rv-anon-salva').click();
  await sec.getByText('Controllo registrato').waitFor({ timeout: 20000 });
  const d = await p.evaluate(async (id) => (await fetch(`/api/casi/${id}/completo`)).json(), id);
  assert.equal(d.anonimato.stato, 'ok'); assert.equal(d.anonimato.controllo.file, 3);
  // registro in fondo alla pagina
  await p.waitForFunction(() => /Controllo anonimato/.test(document.querySelector('.rv-registro')?.textContent || ''), null, { timeout: 20000 });
  await p.locator('.rv-registro summary').click();
  const testo = await p.locator('.rv-registro').innerText();
  assert.match(testo, /Caricamento/); assert.match(testo, /Controllo anonimato/); assert.match(testo, /checklist 4\/4/);
  // ora la pubblicazione è ammessa dal server (con le risposte)
  const r = await p.evaluate(async (id) => { const corpo = { titolo: 'TC torace', visibile: true, domanda: 'Quali reperti?', opzioni: [{ testo: 'Nodulo', corretta: true }, { testo: 'Versamento' }] };
    return (await fetch(`/api/casi/${id}`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(corpo) })).status; }, id);
  assert.equal(r, 200);
  assert.deepEqual(errori, [], 'errori JavaScript');
});
