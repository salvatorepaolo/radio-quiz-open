// Quiz Radiologia on premise: server.mjs con un PostgreSQL vero (embedded-postgres, nessuna installazione) e una cartella
// dei casi temporanea. Prova: pagina e intestazioni, accesso, caricamento con URL firmati verso il server, guardia delle
// immagini (cookie, Range), firme alterate e percorsi fuori cartella rifiutati, Fase 2 (checklist e controllo), risposte
// degli studenti, contatori, riavvio del server senza perdita di dati, backup. Dati del paziente solo INVENTATI.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import net from 'node:net';
import zlib from 'node:zlib';
import { fileURLToPath } from 'node:url';
import EmbeddedPostgres from 'embedded-postgres';
import { dicomFinto } from '../../cloud/test/aiuti/dicom-finto.mjs';
const QUI = path.dirname(fileURLToPath(import.meta.url));
const porta = () => new Promise((ok) => { const s = net.createServer(); s.listen(0, () => { const p = s.address().port; s.close(() => ok(p)); }); });
const TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'onprem-test-'));
const PG_PORTA = await porta(), PORTA = await porta(), B = `http://localhost:${PORTA}`;
const CODICE_ADMIN = 'codice-amministratore-di-prova-123';
let pgsrv, srv;
const ENV = { ...process.env, PORTA: String(PORTA), DATABASE_URL: `postgres://quiz:quiz@localhost:${PG_PORTA}/quiz`, SEGRETO: 'x'.repeat(16) + 'segreto-di-prova-onprem-abcdef', CODICE_ADMIN,
  CARTELLA_CASI: path.join(TMP, 'casi'), CARTELLA_BACKUP: path.join(TMP, 'backup'), INDIRIZZO: `http://localhost:${PORTA}`, MODO: 'azienda', NOME_ISTANZA: 'Scuola di specializzazione on premise', CONTATTO: 'scuola@example.org' };
async function avvia(extra = {}) {
  srv = spawn(process.execPath, [path.join(QUI, '../server.mjs')], { env: { ...ENV, ...extra }, stdio: ['ignore', 'pipe', 'inherit'] });
  await new Promise((ok, ko) => { const t = setTimeout(() => ko(new Error('server non partito')), 60000); srv.stdout.on('data', (d) => { if (/pronto/.test(d)) { clearTimeout(t); ok(); } }); });
}
const ferma = () => new Promise((ok) => { if (!srv || srv.exitCode !== null) return ok(); srv.once('exit', ok); srv.kill('SIGTERM'); });
function utente() {
  const jar = new Map();
  return async (u, { metodo, corpo, testa = {} } = {}) => {
    const r = await fetch(B + u, { method: metodo || (corpo ? 'POST' : 'GET'), headers: { 'content-type': 'application/json', cookie: [...jar].map(([k, v]) => `${k}=${v}`).join('; '), ...testa }, body: corpo ? JSON.stringify(corpo) : undefined });
    for (const c of r.headers.getSetCookie?.() || []) { const [kv] = c.split(';'); const i = kv.indexOf('='); jar.set(kv.slice(0, i), kv.slice(i + 1)); }
    const buf = Buffer.from(await r.arrayBuffer()); let j = null; try { j = JSON.parse(buf.toString()); } catch {}
    return { stato: r.status, j, buf, h: r.headers };
  };
}
const admin = utente(), stud = utente();

before(async () => {
  pgsrv = new EmbeddedPostgres({ databaseDir: path.join(TMP, 'pg'), user: 'quiz', password: 'quiz', port: PG_PORTA, persistent: false, onLog: () => {}, onError: () => {} });
  await pgsrv.initialise(); await pgsrv.start(); await pgsrv.createDatabase('quiz');
  await avvia();
});
after(async () => { await ferma(); await pgsrv?.stop(); fs.rmSync(TMP, { recursive: true, force: true }); });

test('senza SEGRETO lungo o senza codice dell\'amministratore il server non parte', async () => {
  for (const extra of [{ SEGRETO: 'corto' }, { CODICE_ADMIN: '' }]) {
    const p = spawn(process.execPath, [path.join(QUI, '../server.mjs')], { env: { ...ENV, PORTA: String(await porta()), ...extra }, stdio: 'ignore' });
    assert.equal(await new Promise((ok) => p.on('exit', ok)), 1);
  }
});

