// profilo_caso.mjs (3/12/2026): dove si blocca la pagina del caso su un PC modesto (CPU ×4, 1400×900).
// Apertura del caso (15 s) e primo scorrimento (40 passi di rotellina): compiti lunghi e funzioni con più tempo proprio
// (profilo CPU di Chrome). Uso: node profilo_caso.mjs [caso] [giri]
import { spawn } from 'node:child_process'; import { createRequire } from 'node:module'; import fs from 'node:fs';
const T = '/Volumes/Caloggero/piattaforma-quiz/cloud/test/', CASI = process.env.CASI || '/Volumes/Caloggero/piattaforma-quiz/casi-free';
const { chromium } = createRequire(T + 'package.json')('playwright');
const PORTA = 23000 + Math.floor(Math.random() * 400), B = `http://localhost:${PORTA}/?prova`;
const CASO = process.argv[2] || 'caso-tcia-001', GIRI = +(process.argv[3] || 3);
const sim = spawn(process.execPath, [T + 'simulatore.mjs'], { env: { ...process.env, PORTA: String(PORTA), CASI }, stdio: ['ignore', 'pipe', 'inherit'] });
await new Promise((r) => sim.stdout.on('data', (d) => { if (/pronto/.test(d)) r(); }));
const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
const riass = (l) => ({ tbt: Math.round(l.reduce((s, [, d]) => s + Math.max(0, d - 50), 0)), n: l.length, max: Math.round(Math.max(0, ...l.map((x) => x[1]))) });
const tot = { apertura: [], scorrimento: [] }, funzioni = new Map();
try {
  for (let g = 0; g < GIRI; g++) {
    const ctx = await b.newContext(process.env.TELEFONO ? { viewport: { width: 412, height: 823 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 } : { viewport: { width: 1400, height: 900 } }), p = await ctx.newPage();
    const err = []; p.on('pageerror', (e) => err.push(e.message));
    await p.goto(B + '#/'); await p.waitForSelector('[data-vai="codice"]', { timeout: 20000 });
    await p.click('[data-vai="codice"]'); await p.fill('#codice', 'admin-test-0000'); await p.press('#codice', 'Enter');
    await p.waitForSelector('#vista-elenco:not([hidden])', { timeout: 20000 });
    const cdp = await ctx.newCDPSession(p); await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
    if (process.env.TELEFONO) await cdp.send('Network.emulateNetworkConditions', { offline: false, latency: 150, downloadThroughput: 1.6e6 / 8, uploadThroughput: 750e3 / 8 });
    await p.evaluate(() => { window.__lunghi = []; new PerformanceObserver((l) => { for (const e of l.getEntries()) window.__lunghi.push([e.startTime, e.duration]); }).observe({ type: 'longtask' }); });
    await cdp.send('Profiler.enable'); await cdp.send('Profiler.setSamplingInterval', { interval: 500 }); await cdp.send('Profiler.start');
    const t0 = await p.evaluate(() => performance.now());
    await p.evaluate((c) => { location.hash = '#/caso/' + c; }, CASO);
    await p.waitForTimeout(15000);
    const l1 = await p.evaluate((t) => window.__lunghi.filter((x) => x[0] >= t), t0);
    const t1 = await p.evaluate(() => performance.now());
    const box = await p.locator('#canvas').boundingBox();
    if (box && !process.env.TELEFONO) { await p.mouse.move(box.x + box.width / 2, box.y + box.height / 2); for (let i = 0; i < 40; i++) { await p.mouse.wheel(0, 120); await p.waitForTimeout(40); } }
    else if (box) { for (let i = 0; i < 40; i++) await p.evaluate(() => window.__dbg?.vaiImmagine?.(1) ?? document.querySelector('#canvas')?.dispatchEvent(new WheelEvent('wheel', { deltaY: 120, bubbles: true, cancelable: true }))); }
    await p.waitForTimeout(1500);
    const l2 = await p.evaluate((t) => window.__lunghi.filter((x) => x[0] >= t), t1);
    const { profile } = await cdp.send('Profiler.stop');
    // tempo proprio per funzione (campioni × intervallo medio)
    const nodi = new Map(profile.nodes.map((n) => [n.id, n])), conta = new Map();
    for (const id of profile.samples) conta.set(id, (conta.get(id) || 0) + 1);
    const dt = (profile.endTime - profile.startTime) / 1000 / profile.samples.length;
    for (const [id, c] of conta) { const f = nodi.get(id).callFrame; if (!f.url && /^\(/.test(f.functionName)) continue;
      const k = `${f.functionName || '(anonima)'} ${f.url.split('/').pop()}:${f.lineNumber + 1}`; funzioni.set(k, (funzioni.get(k) || 0) + c * dt); }
    const a = riass(l1), s = riass(l2); tot.apertura.push(a.tbt); tot.scorrimento.push(s.tbt);
    console.log(`giro ${g + 1}: apertura blocco ${a.tbt} ms (${a.n} lunghi, max ${a.max}); scorrimento blocco ${s.tbt} ms (${s.n} lunghi, max ${s.max})${err.length ? ' ERRORI ' + err.join(' | ') : ''}`);
    await ctx.close();
  }
  const med = (v) => v.slice().sort((x, y) => x - y)[v.length >> 1];
  console.log(`MEDIANA apertura ${med(tot.apertura)} ms, scorrimento ${med(tot.scorrimento)} ms`);
  console.log('funzioni con più tempo proprio (ms, somma dei giri):');
  for (const [k, v] of [...funzioni].sort((x, y) => y[1] - x[1]).slice(0, 30)) console.log(String(Math.round(v)).padStart(7), k);
  if (process.env.JSON) fs.writeFileSync(process.env.JSON, JSON.stringify({ tot, funzioni: [...funzioni] }));
} finally { await b.close(); sim.kill(); }
