// Prova del Programma per anno di corso (4/12/2026 sera), nel simulatore:
//  - specializzanda del 2° anno con 6 casi superati: vista «fino al 2° anno» predefinita, argomenti del 3°-4° nascosti,
//    riepilogo per anno, «coperto», attestato dell'area e riepilogo per il tutor (finestre di stampa)
//  - docente scelto come riferimento: «I tuoi specializzandi», «Vedi» (programma con i punteggi di lei), «Assegna» a una classe
// Uso: node strumenti_claude/prova_programma_anni.mjs   (foto in /tmp/prova-prg)
import { spawn } from 'node:child_process'; import fs from 'node:fs'; import { createRequire } from 'node:module';
const T = '/Volumes/Caloggero/piattaforma-quiz/cloud/test/', { chromium } = createRequire(T + 'package.json')('playwright');
const CASI = '/Volumes/Caloggero/piattaforma-quiz/casi-free/', OUT = '/tmp/prova-prg', B = 'http://localhost:19813';
fs.rmSync(OUT, { recursive: true, force: true }); fs.mkdirSync(OUT, { recursive: true });
const esiti = []; const ok = (cond, msg) => { esiti.push([!!cond, msg]); console.log(cond ? '✓' : '✗', msg); };
const sim = spawn(process.execPath, [T + 'simulatore.mjs'], { env: { ...process.env, PORTA: '19813', CASI }, stdio: ['ignore', 'pipe', 'inherit'] });
await new Promise((r) => sim.stdout.on('data', (d) => { if (/pronto/.test(d)) r(); }));
const ckDi = (r) => r.headers.get('set-cookie').split(';')[0];
const accedi = async (codice) => ckDi(await fetch(B + '/api/accesso', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ codice }) }));
const api = async (ck, u, metodo = 'GET', corpo) => (await fetch(B + u, { method: metodo, headers: { 'content-type': 'application/json', cookie: ck }, body: corpo && JSON.stringify(corpo) })).json();
const b = await chromium.launch();
try {
  const adm = await accedi('admin-test-0000');
  const doc = await api(adm, '/api/account', 'POST', { nome: 'Marco Bianchi', ruolo: 'docente' });
  const stu = await api(adm, '/api/account', 'POST', { nome: 'Giulia Rossi', ruolo: 'specializzando' });
  await api(adm, `/api/account/${stu.account.id}`, 'POST', { docenti: [doc.account.id] });
  const ckS = await accedi(stu.codice), ckD = await accedi(doc.codice);
  await api(ckS, '/api/io/profilo', 'POST', { anno: '2', categoria: 'specializzando' });
  // 3 RX del torace (1° anno) e 3 dell'area Bambino (trauma, 1° anno) superati: argomenti coperti
  const fatti = ['caso-tcia-166', 'caso-tcia-167', 'caso-tcia-168', 'caso-tcia-118', 'caso-tcia-119'];
  const P = JSON.parse(fs.readFileSync('/Volumes/Caloggero/piattaforma-quiz/cloud/web/programma.json', 'utf8'));
  const bimbo = P.aree.find((a) => a.id === 'bambino').temi.find((t) => t.id === 'bambino-trauma').casi.slice(0, 3);
  for (const id of [...fatti, ...bimbo]) {
    const c = await api(adm, `/api/casi/${id}/completo`); const giuste = c.opzioni.map((o, i) => (o.corretta ? i : -1)).filter((i) => i >= 0);
    await api(ckS, `/api/casi/${id}`);
    await api(ckS, `/api/casi/${id}/risposta`, 'POST', { scelte: giuste, sicurezza: {}, dettagli: { comunicazione: c.comunicazione ? { livello: c.comunicazione.livello, destinatari: c.comunicazione.destinatari } : undefined } });
  }
  const pag = async (ck, w = 1100) => { const ctx = await b.newContext({ viewport: { width: w, height: 1300 }, locale: 'it-IT' }); const [n, v] = ck.split('=');
    await ctx.addCookies([{ name: n, value: v, url: B }]); const p = await ctx.newPage(); const err = []; p.on('pageerror', (e) => err.push(e.message)); return { ctx, p, err }; };

  // ---- specializzanda
  const S = await pag(ckS);
  await S.p.goto(B + '/?prova#/programma'); await S.p.waitForSelector('.prg-area'); await S.p.waitForTimeout(800);
  await S.p.screenshot({ path: OUT + '/1-studente.png', fullPage: true });
  const att = await S.p.evaluate(() => document.querySelector('.prg-pill.attiva')?.textContent || '');
  ok(/fino al 2° anno/.test(att) && /il tuo/.test(att), `scelta predefinita: «${att}»`);
  const anni = await S.p.$$eval('.prg-tema .prg-anno', (xs) => [...new Set(xs.map((x) => x.textContent))]);
  ok(anni.every((x) => ['1°', '2°'].includes(x)), `solo argomenti del 1° e 2° anno: ${anni.join(' ')}`);
  ok(await S.p.$('[data-tema="rx-torace"]').then(Boolean) || await S.p.$eval('li.prg-coperto', () => true).catch(() => false), 'RX del torace presente');
  const coperti = await S.p.$$eval('li.prg-coperto .prg-nome', (xs) => xs.map((x) => x.textContent.trim()));
  ok(coperti.some((x) => /RX del torace/.test(x)) && coperti.some((x) => /non usa un arto/.test(x)), `argomenti coperti: ${coperti.join(' | ')}`);
  const anno1 = await S.p.$eval('.prg-anni > div:first-child small', (x) => x.textContent);
  ok(/^[23]\/\d+ coperti/.test(anno1), `1° anno: ${anno1}`);
  // «tutti gli anni»: compaiono 3° e 4°
  await S.p.click('[data-fino="0"]'); await S.p.waitForTimeout(400);
  const anniTutti = await S.p.$$eval('.prg-tema .prg-anno', (xs) => [...new Set(xs.map((x) => x.textContent))].sort());
  ok(anniTutti.join(' ') === '1° 2° 3° 4°', `tutti gli anni: ${anniTutti.join(' ')}`);
  // l'area Bambino: «non usa un arto» coperto, «febbre e tosse» ha 1 caso non fatto → niente attestato; controllo il riepilogo
  const [rie] = await Promise.all([S.ctx.waitForEvent('page'), S.p.click('[data-riepilogo]')]); await rie.waitForLoadState();
  const testoR = await rie.evaluate(() => document.body.innerText);
  await rie.screenshot({ path: OUT + '/2-riepilogo.png', fullPage: true });
  ok(/Giulia Rossi/.test(testoR) && /2° anno di corso/.test(testoR) && /RX del torace: leggerla con metodo/.test(testoR) && /coperto/.test(testoR), 'riepilogo per il tutor: nome, anno, argomenti e stato');
  await rie.close();
  // attestato: completo l'area Bambino (anche febbre e tosse) e ricarico
  for (const id of P.aree.find((a) => a.id === 'bambino').temi.flatMap((t) => t.casi)) {
    if (bimbo.includes(id)) continue;
    const c = await api(adm, `/api/casi/${id}/completo`).catch(() => null); if (!c?.opzioni) continue;
    const giuste = c.opzioni.map((o, i) => (o.corretta ? i : -1)).filter((i) => i >= 0);
    await api(ckS, `/api/casi/${id}`);
    await api(ckS, `/api/casi/${id}/risposta`, 'POST', { scelte: giuste, sicurezza: {}, dettagli: { comunicazione: c.comunicazione ? { livello: c.comunicazione.livello, destinatari: c.comunicazione.destinatari } : undefined } });
  }
  await S.p.goto(B + '/?prova#/'); await S.p.waitForTimeout(500); await S.p.reload(); await S.p.goto(B + '/?prova#/programma'); await S.p.waitForSelector('.prg-area'); await S.p.waitForTimeout(800);
  const btA = await S.p.$('[data-attestato="bambino"]');
  ok(btA, 'area Bambino completata: pulsante «Attestato dell\'area»');
  if (btA) { const [w] = await Promise.all([S.ctx.waitForEvent('page'), btA.click()]); await w.waitForLoadState();
    const t = await w.evaluate(() => document.body.innerText); await w.screenshot({ path: OUT + '/3-attestato.png' });
    ok(/ATTESTATO DI COMPLETAMENTO/.test(t) && /«Bambino»/.test(t) && /Giulia Rossi/.test(t), 'attestato dell\'area con nome e area'); await w.close(); }
  ok(!(await S.p.$('#prg-docente')), 'la specializzanda non vede «I tuoi specializzandi»');
  ok(!S.err.length, 'nessun errore JavaScript (studente)' + (S.err.length ? ': ' + S.err.join(' | ') : ''));

  // ---- docente
  const cl = await api(ckD, '/api/classi/nuova', 'POST', { nome: 'Specializzandi 2° anno', membri: [stu.account.id], compiti: [], avvisa: false });
  const D = await pag(ckD);
  await D.p.goto(B + '/?prova#/programma'); await D.p.waitForSelector('#prg-docente');
  await D.p.click('#prg-docente summary'); await D.p.waitForSelector('#prg-docente table', { timeout: 15000 }); await D.p.waitForTimeout(400);
  await D.p.screenshot({ path: OUT + '/4-docente.png', fullPage: true });
  const riga = await D.p.$eval('#prg-docente tbody tr', (r) => r.innerText);
  ok(/Giulia Rossi/.test(riga) && /2°/.test(riga), `riga della specializzanda: ${riga.replace(/\s+/g, ' ')}`);
  await D.p.click('#prg-docente [data-vedi="0"]'); await D.p.waitForTimeout(500);
  const testa = await D.p.$eval('.prg-altro', (x) => x.textContent);
  ok(/Giulia Rossi/.test(testa) && /il suo/.test(await D.p.$eval('.prg-pill.attiva', (x) => x.textContent)), 'vista del programma di lei (anno: «il suo»)');
  ok(await D.p.$$eval('li.prg-coperto', (xs) => xs.length) >= 2, 'con i suoi argomenti coperti');
  ok(!(await D.p.$('button[data-tema]')), 'nella vista di lei niente «Inizia»');
  await D.p.screenshot({ path: OUT + '/5-vista-studente.png', fullPage: true });
  await D.p.click('[data-torna]'); await D.p.waitForTimeout(400);
  await D.p.click('[data-assegna="massa-polmonare"]'); await D.p.waitForSelector('.prg-assegna select');
  await D.p.click('.prg-assegna button'); await D.p.waitForSelector('.prg-assegna [data-esito].ok', { timeout: 10000 });
  await D.p.locator('.prg-assegna').screenshot({ path: OUT + '/6-assegna.png' });
  const classi = await api(ckD, '/api/classi'), mia = classi.find((c) => c.id === cl.id);
  const comp = mia?.compiti?.find((k) => /Massa polmonare/.test(k.titolo));
  ok(comp && comp.casi.length >= 3 && comp.scadenza, `compito creato: «${comp?.titolo}», ${comp?.casi?.length} casi, scadenza ${comp?.scadenza}`);
  const visto = await api(ckS, '/api/classi');
  ok(visto.some((c) => c.compiti?.some((k) => /Massa polmonare/.test(k.titolo))), 'la specializzanda vede il compito');
  ok(!D.err.length, 'nessun errore JavaScript (docente)' + (D.err.length ? ': ' + D.err.join(' | ') : ''));
  // telefono: niente scorrimento laterale
  const M = await pag(ckS, 390); await M.p.goto(B + '/?prova#/programma'); await M.p.waitForSelector('.prg-area'); await M.p.waitForTimeout(600);
  ok(await M.p.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), 'telefono: nessuno scorrimento laterale');
  await M.p.screenshot({ path: OUT + '/7-telefono.png' });
} catch (e) { ok(false, 'ERRORE ' + (e.stack || e)); }
finally { await b.close(); sim.kill(); }
const ko = esiti.filter(([x]) => !x).length; console.log(`${esiti.length - ko}/${esiti.length}`); process.exit(ko ? 1 : 0);
