/* global document */
// On premise con il PACS (DICOMweb): server.mjs + PostgreSQL vero + PACS finto. Solo i docenti autori passano; solo
// richieste GET su percorsi e filtri ammessi; credenziali del PACS mai al browser; nel browser il docente cerca il paziente,
// sceglie studio e serie (i referti SR esclusi), importa, anonimizza, compila la checklist e carica: sul disco del server
// nessun dato del paziente (inventato), registro con «origine: pacs». PACS spento → 504.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import net from 'node:net';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import EmbeddedPostgres from 'embedded-postgres';
import { avviaPACSFinto, STUDIO, SERIE, PAZIENTE, UTENTE, PASSWORD } from './pacs-finto.mjs';
import { avviaPACSDimse, AET_PACS } from './pacs-dimse-finto.mjs';
const QUI = path.dirname(fileURLToPath(import.meta.url));
const porta = () => new Promise((ok) => { const s = net.createServer(); s.listen(0, () => { const p = s.address().port; s.close(() => ok(p)); }); });
const TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'onprem-pacs-')), PG = await porta(), CODICE = 'codice-admin-prova-pacs-0001';
let pgsrv, finto, finto2, finto3, fdimse, B, BMORTO, BURI, BIMM, BDIMSE, BGET, BNODEST, PNODO; const server = [];
const { HASH_ADMIN: _h, SEGRETO: _s, CODICE_ADMIN: _c, ...ENV0 } = process.env;   // mai i segreti del sito vero
async function avvia(extra) {
  const P = await porta();
  const p = spawn(process.execPath, [path.join(QUI, '../server.mjs')], { env: { ...ENV0, PORTA: String(P), DATABASE_URL: `postgres://quiz:quiz@localhost:${PG}/quiz`,
    SEGRETO: 'segreto-di-prova-pacs-0123456789abcdefgh', CODICE_ADMIN: CODICE, CARTELLA_CASI: path.join(TMP, 'casi'), CARTELLA_BACKUP: path.join(TMP, 'backup'),
    MODO: 'azienda', NOME_ISTANZA: 'Ospedale di prova', ...extra }, stdio: ['ignore', 'pipe', 'inherit'] });
  server.push(p);
  await new Promise((ok, ko) => { const t = setTimeout(() => ko(new Error('server non partito')), 60000); p.stdout.on('data', (d) => { if (/pronto/.test(d)) { clearTimeout(t); ok(); } }); });
  return `http://localhost:${P}`;
}
function utente(base = () => B) {
  const jar = new Map();
  return async (u, { corpo, metodo } = {}) => {
    const r = await fetch(base() + u, { method: metodo || (corpo ? 'POST' : 'GET'), headers: { 'content-type': 'application/json', cookie: [...jar].map(([k, v]) => `${k}=${v}`).join('; ') }, body: corpo ? JSON.stringify(corpo) : undefined });
    for (const c of r.headers.getSetCookie?.() || []) { const [kv] = c.split(';'); const i = kv.indexOf('='); jar.set(kv.slice(0, i), kv.slice(i + 1)); }
    const buf = Buffer.from(await r.arrayBuffer()); let j = null; try { j = JSON.parse(buf.toString()); } catch {}
    return { stato: r.status, j, buf, h: r.headers };
  };
}
const admin = utente(), stud = utente(), docente = utente();
before(async () => {
  pgsrv = new EmbeddedPostgres({ databaseDir: path.join(TMP, 'pg'), user: 'quiz', password: 'quiz', port: PG, persistent: false, onLog: () => {}, onError: () => {} });
  await pgsrv.initialise(); await pgsrv.start(); await pgsrv.createDatabase('quiz');
  finto = await avviaPACSFinto();
  const PACS = { PACS_URL: finto.url, PACS_UTENTE: UTENTE, PACS_PASSWORD: PASSWORD, PACS_ETICHETTA: 'PACS di prova' };
  B = await avvia(PACS);
  BMORTO = await avvia({ ...PACS, PACS_URL: 'http://127.0.0.1:1/dicom-web', PACS_TIMEOUT_MS: '2000' });
  // 5/12: PACS senza WADO-RS (solo WADO-URI) e PACS con WADO-RS solo immagine per immagine (niente serie intera)
  finto2 = await avviaPACSFinto({ senzaWadoRs: true }); finto3 = await avviaPACSFinto({ senzaSerie: true });
  BURI = await avvia({ ...PACS, PACS_URL: finto2.url, PACS_WADO_URI: finto2.uri });
  BIMM = await avvia({ ...PACS, PACS_URL: finto3.url });
  // 5/12: PACS solo DIMSE (C-FIND + C-MOVE verso il nostro nodo, oppure C-GET); un'installazione con un AE che il PACS non conosce
  const [PD, PN] = [await porta(), await porta()]; PNODO = PN;
  fdimse = avviaPACSDimse({ porta: PD, destinazioni: { RADIOQUIZ: { host: '127.0.0.1', porta: PN } } });
  const DIMSE = { PACS_DIMSE: `127.0.0.1:${PD}`, PACS_AET: AET_PACS, PACS_ETICHETTA: 'PACS di prova', PACS_TIMEOUT_MS: '10000' };
  BDIMSE = await avvia({ ...DIMSE, QUIZ_PORTA_DICOM: String(PN) });
  BGET = await avvia({ ...DIMSE, PACS_RECUPERO: 'get', QUIZ_AET: 'RQGET' });
  BNODEST = await avvia({ ...DIMSE, QUIZ_AET: 'SCONOSCIUTO', QUIZ_PORTA_DICOM: String(await porta()) });
  assert.equal((await admin('/api/accesso', { corpo: { codice: CODICE } })).stato, 200);
  for (const [u, ruolo] of [[stud, 'specializzando'], [docente, 'docente']]) {
    const r = await admin('/api/account', { corpo: { nome: 'Persona ' + ruolo, ruolo } }); assert.equal(r.stato, 200);
    assert.equal((await u('/api/accesso', { corpo: { codice: r.j.codice } })).stato, 200);
  }
});
after(async () => { for (const p of server) p.kill('SIGTERM'); finto?.chiudi(); finto2?.chiudi(); finto3?.chiudi(); fdimse?.chiudi(); await new Promise((r) => setTimeout(r, 300)); await pgsrv?.stop(); fs.rmSync(TMP, { recursive: true, force: true }); });

