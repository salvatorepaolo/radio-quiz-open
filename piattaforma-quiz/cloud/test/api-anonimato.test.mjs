// Fase 2 (28/11/2026): casi preparati dalla scuola/azienda nel pannello. Checklist di anonimato obbligatoria,
// caso «da controllare» finché un autore non registra il controllo, registro dei caricamenti, controllo da rifare
// se si aggiungono immagini. Simulatore in modalità «azienda» con archivio vuoto (nessun caso delle collezioni open).
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { portaLibera } from './porta.mjs';
const QUI = path.dirname(fileURLToPath(import.meta.url));
const PORTA = await portaLibera(), B = `http://localhost:${PORTA}`;
const VUOTA = fs.mkdtempSync(path.join(os.tmpdir(), 'casi-scuola-'));
let sim;
function utente() {
  const jar = new Map();
  return async (u, corpo) => {
    const r = await fetch(B + u, { method: corpo ? 'POST' : 'GET', headers: { 'content-type': 'application/json', cookie: [...jar].map(([k, v]) => `${k}=${v}`).join('; ') }, body: corpo ? JSON.stringify(corpo) : undefined });
    for (const c of r.headers.getSetCookie?.() || []) { const [kv] = c.split(';'); const i = kv.indexOf('='); jar.set(kv.slice(0, i), kv.slice(i + 1)); }
    const t = await r.text(); let j = null; try { j = JSON.parse(t); } catch {}
    return { stato: r.status, j };
  };
}
const admin = utente();
before(async () => {
  sim = spawn(process.execPath, [path.join(QUI, 'simulatore.mjs')], { env: { ...process.env, PORTA: String(PORTA), CASI: VUOTA, WEB: process.env.WEB || path.join(QUI, '../web'),
    MODO: 'azienda', NOME_ISTANZA: 'Scuola di specializzazione di prova', CONTATTO: 'scuola@example.org' }, stdio: ['ignore', 'pipe', 'inherit'] });
  await new Promise((ok, ko) => { const t = setTimeout(() => ko(new Error('simulatore non partito')), 90000); sim.stdout.on('data', (d) => { if (/pronto/.test(d)) { clearTimeout(t); ok(); } }); });
  assert.equal((await admin('/api/accesso', { codice: 'admin-test-0000' })).stato, 200);
});
after(() => { sim?.kill(); fs.rmSync(VUOTA, { recursive: true, force: true }); });

const ID = 'caso-001', TUTTA = ['anteprime', 'testo', 'testi', 'autorizzazione'];
const corpo = (extra = {}) => ({ titolo: 'TC torace', domanda: 'Quali reperti?', opzioni: [{ testo: 'Nodulo', corretta: true }, { testo: 'Versamento' }], ...extra });
async function carica(id, files) {
  const u = await admin(`/api/casi/${id}/caricamento`, { condizioni: true, files: ['serie.json', ...files] }); assert.equal(u.stato, 200);
  await fetch(u.j.urls['serie.json'], { method: 'PUT', body: JSON.stringify([{ descrizione: 'TC torace', files }]) });
}

test('caricamento: senza la spunta su condizioni e titolarità dei dati niente URL (14/12)', async () => {
  const r = await admin(`/api/casi/caso-099/caricamento`, { files: ['serie.json', 'serie/s1/a.dcm'] });
  assert.equal(r.stato, 400); assert.match(r.j.errore, /titolarità/);
  assert.equal((await admin(`/api/casi/caso-099/caricamento`, { condizioni: 'sì', files: ['serie.json'] })).stato, 400, 'solo true');
});

test('scuola: archivio vuoto, nessun caso delle collezioni open', async () => {
  assert.deepEqual((await admin('/api/casi')).j, []);
});

