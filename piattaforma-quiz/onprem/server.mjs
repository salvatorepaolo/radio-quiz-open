/* Quiz Radiologia on premise — server unico per l'ospedale o la scuola (nessun servizio esterno).
   Fa da CloudFront + Lambda + S3: pagina del sito, API (cloud/api/logica.mjs, la stessa del cloud), guardia delle
   immagini (la funzione di cloud/lib/stack.mjs), caricamento dei casi con URL firmati verso il server stesso.
   Dati: PostgreSQL (magazzino-pg.mjs) e cartella dei casi su disco. Variabili d'ambiente: vedi LEGGIMI.md e .env.esempio. */
import http from 'node:http';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createHmac, timingSafeEqual } from 'node:crypto';
import { gzipSync } from 'node:zlib';
import { fileURLToPath, pathToFileURL } from 'node:url';
import pg from 'pg';
import { creaMagazzino, preparaSchema } from './magazzino-pg.mjs';
import { creaAD } from './ad.mjs';
import { creaPACS } from './pacs.mjs';
import { fuori, percorsiVuoti, TRASPARENTE } from './senza-casi.mjs';

const QUI = path.dirname(fileURLToPath(import.meta.url));
const E = process.env;
const CLOUD = path.resolve(E.CLOUD || path.join(QUI, '../cloud'));
const WEB = path.resolve(E.WEB || path.join(CLOUD, 'web'));
const CASI = path.resolve(E.CARTELLA_CASI || path.join(QUI, 'dati/casi'));
const BACKUP = path.resolve(E.CARTELLA_BACKUP || path.join(QUI, 'dati/backup'));
// 7/12/2026 parti facoltative che l'amministratore aggiunge in /dati (non nell'immagine):
//  - modello del referto con IA (onprem/scarica-modello-referto.sh): le pagine non possono scaricarlo da Hugging Face
//  - età ossea con IA (onprem/scarica-eta-ossea.sh): licenza non commerciale, si aggiunge solo accettandola
const DATI = path.resolve(E.CARTELLA_DATI || path.dirname(CASI));
//  - albero coronarico con IA (onprem/scarica-coronarie.mjs, 17/12): dati di addestramento non commerciali, si aggiunge accettando l'avviso
const FACOLTATIVE = { '/modello-referto/': path.join(DATI, 'modello-referto'), '/lib/eta-ossea/': path.join(DATI, 'eta-ossea'), '/modelli-ia/coronarie-v1/': path.join(DATI, 'coronarie') };
const MODELLO_REFERTO = 'Qwen3-4B-q4f16_1-MLC';
const modelloReferto = () => fs.existsSync(path.join(DATI, 'modello-referto', MODELLO_REFERTO, 'resolve/main/mlc-chat-config.json')) ? '/modello-referto/' : '';
const PORTA = Number(E.PORTA || 8080);
const INDIRIZZO = (E.INDIRIZZO || `http://localhost:${PORTA}`).replace(/\/$/, '');
const SICURO = E.SICURO ? E.SICURO !== '0' : INDIRIZZO.startsWith('https://');
const MAX_FILE = Number(E.MAX_FILE_MB || 4096) * 1024 * 1024;      // vetrini fino a 4 GB, come nel cloud
const MAX_API = 12 * 1024 * 1024;
const { gestisci, impronta, promemoria } = await import(pathToFileURL(path.join(CLOUD, 'api/logica.mjs')).href);

// ---- segreti: obbligatori (niente valori di prova in produzione)
if (!E.SEGRETO || E.SEGRETO.length < 32) { console.error('SEGRETO mancante o troppo corto (almeno 32 caratteri casuali: openssl rand -hex 32)'); process.exit(1); }
const HASH_ADMIN = E.HASH_ADMIN || (E.CODICE_ADMIN ? impronta(E.CODICE_ADMIN) : '');
if (!HASH_ADMIN) { console.error('Serve CODICE_ADMIN (codice d\'accesso dell\'amministratore) oppure HASH_ADMIN'); process.exit(1); }