test('la pagina sa che c\'è il PACS; senza PACS configurato /pacs non esiste', async () => {
  assert.deepEqual((await admin('/api/istanza')).j.pacs, { etichetta: 'PACS di prova' });
});

test('solo i docenti autori: senza accesso 401, specializzando e docente non autore 403', async () => {
  const q = `/pacs/studies?PatientID=${PAZIENTE}`;
  assert.equal((await utente()(q)).stato, 401);
  assert.equal((await stud(q)).stato, 403);
  assert.equal((await docente(q)).stato, 403);
  const r = await admin(q); assert.equal(r.stato, 200); assert.equal(r.j[0]['0020000D'].Value[0], STUDIO);
});

test('solo GET su percorsi e filtri ammessi; credenziali del PACS aggiunte dal server, mai al browser', async () => {
  const prima = finto.registro.length;
  for (const q of ['/pacs/studies', '/pacs/studies?PatientName=ROSSI*', `/pacs/studies?PatientID=${PAZIENTE}&includefield=PatientBirthDate`, `/pacs/studies?PatientID=${PAZIENTE}&limit=5000`,
    '/pacs/studies/abc/series', `/pacs/studies/${STUDIO}/series/${SERIE[0]}/instances/1.2/frames/1`, '/pacs/patients'])
    assert.equal((await admin(q)).stato, 400, q);
  assert.equal((await admin(`/pacs/studies?PatientID=${PAZIENTE}`, { metodo: 'DELETE' })).stato, 400);
  assert.notEqual((await admin('/pacs/studies/1.2.3/../../../system')).stato, 200, 'percorsi con «..»: mai al PACS');
  assert.equal(finto.registro.length, prima, 'nessuna richiesta non ammessa arriva al PACS');
  await admin(`/pacs/studies?PatientID=${PAZIENTE}&limit=10`);
  const ultima = finto.registro.at(-1);
  assert.match(ultima.auth, /^Basic /); assert.deepEqual(ultima.query, { PatientID: PAZIENTE, limit: '10' });
  const r = await admin(`/pacs/studies/${STUDIO}/series/${SERIE[0]}/instances/${SERIE[0]}.1`);
  assert.equal(r.stato, 200); assert.match(r.h.get('content-type'), /multipart\/related/); assert.ok(r.buf.includes('DICM'));
  assert.equal(r.h.get('cache-control'), 'no-store'); assert.ok(!r.h.get('www-authenticate'));
  assert.match(finto.registro.at(-1).accept, /multipart\/related; type="application\/dicom"/);
});

