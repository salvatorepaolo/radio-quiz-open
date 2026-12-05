// prova nel browser: costole srotolate sul caso 101 (TC torace con fratture simulate della 6ª-8ª costa sinistra)
import { avvia, chromium, utente, B, punto, aspetta } from './comune_cl.mjs'; import fs from 'node:fs';
const D = '/Volumes/Caloggero/strumenti_claude/clinici/foto'; fs.mkdirSync(D, { recursive: true });
const sim = await avvia(), b = await chromium.launch(); let ok = 0, ko = 0; const es = (c, m, d = '') => { c ? ok++ : ko++; console.log((c ? 'OK ' : 'KO ') + m + (d ? ' → ' + d : '')); };
const err = [];
try {
  const p = await utente(b); p.on('pageerror', (e) => err.push(e.message)); p.on('console', (m) => { if (m.type() === 'error') err.push('console: ' + m.text()); });
  await p.goto(B + '/?prova#/caso/' + (process.env.CASO || 'caso-tcia-101')); await aspetta(p, () => window.__dbg?.V?.img); await p.waitForTimeout(3000);
  const serie = await p.evaluate(() => window.__dbg.V.serie.map((s, i) => `${i}:${s.descrizione}:${s.files.length}`));
  console.log('serie', serie.join(' | '));
  // la serie assiale più lunga nel riquadro attivo
  await p.evaluate(async () => { const V = window.__dbg.V; let m = 0; V.serie.forEach((s, i) => { if (s.files.length > V.serie[m].files.length) m = i; }); document.querySelectorAll('#lista-serie .s')[m]?.click(); });
  await p.waitForTimeout(3000);
  const t0 = Date.now();
  await p.evaluate(() => document.querySelector('#btn-costole').click());
  await aspetta(p, () => window.__dbg.V.pannelli.slice(0, 2).some((q) => q.img?.costole), null, 180000);
  const dur = (Date.now() - t0) / 1000;
  const st = await p.evaluate(() => { const V = window.__dbg.V, k = V.pannelli.findIndex((q) => q.img?.costole), im = V.pannelli[k].img; return { k, n: V.n, rows: im.rows, cols: im.cols, spCol: im.spCol, spRow: im.spRow, pann: !document.querySelector('#clin-pannello').hidden }; });
  es(st.k >= 0 && st.n === 2, 'costole srotolate nel secondo riquadro, assiale nel primo', JSON.stringify(st) + ` in ${dur.toFixed(1)} s`);
  es(st.pann, 'pannello delle costole aperto');
  await p.waitForTimeout(800); await p.screenshot({ path: D + '/costole-1.png' });
  // clic sull'immagine srotolata, lato sinistro del paziente (destra dell'immagine), a metà altezza
  const k = st.k, kAx = k === 0 ? 1 : 0;
  const prima = await p.evaluate((kAx) => window.__dbg.V.pannelli[kAx].idx, kAx);
  const [x, y] = await punto(p, k, Math.round(st.cols * 0.72), Math.round(st.rows * 0.45));
  await p.mouse.click(x, y); await p.waitForTimeout(2500);
  const dopo = await p.evaluate((kAx) => ({ idx: window.__dbg.V.pannelli[kAx].idx }), kAx);
  es(dopo.idx !== prima, 'clic sulle costole: l\'assiale va a un altro livello', `${prima} → ${dopo.idx}`);
  await p.screenshot({ path: D + '/costole-2-clic.png' });
  // spessore diverso
  await p.selectOption('#clin-cost-sp', '20'); await aspetta(p, () => window.__dbg.V.pannelli.slice(0, 2).some((q) => q.img?.costole && q.img.spessore === 20), null, 180000);
  es(true, 'ricalcolo con spessore 20 mm');
  await p.waitForTimeout(800); await p.screenshot({ path: D + '/costole-3-spessore20.png' });
  // tornare all'assiale: clic sull'anteprima della serie nel riquadro delle costole
  es(!err.length, 'nessun errore JS', err.join(' | '));
} finally { await b.close(); sim.kill(); }
console.log(ok + ' ok, ' + ko + ' ko');
