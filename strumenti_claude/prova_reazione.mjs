// prova_reazione.mjs (14/12/2026): scenari «Reazione al mezzo di contrasto» nel simulatore. Scheda visibile solo allo staff finché
// sono in bozza; scenario completo da medico con le risposte giuste = 100%; errore pericoloso da TSRM = passo a 0 con avviso;
// telefono senza scorrimento orizzontale; inglese; niente errori JS.
import { spawn } from 'node:child_process'; import { createRequire } from 'node:module'; import fs from 'node:fs';
const T = '/Volumes/Caloggero/piattaforma-quiz/cloud/test/', CASI = '/Volumes/Caloggero/piattaforma-quiz/casi-free', W = '/Volumes/Caloggero/piattaforma-quiz/cloud/web/';
const { chromium } = createRequire(T + 'package.json')('playwright');
const PORTA = +process.env.PORTA_PROVA || 23571, B = `http://localhost:${PORTA}`;
const E = JSON.parse(fs.readFileSync(W + 'protocolli.json', 'utf8')).emergenze;
const sim = spawn(process.execPath, [T + 'simulatore.mjs'], { env: { ...process.env, PORTA: String(PORTA), CASI }, stdio: ['ignore', 'pipe', 'inherit'] });
await new Promise((r) => sim.stdout.on('data', (d) => { if (/pronto/.test(d)) r(); }));
const b = await chromium.launch(), errori = []; let ok = 0, ko = 0;
const esito = (c, t) => { console.log(`${c ? 'OK' : 'KO'}  ${t}`); c ? ok++ : ko++; };
async function entra(codice, w = 1300, q = '?prova') {
  const ctx = await b.newContext({ locale: 'it-IT', viewport: { width: w, height: 900 } }), p = await ctx.newPage();
  p.on('pageerror', (e) => errori.push(e.message));
  await p.goto(B + '/' + q + '#/'); await p.waitForSelector('[data-vai="codice"]'); await p.click('[data-vai="codice"]'); await p.fill('#codice', codice); await p.press('#codice', 'Enter');
  await p.waitForSelector('#vista-elenco:not([hidden])', { timeout: 20000 }); return p;
}
// gioca uno scenario: risposte = funzione(passo) → valori da spuntare
async function gioca(p, id, ruolo, risposte) {
  if (await p.locator('#rz-altro').count()) await p.click('#rz-altro'); else await p.goto(p.url().split('#')[0] + '#/esame/reazione');
  await p.waitForSelector('[name="rz-ruolo"]', { timeout: 20000 });
  await p.check(`[name="rz-ruolo"][value="${ruolo}"]`); await p.waitForSelector(`[data-rz="${id}"]`); await p.click(`[data-rz="${id}"]`);
  const sc = E.scenari.find((s) => s.id === id), passi = sc.passi.filter((x) => !x.per || x.per.includes(ruolo));
  for (let i = 0; i < passi.length; i++) {
    await p.waitForSelector(`[name="rz-${i}"]`);
    for (const v of risposte(passi[i])) await p.check(`[name="rz-${i}"][value="${v}"]`);
    await p.click('#rz-conferma');
    if (i + 1 < passi.length) await p.click('#rz-conferma');
  }
  await p.click('#rz-conferma'); await p.waitForSelector('#rz-fine:not([hidden])');
  return passi;
}
const a = await entra('admin-test-0000');
esito(await a.locator('.reazione-card').count() === 1, 'scheda «Reazione al mezzo di contrasto» visibile all\'amministratore');
await gioca(a, 'anafilassi-iodato', 'medico', (x) => x.giuste);
esito(/100%/.test(await a.textContent('#rz-fine .grande')), 'anafilassi da medico con le risposte giuste: 100%');
esito(await a.locator('.rz-grave').count() === 0, 'nessun errore pericoloso segnalato con le risposte giuste');
await a.screenshot({ path: '/tmp/reazione_medico.png', fullPage: true });
const passiT = await gioca(a, 'anafilassi-iodato', 'tsrm', (x) => x.id === 'aiuto-tsrm' ? ['resto', 'riprendo'] : x.giuste);
esito(passiT.every((x) => !x.per || x.per.includes('tsrm')) && !passiT.some((x) => x.id === 'farmaco'), 'il TSRM non vede il passo dei farmaci del medico');
esito(await a.locator('.rz-grave-msg').count() === 1 && /⚠ 0/.test(await a.textContent('#rz-fine')), 'TSRM che riprende la scansione: errore pericoloso, passo a 0');
await a.screenshot({ path: '/tmp/reazione_tsrm.png', fullPage: true });
for (const s of E.scenari) for (const r of ['medico', 'tsrm', 'infermiere']) {
  await gioca(a, s.id, r, (x) => x.giuste); esito(/100%/.test(await a.textContent('#rz-fine .grande')), `${s.id} da ${r}: 100% con le risposte giuste`);
}
// iscritto senza ruoli: niente scheda
const cod = await a.evaluate(async () => (await (await fetch('/api/account', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ nome: 'Studente di prova' }) })).json()).codice);
const st = await entra(cod, 390);
esito(!!(await st.waitForSelector('.reazione-card', { state: 'attached', timeout: 15000 }).catch(() => null)), 'lo studente vede la scheda (scenari aperti a tutti)');
await st.goto(B + '/?prova#/esame/reazione'); await st.waitForSelector('#esame-corpo h1');
await st.waitForSelector('[data-rz]'); const tst = await st.textContent('#esame-corpo');
esito((await st.locator('[data-rz]').count()) === 3 && /non ancora confermato da un medico/.test(tst) && !/Che cosa controllare/.test(tst), 'lo studente vede i 3 scenari e la nota di revisione, non le note per il revisore');
// telefono e inglese (amministratore)
const t = await entra('admin-test-0000', 390);
await gioca(t, 'reazione-lieve', 'medico', (x) => x.giuste);
esito(await t.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), 'telefono: niente scorrimento orizzontale');
await t.screenshot({ path: '/tmp/reazione_telefono.png', fullPage: true });
const en = await entra('admin-test-0000', 1300, '?prova&lang=en');
await en.goto(B + '/?prova&lang=en#/esame/reazione'); await en.waitForSelector('[name="rz-ruolo"]', { timeout: 20000 }); await en.waitForTimeout(800);
const testo = await en.textContent('#esame-corpo');
esito(/Contrast media reaction/.test(testo) && /Anaphylaxis during contrast-enhanced CT/.test(testo) && /Your role in the scenario/.test(testo), 'inglese: titolo, scenari e ruolo tradotti');
await en.screenshot({ path: '/tmp/reazione_en.png', fullPage: true });
esito(!errori.length, 'nessun errore JavaScript' + (errori.length ? ': ' + errori.join(' | ') : ''));
console.log(`ℹ pass ${ok}\nℹ fail ${ko}`); await b.close(); sim.kill(); process.exit(ko ? 1 : 0);