test('WADO-RS di una serie intera: tutte le immagini in una risposta multipart; nessun parametro sui recuperi', async () => {
  const r = await admin(`/pacs/studies/${STUDIO}/series/${SERIE[0]}`);
  assert.equal(r.stato, 200); assert.match(r.h.get('content-type'), /multipart\/related/);
  assert.equal(r.buf.toString('latin1').split('DICM').length - 1, 3);
  assert.match(finto.registro.at(-1).accept, /multipart\/related; type="application\/dicom"/);
  const prima = finto.registro.length;
  for (const q of [`/pacs/studies/${STUDIO}/series/${SERIE[0]}?PatientID=${PAZIENTE}`, `/pacs/studies/${STUDIO}/series/${SERIE[0]}/instances/${SERIE[0]}.1?limit=5`])
    assert.equal((await admin(q)).stato, 400, q);
  // WADO-URI non configurato su questa installazione: 404 senza chiedere nulla al PACS
  assert.equal((await admin(`/pacs/wado?studyUID=${STUDIO}&seriesUID=${SERIE[0]}&objectUID=${SERIE[0]}.1`)).stato, 404);
  assert.equal(finto.registro.length, prima);
});

test('WADO-URI (PACS_WADO_URI): solo i tre UID, il server chiede l\'oggetto DICOM originale con le credenziali', async () => {
  const a = utente(() => BURI); await a('/api/accesso', { corpo: { codice: CODICE } });
  const prima = finto2.registro.length;
  for (const q of [`/pacs/wado?studyUID=${STUDIO}&seriesUID=${SERIE[0]}`, `/pacs/wado?studyUID=${STUDIO}&seriesUID=${SERIE[0]}&objectUID=${SERIE[0]}.1&contentType=image/jpeg`,
    `/pacs/wado?studyUID=abc&seriesUID=${SERIE[0]}&objectUID=${SERIE[0]}.1`, `/pacs/wado?studyUID=${STUDIO}&seriesUID=${SERIE[0]}&objectUID=${SERIE[0]}.1&requestType=WADO`])
    assert.equal((await a(q)).stato, 400, q);
  assert.equal(finto2.registro.length, prima, 'nessuna richiesta non ammessa arriva al PACS');
  const r = await a(`/pacs/wado?studyUID=${STUDIO}&seriesUID=${SERIE[0]}&objectUID=${SERIE[0]}.2`);
  assert.equal(r.stato, 200); assert.equal(r.h.get('content-type'), 'application/dicom'); assert.ok(r.buf.includes('DICM'));
  const ultima = finto2.registro.at(-1);
  assert.equal(ultima.percorso, '/wado'); assert.match(ultima.auth, /^Basic /);
  assert.deepEqual(ultima.query, { requestType: 'WADO', studyUID: STUDIO, seriesUID: SERIE[0], objectUID: `${SERIE[0]}.2`, contentType: 'application/dicom' });
  // il PACS dice che WADO-RS non c'è: il 404 arriva al browser, che può passare a WADO-URI
  assert.equal((await a(`/pacs/studies/${STUDIO}/series/${SERIE[0]}`)).stato, 404);
});

