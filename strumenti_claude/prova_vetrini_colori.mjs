// prova_vetrini_colori.mjs: «Colori uniformi (H&E)» nel pannello Colore dei vetrini (normalizzazione di Macenko).
// Vetrini di esempio dal simulatore: Hamamatsu NDPI (fondo beige) e ARGOS AVS (lilla) si avvicinano di colore; un
// tricromico (Ventana BIF) e un'immunoistochimica (Olympus VSI) vengono rifiutati con l'avviso; nessun errore.
import { spawn } from 'node:child_process'; import { createRequire } from 'node:module';
const T = '/Volumes/Caloggero/piattaforma-quiz/cloud/test/'; const pw = createRequire(T + 'package.json')('playwright');
const PORTA = +process.env.PORTA_PROVA || 23787, B = `http://localhost:${PORTA}`;
const sim = spawn(process.execPath, [T + 'simulatore.mjs'], { env: { ...process.env, PORTA: String(PORTA) }, stdio: ['ignore', 'pipe', 'ignore'] });
await new Promise((r) => sim.stdout.on('data', (d) => { if (/pronto/.test(d)) r(); }));
const b = await pw[process.env.BROWSER || 'chromium'].launch();
let ok = 0, ko = 0; const esito = (c, m, d = '') => { if (c) ok++; else ko++; console.log(`${c ? 'OK' : 'KO'}  ${m}${d !== '' ? ' → ' + d : ''}`); };
const media = {};
try {
  for (const id of ['hamamatsu-ndpi', 'argos-avs', 'ventana-bif', 'olympus-vsi']) {
    const ctx = await b.newContext({ viewport: { width: 900, height: 650 }, locale: 'it-IT' });
    await ctx.addInitScript(() => { try { localStorage.setItem('rq-cl-privacy-1', '1'); } catch {} });
    const p = await ctx.newPage(); const err = []; p.on('pageerror', (e) => err.push(e.message));
    await p.goto(B + '/client/index.html'); await p.waitForSelector('#cl-esempio-box:not([hidden])');
    await p.selectOption('#cl-esempio-formato', id); await p.click('#cl-esempio-vetrino');
    await p.waitForFunction(() => window.__dbg?.VT?.viewer?.world?.getItemCount() === 1, null, { timeout: 60000 });
    const pieno = async () => { await p.waitForTimeout(400); await p.waitForFunction(() => window.__dbg.VT.viewer.world.getItemAt(0).getFullyLoaded(), null, { timeout: 60000 }).catch(() => {}); await p.waitForTimeout(600); };
    await pieno();
    // colore medio del tessuto (pixel non grigi del fondo della vista) nella vista d'insieme
    const tessuto = () => p.evaluate(() => { const cv = document.querySelector('.vt-osd canvas'), d = cv.getContext('2d').getImageData(0, 0, cv.width, cv.height).data; let n = 0; const s = [0, 0, 0];
      for (let i = 0; i < d.length; i += 16) { const mx = Math.max(d[i], d[i + 1], d[i + 2]), mn = Math.min(d[i], d[i + 1], d[i + 2]); if (mx - mn > 25 && mx < 235) { s[0] += d[i]; s[1] += d[i + 1]; s[2] += d[i + 2]; n++; } } return n > 50 ? s.map((x) => x / n) : null; });
    const prima = await tessuto();
    await p.click('.vt-colore-b'); await p.check('.vt-norm'); await p.waitForTimeout(2500); await pieno();
    const nota = await p.$eval('.vt-col-nota', (e) => e.textContent), attivo = await p.$eval('.vt-norm', (e) => e.checked), dopo = await tessuto();
    if (id === 'ventana-bif' || id === 'olympus-vsi') esito(!attivo && /non uniformabili/.test(nota), `${id}: non è un'ematossilina-eosina, rifiutato con l'avviso`, nota);
    else { esito(attivo && /stima visiva/.test(nota), `${id}: colori uniformi attivi, con l'avviso «stima visiva»`, nota); media[id] = [prima, dopo]; }
    esito(!err.length, `${id}: nessun errore`, err.slice(0, 2).join(' | '));
    await ctx.close();
  }
  const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
  const [n, a] = [media['hamamatsu-ndpi'], media['argos-avs']];
  if (n?.[0] && a?.[0] && n[1] && a[1]) { const d0 = dist(n[0], a[0]), d1 = dist(n[1], a[1]); esito(d1 < d0 * 0.7, 'NDPI e ARGOS più simili dopo la normalizzazione', `distanza del colore medio del tessuto ${d0.toFixed(0)} → ${d1.toFixed(0)}`); }
  else esito(false, 'colore medio del tessuto misurabile', JSON.stringify(media));
} catch (e) { esito(false, 'prova interrotta', e.message.split('\n')[0]); }
console.log(`\n${ok} superati, ${ko} non superati`);
await b.close(); sim.kill(); process.exit(ko ? 1 : 0);
