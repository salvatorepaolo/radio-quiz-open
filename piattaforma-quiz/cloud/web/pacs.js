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

/** 5/12/2026: le parti di una risposta multipart lette man mano che arrivano (una serie intera può pesare centinaia di MB):
 *  ogni immagine esce appena è completa e la memoria tiene solo quella in corso. */
export async function* partiFlusso(risposta) {
  const m = /boundary="?([^";]+)"?/i.exec(risposta.headers.get('content-type') || '');
  if (!m) { yield new Uint8Array(await risposta.arrayBuffer()); return; }
  const sep = new TextEncoder().encode('\r\n--' + m[1]), CRLF2 = new Uint8Array([13, 10, 13, 10]);
  let b = new Uint8Array(1 << 20), n = 0, finito = false;
  // la prima delimitazione può non avere il CRLF davanti: lo si aggiunge, così tutte sono uguali
  b[0] = 13; b[1] = 10; n = 2;
  const lettore = risposta.body.getReader();
  const aggiungi = (c) => { if (n + c.length > b.length) { let cap = b.length; while (cap < n + c.length) cap *= 2; const nb = new Uint8Array(cap); nb.set(b.subarray(0, n)); b = nb; } b.set(c, n); n += c.length; };
  const trova = (ago, da) => { const fine = n - ago.length; outer: for (let i = Math.max(0, da); i <= fine; i++) { if (b[i] !== ago[0]) continue; for (let k = 1; k < ago.length; k++) if (b[i + k] !== ago[k]) continue outer; return i; } return -1; };
  const leggi = async () => { const { value, done } = await lettore.read(); if (done) { finito = true; return false; } aggiungi(value); return true; };
  // inizio: la prima delimitazione
  let i; while ((i = trova(sep, 0)) < 0) if (!(await leggi())) return;
  let cerca = 0;
  for (;;) {
    // ora b[i…] = CRLF--confine; dopo: «--» (fine) oppure intestazioni della parte, riga vuota, contenuto
    while (n < i + sep.length + 2) if (!(await leggi())) return;
    if (b[i + sep.length] === 45 && b[i + sep.length + 1] === 45) { await lettore.cancel().catch(() => {}); return; }
    let h; while ((h = trova(CRLF2, i + sep.length)) < 0) if (!(await leggi())) return;
    const inizio = h + 4;
    let j; cerca = inizio;
    while ((j = trova(sep, cerca)) < 0) { cerca = Math.max(inizio, n - sep.length + 1); if (!(await leggi())) { if (n > inizio) yield b.slice(inizio, n); return; } }
    yield b.slice(inizio, j);
    // si tiene solo quel che resta dopo la parte
    b.copyWithin(0, j, n); n -= j; i = 0;
    if (finito && n === 0) return;
  }
}

/* Modi di recupero, dal più veloce: WADO-RS di una serie intera (una sola richiesta, letta a flusso), WADO-RS immagine per
   immagine (6 in parallelo), WADO-URI immagine per immagine (solo se l'installazione ha PACS_WADO_URI). Se il PACS risponde
   che un modo non c'è (404, 406, 501) si passa al successivo, e per il resto della pagina si resta su quello che funziona. */
const NON_CE = new Set([404, 406, 501]);
const imparato = { serie: null, immagine: 'immagine' };
let uriProvato = false;   // WADO-URI ha già funzionato in questa pagina   // serie: true/false/null (da provare); immagine: 'immagine' | 'uri'
async function immagine(studio, s, uid, modo, segnale) {
  const url = modo === 'uri' ? `${BASE}/wado?studyUID=${studio}&seriesUID=${s}&objectUID=${uid}` : `${BASE}/studies/${studio}/series/${s}/instances/${uid}`;
  const r = await fetch(url, { credentials: 'same-origin', signal: segnale });
  if (!r.ok) { const e = new Error(`PACS: immagine non scaricata (${r.status})`); e.stato = r.status; throw e; }
  return modo === 'uri' ? [new Uint8Array(await r.arrayBuffer())] : partiMultipart(await r.arrayBuffer(), r.headers.get('content-type'));
}

/** scarica le immagini delle serie scelte come File, con avanzamento (fatte, totale) */
export async function scaricaSerie(studio, serie, { avanza = () => {}, parallele = 6, segnale } = {}) {
  const elenchi = [];
  for (const s of serie) elenchi.push([s, await elencoImmagini(studio, s)]);
  const totale = elenchi.reduce((t, [, l]) => t + l.length, 0);
  const file = []; let fatte = 0;
  const annullata = () => { if (segnale?.aborted) throw new Error('importazione annullata'); };
  for (const [s, uids] of elenchi) {
    annullata();
    // 1. WADO-RS: la serie intera in una sola richiesta
    if (imparato.serie !== false) {
      const r = await fetch(`${BASE}/studies/${studio}/series/${s}`, { credentials: 'same-origin', signal: segnale });
      if (r.ok) {
        const parti = [], prima = fatte;
        for await (const p of partiFlusso(r)) { annullata(); parti.push(p); avanza(++fatte, totale); }
        if (parti.length >= uids.length) {
          imparato.serie = true;
          parti.forEach((p, k) => file.push(new File([p], `${s}_${String(k + 1).padStart(5, '0')}.dcm`, { type: 'application/dicom' })));
          continue;
        }
        fatte = prima;   // risposta incompleta: la serie si riprende immagine per immagine
      } else {
        r.body?.cancel().catch(() => {});
        if (!NON_CE.has(r.status)) throw new Error(`PACS: serie non scaricata (${r.status})`);
        imparato.serie = false;
      }
    }
    // 2-3. un'immagine alla volta, in parallelo: WADO-RS e, se il PACS non lo offre, WADO-URI
    let i = 0;
    await Promise.all(Array.from({ length: parallele }, async () => {
      while (i < uids.length) {
        annullata();
        const uid = uids[i++];
        let parti;
        for (;;) {
          const modo = imparato.immagine;
          try { parti = await immagine(studio, s, uid, modo, segnale); break; }
          catch (e) {
            if (modo === 'immagine' && NON_CE.has(e.stato)) { imparato.immagine = 'uri'; continue; }   // il server risponde 404 se WADO-URI non è configurato
            if (modo === 'uri' && !uriProvato) { imparato.immagine = 'immagine'; throw new Error(`PACS: immagine non scaricata né con WADO-RS né con WADO-URI (${e.stato}). Se il PACS offre solo WADO-URI, l'amministratore imposti PACS_WADO_URI.`, { cause: e }); }
            throw e;
          }
        }
        if (imparato.immagine === 'uri') uriProvato = true;
        for (const [k, p] of parti.entries()) file.push(new File([p], `${uid}${k ? '_' + k : ''}.dcm`, { type: 'application/dicom' }));
        avanza(++fatte, totale);
      }
    }));
  }
  return file;
}
/** solo per le prove: dimentica i modi di recupero imparati */
export function azzeraModi() { imparato.serie = null; imparato.immagine = 'immagine'; uriProvato = false; }
