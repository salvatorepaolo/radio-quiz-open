/* Quiz Radiologia on premise — collegamento al PACS dell'ospedale (DICOMweb), 29/11/2026; WADO-RS per serie, WADO-URI e
   Query/Retrieve DIMSE (C-FIND, C-MOVE, C-GET) 5/12/2026.
   Il server fa solo da tramite, per i docenti autori dei casi: ricerca degli studi e delle serie (QIDO-RS) e recupero delle
   immagini con WADO-RS (una serie intera in una sola risposta multipart, oppure un'immagine alla volta) o, se il PACS non
   offre WADO-RS, con WADO-URI (un'immagine alla volta). Le immagini originali passano in streaming verso il browser del
   docente, dove vengono anonimizzate come in ogni caricamento (lista bianca, OCR, checklist): il server non le salva e non
   le registra. Solo richieste GET su percorsi e parametri ammessi; credenziali del PACS solo sul server (mai nel browser).
   Variabili: PACS_URL (base DICOMweb, es. http://pacs.ospedale.local:8042/dicom-web), PACS_UTENTE e PACS_PASSWORD
   (Basic) oppure PACS_TOKEN (Bearer), PACS_CA (CA interna), PACS_ETICHETTA, PACS_TIMEOUT_MS, PACS_WADO_URI (indirizzo
   WADO-URI facoltativo, es. http://pacs.ospedale.local/wado: stesse credenziali). */
import fs from 'node:fs';
import http from 'node:http';
import https from 'node:https';

const UID = '[0-9]+(?:\\.[0-9]+){1,63}';
const RE_UID = new RegExp(`^${UID}$`);
const PERCORSI = [
  new RegExp(`^/studies$`),                                                  // 0 QIDO studi
  new RegExp(`^/studies/(${UID})/series$`),                                  // 1 QIDO serie di uno studio
  new RegExp(`^/studies/(${UID})/series/(${UID})/instances$`),               // 2 QIDO immagini di una serie
  new RegExp(`^/studies/(${UID})/series/(${UID})/instances/(${UID})$`),      // 3 WADO-RS un'immagine
  new RegExp(`^/studies/(${UID})/series/(${UID})$`),                         // 4 WADO-RS una serie intera
  /^\/wado$/,                                                                // 5 WADO-URI un'immagine (se PACS_WADO_URI)
  /^\/eco$/,                                                                 // 6 C-ECHO verso il PACS (solo DIMSE)
];
const WADO_RS = new Set([3, 4]);
// filtri di ricerca ammessi (QIDO-RS): niente ricerche libere sul nome
const PARAMETRI = new Set(['PatientID', 'AccessionNumber', 'StudyDate', 'ModalitiesInStudy', 'StudyInstanceUID', 'limit', 'offset', 'includefield']);
const CAMPI = new Set(['StudyDescription', 'SeriesDescription', 'NumberOfStudyRelatedSeries', 'NumberOfSeriesRelatedInstances', 'BodyPartExamined', 'Modality', 'SeriesNumber', 'InstanceNumber']);
// WADO-URI: solo l'oggetto DICOM originale di un'immagine indicata dai tre UID (niente JPEG, niente anonimizzazione del PACS)
const PARAMETRI_URI = ['studyUID', 'seriesUID', 'objectUID'];