// ---- database
const pool = new pg.Pool({ connectionString: E.DATABASE_URL || undefined, max: Number(E.PG_CONNESSIONI || 10) });
for (let t = 1; ; t++) {   // all'avvio con docker compose il database può arrivare qualche secondo dopo
  try { await preparaSchema(pool); break; } catch (e) { if (t >= 30) { console.error('PostgreSQL non raggiungibile:', e.message); process.exit(1); } await new Promise((r) => setTimeout(r, 1000)); }
}
fs.mkdirSync(CASI, { recursive: true }); fs.mkdirSync(BACKUP, { recursive: true });
const magazzino = creaMagazzino({ pool, casi: CASI });

// ---- posta (facoltativa): SMTP dell'ospedale
let inviaEmail = null;
if (E.SMTP_HOST && E.MITTENTE) {
  const nodemailer = (await import('nodemailer')).default;
  const tr = nodemailer.createTransport({ host: E.SMTP_HOST, port: Number(E.SMTP_PORTA || 587), secure: E.SMTP_TLS === '1',
    ...(E.SMTP_UTENTE ? { auth: { user: E.SMTP_UTENTE, pass: E.SMTP_PASSWORD || '' } } : {}) });
  inviaEmail = (a, oggetto, { testo, html, rispondiA }) => tr.sendMail({ from: E.MITTENTE, to: a, subject: oggetto, text: testo, html, ...(rispondiA || E.RISPONDI_A ? { replyTo: rispondiA || E.RISPONDI_A } : {}) });
}

// ---- caricamenti: URL firmati verso questo server (1 ora), come gli URL firmati di S3
const firma = (chiave, scad) => createHmac('sha256', E.SEGRETO).update(`carica\n${chiave}\n${scad}`).digest('hex');
const firmaCaricamento = (chiave) => { const scad = Math.floor(Date.now() / 1000) + 3600; return `/carica/${chiave}?scad=${scad}&firma=${firma(chiave, scad)}`; };   // relativo: vale con qualsiasi nome del server
const CHIAVE_OK = /^casi\/([A-Za-z0-9_-]{1,64})\/(serie\.json|serie\/[A-Za-z0-9_.-]+(?:\/[A-Za-z0-9_.-]+){0,3})$/;

// ---- istanza: on premise è sempre la piattaforma di un'azienda o scuola (accesso solo su invito)
const istanza = { modo: E.MODO || 'azienda', nome: E.NOME_ISTANZA || '', contatto: E.CONTATTO || '', utentiMax: E.UTENTI_MAX || '', scadenza: E.SCADENZA || '', sospesa: E.SOSPESA === '1', sponsor: false };
// ---- Active Directory (facoltativo): accesso con le credenziali di dominio, ruoli dai gruppi
let ldap = null;
try { ldap = creaAD(E); } catch (e) { console.error('Active Directory:', e.message); process.exit(1); }
// ---- PACS (facoltativo): ricerca e recupero DICOMweb, solo per i docenti autori, nulla salvato sul server
let pacs = null;
try { pacs = creaPACS(E); } catch (e) { console.error('PACS:', e.message); process.exit(1); }
// 5/12: notifiche push (Web Push) se in .env ci sono VAPID_PUBBLICA e VAPID_PRIVATA (serve l'accesso a Internet verso i servizi push)
const PUSH = E.VAPID_PUBBLICA && E.VAPID_PRIVATA ? { pubblica: E.VAPID_PUBBLICA, privata: E.VAPID_PRIVATA, contatto: 'mailto:' + (E.EMAIL_AMMINISTRATORE || E.MITTENTE || 'info@radio-quiz.it') } : null;
const cfg = { onprem: { modelloReferto }, push: PUSH, ldap, pacs: pacs ? { etichetta: pacs.etichetta } : null, hashAdmin: HASH_ADMIN, segreto: E.SEGRETO, magazzino, sicuro: SICURO, indirizzo: INDIRIZZO, inviaEmail, firmaCaricamento, istanza,
  avvisiA: E.RISPONDI_A || '', percorsiFissi: () => { try { return percorsiVuoti(JSON.parse(fs.readFileSync(path.join(WEB, 'percorsi.json'), 'utf8'))); } catch { return []; } },
  programmaFisso: () => { try { return JSON.parse(fs.readFileSync(path.join(WEB, 'programma.json'), 'utf8')); } catch { return null; } },   google: null, linkedin: null, traffico: null, creazione: null };

