// PACS DICOMweb finto per i test (QIDO-RS, WADO-RS per immagine e per serie, WADO-URI, come Orthanc/dcm4chee): uno studio di un paziente INVENTATO con due
// serie TC e una serie SR, accesso con Basic auth. Registra le richieste per controllare che cosa il server inoltra.
import http from 'node:http';
import { dicomFinto, PAZIENTE_FINTO } from '../../cloud/test/aiuti/dicom-finto.mjs';
export const STUDIO = '1.2.826.0.1.3680043.99.1', SERIE = ['1.2.826.0.1.3680043.99.1.1', '1.2.826.0.1.3680043.99.1.2', '1.2.826.0.1.3680043.99.1.9'];
export const PAZIENTE = PAZIENTE_FINTO['00100020'][1];   // codice inventato
export const UTENTE = 'quiz', PASSWORD = 'pw-del-pacs-finto';
const istanze = (s) => (s === SERIE[2] ? [`${s}.1`] : [1, 2, 3].map((k) => `${s}.${k}`));
const dicom = (s, i, k) => Buffer.from(dicomFinto({ ...PAZIENTE_FINTO, '0020000d': ['UI', STUDIO], '0020000e': ['UI', s], '00080018': ['UI', i],
  '00200011': ['IS', String(SERIE.indexOf(s) + 1)], '00200013': ['IS', String(k)], '00200032': ['DS', `-100\\-100\\${-50 + k * 2}`], '00201041': ['DS', String(-50 + k * 2)],
  '0008103e': ['LO', SERIE.indexOf(s) ? 'TORACE MDC' : 'TORACE BASALE'] }));
const S = (vr, x) => ({ vr, Value: [x] });
// opzioni: senzaSerie (WADO-RS della serie intera → 406), senzaWadoRs (ogni WADO-RS → 404: resta solo WADO-URI su /wado)
export function avviaPACSFinto({ senzaSerie = false, senzaWadoRs = false } = {}) {
  const registro = [];
  const srv = http.createServer((q, r) => {
    const u = new URL(q.url, 'http://x'); registro.push({ metodo: q.method, percorso: u.pathname, query: Object.fromEntries(u.searchParams), auth: q.headers.authorization || '', accept: q.headers.accept || '' });
    if (q.headers.authorization !== 'Basic ' + Buffer.from(`${UTENTE}:${PASSWORD}`).toString('base64')) { r.writeHead(401); return r.end(); }
    const p = u.pathname.replace(/^\/dicom-web/, '');
    const j = (x) => { r.writeHead(200, { 'content-type': 'application/dicom+json' }); r.end(JSON.stringify(x)); };
    if (p === '/studies') {
      if (u.searchParams.get('PatientID') !== PAZIENTE && u.searchParams.get('AccessionNumber') !== 'ACC9988776') { r.writeHead(204); return r.end(); }
      return j([{ '0020000D': S('UI', STUDIO), '00080020': S('DA', '20240311'), '00081030': S('LO', 'TC TORACE'), '00080061': { vr: 'CS', Value: ['CT', 'SR'] },
        '00201206': S('IS', 3), '00100010': { vr: 'PN', Value: [{ Alphabetic: 'ROSSIGNOLI^MARCELLO' }] }, '00080050': S('SH', 'ACC9988776') }]);
    }
    let m = new RegExp(`^/studies/${STUDIO}/series$`).exec(p);
    if (m) return j(SERIE.map((s, i) => ({ '0020000E': S('UI', s), '00200011': S('IS', i + 1), '00080060': S('CS', i === 2 ? 'SR' : 'CT'), '0008103E': S('LO', ['TORACE BASALE', 'TORACE MDC', 'REFERTO'][i]), '00201209': S('IS', istanze(s).length) })));
    m = /^\/studies\/[\d.]+\/series\/([\d.]+)\/instances$/.exec(p);
    if (m) return j(istanze(m[1]).map((i) => ({ '00080018': S('UI', i) })));
    const parte = (s, i) => { const k = +i.split('.').pop(); return dicom(s, i, k); };
    m = /^\/studies\/[\d.]+\/series\/([\d.]+)$/.exec(p);
    if (m) {   // WADO-RS di una serie intera: tutte le immagini in una risposta, spedita a pezzi piccoli per provare la lettura a flusso
      if (senzaSerie || senzaWadoRs) { r.writeHead(senzaWadoRs ? 404 : 406); return r.end(); }
      const b = 'confine-serie';
      const corpo = Buffer.concat([Buffer.from('preambolo\r\n'), ...istanze(m[1]).flatMap((i) => [Buffer.from(`--${b}\r\nContent-Type: application/dicom\r\n\r\n`), parte(m[1], i), Buffer.from('\r\n')]), Buffer.from(`--${b}--\r\n`)]);
      r.writeHead(200, { 'content-type': `multipart/related; type="application/dicom"; boundary="${b}"` });
      let o = 0; const giro = () => { if (o >= corpo.length) return r.end(); r.write(corpo.subarray(o, o += 777)); setImmediate(giro); }; return giro();
    }
    if (p === '/wado' || u.pathname === '/wado') {   // WADO-URI
      const q2 = u.searchParams;
      if (q2.get('requestType') !== 'WADO' || q2.get('contentType') !== 'application/dicom') { r.writeHead(400); return r.end(); }
      r.writeHead(200, { 'content-type': 'application/dicom' }); return r.end(parte(q2.get('seriesUID'), q2.get('objectUID')));
    }
    m = /^\/studies\/[\d.]+\/series\/([\d.]+)\/instances\/([\d.]+)$/.exec(p);
    if (m && senzaWadoRs) { r.writeHead(404); return r.end(); }
    if (m) {
      const k = +m[2].split('.').pop(), corpo = dicom(m[1], m[2], k), b = 'confine' + k;
      r.writeHead(200, { 'content-type': `multipart/related; type="application/dicom"; boundary=${b}` });
      return r.end(Buffer.concat([Buffer.from(`--${b}\r\nContent-Type: application/dicom\r\n\r\n`), corpo, Buffer.from(`\r\n--${b}--\r\n`)]));
    }
    r.writeHead(404); r.end();
  });
  return new Promise((ok) => srv.listen(0, '127.0.0.1', () => ok({ url: `http://127.0.0.1:${srv.address().port}/dicom-web`, uri: `http://127.0.0.1:${srv.address().port}/wado`, registro, chiudi: () => srv.close() })));
}
