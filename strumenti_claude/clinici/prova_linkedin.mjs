// prova: nella Guida, «Chi l'ha realizzato» ha il pulsante del profilo LinkedIn (IT ed EN)
process.env.PORTA_CL = '19822';
const { avvia, chromium, utente, B, aspetta } = await import('./comune_cl.mjs');
const sim = await avvia(), b = await chromium.launch(); const err = [];
try {
  const p = await utente(b); p.on('pageerror', (e) => err.push(e.message));
  await p.goto(B + '/?prova#/aiuto/chi'); await aspetta(p, () => document.querySelector('#aiuto-chi .aiuto-link a'), null, 30000);
  const a = await p.evaluate(() => { const x = document.querySelector('#aiuto-chi .aiuto-link a'); return { href: x.href, testo: x.innerText, target: x.target }; });
  console.log('IT', JSON.stringify(a));
  await p.evaluate(() => document.querySelector('#aiuto-chi').scrollIntoView()); await p.screenshot({ path: '/Volumes/Caloggero/strumenti_claude/clinici/foto/linkedin-guida.png' });
} finally { await b.close(); sim.kill(); }
console.log(err.length ? 'errori JS: ' + err.join(' | ') : 'nessun errore JS');
