// prova nel browser (11/12/2026): pagina «Il mio profilo» con paese, università e consenso alle classifiche; telefono senza scorrimento orizzontale
process.env.PORTA_CL = '19820'; process.env.WEB_CL = '/Volumes/Caloggero/piattaforma-quiz/cloud/web'; process.env.CASI_CL = '/Volumes/Caloggero/piattaforma-quiz/casi-free';
const { avvia, chromium, utente, B } = await import('/Volumes/Caloggero/strumenti_claude/clinici/comune_cl.mjs');
const D = '/Users/salvatorepaolobuemi/Documents/Caloggero/_tmp_isles/att';
const sim = await avvia(), b = await chromium.launch(); let ok = 0, ko = 0; const es = (c, m, d = '') => { c ? ok++ : ko++; console.log((c ? 'OK ' : 'KO ') + m + (d ? ' → ' + d : '')); };
try {
  const p = await utente(b); const err = []; p.on('pageerror', (e) => err.push(e.message));
  await p.goto(B + '/?prova#/profilo'); await p.waitForFunction(() => document.querySelector('#pr-paese')?.options.length > 30, null, { timeout: 20000 });
  es(true, 'elenco dei paesi caricato');
  await p.selectOption('#pr-paese', 'IT'); await p.fill('#pr-ateneo', 'Università degli Studi di Messina'); await p.check('#pr-classifiche');
  await p.click('#form-profilo button[type=submit]'); await p.waitForFunction(() => /Salvato/.test(document.querySelector('#pr-msg').textContent), null, { timeout: 10000 });
  const io = await p.evaluate(() => fetch('/api/io').then((r) => r.json()));
  es(io.paese === 'IT' && io.ateneo === 'Università degli Studi di Messina' && io.classificaSedi === true, 'salvato sul server', JSON.stringify([io.paese, io.ateneo, io.classificaSedi]));
  await p.reload(); await p.waitForFunction(() => document.querySelector('#pr-paese')?.value === 'IT', null, { timeout: 15000 }).catch(() => {});
  es(await p.evaluate(() => document.querySelector('#pr-paese').value === 'IT' && document.querySelector('#pr-classifiche').checked), 'valori ritrovati dopo il ricaricamento');
  await p.screenshot({ path: D + '/profilo-pc.png', fullPage: true });
  const t = await utente(b, { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
  for (const h of ['#/profilo', '#/', '#/classifiche']) { await t.goto(B + '/?prova' + h); await t.waitForTimeout(2500);
    es(await t.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth), 'telefono senza scorrimento orizzontale ' + h); }
  await t.goto(B + '/?prova#/profilo'); await t.waitForTimeout(2500); await t.screenshot({ path: D + '/profilo-tel.png', fullPage: true });
  es(!err.length, 'nessun errore JS', err.join(' | '));
} finally { await b.close(); sim.kill(); }
console.log(ok + ' ok, ' + ko + ' ko');
