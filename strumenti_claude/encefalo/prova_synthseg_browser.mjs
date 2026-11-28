// SynthSeg nel browser (visualizzatore gratuito): carica un esame, sceglie il modello nel pannello, misura tempo e risultato
import { spawn } from 'node:child_process'; import { createRequire } from 'node:module'; import fs from 'node:fs'; import path from 'node:path';
const CL = '/Volumes/Caloggero/piattaforma-quiz/cloud', CASI = '/Volumes/Caloggero/piattaforma-quiz/casi-free';
const { chromium } = createRequire(CL + '/test/package.json')('playwright');
const P = 8951, sim = spawn(process.execPath, [CL + '/test/simulatore.mjs'], { cwd: CL, env: { ...process.env, PORTA: String(P), CASI }, stdio: ['ignore', 'pipe', 'inherit'] });
await new Promise((ok) => sim.stdout.on('data', (d) => { if (/pronto/.test(d)) ok(); }));
const B = `http://localhost:${P}`, [dir, modello = 'synthseg'] = process.argv.slice(2), err = [];
const dcm = (d0) => { const f = []; const giro = (d) => { for (const e of fs.readdirSync(d, { withFileTypes: true })) { const x = path.join(d, e.name); if (e.isDirectory()) giro(x); else if (/\.dcm$/i.test(e.name)) f.push(x); } }; giro(d0); return f; };
const b = await chromium.launch({ args: ['--js-flags=--max-old-space-size=8192'] });
try {
  const p = await (await b.newContext({ locale: 'it-IT', viewport: { width: 1400, height: 900 } })).newPage();
  p.on('pageerror', (e) => err.push(e.message)); p.on('console', (m) => { if (m.type() === 'error') err.push(m.text()); });
  await p.goto(B + '/client/index.html?prova'); await p.waitForSelector('#vista-client:not([hidden])', { timeout: 30000 });
  await p.waitForSelector('#dlg-privacy-cl[open]', { timeout: 10000 }).then(() => p.click('#pr-accetto')).catch(() => {});
  await p.setInputFiles('#cl-file', dcm(path.join(CASI, dir, 'serie')));
  await p.waitForFunction(() => window.__dbg?.V?.img && location.hash === '#/caso/locale', null, { timeout: 120000 }); await p.waitForTimeout(2000);
  await p.click('#btn-atlante'); await p.waitForSelector('#atl-avvia');
  const modelli = await p.$$eval('input[name="atl-mod"]', (r) => r.map((x) => x.value));
  console.log('modelli proposti:', modelli.join(', '), '| memoria dichiarata', await p.evaluate(() => navigator.deviceMemory));
  await p.click(`input[name="atl-mod"][value="${modello}"]`); await p.waitForTimeout(300);
  console.log('testo pannello:', (await p.textContent('#atl-pannello')).replace(/\s+/g, ' ').slice(0, 900));
  const t0 = Date.now(); await p.click('#atl-avvia');
  let ultimo = '';
  for (;;) {
    await p.waitForTimeout(5000);
    const st = await p.evaluate(() => document.querySelector('#atl-pannello')?.textContent.replace(/\s+/g, ' ').slice(0, 200));
    if (st !== ultimo) { console.log(Math.round((Date.now() - t0) / 1000) + ' s:', st.slice(0, 160)); ultimo = st; }
    if (await p.$('#atl-pannello .atl-qual') || /non riuscito/.test(st) || Date.now() - t0 > 900000) break;
  }
  const q = await p.evaluate(() => { const A = window.__atl, d = A.atlanteDi(window.__dbg.P(0).sIdx); return d ? { etichette: Object.keys(d.geo.etichette).length, ss: d.geo.synthseg, modello: d.geo.modello } : null; });
  console.log('fine dopo', Math.round((Date.now() - t0) / 1000), 's:', JSON.stringify(q), '|', (await p.textContent('#atl-pannello .atl-qual').catch(() => '')));
  await p.screenshot({ path: '/tmp/ss/browser_' + modello + '.png' });
} finally { console.log('errori JS:', err.length ? err.slice(0, 5).join(' | ') : 'nessuno'); await b.close(); sim.kill(); }
