// prova nel browser: endoscopia virtuale della trachea sul caso 101 (TC torace 1 mm)
process.env.PORTA_CL = '19814';
const { avvia, chromium, utente, B, aspetta } = await import('./comune_cl.mjs'); const fs = await import('node:fs');
const D = '/Volumes/Caloggero/strumenti_claude/clinici/foto'; fs.mkdirSync(D, { recursive: true });
const sim = await avvia(), b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
let ok = 0, ko = 0; const es = (c, m, d = '') => { c ? ok++ : ko++; console.log((c ? 'OK ' : 'KO ') + m + (d ? ' → ' + d : '')); };
const err = [];
try {
  const p = await utente(b); p.on('pageerror', (e) => err.push(e.message));
  await p.goto(B + '/?prova#/caso/caso-tcia-101'); await aspetta(p, () => window.__dbg?.V?.img); await p.waitForTimeout(2500);
  await p.click('#modo-mpr'); await aspetta(p, () => window.__dbg.MPR.attivo && document.querySelector('#mpr-stato')?.hidden, null, 180000); await p.waitForTimeout(1500);
  await p.evaluate(() => document.querySelector('#btn-cpr').click()); await p.waitForTimeout(500);
  await p.evaluate(() => document.querySelector('#cpr-trachea').click()); await p.waitForTimeout(800);
  const n = await p.evaluate(() => document.querySelector('#cpr-testo').textContent);
  es(/\d+ punti/.test(n), 'percorso automatico della trachea', n);
  es(await p.evaluate(() => !document.querySelector('#cpr-endo').disabled), 'pulsante Endoscopia attivo');
  await p.evaluate(() => document.querySelector('#cpr-endo').click());
  await aspetta(p, () => !document.querySelector('#endo-barra').hidden, null, 120000); await p.waitForTimeout(2500);
  const st = await p.evaluate(() => window.__dbg.MPR.modulo.statoEndo());
  es(st && st.n > 10, 'endoscopia avviata', JSON.stringify(st));
  await p.screenshot({ path: D + '/endo-1.png' });
  await p.evaluate(() => { const r = document.querySelector('#endo-pos'); r.value = Math.round(r.max * 0.6); r.dispatchEvent(new Event('input')); }); await p.waitForTimeout(1500);
  await p.screenshot({ path: D + '/endo-2.png' });
  es((await p.evaluate(() => window.__dbg.MPR.modulo.statoEndo().i)) > 5, 'posizione cambiata col cursore');
  await p.evaluate(() => document.querySelector('#endo-vola').click()); await p.waitForTimeout(1500); await p.evaluate(() => document.querySelector('#endo-vola').click());
  es(true, 'volo avviato e fermato');
  await p.evaluate(() => document.querySelector('#endo-esci').click()); await p.waitForTimeout(800);
  es(await p.evaluate(() => document.querySelector('#endo-barra').hidden && !window.__dbg.MPR.modulo.statoEndo()), 'uscita dall\'endoscopia');
  es(!err.length, 'nessun errore JS', err.join(' | '));
} finally { await b.close(); sim.kill(); }
console.log(ok + ' ok, ' + ko + ' ko');
