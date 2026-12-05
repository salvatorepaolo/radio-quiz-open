// prova_mpr_centro.mjs (5/12): nell'MPR il pallino al centro del mirino si nasconde (tasto C o «⚙ Avanzate» → Centro del mirino),
// le linee restano, la scelta resta riaprendo il caso.
import { spawn } from 'node:child_process'; import { createRequire } from 'node:module';
const T = '/Volumes/Caloggero/piattaforma-quiz/cloud/test/', CASI = '/Volumes/Caloggero/piattaforma-quiz/casi-free';
const { chromium } = createRequire(T + 'package.json')('playwright');
const PORTA = +process.env.PORTA_PROVA || (25100 + Math.floor(Math.random() * 300)), B = `http://localhost:${PORTA}`;
const sim = spawn(process.execPath, [T + 'simulatore.mjs'], { env: { ...process.env, PORTA: String(PORTA), CASI }, stdio: ['ignore', 'pipe', 'inherit'] });
await new Promise((r) => sim.stdout.on('data', (d) => { if (/pronto/.test(d)) r(); }));
const b = await chromium.launch({ args: ['--use-gl=angle', '--enable-webgl', '--ignore-gpu-blocklist'] }); let ko = 0; const err = [];
const v = (ok, t) => { console.log(`${ok ? 'OK' : 'KO'}  ${t}`); if (!ok) ko++; };
const ctx = await b.newContext({ viewport: { width: 1440, height: 900 }, locale: 'it-IT' }); const p = await ctx.newPage(); p.on('pageerror', (e) => err.push(e.message));
await p.goto(B + '/?prova#/'); await p.click('[data-vai="codice"]'); await p.fill('#codice', 'admin-test-0000'); await p.press('#codice', 'Enter');
await p.waitForSelector('#vista-elenco:not([hidden])');
const apriMPR = async () => { await p.goto(B + '/?prova#/caso/caso-tcia-001'); await p.waitForSelector('#vista-caso:not([hidden])'); await p.waitForTimeout(2500);
  await p.evaluate(() => [...document.querySelectorAll('button')].find((x) => /MPR \+ 3D/.test(x.textContent) && x.offsetParent)?.click()); await p.waitForSelector('.mpr-centro', { state: 'attached', timeout: 30000 }); await p.waitForTimeout(4000); };
const stato = () => p.evaluate(() => ({ visibili: [...document.querySelectorAll('.mpr-centro')].filter((d) => d.offsetWidth > 0).length,
  linee: document.querySelectorAll('#vp-assiale svg line, #vp-assiale svg path').length, spunta: document.querySelector('#mpr-centro-vedi').checked }));
await apriMPR();
let s = await stato(); v(s.visibili === 3 && s.spunta, `all'apertura: pallino nelle 3 viste (${s.visibili}), spunta ${s.spunta}, linee ${s.linee}`);
await p.locator('#vp-assiale canvas').first().click({ position: { x: 50, y: 50 } }).catch(() => {}); await p.keyboard.press('c'); await p.waitForTimeout(400);
s = await stato(); v(s.visibili === 0 && !s.spunta && s.linee > 0, `tasto C: pallino nascosto (${s.visibili}), linee restano (${s.linee})`);
await p.screenshot({ path: '/tmp/mpr_senza_centro.png' });
await apriMPR(); s = await stato(); v(s.visibili === 0 && !s.spunta, `riaprendo il caso la scelta resta (${s.visibili} visibili)`);
await p.click('#menu-mpr-avanzate > summary'); await p.click('#mpr-centro-vedi'); await p.waitForTimeout(300);
s = await stato(); v(s.visibili === 3 && s.spunta, `spunta in «⚙ Avanzate»: di nuovo visibile (${s.visibili})`);
v(!err.length, 'errori JS: ' + (err.join(' | ') || 'nessuno'));
await b.close(); sim.kill(); console.log(ko ? 'KO' : 'TUTTI OK'); process.exit(ko ? 1 : 0);
