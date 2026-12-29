// prova_doppler_client.mjs (29/12/2026): lo strumento Doppler nel visualizzatore scaricabile, sui file originali. uso: node prova_doppler_client.mjs <cartella DICOM> <cartella schermate>
import { spawn } from 'node:child_process'; import { createRequire } from 'node:module'; import path from 'node:path'; import fs from 'node:fs'; import { fileURLToPath } from 'node:url';
const T = path.join(path.dirname(fileURLToPath(import.meta.url)), '../../piattaforma-quiz/cloud/test/'), [S, OUT] = process.argv.slice(2);
const { chromium } = createRequire(T + 'package.json')('playwright'), PORTA = 23367, B = `http://localhost:${PORTA}`;
const sim = spawn(process.execPath, [T + 'simulatore.mjs'], { env: { ...process.env, PORTA: String(PORTA) }, stdio: ['ignore', 'pipe', 'inherit'] });
await new Promise((r) => sim.stdout.on('data', (d) => { if (/pronto/.test(d)) r(); }));
const b = await chromium.launch(), c = await b.newContext({ viewport: { width: 1500, height: 950 } }), p = await c.newPage(); let guai = 0; p.on('pageerror', (e) => { guai++; console.log('errore JS', e.message); });
await c.addInitScript(() => localStorage.setItem('rq-cl-privacy-1', '1')); await p.goto(B + '/client/index.html'); await p.waitForSelector('#vista-client:not([hidden])', { timeout: 60000 }); await p.waitForTimeout(1000);
await p.setInputFiles('input[type=file][multiple]:not([webkitdirectory])', fs.readdirSync(S).filter((f) => f.endsWith('.dcm')).map((f) => path.join(S, f)));
await p.waitForFunction(() => window.__dbg?.P?.(0)?.img, null, { timeout: 60000 });
await p.evaluate(async () => { const f = window.__dbg.P(0); for (let i = 0; i < f.frames.length; i++) { await window.__dbg.mostraDi(0, i); if (f.img.zone?.some((z) => z.formato === 3)) break; } document.querySelector('[data-tool="doppler"]').click(); });
await p.waitForSelector('#dop-vaso'); const i = await p.evaluate(() => window.__dbg.P(0).idx);
for (const [y, x] of [[414, 564], [538, 654]]) { const q = await p.evaluate(([x, y]) => { const r = document.querySelector('#canvas').getBoundingClientRect(), s = window.__dbg.aSchermo(window.__dbg.geo(0), { x: x - 0.5, y: y - 0.5 }); return [r.left + s.x, r.top + s.y]; }, [x, y]); await p.mouse.click(...q); await p.waitForTimeout(150); }
const v = await p.$$eval('.dop-num b', (x) => x.map((e) => e.textContent)); console.log('immagine', i + 1, v); if (v[0] !== '93' && v[0] !== '94') guai++;
await p.waitForTimeout(300); await p.screenshot({ path: OUT + '/dop_client.png' }); await b.close(); sim.kill(); console.log(guai ? 'PROBLEMI' : 'TUTTO A POSTO'); process.exit(guai ? 1 : 0);
