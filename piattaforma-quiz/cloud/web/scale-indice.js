// Indice delle scale (nome e metodiche): basta ad app.js per sapere quali scale proporre in un caso senza
// scaricare scale-dati.js e scale.js, che si caricano solo quando si aprono le scale.
// Deve coincidere con SCALE di scale-dati.js: lo controlla test/scale.test.mjs.
export const SCALE_INDICE = {
  renal: { nome: 'RENAL (nefrometria)', metodiche: ['TC', 'RM'] },
  padua: { nome: 'PADUA (masse renali)', metodiche: ['TC', 'RM'] },
  bosniak: { nome: 'Bosniak 2019 (masse cistiche renali)', metodiche: ['TC', 'RM'] },
  tirads: { nome: 'ACR TI-RADS (noduli tiroidei)', metodiche: ['Ecografia'] },
  pirads: { nome: 'PI-RADS v2.1 (prostata)', metodiche: ['RM'] },
  mammella: { nome: 'Mammella: sede della lesione (quadranti) e BI-RADS', metodiche: ['Mammografia', 'Ecografia', 'RM'] },
  segmenti: { nome: 'Fegato: sede della lesione (segmenti di Couinaud)', metodiche: ['TC', 'RM', 'Ecografia'] },
  cinetica: { nome: 'Cinetica segmentaria del ventricolo sinistro (bull\'s eye, 17 segmenti)', metodiche: ['Ecocardio', 'Ecografia', 'RM', 'TC'] },
  lirads: { nome: 'LI-RADS v2018 TC/RM (fegato a rischio)', metodiche: ['TC', 'RM'] },
  lrtr: { nome: 'LI-RADS dopo trattamento (LR-TR)', metodiche: ['TC', 'RM'] },
  uslirads: { nome: 'US LI-RADS (ecografia di sorveglianza)', metodiche: ['Ecografia'] },
  steatosi: { nome: 'Steatosi epatica in TC senza mdc', metodiche: ['TC'] },
  lungrads: { nome: 'Lung-RADS v2022 (screening del tumore polmonare)', metodiche: ['TC'] },
  orads: { nome: 'O-RADS US v2022 (masse annessiali)', metodiche: ['Ecografia'] },
  aast: { nome: 'AAST 2018: traumi di milza, fegato e rene (TC)', metodiche: ['TC'] },
  genant: { nome: 'Genant (fratture vertebrali da fragilità)', metodiche: ['RX', 'TC', 'RM'] },
  fazekas: { nome: 'Fazekas (iperintensità della sostanza bianca)', metodiche: ['RM'] },
  mcdonald: { nome: 'McDonald 2017 (sclerosi multipla)', metodiche: ['RM'] },
  recist: { nome: 'RECIST 1.1 (risposta dei tumori solidi)', metodiche: ['TC', 'RM'] },
  fleischner: { nome: 'Fleischner 2017 (noduli polmonari incidentali)', metodiche: ['TC'] },
  deauville: { nome: 'Deauville (linfoma, PET-TC FDG)', metodiche: ['Medicina nucleare'] },
};

// Quali scale proporre (29/12/2026): prima la zona esaminata (distretto), poi l'organo o il sospetto scritti in titolo e quesito.
// Così una RM dell'encefalo in un paziente con carcinoma del rene non propone più RENAL e Bosniak.
const ADDOME = ['segmenti', 'lirads', 'lrtr', 'uslirads', 'steatosi', 'renal', 'padua', 'bosniak', 'aast', 'recist'];
const ZONE = [[/mammell|seno\b/i, ['mammella', 'recist']], [/encefal|cervell|cranio/i, ['fazekas', 'mcdonald']], [/rachid|colonna|vertebr/i, ['genant']],
  [/cuor|cardi/i, ['cinetica']], [/torac|polmon/i, ['lungrads', 'fleischner', 'recist', 'deauville']], [/total body/i, ['deauville', 'recist']], [/addom/i, ADDOME],
  [/fegat|epat/i, ['segmenti', 'lirads', 'lrtr', 'uslirads', 'steatosi', 'aast', 'recist']], [/\bren[ei]\b|renal/i, ['renal', 'padua', 'bosniak', 'aast', 'recist']],
  [/prostat/i, ['pirads', 'recist']], [/pelvi|ovai|uter/i, ['orads', 'pirads', 'recist']], [/tiroid|collo/i, ['tirads', 'recist']],
  [/pancrea|stomac|esofag|surren|vescic|colon|retto|milz/i, ['recist']]];
