// prova_notifiche.mjs (5/12): campanella 🔔 nel browser. L'amministratore scrive a tutti dalla campanella; un iscritto
// vede il contatore, apre il pannello, legge la notifica (il contatore sparisce); telefono e computer, tema chiaro e scuro.
import { spawn } from 'node:child_process'; import { createRequire } from 'node:module';
const T = '/Volumes/Caloggero/piattaforma-quiz/cloud/test/', CASI = '/Volumes/Caloggero/piattaforma-quiz/casi-free';
const { chromium } = createRequire(T + 'package.json')('playwright');
const PORTA = +process.env.PORTA_PROVA || (24600 + Math.floor(Math.random() * 300)), B = `http://localhost:${PORTA}`;
const sim = spawn(process.execPath, [T + 'simulatore.mjs'], { env: { ...process.env, PORTA: String(PORTA), CASI }, stdio: ['ignore', 'pipe', 'inherit'] });
await new Promise((r) => sim.stdout.on('data', (d) => { if (/pronto/.test(d)) r(); }));
process.on('uncaughtException', (e) => { console.log('KO  ' + e.message.split('\n')[0]); sim.kill(); process.exit(1); });
const b = await chromium.launch(), err = []; let ko = 0;
const verifica = (ok, t) => { console.log(`${ok ? 'OK' : 'KO'}  ${t}`); if (!ok) ko++; };
const entra = async (p, codice) => { await p.goto(B + '/?prova#/'); await p.waitForSelector('[data-vai="codice"]'); await p.click('[data-vai="codice"]'); await p.fill('#codice', codice); await p.press('#codice', 'Enter');
  await p.waitForSelector('#vista-elenco:not([hidden])', { timeout: 20000 }); };
// un iscritto creato dall'amministratore (API)
const api = async (ck, url, corpo) => { const r = await fetch(B + url, { method: corpo ? 'POST' : 'GET', headers: { 'content-type': 'application/json', cookie: ck }, body: corpo ? JSON.stringify(corpo) : undefined }); return r.json(); };
const ckAdm = (await fetch(B + '/api/accesso', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ codice: 'admin-test-0000' }) })).headers.get('set-cookie').split(';')[0];
const spe = await api(ckAdm, '/api/account', { nome: 'Nina Notifica', ruolo: 'specializzando' });

// 1. l'amministratore scrive dalla campanella
const pa = await (await b.newContext({ locale: 'it-IT', viewport: { width: 1280, height: 800 } })).newPage(); pa.on('pageerror', (e) => err.push(e.message));
await entra(pa, 'admin-test-0000');
await pa.waitForSelector('#campanella:not([hidden])'); verifica(true, 'campanella visibile all\'amministratore');
await pa.click('#btn-campanella'); await pa.click('[data-scheda="scrivi"]');
await pa.selectOption('.nt-modulo select[name="a"]', 'tutti');
await pa.fill('.nt-modulo input[name="titolo"]', 'Nuovi casi di neuroradiologia');
await pa.fill('.nt-modulo textarea[name="testo"]', 'Sono online due casi di TC encefalo.\nBuon lavoro!');
await pa.selectOption('.nt-modulo select[name="link"]', '#/allenamento');
pa.once('dialog', (d) => d.accept());
await pa.click('.nt-modulo button[type="submit"]');
await pa.waitForSelector('[data-scheda="inviate"][aria-selected="true"]', { timeout: 8000 });
const inv = await pa.textContent('#pannello-notifiche .nt-lista'); verifica(/neuroradiologia/.test(inv) && /letta da 0 su 1/.test(inv), `inviata e nell'elenco delle inviate («${inv.replace(/\s+/g, ' ').trim().slice(0, 90)}»)`);
await pa.screenshot({ path: '/tmp/notifiche_admin.png' });