test('nel browser: serie intera, immagine per immagine, WADO-URI, C-MOVE e C-GET, secondo quello che offre il PACS', { timeout: 120000 }, async (t) => {
  let chromium; try { chromium = createRequire(path.join(QUI, '../../cloud/test/package.json'))('playwright').chromium; } catch { return t.skip('Playwright non installato'); }
  let browser; try { browser = await chromium.launch(); } catch { return t.skip('browser di Playwright non installato'); }
  try {
    for (const [base, f, atteso] of [[B, finto, 'serie'], [BIMM, finto3, 'immagine'], [BURI, finto2, 'uri'], [BDIMSE, fdimse, 'move'], [BGET, fdimse, 'get']]) {
      const p = await browser.newPage(), errori = []; p.on('pageerror', (e) => errori.push(e.message));
      await p.goto(base + '/');
      await p.evaluate(async (codice) => fetch('/api/accesso', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ codice }) }), CODICE);
      const prima = f.registro.length;
      const esito = await p.evaluate(async ([studio, serie]) => {
        const m = await import('/pacs.js'); const passi = [];
        const file = await m.scaricaSerie(studio, serie, { avanza: (n, tot) => passi.push(`${n}/${tot}`) });
        const testa = await Promise.all(file.map(async (x) => new TextDecoder('latin1').decode((await x.arrayBuffer()).slice(128, 132))));
        return { n: file.length, testa, ultimo: passi.at(-1), dimensioni: file.map((x) => x.size) };
      }, [STUDIO, SERIE.slice(0, 2)]);
      assert.equal(esito.n, 6, atteso); assert.deepEqual(esito.testa, Array(6).fill('DICM'), atteso); assert.equal(esito.ultimo, '6/6', atteso);
      const richieste = f.registro.slice(prima).map((x) => x.percorso);
      const serieIntere = richieste.filter((x) => /\/series\/[\d.]+$/.test(x)).length, singole = richieste.filter((x) => /\/instances\/[\d.]+$/.test(x)).length, uri = richieste.filter((x) => x === '/wado').length;
      if (atteso === 'serie') { assert.equal(serieIntere, 2); assert.equal(singole, 0); assert.equal(uri, 0); }
      if (atteso === 'immagine') { assert.equal(serieIntere, 1, 'la serie intera si prova una volta sola'); assert.equal(singole, 6); assert.equal(uri, 0); }
      if (atteso === 'uri') { assert.equal(uri, 6); assert.ok(singole <= 6); }
      if (atteso === 'move' || atteso === 'get') {
        const fatti = f.registro.slice(prima).filter((x) => x.tipo === atteso);
        assert.equal(fatti.length, 2, `${atteso}: una richiesta per serie`); assert.ok(fatti.every((x) => x.livello === 'SERIES'));
        if (atteso === 'move') assert.ok(fatti.every((x) => x.destinazione === 'RADIOQUIZ'));
      }
      // il file della serie intera è identico a quello scaricato immagine per immagine
      if (atteso === 'serie') {
        const una = await admin(`/pacs/studies/${STUDIO}/series/${SERIE[0]}/instances/${SERIE[0]}.1`);
        const corpo = una.buf.toString('latin1'), inizio = corpo.indexOf('\r\n\r\n') + 4, fine = corpo.lastIndexOf('\r\n--');
        assert.equal(esito.dimensioni[0], fine - inizio);
      }
      assert.deepEqual(errori, []); await p.close();
    }
  } finally { await browser.close(); }
});