// ---- guardia delle immagini: la stessa funzione di CloudFront (cookie del caso, serie nascoste, alias)
const src = fs.readFileSync(path.join(CLOUD, 'lib/stack.mjs'), 'utf8').match(/fromInline\(`([\s\S]*?)`\)/)[1]
  .replace('${JSON.stringify(segreto)}', JSON.stringify(E.SEGRETO)).replace('${JSON.stringify(aliasImmagini)}', '{}');
const fg = path.join(os.tmpdir(), `guardia-onprem-${process.pid}.mjs`); fs.writeFileSync(fg, src + '\nexport { handler };');
const { handler: guardia } = await import(pathToFileURL(fg).href); fs.unlinkSync(fg);

// ---- intestazioni (come la funzione «IntestazioniRisposta» dello stack); connect-src: solo il server stesso
// (più gli eventuali indirizzi in CONNECT_EXTRA, per esempio il PACS DICOMweb dell'ospedale)
const CSP = ["default-src 'self'", "script-src 'self' 'unsafe-eval'", "style-src 'self' 'unsafe-inline'", "img-src 'self' data: blob:",
  `connect-src 'self'${E.CONNECT_EXTRA ? ' ' + E.CONNECT_EXTRA : ''}`, "worker-src 'self' blob:", "font-src 'self' data:", "object-src 'none'", "base-uri 'self'",
  "form-action 'self'", "frame-ancestors 'self'", ...(SICURO ? ['upgrade-insecure-requests'] : [])].join('; ');
const FISSE = { 'x-content-type-options': 'nosniff', 'x-frame-options': 'SAMEORIGIN', 'referrer-policy': 'same-origin', 'content-security-policy': CSP,
  'permissions-policy': 'camera=(), microphone=(self), geolocation=(), payment=(), usb=(), interest-cohort=()', 'cross-origin-opener-policy': 'same-origin-allow-popups',
  ...(SICURO ? { 'strict-transport-security': 'max-age=31536000' } : {}) };
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8', '.dcm': 'application/dicom', '.svg': 'image/svg+xml', '.pdf': 'application/pdf', '.png': 'image/png', '.jpg': 'image/jpeg',
  '.webp': 'image/webp', '.ico': 'image/x-icon', '.wasm': 'application/wasm', '.onnx': 'application/octet-stream', '.txt': 'text/plain; charset=utf-8', '.mp4': 'video/mp4', '.webmanifest': 'application/manifest+json' };

