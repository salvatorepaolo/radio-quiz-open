// prova nel browser (simulatore su PORTA): richiesta di seguire un docente, ammissione, classe con approvazione, invito, togli
import { createRequire } from 'node:module';
const require = createRequire('/Volumes/Caloggero/piattaforma-quiz/cloud/test/package.json');
const { chromium } = require('playwright');
const B = `http://localhost:${process.env.PORTA || 8397}`;
const api = async (ck, url, corpo) => { const r = await fetch(B + url, { method: corpo ? 'POST' : 'GET', headers: { 'content-type': 'application/json', ...(ck ? { cookie: ck } : {}) }, body: corpo ? JSON.stringify(corpo) : undefined }); return { r, j: await r.json().catch(() => null) }; };
const entra = async (c) => (await fetch(B + '/api/accesso', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(c) })).headers.get('set-cookie').split(';')[0];
const adm = await entra({ codice: 'admin-test-0000' });
const doc = (await api(adm, '/api/account', { nome: 'Dario Docente', ruolo: 'docente' })).j, st = (await api(adm, '/api/account', { nome: 'Sara Studente', ruolo: 'specializzando', email: 'sara@esempio.test' })).j;
const ckD = await entra({ codice: doc.codice }), ckS = await entra({ codice: st.codice });
const br = await chromium.launch(), err = [], out = {};
const pagina = async (ck) => { const ctx = await br.newContext({ viewport: { width: 1300, height: 950 } }); await ctx.addCookies([{ name: 'quiz', value: ck.split('=').slice(1).join('='), url: B }]);
  const p = await ctx.newPage(); p.on('pageerror', (e) => err.push(e.message)); p.on('dialog', (d) => d.accept()); return p; };
// studentessa: profilo → sceglie Dario → in attesa
const ps = await pagina(ckS); await ps.goto(B + '/#/profilo'); await ps.waitForSelector('#pr-docenti-lista button', { timeout: 20000 });
await ps.click('#pr-docenti-lista button'); await ps.waitForSelector('.chip-attesa', { timeout: 10000 });
out.profilo = [await ps.$eval('#pr-docenti-scelti', (e) => e.innerText), await ps.$eval('#pr-doc-msg', (e) => e.innerText)];
await ps.screenshot({ path: '/Volumes/Caloggero/_viste_1216/classi_profilo.png' });
// docente: classi → richiesta → ammetti; crea classe con approvazione, invita
const cl = (await api(ckD, '/api/classi', { nome: 'Gruppo prova', membri: [], compiti: [], avvisa: false, approvazione: true })).j;
const pd = await pagina(ckD); await pd.goto(B + '/#/classi'); await pd.waitForSelector('.rd-ammetti', { timeout: 20000 });
out.richieste = await pd.$eval('#cl-richieste-doc', (e) => e.innerText.slice(0, 200));
await pd.screenshot({ path: '/Volumes/Caloggero/_viste_1216/classi_docente_1.png' });
await pd.click('.rd-ammetti'); await pd.waitForTimeout(1500);
out.dopoAmmissione = await pd.$eval('#cl-richieste-doc', (e) => e.innerText);
// la studentessa apre il link: chiede di entrare
await ps.goto(B + '/#/classe/' + cl.codice); await ps.waitForSelector('#ec-entra', { timeout: 15000 }); out.bottone = await ps.$eval('#ec-entra', (e) => e.textContent);
await ps.click('#ec-entra'); await ps.waitForTimeout(1200); out.studente = await ps.$eval('#ec-box h1', (e) => e.textContent);
await pd.reload(); await pd.waitForSelector('.cl-ammetti', { timeout: 15000 });
await pd.fill('.cl-email', 'nuovo@esempio.test'); await pd.click('.cl-invita'); await pd.waitForSelector('#cl-lista .stato.ok', { timeout: 10000 }); out.invito = await pd.$eval('#cl-lista .stato.ok', (e) => e.textContent);
await pd.click('.cl-ammetti'); await pd.waitForTimeout(1500);
await pd.evaluate(() => { const d = document.querySelector('.cl-studenti'); if (d) d.open = true; });
await pd.screenshot({ path: '/Volumes/Caloggero/_viste_1216/classi_docente_2.png', fullPage: true });
out.studenti = await pd.$eval('.cl-studenti', (e) => e.innerText).catch(() => 'assente');
await pd.click('.cl-togli-st'); await pd.waitForTimeout(1500); out.dopoTogli = await pd.$$eval('.cl-studenti', (l) => l.length);
console.log(JSON.stringify(out, null, 1)); console.log('errori', err); await br.close();