const RENE = /\bren[ei]\b|(mass|cisti|nodul|lesion|tumor|carcinom)\S* (\S+ )?renal/i;   // non la colica renale
const ORGANO = { deauville: /linfom|hodgkin|deauville|fdg/i, cinetica: /cuor|cardi|ventricol|miocard|infarto/i, lungrads: /polmon|torac|nodul|screening/i, fleischner: /polmon|torac|nodul/i,
  orads: /ovai|annes|ginec|cisti/i, aast: /(?<!nessun |senza |non )traum|incident[ei]\b|cadut|contus|lacerazion/i, genant: /rachid|vertebr|osteopor|cedim|crollo|dorsal|lombar|colonna/i, fazekas: /./, mcdonald: /sclerosi multipla|demielin|\bSM\b|neurite ottica|mielite|leucoenc|sostanza bianca|plac/i,
  segmenti: /fegat|epat|cirros|HCC|LI-RADS/i, lirads: /fegat|epat|cirros|HCC|LI-RADS/i, lrtr: /fegat|epat|HCC|ablaz|TACE|chemioemb/i, uslirads: /fegat|epat|cirros/i, steatosi: /fegat|epat|steato/i,
  mammella: /./, pirads: /prostat/i, renal: RENE, padua: RENE, bosniak: RENE, tirads: /tiroid/i,
  recist: /oncolog|stadiaz|total body|metasta|neoplas|tumor|carcinom|linfom|RECIST|ristadiaz/i };
// { metodica, distretto, testo (titolo e quesito), client }: nel visualizzatore scaricabile non c'è il quesito, quindi basta la zona
export function scalaAdatta(k, { metodica, distretto = '', testo = '', client = false }) {
  if (!SCALE_INDICE[k]?.metodiche.includes(metodica)) return false;
  const tutto = `${testo} ${distretto}`, dove = client || /torace[\s-]+addome/i.test(testo) ? tutto : distretto;   // esame di due zone: valgono tutte e due
  const z = ZONE.filter(([re]) => re.test(dove));
  if (!z.length) return !dove.trim() && ORGANO[k].test(tutto);   // distretto non scritto: decide il testo
  return z.some(([, l]) => l.includes(k)) && (client || ORGANO[k].test(tutto));
}
// descrizioni delle serie, spesso in inglese, tradotte negli organi (visualizzatore scaricabile)
const ORGANI_EN = [[/abdom|addom/i, 'addome'], [/thora|chest|lung|pulm|torac/i, 'torace polmone nodulo'], [/liver|hepat|fegat/i, 'fegato'], [/kidney|renal|\bren/i, 'rene renale'],
  [/pelvi|ovar|uter/i, 'pelvi ovaio'], [/prostat/i, 'prostata'], [/breast|mamm/i, 'mammella'], [/brain|flair|head|cran|encef/i, 'encefalo'],
  [/spine|lumb|dors|rachid|vertebr/i, 'rachide vertebre'], [/thyro|tiro/i, 'tiroide'], [/heart|card/i, 'cuore cardiaco']];
export const organi = (d) => ORGANI_EN.filter(([re]) => re.test(d)).map(([, it]) => it).join(' ');

// Strumenti di «Analisi e IA» legati a una zona del corpo (2/1/2027): in una TC dell'addome non servono calcio coronarico e
// perfusione dell'encefalo. Uno strumento si toglie solo se la zona dell'esame è nota ed è un'altra; nel dubbio resta.
const CUORE = /cuor|(?<!tachi)cardi(?!as)|coronar/i, TORACE = /torac|polmon|cost[ae]\b|costol|esofag|total body/i, ENCEFALO = /encefal|cervell|crani|testa|ictus|stroke|perfus/i, POLSO = /pols[oi]|man[oi]\b|wrist|hand|età ossea/i;
const ALTRE = /addom|pelvi|fegat|\bren[ei]\b|renal|pancrea|stomac|surren|vescic|prostat|rachid|colonna|vertebr|collo|arti inferiori|ginocch|femor|\banca\b|bacino|cavigli|pied[ei]|spall|gomit|omer|tibia/i;
const ZONA_STRUMENTO = { 'btn-coronarie-ia': [CUORE], 'btn-cpr-coro': [CUORE], ftc: [CUORE], calcio: [CUORE, TORACE], 'btn-costole': [TORACE, /dorsal/i], 'btn-perfusione': [ENCEFALO], 'btn-eta-ossea': [POLSO] };
export function strumentoAdatto(k, { distretto = '', testo = '' }) {
  const mie = ZONA_STRUMENTO[k], t = `${distretto} ${testo}`; if (!mie) return true;
  return mie.some((re) => re.test(t)) || ![CUORE, TORACE, ENCEFALO, POLSO, ALTRE].some((re) => re.test(t));
}