export function creaPACS(E = process.env) {
  if (!E.PACS_URL && !E.PACS_DIMSE) return null;
  const base = E.PACS_URL ? new URL(E.PACS_URL.replace(/\/+$/, '')) : null;
  if (base && !/^https?:$/.test(base.protocol)) throw new Error('PACS_URL deve essere http(s)://…');
  const dimse = creaDIMSE(E);
  if (!base && (dimse.ricerca === 'dicomweb' || dimse.recupero === 'dicomweb')) throw new Error('senza PACS_URL ricerca e recupero vanno fatti in DIMSE (PACS_RICERCA=dimse, PACS_RECUPERO=move o get)');
  const uri = E.PACS_WADO_URI ? new URL(E.PACS_WADO_URI) : null;
  if (uri && !/^https?:$/.test(uri.protocol)) throw new Error('PACS_WADO_URI deve essere http(s)://…');
  const ca = E.PACS_CA ? [fs.readFileSync(E.PACS_CA)] : undefined;
  const agenti = { 'http:': new http.Agent({ keepAlive: true, maxSockets: 12 }), 'https:': new https.Agent({ keepAlive: true, maxSockets: 12, ...(ca ? { ca } : {}) }) };
  const auth = E.PACS_TOKEN ? `Bearer ${E.PACS_TOKEN}` : E.PACS_UTENTE ? `Basic ${Buffer.from(`${E.PACS_UTENTE}:${E.PACS_PASSWORD || ''}`).toString('base64')}` : '';
  const timeout = Number(E.PACS_TIMEOUT_MS || 60000);
  return {
    etichetta: E.PACS_ETICHETTA || 'PACS dell\'ospedale',
    wadoUri: !!uri,
    dimse,
    chiudi() { dimse?.chiudi(); },
    /** inoltra una richiesta /pacs/… già autorizzata; risponde direttamente su s */
    inoltra(q, s, u, intestazioni = {}) {
      const no = (stato, msg) => { s.writeHead(stato, intestazioni); return s.end(msg); };
      const rel = u.pathname.slice('/pacs'.length);
      const m = PERCORSI.findIndex((re) => re.test(rel));
      if (q.method !== 'GET' || m < 0) return no(400, 'richiesta al PACS non ammessa');
      let dest, accept;
      if (m === 6) {
        if (!dimse) return no(404, 'DIMSE non configurato (PACS_DIMSE)');
        dimse.eco().then((ok) => { s.writeHead(ok ? 200 : 502, { ...intestazioni, 'content-type': 'application/json', 'cache-control': 'no-store' }); s.end(JSON.stringify({ eco: ok, aet: dimse.mioAet, porta: dimse.miaPorta, ricerca: dimse.ricerca, recupero: dimse.recupero })); })
          .catch((e) => { if (!s.headersSent) { s.writeHead(504, intestazioni); s.end(e.message); } });
        return;
      }
      if (m === 5) {
        if (!uri) return no(404, 'WADO-URI non configurato (PACS_WADO_URI)');
        const p = u.searchParams;
        if ([...p.keys()].some((k) => !PARAMETRI_URI.includes(k)) || !PARAMETRI_URI.every((k) => RE_UID.test(p.get(k) || ''))) return no(400, 'WADO-URI: servono solo studyUID, seriesUID e objectUID');
        const par = new URLSearchParams(uri.search);
        par.set('requestType', 'WADO'); for (const k of PARAMETRI_URI) par.set(k, p.get(k)); par.set('contentType', 'application/dicom');
        dest = new URL(uri.pathname + '?' + par, uri); accept = 'application/dicom';
      } else {
        const par = new URLSearchParams();
        for (const [k, v] of u.searchParams) {
          if (WADO_RS.has(m) || !PARAMETRI.has(k) || v.length > (k === 'includefield' ? 300 : 64)) return no(400, `parametro non ammesso: ${k}`);
          if (k === 'includefield' && !v.split(',').every((x) => CAMPI.has(x))) return no(400, 'campo non ammesso');
          if (k === 'limit' && !(+v >= 1 && +v <= 200)) return no(400, 'limit da 1 a 200');
          par.append(k, v);
        }
        if (m === 0 && !['PatientID', 'AccessionNumber', 'StudyInstanceUID'].some((k) => par.get(k))) return no(400, 'serve il codice del paziente, il numero di accettazione o l\'UID dello studio');
        if (dimse && ((m <= 2 && dimse.ricerca === 'dimse') || (WADO_RS.has(m) && dimse.recupero !== 'dicomweb'))) return viaDIMSE(dimse, m, rel, par, s, intestazioni);
        if (!base) return no(404, 'DICOMweb non configurato (PACS_URL)');
        dest = new URL(base.pathname + rel + (par.size ? '?' + par : ''), base);
        accept = WADO_RS.has(m) ? 'multipart/related; type="application/dicom"; transfer-syntax=*' : 'application/dicom+json';
      }
      const mod = dest.protocol === 'https:' ? https : http;
      const r = mod.request(dest, { method: 'GET', agent: agenti[dest.protocol], timeout, headers: { accept, ...(auth ? { authorization: auth } : {}) } }, (pr) => {
        const tipo = pr.headers['content-type'] || '';
        const ok = pr.statusCode >= 200 && pr.statusCode < 300, vuoto = pr.statusCode === 204;
        if (!ok) {
          pr.resume();
          // 404, 406 e 501 passano al browser: dicono «questo modo di recupero non c'è», e il browser prova il successivo
          const stato = [404, 406, 501].includes(pr.statusCode) ? pr.statusCode : 502;
          s.writeHead(stato, intestazioni); return s.end(`PACS: risposta ${pr.statusCode}`);
        }
        s.writeHead(200, { ...intestazioni, 'content-type': vuoto ? 'application/json' : tipo, 'cache-control': 'no-store' });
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

// le richieste /pacs/… fatte con C-FIND, C-MOVE o C-GET: stesse risposte di DICOMweb per il browser
function viaDIMSE(dimse, m, rel, par, s, intestazioni) {
  const [, studio, serie, immagine] = PERCORSI[m].exec(rel) || [];
  const errore = (e) => { if (!s.headersSent) { s.writeHead(/non raggiungibile/.test(e.message) ? 504 : 502, intestazioni); s.end(`PACS: ${e.message}`); } else s.destroy(); };
  if (m <= 2) {
    const filtri = m === 0 ? Object.fromEntries(['PatientID', 'AccessionNumber', 'StudyDate', 'ModalitiesInStudy', 'StudyInstanceUID'].filter((k) => par.get(k)).map((k) => [k, par.get(k)]))
      : m === 1 ? { StudyInstanceUID: studio } : { StudyInstanceUID: studio, SeriesInstanceUID: serie };
    return dimse.cerca(['studi', 'serie', 'immagini'][m], filtri, Math.min(+par.get('limit') || 200, 200)).then((out) => {
      s.writeHead(200, { ...intestazioni, 'content-type': 'application/dicom+json', 'cache-control': 'no-store' }); s.end(JSON.stringify(out));
    }).catch(errore);
  }
  const B = 'radioquiz-' + Math.random().toString(36).slice(2);
  let chiuso = false; s.on('close', () => { chiuso = true; });
  const testa = () => { if (!s.headersSent) s.writeHead(200, { ...intestazioni, 'content-type': `multipart/related; type="application/dicom"; boundary=${B}`, 'cache-control': 'no-store' }); };
  return dimse.recupera({ studio, serie, immagine }, (b) => {
    if (chiuso) return; testa();
    s.write(`--${B}\r\nContent-Type: application/dicom\r\n\r\n`); s.write(b); s.write('\r\n');
  }).then((n) => {
    if (chiuso) return;
    if (!n) { s.writeHead(404, intestazioni); return s.end('PACS: nessuna immagine ricevuta'); }
    s.end(`--${B}--\r\n`);
  }).catch(errore);
}

/* ---------------------------------------------------------------------------------------------------------------
   DIMSE (5/12/2026): ricerca C-FIND e recupero C-MOVE o C-GET, per i PACS che non parlano DICOMweb o quando l'ospedale
   preferisce il Query/Retrieve classico. Il browser non cambia: il server risponde agli stessi indirizzi /pacs/… con lo
   stesso formato (DICOM JSON per le ricerche, multipart/related per le immagini).
   - C-FIND: modello Study Root, livelli STUDY, SERIES e IMAGE; solo i filtri ammessi, mai il nome del paziente; nella
     risposta solo i campi della lista bianca.
   - C-MOVE: il PACS manda le immagini con C-STORE al nostro nodo DICOM (QUIZ_AET sulla porta QUIZ_PORTA_DICOM, da
     registrare sul PACS). Il nodo accetta solo associazioni dal PACS (AE e indirizzo) e solo le immagini di un recupero
     in corso; le immagini restano in memoria e passano subito al browser, mai sul disco.
   - C-GET: le immagini arrivano sulla stessa associazione; nessuna porta da aprire.
   Variabili: PACS_DIMSE (host:porta del PACS), PACS_AET, QUIZ_AET (RADIOQUIZ), QUIZ_PORTA_DICOM (11112),
   PACS_AET_INVIO (AE con cui il PACS invia, se diverso da PACS_AET), PACS_IP_INVIO (facoltativo), PACS_RICERCA (dicomweb | dimse),
   PACS_RECUPERO (dicomweb | move | get). Predefiniti: DICOMweb se c'è PACS_URL, altrimenti C-FIND e C-MOVE.
   --------------------------------------------------------------------------------------------------------------- */
const TAG_STUDIO = { StudyInstanceUID: '0020000D', StudyDate: '00080020', StudyDescription: '00081030', ModalitiesInStudy: '00080061', NumberOfStudyRelatedSeries: '00201206', AccessionNumber: '00080050' };
const TAG_SERIE = { SeriesInstanceUID: '0020000E', SeriesNumber: '00200011', Modality: '00080060', SeriesDescription: '0008103E', NumberOfSeriesRelatedInstances: '00201209', BodyPartExamined: '00180015' };
const TAG_IMMAGINE = { SOPInstanceUID: '00080018', InstanceNumber: '00200013' };
const VR = { StudyInstanceUID: 'UI', StudyDate: 'DA', StudyDescription: 'LO', ModalitiesInStudy: 'CS', NumberOfStudyRelatedSeries: 'IS', AccessionNumber: 'SH',
  SeriesInstanceUID: 'UI', SeriesNumber: 'IS', Modality: 'CS', SeriesDescription: 'LO', NumberOfSeriesRelatedInstances: 'IS', BodyPartExamined: 'CS', SOPInstanceUID: 'UI', InstanceNumber: 'IS' };
// solo i campi chiesti, in DICOM JSON: niente nome, data di nascita o altro che il PACS aggiunga di suo
function inJson(el, campi) {
  const o = {};
  for (const [nome, tag] of Object.entries(campi)) {
    const v = el[nome]; if (v == null || v === '') continue;
    const valori = (Array.isArray(v) ? v : String(v).split('\\')).filter((x) => x !== '' && x != null).map((x) => (VR[nome] === 'IS' ? Number(x) : String(x)));
    if (valori.length) o[tag] = { vr: VR[nome], Value: valori };
  }
  return o;
}
const nodo = (s) => { const m = /^\[?([^\]]+?)\]?:(\d{1,5})$/.exec(String(s || '').trim()); if (!m) throw new Error('PACS_DIMSE deve essere host:porta (es. pacs.ospedale.local:104)'); return { host: m[1], porta: +m[2] }; };
const AE = (x, nome) => { const v = String(x || '').trim(); if (!/^[\x20-\x7e]{1,16}$/.test(v) || /\\/.test(v)) throw new Error(`${nome}: AE title da 1 a 16 caratteri`); return v; };

export function creaDIMSE(E = process.env) {
  if (!E.PACS_DIMSE) return null;
  const { host, porta } = nodo(E.PACS_DIMSE);
  const pacsAet = AE(E.PACS_AET, 'PACS_AET'), mioAet = AE(E.QUIZ_AET || 'RADIOQUIZ', 'QUIZ_AET'), invioAet = AE(E.PACS_AET_INVIO || pacsAet, 'PACS_AET_INVIO');
  const miaPorta = Number(E.QUIZ_PORTA_DICOM || 11112), timeout = Number(E.PACS_TIMEOUT_MS || 60000);
  let lib = null, dcmjs = null, scp = null;
  // facoltativo: indirizzi IP da cui il PACS invia (con Docker l'IP visto può essere quello della rete di Docker)
  const indirizziPACS = E.PACS_IP_INVIO ? new Set(E.PACS_IP_INVIO.split(/[\s,]+/).filter(Boolean)) : null;
  const carica = async () => {
    if (!lib) { const m = await import('dcmjs-dimse'); lib = m.default || m; lib.log.setLevel(E.PACS_LOG_DIMSE || 'error'); const d = await import('dcmjs'); dcmjs = d.default || d; dcmjs.log?.setLevel?.('error'); }
    return lib;
  };
  const opzioni = { connectTimeout: Math.min(timeout, 15000), associationTimeout: timeout, pduTimeout: timeout };
  // un'associazione con una richiesta; risolve con { risposte, immagini (C-GET) }
  async function chiedi(richiesta, { suImmagine } = {}) {
    const L = await carica();
    return new Promise((ok, ko) => {
      const c = new L.Client(), risposte = [];
      let fatto = false; const fine = (e) => { if (fatto) return; fatto = true; e ? ko(e) : ok(risposte); };
      richiesta.on('response', (r) => { risposte.push(r); });
      if (suImmagine) c.on('cStoreRequest', (q, cb) => { const r = L.responses.CStoreResponse.fromRequest(q); try { suImmagine(q.getDataset()); r.setStatus(L.constants.Status.Success); } catch { r.setStatus(0xA700); } cb(r); });
      c.on('networkError', (e) => fine(new Error(`PACS DIMSE non raggiungibile: ${e.message}`)));
      c.on('associationRejected', (r) => fine(new Error(`il PACS ha rifiutato l'associazione (AE ${mioAet} → ${pacsAet}): ${r?.reason ?? ''}`)));
      c.on('closed', () => fine());
      c.addRequest(richiesta);
      c.send(host, porta, mioAet, pacsAet, opzioni);
    });
  }
  const stato = (r) => r.getStatus();
  const esitoFinale = (risposte) => risposte.at(-1);
  // file DICOM Part 10 in memoria dal dataset ricevuto, nella sua sintassi di trasferimento (nessuna ricompressione)
  function part10(ds) {
    const { DicomDict, DicomMetaDictionary } = dcmjs.data, el = ds.getElements();
    const meta = { FileMetaInformationVersion: new Uint8Array([0, 1]).buffer, MediaStorageSOPClassUID: el.SOPClassUID, MediaStorageSOPInstanceUID: el.SOPInstanceUID,
      TransferSyntaxUID: ds.getTransferSyntaxUid(), ImplementationClassUID: lib.Implementation.getImplementationClassUid(), ImplementationVersionName: 'RADIOQUIZ' };
    const dict = new DicomDict(DicomMetaDictionary.denaturalizeDataset(meta));
    dict.dict = DicomMetaDictionary.denaturalizeDataset(el);
    return Buffer.from(dict.write());
  }

  // ---- C-MOVE: recuperi in corso, per chiave studio|serie[|immagine]; il nodo DICOM consegna lì le immagini
  const attesi = new Map();
  async function avviaNodo() {
    const L = await carica();
    const { PresentationContextResult: PCR, RejectResult, RejectSource, RejectReason, SopClass, Status, TransferSyntax } = L.constants;
    const PREFERITE = [TransferSyntax.ExplicitVRLittleEndian, TransferSyntax.ImplicitVRLittleEndian];
    class Nodo extends L.Scp {
      associationRequested(a) {
        const ip = String(this.socket?.remoteAddress || '').replace(/^::ffff:/, '');
        if (a.getCalledAeTitle().trim() !== mioAet) return this.sendAssociationReject(RejectResult.Permanent, RejectSource.ServiceUser, RejectReason.CalledAeNotRecognized);
        if (a.getCallingAeTitle().trim() !== invioAet || (indirizziPACS && !indirizziPACS.has(ip)))
          return this.sendAssociationReject(RejectResult.Permanent, RejectSource.ServiceUser, RejectReason.CallingAeNotRecognized);
        for (const c of a.getPresentationContexts()) {
          const ctx = a.getPresentationContext(c.id), ts = ctx.getTransferSyntaxUids();
          if (ctx.getAbstractSyntaxUid() === SopClass.Verification || /^1\.2\.840\.10008\.5\.1\.4\./.test(ctx.getAbstractSyntaxUid())) {
            const scelta = PREFERITE.find((x) => ts.includes(x)) || ts[0];   // si tiene la compressione del PACS se non offre altro
            ctx.setResult(PCR.Accept, scelta);
          } else ctx.setResult(PCR.RejectAbstractSyntaxNotSupported);
        }
        this.sendAssociationAccept();
      }
      cEchoRequest(q, cb) { const r = L.responses.CEchoResponse.fromRequest(q); r.setStatus(Status.Success); cb(r); }
      cStoreRequest(q, cb) {
        const r = L.responses.CStoreResponse.fromRequest(q), ds = q.getDataset(), el = ds?.getElements() || {};
        const chiavi = [`${el.StudyInstanceUID}|${el.SeriesInstanceUID}|${el.SOPInstanceUID}`, `${el.StudyInstanceUID}|${el.SeriesInstanceUID}`];
        const k = chiavi.find((x) => attesi.has(x));
        if (!k) { r.setStatus(0xA700); return cb(r); }   // nessun recupero in corso per questa immagine: rifiutata, non tenuta
        try { const b = part10(ds); for (const f of attesi.get(k)) f(b); r.setStatus(Status.Success); } catch { r.setStatus(0xC000); }
        cb(r);
      }
      associationReleaseRequested() { this.sendAssociationReleaseResponse(); }
    }
    scp = new L.Server(Nodo);
    scp.on('networkError', (e) => console.error('nodo DICOM:', e.message));
    scp.listen(miaPorta, opzioni);
    console.log(`nodo DICOM ${mioAet} in ascolto sulla porta ${miaPorta} (C-MOVE dal PACS ${invioAet})`);
  }

  const recupero = E.PACS_RECUPERO || (E.PACS_URL ? 'dicomweb' : 'move');
  if (!['dicomweb', 'move', 'get'].includes(recupero)) throw new Error('PACS_RECUPERO: dicomweb, move oppure get');
  const ricerca = E.PACS_RICERCA || (E.PACS_URL ? 'dicomweb' : 'dimse');
  if (!['dicomweb', 'dimse'].includes(ricerca)) throw new Error('PACS_RICERCA: dicomweb oppure dimse');
  const pronto = recupero === 'move' ? avviaNodo() : Promise.resolve();
  pronto.catch((e) => console.error('nodo DICOM non avviato:', e.message));

  return {
    ricerca, recupero, mioAet, miaPorta,
    pronto,
    chiudi() { scp?.close(); },
    /** C-ECHO verso il PACS (verifica dell'installazione) */
    async eco() { const L = await carica(); const r = esitoFinale(await chiedi(new L.requests.CEchoRequest())); return r && stato(r) === L.constants.Status.Success; },
    /** C-FIND: livello 'studi' | 'serie' | 'immagini'; filtri già controllati; risposta in DICOM JSON con i soli campi ammessi */
    async cerca(livello, filtri, limite = 200) {
      const L = await carica();
      // chiavi scritte qui, non quelle predefinite della libreria (che chiedono anche nome, sesso e data di nascita)
      const vuoti = (campi) => Object.fromEntries(Object.keys(campi).map((k) => [k, '']));
      const chiavi = livello === 'studi' ? { ...vuoti(TAG_STUDIO), QueryRetrieveLevel: 'STUDY' }
        : livello === 'serie' ? { ...vuoti(TAG_SERIE), StudyInstanceUID: '', QueryRetrieveLevel: 'SERIES' }
          : { ...vuoti(TAG_IMMAGINE), StudyInstanceUID: '', SeriesInstanceUID: '', QueryRetrieveLevel: 'IMAGE' };
      const richiesta = new L.requests.CFindRequest();
      richiesta.setDataset(new L.Dataset({ ...chiavi, ...filtri }));
      const risposte = await chiedi(richiesta), fine = esitoFinale(risposte);
      if (!fine || ![L.constants.Status.Success, L.constants.Status.Pending].includes(stato(fine))) throw new Error(`C-FIND: stato ${fine ? '0x' + stato(fine).toString(16) : 'nessuna risposta'}`);
      const campi = livello === 'studi' ? TAG_STUDIO : livello === 'serie' ? { ...TAG_SERIE } : TAG_IMMAGINE;
      const out = risposte.filter((r) => stato(r) === L.constants.Status.Pending && r.hasDataset()).map((r) => inJson(r.getDataset().getElements(), campi));
      if (livello === 'immagini') out.sort((a, b) => (a['00200013']?.Value?.[0] || 0) - (b['00200013']?.Value?.[0] || 0));
      return out.slice(0, limite);
    },
    /** C-MOVE o C-GET di una serie (o di un'immagine): ogni immagine va a suImmagine(buffer Part 10) appena arriva */
    async recupera({ studio, serie, immagine }, suImmagine) {
      const L = await carica(), { CMoveRequest: M, CGetRequest: G } = L.requests, { Status } = L.constants;
      let n = 0; const una = (b) => { n++; suImmagine(b); };
      let risposte;
      if (recupero === 'get') {
        const q = immagine ? G.createImageGetRequest(studio, serie, immagine) : G.createSeriesGetRequest(studio, serie);
        risposte = await chiedi(q, { suImmagine: (ds) => una(part10(ds)) });
      } else {
        await pronto;
        const k = immagine ? `${studio}|${serie}|${immagine}` : `${studio}|${serie}`;
        if (!attesi.has(k)) attesi.set(k, new Set());
        attesi.get(k).add(una);
        try { risposte = await chiedi(immagine ? M.createImageMoveRequest(mioAet, studio, serie, immagine) : M.createSeriesMoveRequest(mioAet, studio, serie)); }
        finally { const s = attesi.get(k); s?.delete(una); if (!s?.size) attesi.delete(k); }
      }
      const fine = esitoFinale(risposte), st = fine ? stato(fine) : -1;
      if (st === 0xA801) throw new Error(`il PACS non conosce la destinazione ${mioAet}: va registrata sul PACS (AE ${mioAet}, porta ${miaPorta})`);
      if (st !== Status.Success && st !== 0xB000 && !(n && st === Status.Pending)) throw new Error(`${recupero === 'get' ? 'C-GET' : 'C-MOVE'}: stato 0x${st.toString(16)}${fine?.getErrorComment?.() ? ' ' + fine.getErrorComment() : ''}`);
      return n;
    },
  };
}
