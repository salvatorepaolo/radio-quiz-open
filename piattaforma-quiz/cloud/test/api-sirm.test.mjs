// Casi SIRM (17/12/2026), prototipo solo per l'amministratore: calendario con data e ora di uscita, esportazione e
// reimportazione. Sezione non pubblica: niente per gli iscritti, niente in /api/impostazioni. Nessuna data della soluzione.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { portaLibera } from './porta.mjs';
const QUI = path.dirname(fileURLToPath(import.meta.url));
const SR = await import(pathToFileURL(path.join(QUI, '../api/sirm.mjs')).href);
const PORTA = await portaLibera(), BASE = `http://localhost:${PORTA}`;
let sim; const ck = { nessuno: '' };
const chiama = async (chi, url, corpo) => {
  const r = await fetch(BASE + url, { method: corpo ? 'POST' : 'GET', headers: { 'content-type': 'application/json', ...(ck[chi] ? { cookie: ck[chi] } : {}) }, body: corpo ? JSON.stringify(corpo) : undefined });
  const t = await r.text(); let j = null; try { j = JSON.parse(t); } catch {}
  return { stato: r.status, j, t, h: r.headers };
};
before(async () => {
  sim = spawn(process.execPath, [path.join(QUI, 'simulatore.mjs')], { env: { ...process.env, PORTA: String(PORTA) }, stdio: ['ignore', 'pipe', 'inherit'] });
  await new Promise((ok, ko) => { const t = setTimeout(() => ko(new Error('simulatore non partito')), 90000); sim.stdout.on('data', (d) => { if (/pronto/.test(d)) { clearTimeout(t); ok(); } }); });
  const entra = async (corpo) => { const r = await fetch(BASE + '/api/accesso', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(corpo) }); return r.headers.get('set-cookie')?.split(';')[0] || ''; };
  ck.admin = await entra({ codice: 'admin-test-0000' });
  const nuovo = async (nome, ruolo) => (await chiama('admin', '/api/account', { nome, ruolo })).j.codice;
  ck.doc = await entra({ codice: await nuovo('Dora Docente', 'docente') });
  ck.spec = await entra({ codice: await nuovo('Sara Prova', 'specializzando') });
});
after(() => { sim?.kill(); });

test('regole pure: date valide, ora di Roma, stato senza soluzione', () => {
  assert.equal(SR.dataOraOk('2027-01-11T09:00'), true); assert.equal(SR.dataOraOk(''), true);
  assert.equal(SR.dataOraOk('2027-02-30T09:00'), false); assert.equal(SR.dataOraOk('2027-01-11 09:00'), false); assert.equal(SR.dataOraOk('2027-01-11T24:00'), false);
  assert.equal(SR.adessoRoma(new Date('2027-01-11T08:30:00Z')), '2027-01-11T09:30');   // inverno: UTC+1
  assert.equal(SR.adessoRoma(new Date('2027-07-12T07:30:00Z')), '2027-07-12T09:30');   // estate: UTC+2
  assert.equal(SR.statoVoce({ uscita: '' }, '2027-01-01T00:00'), 'da-programmare');
  assert.equal(SR.statoVoce({ uscita: '2027-01-11T09:00' }, '2027-01-11T08:59'), 'programmato');
  assert.equal(SR.statoVoce({ uscita: '2027-01-11T09:00' }, '2027-01-11T09:00'), 'uscito');
  const { voci, errori } = SR.normalizzaVoci([{ id: 'b', uscita: '2027-01-18T09:00', soluzione: '2027-01-25T09:00' }, { id: 'a', uscita: '2027-01-11T09:00' }, { id: 'c' }]);
  assert.deepEqual(errori, []); assert.deepEqual(voci.map((v) => v.id), ['a', 'b', 'c']); assert.equal('soluzione' in voci[1], false, 'nessuna data della soluzione');
  assert.match(SR.normalizzaVoci([{ id: 'a' }, { id: 'a' }]).errori[0], /già nel calendario/);
  assert.match(SR.normalizzaVoci([{ id: 'conc-ABC-01' }]).errori[0], /non valido/);
  assert.match(SR.normalizzaVoci([{ id: 'a', uscita: '2027-13-01T09:00' }]).errori[0], /non valide/);
  assert.equal(SR.normalizzaVoci(Array.from({ length: SR.MAX_VOCI + 1 }, (_, i) => ({ id: 'c' + i }))).errori.length, 1);
});

