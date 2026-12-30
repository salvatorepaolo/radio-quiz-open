// foto_gioca.mjs (30/12/2026): immagini 1200x630 per l'anteprima dei giochi in chat (web/img/gioco-<gioco>[-en].jpg), dalle figure di giochi.js. uso: node foto_gioca.mjs <cloud>
import { createRequire } from 'node:module'; import path from 'node:path'; import fs from 'node:fs';
const C = path.resolve(process.argv[2]), { chromium } = createRequire('/Volumes/Caloggero/piattaforma-quiz/cloud/test/package.json')('playwright');
globalThis.document = { documentElement: { lang: 'it' } }; const { FIG } = await import(C + '/web/giochi.js'), av = (f) => fs.readFileSync(`${C}/web/img/turno/${f}.svg`, 'utf8');
const G = {
  'dove-sei': ['dove', ['Dove sei?', 'Where are you?'], ['Ritrova il punto in un esame vero, in 60 secondi.', 'Find the spot in a real scan, in 60 seconds.'], []],
  'referto-perduto': ['errore', ['Il referto perduto', 'The lost report'], ['Quattro enigmi, un codice, dieci minuti.', 'Four puzzles, one code, ten minutes.'], []],
  'radiografie-in-serie': ['ia', ['Prima tu, poi l’IA', 'You first, then the AI'], ['Frattura sì o no? Anche l’IA può sbagliare.', 'Fracture or not? The AI can be wrong too.'], []] };
const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 1200, height: 630 } });
for (const [g, [fig, t, d, chi]] of Object.entries(G)) for (const k of [0, 1]) {
  await p.setContent(`<style>*{box-sizing:border-box}body{margin:0;width:1200px;height:630px;background:#0b1f2a;color:#fff;font-family:"Avenir Next",system-ui,sans-serif;position:relative;overflow:hidden}.s{position:absolute;inset:0 520px 0 0;padding:64px 20px 56px 64px;display:flex;flex-direction:column}h1{font-size:${t[k].length > 18 ? 74 : 92}px;line-height:1.02;margin:auto 0 20px;font-weight:800}p{font-size:35px;line-height:1.3;margin:0 0 auto;color:#d5e6ea}.m{font-size:28px;font-weight:700;color:#8fe3c0}.n{font-size:28px;color:#ffc66b;font-weight:700}
  .f{position:absolute;right:0;top:0;width:520px;height:630px;background:#123d5a;display:grid;place-items:center;overflow:hidden}.f>svg{width:${chi.length ? 470 : 500}px;height:auto;${chi.length ? 'margin-bottom:190px;' : ''}border-radius:26px}.a{position:absolute;bottom:-6px;left:0;right:0;display:flex;justify-content:center;gap:8px}.a svg{width:158px;height:auto}</style>
  <div class="s"><div class="m">radio-quiz.it</div><h1>${t[k]}</h1><p>${d[k]}</p><div class="n">${/^(imprevisti|tsrm)$/.test(g) ? (k ? 'Play right away · no sign-up' : 'Si gioca subito · senza iscriversi') : k ? 'Real exams · no sign-up' : 'Esami veri · senza iscriversi'}</div></div><div class="f">${FIG[fig]()}<div class="a">${chi.map(av).join('')}</div></div>`);
  await p.screenshot({ path: `${C}/web/img/gioco-${g}${k ? '-en' : ''}.jpg`, type: 'jpeg', quality: 84 }); }
await b.close(); console.log('ok');
