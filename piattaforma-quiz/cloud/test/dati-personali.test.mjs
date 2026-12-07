// 7/12/2026: dati che identificano il paziente nei TESTI dei casi (web/dati-personali.js = api/dati-personali.mjs).
// Regole su frasi con dati INVENTATI, nessun falso positivo sui testi dei casi veri (casi-free), stesso file nel browser
// e sul server, e percorso completo dell'API: salvataggio dall'editor pulito sul server, elenco dell'amministratore in
// forma mascherata, pulizia di tutti i casi, descrizione delle proposte.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { portaLibera } from './porta.mjs';
import { trova, pulisci, controllaCaso, pulisciTestiCaso, riassunto, maschera, daDatasetPubblico } from '../api/dati-personali.mjs';
const QUI = path.dirname(fileURLToPath(import.meta.url));
const WEB = path.join(QUI, '../web/dati-personali.js'), API = path.join(QUI, '../api/dati-personali.mjs');
const CASI_FREE = path.join(QUI, '../../casi-free');

test('dati-personali: lo stesso file nel browser e sul server', () => {
  assert.equal(fs.readFileSync(WEB, 'utf8'), fs.readFileSync(API, 'utf8'), 'web/dati-personali.js e api/dati-personali.mjs devono essere identici: copia il primo sul secondo');
});

// tutti i dati qui sotto sono INVENTATI
const CASI_PROVA = [
  ['La paziente Rossi Maria, nata a Messina il 12/03/1956, ricoverata il 03/04/2021', 'La paziente [nome], nata a [luogo] il 01/01/1956, ricoverata il 03/04/2021'],
  ['DOB: 1956-03-12; nato il 12 marzo 1956; data di nascita: 19560312; Nata il 12-3-56', 'DOB: 1956-01-01; nato il 1 gennaio 1956; data di nascita: 19560101; Nata il 01-01-56'],
  ['Donna di 92 anni, sesso F. TC del 3 marzo 2021 ore 10:32, studio 20210303.', 'Donna di 92 anni, sesso F. TC del 3 marzo 2021 ore 10:32, studio 20210303.'],
  ['CF RSSMRA56C52F158X', 'CF [codice fiscale]'],
  ['ricoverata al Policlinico G. Martino di Messina (nosologico 2019001234).', 'ricoverata al [struttura] (nosologico [codice]).'],
  ['Sig. Bianchi, tel. 333 1234567, email mario.rossi@example.org', 'Sig. [nome], tel. [telefono], email [email]'],
  ['residente in Via Garibaldi 12, Milazzo', 'residente in [indirizzo], Milazzo'],
  ['Donna di 92 anni. TC del 3 marzo 2021 presso Ospedale Papardo', 'Donna di 92 anni. TC del 3 marzo 2021 presso [struttura]'],
  ['inviata dal Dott. Verdi per dolore', 'inviata dal Dott. [nome] per dolore'],
  ['Paziente: Mario Rossi\nID paziente: AB12345', 'Paziente: [dato rimosso]\nID paziente: [dato rimosso]'],
  ['UID 1.2.840.113619.2.55.3.604688119', 'UID [codice]'],
  ['RX eseguita all\'AOU Dulbecco di Catanzaro e poi all\'ASP di Catania', 'RX eseguita all\'[struttura] e poi all\'[struttura]'],
  ['Mr. John Smith, 95 years old', 'Mr. [nome], 95 years old'],
  ['telefono 090 2212345', 'telefono [telefono]'],
];
test('dati-personali: nomi, data di nascita al 1° gennaio, codici, telefoni, email, indirizzi, strutture; età, sesso e date degli esami restano', () => {
  for (const [da, atteso] of CASI_PROVA) assert.equal(pulisci(da).testo, atteso, da);
});

