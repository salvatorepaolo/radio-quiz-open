// dati-personali.js (7/12/2026): ricerca e pulizia dei dati che identificano il paziente nei TESTI dei casi
// (anamnesi, domanda, opzioni, spiegazione, richiesta, precedenti, note…). Le immagini hanno già la loro pulizia
// (anonimizza.js, ocr.js); questo file copre quello che scrive il docente.
// Lo stesso file serve nel browser (web/dati-personali.js: avviso e pulizia nell'editor prima del salvataggio) e sul
// server (api/dati-personali.mjs: pulizia automatica a ogni salvataggio, anche dal pannello del sito online);
// test/dati-personali.test.mjs verifica che siano uguali e lo strumento strumenti/pulisci_dati_casi.mjs pulisce i casi
// preparati sul Mac. Nessuna dipendenza.
// Riferimento: identificatori elencati dal metodo «Safe Harbor» (HIPAA, 45 CFR §164.514(b)(2)) e Garante privacy,
// provv. 9 maggio 2024 n. 288 (dati anonimi a fini di ricerca/didattica): nomi, date più precise dell'anno, età oltre 89
// anni, indirizzi e luoghi più piccoli della regione, telefoni, email, codici e numeri identificativi, strutture.
// Scelte del progetto (7/12/2026): età, sesso e date degli esami (acquisizione, controlli, ricoveri) restano come sono
// scritti; la data di nascita resta solo come anno, forzata al 1° gennaio («nata il 12/03/1956» → «nata il 01/01/1956»);
// ospedali e strutture si tolgono sempre. I casi che vengono da un DATASET PUBBLICO (campo «fonte» con l'archivio:
// TCIA, Zenodo…) restano come sono; si ripuliscono quelli caricati a mano da un autore (daDatasetPubblico).
// I risultati per i controlli escono solo in FORMA MASCHERATA (lettere → a, cifre → 9), mai il testo trovato.

export const maschera = (t) => String(t).replace(/\d/g, '9').replace(/[A-Za-zÀ-ÿ]/g, 'a');