test('pagina, salute, istanza della scuola e intestazioni di sicurezza', async () => {
  const p = await admin('/');
  assert.equal(p.stato, 200); assert.match(p.buf.toString(), /<html/i);
  assert.match(p.h.get('content-security-policy'), /connect-src 'self'/); assert.equal(p.h.get('x-frame-options'), 'SAMEORIGIN');
  assert.equal((await admin('/salute')).stato, 200);
  assert.deepEqual((await admin('/api/istanza')).j, { modo: 'azienda', nome: 'Scuola di specializzazione on premise', contatto: 'scuola@example.org', passkey: true, onprem: true, modelloReferto: '' });   // 29/11: passkey (spente solo con Active Directory)
  assert.equal((await admin('/../cloud/api/logica.mjs')).stato, 404, 'fuori dalla cartella del sito'); // URL normalizzato: /cloud/api/... non esiste in web
  assert.equal((await admin('/app.js.bak_1128f2')).stato, 403, 'copie di lavoro mai servite');
  assert.deepEqual((await admin('/api/casi')).stato, 401);
});

test('accesso dell\'amministratore e account dello specializzando', async () => {
  assert.equal((await admin('/api/accesso', { corpo: { codice: 'sbagliato' } })).stato, 401);
  assert.equal((await admin('/api/accesso', { corpo: { codice: CODICE_ADMIN } })).stato, 200);
  assert.deepEqual((await admin('/api/casi')).j, [], 'nessun caso delle collezioni open');
  const r = await admin('/api/account', { corpo: { nome: 'Specializzando Uno', ruolo: 'specializzando' } }); assert.equal(r.stato, 200);
  assert.equal((await stud('/api/accesso', { corpo: { codice: r.j.codice } })).stato, 200);
  ENV.CODICE_STUD = r.j.codice;
});

const ID = 'caso-001', IMG = 'serie/s1/img_00001.dcm', DCM = dicomFinto({});
test('caricamento con URL firmati verso il server; firme alterate, scadute e percorsi fuori cartella rifiutati', async () => {
  const u = await admin(`/api/casi/${ID}/caricamento`, { corpo: { files: ['serie.json', IMG], condizioni: true } });   // 14/12: condizioni d'uso e titolarità obbligatorie
  assert.equal(u.stato, 200); assert.match(u.j.urls[IMG], /^\/carica\/casi\/caso-001\/serie\/s1\/img_00001\.dcm\?scad=\d+&firma=[0-9a-f]{64}$/);
  const put = (url, corpo) => fetch(B + url, { method: 'PUT', body: corpo }).then((r) => r.status);
  assert.equal(await put(u.j.urls[IMG].replace(/firma=(.)/, (_, c) => `firma=${c === '0' ? '1' : '0'}`), DCM), 403, 'firma alterata');   // 2/12: il primo carattere cambia sempre (prima: una volta su 16 era già «0»)
  assert.equal(await put(u.j.urls[IMG].replace('img_00001', 'img_00002'), DCM), 403, 'firma di un altro file');
  assert.equal(await put(u.j.urls[IMG].replace(/scad=\d+/, 'scad=1000'), DCM), 403, 'scaduta');
  assert.equal(await put('/carica/casi/caso-001/../../etc/x?scad=9999999999&firma=00', DCM), 400);
  assert.equal(await put('/carica/casi/caso-001/caso.json?scad=9999999999&firma=00', DCM), 400, 'caso.json non si carica');
  assert.equal(await put(u.j.urls[IMG], DCM), 200);
  assert.equal(await put(u.j.urls['serie.json'], JSON.stringify([{ descrizione: 'TC torace', files: [IMG] }])), 200);
  assert.ok(fs.existsSync(path.join(ENV.CARTELLA_CASI, ID, IMG)));
  assert.ok(!fs.readdirSync(path.join(ENV.CARTELLA_CASI, ID, 'serie/s1')).some((x) => x.endsWith('.parziale')));
  // Fase 2: checklist obbligatoria, caso in bozza «da controllare»
  assert.equal((await admin(`/api/casi/${ID}`, { corpo: { titolo: 'TC torace', opzioni: [] } })).stato, 400);
  assert.equal((await admin(`/api/casi/${ID}`, { corpo: { titolo: 'TC torace', opzioni: [], registro: { checklist: ['anteprime', 'testo', 'testi', 'autorizzazione'], file: 1, serie: 1 } } })).stato, 200);
  assert.equal((await admin(`/api/casi/${ID}/completo`)).j.anonimato.stato, 'da controllare');
});

