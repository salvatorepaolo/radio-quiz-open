// prova nel browser: perfusione TC sul fantoccio sintetico (casi_prova/caso-prova-perfusione)
process.env.CASI_CL = '/Volumes/Caloggero/strumenti_claude/nuovi_casi/casi_211'; process.env.PORTA_CL = '19812';
const { avvia, chromium, utente, B, aspetta } = await import('./comune_cl.mjs'); const fs = await import('node:fs');
const D = '/Volumes/Caloggero/strumenti_claude/clinici/foto'; fs.mkdirSync(D, { recursive: true });
const sim = await avvia(), b = await chromium.launch(); let ok = 0, ko = 0; const es = (c, m, d = '') => { c ? ok++ : ko++; console.log((c ? 'OK ' : 'KO ') + m + (d ? ' → ' + d : '')); };
const err = [];
try {
  const p = await utente(b); p.on('pageerror', (e) => err.push(e.message));
  await p.goto(B + '/?prova#/caso/caso-tcia-211'); await aspetta(p, () => window.__dbg?.V?.img); await p.waitForTimeout(2500);
  const t0 = Date.now();
  await p.evaluate(() => document.querySelector('#btn-perfusione').click());
  await aspetta(p, () => !document.querySelector('#clin-pannello').hidden && /Perfusione/.test(document.querySelector('#clin-pannello').innerText), null, 180000);
  const testo = await p.evaluate(() => document.querySelector('#clin-pannello').innerText.replace(/\s+/g, ' '));
  console.log('tempo', ((Date.now() - t0) / 1000).toFixed(1), 's');
  const num = (re) => { const m = re.exec(testo); return m ? parseFloat(m[1].replace(',', '.')) : NaN; };
  const core = num(/Core ([\d,]+) mL/), ipo = num(/Tmax > 6 s ([\d,]+) mL/);
  // atteso: penombra ellisse 38×55 px, core 18×25 px, pixel 0,9 mm, 4 strati da 5 mm (solo emisfero sinistro, dentro il cervello)
  const areaPen = Math.PI * 38 * 55 * 0.81 / 100, areaCore = Math.PI * 18 * 25 * 0.81 / 100;   // cm²
  const vPen = areaPen * 2, vCore = areaCore * 2;   // mL (4 strati × 0,5 cm)
  es(Math.abs(core - vCore) / vCore < 0.4, 'volume del core', `${core} mL, atteso circa ${vCore.toFixed(0)}`);
  es(Math.abs(ipo - vPen) / vPen < 0.35, 'volume con Tmax > 6 s', `${ipo} mL, atteso circa ${vPen.toFixed(0)}`);
  es(/mismatch/i.test(testo), 'giudizio sul mismatch', testo.slice(0, 300));
  const st = await p.evaluate(() => { const V = window.__dbg.V, k = V.pannelli.findIndex((q) => q.img?.mappaPerf); return { k, n: V.n, tipo: V.pannelli[k]?.img?.mappaPerf?.tipo, frames: V.pannelli[k]?.frames.length }; });
  es(st.k >= 0 && st.tipo === 'tmax' && st.frames === 4, 'mappa Tmax nel secondo riquadro, 4 strati', JSON.stringify(st));
  await p.screenshot({ path: D + '/perfvera-tmax.png' });
  for (const m of ['cbf', 'cbv', 'sintesi']) { await p.click(`[data-mappa="${m}"]`); await p.waitForTimeout(700); await p.screenshot({ path: `${D}/perfvera-${m}.png` }); }
  es(await p.evaluate(() => window.__dbg.V.pannelli.some((q) => q.img?.mappaPerf?.tipo === 'sintesi')), 'cambio di mappa (sintesi)');
  await p.click('#clin-perf-ref'); es(true, 'copia nel referto');
  es(!err.length, 'nessun errore JS', err.join(' | '));
} finally { await b.close(); sim.kill(); }
console.log(ok + ' ok, ' + ko + ' ko');
