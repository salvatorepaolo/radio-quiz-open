// PACS DIMSE finto per i test (5/12/2026): C-ECHO, C-FIND (STUDY, SERIES, IMAGE), C-MOVE (manda le immagini con C-STORE
// alla destinazione chiesta, se la conosce) e C-GET, con lo stesso studio inventato del PACS DICOMweb finto.
// Registra le richieste (AE, livello, chiavi) per controllare che cosa il server chiede.
import { createRequire } from 'node:module';
import { STUDIO, SERIE, PAZIENTE } from './pacs-finto.mjs';
import { dicomFinto, PAZIENTE_FINTO } from '../../cloud/test/aiuti/dicom-finto.mjs';
const require = createRequire(import.meta.url);
const L = require('dcmjs-dimse'), dcmjs = require('dcmjs');
L.log.setLevel('error'); dcmjs.log?.setLevel?.('error');
const { Server, Scp, Client, Dataset } = L, { Status, PresentationContextResult: PCR, RejectResult, RejectSource, RejectReason } = L.constants;
const { CEchoResponse, CFindResponse, CMoveResponse, CGetResponse } = L.responses, { CStoreRequest } = L.requests;
export const AET_PACS = 'PACSFINTO';
const istanze = (s) => (s === SERIE[2] ? [`${s}.1`] : [1, 2, 3].map((k) => `${s}.${k}`));
function dataset(s, i) {
  const k = +i.split('.').pop();
  const buf = dicomFinto({ ...PAZIENTE_FINTO, '0020000d': ['UI', STUDIO], '0020000e': ['UI', s], '00080018': ['UI', i], '00200011': ['IS', String(SERIE.indexOf(s) + 1)],
    '00200013': ['IS', String(k)], '00200032': ['DS', `-100\\-100\\${-50 + k * 2}`], '00201041': ['DS', String(-50 + k * 2)], '0008103e': ['LO', SERIE.indexOf(s) ? 'TORACE MDC' : 'TORACE BASALE'] });
  const f = dcmjs.data.DicomMessage.readFile(buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength));
  return new Dataset(dcmjs.data.DicomMetaDictionary.naturalizeDataset(f.dict), f.meta['00020010'].Value[0]);
}
// destinazioni conosciute per il C-MOVE: { AE: { host, porta } }
export function avviaPACSDimse({ porta, destinazioni = {} }) {
  const registro = [];
  class P extends Scp {
    associationRequested(a) {
      registro.push({ tipo: 'associazione', da: a.getCallingAeTitle(), a: a.getCalledAeTitle() });
      if (a.getCalledAeTitle().trim() !== AET_PACS) return this.sendAssociationReject(RejectResult.Permanent, RejectSource.ServiceUser, RejectReason.CalledAeNotRecognized);
      for (const c of a.getPresentationContexts()) { const ctx = a.getPresentationContext(c.id); ctx.setResult(PCR.Accept, ctx.getTransferSyntaxUids()[0]); }
      this.sendAssociationAccept();
    }
    cEchoRequest(q, cb) { registro.push({ tipo: 'echo' }); const r = CEchoResponse.fromRequest(q); r.setStatus(Status.Success); cb(r); }
    cFindRequest(q, cb) {
      const d = q.getDataset().getElements(); registro.push({ tipo: 'find', livello: d.QueryRetrieveLevel, chiavi: d });
      const fine = CFindResponse.fromRequest(q); fine.setStatus(Status.Success);
      const pend = (el) => { const r = CFindResponse.fromRequest(q); r.setDataset(new Dataset(el)); r.setStatus(Status.Pending); return r; };
      let out = [];
      if (d.QueryRetrieveLevel === 'STUDY' && (d.PatientID === PAZIENTE || d.AccessionNumber === 'ACC9988776'))
        out = [pend({ QueryRetrieveLevel: 'STUDY', StudyInstanceUID: STUDIO, StudyDate: '20240311', StudyDescription: 'TC TORACE', ModalitiesInStudy: ['CT', 'SR'], NumberOfStudyRelatedSeries: '3',
          AccessionNumber: 'ACC9988776', PatientName: 'ROSSIGNOLI^MARCELLO', PatientBirthDate: '19800101' })];
      if (d.QueryRetrieveLevel === 'SERIES' && d.StudyInstanceUID === STUDIO)
        out = SERIE.map((s, i) => pend({ QueryRetrieveLevel: 'SERIES', StudyInstanceUID: STUDIO, SeriesInstanceUID: s, SeriesNumber: String(i + 1), Modality: i === 2 ? 'SR' : 'CT',
          SeriesDescription: ['TORACE BASALE', 'TORACE MDC', 'REFERTO'][i], NumberOfSeriesRelatedInstances: String(istanze(s).length), PatientName: 'ROSSIGNOLI^MARCELLO' }));
      if (d.QueryRetrieveLevel === 'IMAGE' && SERIE.includes(d.SeriesInstanceUID))
        out = istanze(d.SeriesInstanceUID).reverse().map((i) => pend({ QueryRetrieveLevel: 'IMAGE', SOPInstanceUID: i, InstanceNumber: i.split('.').pop() }));
      cb([...out, fine]);
    }
    cMoveRequest(q, cb) {
      const d = q.getDataset().getElements(), dest = String(q.getCommandDataset().getElement('MoveDestination') || '').trim();
      registro.push({ tipo: 'move', livello: d.QueryRetrieveLevel, destinazione: dest, chiavi: d });
      const fine = CMoveResponse.fromRequest(q);
      if (!destinazioni[dest]) { fine.setStatus(0xA801); return cb([fine]); }
      const ids = d.QueryRetrieveLevel === 'IMAGE' ? [d.SOPInstanceUID] : istanze(d.SeriesInstanceUID);
      const c = new Client(); let fatte = 0, fallite = 0;
      for (const i of ids) { const r = new CStoreRequest(dataset(d.SeriesInstanceUID, i)); r.on('response', (x) => (x.getStatus() === Status.Success ? fatte++ : fallite++)); c.addRequest(r); }
      c.on('closed', () => { fine.setStatus(fallite ? 0xB000 : Status.Success); fine.setCompleted(fatte); fine.setFailures(fallite); fine.setRemaining(0); cb([fine]); });
      c.on('networkError', () => { fine.setStatus(0xA702); cb([fine]); });
      c.send(destinazioni[dest].host, destinazioni[dest].porta, AET_PACS, dest);
    }
    cGetRequest(q, cb) {
      const d = q.getDataset().getElements(); registro.push({ tipo: 'get', livello: d.QueryRetrieveLevel, chiavi: d });
      const ids = d.QueryRetrieveLevel === 'IMAGE' ? [d.SOPInstanceUID] : istanze(d.SeriesInstanceUID);
      const fine = CGetResponse.fromRequest(q); fine.setStatus(Status.Success); fine.setCompleted(ids.length); fine.setRemaining(0); fine.setFailures(0);
      cb([...ids.map((i) => new CStoreRequest(dataset(d.SeriesInstanceUID, i))), fine]);
    }
    associationReleaseRequested() { this.sendAssociationReleaseResponse(); }
  }
  const srv = new Server(P); srv.on('networkError', () => {});
  srv.listen(porta);
  // invio a un nodo qualsiasi (per provare che il nostro nodo rifiuta chi non è il PACS)
  const invia = (host, p, daAet, aAet, s, i) => new Promise((ok) => {
    const c = new Client(), r = new CStoreRequest(dataset(s, i)); let st = null;
    r.on('response', (x) => { st = x.getStatus(); }); c.addRequest(r);
    c.on('associationRejected', () => ok('rifiutata')); c.on('networkError', () => ok('errore')); c.on('closed', () => ok(st));
    c.send(host, p, daAet, aAet);
  });
  return { registro, invia, chiudi: () => srv.close() };
}
