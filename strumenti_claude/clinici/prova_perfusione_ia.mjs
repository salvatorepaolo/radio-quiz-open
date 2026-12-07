// prova nel browser: perfusione TC con la rete neurale (perfusione-ia.js) sul caso 211 (UniToBrain MOL-003)
process.env.CASI_CL = '/Volumes/Disco_dati/_perfusione_ia/casi_prova'; process.env.PORTA_CL = '19813'; process.env.WEB_CL = '/Volumes/Caloggero/piattaforma-quiz/cloud/web';
const { avvia, chromium, utente, B, aspetta } = await import('./comune_cl.mjs'); const fs = await import('node:fs');
const D = '/Volumes/Caloggero/strumenti_claude/clinici/foto'; fs.mkdirSync(D, { recursive: true });
const sim = await avvia(), b = await chromium.launch(); let ok = 0, ko = 0; const es = (c, m, d = '') => { c ? ok++ : ko++; console.log((c ? 'OK ' : 'KO ') + m + (d ? ' → ' + d : '')); };
const err = [];
try {
  const p = await utente(b); p.on('pageerror', (e) => err.push(e.message)); p.on('console', (m) => { if (m.type() === 'error') err.push(m.text().slice(0, 200)); });
  await p.goto(B + '/?prova#/caso/caso-tcia-211'); await aspetta(p, () => window.__dbg?.V?.img, null, 240000); await p.waitForTimeout(2500);
  await p.evaluate(() => document.querySelector('#btn-perfusione').click());
  await aspetta(p, () => !document.querySelector('#clin-pannello').hidden && /Perfusione/.test(document.querySelector('#clin-pannello').innerText), null, 180000);
  const testo0 = await p.evaluate(() => document.querySelector('#clin-pannello').innerText.replace(/\s+/g, ' '));
  const req = await p.evaluate(() => { const d = document.querySelector('#clin-pannello .clin-req'); return d ? d.textContent.replace(/\s+/g, ' ') : ''; });
  console.log('requisiti:', req);
  es(/Cosa serve all'esame/.test(req) && /almeno 8 tempi/.test(req) && /89 immagini in 45 secondi/.test(req), 'riquadro «Cosa serve all\'esame» presente');
  es(/Questo esame: \d+ tempi per posizione/.test(req), 'controllo dell\'esame aperto');
  await aspetta(p, () => !!document.querySelector('[data-metodo="ia"]'), null, 20000).catch(() => {});
  es(await p.evaluate(() => !!document.querySelector('[data-metodo="ia"]')), 'pulsante «Rete neurale» presente');
  const t0 = Date.now();
  await p.click('[data-metodo="ia"]');
  await aspetta(p, () => /Delay ≥ 3 s/.test(document.querySelector('#clin-pannello').innerText), null, 180000);
  const sec = (Date.now() - t0) / 1000;
  const testo = await p.evaluate(() => document.querySelector('#clin-pannello').innerText.replace(/\s+/g, ' '));
  console.log('tempo rete', sec.toFixed(1), 's'); console.log('classico:', testo0.slice(testo0.indexOf('Core'), testo0.indexOf('Core') + 80)); console.log('rete:', testo.slice(0, 420));
  es(sec < 120, 'mappe della rete in meno di 2 minuti', sec.toFixed(1) + ' s');
  const st = await p.evaluate(() => { const V = window.__dbg.V, k = V.pannelli.findIndex((q) => q.img?.mappaPerf); return { k, tipo: V.pannelli[k]?.img?.mappaPerf?.tipo, frames: V.pannelli[k]?.frames.length, w: V.pannelli[k]?.img?.cols }; });
  es(st.k >= 0 && st.frames === 8 && st.w === 256, 'mappe della rete nel secondo riquadro, 8 strati 256×256', JSON.stringify(st));
  await p.screenshot({ path: D + '/perfia-delay.png' });
  for (const m of ['cbf', 'cbv', 'mtt', 'ttp', 'sintesi']) { await p.click(`[data-mappa="${m}"]`); await p.waitForTimeout(800); await p.screenshot({ path: `${D}/perfia-${m}.png` }); }
  await p.click('[data-metodo="classico"]'); await p.waitForTimeout(1500);
  es(/Tmax &gt; 6 s|Tmax > 6 s/.test(await p.evaluate(() => document.querySelector('#clin-pannello').innerText)), 'ritorno alla deconvoluzione');
  await p.click('[data-metodo="ia"]'); await p.waitForTimeout(1500);
  es(/Delay ≥ 3 s/.test(await p.evaluate(() => document.querySelector('#clin-pannello').innerText)), 'di nuovo la rete, senza ricalcolo');
  es(!err.length, 'nessun errore JS', err.join(' | '));
} finally { await b.close(); sim.kill(); }
console.log(ok + ' ok, ' + ko + ' ko');
