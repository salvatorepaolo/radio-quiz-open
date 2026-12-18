// prova_modi_preferenza.mjs (17/12/2026): come rispondere ai casi, su smartphone (iPhone 13, Chrome del Mac).
// Al primo caso si sceglie (trova il reperto ×0,5, scelta multipla ×1, referto ×2, checklist facoltativa); la scelta si salva
// nel profilo e dal caso dopo si usa sempre quella, con una riga «Rispondi con … · Cambia». Nessun tempo nella correzione.
// Profilo «Come rispondi ai casi». Inglese. Niente errori JS. Schermate in ~/Documents/Caloggero/_prova_modi.
import { spawn } from 'node:child_process'; import { createRequire } from 'node:module'; import fs from 'node:fs'; import os from 'node:os';
const T = '/Volumes/Caloggero/piattaforma-quiz/cloud/test/';
const { chromium, devices } = createRequire(T + 'package.json')('playwright');
const PORTA = 23697, B = `http://localhost:${PORTA}`, OUT = os.homedir() + '/Documents/Caloggero/_prova_modi';
fs.mkdirSync(OUT, { recursive: true });
const sim = spawn(process.execPath, [T + 'simulatore.mjs'], { env: { ...process.env, PORTA: String(PORTA), CASI: '/Volumes/Caloggero/piattaforma-quiz/casi-free' }, stdio: ['ignore', 'pipe', 'inherit'] });
await new Promise((ok) => sim.stdout.on('data', (d) => { if (/pronto/.test(d)) ok(); }));
const ck = async (codice) => (await fetch(B + '/api/accesso', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ codice }) })).headers.get('set-cookie').split(';')[0];
const ca = await ck('admin-test-0000');
const r = await (await fetch(B + '/api/account', { method: 'POST', headers: { 'content-type': 'application/json', cookie: ca }, body: JSON.stringify({ nome: 'Giovane Prova', ruolo: 'specializzando' }) })).json();
const cookie = await ck(r.codice);
const b = await chromium.launch({ channel: 'chrome' }), err = []; let ok = 0, ko = 0;
const esito = (c, t) => { console.log(`${c ? 'OK' : 'KO'}  ${t}`); c ? ok++ : ko++; };
const [n, v] = cookie.split('=');
const ctx = await b.newContext({ ...devices['iPhone 13'], locale: 'it-IT' });
await ctx.addCookies([{ name: n, value: v, url: B }]);
const p = await ctx.newPage(); p.on('pageerror', (e) => err.push(e.message));
const apri = async (caso) => { await p.goto(B + `/?prova=1#/caso/${caso}`); await p.reload(); await p.waitForSelector('#vista-caso:not([hidden]) #canvas', { timeout: 30000 }); await p.waitForTimeout(2500); };
const foto = (nome) => p.screenshot({ path: `${OUT}/${nome}.png` });
const foto2 = (pg, nome) => pg.screenshot({ path: `${OUT}/${nome}.png` });
const vede = (s) => p.isVisible(s);
const quiz = () => p.evaluate(() => { const vis = (s) => { const e = document.querySelector(s); return !!e && !!(e.offsetWidth || e.offsetHeight || e.getClientRects().length); };
  return { on: document.querySelector('.q-modo button.on')?.dataset.modo, scelta: vis('.q-modo'), riga: vis('#q-modo-riga'), rigaTesto: document.querySelector('#q-modo-riga')?.textContent.trim(),
    form: vis('#q-form'), loc: vis('#q-loc'), referto: vis('#q-referto-box'), check: vis('#q-check'), domanda: document.querySelector('#q-domanda').textContent, conferma: document.querySelector('#btn-conferma').textContent }; });
const io = async () => (await fetch(B + '/api/io', { headers: { cookie } })).json();
const conferma = async () => { for (let k = 0; k < 3 && !(await vede('#q-esito .esito-testa')); k++) { await p.evaluate(() => document.querySelector('#btn-conferma').click()); await p.waitForTimeout(1300); } };
const tocca = async () => { await p.evaluate(() => document.querySelector('#btn-punta').click()); await p.waitForTimeout(700);
  const c = await p.evaluate(() => { const r = document.querySelector('#canvas').getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; });
  await p.mouse.click(c.x, c.y); await p.waitForTimeout(500); };

