/* Quiz Radiologia on premise — collegamento al PACS dell'ospedale (DICOMweb), 29/11/2026.
   Il server fa solo da tramite, per i docenti autori dei casi: ricerca degli studi e delle serie (QIDO-RS) e recupero delle
   singole immagini (WADO-RS). Le immagini originali passano in streaming verso il browser del docente, dove vengono
   anonimizzate come in ogni caricamento (lista bianca, OCR, checklist): il server non le salva e non le registra.
   Solo richieste GET su percorsi e parametri ammessi; credenziali del PACS solo sul server (mai nel browser).
   Variabili: PACS_URL (base DICOMweb, es. http://pacs.ospedale.local:8042/dicom-web), PACS_UTENTE e PACS_PASSWORD
   (Basic) oppure PACS_TOKEN (Bearer), PACS_CA (CA interna), PACS_ETICHETTA, PACS_TIMEOUT_MS. */
import fs from 'node:fs';
import http from 'node:http';
import https from 'node:https';

const UID = '[0-9]+(?:\\.[0-9]+){1,63}';
const PERCORSI = [
  new RegExp(`^/studies$`),                                                  // QIDO studi
  new RegExp(`^/studies/(${UID})/series$`),                                  // QIDO serie di uno studio
  new RegExp(`^/studies/(${UID})/series/(${UID})/instances$`),               // QIDO immagini di una serie
  new RegExp(`^/studies/(${UID})/series/(${UID})/instances/(${UID})$`),      // WADO-RS un'immagine
];
// filtri di ricerca ammessi (QIDO-RS): niente ricerche libere sul nome
const PARAMETRI = new Set(['PatientID', 'AccessionNumber', 'StudyDate', 'ModalitiesInStudy', 'StudyInstanceUID', 'limit', 'offset', 'includefield']);
const CAMPI = new Set(['StudyDescription', 'SeriesDescription', 'NumberOfStudyRelatedSeries', 'NumberOfSeriesRelatedInstances', 'BodyPartExamined', 'Modality', 'SeriesNumber', 'InstanceNumber']);

export function creaPACS(E = process.env) {
  if (!E.PACS_URL) return null;
  const base = new URL(E.PACS_URL.replace(/\/+$/, ''));
  if (!/^https?:$/.test(base.protocol)) throw new Error('PACS_URL deve essere http(s)://…');
  const mod = base.protocol === 'https:' ? https : http;
  const agent = new mod.Agent({ keepAlive: true, maxSockets: 12, ...(E.PACS_CA ? { ca: [fs.readFileSync(E.PACS_CA)] } : {}) });
  const auth = E.PACS_TOKEN ? `Bearer ${E.PACS_TOKEN}` : E.PACS_UTENTE ? `Basic ${Buffer.from(`${E.PACS_UTENTE}:${E.PACS_PASSWORD || ''}`).toString('base64')}` : '';
  const timeout = Number(E.PACS_TIMEOUT_MS || 60000);
  return {
    etichetta: E.PACS_ETICHETTA || 'PACS dell\'ospedale',
    /** inoltra una richiesta /pacs/… già autorizzata; risponde direttamente su s */
    inoltra(q, s, u, intestazioni = {}) {
      const rel = u.pathname.slice('/pacs'.length);
      const m = PERCORSI.findIndex((re) => re.test(rel));
      if (q.method !== 'GET' || m < 0) { s.writeHead(400, intestazioni); return s.end('richiesta al PACS non ammessa'); }
      const par = new URLSearchParams();
      for (const [k, v] of u.searchParams) {
        if (!PARAMETRI.has(k) || v.length > (k === 'includefield' ? 300 : 64)) { s.writeHead(400, intestazioni); return s.end(`parametro non ammesso: ${k}`); }
        if (k === 'includefield' && !v.split(',').every((x) => CAMPI.has(x))) { s.writeHead(400, intestazioni); return s.end('campo non ammesso'); }
        if (k === 'limit' && !(+v >= 1 && +v <= 200)) { s.writeHead(400, intestazioni); return s.end('limit da 1 a 200'); }
        par.append(k, v);
      }
      if (m === 0 && !['PatientID', 'AccessionNumber', 'StudyInstanceUID'].some((k) => par.get(k))) { s.writeHead(400, intestazioni); return s.end('serve il codice del paziente, il numero di accettazione o l\'UID dello studio'); }
      const wado = m === 3;
      const dest = new URL(base.pathname + rel + (par.size ? '?' + par : ''), base);
      const r = mod.request(dest, { method: 'GET', agent, timeout, headers: {
        accept: wado ? 'multipart/related; type="application/dicom"; transfer-syntax=*' : 'application/dicom+json', ...(auth ? { authorization: auth } : {}) } }, (pr) => {
        const tipo = pr.headers['content-type'] || '';
        const ok = pr.statusCode >= 200 && pr.statusCode < 300, vuoto = pr.statusCode === 204;
        if (!ok) { pr.resume(); s.writeHead(pr.statusCode === 404 ? 404 : 502, intestazioni); return s.end(`PACS: risposta ${pr.statusCode}`); }
        s.writeHead(vuoto ? 200 : 200, { ...intestazioni, 'content-type': vuoto ? 'application/json' : tipo, 'cache-control': 'no-store' });
        if (vuoto) { pr.resume(); return s.end('[]'); }
        pr.pipe(s);
      });
      r.on('timeout', () => r.destroy(new Error('il PACS non risponde')));
      r.on('error', (e) => { if (!s.headersSent) { s.writeHead(504, intestazioni); s.end(`PACS non raggiungibile: ${e.message}`); } else s.destroy(); });
      s.on('close', () => { if (!s.writableFinished) r.destroy(); });   // il docente ha chiuso la pagina: si smette di scaricare
      r.end();
    },
  };
}
