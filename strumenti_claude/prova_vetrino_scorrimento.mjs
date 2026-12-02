// prova_vetrino_scorrimento.mjs (30/11/2026): sul telefono, aprendo un caso con il vetrino da un elenco scorso, i tasti
// 2×…40× del vetrino devono restare raggiungibili (prima finivano sotto la barra in alto del sito: si usciva dal caso).
import { spawn } from 'node:child_process'; import { createRequire } from 'node:module';
const T = '/Volumes/Caloggero/piattaforma-quiz/cloud/test/';
const { chromium, webkit, devices } = createRequire(T + 'package.json')('playwright');
const PORTA = +process.env.PORTA_PROVA || (19900 + Math.floor(Math.random() * 90)), B = `http://localhost:${PORTA}`;
const sim = spawn(process.execPath, [T + 'simulatore.mjs'], { env: { ...process.env, PORTA: String(PORTA), CASI: '/Volumes/Caloggero/piattaforma-quiz/casi-free' }, stdio: ['ignore', 'pipe', 'inherit'] });
await new Promise((r) => sim.stdout.on('data', (d) => { if (/pronto/.test(d)) r(); }));
let ko = 0; const ok = (n, c, x = '') => { console.log(`${c ? 'OK ' : 'KO '} ${n}${x !== '' ? ' → ' + JSON.stringify(x) : ''}`); if (!c) ko++; };
try {
  for (const [nome, tipo, disp] of [['iPhone 13 (WebKit)', webkit, devices['iPhone 13']], ['Pixel 7 (Chromium)', chromium, devices['Pixel 7']], ['iPad Mini (WebKit)', webkit, devices['iPad Mini']]]) {
    const b = await tipo.launch(), ctx = await b.newContext({ ...disp, locale: 'it-IT' }), p = await ctx.newPage(), errori = [];
    p.on('pageerror', (e) => errori.push(e.message));
    await p.goto(B + '/?prova#/'); await p.click('[data-vai="codice"]').catch(() => {}); await p.fill('#codice', 'admin-test-0000'); await p.press('#codice', 'Enter');
    await p.waitForSelector('#vista-elenco:not([hidden])', { timeout: 20000 }); await p.waitForTimeout(800);
    await p.evaluate(() => scrollTo(0, 900)); await p.waitForTimeout(300);
    await p.evaluate(() => { location.hash = '#/caso/caso-tcia-165'; });
    await p.waitForFunction(() => window.__dbg?.VT?.viewer?.world.getItemCount(), null, { timeout: 90000 }); await p.waitForTimeout(2500);
    ok(`${nome}: il caso si apre dall'alto`, await p.evaluate(() => scrollY) === 0, await p.evaluate(() => scrollY));
    for (const m of [20, 40]) {
      // la riga dei comandi scorre di lato (con animazione): prima la si porta sul tasto, poi si misura e si tocca
      await p.evaluate((m) => document.querySelector(`#vt-incorporato .vt-ingr[data-m="${m}"]`).scrollIntoView({ inline: 'center', block: 'nearest' }), m); await p.waitForTimeout(600);
      const c = await p.evaluate((m) => { const b = document.querySelector(`#vt-incorporato .vt-ingr[data-m="${m}"]`); const r = b.getBoundingClientRect(), s = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2); return { x: r.x + r.width / 2, y: r.y + r.height / 2, libero: s === b || b.contains(s), spento: b.disabled }; }, m);
      if (!c.spento && c.libero) { await p.touchscreen.tap(c.x, c.y); await p.waitForTimeout(1500); }
      const r = await p.evaluate(() => ({ hash: location.hash, ingr: document.querySelector('#vt-incorporato .vt-ingr-at')?.textContent }));
      ok(`${nome}: tasto ${m}× toccato e vetrino a ${m}×`, c.libero && !c.spento && r.hash === '#/caso/caso-tcia-165' && r.ingr === `${m}×`, { ...c, ...r });
    }
    ok(`${nome}: nessun errore JavaScript`, !errori.length, errori.slice(0, 3));
    await b.close();
  }
} catch (e) { console.log('KO eccezione', e.message); ko++; }
finally { sim.kill(); console.log(ko ? `FALLITI ${ko}` : 'TUTTO OK'); process.exit(ko ? 1 : 0); }
