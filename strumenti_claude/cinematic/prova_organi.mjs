// organi colorati (segmentazione IA del caso) nel 3D con le tre rese: standard, cinematic, intenso
import { spawn } from 'node:child_process'; import { createRequire } from 'node:module'; import fs from 'node:fs';
const CL = '/Volumes/Caloggero/piattaforma-quiz/cloud', CASI = '/Volumes/Caloggero/piattaforma-quiz/casi-free', OUT = '/Volumes/Caloggero/strumenti_claude/cinematic/schermate';
const { chromium } = createRequire(CL + '/test/package.json')('playwright');
const P = 8953, sim = spawn(process.execPath, [CL + '/test/simulatore.mjs'], { cwd: CL, env: { ...process.env, PORTA: String(P), CASI }, stdio: ['ignore', 'pipe', 'inherit'] });
await new Promise((ok) => sim.stdout.on('data', (d) => { if (/pronto/.test(d)) ok(); }));
const B = `http://localhost:${P}/`, [caso = 'caso-tcia-103', voce = 'ia:tutto'] = process.argv.slice(2), err = [];
const b = await chromium.launch({ args: ['--enable-gpu', '--use-angle=metal', '--ignore-gpu-blocklist'] });
try {
  const p = await (await b.newContext({ locale: 'it-IT', viewport: { width: 1500, height: 950 } })).newPage();
  p.on('pageerror', (e) => err.push(e.message)); p.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') err.push(m.text()); });
  await p.goto(B + '?prova#/'); await p.waitForSelector('[data-vai="codice"]', { timeout: 15000 });
  await p.click('[data-vai="codice"]'); await p.fill('#codice', 'admin-test-0000'); await p.press('#codice', 'Enter');
  await p.waitForSelector('#vista-elenco:not([hidden])', { timeout: 15000 });
  await p.goto(B + `?prova#/caso/${caso}`); await p.waitForSelector('#vista-caso:not([hidden])'); await p.waitForTimeout(2500);
  await p.click('#modo-mpr');
  await p.waitForFunction(() => window.__dbg?.MPR?.attivo && document.querySelectorAll('#mpr canvas').length >= 3, null, { timeout: 120000 });
  await p.waitForSelector('#mpr-preset optgroup option', { state: 'attached', timeout: 180000 }); await p.waitForFunction(() => document.querySelector('#mpr-stato').hidden, null, { timeout: 180000 });
  await p.selectOption('#mpr-preset', 'CT-Bone'); await p.waitForFunction(() => document.querySelector('#mpr-stato').hidden, null, { timeout: 180000 });
  await p.waitForSelector(`#mpr-seg option[value="${voce}"]`, { state: 'attached', timeout: 60000 });
  await p.evaluate((v) => { const s = document.querySelector('#mpr-seg'); s.value = v; s.dispatchEvent(new Event('change', { bubbles: true })); }, voce); await p.waitForTimeout(1000);
  await p.waitForFunction(() => document.querySelector('#mpr-stato').hidden, null, { timeout: 180000 }); await p.waitForTimeout(2000);
  console.log('diag', JSON.stringify(await p.evaluate(() => window.__dbg.MPR.modulo.diag3d())).slice(0, 900));
  const cella = await p.$('#vp-3d');
  for (const r of ['', 'morbido', 'intenso']) {
    await p.selectOption('#mpr-resa', r); await p.evaluate(() => { document.querySelector('#mpr-info').hidden = true; }); await p.waitForTimeout(2500);
    await cella.screenshot({ path: `${OUT}/org_${caso}_${voce.replace(/:/g, '-')}_${r || 'standard'}.png` }); console.log('schermata', r || 'standard');
  }
} finally { console.log('errori JS:', err.length ? err.slice(0, 5).join(' | ') : 'nessuno'); await b.close(); sim.kill(); }