const MAIU = /^[A-ZÀ-Ý][A-Za-zÀ-ÿ'’-]*\.?$/;                 // parola con l'iniziale maiuscola (anche «D'Angelo», «Rossi-Bianchi»)
const INIZIALE = /^[A-ZÀ-Ý]\.$/;                              // «M.»
const LEGAMI = new Set(['di', 'del', 'della', 'dello', 'dei', 'degli', 'delle', 'de', 'da', 'dal', 'la', 'lo', 'van', 'von', 'der', 'e']);
// parole con la maiuscola che dopo «paziente», «Sig.» ecc. NON sono nomi
const NON_NOMI = new Set(['donna', 'uomo', 'maschio', 'femmina', 'bambino', 'bambina', 'ragazzo', 'ragazza', 'anziano', 'anziana',
  'giovane', 'neonato', 'neonata', 'lattante', 'adolescente', 'adulto', 'adulta', 'il', 'la', 'lo', 'le', 'gli', 'un', 'una', 'in', 'con',
  'di', 'del', 'che', 'non', 'si', 'già', 'gia', 'noto', 'nota', 'affetto', 'affetta', 'portatore', 'portatrice', 'ricoverato', 'ricoverata',
  'asintomatico', 'asintomatica', 'sintomatico', 'sintomatica', 'operato', 'operata', 'giunge', 'giunto', 'giunta', 'riferisce', 'presenta',
  'eseguito', 'eseguita', 'sottoposto', 'sottoposta', 'trasferito', 'trasferita', 'proveniente', 'tc', 'rm', 'rx', 'pet', 'eco', 'ecografia',
  'woman', 'man', 'male', 'female', 'boy', 'girl', 'patient', 'with', 'the', 'a', 'an', 'was', 'is', 'has', 'presents', 'presented', 'history']);
const MESI = 'gennaio|febbraio|marzo|aprile|maggio|giugno|luglio|agosto|settembre|ottobre|novembre|dicembre|january|february|march|april|may|june|july|august|september|october|november|december';

/** parole del testo a partire da «da»: [{ p, inizio, fine }] fino a fine riga o punteggiatura forte */
function paroleDopo(testo, da, max = 8) {
  const out = []; const re = /[^\s,;:()\[\]«»"\n]+/g; re.lastIndex = da;
  let m;
  while (out.length < max && (m = re.exec(testo))) {
    const tra = testo.slice(out.length ? out[out.length - 1].fine : da, m.index);
    if (/[\n,;:()«»"\[\]]/.test(tra) || tra.length > 3) break;
    out.push({ p: m[0], inizio: m.index, fine: m.index + m[0].length });
  }
  return out;
}
/** sequenza di nomi propri (con iniziali e legami come «di», «De») dopo la posizione: [inizio, fine] o null */
function nomeDopo(testo, da, { maxParole = 4, legami = true, nonNomi = NON_NOMI } = {}) {
  const pp = paroleDopo(testo, da, maxParole + 3);
  let fine = -1, inizio = -1, n = 0;
  for (let i = 0; i < pp.length && n < maxParole; i++) {
    const w = pp[i].p.replace(/[.]$/, (x) => (INIZIALE.test(pp[i].p) || /^(?:S|St|G)\.$/.test(pp[i].p) ? x : ''));
    const w0 = w.replace(/\.$/, '');
    if (i === 0 && nonNomi.has(w0.toLowerCase())) return null;
    // codici e sigle di collezioni («SPIDER 12», «CPTAC-UCEC», «LIDC-IDRI-0001»): non sono nomi
    if (i === 0 && (/\d/.test(w0) || /^[A-Z]{2,}(?:-[A-Z0-9]+)+$/.test(w0) || (/^[A-Z]{2,}$/.test(w0) && pp[1] && /^\d/.test(pp[1].p)))) return null;
    if (MAIU.test(w) || INIZIALE.test(pp[i].p)) { if (inizio < 0) inizio = pp[i].inizio; fine = pp[i].inizio + w.length; n++; if (/\.$/.test(pp[i].p) && !INIZIALE.test(pp[i].p) && !/^(?:S|St|G)\.$/.test(pp[i].p)) break; continue; }
    if (legami && inizio >= 0 && LEGAMI.has(w0.toLowerCase()) && pp[i + 1] && MAIU.test(pp[i + 1].p)) continue;
    break;
  }
  return inizio >= 0 ? [inizio, fine] : null;
}

// ---------------------------------------------------------------------------------------------- regole
// ognuna: (testo) → [{ inizio, fine, tipo, con }]; «con» è il testo sostitutivo
const R = [];
const regola = (tipo, re, con, valida) => R.push((t) => {
  const out = []; re.lastIndex = 0; let m;
  while ((m = re.exec(t))) {
    if (valida && !valida(m)) continue;
    const g = m.indices?.[1];
    const [i, f] = g && m[1] != null ? g : [m.index, m.index + m[0].length];
    out.push({ inizio: i, fine: f, tipo, con: typeof con === 'function' ? con(m) : con });
  }
  return out;
});

regola('email', /[\w.+-]+@[\w-]+(?:\.[\w-]+)+/g, '[email]');
regola('codice fiscale', /\b[A-Z]{6}\d{2}[A-EHLMPR-T]\d{2}[A-Z]\d{3}[A-Z]\b/gi, '[codice fiscale]');
regola('UID', /\b\d+(?:\.\d+){4,}\b/g, '[codice]');
// data di nascita: si tiene solo l'anno, forzata al 1° gennaio, nello stesso formato in cui è scritta
// («nata il 12/03/1956» → 01/01/1956, «DOB 1956-03-12» → 1956-01-01, «nato il 12 marzo 1956» → 1 gennaio 1956)
const CONTESTO_NASCITA = /(?:\bnat[oa]\b[^.\n,;\d]{0,40}?\b(?:il|in\s+data)|\bnascita|\bdate\s+of\s+birth|\bbirth\s*date|\bdob\b|\bborn\b(?:\s+on)?|\bd\.\s?n\.)\s*[:=]?\s*$/i;
R.push((t) => {
  const out = [];
  const forme = [
    [/\b(\d{1,2})([/.-])(\d{1,2})\2(\d{4}|\d{2})\b/g, (m) => (+m[1] === 1 && +m[3] === 1 ? null : `01${m[2]}01${m[2]}${m[4]}`)],
    [/\b((?:19|20)\d{2})-(\d{2})-(\d{2})\b/g, (m) => (m[2] === '01' && m[3] === '01' ? null : `${m[1]}-01-01`)],
    [/\b((?:19|20)\d{2})(0[1-9]|1[0-2])(0[1-9]|[12]\d|3[01])\b/g, (m) => (m[2] === '01' && m[3] === '01' ? null : `${m[1]}0101`)],
    [new RegExp(`\\b([1-9]|[12]\\d|3[01])(?:°|º)?\\s+(${MESI})\\s+((?:19|20)\\d{2})\\b`, 'gi'),
      (m) => (+m[1] === 1 && /^(?:gennaio|january)$/i.test(m[2]) ? null : /^[a-z]+o$|^[a-z]+e$/i.test(m[2]) && /[àèìòù]|aio|zo|le|io|no|lio|sto|bre$/i.test(m[2]) && !/^(?:january|february|march|april|may|june|july|august|september|october|november|december)$/i.test(m[2]) ? `1 gennaio ${m[3]}` : /^(?:january|february|march|april|may|june|july|august|september|october|november|december)$/i.test(m[2]) ? `1 January ${m[3]}` : `1 gennaio ${m[3]}`)],
    [new RegExp(`\\b(${MESI})\\s+([1-9]|[12]\\d|3[01])(?:st|nd|rd|th)?,?\\s+((?:19|20)\\d{2})\\b`, 'gi'), (m) => (+m[2] === 1 && /^january$/i.test(m[1]) ? null : `January 1, ${m[3]}`)],
  ];
  for (const [re, con] of forme) {
    re.lastIndex = 0; let m;
    while ((m = re.exec(t))) {
      if (!CONTESTO_NASCITA.test(t.slice(Math.max(0, m.index - 60), m.index))) continue;
      const c = con(m);
      // già al 1° gennaio: resta, ma nessuna regola delle date la deve toccare
      out.push(c == null ? { inizio: m.index, fine: m.index + m[0].length, tipo: 'nascita già anonima', con: m[0] } : { inizio: m.index, fine: m.index + m[0].length, tipo: 'data di nascita', con: c });
    }
  }
  return out;
});
// le altre date (esami, acquisizione, ricoveri) restano: servono alla didattica (scelta del progetto, 7/12/2026)
// telefoni (almeno 9 cifre): 090 1234567, +39 333 123 4567, 333-1234567
regola('telefono', /(?<![\d-])(?:\+\d{2}[\s.-]?)?(?:3\d{2}[\s.-]?\d{3}[\s.-]?\d{3,4}|0\d{1,3}[\s./-]?\d{5,8}|0\d{1,3}[\s.]\d{2,4}[\s.]\d{2,4}(?:[\s.]\d{2,4})?)(?![\d-])/g, '[telefono]', (m) => { const n = m[0].replace(/\D/g, '').length; return n >= 9 && n <= 13; });
// numeri lunghi: nosologico, cartella, accession, tessera sanitaria, ID del paziente
// (non le date scritte come nel DICOM, AAAAMMGG: le date degli esami restano)
regola('codice', /\b\d{7,}\b/g, '[codice]', (m) => !/^(?:19|20)\d{2}(?:0[1-9]|1[0-2])(?:0[1-9]|[12]\d|3[01])$/.test(m[0]));

// campi con etichetta: «Nome: …», «Paziente: …», «N. nosologico 123ABC», «CF: …», «Patient ID: …»
R.push((t) => {
  const out = [];
  const re = /\b(nome|cognome|nominativo|paziente|patient(?:'s)?(?:\s+name)?|patient\s+id|id\s+paziente|mrn|codice\s+fiscale|c\.\s?f\.|cf|tessera\s+sanitaria|nosologico|n(?:°|\.|um(?:ero)?\.?)?\s*(?:nosologico|di\s+cartella|cartella|ricovero|accesso|accettazione|prenotazione|esame|impegnativa|sdo)|accession(?:\s+(?:number|n(?:°|\.|o\.?)))?|indirizzo|address|residenza|domicilio|telefono|tel\.|cellulare|e-?mail|luogo\s+di\s+nascita|medico\s+(?:curante|richiedente|inviante|refertante)|referring\s+physician)\s*(?::|=|n\.|n°|#)\s*/gi;
  let m;
  while ((m = re.exec(t))) {
    // l'etichetta sta a inizio testo, riga o frase («Paziente: …»), non nel mezzo («della stessa paziente: massa…»)
    if (!/(?:^|[\n.;(|•\-–—]\s*|,\s*)$/.test(t.slice(Math.max(0, m.index - 3), m.index)) && m.index > 0) continue;
    const da = m.index + m[0].length;
    const riga = t.slice(da).match(/^[^\n;]{1,80}?(?=\s*(?:\n|;|$|\.\s|,\s+(?:[a-zà-ÿ]|\d+\s*anni)|\s+(?:di\s+\d+\s*anni|età|sesso)\b))/i);
    const v = riga ? riga[0] : t.slice(da).split(/[\n;]/)[0].slice(0, 80);
    if (!v.trim() || /^\[[a-z ]+\]$/.test(v.trim())) continue;
    out.push({ inizio: da, fine: da + v.length, tipo: 'campo', con: '[dato rimosso]' });
  }
  return out;
});
// nomi dopo un titolo: «Sig. Rossi», «la paziente Bianchi M.», «Dott.ssa Verdi», «Mr. Smith»
R.push((t) => {
  const out = [];
  const re = /(?<![\wÀ-ÿ])(sig\.\s?(?:ra|na)|sig\.ra|sig\.na|sig\.|sigg\.|signor[ae]?|dott\.\s?(?:ssa)?|dott\.ssa|dott\.|dottor(?:e|essa)?|dr\.\s?ssa|dr\.ssa|dr\.?|prof\.\s?(?:ssa)?|prof\.ssa|prof\.|professor(?:e|essa)?|mr\.?|mrs\.?|ms\.?|miss|pz\.?|paziente|patient)\s+/gi;
  let m;
  while ((m = re.exec(t))) {
    // «paziente»/«patient» minuscoli: il nome deve seguire subito (la paziente Rossi), non a inizio frase con una parola comune
    const n = nomeDopo(t, m.index + m[0].length, { maxParole: 4 });
    if (!n) continue;
    if (/^(?:mr|mrs|ms|miss|dr)\.?$/i.test(m[1]) && !/^[A-Z]/.test(m[1])) continue;   // «ms.» (millisecondi), «dr» minuscolo   // «dr» minuscolo nel mezzo di una parola inglese
    out.push({ inizio: n[0], fine: n[1], tipo: 'nome', con: '[nome]' });
  }
  return out;
});
// luoghi: «nato a Messina», «residente in Via …», «proveniente da Milazzo»
R.push((t) => {
  const out = [];
  const re = /\b(nat[oa]\s+(?:a|ad|in)|residente\s+(?:a|ad|in)|domiciliat[oa]\s+(?:a|ad|in)|abitante\s+(?:a|ad|in)|born\s+in|lives\s+in)\s+/gi;
  let m;
  while ((m = re.exec(t))) {
    const n = nomeDopo(t, m.index + m[0].length, { maxParole: 4, nonNomi: new Set() });
    if (n) out.push({ inizio: n[0], fine: n[1], tipo: 'luogo', con: '[luogo]' });
  }
  return out;
});
// indirizzi: «via Garibaldi 12», «Viale della Libertà, 3», «piazza Duomo»
R.push((t) => {
  const out = [];
  const re = /(?<![\wÀ-ÿ])(via|viale|piazza|piazzale|corso|largo|vicolo|contrada|c\.da|località|loc\.)\s+(?=[A-ZÀ-Ý]|(?:dei|degli|delle|della|del|di)\s+[A-ZÀ-Ý])/gi;
  let m;
  while ((m = re.exec(t))) {
    if (/^(?:via|corso)$/i.test(m[1]) && /^[a-z]/.test(m[1]) && /^(?:arteriosa|venosa|biliare|aerea|aeree|ottica|piramidale|di\s+(?:accesso|drenaggio|somministrazione))/i.test(t.slice(m.index + m[0].length))) continue;
    const n = nomeDopo(t, m.index + m[0].length, { maxParole: 5, nonNomi: new Set() });
    if (!n) continue;
    const civico = t.slice(n[1]).match(/^,?\s*(?:n\.?\s*)?\d{1,4}[a-z]?\b/i);
    out.push({ inizio: m.index, fine: n[1] + (civico ? civico[0].length : 0), tipo: 'indirizzo', con: '[indirizzo]' });
  }
  return out;
});
// strutture: «Ospedale Papardo», «Policlinico G. Martino di Messina», «AOU Dulbecco», «ASP di Catania», «P.O. di Milazzo»
const NOMI_STRUTTURE = /(?<![\wÀ-ÿ])(?:cannizzaro|garibaldi|papardo|piemonte\s+di\s+messina|g\.\s?martino|gaetano\s+martino|dulbecco|pugliese[-\s]ciaccio|gemelli|niguarda|sant['’]orsola|careggi|molinette|rizzoli|san\s+raffaele|humanitas|villa\s+sofia|civico\s+di\s+palermo|villa\s+sofia[-\s]cervello|policlinico\s+umberto\s+i|bambino\s+ges[uù]|neuromed)(?![\wÀ-ÿ])/gi;
regola('struttura', NOMI_STRUTTURE, '[struttura]');
R.push((t) => {
  const out = [];
  const re = /(?<![\wÀ-ÿ])(ospedal[ei]|policlinico|presidio\s+ospedaliero|p\.\s?o\.|a\.\s?o\.\s?u\.|aou|a\.\s?o\.|asp|a\.\s?s\.\s?p\.|asl|a\.\s?s\.\s?l\.|asst|ulss|ausl|irccs|casa\s+di\s+cura|azienda\s+ospedaliera(?:\s+universitaria)?|azienda\s+sanitaria(?:\s+provinciale|\s+locale)?|hospital|medical\s+center|centro\s+(?:diagnostico|radiologico|medico)|poliambulatorio|studio\s+radiologico)(?:\s+(?:di|del|della|dello|dei|degli|delle|de|d['’]|«|")\s*|\s+)(?=[A-ZÀ-Ý«"])/g;
  const ci = new RegExp(re.source, 'gi');
  let m;
  while ((m = ci.exec(t))) {
    const sigla = /^(?:p\.\s?o\.|a\.\s?o\.\s?u\.|aou|a\.\s?o\.|asp|a\.\s?s\.\s?p\.|asl|a\.\s?s\.\s?l\.|asst|ulss|ausl|irccs)$/i.test(m[1]);
    // sigle solo in maiuscolo (AOU, ASP): «asp» minuscolo può essere altro; «Clinica» solo con la maiuscola («storia clinica Rossi» no)
    if (sigla && m[1] !== m[1].toUpperCase()) continue;
    const n = nomeDopo(t, m.index + m[0].length, { maxParole: 5, nonNomi: new Set(['TC', 'RM', 'PS', 'DEA', 'UTIC']) });
    if (!n) continue;
    out.push({ inizio: m.index, fine: n[1], tipo: 'struttura', con: '[struttura]' });
  }
  return out;
});

/** trova i dati personali nel testo: [{ inizio, fine, tipo, con, forma }], senza sovrapposizioni (vince il più lungo) */
// zone da non toccare: DOI, indirizzi web, ID di collezioni pubbliche («COVID-19-AR-16424074», «EA1141-1424066»), nomi di file
const PROTETTE = [/\b10\.\d{4,9}\/[^\s,;)»"]+/g, /\bhttps?:\/\/[^\s<>"»)]+/g, /\b[A-Z][A-Z0-9]*(?:-[A-Z0-9]+)*-\d+\b/g,
  /[\w.-]*_[\w.-]*/g];   // nomi di file («5357_0715450325_01_WRI-R1_M013»)
// numeri che sono codici di archivi pubblici o pubblicazioni: «Zenodo 10047292», «figshare 22269091», «PMID 12345678»
const CONTESTO_PUBBLICO = /(?:zenodo|figshare|doi|pmid|pmcid|arxiv|isbn|issn|dataset|collezion|collection|tcia|\bidc\b|record|kaggle|physionet|grand-challenge|mendeley|openneuro|synapse|github)[^\n]{0,40}$/i;
const zoneProtette = (t) => PROTETTE.flatMap((re) => [...t.matchAll(re)].map((m) => [m.index, m.index + m[0].length]));

export function trova(testo, { escludi = [] } = {}) {
  const t = String(testo ?? '');
  if (!t.trim()) return [];
  const zp = zoneProtette(t);
  const no = new Set(escludi);
  const tutti = R.flatMap((f) => f(t)).filter((x) => x.fine > x.inizio && !no.has(x.tipo) && !/^\[[a-z ]+\]$/.test(t.slice(x.inizio, x.fine))
    && !zp.some(([a, b]) => x.inizio < b && x.fine > a)
    && !(['codice', 'UID'].includes(x.tipo) && CONTESTO_PUBBLICO.test(t.slice(Math.max(0, x.inizio - 60), x.inizio))));
  tutti.sort((a, b) => a.inizio - b.inizio || (b.fine - b.inizio) - (a.fine - a.inizio));
  const out = [];
  for (const x of tutti) {
    const ult = out[out.length - 1];
    if (ult && x.inizio < ult.fine) { if (x.fine > ult.fine && x.fine - x.inizio > ult.fine - ult.inizio) out[out.length - 1] = x; continue; }
    out.push(x);
  }
  return out.filter((x) => x.tipo !== 'nascita già anonima').map((x) => ({ ...x, forma: maschera(t.slice(x.inizio, x.fine)) }));
}

/** testo → { testo pulito, trovati: [{ tipo, forma }] } */
export function pulisci(testo, opz = {}) {
  const t = String(testo ?? '');
  const tr = trova(t, opz);
  let s = '', da = 0;
  for (const x of tr) { s += t.slice(da, x.inizio) + x.con; da = x.fine; }
  return { testo: tr.length ? s + t.slice(da) : t, trovati: tr.map(({ tipo, forma }) => ({ tipo, forma })) };
}

// campi del caso che NON si toccano: identificativi tecnici, citazioni e fonti delle collezioni pubbliche (con licenza
// che chiede di citarle), registri interni (chi ha caricato/rivisto), geometria e impostazioni
export const CAMPI_ESCLUSI = new Set(['id', 'riferimenti', 'fonte', 'fonti', 'licenza', 'citazione', 'collezione', 'anonimato', 'revisione',
  'proposta', 'registro', 'autore', 'autori', 'revisori', 'vista', 'localizza', 'localizza_modo', 'zona_vetrino', 'serie', 'serie_iniziale',
  'serie_riquadri', 'serie_nascoste', 'riquadri', 'scale', 'url', 'doi', 'modalita', 'distretto', 'difficolta', 'visibile', 'tipo',
  'creato', 'modificato', 'aggiornato', 'versione', 'screening', 'immagini', 'file', 'files', 'percorsi', 'tag', 'tags', 'livello', 'priorita']);

// nella nota per i docenti (mai mostrata agli studenti) le date sono quelle del lavoro sul caso («creato il 5/12/2026»):
// restano; nomi, codici fiscali, telefoni, strutture ecc. si tolgono anche lì
const OPZIONI_CAMPO = { nota_docente: { escludi: ['data'] } };
const opzioniDi = (campo) => OPZIONI_CAMPO[String(campo).split(/[.[]/)[0]] || {};

function visita(v, via, fn) {
  if (typeof v === 'string') return fn(v, via);
  if (Array.isArray(v)) return v.map((x, i) => visita(x, `${via}[${i}]`, fn));
  if (v && typeof v === 'object') {
    const o = {};
    for (const [k, x] of Object.entries(v)) o[k] = CAMPI_ESCLUSI.has(k) ? x : visita(x, via ? `${via}.${k}` : k, fn);
    return o;
  }
  return v;
}

/** caso preso da un archivio pubblico (fonte.archivio o fonte.collezione): resta com'è, non si ripulisce */
export const daDatasetPubblico = (caso) => !!(caso?.fonte && typeof caso.fonte === 'object' && (caso.fonte.archivio || caso.fonte.collezione));

/** controllo del caso: [{ campo, tipo, forma }] (solo forme mascherate) */
export function controllaCaso(caso) {
  const out = [];
  visita(caso, '', (s, campo) => { for (const x of trova(s, opzioniDi(campo))) out.push({ campo, tipo: x.tipo, forma: x.forma }); return s; });
  return out;
}

/** pulizia del caso: { caso: copia pulita, trovati: [{ campo, tipo, forma }] } */
export function pulisciTestiCaso(caso) {
  const trovati = [];
  const pulito = visita(caso, '', (s, campo) => { const r = pulisci(s, opzioniDi(campo)); for (const x of r.trovati) trovati.push({ campo, ...x }); return r.testo; });
  return { caso: pulito, trovati };
}

/** riassunto per gli avvisi: «2 nomi, 1 data (anamnesi, spiegazione)» */
export function riassunto(trovati) {
  if (!trovati?.length) return '';
  const PLUR = { nome: 'nomi', data: 'date', 'codice fiscale': 'codici fiscali', telefono: 'telefoni', email: 'email', codice: 'codici',
    UID: 'codici', 'data di nascita': 'date di nascita', campo: 'campi con dati', luogo: 'luoghi', indirizzo: 'indirizzi', struttura: 'strutture' };
  const n = new Map(); for (const x of trovati) n.set(x.tipo, (n.get(x.tipo) || 0) + 1);
  const campi = [...new Set(trovati.map((x) => String(x.campo || '').replace(/\[\d+\]/g, '').split('.')[0]).filter(Boolean))];
  return [...n].map(([k, v]) => `${v} ${v === 1 ? k : PLUR[k] || k}`).join(', ') + (campi.length ? ` (${campi.join(', ')})` : '');
}
