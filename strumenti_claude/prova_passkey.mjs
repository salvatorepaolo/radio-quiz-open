// prova_passkey.mjs (29/11/2026): passkey nel browser vero, con l'autenticatore virtuale di Chrome (CDP WebAuthn).
// Iscrizione → profilo → «Crea una passkey» → esci → «Entra con una passkey» → dentro; poi eliminazione e rifiuto.
import { spawn } from 'node:child_process'; import { createRequire } from 'node:module';
const T = '/Volumes/Caloggero/piattaforma-quiz/cloud/test/';
const { chromium } = createRequire(T + 'package.json')('playwright');
const PORTA = +process.env.PORTA_PROVA || (19700 + Math.floor(Math.random() * 90)), B = `http://localhost:${PORTA}`;
const sim = spawn(process.execPath, [T + 'simulatore.mjs'], { env: { ...process.env, PORTA: String(PORTA), CASI: '/Volumes/Caloggero/piattaforma-quiz/casi-free' }, stdio: ['ignore', 'pipe', 'inherit'] });
await new Promise((r) => sim.stdout.on('data', (d) => { if (/pronto/.test(d)) r(); }));
const b = await chromium.launch(); let ko = 0; const errori = [];
const ok = (n, c, x = '') => { console.log(`${c ? 'OK ' : 'KO '} ${n}${x !== '' ? ' → ' + JSON.stringify(x) : ''}`); if (!c) ko++; };
try {
  const ctx = await b.newContext({ viewport: { width: 1280, height: 860 }, locale: 'it-IT' });
  const p = await ctx.newPage(); p.on('pageerror', (e) => errori.push(e.message)); p.on('dialog', (d) => d.accept());
  // autenticatore virtuale: piattaforma (come Touch ID), chiavi residenti, verifica dell'utente sempre riuscita
  const cdp = await ctx.newCDPSession(p);
  await cdp.send('WebAuthn.enable');
  const { authenticatorId } = await cdp.send('WebAuthn.addVirtualAuthenticator', { options: { protocol: 'ctap2', transport: 'internal', hasResidentKey: true, hasUserVerification: true, isUserVerified: true, automaticPresenceSimulation: true } });
  // iscrizione e conferma
  await p.goto(B + '/?prova');
  const r = await p.evaluate(async () => (await fetch('/api/iscrizione', { method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ nome: 'Marie Curie', email: 'marie@example.com', password: 'prova-sicura-2026', categoria: 'specializzando', privacy: true, maggiorenne: true }) })).status);   // gitleaks:allow (account di prova sul simulatore locale)
  const link = (await p.evaluate(() => fetch('/__posta').then((x) => x.text()))).match(/#\/conferma\/[\w.-]+/g)?.pop();
  ok('1 iscrizione confermata', r === 200 && !!link, { r, link });
  await p.goto(B + '/?prova' + link); await p.waitForFunction(() => /#\/caso\//.test(location.hash), null, { timeout: 30000 }).catch(() => {});
  // profilo: sezione Passkey
  await p.goto(B + '/?prova#/profilo'); await p.waitForSelector('#pr-sez-passkey:not([hidden])', { timeout: 15000 });
  ok('2 profilo: sezione «Passkey» con l\'invito a crearne una', /Nessuna passkey/.test(await p.textContent('#pr-passkey-elenco')));
  await p.click('#pr-passkey-crea');
  await p.waitForFunction(() => /creata/.test(document.querySelector('#pr-passkey-msg').textContent) || /non creata|annullata/i.test(document.querySelector('#pr-passkey-msg').textContent), null, { timeout: 20000 }).catch(() => {});
  const el = await p.evaluate(() => ({ msg: document.querySelector('#pr-passkey-msg').textContent, voci: [...document.querySelectorAll('#pr-passkey-elenco .pk-nome')].map((x) => x.textContent) }));
  ok('3 «Crea una passkey»: creata e nell\'elenco con il nome del dispositivo', /creata ✓/.test(el.msg) && el.voci.length === 1 && /Linux|Mac|Windows/.test(el.voci[0]), el);
  const cred = (await cdp.send('WebAuthn.getCredentials', { authenticatorId })).credentials;
  ok('4 la chiave privata resta nell\'autenticatore (credenziale residente, rpId localhost)', cred.length === 1 && cred[0].isResidentCredential && cred[0].rpId === 'localhost', cred.map((c) => ({ rp: c.rpId, res: c.isResidentCredential })));
  // seconda creazione sullo stesso dispositivo: rifiutata dal browser (excludeCredentials)
  await p.click('#pr-passkey-crea'); await p.waitForTimeout(1500);
  ok('5 seconda passkey sullo stesso dispositivo: messaggio chiaro', /già una passkey/.test(await p.textContent('#pr-passkey-msg')), await p.textContent('#pr-passkey-msg'));
  // esci e rientra con la passkey
  await p.evaluate(() => fetch('/api/esci', { method: 'POST', credentials: 'same-origin' }));
  await p.goto(B + '/?prova#/'); await p.reload(); await p.waitForSelector('#btn-passkey:not([hidden])', { timeout: 15000 });
  ok('6 pagina di accesso: pulsante «Entra con una passkey»', true);
  await p.click('#btn-passkey');
  await p.waitForSelector('#vista-accesso', { state: 'hidden', timeout: 20000 }).catch(() => {});
  const dentro = await p.evaluate(async () => { const r = await fetch('/api/io', { credentials: 'same-origin' }); return r.ok ? (await r.json()).nome : r.status; });
  ok('7 entrato con la passkey, senza password', dentro === 'Marie Curie', { dentro, msg: await p.textContent('#msg-accesso').catch(() => '') });
  // eliminata dal profilo: non entra più
  await p.goto(B + '/?prova#/profilo'); await p.waitForSelector('#pr-passkey-elenco [data-pk-elimina]', { timeout: 15000 });
  ok('8 elenco: data di ultimo uso', /usata il/.test(await p.textContent('#pr-passkey-elenco')));
  await p.click('#pr-passkey-elenco [data-pk-elimina]'); await p.waitForTimeout(800);
  ok('9 eliminata', /Nessuna passkey/.test(await p.textContent('#pr-passkey-elenco')));
  await p.evaluate(() => fetch('/api/esci', { method: 'POST', credentials: 'same-origin' }));
  await p.goto(B + '/?prova#/'); await p.reload(); await p.waitForSelector('#btn-passkey:not([hidden])', { timeout: 15000 });
  await p.click('#btn-passkey'); await p.waitForTimeout(2000);
  ok('10 passkey eliminata dal sito: accesso rifiutato con un messaggio', /non riconosciuta/.test(await p.textContent('#msg-accesso')), await p.textContent('#msg-accesso'));
  // in inglese
  await p.goto(B + '/?prova&lang=en#/'); await p.waitForSelector('#btn-passkey:not([hidden])', { timeout: 15000 });
  ok('11 in inglese', /Sign in with a passkey/.test(await p.textContent('#btn-passkey')), await p.textContent('#btn-passkey'));
  await p.goto(B + '/?lang=it');
  // visualizzatore scaricabile: niente passkey
  const c2 = await ctx.newPage(); await c2.goto(B + '/client/index.html'); await c2.waitForTimeout(1500);
  ok('12 visualizzatore scaricabile: nessun pulsante passkey visibile', await c2.evaluate(() => [...document.querySelectorAll('.solo-passkey')].every((e) => e.hidden || !e.offsetParent)));
  ok('13 nessun errore JavaScript', !errori.length, errori.slice(0, 3));
} catch (e) { console.log('KO eccezione', e.message); ko++; }
finally { await b.close(); sim.kill(); console.log(ko ? `FALLITI ${ko}` : 'TUTTO OK'); process.exit(ko ? 1 : 0); }