const PULITI = [
  'Donna di 54 anni con nodulo palpabile. Classe BI-RADS 4 secondo ACR 2013 e SIRM.',
  'Segno di Hampton, morbo di Crohn, sindrome di Budd-Chiari, classificazione di Bosniak, criteri di Fleischner.',
  'Paziente maschio di 70 anni; la paziente riferisce dolore. Clinica: dolore toracico. La storia clinica.',
  'Via biliare principale dilatata; via aerea pervia. Il sangue fresco è più denso del cervello.',
  'TE 30 ms. Tempi 1-2-3 min. Misure 12 x 8 mm, 3,5 cm. Nodulo di 6 mm (Lung-RADS 3). kVp 120, mAs 250.',
  'Collezione COVID-19-AR (IDC, CC BY 4.0) paziente COVID-19-AR-16424074; Zenodo 10047292; doi 10.5281/zenodo.18147025.',
  'File 5357_0715450325_01_WRI-R1_M013 (AP). Nel 2026; nel marzo 2019 una TC.',
  'Della stessa paziente: massa renale destra. Paziente SPIDER 12 (M, Siemens 1,5 T). T2 ms. Correzioni.',
  'Coordinate x 33500-70500, y 4000-23000 in pixel. Età ossea 13 anni e 6 mesi.',
];
test('dati-personali: nessun falso positivo su testi medici, sigle, misure e citazioni delle collezioni', () => {
  for (const t of PULITI) assert.deepEqual(trova(t), [], t);
});

test('dati-personali: forme mascherate, campi esclusi, date ammesse nella nota per i docenti', () => {
  assert.equal(maschera('Rossi 12'), 'aaaaa 99');
  const caso = { id: 'caso-x', titolo: 'TC torace', anamnesi: 'Sig. Rossi, nato il 12/03/1956, a Ospedale Papardo.', nota_docente: 'Creato il 5/12/2026. Paziente: Mario Bianchi',
    opzioni: [{ testo: 'Embolia', nota: 'vista dal Dott. Verdi' }], riferimenti: [{ testo: 'Rossi M. et al. Radiology 2020' }], fonte: { paziente: 'LIDC-IDRI-0001' },
    precedenti: [{ data: '01/02/2020', referto: 'TC negativa.' }] };
  assert.equal(daDatasetPubblico(caso), false); assert.equal(daDatasetPubblico({ fonte: { archivio: 'TCIA' } }), true);
  const r = controllaCaso(caso);
  assert.ok(r.every((x) => !/Rossi|Bianchi|Verdi|1956/.test(JSON.stringify(x))), 'solo forme mascherate');
  assert.deepEqual(r.map((x) => `${x.campo}:${x.tipo}`).sort(), ['anamnesi:data di nascita', 'anamnesi:nome', 'anamnesi:struttura', 'nota_docente:campo', 'opzioni[0].nota:nome'].sort());
  const p = pulisciTestiCaso(caso);
  assert.equal(p.caso.anamnesi, 'Sig. [nome], nato il 01/01/1956, a [struttura].');
  assert.equal(p.caso.precedenti[0].data, '01/02/2020', 'date degli esami restano');
  assert.equal(p.caso.nota_docente, 'Creato il 5/12/2026. Paziente: [dato rimosso]', 'date di lavoro nella nota restano');
  assert.deepEqual(p.caso.riferimenti, caso.riferimenti, 'citazioni intatte');
  assert.deepEqual(p.caso.fonte, caso.fonte, 'fonte della collezione intatta');
  assert.equal(caso.anamnesi, 'Sig. Rossi, nato il 12/03/1956, a Ospedale Papardo.', 'il caso originale non cambia');
  assert.match(riassunto(p.trovati), /2 nomi/);
  assert.deepEqual(pulisciTestiCaso(p.caso).trovati, [], 'una seconda pulizia non trova più nulla');
});

test('dati-personali: i testi dei casi del sito gratuito non danno falsi positivi', { skip: !fs.existsSync(CASI_FREE) && 'casi-free assente' }, () => {
  // segnalazioni vere e note (età oltre 89 anni, nome di un ospedale di una collezione pubblica): da decidere a mano
  // (i casi dei dataset pubblici restano come sono: qui si provano solo le regole sui loro testi)
  const NOTE = new Set(['caso-tcia-114 esito_clinico.testo struttura']);
  const altre = [];
  for (const d of fs.readdirSync(CASI_FREE)) {
    const f = path.join(CASI_FREE, d, 'caso.json'); if (!fs.existsSync(f)) continue;
    for (const x of controllaCaso(JSON.parse(fs.readFileSync(f, 'utf8')))) if (!NOTE.has(`${d} ${x.campo} ${x.tipo}`)) altre.push(`${d} ${x.campo} ${x.tipo} ${x.forma}`);
  }
  assert.deepEqual(altre, [], 'nuove segnalazioni: controlla con strumenti/pulisci_dati_casi.mjs');
});