function invia(s, stato, intest, corpo) { s.writeHead(stato, { ...FISSE, ...intest }); s.end(corpo); }
function cookieDi(h) {
  const c = {};
  for (const kv of String(h || '').split(/;\s*/)) { const i = kv.indexOf('='); if (i <= 0) continue; const n = kv.slice(0, i), v = { value: kv.slice(i + 1) };
    if (c[n]) (c[n].multiValue ||= [{ value: c[n].value }]).push(v); else c[n] = v; }
  return c;
}
// file su disco con richieste parziali (Range), come S3
function serviFile(q, s, file, intest = {}) {
  let st; try { st = fs.statSync(file); } catch { return invia(s, 404, {}, 'non trovato'); }
  if (!st.isFile()) return invia(s, 404, {}, 'non trovato');
  const tipo = MIME[path.extname(file).toLowerCase()] || 'application/octet-stream', tot = st.size;
  const rg = /^bytes=(\d+)-(\d*)$/.exec(q.headers.range || '');
  if (rg && +rg[1] < tot) {
    const da = +rg[1], a = Math.min(tot - 1, rg[2] ? +rg[2] : tot - 1);
    s.writeHead(206, { ...FISSE, ...intest, 'content-type': tipo, 'content-range': `bytes ${da}-${a}/${tot}`, 'content-length': a - da + 1, 'accept-ranges': 'bytes' });
    return q.method === 'HEAD' ? s.end() : fs.createReadStream(file, { start: da, end: a }).pipe(s);
  }
  s.writeHead(200, { ...FISSE, ...intest, 'content-type': tipo, 'content-length': tot, 'accept-ranges': 'bytes' });
  return q.method === 'HEAD' ? s.end() : fs.createReadStream(file).pipe(s);
}
async function leggiCorpo(q, max) {
  const pezzi = []; let n = 0;
  for await (const c of q) { n += c.length; if (n > max) throw Object.assign(new Error('richiesta troppo grande'), { stato: 413 }); pezzi.push(c); }
  return Buffer.concat(pezzi);
}
// PUT firmato: scrive in un file temporaneo e lo sposta solo a caricamento completo
async function carica(q, s, u) {
  const chiave = decodeURIComponent(u.pathname.slice('/carica/'.length)), scad = Number(u.searchParams.get('scad')), f = String(u.searchParams.get('firma') || '');
  const m = CHIAVE_OK.exec(chiave);
  if (q.method !== 'PUT' || !m || chiave.split('/').some((x) => x === '..' || x.startsWith('.'))) return invia(s, 400, {}, 'richiesta non valida');
  const atteso = Buffer.from(firma(chiave, scad)), dato = Buffer.from(f);
  if (!(scad > Date.now() / 1000) || atteso.length !== dato.length || !timingSafeEqual(atteso, dato)) return invia(s, 403, {}, 'firma non valida o scaduta');
  if (Number(q.headers['content-length'] || 0) > MAX_FILE) return invia(s, 413, {}, 'file troppo grande');
  const dest = magazzino._file(m[1], m[2]), tmp = `${dest}.${process.pid}.${Date.now()}.parziale`;
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  let n = 0; const out = fs.createWriteStream(tmp, { flags: 'wx' });
  try {
    for await (const c of q) { n += c.length; if (n > MAX_FILE) throw Object.assign(new Error('file troppo grande'), { stato: 413 }); if (!out.write(c)) await new Promise((r) => out.once('drain', r)); }
    await new Promise((ok, ko) => out.end((e) => (e ? ko(e) : ok())));
    fs.renameSync(tmp, dest);
    return invia(s, 200, {}, '');
  } catch (e) { out.destroy(); fs.rmSync(tmp, { force: true }); return invia(s, e.stato || 500, {}, e.stato ? e.message : 'errore'); }
}

