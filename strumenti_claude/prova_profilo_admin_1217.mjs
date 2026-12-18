// prova nel browser: l'amministratore apre il profilo e vede solo la sezione delle passkey
import { createRequire } from 'node:module';
const require = createRequire('/Volumes/Caloggero/piattaforma-quiz/cloud/test/package.json');
const { chromium } = require('playwright');
const B = `http://localhost:${process.env.PORTA || 8397}`;
const ck = (await fetch(B + '/api/accesso', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ codice: 'admin-test-0000' }) })).headers.get('set-cookie').split(';')[0];
const br = await chromium.launch(), err = [];
const ctx = await br.newContext({ viewport: { width: 1200, height: 800 }, locale: 'it-IT' }); await ctx.addCookies([{ name: 'quiz', value: ck.split('=').slice(1).join('='), url: B }]);
const p = await ctx.newPage(); p.on('pageerror', (e) => err.push(e.message));
await p.goto(B + '/#/'); await p.waitForTimeout(2500);
console.log('pulsante profilo visibile:', await p.$eval('#btn-profilo', (e) => !e.hidden));
await p.goto(B + '/#/profilo'); await p.waitForTimeout(2500);
console.log('visibili:', await p.$$eval('#vista-profilo > *', (l) => l.filter((e) => e.offsetParent).map((e) => e.id || e.tagName)));
await p.screenshot({ path: '/Volumes/Caloggero/_viste_1216/profilo_admin.png' });
console.log('errori', err); await br.close();
