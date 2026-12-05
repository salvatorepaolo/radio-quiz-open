// simulatore locale con la copia di prova del sito (strumenti_claude/clinici/web) e utente iscritto
import { spawn } from 'node:child_process'; import { createRequire } from 'node:module';
const T = '/Volumes/Caloggero/piattaforma-quiz/cloud/test/'; export const { chromium } = createRequire(T + 'package.json')('playwright');
export const PORTA = Number(process.env.PORTA_CL || 19811), B = `http://localhost:${PORTA}`;
export async function avvia() {
  const sim = spawn(process.execPath, [T + 'simulatore.mjs'], { env: { ...process.env, PORTA: String(PORTA), WEB: process.env.WEB_CL || '/Volumes/Caloggero/strumenti_claude/clinici/web', CASI: process.env.CASI_CL || '/Volumes/Caloggero/piattaforma-quiz/casi-free' }, stdio: ['ignore', 'pipe', 'inherit'] });
  await new Promise((r) => sim.stdout.on('data', (d) => { if (/pronto/.test(d)) r(); }));
  return sim;
}
export async function utente(b, opz = {}) {
  const ctx = await b.newContext({ locale: 'it-IT', timezoneId: 'Europe/Rome', viewport: { width: 1440, height: 860 }, deviceScaleFactor: 1, ...opz });
  const p = await ctx.newPage();
  await p.goto(B + '/?prova#/');
  await p.evaluate(async () => { await fetch('/api/iscrizione', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ nome: 'Utente Prova', email: 'cl' + Date.now() + '@example.com', password: 'prova-sicura-2026', categoria: 'specializzando', privacy: true, maggiorenne: true }) }); });   // gitleaks:allow (account di prova sul simulatore locale)
  const link = (await p.evaluate(() => fetch('/__posta').then((x) => x.text()))).match(/#\/conferma\/[\w.-]+/g).pop();
  await p.goto(B + '/?prova' + link); await p.waitForTimeout(2000); return p;
}
// punto dell'immagine (colonna, riga) del riquadro k → coordinate della pagina, con la geometria del visualizzatore
export async function punto(p, k, x, y) {
  return p.evaluate(([k, x, y]) => { const g = window.__dbg.geo(k), c = document.querySelector('#canvas').getBoundingClientRect();
    return [c.left + g.x + (x + 0.5) * g.sx, c.top + g.y + (y + 0.5) * g.sy]; }, [k, x, y]);
}
export const aspetta = (p, f, arg, t = 60000) => p.waitForFunction(f, arg, { timeout: t });