test('DIMSE: C-FIND al posto di QIDO-RS, solo i campi ammessi; C-ECHO; destinazione del C-MOVE sconosciuta al PACS', async () => {
  const a = utente(() => BDIMSE); await a('/api/accesso', { corpo: { codice: CODICE } });
  assert.deepEqual((await a('/api/istanza')).j.pacs, { etichetta: 'PACS di prova' });
  const st = await a(`/pacs/studies?PatientID=${PAZIENTE}&limit=10`);
  assert.equal(st.stato, 200); assert.equal(st.j[0]['0020000D'].Value[0], STUDIO); assert.deepEqual(st.j[0]['00080061'].Value, ['CT', 'SR']);
  assert.ok(!st.buf.includes('ROSSIGNOLI') && !st.buf.includes('19800101'), 'nome e data di nascita mandati dal PACS non passano');
  const find = fdimse.registro.filter((x) => x.tipo === 'find').at(-1);
  assert.equal(find.livello, 'STUDY'); assert.equal(find.chiavi.PatientID, PAZIENTE); assert.ok(!('PatientName' in find.chiavi), 'mai il nome tra le chiavi');
  assert.equal((await a(`/pacs/studies/${STUDIO}/series`)).j.length, 3);
  assert.deepEqual((await a(`/pacs/studies/${STUDIO}/series/${SERIE[0]}/instances`)).j.map((x) => x['00200013'].Value[0]), [1, 2, 3]);
  assert.equal((await a('/pacs/studies?PatientName=ROSSI*')).stato, 400);
  assert.equal((await a('/pacs/eco')).j.eco, true);
  assert.equal((await utente(() => BDIMSE)('/pacs/eco')).stato, 401);
  // il nostro nodo DICOM: rifiuta chi non è il PACS e le immagini che nessuno ha chiesto
  assert.equal(await fdimse.invia('127.0.0.1', PNODO, 'ALTRO', 'RADIOQUIZ', SERIE[0], `${SERIE[0]}.1`), 'rifiutata', 'AE diverso dal PACS');
  assert.equal(await fdimse.invia('127.0.0.1', PNODO, AET_PACS, 'RADIOQUIZ', SERIE[0], `${SERIE[0]}.1`), 0xA700, 'immagine non chiesta: rifiutata');
  const b = utente(() => BNODEST); await b('/api/accesso', { corpo: { codice: CODICE } });
  const r = await b(`/pacs/studies/${STUDIO}/series/${SERIE[0]}`);
  assert.equal(r.stato, 502); assert.match(r.buf.toString(), /non conosce la destinazione SCONOSCIUTO/);
});

test('PACS spento: 504 dopo il tempo massimo, la piattaforma resta su', async () => {
  const a = utente(() => BMORTO); await a('/api/accesso', { corpo: { codice: CODICE } });
  assert.equal((await a(`/pacs/studies?PatientID=${PAZIENTE}`)).stato, 504);
  assert.equal((await a('/salute')).stato, 200);
});

