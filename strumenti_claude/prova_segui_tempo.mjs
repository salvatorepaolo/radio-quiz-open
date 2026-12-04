// prova_segui_tempo.mjs (4/12/2026): «segui nel tempo» e radiomica dopo lo spostamento in traccia.js. Caso 110 (screening,
// due TC): volume del nodulo nel controllo, poi «segui nel tempo» → grafico; poi la radiomica.
import { spawn } from 'node:child_process'; import { createRequire } from 'node:module';
const T = '/Volumes/Caloggero/piattaforma-quiz/cloud/test/', CASI = '/Volumes/Caloggero/piattaforma-quiz/casi-free';
const { chromium } = createRequire(T + 'package.json')('playwright');
const PORTA = 25000 + Math.floor(Math.random() * 90), B = `http://localhost:${PORTA}/?prova`;
const sim = spawn(process.execPath, [T + 'simulatore.mjs'], { env: { ...process.env, PORTA: String(PORTA), CASI }, stdio: ['ignore', 'pipe', 'inherit'] });
await new Promise((r) => sim.stdout.on('data', (d) => { if (/pronto/.test(d)) r(); }));
const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] }), err = [];
try {
  const p = await (await b.newContext({ viewport: { width: 1400, height: 900 }, locale: 'it-IT' })).newPage(); p.on('pageerror', (e) => err.push(e.message)); p.on('dialog', (d) => d.accept()); p.on('console', (m) => { if (m.type() === 'error') err.push('console: ' + m.text().slice(0, 300)); });
  await p.goto(B + '#/'); await p.waitForSelector('[data-vai="codice"]'); await p.click('[data-vai="codice"]'); await p.fill('#codice', 'admin-test-0000'); await p.press('#codice', 'Enter');
  await p.waitForSelector('#vista-elenco:not([hidden])');
  await p.evaluate(() => { location.hash = '#/caso/caso-tcia-110'; }); await p.waitForTimeout(8000);
  const r = await p.evaluate(async () => {
    const d = window.__dbg, q = [-47.3, -129.8, 1220.7];
    const si = d.V.serie.findIndex((s) => /T1/.test(s.descrizione)); await d.selezionaSerie(si); const pn = d.P(d.V.attivo);
    let best = 0, dist = Infinity;
    for (let i = 0; i < pn.frames.length; i++) { const im = await d.immagineDi(pn, i); const n = d.normaleDi(im.iop), dd = Math.abs((im.ipp[0] - q[0]) * n[0] + (im.ipp[1] - q[1]) * n[1] + (im.ipp[2] - q[2]) * n[2]); if (dd < dist) { dist = dd; best = i; } }
    await d.mostraDi(d.V.attivo, best); const im = await d.immagineDi(pn, best), px = d.pixelDa(im, q);
    await d.volumeDa(d.V.attivo, { x: px.x, y: px.y }, best);
    return { volumi: d.V.volumi.length, vol: d.V.volumi.at(-1)?.vol };
  });
  console.log('volume:', JSON.stringify(r));
  await p.click('#volumi .segui'); await p.waitForSelector('#traccia:not([hidden])', { timeout: 120000 }); await p.waitForTimeout(40000);
  console.log('traccia:', (await p.textContent('#traccia')).replace(/\s+/g, ' ').slice(0, 200));
  await p.evaluate(() => document.querySelector('#btn-radiomica')?.click()); await p.waitForTimeout(4000);
  console.log('radiomica:', await p.evaluate(() => { const e = [...document.querySelectorAll('[id*=radiom], .radiomica')].find((x) => !x.hidden && x.offsetParent); return e ? e.textContent.replace(/\s+/g, ' ').slice(0, 160) : 'pannello non trovato'; }));
  console.log(err.length ? 'ERRORI ' + err.join(' | ') : 'nessun errore nella pagina');
} catch (e) { console.log('INTERROTTO', e.message, err.join(' | ')); } finally { await b.close(); sim.kill(); }
