// prova nel browser: età ossea automatica (rete nel browser) su una RX del polso (caso 095): il pulsante compare, la stima arriva con metodo e bibliografia
process.env.PORTA_CL = '19814';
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
  await p.click('#clin-eta-meta'); const t = await p.evaluate(() => document.querySelector('#clin-eta-ris').innerText);
  es(/Età ossea stimata/.test(t) && /anagrafica 10/.test(t), 'stima con il confronto con l\'età anagrafica', t);
  await aspetta(p, () => !document.querySelector('.clin-ia')?.hidden, null, 20000); es(true, 'pulsante della stima automatica visibile (modello presente)');
  const t0 = Date.now(); await p.click('#clin-eta-ia');
  await aspetta(p, () => /anni/.test(document.querySelector('#clin-eta-ia-ris')?.innerText || '') || /non disponibile/.test(document.querySelector('#clin-eta-ia-ris')?.innerText || ''), null, 120000);
  const ia = await p.evaluate(() => document.querySelector('#clin-eta-ia-ris').innerText.replace(/\s+/g, ' '));
  es(/Metodo:.*Deeplasia/.test(ia) && /RSNA/.test(ia) && /doi:10\.1007\/s00247-023-05789-1/.test(ia), 'stima automatica con metodo e bibliografia', ((Date.now() - t0) / 1000).toFixed(1) + ' s · ' + ia.slice(0, 260));
  await p.screenshot({ path: D + '/eta-ossea-ia.png' });
  es(!err.length, 'nessun errore JS', err.join(' | '));
} finally { await b.close(); sim.kill(); }
console.log(ok + ' ok, ' + ko + ' ko');