// 1. primo caso: si propone come rispondere (scelta multipla preselezionata), checklist spenta
await apri('caso-tcia-228');
let q = await quiz();
esito(q.scelta && !q.riga && q.on === 'scelte', `primo caso: scelta proposta, scelta multipla di base (${q.on})`);
const ord = await p.evaluate(() => [...document.querySelectorAll('.q-modo button[data-modo]')].map((x) => x.dataset.modo).join());
esito(ord === 'reperto,scelte,referto', `ordine: trova il reperto, scelta multipla, referto (${ord})`);
const box = await p.evaluate(() => [...document.querySelectorAll('.q-modo button[data-modo]')].map((x) => { const r = x.getBoundingClientRect(); return [Math.round(r.top), Math.round(r.height)]; }));
esito(new Set(box.map((x) => x[0])).size === 1 && box.every((x) => x[1] >= 44 && x[1] <= 64), `pulsanti in una riga, comodi da toccare (${JSON.stringify(box)})`);
esito(await vede('#q-con-check') && !q.check, 'checklist proposta, spenta di base');
await p.evaluate(() => document.querySelector('.q-modo').scrollIntoView({ block: 'start' })); await p.waitForTimeout(300); await foto('1_primo_caso_scelta');

// 2. scelgo «Trova il reperto»: si salva nel profilo e la scelta si chiude in una riga
await p.click('#q-modo-reperto'); await p.waitForTimeout(900);
q = await quiz();
esito(q.on === 'reperto' && !q.form && q.loc && !q.referto && q.scelta, `trova il reperto: solo il punto, la scelta resta aperta fino alla conferma`);
esito(/Dove si trova/.test(q.domanda) && /punto/i.test(q.conferma), `domanda e pulsante («${q.domanda}» / «${q.conferma}»)`);
esito((await io()).modoRisposta === 'reperto', 'preferenza salvata nel profilo (server)');
await p.evaluate(() => document.querySelector('.q-modo').scrollIntoView({ block: 'start' })); await p.waitForTimeout(300); await foto('2_trova_reperto');
await tocca(); await conferma();
const rep = await p.evaluate(() => ({ loc: !!document.querySelector('#q-esito .loc-esito'), tempo: /Tempo di lettura|Tempo passato/.test(document.querySelector('#q-esito').textContent) }));
esito(rep.loc && !rep.tempo, 'correzione del punto, senza tempo');
await foto('3_reperto_corretto');

// 3. caso successivo: si usa sempre quella, senza chiedere
await apri('caso-tcia-002');
q = await quiz();
esito(!q.scelta && q.riga && q.on === 'reperto' && /Trova il reperto/.test(q.rigaTesto), `caso dopo: sempre «Trova il reperto» (${q.rigaTesto})`);
// caso senza reperto da trovare: scelta multipla, con il motivo
await apri('caso-tcia-044'); q = await quiz();
esito(q.on === 'scelte' && /reperto da trovare/.test(q.rigaTesto), `caso senza segno: scelta multipla con il motivo (${q.rigaTesto})`);

// 4. «Cambia» → referto con checklist: la checklist diventa obbligatoria
await apri('caso-tcia-228');
await p.click('#q-modo-cambia'); await p.waitForTimeout(300);
esito(await vede('.q-modo'), '«Cambia» riapre la scelta');
await p.click('#q-modo-referto'); await p.click('#q-con-check'); await p.waitForTimeout(900);
q = await quiz();
esito(q.on === 'referto' && q.referto && !q.form && !q.loc && q.check, 'referto con checklist');
const pr = await io(); esito(pr.modoRisposta === 'referto' && pr.conChecklist === true, 'profilo: referto e checklist');
await p.evaluate(() => document.querySelector('.q-modo').scrollIntoView({ block: 'start' })); await p.waitForTimeout(300); await foto('4_referto_checklist');
await p.fill('#q-referto', 'RX ginocchio sinistro in proiezione AP. Si valutano i rapporti articolari, le corticali e i tessuti molli.');
for (let k = 0; k < 2; k++) { await p.evaluate(() => document.querySelector('#btn-conferma').click()); await p.waitForTimeout(1000); }
esito(!(await vede('#q-esito .esito-testa')) && /Checklist/.test(await p.textContent('#q-esito')), 'checklist scelta: la conferma aspetta le spunte');
await p.evaluate(() => document.querySelectorAll('#q-check .qc-voci input').forEach((x) => { x.checked = true; x.dispatchEvent(new Event('change', { bubbles: true })); }));
await conferma();
esito(await vede('#q-esito .esito-testa'), 'con le spunte il referto si conferma');

// 5. progressi per modalità
const g = await (await fetch(B + '/api/io/progressi', { headers: { cookie } })).json();
esito(g.modi?.['caso-tcia-228']?.reperto != null && g.modi?.['caso-tcia-228']?.referto != null, `progressi per modalità ${JSON.stringify(g.modi?.['caso-tcia-228'])}`);