test('nel browser: cerca, scegli studio e serie, importa, anonimizza, checklist, carica; sul server niente dati del paziente', { timeout: 240000 }, async (t) => {
  let chromium; try { chromium = createRequire(path.join(QUI, '../../cloud/test/package.json'))('playwright').chromium; } catch { return t.skip('Playwright non installato'); }
  let browser; try { browser = await chromium.launch(); } catch { return t.skip('browser di Playwright non installato'); }
  try {
    for (const BASE of [B, BDIMSE]) {
    const p = await browser.newPage({ locale: 'it-IT' }), errori = []; p.on('pageerror', (e) => errori.push(e.message)); p.on('dialog', (d) => d.accept());
    await p.goto(BASE + '/');
    assert.equal(await p.evaluate(async (codice) => (await fetch('/api/accesso', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ codice }) })).status, CODICE), 200);
    // dal menù Gestione → «Importa dal PACS»: riquadro già aperto, cursore sul codice paziente
    await p.goto(BASE + '/#/nuovo'); await p.reload();
    await p.waitForSelector('#menu-utente:not([hidden])', { timeout: 20000 });
    await p.click('#menu-utente > summary'); await p.click('#menu-gestione > summary');
    await p.waitForSelector('#mg-pacs:not([hidden])', { timeout: 20000 });
    assert.match(await p.locator('#mg-pacs').innerText(), /Importa dal PACS di prova/);
    await p.click('#mg-pacs');
    await p.waitForFunction(() => document.querySelector('#nc-pacs')?.open && document.activeElement?.id === 'pacs-paziente', null, { timeout: 20000 });
    assert.equal(await p.locator('#nc-testa').innerText(), 'Nuovo caso dal PACS di prova');
    assert.equal(new URL(p.url()).hash, '#/pacs');
    await p.fill('#pacs-paziente', PAZIENTE); await p.click('#pacs-cerca');
    await p.waitForSelector('.pacs-studio', { timeout: 20000 });
    assert.match(await p.locator('#pacs-studi').innerText(), /11\/03\/2024/);
    await p.click('.pacs-studio');
    await p.waitForSelector('#pacs-importa', { timeout: 20000 }).catch(async (e) => { throw new Error(`${await p.locator('#pacs-stato').innerText()} — ${e.message}`); });
    assert.equal(await p.locator('.pacs-s').count(), 3); assert.equal(await p.locator('.pacs-s:checked').count(), 2, 'il referto SR non è scelto');
    await p.click('#pacs-importa');
    await p.waitForFunction(() => /pronte per l'anonimizzazione/.test(document.querySelector('#nc-stato')?.textContent || ''), null, { timeout: 60000 });
    assert.equal(await p.inputValue('#pacs-paziente'), '', 'il codice del paziente non resta nella pagina');
    assert.equal(await p.locator('#nc-lista .serie-card').count(), 2);
    await p.fill('#nc-titolo', 'TC torace dal PACS');
    for (const c of await p.locator('.nc-ck').all()) await c.check();
    await p.check('#nc-condizioni');   // 16/12: condizioni d'uso e titolarità obbligatorie per caricare (come browser.test.mjs dal 14/12)
    await p.click('#nc-carica');
    await p.waitForFunction(() => /#\/editor\//.test(location.hash), null, { timeout: 60000 });
    const id = await p.evaluate(() => decodeURIComponent(location.hash.split('/').pop()));
    const c = await p.evaluate(async (id) => (await fetch(`/api/casi/${id}/completo`)).json(), id);
    assert.equal(c.anonimato.registro[0].origine, 'pacs'); assert.equal(c.anonimato.registro[0].file, 6);
    if (BASE === B) assert.ok(finto.registro.some((x) => x.percorso === `/dicom-web/studies/${STUDIO}/series/${SERIE[0]}`), 'WADO-RS della serie intera');
    else assert.ok(fdimse.registro.some((x) => x.tipo === 'move' && x.chiavi.SeriesInstanceUID === SERIE[0]), 'C-MOVE della serie');
    // sul disco del server: solo file anonimi
    const dir = path.join(TMP, 'casi', id), tutti = [];
    const giro = (d) => { for (const e of fs.readdirSync(d, { withFileTypes: true })) e.isDirectory() ? giro(path.join(d, e.name)) : tutti.push(path.join(d, e.name)); }; giro(dir);
    assert.equal(tutti.filter((f) => f.endsWith('.dcm')).length, 6);
    for (const f of tutti) { const b = fs.readFileSync(f).toString('latin1'); for (const x of ['ROSSIGNOLI', 'RSSMRC80A01H501Z', 'SANTACROCE', 'ACC9988776', STUDIO]) assert.ok(!b.includes(x), `${x} in ${path.basename(f)}`); }
    assert.deepEqual(errori, []);
    await p.close();
    }
  } finally { await browser.close(); }
});
