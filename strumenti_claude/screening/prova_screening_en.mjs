// prova_screening_en.mjs (6/12/2026): sezione Screening in inglese — raccoglie i testi rimasti in italiano nella pagina,
// in un caso della sessione, nell'esito della sessione e in un caso aperto da «Studia esame per esame».
import { spawn } from 'node:child_process'; import { createRequire } from 'node:module'; import fs from 'node:fs';
const T = '/Volumes/Caloggero/piattaforma-quiz/cloud/test/';
const { chromium } = createRequire(T + 'package.json')('playwright');
const PORTA = 18500 + Math.floor(Math.random() * 400), B = `http://localhost:${PORTA}/?prova&lang=en`;
const sim = spawn(process.execPath, [T + 'simulatore.mjs'], { env: { ...process.env, PORTA: String(PORTA), CASI: '/Volumes/Caloggero/piattaforma-quiz/casi-free' }, stdio: ['ignore', 'pipe', 'inherit'] });
await new Promise((ok, ko) => { const t = setTimeout(() => ko(new Error('simulatore non partito')), 90000); sim.stdout.on('data', (d) => { if (/pronto/.test(d)) { clearTimeout(t); ok(); } }); });
const browser = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
const IT = /\b(della|delle|degli|dello|nella|nelle|nel|con|per|che|sono|non|una|uno|gli|il|lo|le|di|da|tra|mammell\w*|esam\w*|richiam\w*|reperto|lettur\w*|sessione|positivo|negativo|incerto|anni|donna|immagin\w*|proiezion\w*|più|già|così|perché|è)\b/i;
const trovati = new Map();
async function raccogli(p, dove) {
  const t = await p.evaluate(() => { const out = []; const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    let n; while ((n = w.nextNode())) { const e = n.parentElement; if (!e || e.closest('script,style,textarea,[hidden]') || !e.offsetParent && getComputedStyle(e).position !== 'fixed') continue; const s = n.textContent.replace(/\s+/g, ' ').trim(); if (s.length > 2) out.push(s); }
    for (const e of document.querySelectorAll('[title],[placeholder],[aria-label]')) if (e.offsetParent) for (const a of ['title', 'placeholder', 'aria-label']) { const v = e.getAttribute(a); if (v && v.length > 2) out.push('@' + a + ': ' + v); }
    return out; });
  for (const s of t) if (IT.test(s.replace(/^@[\w-]+: /, ''))) { if (!trovati.has(s)) trovati.set(s, dove); }
}
try {
  const p = await (await browser.newContext({ viewport: { width: 1400, height: 900 }, locale: 'en-US' })).newPage();
  p.on('dialog', (d) => d.accept());
  await p.goto(B + '#/'); await p.waitForSelector('[data-vai="codice"]', { timeout: 15000 });
  await p.click('[data-vai="codice"]'); await p.fill('#codice', 'admin-test-0000'); await p.press('#codice', 'Enter');
  await p.waitForSelector('#vista-elenco:not([hidden])', { timeout: 15000 });
  await p.fill('#cerca', 'screening'); await p.waitForTimeout(800); await raccogli(p, 'ricerca');
  await p.fill('#cerca', ''); 
  await p.goto(B + '#/screening'); await p.waitForSelector('#scr-inizia', { timeout: 15000 }); await p.waitForTimeout(800);
  await p.evaluate(() => document.querySelectorAll('#vista-screening details').forEach((d) => { d.open = true; })); await p.waitForTimeout(500);
  await raccogli(p, 'pagina');
  await p.selectOption('#scr-n', '10'); await p.click('#scr-inizia');
  const scegli = (re) => p.evaluate((r) => { const R = new RegExp(r); const opz = window.__dbg.V.caso.opzioni; const i = opz.findIndex((o) => R.test(o.testo)); if (i < 0) return false;
    const l = document.querySelector(`#q-form .opz[data-i="${i}"]`); l.closest('.sezione').hidden = false; l.querySelector('input').click(); l.querySelector('[data-conf="sicuro"]')?.click(); return true; }, re);
  for (let k = 0; k < 2; k++) {
    await p.waitForSelector('#vista-caso:not([hidden])', { timeout: 15000 });
    await p.waitForFunction(() => window.__dbg?.V?.img, null, { timeout: 40000 }); await p.waitForTimeout(1500);
    await p.evaluate(() => document.querySelectorAll('#vista-caso details').forEach((d) => { d.open = true; }));
    await raccogli(p, 'caso in sessione');
    await scegli(k ? '^Negativo' : '^Positivo'); if (await p.isVisible('#q-succ')) await p.click('#q-succ'); await raccogli(p, 'caso in sessione, sezione 2');
    await scegli(k ? '^Nessuna mammella' : '^Mammella sinistra'); if (await p.isVisible('#q-succ')) await p.click('#q-succ'); await raccogli(p, 'caso in sessione, sezione 3');
    await scegli(k ? '^Nessun reperto' : '^Massa o asimmetria');
    const h0 = await p.evaluate(() => location.hash); await p.click('#btn-conferma');
    await p.waitForFunction((h) => location.hash !== h, h0, { timeout: 15000 }).catch(() => {}); await p.waitForTimeout(800);
  }
  await p.evaluate(() => document.querySelector('#esci-giro')?.click());
  await p.waitForSelector('#vista-esame:not([hidden]) h1', { timeout: 20000 }); await p.waitForTimeout(800);
  await p.evaluate(() => document.querySelectorAll('#vista-esame details').forEach((d) => { d.open = true; }));
  await raccogli(p, 'esito');
  await p.screenshot({ path: '/Volumes/Caloggero/_viste/screening/en_esito.png', fullPage: true });
  // un caso singolo con correzione subito (tumore con segno)
  await p.goto(B + '#/caso/caso-scr-002'); await p.waitForFunction(() => window.__dbg?.V?.img, null, { timeout: 40000 }); await p.waitForTimeout(1500);
  await p.evaluate(() => document.querySelectorAll('#vista-caso details').forEach((d) => { d.open = true; }));
  await raccogli(p, 'caso singolo');
  await scegli('^Positivo'); if (await p.isVisible('#q-succ')) await p.click('#q-succ'); await scegli('^Mammella sinistra'); if (await p.isVisible('#q-succ')) await p.click('#q-succ'); await scegli('^Massa o asimmetria');
  await p.click('#btn-conferma'); await p.waitForTimeout(2500);
  await p.evaluate(() => document.querySelectorAll('#vista-caso details').forEach((d) => { d.open = true; }));
  await raccogli(p, 'caso singolo dopo la risposta');
  await p.screenshot({ path: '/Volumes/Caloggero/_viste/screening/en_caso.png' });
} catch (e) { console.log('ERRORE', e.message.slice(0, 400)); }
const out = [...trovati].map(([s, d]) => `[${d}] ${s}`); fs.writeFileSync('/Volumes/Caloggero/_viste/screening/en_italiano.txt', out.join('\n')); console.log('testi in italiano:', out.length);
await browser.close(); sim.kill();