// ---- 8/12/2026 aggiornamenti: ogni giorno si guarda l'ultimo rilascio on premise sul repository pubblico
// (github.com/salvatorepaolo/radio-quiz-open, rilasci «onpremise-1.NNN»). Se è più nuovo di questa installazione,
// l'amministratore lo vede nel sito (GET /aggiornamenti) e riceve un'email (una volta per versione, se c'è la posta).
// L'aggiornamento lo fa l'amministratore sul server con ./aggiorna.sh (backup del database, nuova immagine, riavvio).
// AGGIORNAMENTI=0 lo spegne (server senza Internet); AGGIORNAMENTI_URL per un indirizzo diverso (mirror interno).
const VERSIONE = E.VERSIONE_ONPREM || 'sviluppo';
const URL_RILASCI = E.AGGIORNAMENTI_URL || 'https://api.github.com/repos/salvatorepaolo/radio-quiz-open/releases?per_page=50';
const numeroV = (v) => { const m = /^(\d+)\.(\d+)$/.exec(String(v || '')); return m ? Number(m[1]) * 1e6 + Number(m[2]) : null; };
let aggiornamento = { attivo: E.AGGIORNAMENTI !== '0', versione: VERSIONE, ultima: null, disponibile: false, controllato: null, errore: null };
async function controllaAggiornamenti() {
  if (!aggiornamento.attivo) return aggiornamento;
  try {
    const r = await fetch(URL_RILASCI, { headers: { accept: 'application/vnd.github+json', 'user-agent': `radio-quiz-onpremise/${VERSIONE}` }, signal: AbortSignal.timeout(15000) });
    if (!r.ok) throw new Error(`HTTP ${r.status}`);
    const elenco = (await r.json()).filter((x) => !x.draft && !x.prerelease && /^onpremise-\d+\.\d+$/.test(x.tag_name || ''))
      .map((x) => ({ versione: x.tag_name.slice('onpremise-'.length), data: x.published_at, url: x.html_url, note: String(x.body || '').slice(0, 3000) }))
      .sort((a, b) => numeroV(b.versione) - numeroV(a.versione));
    if (!elenco.length) throw new Error('nessun rilascio on premise trovato');
    const ultima = elenco[0], nostra = numeroV(VERSIONE);
    aggiornamento = { ...aggiornamento, ultima, disponibile: nostra != null && numeroV(ultima.versione) > nostra, controllato: new Date().toISOString(), errore: null };
    if (aggiornamento.disponibile && inviaEmail && E.CONTATTO) {
      const f = path.join(DATI, 'aggiornamento-avvisato.txt'); let gia = ''; try { gia = fs.readFileSync(f, 'utf8').trim(); } catch {}
      if (gia !== ultima.versione) {
        await inviaEmail(E.CONTATTO, `Quiz Radiologia: disponibile la versione ${ultima.versione}`, { testo:
          `Sul server ${INDIRIZZO} è in uso la versione ${VERSIONE}; è disponibile la ${ultima.versione} (${ultima.url}).\n\n` +
          `Per aggiornare, nella cartella dell'installazione sul server:\n  ./aggiorna.sh ${ultima.versione}\n` +
          `(prima fa il backup del database; i dati restano).\n\nNovità:\n${ultima.note}\n` });
        fs.writeFileSync(f, ultima.versione);
      }
    }
  } catch (e) { aggiornamento = { ...aggiornamento, controllato: new Date().toISOString(), errore: String(e.message || e) }; }
  return aggiornamento;
}
if (aggiornamento.attivo) { setTimeout(controllaAggiornamenti, Number(E.AGGIORNAMENTI_RITARDO_MS || 60000)).unref(); setInterval(controllaAggiornamenti, 24 * 3600 * 1000).unref(); }
let ultimoForzato = 0;