// 2. l'iscritto la riceve, su computer (chiaro) e telefono (scuro)
for (const [w, h, scuro] of [[1280, 800, false], [390, 844, true]]) {
  const ctx = await b.newContext({ locale: 'it-IT', viewport: { width: w, height: h }, colorScheme: scuro ? 'dark' : 'light', permissions: ['notifications'] }); const p = await ctx.newPage(); p.on('pageerror', (e) => err.push(e.message));
  // Chromium senza finestra risponde sempre «denied»: qui il permesso è «da chiedere», come in un browser vero
  await p.addInitScript(() => { Object.defineProperty(Notification, 'permission', { get: () => 'default' }); });
  await entra(p, spe.codice);
  await p.waitForSelector('#btn-campanella', { state: 'visible', timeout: 10000 }); await p.waitForTimeout(800);
  const n = await p.evaluate(() => { const x = document.querySelector('#campanella .nt-badge'); return x.hidden ? '' : x.textContent; });
  verifica(n === (w > 600 ? '1' : ''), `${w}px: campanella visibile, contatore «${n}» (sul telefono già letta dal computer)`);
  await p.click('#btn-campanella'); await p.waitForSelector('#pannello-notifiche:not([hidden]) .nt-v');
  const box = await p.locator('#pannello-notifiche').boundingBox();
  verifica(box.x >= 0 && box.x + box.width <= w + 1 && box.y + Math.min(box.height, 200) <= h, `${w}px: pannello dentro lo schermo (${Math.round(box.x)}–${Math.round(box.x + box.width)})`);
  const t = await p.textContent('#pannello-notifiche .nt-v'); verifica(/Sono online due casi/.test(t) && /Amministratore/.test(t), `${w}px: titolo, testo e mittente`);
  await p.screenshot({ path: `/tmp/notifiche_${w}.png` });
  if (w > 600) {   // notifiche sul dispositivo: il riquadro c'è; con il permesso negato lo dice
    const blocco = await p.textContent('#pannello-notifiche .nt-push').catch(() => '');
    verifica(/Attiva su questo dispositivo/.test(blocco), `${w}px: riquadro delle notifiche sul dispositivo («${blocco.trim().slice(0, 60)}»)`);
    const ctx2 = await b.newContext({ locale: 'it-IT', viewport: { width: w, height: h } }); const p2 = await ctx2.newPage(); p2.on('pageerror', (e) => err.push(e.message));
    await p2.addInitScript(() => { Object.defineProperty(Notification, 'permission', { get: () => 'denied' }); });
    await entra(p2, spe.codice); await p2.click('#btn-campanella'); await p2.waitForSelector('#pannello-notifiche .nt-push', { timeout: 8000 });
    verifica(/bloccate/.test(await p2.textContent('#pannello-notifiche .nt-push')), `${w}px: permesso negato → spiega come sbloccarle`); await ctx2.close();
    const sw = await (await fetch(B + '/sw.js')).text(); verifica(/addEventListener\('push'/.test(sw) && !/addEventListener\('fetch'/.test(sw), 'sw.js: solo push e clic, nessuna intercettazione delle pagine');
  }
  if (w > 600) {   // sul computer: «Apri →» segna letta e porta all'allenamento
    await p.click('#pannello-notifiche a.nt-apri'); await p.waitForTimeout(600);
const h2 = await p.evaluate(() => location.hash); verifica(h2 === '#/allenamento', `porta a ${h2}`);
    await p.waitForSelector('#campanella .nt-badge[hidden]', { state: 'attached', timeout: 5000 }); verifica(true, 'contatore sparito dopo la lettura');
  } else {
    const nuove = await p.locator('#pannello-notifiche .nt-v.nuova').count(); verifica(nuove === 0, `${w}px: già letta sul computer (${nuove} nuove)`);
  }
  await ctx.close();
}
console.log(err.length ? 'errori JS: ' + err.join(' | ') : 'nessun errore JS'); if (err.length) ko++;
await b.close(); sim.kill(); console.log(ko ? `${ko} controlli non superati` : 'TUTTI OK'); process.exit(ko ? 1 : 0);
