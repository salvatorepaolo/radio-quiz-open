// prova nel browser: età ossea (atlante di confronto) su una RX del polso (caso 095)
process.env.PORTA_CL = '19813';
const { avvia, chromium, utente, B, aspetta } = await import('./comune_cl.mjs'); const fs = await import('node:fs');
const D = '/Volumes/Caloggero/strumenti_claude/clinici/foto'; fs.mkdirSync(D, { recursive: true });
const sim = await avvia(), b = await chromium.launch(); let ok = 0, ko = 0; const es = (c, m, d = '') => { c ? ok++ : ko++; console.log((c ? 'OK ' : 'KO ') + m + (d ? ' → ' + d : '')); };
const err = [];
try {
  const p = await utente(b); p.on('pageerror', (e) => err.push(e.message));
  await p.goto(B + '/?prova#/caso/caso-tcia-095'); await aspetta(p, () => window.__dbg?.V?.img); await p.waitForTimeout(2000);
  await p.evaluate(() => document.querySelector('#btn-eta-ossea').click());
  await aspetta(p, () => document.querySelector('#clin-pannello img')?.complete && document.querySelector('#clin-pannello img').naturalWidth > 0, null, 30000);
  es(true, 'atlante aperto con l\'immagine di riferimento');
  await p.click('[data-sesso="F"]'); await p.fill('#clin-eta-anni', '10'); await p.dispatchEvent('#clin-eta-anni', 'change');
  for (let i = 0; i < 6; i++) await p.click('#clin-eta-succ');
  const cap = await p.evaluate(() => document.querySelector('#clin-pannello figcaption').innerText);
  es(/femmina/.test(cap), 'femmina, scorrendo avanti', cap);
  await p.click('#clin-eta-scegli'); const t = await p.evaluate(() => document.querySelector('#clin-eta-ris').innerText);
  es(/Età ossea stimata/.test(t) && /anagrafica 10/.test(t), 'stima con il confronto con l\'età anagrafica', t);
  await p.screenshot({ path: D + '/eta-ossea.png' });
  es(!err.length, 'nessun errore JS', err.join(' | '));
} finally { await b.close(); sim.kill(); }
console.log(ok + ' ok, ' + ko + ' ko');