// ---- 9/12/2026 vulnerabilità note dei componenti (vulnerabilita.mjs, database pubblico OSV): una volta al giorno, insieme
// al controllo degli aggiornamenti. Inventario scritto nell'immagine quando si costruisce (/app/inventario.json: librerie del
// server, librerie del browser, pacchetti Debian); in sviluppo si legge dai package-lock. L'amministratore vede l'elenco nel
// sito (GET /vulnerabilita) con la versione che corregge ogni pacchetto; email per le nuove vulnerabilità critiche o gravi.
// Si correggono con l'aggiornamento della piattaforma (./aggiorna.sh). VULNERABILITA=0 lo spegne; VULNERABILITA_URL per un
// mirror interno dell'API di OSV. Le richieste a OSV contengono solo nomi e versioni dei componenti, nessun dato.
let vulnerabilita = { attivo: E.VULNERABILITA !== '0' && E.AGGIORNAMENTI !== '0', versione: VERSIONE, controllato: null, errore: null, rapporto: null };
async function controllaVulnerabilita() {
  if (!vulnerabilita.attivo) return vulnerabilita;
  try {
    const V = await import('./vulnerabilita.mjs');
    const f = E.INVENTARIO || path.join(QUI, '../inventario.json');
    const inv = fs.existsSync(f) ? JSON.parse(fs.readFileSync(f, 'utf8')) : V.inventario({ radice: path.join(QUI, '..'), sistema: false });
    const r = await V.controlla(inv, { url: E.VULNERABILITA_URL || V.OSV });
    vulnerabilita = { ...vulnerabilita, controllato: r.controllato, errore: null, rapporto: { ...r, riassunto: V.riassunto(r), pacchetti: V.perPacchetto(r) } };
    // email solo per le critiche e gravi che un aggiornamento può correggere (versione che le corregge già pubblicata): le
    // altre restano nell'elenco del sito, senza avvisi che non si possono seguire
    const gravi = r.vulnerabilita.filter((x) => (x.gravita === 'critica' || x.gravita === 'alta') && x.corretta.length);
    if (gravi.length && inviaEmail && E.CONTATTO) {
      const reg = path.join(DATI, 'vulnerabilita-avvisate.txt'); let gia = new Set(); try { gia = new Set(fs.readFileSync(reg, 'utf8').split('\n').filter(Boolean)); } catch {}
      const nuove = gravi.filter((x) => !gia.has(x.pacchetto + '|' + x.id));
      if (nuove.length) {
        await inviaEmail(E.CONTATTO, `Quiz Radiologia: ${nuove.length} ${nuove.length === 1 ? 'nuova vulnerabilità grave' : 'nuove vulnerabilità gravi'} nei componenti`, { testo:
          `Sul server ${INDIRIZZO} (versione ${VERSIONE}) il controllo con il database pubblico OSV ha trovato:\n\n${V.testo(r)}\n\n` +
          `Per ognuna esiste già una versione corretta del componente: si correggono aggiornando la piattaforma quando esce la versione che la include (./aggiorna.sh). Dettagli nel sito: Gestione → Sicurezza dei componenti.\n` });
        fs.writeFileSync(reg, [...gia, ...nuove.map((x) => x.pacchetto + '|' + x.id)].join('\n') + '\n');
      }
    }
  } catch (e) { vulnerabilita = { ...vulnerabilita, controllato: new Date().toISOString(), errore: String(e.message || e) }; }
  return vulnerabilita;
}
if (vulnerabilita.attivo) { setTimeout(controllaVulnerabilita, Number(E.VULNERABILITA_RITARDO_MS || 90000)).unref(); setInterval(controllaVulnerabilita, 24 * 3600 * 1000).unref(); }
let ultimoForzatoV = 0;

