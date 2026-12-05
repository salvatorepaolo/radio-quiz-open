// prova nel browser: anca e arti (punti cliccati), curve nel tempo dalla tabella delle ROI (TC 004 e RM 079)
import { avvia, chromium, utente, B, punto, aspetta } from './comune_cl.mjs'; import fs from 'node:fs';
const D = '/Volumes/Caloggero/strumenti_claude/clinici/foto'; fs.mkdirSync(D, { recursive: true });
const sim = await avvia(), b = await chromium.launch(); let ok = 0, ko = 0; const es = (c, m, d = '') => { c ? ok++ : ko++; console.log((c ? 'OK ' : 'KO ') + m + (d ? ' → ' + d : '')); };
const err = [];
const testo = (p) => p.evaluate(() => document.querySelector('#clin-pannello').innerText.replace(/\s+/g, ' '));
async function clic(p, k, fx, fy) { const im = await p.evaluate((k) => { const q = window.__dbg.V.pannelli[k].img; return [q.cols, q.rows]; }, k); const [x, y] = await punto(p, k, Math.round(im[0] * fx), Math.round(im[1] * fy)); await p.mouse.click(x, y); await p.waitForTimeout(150); }
async function roi(p, k, fa, fb) { const im = await p.evaluate((k) => { const q = window.__dbg.V.pannelli[k].img; return [q.cols, q.rows]; }, k);
  const [x1, y1] = await punto(p, k, Math.round(im[0] * fa[0]), Math.round(im[1] * fa[1])), [x2, y2] = await punto(p, k, Math.round(im[0] * fb[0]), Math.round(im[1] * fb[1]));
  await p.mouse.move(x1, y1); await p.mouse.down(); await p.mouse.move((x1 + x2) / 2, (y1 + y2) / 2, { steps: 4 }); await p.mouse.move(x2, y2, { steps: 4 }); await p.mouse.up(); await p.waitForTimeout(300); }
try {
  const p = await utente(b); p.on('pageerror', (e) => err.push(e.message));
  // ---------------------------------------------------------------- curve: TC multifasica (004)
  await p.goto(B + '/?prova#/caso/caso-tcia-004'); await aspetta(p, () => window.__dbg?.V?.img); await p.waitForTimeout(3000);
  await p.evaluate(() => { const V = window.__dbg.V; const i = V.serie.findIndex((s) => /portale/i.test(s.descrizione)); document.querySelectorAll('#lista-serie .s')[i]?.click(); }); await p.waitForTimeout(2500);
  await p.evaluate(() => document.querySelector('[data-tool="roi"]').click());
  await roi(p, 0, [0.28, 0.40], [0.33, 0.45]); await roi(p, 0, [0.60, 0.45], [0.64, 0.50]);
  await p.waitForTimeout(8000);
  console.log('DEBUG', await p.evaluate(() => JSON.stringify({ chiavi: Object.entries(window.__dbg.V.misure).map(([k, l]) => k + ':' + l.map((m) => m.tipo + (m.copia ? 'c' : '')).join(',')), righe: document.querySelectorAll('#misure-roi tbody tr').length, html: document.querySelector('#misure-roi')?.innerText.slice(0, 300), tool: window.__dbg.V.tool })));
  await p.screenshot({ path: D + '/debug-roi.png' });
  await aspetta(p, () => document.querySelector('#btn-curve-tempo') && document.querySelectorAll('#misure-roi tbody tr').length >= 2, null, 60000);
  await p.click('#btn-curve-tempo'); await aspetta(p, () => !document.querySelector('#clin-pannello').hidden && document.querySelector('#clin-pannello svg'));
  t = await testo(p); es(/Curve intensità-tempo/.test(t), 'pannello delle curve con il grafico', t.slice(0, 140));
  await p.click('[data-modo="surrene"]'); t = await testo(p); es(/wash-out|adenoma|basale/.test(t), 'giudizio del surrene', t.slice(0, 220));
  await p.click('[data-modo="fegato"]'); t = await testo(p); es(/APHE|Iperenhancement/.test(t), 'confronto lesione / fegato', t.slice(0, 220));
  await p.screenshot({ path: D + '/curve-tc.png' });
  // ---------------------------------------------------------------- curve: RM dinamica (079)
  await p.goto(B + '/?prova#/caso/caso-tcia-079'); await p.waitForTimeout(1500); await p.evaluate(() => document.querySelector('#dlg-ann')?.open && document.querySelector('#dlg-ann [value="no"]')?.click());
  await aspetta(p, () => window.__dbg?.V?.img && window.__dbg.V.caso?.id === 'caso-tcia-079'); await p.waitForTimeout(3000); await p.evaluate(() => document.querySelector('#dlg-ann')?.open && document.querySelector('#dlg-ann')?.close());
  await p.evaluate(() => { const V = window.__dbg.V; const i = V.serie.findIndex((s) => /portale/i.test(s.descrizione)); document.querySelectorAll('#lista-serie .s')[i]?.click(); }); await p.waitForTimeout(2500);
  await p.evaluate(() => document.querySelector('[data-tool="roi"]').click());
  await roi(p, 0, [0.30, 0.42], [0.36, 0.48]);
  await aspetta(p, () => document.querySelector('#btn-curve-tempo'), null, 90000);
  await p.click('#btn-curve-tempo'); await aspetta(p, () => !document.querySelector('#clin-pannello').hidden && document.querySelector('#clin-pannello svg'));
  t = await testo(p); es(/tipo (I|II|III)/.test(t), 'RM dinamica: tipo di curva e enhancement iniziale', t.slice(0, 260));
  await p.screenshot({ path: D + '/curve-rm.png' });
  es(!err.length, 'nessun errore JS', err.join(' | '));
} finally { await b.close(); sim.kill(); }
console.log(ok + ' ok, ' + ko + ' ko');