test('guardia delle immagini: senza cookie del caso 403, con il cookie il file intero e a pezzi (Range)', async () => {
  assert.equal((await stud(`/casi/${ID}/${IMG}`)).stato, 403);
  assert.equal((await admin(`/casi/${ID}/${IMG}`)).stato, 200, 'l\'amministratore passa senza cookie del caso, come su CloudFront');
  assert.equal((await stud(`/api/casi/${ID}`)).stato, 404, 'bozza: lo studente non la vede');
  const pub = { titolo: 'TC torace', visibile: true, domanda: 'Quali reperti?', opzioni: [{ testo: 'Nodulo', corretta: true }, { testo: 'Versamento' }] };
  assert.match((await admin(`/api/casi/${ID}`, { corpo: pub })).j.errore, /anonimato/);
  assert.equal((await admin(`/api/casi/${ID}/anonimato`, { corpo: { esito: 'ok', file: 1, immagini: 1, conferma: true } })).stato, 200);
  assert.equal((await admin(`/api/casi/${ID}`, { corpo: pub })).stato, 200);
  assert.equal((await stud(`/api/casi/${ID}`)).stato, 200);
  const r = await stud(`/casi/${ID}/${IMG}`); assert.equal(r.stato, 200); assert.ok(r.buf.equals(Buffer.from(DCM)));
  const p = await stud(`/casi/${ID}/${IMG}`, { testa: { range: 'bytes=128-131' } }); assert.equal(p.stato, 206); assert.equal(p.buf.toString(), 'DICM');
  assert.equal((await stud(`/casi/${ID}/serie.json`)).j[0].files[0], IMG);
  assert.equal((await stud(`/casi/${ID}/caso.json`)).stato, 403);
});

test('risposta dello studente, tentativi e statistiche nel database', async () => {
  const r = await stud(`/api/casi/${ID}/risposta`, { corpo: { scelte: [0], sicurezza: {}, dettagli: {} } });
  assert.equal(r.stato, 200, JSON.stringify(r.j));
  await stud(`/api/casi/${ID}/risposta`, { corpo: { scelte: [0, 1], sicurezza: {}, dettagli: {} } });
  const csv = (await admin('/api/risultati')).buf.toString().trim().split('\n').slice(1).map((l) => l.split(';'));
  const mie = csv.filter((x) => x[3] === ID);
  assert.equal(mie.length, 2); assert.deepEqual(mie.map((x) => x[4]).sort(), ['1', '2']); assert.equal(mie[0][1], 'Specializzando Uno');
});

test('riavvio del server: account, casi, risultati e registro restano (PostgreSQL + disco)', async () => {
  await ferma(); await avvia();
  const s2 = utente(); assert.equal((await s2('/api/accesso', { corpo: { codice: ENV.CODICE_STUD } })).stato, 200);
  const a2 = utente(); assert.equal((await a2('/api/accesso', { corpo: { codice: CODICE_ADMIN } })).stato, 200);
  const c = (await a2(`/api/casi/${ID}/completo`)).j;
  assert.equal(c.visibile, true); assert.equal(c.anonimato.stato, 'ok');
  assert.equal((await a2('/api/registro-caricamenti')).j.length, 2);
  assert.equal((await s2(`/api/casi/${ID}`)).stato, 200);
});

test('radiografie in serie: risultati nel database, uno per account, cancellati a richiesta (24/12/2026)', async () => {
  const s = utente(); assert.equal((await s('/api/accesso', { corpo: { codice: ENV.CODICE_STUD } })).stato, 200);
  const serie = (da) => ({ modo: 'a', risposte: Array.from({ length: 20 }, (_, i) => ({ f: 'r' + String(da + i).padStart(3, '0'), g: i < 9 ? 'vp' : 'vn' })) });
  assert.equal((await s('/api/io/serie', { corpo: serie(1) })).stato, 200); assert.equal((await s('/api/io/serie', { corpo: serie(21) })).stato, 200);
  const m = (await s('/api/io/serie')).j; assert.equal(m.a.serie, 2); assert.equal(m.a.vp, 18); assert.equal(m.visti.length, 40);
  assert.equal((await s('/api/io/serie', { corpo: { azione: 'cancella' } })).stato, 200); assert.equal((await s('/api/io/serie')).j.a, null);
});
test('eliminazione del caso: domande archiviate, immagini tolte dal disco', async () => {
  const a = utente(); await a('/api/accesso', { corpo: { codice: CODICE_ADMIN } });
  const r = await a(`/api/casi/${ID}/elimina`, { corpo: { conferma: ID } });
  assert.equal(r.stato, 200); assert.equal(r.j.immagini, 2);
  assert.ok(!fs.existsSync(path.join(ENV.CARTELLA_CASI, ID)));
  assert.deepEqual((await a('/api/casi')).j, []);
});