const server = http.createServer(async (q, s) => {
  try {
    const u = new URL(q.url, 'http://x');
    if (u.pathname === '/salute') { await pool.query('SELECT 1'); return invia(s, 200, { 'content-type': 'text/plain' }, 'ok'); }
    if (u.pathname.startsWith('/carica/')) return await carica(q, s, u);
    if (u.pathname === '/aggiornamenti') {   // solo l'amministratore (stessa sessione del sito); ?ora=1 ricontrolla subito
      const io = await gestisci({ metodo: 'GET', percorso: '/api/io', query: {}, headers: { cookie: q.headers.cookie || '' }, corpo: '' }, cfg);
      let p = null; try { p = io.stato === 200 ? JSON.parse(io.corpo) : null; } catch {}
      if (!p) return invia(s, 401, {}, 'accesso richiesto');
      if (p.ruolo !== 'admin') return invia(s, 403, {}, 'solo l\'amministratore');
      if (u.searchParams.get('ora') === '1' && Date.now() - ultimoForzato > 60000) { ultimoForzato = Date.now(); await controllaAggiornamenti(); }
      return invia(s, 200, { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' }, JSON.stringify(aggiornamento));
    }
    if (u.pathname === '/vulnerabilita') {   // solo l'amministratore; ?ora=1 ricontrolla subito (al massimo una volta al minuto)
      const io = await gestisci({ metodo: 'GET', percorso: '/api/io', query: {}, headers: { cookie: q.headers.cookie || '' }, corpo: '' }, cfg);
      let p = null; try { p = io.stato === 200 ? JSON.parse(io.corpo) : null; } catch {}
      if (!p) return invia(s, 401, {}, 'accesso richiesto');
      if (p.ruolo !== 'admin') return invia(s, 403, {}, 'solo l\'amministratore');
      if (u.searchParams.get('ora') === '1' && Date.now() - ultimoForzatoV > 60000) { ultimoForzatoV = Date.now(); await controllaVulnerabilita(); }
      return invia(s, 200, { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' }, JSON.stringify(vulnerabilita));
    }
    if (u.pathname === '/pacs' || u.pathname.startsWith('/pacs/')) {
      if (!pacs) return invia(s, 404, {}, 'PACS non configurato');
      // chi chiede: la stessa sessione del sito (cookie), letta dall'API; solo autori dei casi (e amministratore)
      const io = await gestisci({ metodo: 'GET', percorso: '/api/io', query: {}, headers: { cookie: q.headers.cookie || '' }, corpo: '' }, cfg);
      let p = null; try { p = io.stato === 200 ? JSON.parse(io.corpo) : null; } catch {}
      if (!p) return invia(s, 401, {}, 'accesso richiesto');
      if (!p.autore) return invia(s, 403, {}, 'solo i docenti autori dei casi');
      return pacs.inoltra(q, s, u, FISSE);
    }
    if (u.pathname.startsWith('/api/') || /^\/[scab]\/[^/]+$/.test(u.pathname)) {
      const corpo = (await leggiCorpo(q, MAX_API)).toString('utf8');
      const r = await gestisci({ metodo: q.method, percorso: u.pathname, query: Object.fromEntries(u.searchParams),
        headers: { cookie: q.headers.cookie || '', 'x-lingua': q.headers['x-lingua'] || '', 'user-agent': q.headers['user-agent'] || '', referer: q.headers.referer || '' }, corpo }, cfg);
      return invia(s, r.stato, { 'cache-control': 'no-store', ...r.headers }, r.corpo);
    }
    if (u.pathname.startsWith('/casi/')) {
      const r = guardia({ request: { cookies: cookieDi(q.headers.cookie), uri: u.pathname } });
      if (r.statusCode) return invia(s, r.statusCode, {}, 'Forbidden');
      const rel = decodeURIComponent((r.uri || u.pathname).slice('/casi/'.length)), [id, ...resto] = rel.split('/');
      if (!resto.length || resto.some((x) => !x || x === '..' || x.startsWith('_') || x.startsWith('.')) || rel.endsWith('caso.json') || rel.endsWith('.parziale')) return invia(s, 403, {}, 'Forbidden');
      let file; try { file = magazzino._file(id, resto.join('/')); } catch { return invia(s, 403, {}, 'Forbidden'); }
      return serviFile(q, s, file, rel.endsWith('.json') ? { 'cache-control': 'no-cache' } : { 'cache-control': 'private, max-age=604800' });
    }
    // parti facoltative in /dati (modello del referto, età ossea): solo file dentro la loro cartella
    for (const [pref, dir] of Object.entries(FACOLTATIVE)) if (u.pathname.startsWith(pref)) {
      const f = path.resolve(dir, '.' + decodeURIComponent(u.pathname.slice(pref.length - 1)));
      if (!f.startsWith(dir + path.sep)) return invia(s, 403, {}, 'Forbidden');
      return serviFile(q, s, f, { 'cache-control': 'max-age=86400' });
    }
    // pagina del sito: come la CloudFront Function «IndiciCartelle» (cartelle → index.html, manuale del client)
    let pn = decodeURIComponent(u.pathname); if (/^\/client\/manuale-client(\.en)?\.html$/.test(pn) || /^\/client\/(?!(sw|avvio)\.js$|manifest\.json$).+\.(js|mjs|wasm|json|onnx)$/.test(pn)) pn = pn.slice(7);
    // immagini dei casi pubblici usate come decorazione: una trasparente al loro posto (niente riquadri rotti)
    if (fuori(pn) && /\.(webp|jpe?g|png)$/.test(pn)) return invia(s, 200, { 'content-type': 'image/png', 'cache-control': 'max-age=3600' }, TRASPARENTE);
    if (fuori(pn)) return invia(s, 404, {}, 'non trovato');   // 29/12: contenuti ricavati dai casi pubblici, on premise non ci sono
    if (pn === '/percorsi.json') { let l = []; try { l = JSON.parse(fs.readFileSync(path.join(WEB, 'percorsi.json'), 'utf8')); } catch {} return invia(s, 200, { 'content-type': MIME['.json'], 'cache-control': 'no-cache' }, JSON.stringify(percorsiVuoti(l))); }
    const file = path.resolve(WEB, '.' + (pn.endsWith('/') ? pn + 'index.html' : pn));
    if (!file.startsWith(WEB + path.sep) || /\.bak|\/backup_vista\//.test(file)) return invia(s, 403, {}, 'Forbidden');
    return serviFile(q, s, file, { 'cache-control': /\/lib\//.test(file) ? 'max-age=3600' : 'no-cache' });
  } catch (e) {
    if (!e.stato) console.error(e);
    if (!s.headersSent) invia(s, e.stato || 500, { 'content-type': 'application/json' }, JSON.stringify({ errore: e.stato ? e.message : 'errore interno' }));
    else s.destroy();
  }
});
server.requestTimeout = 0;   // i vetrini grandi possono richiedere minuti
server.listen(PORTA, () => console.log(`Quiz Radiologia on premise pronto su ${PORTA} (${INDIRIZZO}, casi in ${CASI})`));

// ---- lavoro giornaliero (06:00 ora del server): promemoria e backup del database in JSON compresso (ultimi 30)
async function backup(oggi = new Date()) {
  const voci = await magazzino._esporta(), nome = path.join(BACKUP, `quiz-${oggi.toISOString().slice(0, 10)}.json.gz`);
  fs.writeFileSync(nome, gzipSync(JSON.stringify({ data: oggi.toISOString(), voci })));
  const vecchi = fs.readdirSync(BACKUP).filter((x) => /^quiz-\d{4}-\d{2}-\d{2}\.json\.gz$/.test(x)).sort().slice(0, -Number(E.BACKUP_DA_TENERE || 30));
  for (const x of vecchi) fs.rmSync(path.join(BACKUP, x), { force: true });
  return { backup: nome, voci: voci.length };
}
let ultimoGiorno = '';
setInterval(async () => {
  const ora = new Date(), giorno = ora.toISOString().slice(0, 10);
  if (ora.getHours() !== Number(E.ORA_LAVORO ?? 6) || giorno === ultimoGiorno) return;
  ultimoGiorno = giorno;
  try { console.log('backup', await backup(ora)); } catch (e) { console.error('backup', e.message); }
  try { await promemoria({ magazzino, inviaEmail, indirizzo: INDIRIZZO, istanza }); } catch (e) { console.error('promemoria', e.message); }
}, 60 * 1000).unref();
if (E.BACKUP_ORA === '1') backup().then((r) => console.log('backup', r)).catch((e) => console.error('backup', e.message));

for (const sig of ['SIGTERM', 'SIGINT']) process.on(sig, () => { server.close(); pacs?.chiudi(); pool.end().finally(() => process.exit(0)); });