// ------------------------------------------------------------------ API
const PORTA = await portaLibera(), B = `http://localhost:${PORTA}`;
const CASI = fs.mkdtempSync(path.join(os.tmpdir(), 'casi-dp-'));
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
  for (const [id, anamnesi, fonte] of [['caso-dp-1', 'Donna di 60 anni.'], ['caso-dp-2', 'La paziente Neri Anna, nata il 14/07/1950, ricoverata presso Ospedale Piemonte il 02/05/2024.'],
    ['caso-dp-3', 'Paziente Bianco Luca, Ospedale Virgen.', { archivio: 'The Cancer Imaging Archive (TCIA)', collezione: 'PROVA', licenza: 'CC BY 4.0' }]]) {
    fs.mkdirSync(path.join(CASI, id));
    fs.writeFileSync(path.join(CASI, id, 'caso.json'), JSON.stringify({ id, titolo: 'TC torace', modalita: 'TC', distretto: 'Torace', anamnesi, ...(fonte ? { fonte } : {}), domanda: 'Diagnosi?',
      opzioni: [{ testo: 'A', corretta: true, tipo: 'principale', nota: '' }, { testo: 'B', corretta: false, tipo: 'distrattore', nota: '' }], spiegazione: 'Spiegazione.', visibile: true }));
    fs.writeFileSync(path.join(CASI, id, 'serie.json'), '[]');
  }
  sim = spawn(process.execPath, [path.join(QUI, 'simulatore.mjs')], { env: { ...process.env, PORTA: String(PORTA), CASI }, stdio: ['ignore', 'pipe', 'inherit'] });
  await new Promise((ok, ko) => { const t = setTimeout(() => ko(new Error('simulatore non partito')), 90000); sim.stdout.on('data', (d) => { if (/pronto/.test(d)) { clearTimeout(t); ok(); } }); });
  assert.equal((await admin('/api/accesso', { codice: 'admin-test-0000' })).stato, 200);
});
after(() => { sim?.kill(); fs.rmSync(CASI, { recursive: true, force: true }); });

test('API: elenco dell\'amministratore mascherato, pulizia dei casi scelti, salvataggio dall\'editor pulito', async () => {
  const anonimo = utente();
  assert.ok([401, 403].includes((await anonimo('/api/dati-personali')).stato), 'solo amministratore');
  let r = await admin('/api/dati-personali');
  assert.equal(r.stato, 200);
  assert.deepEqual(r.j.casi.map((c) => c.caso), ['caso-dp-2']);
  assert.ok(!/Neri|Anna|Piemonte|1950/.test(JSON.stringify(r.j)), 'mai il testo trovato');
  r = await admin('/api/dati-personali', { casi: ['caso-dp-2'] });
  assert.equal(r.j.puliti, 1);
  let c = await admin('/api/casi/caso-dp-2/completo');
  assert.equal(c.j.anamnesi, 'La paziente [nome], nata il 01/01/1950, ricoverata presso [struttura] il 02/05/2024.');
  assert.deepEqual((await admin('/api/dati-personali')).j.casi, []);
  // salvataggio dall'editor con un dato personale: il server lo toglie e lo dice
  c = await admin('/api/casi/caso-dp-1/completo');
  r = await admin('/api/casi/caso-dp-1', { ...c.j, spiegazione: 'Vista dalla Dott.ssa Gialli, tel. 347 1234567.' });
  assert.equal(r.stato, 200); assert.equal(r.j.datiPersonali?.n, 2);
  assert.equal((await admin('/api/casi/caso-dp-1/completo')).j.spiegazione, 'Vista dalla Dott.ssa [nome], tel. [telefono].');
  // caso da dataset pubblico: resta com'è, anche salvato dall'editor
  c = await admin('/api/casi/caso-dp-3/completo');
  r = await admin('/api/casi/caso-dp-3', { ...c.j, spiegazione: 'Come descritto dal Dott. Garcia.' });
  assert.equal(r.stato, 200); assert.equal(r.j.datiPersonali, undefined);
  c = await admin('/api/casi/caso-dp-3/completo');
  assert.equal(c.j.anamnesi, 'Paziente Bianco Luca, Ospedale Virgen.'); assert.equal(c.j.spiegazione, 'Come descritto dal Dott. Garcia.');
});