// 6. profilo: «Come rispondi ai casi»
await p.goto(B + '/?prova=1#/profilo'); await p.reload(); await p.waitForTimeout(2500);
const prof = await p.evaluate(() => ({ modo: document.querySelector('input[name="pr-modo"]:checked')?.value, check: document.querySelector('#pr-checklist')?.checked }));
esito(prof.modo === 'referto' && prof.check === true, `profilo mostra la scelta (${JSON.stringify(prof)})`);
await p.check('input[name="pr-modo"][value="scelte"]'); await p.uncheck('#pr-checklist');
await p.evaluate(() => document.querySelector('#form-profilo').requestSubmit()); await p.waitForTimeout(1200);
const pr2 = await io(); esito(pr2.modoRisposta === 'scelte' && pr2.conChecklist === false, 'profilo: cambiata in scelta multipla senza checklist');
await p.evaluate(() => document.querySelector('#pr-sez-risposta').scrollIntoView({ block: 'start' })); await p.waitForTimeout(300); await foto('5_profilo');
await apri('caso-tcia-228'); q = await quiz();
esito(q.on === 'scelte' && !q.check && q.riga && !q.scelta, `dopo il profilo: scelta multipla (${q.rigaTesto})`);

// 6b. community (almeno 5 altri iscritti nella stessa modalità) e sfida «trova il reperto» su WhatsApp
for (let k = 0; k < 5; k++) {
  const a = await (await fetch(B + '/api/account', { method: 'POST', headers: { 'content-type': 'application/json', cookie: ca }, body: JSON.stringify({ nome: 'Collega ' + k, ruolo: 'specializzando' }) })).json();
  const c2 = await ck(a.codice);
  await fetch(B + '/api/casi/caso-tcia-228/risposta', { method: 'POST', headers: { 'content-type': 'application/json', cookie: c2 }, body: JSON.stringify({ modo: 'scelte', scelte: [k], sicurezza: {}, dettagli: {} }) });
}
await apri('caso-tcia-228');
await p.evaluate(() => { const x = document.querySelector('#q-form input'); x.checked = true; x.dispatchEvent(new Event('change', { bubbles: true })); });
await conferma();
const com = await p.evaluate(() => document.querySelector('#q-esito .esito-community')?.textContent || '');
esito(/community/.test(com), `community dopo la risposta («${com}»)`);
const wa = await p.evaluate(() => decodeURIComponent(document.querySelector('#btn-wa-reperto')?.href || ''));
esito(/modo=reperto/.test(wa) && /trova il reperto/i.test(wa), 'sfida «trova il reperto» su WhatsApp');
await p.evaluate(() => document.querySelector('#q-esito .esito-condividi')?.scrollIntoView({ block: 'center' })); await p.waitForTimeout(300); await foto('6_community_sfida');
const html = await (await fetch(B + '/c/caso-tcia-228?da=whatsapp&modo=reperto')).text();
esito(/modo=reperto/.test(html) && /trova il reperto in un tocco/.test(html), 'pagina del link: anteprima e rimando con la modalità');
// un amico (nessuna preferenza) apre il link: «Trova il reperto», senza scelta e senza salvare la preferenza
const a2 = await (await fetch(B + '/api/account', { method: 'POST', headers: { 'content-type': 'application/json', cookie: ca }, body: JSON.stringify({ nome: 'Amico', ruolo: 'specializzando' }) })).json();
const [n2, v2] = (await ck(a2.codice)).split('=');
const ctx2 = await b.newContext({ ...devices['iPhone 13'], locale: 'it-IT' }); await ctx2.addCookies([{ name: n2, value: v2, url: B }]);
const p2 = await ctx2.newPage(); p2.on('pageerror', (e) => err.push(e.message));
await p2.goto(B + '/?da=whatsapp&modo=reperto#/caso/caso-tcia-228'); await p2.waitForSelector('#vista-caso:not([hidden]) #canvas', { timeout: 30000 }); await p2.waitForTimeout(2500);
const am = await p2.evaluate(() => ({ on: document.querySelector('.q-modo button.on')?.dataset.modo, riga: document.querySelector('#q-modo-riga')?.textContent, url: location.search }));
esito(am.on === 'reperto' && /Sfida/.test(am.riga) && !/modo=/.test(am.url), `l'amico apre in «Trova il reperto» (${JSON.stringify(am)})`);
await foto2(p2, '7_amico_sfida'); await ctx2.close();
// 8. ciclo leggero: prossimo caso, obiettivo del giorno, storia, sfida lampo, classifica della settimana
{
  const az = await p.evaluate(() => { const b = document.querySelector('#q-esito #btn-prossimo'); const r = b?.getBoundingClientRect();
    return { vis: !!b && !b.hidden && !!b.offsetHeight, testo: b?.textContent, h: r ? Math.round(r.height) : 0, sticky: b ? getComputedStyle(b.closest('.esito-azioni')).position : '' }; });
  esito(az.vis && az.h >= 48 && az.sticky === 'sticky', `«Prossimo caso» grande e fisso in basso (${JSON.stringify(az)})`);
  const gi = await p.evaluate(() => ({ anello: !!document.querySelector('#q-esito .giornata .anello-oggi'), testo: document.querySelector('#q-esito .giornata')?.textContent.replace(/\s+/g, ' ').trim(), chip: !!document.querySelector('#gioco-chip .anello-oggi') }));
  esito(gi.anello && gi.chip, `obiettivo del giorno nella correzione e in alto («${gi.testo}»)`);
  await p.evaluate(() => document.querySelector('#q-esito .giornata')?.scrollIntoView({ block: 'center' })); await p.waitForTimeout(300); await foto('8_obiettivo_giorno');
  await p.click('#btn-storia-giorno'); await p.waitForSelector('#storia-box img', { timeout: 10000 });
  esito(await vede('#storia-box img'), 'storia «la mia giornata» pronta da condividere');
  await p.evaluate(() => document.querySelector('#storia-box img').scrollIntoView({ block: 'center' })); await p.waitForTimeout(400); await foto('9_storia');
  const prima = await p.evaluate(() => location.hash);
  await p.evaluate(() => document.querySelector('#btn-prossimo').click()); await p.waitForTimeout(3500);
  const dopo = await p.evaluate(() => location.hash);
  esito(dopo !== prima && /#\/caso\//.test(dopo), `un tocco e si apre un altro caso (${prima} → ${dopo})`);
  // sfida lampo
  const sf = await (await fetch(B + '/api/sfide', { method: 'POST', headers: { 'content-type': 'application/json', cookie }, body: JSON.stringify({ lampo: true }) })).json();
  esito(!!sf.codice && sf.n >= 1, `sfida lampo creata (${sf.n} casi)`);
  await p.goto(B + '/?prova=1#/sfida/' + sf.codice); await p.reload(); await p.waitForTimeout(2500);
  esito(/Trova il reperto/.test(await p.textContent('body')), 'pagina della sfida lampo: si gioca in «Trova il reperto»');
  await foto('10_sfida_lampo');
  const acc = await p.$('#sf-accetta') || await p.$('#sf-gioca');
  if (acc) { await acc.click(); await p.waitForSelector('#vista-caso:not([hidden]) #canvas', { timeout: 30000 }); await p.waitForTimeout(2500);
    const m = await p.evaluate(() => document.querySelector('.q-modo button.on')?.dataset.modo); esito(m === 'reperto', `il caso della sfida si apre in «Trova il reperto» (${m})`); }
  // classifica della settimana: io e un amico della sfida
  const fa = await (await fetch(B + '/api/account', { method: 'POST', headers: { 'content-type': 'application/json', cookie: ca }, body: JSON.stringify({ nome: 'Luca Verdi', ruolo: 'specializzando' }) })).json();
  const cf = await ck(fa.codice);
  await fetch(B + `/api/sfide/${sf.codice}/partecipa`, { method: 'POST', headers: { 'content-type': 'application/json', cookie: cf }, body: JSON.stringify({ nome: 'Luca', classifica: true }) });
  await fetch(B + '/api/io/profilo', { method: 'POST', headers: { 'content-type': 'application/json', cookie: cf }, body: JSON.stringify({ classificaSettimana: true }) });
  await fetch(B + '/api/casi/caso-tcia-228/risposta', { method: 'POST', headers: { 'content-type': 'application/json', cookie: cf }, body: JSON.stringify({ modo: 'scelte', scelte: [0], sicurezza: {}, dettagli: {} }) });
  await p.goto(B + '/?prova=1#/progressi'); await p.reload(); await p.waitForSelector('#settimana-card', { timeout: 15000 }); await p.waitForTimeout(800);
  esito(/Entra nella classifica/.test(await p.textContent('#settimana-card')), 'classifica della settimana: invito a entrare');
  await p.click('#sett-entra'); await p.waitForTimeout(1500);
  const cl = await p.evaluate(() => [...document.querySelectorAll('#settimana-card li b')].map((x) => x.textContent));
  esito(cl.some((x) => /Luca V\./.test(x)) && cl.some((x) => /\(tu\)/.test(x)), `classifica: ${cl.join(' | ')}`);
  await p.evaluate(() => document.querySelector('#settimana-card').scrollIntoView({ block: 'center' })); await p.waitForTimeout(300); await foto('11_classifica_settimana');
}
// 7. inglese
await p.evaluate(() => { localStorage.setItem('rq-lingua', 'en'); }); await apri('caso-tcia-228');
const en = await p.textContent('#q-modo-riga'); esito(/Answer with/.test(en) && /Multiple choice/.test(en), `inglese (${en.trim()})`);
await p.evaluate(() => { localStorage.setItem('rq-lingua', 'it'); });
esito(!err.length, `nessun errore JS ${err.join(' | ')}`);
console.log(`\n${ok} OK, ${ko} KO`);
await b.close(); sim.kill(); process.exit(ko ? 1 : 0);
