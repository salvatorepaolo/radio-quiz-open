/* ============================================================
   Importazione dal PACS dell'ospedale (solo installazioni on premise con PACS_URL), 29/11/2026.
   Il browser del docente chiede al server della piattaforma (/pacs/…, che fa da tramite DICOMweb con le credenziali del
   PACS) gli studi di un paziente, le serie e le immagini; le immagini arrivano ORIGINALI solo qui e diventano File, da
   passare allo stesso caricamento guidato dei file dal disco: anonimizzazione con lista bianca, OCR, checklist,
   controllo prima della pubblicazione. Nulla di quanto letto (nomi, codici) viene salvato.
   ============================================================ */
const BASE = '/pacs';
const v = (o, tag) => { const x = o?.[tag]?.Value?.[0]; return x == null ? '' : typeof x === 'object' ? (x.Alphabetic || '') : String(x); };
async function json(url) {
  const r = await fetch(url, { credentials: 'same-origin', headers: { accept: 'application/dicom+json' } });
  if (!r.ok) throw new Error((await r.text().catch(() => '')) || `PACS: errore ${r.status}`);
  const t = await r.text(); return t.trim() ? JSON.parse(t) : [];
}
const dataIt = (d) => (/^\d{8}$/.test(d) ? `${d.slice(6, 8)}/${d.slice(4, 6)}/${d.slice(0, 4)}` : d);

/** studi: { codice paziente | numero di accettazione, dal, al (AAAA-MM-GG), metodica } */
export async function cercaStudi({ paziente = '', accettazione = '', dal = '', al = '', metodica = '' }) {
  const p = new URLSearchParams();
  if (paziente.trim()) p.set('PatientID', paziente.trim());
  if (accettazione.trim()) p.set('AccessionNumber', accettazione.trim());
  if (!p.size) throw new Error('Scrivi il codice del paziente o il numero di accettazione.');
  const d = (x) => x.replaceAll('-', '');
  if (dal || al) p.set('StudyDate', `${d(dal)}-${d(al)}`);
  if (metodica) p.set('ModalitiesInStudy', metodica);
  p.set('includefield', 'StudyDescription,NumberOfStudyRelatedSeries'); p.set('limit', '50');
  return (await json(`${BASE}/studies?${p}`)).map((s) => ({ uid: v(s, '0020000D'), data: dataIt(v(s, '00080020')), descrizione: v(s, '00081030'),
    metodiche: (s['00080061']?.Value || []).join(', '), serie: +v(s, '00201206') || null, accettazione: v(s, '00080050') }))
    .filter((s) => s.uid).sort((a, b) => b.data.split('/').reverse().join('').localeCompare(a.data.split('/').reverse().join('')));
}
export async function elencoSerie(studio) {
  return (await json(`${BASE}/studies/${studio}/series?includefield=SeriesDescription,NumberOfSeriesRelatedInstances,BodyPartExamined`))
    .map((s) => ({ uid: v(s, '0020000E'), numero: +v(s, '00200011') || 0, metodica: v(s, '00080060'), descrizione: v(s, '0008103E'), immagini: +v(s, '00201209') || null }))
    .filter((s) => s.uid).sort((a, b) => a.numero - b.numero);
}
export async function elencoImmagini(studio, serie) {
  return (await json(`${BASE}/studies/${studio}/series/${serie}/instances`)).map((i) => v(i, '00080018')).filter(Boolean);
}

// multipart/related (WADO-RS): le parti application/dicom, senza copie inutili
export function partiMultipart(buf, tipo) {
  const m = /boundary="?([^";]+)"?/i.exec(tipo || '');
  if (!m) return [new Uint8Array(buf)];
  const b = new Uint8Array(buf), sep = new TextEncoder().encode('--' + m[1]), out = [];
  const trova = (ago, da) => { outer: for (let i = da; i <= b.length - ago.length; i++) { for (let k = 0; k < ago.length; k++) if (b[i + k] !== ago[k]) continue outer; return i; } return -1; };
  const CRLF2 = new Uint8Array([13, 10, 13, 10]);
  let i = trova(sep, 0);
  while (i >= 0) {
    const inizioTesta = i + sep.length;
    if (b[inizioTesta] === 45 && b[inizioTesta + 1] === 45) break;   // «--» finale
    const fineTesta = trova(CRLF2, inizioTesta); if (fineTesta < 0) break;
    const prossimo = trova(sep, fineTesta + 4); if (prossimo < 0) break;
    let fine = prossimo; if (b[fine - 2] === 13 && b[fine - 1] === 10) fine -= 2;
    out.push(b.subarray(fineTesta + 4, fine));
    i = prossimo;
  }
  return out;
}
/** scarica le immagini delle serie scelte come File (nome = UID dell'immagine), con avanzamento */
export async function scaricaSerie(studio, serie, { avanza = () => {}, parallele = 6, segnale } = {}) {
  const lavori = [];
  for (const s of serie) for (const uid of await elencoImmagini(studio, s)) lavori.push([s, uid]);
  const file = []; let fatte = 0, i = 0;
  await Promise.all(Array.from({ length: parallele }, async () => {
    while (i < lavori.length) {
      if (segnale?.aborted) throw new Error('importazione annullata');
      const [s, uid] = lavori[i++];
      const r = await fetch(`${BASE}/studies/${studio}/series/${s}/instances/${uid}`, { credentials: 'same-origin', signal: segnale });
      if (!r.ok) throw new Error(`PACS: immagine non scaricata (${r.status})`);
      for (const [k, p] of partiMultipart(await r.arrayBuffer(), r.headers.get('content-type')).entries()) file.push(new File([p], `${uid}${k ? '_' + k : ''}.dcm`, { type: 'application/dicom' }));
      avanza(++fatte, lavori.length);
    }
  }));
  return file;
}