// 7/12/2026: parti facoltative in /dati (modello del referto con IA, età ossea non commerciale), servite solo se presenti
test('parti facoltative in /dati: modello del referto e età ossea solo se l\'amministratore le ha aggiunte', async () => {
  const DATI = path.dirname(ENV.CARTELLA_CASI);
  assert.equal((await admin('/lib/eta-ossea/eta-ossea.json')).stato, 404, 'età ossea assente');
  assert.equal((await admin('/modello-referto/Qwen3-4B-q4f16_1-MLC/resolve/main/mlc-chat-config.json')).stato, 404);
  const cfgModello = path.join(DATI, 'modello-referto/Qwen3-4B-q4f16_1-MLC/resolve/main/mlc-chat-config.json');
  fs.mkdirSync(path.dirname(cfgModello), { recursive: true }); fs.writeFileSync(cfgModello, '{"model_type":"qwen3"}');
  fs.mkdirSync(path.join(DATI, 'eta-ossea'), { recursive: true }); fs.writeFileSync(path.join(DATI, 'eta-ossea/eta-ossea.json'), '{"errore_medio_mesi":6.8}');
  fs.writeFileSync(path.join(DATI, 'segreto.txt'), 'non servire');
  const ist = (await admin('/api/istanza')).j;
  assert.equal(ist.modelloReferto, '/modello-referto/', 'la piattaforma sa che il modello è sul server');
  const m = await admin('/modello-referto/Qwen3-4B-q4f16_1-MLC/resolve/main/mlc-chat-config.json');
  assert.equal(m.stato, 200); assert.equal(JSON.parse(m.buf.toString()).model_type, 'qwen3');
  assert.equal((await admin('/lib/eta-ossea/eta-ossea.json')).stato, 200);
  for (const u of ['/modello-referto/../segreto.txt', '/modello-referto/%2e%2e/segreto.txt', '/lib/eta-ossea/..%2f..%2fsegreto.txt'])
    assert.notEqual((await admin(u)).stato, 200, `fuori cartella: ${u}`);
  fs.rmSync(path.join(DATI, 'modello-referto'), { recursive: true }); fs.rmSync(path.join(DATI, 'eta-ossea'), { recursive: true }); fs.rmSync(path.join(DATI, 'segreto.txt'));
});

test('backup del database in JSON compresso', async () => {
  await ferma(); await avvia({ BACKUP_ORA: '1' });
  let f; for (let t = 0; t < 50 && !f; t++) { f = fs.readdirSync(ENV.CARTELLA_BACKUP).find((x) => /^quiz-.*\.json\.gz$/.test(x)); if (!f) await new Promise((r) => setTimeout(r, 100)); }
  assert.ok(f, 'backup scritto');
  const b = JSON.parse(zlib.gunzipSync(fs.readFileSync(path.join(ENV.CARTELLA_BACKUP, f))));
  assert.ok(b.voci.some((v) => v.pk === 'ACCOUNT') && b.voci.some((v) => v.pk === 'ELIMINATO' && v.sk === ID));
});