test('scuola: senza la checklist completa il caso non si crea', async () => {
  await carica(ID, ['serie/s1/a.dcm']);
  assert.equal((await admin(`/api/casi/${ID}`, corpo())).stato, 400);
  assert.equal((await admin(`/api/casi/${ID}`, corpo({ registro: { checklist: ['anteprime', 'testo'] } }))).stato, 400);
  const r = await admin(`/api/casi/${ID}`, corpo({ visibile: true, registro: { checklist: TUTTA, condizioni: true, file: 1, serie: 1, esclusi: { 'secondary capture': 2 }, coperte: 1 } }));
  assert.equal(r.stato, 200);
  const c = (await admin(`/api/casi/${ID}/completo`)).j;
  assert.equal(c.visibile, false, 'nasce sempre in bozza');
  assert.equal(c.anonimato.stato, 'da controllare');
  assert.equal(c.anonimato.registro[0].azione, 'caricamento');
  assert.match(c.anonimato.registro[0].condizioni, /titolarità 2026-12-14/);
  assert.deepEqual(c.anonimato.registro[0].esclusi, { 'secondary capture': 2 });
  assert.ok((await admin('/api/casi')).j.find((x) => x.id === ID).controlli.includes('anonimato da controllare'));
});

test('scuola: pubblicazione bloccata finché il controllo dell\'anonimato non è «ok» e confermato', async () => {
  assert.match((await admin(`/api/casi/${ID}`, corpo({ visibile: true }))).j.errore, /anonimato/);
  assert.equal((await admin(`/api/casi/${ID}/anonimato`, { esito: 'ok', file: 0, conferma: true })).stato, 400, 'ok senza file');
  assert.equal((await admin(`/api/casi/${ID}/anonimato`, { esito: 'ok', file: 1 })).stato, 400, 'ok senza conferma');
  await admin(`/api/casi/${ID}/anonimato`, { esito: 'problemi', file: 1, problemi: ['campo PatientName presente'] });
  assert.equal((await admin(`/api/casi/${ID}`, corpo({ visibile: true }))).stato, 400, 'controllo con problemi');
  const k = await admin(`/api/casi/${ID}/anonimato`, { esito: 'ok', file: 1, immagini: 1, zone: 0, conferma: true });
  assert.equal(k.stato, 200); assert.equal(k.j.controllo.esito, 'ok');
  assert.equal((await admin(`/api/casi/${ID}`, corpo({ visibile: true }))).stato, 200);
  // un salvataggio dall'editor non può cancellare o falsificare lo stato
  await admin(`/api/casi/${ID}`, corpo({ visibile: true, anonimato: { stato: 'ok', registro: [] } }));
  assert.equal((await admin(`/api/casi/${ID}/completo`)).j.anonimato.registro.length, 3);
});

test('scuola: immagini aggiunte → anonimato da ricontrollare, nel registro', async () => {
  const u = await admin(`/api/casi/${ID}/caricamento`, { condizioni: true, aggiunta: true, files: ['serie/s2/b.dcm'] }); assert.equal(u.stato, 200);
  await fetch(u.j.urls['serie/s2/b.dcm'], { method: 'PUT', body: 'x' });
  const r = await admin(`/api/casi/${ID}/immagini`, { aggiungi: [{ descrizione: 'TC addome', files: ['serie/s2/b.dcm'] }], registro: { checklist: TUTTA } });
  assert.equal(r.stato, 200);
  const c = (await admin(`/api/casi/${ID}/completo`)).j;
  assert.equal(c.anonimato.stato, 'da controllare');
  assert.deepEqual(c.anonimato.registro.map((v) => v.azione), ['caricamento', 'controllo', 'controllo', 'aggiunta']);
});

test('scuola: registro dei caricamenti, senza identificativi interni; mai nella vista degli studenti', async () => {
  const reg = (await admin('/api/registro-caricamenti')).j;
  assert.equal(reg.length, 4); assert.equal(reg[0].caso, ID);
  assert.ok(reg.every((v) => !('da' in v) && v.nome !== undefined));
  const s = await admin('/api/account', { nome: 'Specializzando Uno', ruolo: 'specializzando' }); assert.equal(s.stato, 200);
  const stud = utente(); assert.equal((await stud('/api/accesso', { codice: s.j.codice })).stato, 200);
  assert.equal((await stud('/api/registro-caricamenti')).stato, 403);
  const vista = await stud(`/api/casi/${ID}`); assert.equal(vista.stato, 200); assert.ok(!('anonimato' in vista.j), 'lo studente non vede il registro');
});
