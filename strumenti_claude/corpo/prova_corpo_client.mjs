// 28/11: atlante del corpo nel visualizzatore gratuito: carica una TC, sceglie il modello, calcola su questo computer,
// misura tempo e processi e confronta il risultato con la segmentazione TotalSegmentator calcolata sul Mac.
//   node prova_corpo_client.mjs caso-tcia-021 veloce|preciso
import { spawn } from 'node:child_process'; import { createRequire } from 'node:module'; import fs from 'node:fs'; import path from 'node:path'; import zlib from 'node:zlib';
const CL = '/Volumes/Caloggero/piattaforma-quiz/cloud', CASI = '/Volumes/Caloggero/piattaforma-quiz/casi-free';
const { chromium } = createRequire(CL + '/test/package.json')('playwright');
const P = 8961 + Math.floor(Math.random() * 30), sim = spawn(process.execPath, [CL + '/test/simulatore.mjs'], { cwd: CL, env: { ...process.env, PORTA: String(P), CASI }, stdio: ['ignore', 'pipe', 'inherit'] });
await new Promise((ok) => sim.stdout.on('data', (d) => { if (/pronto/.test(d)) ok(); }));
const B = `http://localhost:${P}`, [caso = 'caso-tcia-021', modello = 'veloce'] = process.argv.slice(2), err = [];
const dcm = (d0) => { const f = []; const giro = (d) => { for (const e of fs.readdirSync(d, { withFileTypes: true })) { const x = path.join(d, e.name); if (e.isDirectory()) giro(x); else if (/\.dcm$/i.test(e.name)) f.push(x); } }; giro(d0); return f; };
const b = await chromium.launch({ args: ['--js-flags=--max-old-space-size=8192'] });
try {
  const p = await (await b.newContext({ locale: 'it-IT', viewport: { width: 1400, height: 900 } })).newPage();
  p.on('pageerror', (e) => err.push(e.message)); p.on('console', (m) => { if (m.type() === 'error') err.push(m.text()); });
  await p.goto(B + '/client/index.html?prova'); await p.waitForSelector('#vista-client:not([hidden])', { timeout: 30000 });
  await p.waitForSelector('#dlg-privacy-cl[open]', { timeout: 10000 }).then(() => p.click('#pr-accetto')).catch(() => {});
  await p.setInputFiles('#cl-file', dcm(path.join(CASI, caso, 'serie')));
  await p.waitForFunction(() => window.__dbg?.V?.img && location.hash === '#/caso/locale', null, { timeout: 120000 }); await p.waitForTimeout(2000);
  console.log('pulsante visibile', await p.isVisible('#btn-corpo'));
  await p.click('#btn-corpo'); await p.waitForSelector('#crp-avvia'); await p.waitForTimeout(800);
  console.log('pannello:', (await p.textContent('#crp-pannello')).replace(/\s+/g, ' ').slice(0, 700));
  await p.click(`input[name="crp-mod"][value="${modello}"]`);
  const t0 = Date.now(); await p.click('#crp-avvia');
  let ultimo = '';
  for (;;) {
    await p.waitForTimeout(2000);
    const tutto = await p.evaluate(() => document.querySelector('#crp-pannello')?.textContent.replace(/\s+/g, ' ')), st = tutto.slice(0, 220);
    if (st !== ultimo) { console.log(Math.round((Date.now() - t0) / 1000) + ' s:', st.slice(0, 170)); ultimo = st; }
    if (/Calcolato su questo computer|non riuscito/.test(tutto) || Date.now() - t0 > 900000) break;
  }
  const r = await p.evaluate(() => { const d = window.__crp.CRP.pronti.get([...window.__crp.CRP.pronti.keys()][0]); return d ? { geo: d.geo, lab: Array.from(d.lab), cl: d.cl } : null; });
  console.log('risultato:', r ? `${Object.keys(r.geo.etichette).length} strutture, griglia ${r.geo.dim}, ${JSON.stringify(r.cl)}` : 'nessuno');
  // nome sotto il puntatore e livello sulle vertebre in sagittale
  await p.click('[data-piano="sagittale"]').catch(() => {}); await p.waitForTimeout(2500);
  await p.screenshot({ path: `/Volumes/Caloggero/_viste/revisione/corpo_client_${modello}.png` });
  if (r) {
    // confronto con ia/<serie>.lab.gz del caso (stesso campionamento di corpo_riferimento.py)
    const ia = path.join(CASI, caso, 'ia'), f = fs.readdirSync(ia).find((x) => x.endsWith('.lab.gz')), g = JSON.parse(fs.readFileSync(path.join(ia, f.replace('.lab.gz', '.json'))));
    const L = zlib.gunzipSync(fs.readFileSync(path.join(ia, f))), [W, H, N] = g.dim, [w2, h2, n2] = r.geo.dim, s = r.geo.sp[0], o2 = r.geo.origine;
    let tot = 0, ug = 0; const dice = {};
    for (let t = 0; t < 400000; t++) {
      const q = Math.floor(Math.random() * L.length), i = q % W, j = Math.floor(q / W) % H, k = Math.floor(q / (W * H));
      const x = [0, 1, 2].map((c) => g.origine[c] + i * g.sp[0] * g.assi[0][c] + j * g.sp[1] * g.assi[1][c] + k * g.sp[2] * g.assi[2][c]);
      const c2 = Math.round((o2[0] - x[0]) / s), b2 = Math.round((o2[1] - x[1]) / s), a2 = Math.round((x[2] - o2[2]) / s);
      if (c2 < 0 || b2 < 0 || a2 < 0 || c2 >= w2 || b2 >= h2 || a2 >= n2) continue;
      const mio = r.geo.etichette[r.lab[(a2 * h2 + b2) * w2 + c2]] || '', loro = (L[q] ? g.etichette[L[q]] || '' : '').replace('kidney_cyst', 'kidney');
      if (!mio && !loro) continue; tot++; if (mio === loro) ug++;
      for (const n of [mio, loro]) if (n) dice[n] ||= [0, 0, 0];
      if (mio) dice[mio][0]++; if (loro) dice[loro][1]++; if (mio && mio === loro) dice[mio][2]++;
    }
    console.log(`accordo con la segmentazione del Mac: ${(100 * ug / tot).toFixed(1)}% (${tot} punti)`);
    console.log(['liver', 'spleen', 'aorta', 'vertebrae_L3', 'vertebrae_T12', 'rib_right_8', 'lung_lower_lobe_right', 'kidney_left'].filter((n) => dice[n]).map((n) => `${n} ${(2 * dice[n][2] / (dice[n][0] + dice[n][1])).toFixed(2)}`).join(' · '));
  }
} finally { console.log('errori JS:', err.length ? err.slice(0, 5).join(' | ') : 'nessuno'); await b.close(); sim.kill(); }
