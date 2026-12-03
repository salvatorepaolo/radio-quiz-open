// prova_contorno.mjs (3/12/2026): domanda sulla figura con contorno e misura, nel browser (simulatore, Playwright).
// Il docente imposta il modo, lo studente (qui l'amministratore) contorna e misura trascinando sul canvas.
import { spawn } from 'node:child_process'; import { createRequire } from 'node:module';
const T = '/Volumes/Caloggero/piattaforma-quiz/cloud/test/', CASI = '/Volumes/Caloggero/piattaforma-quiz/casi-free';
const { chromium } = createRequire(T + 'package.json')('playwright');
const PORTA = 23500 + Math.floor(Math.random() * 400), B = `http://localhost:${PORTA}/?prova`, CASO = process.argv[2] || 'caso-tcia-001';
const sim = spawn(process.execPath, [T + 'simulatore.mjs'], { env: { ...process.env, PORTA: String(PORTA), CASI }, stdio: ['ignore', 'pipe', 'inherit'] });
await new Promise((r) => sim.stdout.on('data', (d) => { if (/pronto/.test(d)) r(); }));
const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
try {
  const p = await (await b.newContext({ viewport: { width: 1400, height: 900 } })).newPage();
  const err = []; p.on('pageerror', (e) => err.push(e.message));
  await p.goto(B + '#/'); await p.waitForSelector('[data-vai="codice"]');
  await p.click('[data-vai="codice"]'); await p.fill('#codice', 'admin-test-0000'); await p.press('#codice', 'Enter');
  await p.waitForSelector('#vista-elenco:not([hidden])');
  for (const modo of ['contorno', 'misura']) {
    const serie = await p.evaluate(async ([c, modo]) => {
      const comp = await (await fetch(`/api/casi/${c}/completo`)).json();
      const s = (await (await fetch(`/casi/${c}/serie.json`).catch(() => null))?.json?.().catch(() => null)) || null;
      const serie = Number.isInteger(comp.vista?.serie) ? comp.vista.serie : 0;
      const vista = { ...(comp.vista || {}), serie, idx: comp.vista?.idx || 0, segno: { a: { x: 150, y: 150 }, b: { x: 250, y: 250 } }, misura: { tipo: 'linea', a: { x: 150, y: 200 }, b: { x: 250, y: 200 }, sp: [0.7, 0.7] } };
      const r = await fetch(`/api/casi/${c}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ...comp, vista, localizza: true, localizza_modo: modo }) });
      return [r.status, serie, !!s];
    }, [CASO, modo]);
    await p.evaluate((c) => { location.hash = '#/elenco'; setTimeout(() => { location.hash = '#/caso/' + c; }, 300); }, CASO);
    await p.waitForSelector('#q-loc:not([hidden])', { timeout: 30000 }); await p.waitForTimeout(4000);
    const prima = await p.textContent('#btn-punta');
    await p.click('#btn-punta'); await p.waitForTimeout(1500);
    const box = await p.locator('#canvas').boundingBox(), cx = box.x + box.width / 2, cy = box.y + box.height / 2;
    await p.mouse.move(cx + 60, cy); await p.mouse.down();
    if (modo === 'contorno') for (let i = 1; i <= 30; i++) await p.mouse.move(cx + 60 * Math.cos(i / 30 * 2 * Math.PI), cy + 60 * Math.sin(i / 30 * 2 * Math.PI), { steps: 2 });
    else await p.mouse.move(cx - 60, cy, { steps: 10 });
    await p.mouse.up(); await p.waitForTimeout(500);
    const testo = await p.textContent('#q-loc-testo'), dopo = await p.textContent('#btn-punta');
    await p.screenshot({ path: `/tmp/prova_${modo}.png` });
    console.log(modo, 'POST', serie, '|', prima, '→', dopo, '|', testo);
  }
  console.log(err.length ? 'ERRORI ' + err.join(' | ') : 'nessun errore nella pagina');
} finally { await b.close(); sim.kill(); }