test('solo l\'amministratore: iscritti, docenti e visitatori no', async () => {
  assert.equal((await chiama('spec', '/api/sirm')).stato, 403);
  assert.equal((await chiama('doc', '/api/sirm')).stato, 403);
  assert.equal((await chiama('doc', '/api/sirm', { voci: [] })).stato, 403);
  assert.ok([401, 403].includes((await chiama('nessuno', '/api/sirm')).stato));
  assert.ok([401, 403].includes((await chiama('nessuno', '/api/sirm/esporta')).stato));
});

test('calendario: salva, controlla, avvisa, esporta; niente in /api/impostazioni', async () => {
  let r = await chiama('admin', '/api/sirm');
  assert.equal(r.stato, 200); assert.equal(r.j.prototipo, true); assert.equal(r.j.pubblico, false); assert.deepEqual(r.j.voci, []);
  assert.ok(r.j.catalogo.length > 10); assert.ok(r.j.sezioni.includes('Neuroradiologia'));
  const [c1, c2] = r.j.catalogo.map((c) => c.id);
  assert.equal((await chiama('admin', '/api/sirm', { voci: [{ id: c1, uscita: '2027-02-30T09:00' }] })).stato, 400);
  r = await chiama('admin', '/api/sirm', { voci: [
    { id: c2, sezione: 'Neuroradiologia', uscita: '2027-01-18T09:00', note: '<b>referente</b>' },
    { id: c1, sezione: 'Senologia', uscita: '2027-01-18T15:00' },
    { id: 'caso-che-non-esiste', sezione: 'SIRM Giovani', uscita: '' }] });
  assert.equal(r.stato, 200);
  assert.deepEqual(r.j.voci.map((v) => v.id), [c2, c1, 'caso-che-non-esiste'], 'in ordine di uscita, i casi senza data in fondo');
  assert.equal(r.j.voci.at(-1).stato, 'da-programmare'); assert.equal(r.j.voci.at(-1).caso, null);
  assert.equal(r.j.voci.find((v) => v.id === c2).note.includes('<'), false, 'testo ripulito');
  assert.ok(r.j.avvisi.some((a) => /escono 2 casi/.test(a)), 'due uscite lo stesso giorno');
  assert.ok(r.j.avvisi.some((a) => /caso-che-non-esiste/.test(a)), 'caso mancante');
  // non pubblico: le impostazioni lette da chiunque non contengono il calendario
  for (const chi of ['spec', 'doc', 'admin']) assert.equal(JSON.stringify((await chiama(chi, '/api/impostazioni')).j).includes('sirm'), false);
  // esportazione
  const e = await chiama('admin', '/api/sirm/esporta');
  assert.equal(e.stato, 200); assert.match(e.h.get('content-disposition') || '', /radio-quiz-sirm\.json/);
  assert.equal(e.j.formato, 'radio-quiz-sirm'); assert.equal(e.j.fuso, 'Europe/Rome'); assert.equal(e.j.voci.length, 3);
  assert.ok(e.j.voci.every((v) => typeof v.esportabile === 'boolean' && 'titolo' in v));
  // reimportazione del file esportato (il browser rimanda le voci): stesso calendario
  r = await chiama('admin', '/api/sirm', { voci: e.j.voci });
  assert.equal(r.stato, 200); assert.equal(r.j.voci.length, 3);
  // svuotare il calendario
  assert.deepEqual((await chiama('admin', '/api/sirm', { voci: [] })).j.voci, []);
});
