// resa cinematic del 3D (28/11): apre un esame nel visualizzatore gratuito, sceglie un preset 3D e confronta standard /
// cinematic / cinematic intenso (schermate del riquadro 3D e tempo di disegno durante la rotazione)
import { spawn } from 'node:child_process'; import { createRequire } from 'node:module'; import fs from 'node:fs'; import path from 'node:path';
const CL = '/Volumes/Caloggero/piattaforma-quiz/cloud', CASI = '/Volumes/Caloggero/piattaforma-quiz/casi-free', OUT = '/Volumes/Caloggero/strumenti_claude/cinematic/schermate';
fs.mkdirSync(OUT, { recursive: true });
const { chromium } = createRequire(CL + '/test/package.json')('playwright');
const P = 8952, sim = spawn(process.execPath, [CL + '/test/simulatore.mjs'], { cwd: CL, env: { ...process.env, PORTA: String(P), CASI }, stdio: ['ignore', 'pipe', 'inherit'] });
await new Promise((ok) => sim.stdout.on('data', (d) => { if (/pronto/.test(d)) ok(); }));
const B = `http://localhost:${P}`, [dir, serie = '', preset = ''] = process.argv.slice(2), err = [];
const dcm = (d0) => { const f = []; const giro = (d) => { for (const e of fs.readdirSync(d, { withFileTypes: true })) { const x = path.join(d, e.name); if (e.isDirectory()) giro(x); else if (/\.dcm$/i.test(e.name)) f.push(x); } }; giro(d0); return f; };
const b = await chromium.launch({ args: ['--js-flags=--max-old-space-size=8192', '--enable-gpu', '--use-angle=metal', '--ignore-gpu-blocklist'] });
try {
  const p = await (await b.newContext({ locale: 'it-IT', viewport: { width: 1500, height: 950 } })).newPage();
  p.on('pageerror', (e) => err.push(e.message)); p.on('console', (m) => { if (m.type() === 'error' || /cinematic/.test(m.text())) err.push(m.text()); });
  await p.goto(B + '/client/index.html?prova'); await p.waitForSelector('#vista-client:not([hidden])', { timeout: 30000 });
  await p.waitForSelector('#dlg-privacy-cl[open]', { timeout: 10000 }).then(() => p.click('#pr-accetto')).catch(() => {});
  await p.setInputFiles('#cl-file', dcm(path.join(CASI, dir, 'serie', serie)));
  await p.waitForFunction(() => window.__dbg?.V?.img && location.hash === '#/caso/locale', null, { timeout: 120000 }); await p.waitForTimeout(1500);
  console.log('GPU:', await p.evaluate(() => { const g = document.createElement('canvas').getContext('webgl2'), e = g?.getExtension('WEBGL_debug_renderer_info'); return e ? g.getParameter(e.UNMASKED_RENDERER_WEBGL) : '?'; }));
  await p.click('#modo-mpr');
  await p.waitForSelector('#mpr-preset optgroup option', { state: 'attached', timeout: 180000 }); await p.waitForFunction(() => document.querySelector('#mpr-stato').hidden, null, { timeout: 180000 });
  const voci = await p.$$eval('#mpr-preset optgroup option', (o) => o.map((x) => x.value)); console.log('preset:', voci.join(', '));
  await p.selectOption('#mpr-preset', preset || voci[0]);
  await p.waitForFunction(() => document.querySelector('#mpr-stato').hidden, null, { timeout: 180000 }); await p.waitForTimeout(1500);
  console.log('selettore resa visibile:', await p.evaluate(() => !document.querySelector('#mpr-resa').hidden));
  const cella = await p.$('#vp-3d');
  if (process.env.VARIANTI) {
  // varianti per tarare (VARIANTI in JSON): ognuna sostituisce i parametri di «morbido»
  const V = JSON.parse(process.env.VARIANTI || '{}'), cella2 = await p.$('#vp-3d');
  await p.evaluate(() => { document.querySelector('#mpr-info').hidden = true; });
  await p.selectOption('#mpr-resa', ''); await p.waitForTimeout(2000); await cella2.screenshot({ path: `${OUT}/var_standard.png` });
  for (const [nome, v] of Object.entries(V)) {
    await p.evaluate((v) => { const m = window.__dbg.MPR.modulo; Object.assign(m.CINEMA.morbido, v); m.cinematic3d(null); m.cinematic3d('morbido'); }, v);
    await p.waitForTimeout(2500); await cella2.screenshot({ path: `${OUT}/var_${nome}.png` }); console.log('variante', nome);
  }
  } else {
  await p.evaluate(() => { document.querySelector('#mpr-info').textContent = ''; });
  for (const r of ['', 'morbido', 'intenso']) {   // schermate a camera ferma
    await p.selectOption('#mpr-resa', r); await p.evaluate(() => { document.querySelector('#mpr-info').hidden = true; }); await p.waitForTimeout(2500);
    await cella.screenshot({ path: `${OUT}/${dir}_${preset || voci[0]}_${r || 'standard'}.png` });
  }
  for (const r of ['', 'morbido', 'intenso']) {
    await p.selectOption('#mpr-resa', r); await p.waitForTimeout(1500);
    // tempo di disegno: 20 rotazioni della camera, ognuna aspetta il fotogramma disegnato
    const ms = await p.evaluate(async () => {
      const el = document.querySelector('#vp-3d'); let n = 0; const f = () => n++; el.addEventListener('CORNERSTONE_IMAGE_RENDERED', f);
      const t = performance.now(), box = el.getBoundingClientRect();
      for (let i = 0; i < 20; i++) { const x = box.x + box.width / 2; el.dispatchEvent(new MouseEvent('mousedown', { bubbles: true, clientX: x, clientY: box.y + box.height / 2, button: 0, buttons: 1 }));
        document.dispatchEvent(new MouseEvent('mousemove', { bubbles: true, clientX: x + 8, clientY: box.y + box.height / 2, buttons: 1 })); document.dispatchEvent(new MouseEvent('mouseup', { bubbles: true, clientX: x + 8, clientY: box.y + box.height / 2 }));
        await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))); }
      el.removeEventListener('CORNERSTONE_IMAGE_RENDERED', f); return { ms: Math.round((performance.now() - t) / 20), disegni: n };
    });
    console.log('resa', r || 'standard', JSON.stringify(ms), '| info:', (await p.textContent('#mpr-info')).slice(0, 90));
  }
  }
  await p.selectOption('#mpr-resa', 'morbido');
  console.log('localStorage:', await p.evaluate(() => localStorage.getItem('rq-3d-resa')));
} finally { console.log('errori JS:', err.length ? err.slice(0, 5).join(' | ') : 'nessuno'); await b.close(); sim.kill(); }
