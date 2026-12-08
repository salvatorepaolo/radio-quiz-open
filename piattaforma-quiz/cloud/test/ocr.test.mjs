/* global document, location */
// Fase 2 (28/11/2026): OCR nel browser (web/ocr.js, Tesseract.js e modelli ita+eng serviti dal sito, CSP del sito).
// Un'immagine sintetica con un nome e una data INVENTATI impressi: l'OCR deve trovarli come sospetti, restituire solo
// forme mascherate e una zona da coprire; un'immagine con solo marcatori («R», «5 cm») non dà righe sospette.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { portaLibera } from './porta.mjs';
import { valutaRiga, maschera } from '../web/ocr.js';
const QUI = path.dirname(fileURLToPath(import.meta.url));
const PORTA = await portaLibera();
let chromium, sim, browser, pagina;
try { chromium = (await import('playwright')).chromium; } catch {}
const salta = () => (!chromium ? 'Playwright non installato' : false);

test('regole delle righe come anonimato_ocr.py', () => {
  assert.equal(valutaRiga('R', 0.9), null);
  assert.equal(valutaRiga('5 cm', 0.9), null);
  assert.equal(valutaRiga('Mario Rossi', 0.4), null, 'confidenza bassa');
  assert.deepEqual(valutaRiga('Mario Rossi', 0.9), { forma: 'aaaaa aaaaa', sospetto: true });
  assert.equal(valutaRiga('12/03/1956', 0.8).sospetto, true);
  assert.equal(valutaRiga('RSSMRA56C12F158X', 0.8).sospetto, true, 'codice fiscale');
  assert.equal(valutaRiga('Ospedale', 0.8).sospetto, true);
  assert.equal(maschera('Àb 12'), 'aa 99');
});

before(async () => {
  if (!chromium) return;
  sim = spawn(process.execPath, [path.join(QUI, 'simulatore.mjs')], { env: { ...process.env, PORTA: String(PORTA) }, stdio: ['ignore', 'pipe', 'inherit'] });
  await new Promise((ok, ko) => { const t = setTimeout(() => ko(new Error('simulatore non partito')), 90000); sim.stdout.on('data', (d) => { if (/pronto/.test(d)) { clearTimeout(t); ok(); } }); });
  try { browser = await chromium.launch(process.env.CHROMIUM ? { executablePath: process.env.CHROMIUM } : {}); } catch { return; }   // senza browser installato: si salta
  pagina = await browser.newPage();
  await pagina.goto(`http://localhost:${PORTA}/licenze.html`);
});
after(async () => { await browser?.close(); sim?.kill(); });

test('OCR nel browser: nome e data impressi trovati come sospetti, solo forme mascherate', { skip: salta(), timeout: 180000 }, async (t) => {
  if (!browser) return t.skip('browser di Playwright non installato');
  const r = await pagina.evaluate(async () => {
    const m = await import('/ocr.js');
    // «radiografia» sintetica 512×512 a 12 bit, con scritte bianche in alto a sinistra (dati inventati)
    const fai = (righe) => {
      const W = 512, H = 512, c = document.createElement('canvas'); c.width = W; c.height = H;
      const x = c.getContext('2d'); x.fillStyle = '#202020'; x.fillRect(0, 0, W, H);
      x.fillStyle = '#606060'; x.beginPath(); x.ellipse(256, 300, 150, 180, 0, 0, 7); x.fill();
      x.fillStyle = '#ffffff'; x.font = '22px sans-serif'; righe.forEach((t, i) => x.fillText(t, 12, 34 + i * 30));
      const d = x.getImageData(0, 0, W, H).data, pix = new Uint16Array(W * H);
      for (let i = 0; i < W * H; i++) pix[i] = d[i * 4] * 16;
      return { rows: H, cols: W, pix, mono1: false };
    };
    const t0 = performance.now();
    const a = await m.leggi(fai(['Mario Rossi', '12/03/1956', 'Ospedale Prova']));
    const b = await m.leggi(fai(['R', '5 cm']));
    return { a, b, ms: performance.now() - t0 };
  });
  const sos = r.a.righe.filter((x) => x.sospetto);
  assert.ok(sos.length >= 2, `righe sospette trovate: ${JSON.stringify(r.a.righe)}`);
  assert.ok(sos.some((x) => /^99\/99\/9999$/.test(x.forma)), 'la data');
  assert.ok(r.a.zone.length >= 2 && r.a.zone.every((z) => z.x0 < 300 && z.y0 < 140), 'zone in alto a sinistra');
  assert.ok(!JSON.stringify(r.a).match(/Mario|Rossi|1956|Ospedale/), 'mai il testo letto');
  assert.equal(r.b.righe.filter((x) => x.sospetto).length, 0, 'solo marcatori');
  console.log(`OCR: ${Math.round(r.ms)} ms per 2 immagini (4 passaggi), primo caricamento compreso`);
});