test('aggiornamenti: ultimo rilascio on premise dal repository pubblico (finto), solo per l\'amministratore', async () => {
  const http = await import('node:http'), pr = await porta();
  const rilasci = [
    { tag_name: 'modelli-ia-3', draft: false, prerelease: false },
    { tag_name: 'onpremise-1.459', draft: false, prerelease: false, html_url: 'https://github.com/x/r/releases/tag/onpremise-1.459', body: 'vecchia' },
    { tag_name: 'onpremise-1.460', draft: false, prerelease: false, html_url: 'https://github.com/x/r/releases/tag/onpremise-1.460', body: 'novità di prova', published_at: '2026-12-08T04:00:00Z' },
    { tag_name: 'onpremise-1.999', draft: true, prerelease: false },
    { tag_name: 'onpremise-1.998', draft: false, prerelease: true },
  ];
  const finto = http.createServer((q, s) => { s.writeHead(200, { 'content-type': 'application/json' }); s.end(JSON.stringify(rilasci)); });
  await new Promise((r) => finto.listen(pr, r));
  try {
    const conf = { AGGIORNAMENTI_URL: `http://localhost:${pr}/releases`, AGGIORNAMENTI_RITARDO_MS: '50' };
    await ferma(); await avvia({ ...conf, VERSIONE_ONPREM: '1.459' }); await new Promise((r) => setTimeout(r, 600));
    assert.equal((await utente()('/aggiornamenti')).stato, 401, 'senza accesso');
    assert.equal((await stud('/aggiornamenti')).stato, 403, 'lo specializzando non lo vede');
    const a = (await admin('/aggiornamenti')).j;
    assert.equal(a.versione, '1.459'); assert.equal(a.ultima?.versione, '1.460', 'la più nuova, senza bozze né pre-rilasci né modelli');
    assert.equal(a.disponibile, true); assert.equal(a.errore, null); assert.match(a.ultima.note, /novità di prova/);
    await ferma(); await avvia({ ...conf, VERSIONE_ONPREM: '1.460' }); await new Promise((r) => setTimeout(r, 600));
    assert.equal((await admin('/aggiornamenti')).j.disponibile, false, 'già aggiornato');
    await ferma(); await avvia({ ...conf, VERSIONE_ONPREM: '1.459', AGGIORNAMENTI: '0' }); await new Promise((r) => setTimeout(r, 600));
    const spento = (await admin('/aggiornamenti')).j;
    assert.equal(spento.attivo, false); assert.equal(spento.ultima, null, 'AGGIORNAMENTI=0: nessuna richiesta all\'esterno');
    await ferma(); await avvia({ AGGIORNAMENTI_URL: 'http://localhost:1/nessuno', AGGIORNAMENTI_RITARDO_MS: '50', VERSIONE_ONPREM: '1.459' }); await new Promise((r) => setTimeout(r, 800));
    const ko = (await admin('/aggiornamenti')).j;
    assert.equal(ko.disponibile, false); assert.ok(ko.errore, 'senza Internet: errore annotato, il server resta su');
    assert.equal((await admin('/salute')).stato, 200);
  } finally { finto.close(); }
});
test('vulnerabilità note dei componenti (OSV finto): solo per l\'amministratore, con le versioni che le correggono', async () => {
  const http = await import('node:http'), pv = await porta();
  const inv = path.join(TMP, 'inventario.json');
  fs.writeFileSync(inv, JSON.stringify({ componenti: [{ ecosistema: 'npm', nome: 'libz', versione: '2.0.0', dove: 'server' }, { ecosistema: 'npm', nome: 'sana', versione: '1.0.0', dove: 'browser' }] }));
  const finto = http.createServer(async (q, s) => {
    let b = ''; for await (const c of q) b += c;
    if (q.url === '/v1/querybatch') { const j = JSON.parse(b); s.writeHead(200, { 'content-type': 'application/json' }); return s.end(JSON.stringify({ results: j.queries.map((x) => ({ vulns: x.package.name === 'libz' ? [{ id: 'GHSA-prova' }] : [] })) })); }
    s.writeHead(200, { 'content-type': 'application/json' });
    s.end(JSON.stringify({ id: 'GHSA-prova', aliases: ['CVE-2026-9999'], summary: 'prova', database_specific: { severity: 'HIGH' }, affected: [{ package: { name: 'libz', ecosystem: 'npm' }, ranges: [{ events: [{ fixed: '2.0.1' }] }] }] }));
  });
  await new Promise((r) => finto.listen(pv, r));
  try {
    await ferma(); await avvia({ VULNERABILITA_URL: `http://localhost:${pv}/v1`, VULNERABILITA_RITARDO_MS: '50', INVENTARIO: inv, AGGIORNAMENTI: '1', AGGIORNAMENTI_URL: 'http://localhost:1/x' });
    await new Promise((r) => setTimeout(r, 800));
    assert.equal((await utente()('/vulnerabilita')).stato, 401, 'senza accesso');
    assert.equal((await stud('/vulnerabilita')).stato, 403, 'lo specializzando non lo vede');
    const v = (await admin('/vulnerabilita')).j;
    assert.equal(v.errore, null); assert.equal(v.rapporto.totale, 1);
    assert.equal(v.rapporto.pacchetti[0].pacchetto, 'libz'); assert.equal(v.rapporto.pacchetti[0].corretta, '2.0.1'); assert.equal(v.rapporto.pacchetti[0].gravita, 'alta');
    assert.match(v.rapporto.riassunto, /1 vulnerabilità nota in 2 componenti: 1 grave/);
    await ferma(); await avvia({ VULNERABILITA: '0', VULNERABILITA_URL: `http://localhost:${pv}/v1`, VULNERABILITA_RITARDO_MS: '50', INVENTARIO: inv }); await new Promise((r) => setTimeout(r, 600));
    const spento = (await admin('/vulnerabilita')).j;
    assert.equal(spento.attivo, false); assert.equal(spento.rapporto, null, 'VULNERABILITA=0: nessuna richiesta all\'esterno');
    assert.equal((await admin('/salute')).stato, 200);
  } finally { finto.close(); }
});
