// prova_sezione_sirm.mjs (18/12/2026): la sezione SIRM come la vede un membro SIRM (non amministratore), da mostrare alla SIRM:
// elenco con i bollini, caso aperto, risposta, condivisione e sfida, editor del revisore. Computer e telefono.
import { spawn } from 'node:child_process'; import { createRequire } from 'node:module'; import os from 'node:os';
const T = '/Volumes/Caloggero/piattaforma-quiz/cloud/test/';
const { chromium } = createRequire(T + 'package.json')('playwright');
const PORTA = 23750, B = `http://localhost:${PORTA}`, OUT = os.homedir() + '/Documents/Caloggero/_prova_sirm';
const sim = spawn(process.execPath, [T + 'simulatore.mjs'], { env: { ...process.env, PORTA: String(PORTA), CASI: '/Volumes/Caloggero/piattaforma-quiz/casi-free' }, stdio: ['ignore', 'pipe', 'inherit'] });
await new Promise((ok) => sim.stdout.on('data', (d) => { if (/pronto/.test(d)) ok(); }));
const api = async (ck, u, b) => { const r = await fetch(B + u, { method: b ? 'POST' : 'GET', headers: { 'content-type': 'application/json', ...(ck ? { cookie: ck } : {}) }, body: b ? JSON.stringify(b) : undefined }); return { r, j: await r.json().catch(() => null) }; };
const entra = async (corpo) => (await fetch(B + '/api/accesso', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(corpo) })).headers.get('set-cookie').split(';')[0];
let ok = 0, ko = 0; const err = []; const esito = (c, t) => { console.log(`${c ? 'OK' : 'KO'}  ${t}`); c ? ok++ : ko++; };
const adm = await entra({ codice: 'admin-test-0000' });
const cod = (await api(adm, '/api/account', { nome: 'Marco Ascenti', ruolo: 'specializzando' })).j.codice;
const acc = (await api(adm, '/api/account')).j; const id = (Array.isArray(acc) ? acc : acc.account).find((a) => a.nome === 'Marco Ascenti').id;
await api(adm, `/api/account/${id}`, { sirm: true });
const ck = await entra({ codice: cod });
const b = await chromium.launch({ headless: true, args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
for (const [nome, vp, mob] of [['pc', { width: 1440, height: 900 }, false], ['tel', { width: 390, height: 844 }, true]]) {
  const ctx = await b.newContext({ viewport: vp, isMobile: mob, hasTouch: mob, locale: 'it-IT' }); const [n, v] = ck.split('='); await ctx.addCookies([{ name: n, value: v, url: B }]);
  const p = await ctx.newPage(); p.on('pageerror', (e) => err.push(e.message)); p.setDefaultTimeout(40000);
  try {
    await p.goto(`${B}/#/casi-sirm`); await p.waitForSelector('.sirm-carta'); await p.waitForTimeout(800);
    const l = await p.$$eval('.sirm-carta', (x) => x.map((e) => e.innerText.replace(/\s+/g, ' ').slice(0, 90)));
    esito(l.length >= 8 && l.every((t) => /revisionato/i.test(t)), `${nome}: elenco SIRM ${l.length} casi con bollino`);
    esito(await p.$('.sirm-modifica') !== null, `${nome}: «Modifica» per il revisore`);
    await p.screenshot({ path: `${OUT}/sezione-sirm-${nome}.png` });
    await p.click('.sirm-carta >> nth=0'); await p.waitForSelector('#vista-caso:not([hidden]) #canvas'); await p.waitForTimeout(4000);
    esito(await p.$eval('#q-rivisto', (e) => !e.hidden && /Non ancora revisionato/.test(e.textContent)), `${nome}: bollino nel caso`);
    esito(await p.$('#btn-wa-testa:not([hidden]), #wa-pannello:not([hidden])') !== null, `${nome}: «Condividi» nel caso SIRM`);
    if (!mob) {
      await p.evaluate(() => { if (!document.querySelector('aside.quiz').classList.contains('rapida')) document.querySelector('#q-rapida')?.click(); });
      await p.waitForTimeout(400);
      await p.evaluate(() => { document.querySelectorAll('#q-form .sezione').forEach((f) => { const i = f.querySelector('input'); if (i && !i.checked) i.click(); }); });
      await p.$eval('#btn-conferma', (e) => e.click()); await p.waitForTimeout(3000);
      const d = await p.evaluate(() => ({ fatto: document.querySelector('#btn-conferma').dataset.stato, cond: !!document.querySelector('#q-esito .esito-condividi'), sfida: !!document.querySelector('#btn-sfida-caso') }));
      esito(d.fatto === 'fatto' && d.cond && d.sfida, `risposta, poi condividi e sfida ${JSON.stringify(d)}`);
      await p.click('#btn-sfida-caso'); await p.waitForTimeout(3000);
      esito(/#\/sfida\//.test(p.url()), 'sfida sul caso SIRM creata: ' + p.url().split('#')[1]);
      await p.goto(`${B}/#/casi-sirm`); await p.waitForSelector('.sirm-modifica'); await p.click('.sirm-modifica >> nth=0'); await p.waitForSelector('#vista-editor:not([hidden]) #ed-sirm-rev:not([hidden])');
      esito(true, 'editor del revisore con «Revisionato dal revisore SIRM»');
      await p.screenshot({ path: `${OUT}/sezione-sirm-editor.png` });
    }
  } catch (e) { esito(false, `${nome}: errore ${e.message.split('\n')[0]}`); }
  await ctx.close();
}
esito(!err.length, 'nessun errore JS ' + err.join(' | '));
console.log(`\n${ok} OK, ${ko} KO`); await b.close(); sim.kill(); process.exit(0);
