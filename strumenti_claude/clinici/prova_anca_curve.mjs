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
  let p = await utente(b); p.on('pageerror', (e) => err.push(e.message));
  // ---------------------------------------------------------------- anca: RX bacino (098)
  await p.goto(B + '/?prova#/caso/caso-tcia-098'); await aspetta(p, () => window.__dbg?.V?.img); await p.waitForTimeout(2500);
  await p.evaluate(() => document.querySelector('[data-tool="anca"]').click()); await p.waitForTimeout(800);
  es(await p.evaluate(() => !document.querySelector('#clin-pannello').hidden), 'pannello Anca e arti aperto con lo strumento');
  await clic(p, 0, 0.40, 0.55); await clic(p, 0, 0.60, 0.55); await clic(p, 0, 0.30, 0.50); await clic(p, 0, 0.70, 0.49);
  let t = await testo(p); es(/Indice acetabolare: destro [\d,]+°/.test(t), 'indice acetabolare dopo 4 clic', t.slice(0, 160));
  await p.fill('#clin-anca-mesi', '6'); t = await testo(p); es(/indicativ/.test(t), 'confronto con il valore indicativo per l\'età');
  await p.screenshot({ path: D + '/anca-ai.png' });
  await p.evaluate(() => document.activeElement?.blur()); await p.keyboard.press('Backspace'); t = await testo(p); es(/Clic 4 di 4/.test(t), '⌫ toglie l\'ultimo punto', t.slice(0, 120));
  await p.selectOption('#clin-anca-modo', 'arti');
  for (const [x, y] of [[0.35, 0.1], [0.36, 0.5], [0.35, 0.9], [0.65, 0.1], [0.63, 0.5], [0.65, 0.88]]) await clic(p, 0, x, y);
  t = await testo(p); es(/Differenza di lunghezza: [\d,]+ mm/.test(t), 'dismetria con 6 clic', t.slice(0, 200));
  await p.selectOption('#clin-anca-modo', 'graf');
  for (const [x, y] of [[0.5, 0.2], [0.5, 0.5], [0.5, 0.5], [0.62, 0.58], [0.62, 0.58], [0.7, 0.6]]) await clic(p, 0, x, y);
  t = await testo(p); es(/Graf: α [\d,]+°, β [\d,]+° → tipo/.test(t), 'Graf con 6 clic', t.slice(0, 200));
  await p.click('#clin-anca-ref'); es(true, 'copia nel referto senza errori');
  await p.evaluate(() => document.querySelector('[data-tool="scroll"]').click()); await p.waitForTimeout(300);
  es(await p.evaluate(() => document.querySelector('#clin-pannello').hidden), 'cambiando strumento il pannello si chiude');
  // ---------------------------------------------------------------- curve: TC multifasica (004)
  await p.goto(B + '/?prova#/caso/caso-tcia-004'); await aspetta(p, () => window.__dbg?.V?.img); await p.waitForTimeout(3000);
  await p.evaluate(() => { const V = window.__dbg.V; const i = V.serie.findIndex((s) => /portale/i.test(s.descrizione)); document.querySelectorAll('#lista-serie .s')[i]?.click(); }); await p.waitForTimeout(2500);
  await p.selectOption('#riquadri', '1'); await p.waitForTimeout(1500);
  await p.evaluate(() => document.querySelector('[data-tool="roi"]').click());
  await roi(p, 0, [0.28, 0.40], [0.33, 0.45]); await p.waitForTimeout(1500); await roi(p, 0, [0.62, 0.62], [0.67, 0.67]);
  await aspetta(p, () => document.querySelector('#btn-curve-tempo') && document.querySelectorAll('#misure-roi tbody tr').length >= 2, null, 60000);
  await p.click('#btn-curve-tempo'); await aspetta(p, () => !document.querySelector('#clin-pannello').hidden && document.querySelector('#clin-pannello svg'));
  t = await testo(p); es(/Curve intensità-tempo/.test(t), 'pannello delle curve con il grafico', t.slice(0, 140));
  await p.click('[data-modo="surrene"]'); t = await testo(p); es(/wash-out|adenoma|basale/.test(t), 'giudizio del surrene', t.slice(0, 220));
  await p.click('[data-modo="fegato"]'); t = await testo(p); es(/APHE|Iperenhancement/.test(t), 'confronto lesione / fegato', t.slice(0, 220));
  await p.screenshot({ path: D + '/curve-tc.png' });
  // ---------------------------------------------------------------- curve: RM dinamica (079)
  await p.close(); p = await utente(b); p.on('pageerror', (e) => err.push(e.message));
  await p.goto(B + '/?prova#/caso/caso-tcia-079'); await aspetta(p, () => window.__dbg?.V?.img); await p.waitForTimeout(3000);
  await p.evaluate(() => { const V = window.__dbg.V; const i = V.serie.findIndex((s) => /portale/i.test(s.descrizione)); document.querySelectorAll('#lista-serie .s')[i]?.click(); }); await p.waitForTimeout(2500);
  await p.selectOption('#riquadri', '1'); await p.waitForTimeout(1500);
  await p.evaluate(() => document.querySelector('[data-tool="roi"]').click());
  await roi(p, 0, [0.30, 0.42], [0.36, 0.48]);
  await aspetta(p, () => document.querySelector('#btn-curve-tempo'), null, 90000);
  await p.click('#btn-curve-tempo'); await aspetta(p, () => !document.querySelector('#clin-pannello').hidden && document.querySelector('#clin-pannello svg'));
  t = await testo(p); es(/tipo (I|II|III)/.test(t), 'RM dinamica: tipo di curva e enhancement iniziale', t.slice(0, 260));
  await p.screenshot({ path: D + '/curve-rm.png' });
  es(!err.length, 'nessun errore JS', err.join(' | '));
} finally { await b.close(); sim.kill(); }
console.log(ok + ' ok, ' + ko + ' ko');
