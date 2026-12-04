// prova_programma.mjs (4/12/2026): pagina #/programma nel simulatore, da amministratore e da studente, con schermate.
import { spawn } from 'node:child_process'; import { createRequire } from 'node:module';
const T = '/Volumes/Caloggero/piattaforma-quiz/cloud/test/', CASI = '/Volumes/Caloggero/piattaforma-quiz/casi-free', OUT = '/Volumes/Caloggero/strumenti_claude/tmp_prove/';
const { chromium } = createRequire(T + 'package.json')('playwright');
const PORTA = 24600 + Math.floor(Math.random() * 90), B = `http://localhost:${PORTA}`;
const sim = spawn(process.execPath, [T + 'simulatore.mjs'], { env: { ...process.env, PORTA: String(PORTA), CASI }, stdio: ['ignore', 'pipe', 'inherit'] });
await new Promise((r) => sim.stdout.on('data', (d) => { if (/pronto/.test(d)) r(); }));
const b = await chromium.launch(), err = [];
try {
  const ctx = await b.newContext({ viewport: { width: 1300, height: 900 }, locale: 'it-IT' }), p = await ctx.newPage();
  p.on('pageerror', (e) => err.push(e.message));
  await p.goto(B + '/?prova#/'); await p.waitForSelector('[data-vai="codice"]'); await p.click('[data-vai="codice"]'); await p.fill('#codice', 'admin-test-0000'); await p.press('#codice', 'Enter');
  await p.waitForSelector('#vista-elenco:not([hidden])');
  // uno studente: account creato dall'amministratore
  const cod = await p.evaluate(async () => (await (await fetch('/api/account', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ nome: 'Studente Programma', ruolo: 'specializzando' }) })).json()));
  await p.evaluate(() => { location.hash = '#/programma'; }); await p.waitForSelector('.prg-area', { timeout: 30000 });
  console.log('admin: aree', await p.locator('.prg-area').count(), 'temi', await p.locator('.prg-tema').count(), 'lacune', await p.locator('.prg-lacune li').count());
  await p.screenshot({ path: OUT + 'programma_admin.png', fullPage: false });
  const s = await (await b.newContext({ viewport: { width: 1300, height: 900 }, locale: 'it-IT' })).newPage(); s.on('pageerror', (e) => err.push(e.message));
  await s.goto(B + '/?prova#/'); await s.waitForSelector('[data-vai="codice"]'); await s.click('[data-vai="codice"]'); await s.fill('#codice', cod.codice || cod.code || ''); await s.press('#codice', 'Enter');
  await s.waitForTimeout(3000);
  await s.evaluate(() => { location.hash = '#/programma'; }); await s.waitForSelector('.prg-area', { timeout: 30000 });
  console.log('studente: lacune visibili', await s.locator('.prg-lacune').count(), '· pulsanti Inizia', await s.locator('button[data-tema]').count());
  await s.locator('button[data-tema="trauma-arti"]').click(); await s.waitForTimeout(4000);
  console.log('dopo Inizia:', await s.evaluate(() => location.hash), '·', (await s.textContent('#q-casuale').catch(() => '')).replace(/\s+/g, ' ').slice(0, 120));
  await s.screenshot({ path: OUT + 'programma_giro.png' });
  console.log(err.length ? 'ERRORI ' + err.join(' | ') : 'nessun errore nella pagina');
} catch (e) { console.log('INTERROTTO', e.message); } finally { await b.close(); sim.kill(); }
