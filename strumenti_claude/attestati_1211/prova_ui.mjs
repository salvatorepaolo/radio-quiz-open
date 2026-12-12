// prova nel browser (11/12/2026): classifiche per sede (#/classifiche) e «Condividi su LinkedIn» di un percorso completato
process.env.PORTA_CL = '19816'; process.env.WEB_CL = '/Volumes/Caloggero/piattaforma-quiz/cloud/web'; process.env.CASI_CL = '/Volumes/Caloggero/piattaforma-quiz/casi-free';
const { avvia, chromium, utente, B, aspetta } = await import('/Volumes/Caloggero/strumenti_claude/clinici/comune_cl.mjs');
const D = '/Users/salvatorepaolobuemi/Documents/Caloggero/_tmp_isles/att';
const sim = await avvia(), b = await chromium.launch(); let ok = 0, ko = 0; const es = (c, m, d = '') => { c ? ok++ : ko++; console.log((c ? 'OK ' : 'KO ') + m + (d ? ' → ' + d : '')); };
const err = [];
try {
  // amministratore (nel nodo): casi semplici con le risposte giuste
  const ra = await fetch(B + '/api/accesso', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ codice: 'admin-test-0000' }) });
  const ck = ra.headers.getSetCookie().map((c) => c.split(';')[0]).join('; '), A = (u) => fetch(B + u, { headers: { cookie: ck } }).then((r) => r.json());
  const sem = [];
  for (const c of (await A('/api/casi')).filter((x) => x.visibile !== false).slice(0, 15)) { const k = await A(`/api/casi/${c.id}/completo`); if (k.scelte === false || k.localizza || !k.opzioni?.length) continue; sem.push({ id: c.id, g: k.opzioni.map((o, i) => (o.corretta ? i : -1)).filter((i) => i >= 0) }); if (sem.length >= 2) break; }
  const p = await utente(b); p.on('pageerror', (e) => err.push(e.message)); p.on('console', (m) => { if (m.type() === 'error') err.push(m.text().slice(0, 200)); });
  // classifiche
  await p.goto(B + '/?prova#/classifiche'); await aspetta(p, () => /Classifiche tra università/.test(document.querySelector('#classifiche-corpo')?.innerText || ''), null, 30000);
  es(true, 'pagina delle classifiche aperta');
  await p.selectOption('#sd-pag [data-sd="paese"]', 'IT'); await p.fill('#sd-pag [data-sd="ateneo"]', 'Università degli Studi di Messina'); await p.check('#sd-pag [data-sd="ok"]');
  await p.click('#sd-pag [data-sd="salva"]'); await aspetta(p, () => /Messina/.test(document.querySelector('#classifiche-corpo').innerText) && !!document.querySelector('[data-cl="wa"]'), null, 20000);
  const wa = await p.getAttribute('[data-cl="wa"]', 'href'); es(/wa\.me\/\?text=.*Messina.*classifiche/.test(decodeURIComponent(wa)), 'link WhatsApp con la sede', decodeURIComponent(wa).slice(0, 160));
  await p.screenshot({ path: D + '/ui-classifiche.png', fullPage: true });
  // percorso del docente non serve: percorso fisso? si usa un percorso creato dall'amministratore con due casi
  const pr = await fetch(B + '/api/percorsi', { method: 'POST', headers: { 'content-type': 'application/json', cookie: ck }, body: JSON.stringify({ titolo: 'Percorso di prova attestato', casi: sem.map((x) => x.id), pubblico: true }) }).then((r) => r.json());
  for (const c of sem) await p.evaluate(async ([id, g]) => { await fetch(`/api/casi/${id}`); await fetch(`/api/casi/${id}/risposta`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ scelte: g, sicurezza: {}, dettagli: {} }) }); }, [c.id, c.g]);
  await p.goto(B + '/?prova#/percorsi'); await p.reload(); await p.waitForTimeout(4000);
  const bt = await p.$(`.percorso[data-id="${pr.id}"] button.att-li`); es(!!bt, 'pulsante «Condividi» sul percorso completato', pr.id);
  if (bt) {
    await bt.evaluate((e) => e.click()); await p.waitForSelector('#dlg-att[open]'); await p.click('#att-crea'); await p.waitForTimeout(300);
    es(/Spunta la casella/.test(await p.textContent('#att-msg')), 'senza consenso non crea il link');
    await p.fill('#att-nome', 'Utente Di Prova'); await p.check('#att-ok'); await p.click('#att-crea'); await p.waitForSelector('#att-pronto:not([hidden])', { timeout: 15000 });
    const fr = await p.textContent('.att-frase'), li = await p.getAttribute('#att-li', 'href'), prof = await p.getAttribute('#att-prof', 'href');
    es(/Utente Di Prova ha completato il percorso «Percorso di prova attestato»/.test(fr), 'frase dell\'attestato', fr);
    es(/linkedin\.com\/sharing\/share-offsite\/\?url=.*%2Fa%2F/.test(li), 'post LinkedIn con il link /a/');
    es(/linkedin\.com\/profile\/add\?.*certUrl=.*%2Fa%2F/.test(prof), 'aggiungi al profilo con il link di verifica');
    await p.screenshot({ path: D + '/ui-attestato.png' });
    const link = decodeURIComponent(li.split('url=')[1]); const q = await b.newPage(); await q.goto(link.replace(/^https?:\/\/[^/]+/, B)); 
    es(/Verificato sui risultati registrati/.test(await q.textContent('body')), 'pagina pubblica dell\'attestato'); await q.screenshot({ path: D + '/ui-pagina-attestato.png' }); await q.close();
  }
  es(!err.filter((e) => !/pacchetti\.json|404/.test(e)).length, 'nessun errore JS', err.join(' | '));
} finally { await b.close(); sim.kill(); }
console.log(ok + ' ok, ' + ko + ' ko');
