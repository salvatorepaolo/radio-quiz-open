/* ============================================================
   Quiz Radiologia — logica dell'API, indipendente da AWS.
   Il "magazzino" (casi, account, risultati) viene passato da fuori:
   su AWS è S3 + DynamoDB, nelle prove è un oggetto in memoria.

   Iscrizione libera: chiunque si registra con email e password
   (specializzandi, radiologi, medici di altre specialità, studenti…);
   l'account si attiva con il link ricevuto per email.
   Ciascuno sceglie da sé i docenti di riferimento (anche più d'uno):
   un docente vede risultati e progressi solo di chi lo ha scelto.
   Ruoli:
     · admin          — gestore della piattaforma: casi, account, approva i
                        docenti, vede tutto. Entra con il codice fissato
                        alla pubblicazione (o con un codice personale).
     · docente        — iscritto che si è dichiarato docente (da sé, senza
                        approvazione: vede solo chi lo sceglie): classi e
                        compiti per chi lo ha scelto, risultati e analisi
                        dei suoi. Scrive i casi solo se «autore».
     · specializzando — ogni iscritto (il nome resta per compatibilità con i
                        dati già salvati; la categoria professionale è a parte).
   Le password sono conservate solo come impronta scrypt con sale.
   I vecchi account con codice personale continuano a entrare con il codice.

   Gettone (cookie "quiz"):  ruolo.id.scadenza.firmaHMAC
   ============================================================ */
import { createHash, createHmac, timingSafeEqual, randomBytes, randomInt, scryptSync } from 'node:crypto';
import { problemiInsieme as problemiVetrino } from './vetrino-tiff.mjs';
import { gestisciCongressi } from './congressi.mjs';   // 6/12/2026: congressi e lezioni in aula (platea dal telefono)
import { gestisciConcorsi } from './concorsi.mjs';     // 14/12/2026: concorsi con correzione anonima (radiologia e anatomia patologica)
import { gestisciPacchetti } from './pacchetti.mjs';   // 14/12/2026: esportazione dei casi su disco e importazione (anche nei concorsi)
import { conTraduzioni, conNotizie } from './traduzioni.mjs';   // 23/12/2026: testi inglesi dei casi, solo quelli già nella risposta
import { gestisciFormazione } from './formazione.mjs';
import { VOCI as RIF_VOCI, REGOLE as RIF_REGOLE, DISTRETTI as RIF_DISTRETTI, PREDEFINITI as RIF_PREDEFINITI } from './riferimenti-base.mjs';   // 8/12: linee guida dei casi nuovi
import { CASO_SPOT } from './spot.mjs';
import { LIMITE_AUTORE, SOGLIA_AVVISO, SPAZIO_TOTALE, commentatoPubblico, chiHaCaricato, motivoNonPubblicabile, nomeCondiviso, commentoDi, elencoCommentati, byteDi, spazioPerAutore, togliSpazio, testoLimite } from './commentati.mjs';   // 26/12: casi commentati, nome di chi condivide, spazio degli autori
import { gestisciEsperti, eEsperto, eSlug, casoDiEsperto, vedeCaso, parereAperto, rispostaCaso, paginaCondivisa, paginaAnnuale, contoAnnuale, dimentica, dimenticaCaso, datiPersonaliEsperto } from './esperti.mjs';   // 27/12/2026: community degli esperti
import { epidemiologiaDi } from './epidemiologia.mjs';   // 27/12/2026: riga con i dati dei registri tumori
import { gestisciSerie } from './serie-rx.mjs';   // 24/12/2026: radiografie in serie, risultati nell'account
import { CHIAVE_AVVISO, proposteAvvisi, TIPI_PUSH, vuolePush } from './avvisi.mjs';   // 30/12: notifiche pronte, le manda solo chi decide
import { stagioneDi, inCorso, attendeSfida, casiRichiesti, casiUsciti, prossimi, righeStagione, punteggiStagione, classificaPubblica, nickValido, nickVietato, chiaveNick } from './stagione.mjs';   // 20/12/2026: sfida a stagioni con classifica pubblica (nickname)
import { calcolaBadge, paginaBadge, fraseBadge, ID_BADGE, FAMIGLIE_BADGE } from './badge.mjs';   // 16/12: badge da condividere sui social   // 7/12: radio-quiz.it/c/caso = il caso dell'ultimo spot
// 7/12/2026: dati che identificano il paziente nei TESTI dei casi (nomi, date, codici fiscali, telefoni, strutture…):
// tolti a ogni salvataggio, anche sul sito online; stesso file nel browser (web/dati-personali.js)
import { pulisciTestiCaso, pulisci as pulisciDatiPersonali, controllaCaso as controllaDatiPersonali, riassunto as riassuntoDatiPersonali, daDatasetPubblico } from './dati-personali.mjs';
import { iscrizioneValida, mandaTutti } from './webpush.mjs';   // 5/12: notifiche push a sito chiuso (Web Push, RFC 8291/8292)   // 1.326: secondo controllo dei vetrini caricati dal pannello
import { nuovaSfida, dominioDi as dominioPk, verificaCreazione, verificaAccesso } from './passkey.mjs';
import { LIMITI, ipDi, oraChiave, nuovaProva, controllaProva } from './prova-lavoro.mjs';   // 29/11: freno ai robot sulle iscrizioni   // 29/11: accesso con passkey (WebAuthn)
import { FORNITORI, inizio as inizioEsterno, scambia as scambiaEsterno, controllaAffermazioni, emailAutorevole, firmato as firmatoEsterno, leggiFirmato, leggiCookie } from './google.mjs';

export const RUOLI = ['admin', 'referente', 'docente', 'specializzando'];
export const normalizza = (c) => String(c || '').toLowerCase().replace(/[\s-]/g, '');
export const impronta = (codice) => createHash('sha256').update('quiz-radiologia:' + normalizza(codice)).digest('hex');
const ID_OK = /^[A-Za-z0-9_-]{1,64}$/;
// 27/11: browser automatici (controllo quotidiano e test con Playwright, motori di ricerca): non contano nelle visite
// 27/11: provenienza (etichetta «?da=» del link o categoria del sito di origine): mai l'indirizzo completo
export const ORIGINE_OK = /^[a-z0-9-]{1,30}$/;
const ORIGINI = [[/(^|\.)instagram\.com$/, 'instagram'], [/(^|\.)facebook\.com$|(^|\.)fb\.com$|^fb\.me$/, 'facebook'], [/(^|\.)linkedin\.com$|^lnkd\.in$/, 'linkedin'],
  [/(^|\.)whatsapp\.(com|net)$|^wa\.me$/, 'whatsapp'], [/^t\.me$|(^|\.)telegram\.org$/, 'telegram'], [/(^|\.)google\.[a-z.]+$/, 'google'], [/(^|\.)bing\.com$/, 'bing'],
  [/(^|\.)duckduckgo\.com$/, 'duckduckgo'], [/^t\.co$|(^|\.)x\.com$|(^|\.)twitter\.com$/, 'x'], [/(^|\.)reddit\.com$/, 'reddit'], [/^news\.ycombinator\.com$/, 'hackernews'],
  [/(^|\.)youtube\.com$|^youtu\.be$/, 'youtube'], [/(^|\.)github\.com$/, 'github'], [/(^|\.)tiktok\.com$/, 'tiktok']];
export const origineDaHost = (h) => { h = String(h || '').toLowerCase(); if (!h) return ''; return (ORIGINI.find(([r]) => r.test(h)) || [null, 'altro-sito'])[1]; };
export const pulisciOrigine = (x) => String(x || '').toLowerCase().replace(/[^a-z0-9-]/g, '').slice(0, 30);
export const ROBOT = /HeadlessChrome|Playwright|bot\b|crawler|spider|Lighthouse|PTST|curl\//i;
const ID_PROPOSTA = /^prop-[a-z0-9]{8}$/;           // codice dei casi proposti dagli iscritti
const DURATA = 60 * 60 * 24 * 30; // 30 giorni

// categorie professionali di chi si iscrive (solo informative: i permessi dipendono dal ruolo)
export const CATEGORIE = { specializzando: 'Medico specializzando', radiologo: 'Radiologo', medico: 'Medico di altra specialità',
  studente: 'Studente di medicina', tsrm: 'Tecnico di radiologia (TSRM)', infermiere: 'Infermiere', altro: 'Altro' };
// profilo didattico dalla categoria: decide quali percorsi e quali domande si vedono (6/12: anche studenti di medicina
// e medici di altre specialità, «clinico»; radiologi, specializzandi e altri restano «medico»)
export const profiloDidattico = (categoria) => ({ tsrm: 'tsrm', infermiere: 'infermiere', studente: 'studente', medico: 'clinico' }[categoria] || 'medico');
// 29/12/2026: età e sesso scritti nell'anamnesi («Donna di 56 anni…»), per la lista di lavoro simulata: { s: 'M'|'F', e: anni,
// m: mesi (sotto i 2 anni), f: fascia quando l'età manca }; null se non c'è niente. «Bambino» senza età non dice il sesso.
export function pazienteDalTesto(anamnesi) {
  const t = String(anamnesi || '').slice(0, 320), o = {};
  const eta = t.match(/\b(?:uomo|donna|bambin[oa]|ragazz[oa]|neonat[oa]|lattante|paziente|persona|adult[oa]|(?:ex )?fumat(?:ore|rice)|maschio|femmina|signora?)\b[^.\d]{0,25}?(\d{1,3}) (anni|mesi)\b/i);
  if (eta && !/tra $|\bcon\b|\bda\b/i.test(eta[0].slice(0, -eta[1].length - eta[2].length - 1))) {
    const n = +eta[1]; if (eta[2] === 'mesi') { if (n < 24) o.m = n; else o.e = Math.floor(n / 12); } else if (n > 0 && n < 111) o.e = n;
  }
  const s = t.match(/\b(uomo|maschio|ragazzo|fumatore|donna|femmina|bambina|ragazza|neonata|fumatrice|signora|bambino|neonato)\b/i)?.[1].toLowerCase();
  if (s && !(/^(bambino|neonato)$/.test(s) && o.e == null && o.m == null)) o.s = /^(uomo|maschio|ragazzo|fumatore|bambino|neonato)$/.test(s) ? 'M' : 'F';
  if (o.e == null && o.m == null) { const f = /prescolare|tra 1 e 5 anni/i.test(t) ? 'prescolare' : /bambin/i.test(t) ? 'bambino' : /mezza età/i.test(t) ? 'mezza' : /anzian/i.test(t) ? 'anziano' : /giovane/i.test(t) ? 'giovane' : ''; if (f) o.f = f; }
  return Object.keys(o).length ? o : null;
}
// password: scrypt con sale casuale → "s1$sale$impronta"
export function improntaPassword(pw) {
  const sale = randomBytes(16);
  return `s1$${sale.toString('hex')}$${scryptSync(String(pw), sale, 32).toString('hex')}`;
}
export function verificaPassword(pw, conservata) {
  const [v, sale, h] = String(conservata || '').split('$');
  if (v !== 's1' || !sale || !h) return false;
  const x = scryptSync(String(pw), Buffer.from(sale, 'hex'), 32), y = Buffer.from(h, 'hex');
  return x.length === y.length && timingSafeEqual(x, y);
}
export const passwordValida = (p) => typeof p === 'string' && p.length >= 10 && p.length <= 200 && /[A-Za-z]/.test(p) && /[^A-Za-z]/.test(p);
// gettoni monouso per conferma dell'email e nuova password: nel link "id.gettone", sul server solo l'impronta
const improntaGettone = (t) => createHash('sha256').update('quiz-gettone:' + String(t)).digest('hex');
function nuovoGettone(ore) {
  const t = randomBytes(24).toString('base64url');
  return { t, salvato: { h: improntaGettone(t), scad: Date.now() + ore * 3600000 } };
}
function gettoneValido(salvato, t) {
  return !!(salvato?.h && salvato.scad > Date.now() && t && uguali(salvato.h, improntaGettone(t)));
}
export function generaCodice() {
  const c = 'abcdefghijkmnopqrstuvwxyz23456789';
  let s = '';
  for (let i = 0; i < 12; i++) { s += c[randomInt(c.length)]; if (i % 4 === 3 && i < 11) s += '-'; }
  return s;
}
function uguali(a, b) {
  const x = Buffer.from(String(a)), y = Buffer.from(String(b));
  return x.length === y.length && timingSafeEqual(x, y);
}
export const firma = (segreto, testo) => createHmac('sha256', segreto).update(testo).digest('hex');
export function creaGettone(segreto, ruolo, id, ora = Math.floor(Date.now() / 1000)) {
  const scad = ora + DURATA;
  return `${ruolo}.${id}.${scad}.${firma(segreto, `${ruolo}.${id}.${scad}`)}`;
}
export function leggiGettone(segreto, gettone, ora = Math.floor(Date.now() / 1000)) {
  const p = String(gettone || '').split('.');
  if (p.length !== 4 || !RUOLI.includes(p[0]) || !ID_OK.test(p[1])) return null;
  const scad = Number(p[2]);
  if (!Number.isFinite(scad) || scad < ora) return null;
  return uguali(firma(segreto, `${p[0]}.${p[1]}.${p[2]}`), p[3]) ? { ruolo: p[0], id: p[1], scad } : null;
}
// Accesso alle immagini per gli studenti (cookie «qc», uno per caso, con Path=/casi/<id>):
// lo rilascia l'API quando si apre un caso visibile ed elenca le cartelle delle serie nascoste,
// che la guardia di CloudFront rifiuta. Senza cookie del caso (bozza, caso mai aperto) niente immagini.
// Valore: id~scadenza~cartella*cartella~firmaHMAC
export function cookieCaso(segreto, id, cartelle, ora = Math.floor(Date.now() / 1000), nome = 'qc') {
  const scad = ora + DURATA, lista = cartelle.filter((c) => /^[A-Za-z0-9_.-]{1,120}$/.test(c)).join('*');
  return `${id}~${scad}~${lista}~${firma(segreto, `${nome}.${id}.${scad}.${lista}`)}`;
}
export function cartelleNascoste(serie, nascoste) {
  const dir = (s) => String(s?.files?.[0] || '').split('/').slice(0, -1).join('/').replace(/^serie\//, '');
  const vis = new Set((serie || []).filter((s, i) => !nascoste.includes(i)).flatMap((s) => (s.files || []).map((f) => f.split('/').slice(0, -1).join('/').replace(/^serie\//, ''))));
  return [...new Set(nascoste.map((i) => dir(serie?.[i])).filter((d) => d && !d.includes('/') && !vis.has(d)))];
}
function cookie(headers) {
  const h = headers || {};
  const m = [h.cookie, h.Cookie].filter(Boolean).join('; ').match(/(?:^|;\s*)quiz=([^;]+)/);
  return m ? m[1] : '';
}

export function valuta(caso, scelte) {
  const opz = caso.opzioni || [];
  const sel = new Set((scelte || []).map(Number).filter((i) => Number.isInteger(i) && i >= 0 && i < opz.length));
  let tp = 0, fp = 0, giuste = 0;
  const esito = opz.map((o, i) => {
    const s = sel.has(i), ok = !!o.corretta;
    if (ok) giuste++;
    if (s && ok) tp++; if (s && !ok) fp++;
    return { indice: i, stato: s && ok ? 'corretta' : s ? 'errata' : ok ? 'mancata' : 'neutra', nota: o.nota || '' };
  });
  const punteggio = giuste ? Math.round(Math.max(0, (tp - fp) / giuste) * 100) : 0;
  // referto guidato per distretti: punteggio di ogni distretto, con la stessa formula
  const sezioni = (caso.sezioni || []).map((z, k) => {
    let a = 0, b = 0, g = 0;
    opz.forEach((o, i) => { if (o.sezione !== k) return; if (o.corretta) g++; if (sel.has(i) && o.corretta) a++; if (sel.has(i) && !o.corretta) b++; });
    return { nome: z.nome, punteggio: g ? Math.round(Math.max(0, (a - b) / g) * 100) : (b ? 0 : 100), perfetta: a === g && b === 0 };
  });
  return { esito, punteggio, ...(sezioni.length ? { sezioni } : {}), perfetta: tp === giuste && fp === 0, spiegazione: caso.spiegazione || '',
    scelteTesti: [...sel].sort((a, b) => a - b).map((i) => opz[i].testo) };
}

// Tipo di ogni opzione: il reperto principale, un reperto secondario (entrambi corretti) o un distrattore.
// Per i casi scritti prima che esistesse il campo: la prima opzione corretta è il principale.
export const TIPI = ['principale', 'secondario', 'distrattore'];
export function tipoOpzione(opzioni, i) {
  const o = opzioni[i];
  if (TIPI.includes(o?.tipo)) return o.tipo;
  if (!o?.corretta) return 'distrattore';
  return opzioni.findIndex((x) => x.corretta) === i ? 'principale' : 'secondario';
}
export const LIVELLI_SICUREZZA = ['sicuro', 'probabile', 'ipotesi'];
export const DISCREPANZE = ['nessuna', 'minore', 'maggiore'];
// sessioni con referti riletti dal docente (discrepanze): turno di guardia e lista di lavoro simulata
const CON_REVISIONE = ['guardia', 'lista'];
// turno di guardia: per ogni caso del turno la risposta data durante il turno e la discrepanza segnata dal docente
export function esitoGuardia(e, righe) {
  const mie = righe.filter((x) => x.account === e.account && e.casi.some((c) => c.id === x.caso) && String(x.data) >= String(e.inizio || '') && String(x.data) <= String(e.data));
  const casi = e.casi.map((c) => { const x = mie.filter((y) => y.caso === c.id).pop(); const d = x?.dettagli?.revisione?.discrepanza || null;
    return { ...c, ...(x ? { risposta: x.id } : {}), ...(d ? { discrepanza: d } : {}), ...(x?.dettagli?.revisione?.commento ? { commento: x.dettagli.revisione.commento } : {}) }; });
  const conta = (k) => casi.filter((c) => c.discrepanza === k).length;
  return { ...e, casi, discrepanze: { maggiori: conta('maggiore'), minori: conta('minore'), nessuna: conta('nessuna'), daRivedere: casi.filter((c) => c.risposta && !c.discrepanza).length } };
}
// 6/12/2026 screening: confronto con tutti i lettori (richiesta di un radiologo di screening: come nei corsi olandesi,
// lo score del corsista accanto alla media storica dei partecipanti). Primo tentativo di ogni iscritto (non
// l'amministratore, non chi chiede) per ogni esame di screening: quante letture e quanti richiami (Positivo o Incerto).
// Per lettore (almeno MIN_LETTORE esami letti): sensibilità e specificità, per il percentile. Solo numeri, mai nomi.
export const MIN_LETTORE = 10;
export function confrontoScreening(righe, casiScreening, escludi = '') {
  const primi = new Map();
  for (const x of [...righe].sort((a, b) => String(a.data).localeCompare(String(b.data)))) {
    if (!x?.account || x.account === escludi || String(x.account).startsWith('eliminato') || x.ruolo === 'admin' || !casiScreening[x.caso]) continue;
    const k = `${x.account}|${x.caso}`; if (!primi.has(k)) primi.set(k, x);
  }
  const casi = {}, lettori = {};
  for (const x of primi.values()) {
    const richiamo = /(^|\| )(Positivo|Incerto)/.test(String(x.scelte || ''));
    const c = (casi[x.caso] ||= { n: 0, r: 0 }); c.n++; if (richiamo) c.r++;
    const cl = casiScreening[x.caso], t = (lettori[x.account] ||= { n: 0, tp: 0, fn: 0, tn: 0, fp: 0 }); t.n++;
    if (cl === 'cancro') { if (richiamo) t.tp++; else t.fn++; } else if (cl === 'normale') { if (richiamo) t.fp++; else t.tn++; }
  }
  const per = Object.values(lettori).filter((t) => t.n >= MIN_LETTORE && t.tp + t.fn && t.tn + t.fp)
    .map((t) => ({ sens: Math.round(100 * t.tp / (t.tp + t.fn)), spec: Math.round(100 * t.tn / (t.tn + t.fp)), rr: Math.round(100 * (t.tp + t.fp) / (t.tp + t.fn + t.tn + t.fp)) }));
  return { casi, lettori: per, minimo: MIN_LETTORE };
}
// confronto anonimo con i colleghi: per metodica, dal primo tentativo di ogni caso a scelta multipla.
// sensibilità = reperti presenti indicati / reperti presenti; specificità = distrattori evitati / distrattori
// (le affermazioni sulla tecnica non contano). Solo persone con almeno 3 casi nella metodica.
export function letturaPerArea(righe, casiPerId) {
  const primi = {}; for (const x of [...righe].sort((a, b) => String(a.data).localeCompare(String(b.data)))) {
    if (!x.account || String(x.account).startsWith('eliminato') || x.ruolo === 'admin' || !(x.opzioni || []).length) continue;
    const k = `${x.account}|${x.caso}`; if (!primi[k]) primi[k] = x; }
  const per = {};        // area → account → contatori
  for (const x of Object.values(primi)) {
    const c = casiPerId[x.caso]; if (!c) continue;
    const area = normalizzaMetodica(c.modalita); if (!area) continue;
    const t = ((per[area] ||= {})[x.account] ||= { casi: 0, punti: 0, vp: 0, fn: 0, fp: 0, vn: 0 });
    t.casi++; t.punti += Number(x.punteggio) || 0;
    for (const o of x.opzioni) {
      if (Number.isInteger(o.z) && /tecnica/i.test(c.sezioni?.[o.z]?.nome || '')) continue;
      if (o.tipo === 'distrattore') { if (o.s) t.fp++; else t.vn++; } else if (o.s) t.vp++; else t.fn++;
    }
  }
  const out = {};
  for (const [area, acc] of Object.entries(per)) {
    out[area] = Object.fromEntries(Object.entries(acc).filter(([, t]) => t.casi >= 3).map(([id, t]) => [id, { casi: t.casi, media: Math.round(t.punti / t.casi),
      sens: t.vp + t.fn ? Math.round(100 * t.vp / (t.vp + t.fn)) : null, spec: t.fp + t.vn ? Math.round(100 * t.vn / (t.fp + t.vn)) : null }]));
  }
  return out;
}
const mediana = (l) => { const v = l.filter((x) => x != null).sort((a, b) => a - b); if (!v.length) return null; const m = v.length >> 1; return v.length % 2 ? v[m] : Math.round((v[m - 1] + v[m]) / 2); };
export function normalizzaMetodica(m) {
  const t = String(m || '').toLowerCase();
  if (/mammo|tomosin/.test(t)) return 'Mammografia';
  if (/eco/.test(t)) return 'Ecografia';
  if (/^tc|tomografia comp|\bct\b/.test(t)) return 'TC';
  if (/^rm|risonanza|\bmr\b/.test(t)) return 'RM';
  if (/^rx|radiograf|^cr$|^dx$|opt|ortopan/.test(t)) return 'RX';
  if (/pet|nucleare|scint/.test(t)) return 'Medicina nucleare';
  if (/^angiograf|coronarograf|^xa$|\bdsa\b/.test(t)) return 'Angiografia';
  return t ? m : '';
}
export function confrontoColleghi(per, mio) {
  return Object.entries(per).map(([area, acc]) => {
    const io = acc[mio], altri = Object.entries(acc).filter(([id]) => id !== mio).map(([, t]) => t);
    const base = { area, colleghi: altri.length };
    if (!io) return { ...base, casi: 0 };
    const ok = altri.length >= 5;           // sotto 5 colleghi niente confronto: i dati sarebbero riconoscibili
    return { ...base, casi: io.casi, media: io.media, sens: io.sens, spec: io.spec,
      ...(ok ? { percentile: Math.round(100 * altri.filter((t) => t.media < io.media).length / altri.length + 50 * altri.filter((t) => t.media === io.media).length / altri.length),
        mediaColleghi: mediana(altri.map((t) => t.media)), sensColleghi: mediana(altri.map((t) => t.sens)), specColleghi: mediana(altri.map((t) => t.spec)) } : {}) };
  }).filter((x) => x.casi || x.colleghi >= 5).sort((a, b) => b.casi - a.casi);
}
export function letturaAggregata(per) {
  return Object.entries(per).map(([area, acc]) => { const l = Object.values(acc);
    return l.length >= 5 ? { area, persone: l.length, media: mediana(l.map((t) => t.media)), sens: mediana(l.map((t) => t.sens)), spec: mediana(l.map((t) => t.spec)) } : null; }).filter(Boolean);
}
// Temi delle risposte: per trovare i punti deboli («sbagli spesso le basi polmonari nelle TC dell'addome»).
// Il tema viene dal nome della sezione (tecnica, conclusioni) o dal testo dell'opzione; il primo che combacia vince.
export const TEMI = [
  ['tecnica', 'Tecnica dell\'esame', /tecnica/i, null],
  ['conclusioni', 'Conclusioni', /conclusion/i, null],
  ['dispositivi', 'Dispositivi, cateteri e protesi', null, /catetere|sondino|drenagg|pacemaker|defibrillat|elettrocatetere|protes|vit[ei]\b|chiod|placc|impiant|cementoplast|tubo endotrach|clip\b|stent/i],
  ['basi', 'Basi polmonari e torace nelle immagini dell\'addome', null, /basi polmonari|bas[ei] (del |dei )?polmon/i],
  ['pleura', 'Pleura e versamenti', null, /versament|pleur|pneumotorace/i],
  ['polmoni', 'Polmoni e noduli', null, /polmon|nodul[oi] (solid|polm|subpleur)|addensament|vetro smerigliato|interstiz|enfisema|bronc/i],
  ['linfonodi', 'Linfonodi', null, /linfonod|adenopat|linfoadenopat/i],
  ['vasi', 'Vasi', null, /aort|arteri|vena\b|vene\b|venos[oa]|embol|aneurism|tromb|dissezion|calcificazioni ateromas/i],
  ['encefalo', 'Encefalo', null, /encefal|ventricol|ischemi|emorrag|sostanza bianca|lacun|cerebr|subaracnoid|midline|linea mediana/i],
  ['midollo', 'Rachide, midollo e canale', null, /midoll|canale vertebrale|sacco durale|radic|forami|ernia|protrusion|disc[oh]/i],
  ['ossa', 'Ossa e scheletro', null, /oss[ea]|osse[oi]|vertebr|soma|somi|cost[ae]\b|frattur|cedim|osteo|scheletr|articol|femor|bacino|anca|spalla|ginocch|lit/i],
  ['fegato', 'Fegato, vie biliari e pancreas', null, /fegat|epatic|biliar|coledoc|colecist|pancrea|wirsung/i],
  ['reni', 'Reni, surreni e vie urinarie', null, /\bren[ei]\b|renal|surren|uret|vescic|calcol|idronefros|pielo/i],
  ['intestino', 'Stomaco, intestino e peritoneo', null, /stomac|intestin|colon|ansa|anse|appendic|diverticol|peritone|ascite|aria libera|pneumoperit|occlusion/i],
  ['mammella', 'Mammella', null, /mammell|BI-RADS|microcalcific|capezzol|ascell|seno\b|ghiandolar/i],
  ['cuore', 'Cuore e mediastino', null, /cuore|cardi|pericard|mediastin|ilo\b|ili\b/i],
];
export function temaOpzione(testo, nomeSezione = '') {
  for (const [k, nome, reSez, reTesto] of TEMI) if ((reSez && reSez.test(nomeSezione)) || (reTesto && reTesto.test(testo))) return { k, nome };
  return { k: 'altro', nome: 'Altri reperti' };
}
const METODICA_BREVE = (c) => [c?.modalita || '', c?.distretto || ''].filter(Boolean).join(' ');
// errori per tema e per tipo di esame dalle istantanee delle risposte: reperti attesi non scelti e distrattori scelti
export function analisiTemi(righe, casiPerId) {
  const out = {};
  for (const r of righe) {
    const c = casiPerId[r.caso]; if (!c || !Array.isArray(r.opzioni) || !r.opzioni.length) continue;
    const zona = METODICA_BREVE(c);
    for (const o of r.opzioni) {
      const atteso = o.tipo !== 'distrattore';
      const sez = Number.isInteger(o.z) ? c.sezioni?.[o.z]?.nome || '' : '';
      const t = temaOpzione(o.t || '', sez); if (t.k === 'conclusioni') continue;
      const key = `${t.k}|${zona}`;
      const x = (out[key] ||= { tema: t.k, nome: t.nome, zona, prove: 0, errori: 0, mancati: 0, sbagliati: 0, casi: new Set() });
      if (atteso) { x.prove++; if (!o.s) { x.errori++; x.mancati++; x.casi.add(r.caso); } }
      else if (o.s) { x.prove++; x.errori++; x.sbagliati++; x.casi.add(r.caso); }
    }
  }
  return Object.values(out).map((x) => ({ ...x, casi: [...x.casi], perc: x.prove ? Math.round(x.errori / x.prove * 100) : 0 }));
}
// casi che allenano un tema in un tipo di esame: reperti attesi di quel tema, esame dello stesso tipo
export function casiPerTema(casi, tema, zona) {
  return casi.filter((c) => METODICA_BREVE(c) === zona && (c.opzioni || []).some((o, i) => o.corretta
    && temaOpzione(o.testo, Number.isInteger(o.sezione) ? c.sezioni?.[o.sezione]?.nome || '' : '').k === tema)).map((c) => c.id);
}
// statistiche personali dello studente: errori ricorrenti per esame (metodica e distretto) e per tipo di reperto,
// andamento nel tempo e ripasso mirato sui punti deboli. Contano i primi tentativi (come nel confronto con i colleghi).
export function statisticheStudente(mie, casiPerId, visibili) {
  const ord = [...mie].sort((a, b) => String(a.data).localeCompare(String(b.data)));
  const primi = {}, migliore = {};
  for (const r of ord) { if (!primi[r.caso]) primi[r.caso] = r; migliore[r.caso] = Math.max(migliore[r.caso] ?? 0, Number(r.punteggio) || 0); }
  const P = Object.values(primi).filter((r) => casiPerId[r.caso]);
  const tecnica = (c, o) => Number.isInteger(o.z) && /tecnica/i.test(c.sezioni?.[o.z]?.nome || '');
  // casi da proporre: prima quelli già sbagliati (da rifare), poi quelli non ancora svolti, dai più semplici
  const ORD = { Base: 0, Intermedio: 1, Avanzato: 2 };
  const daProporre = (ids) => { const vis = new Set(visibili.map((c) => c.id)), dif = Object.fromEntries(visibili.map((c) => [c.id, ORD[c.difficolta] ?? 1]));
    const l = [...new Set(ids)].filter((id) => vis.has(id) && (migliore[id] ?? -1) < 90);
    return l.sort((a, b) => ((migliore[a] ?? -1) >= 0 ? 0 : 1) - ((migliore[b] ?? -1) >= 0 ? 0 : 1) || (dif[a] - dif[b])).slice(0, 10); };
  // per esame
  const aree = {}; let vp = 0, fn = 0, fp = 0, vn = 0, punti = 0;
  for (const r of P) {
    const c = casiPerId[r.caso], zona = METODICA_BREVE(c) || 'Altro';
    const a = (aree[zona] ||= { zona, casi: 0, punti: 0, perfetti: 0, vp: 0, fn: 0, fp: 0, vn: 0 });
    a.casi++; a.punti += Number(r.punteggio) || 0; punti += Number(r.punteggio) || 0; if (r.perfetta) a.perfetti++;
    for (const o of r.opzioni || []) { if (tecnica(c, o)) continue; if (o.tipo === 'distrattore') { if (o.s) { a.fp++; fp++; } else { a.vn++; vn++; } } else if (o.s) { a.vp++; vp++; } else { a.fn++; fn++; } }
  }
  const pc = (x, y) => (x + y ? Math.round(100 * x / (x + y)) : null);
  const perEsame = Object.values(aree).map((a) => ({ zona: a.zona, casi: a.casi, media: Math.round(a.punti / a.casi), perfetti: a.perfetti, mancati: a.fn, inventati: a.fp,
    sens: pc(a.vp, a.fn), spec: pc(a.vn, a.fp), ripasso: daProporre(visibili.filter((c) => METODICA_BREVE(c) === a.zona).map((c) => c.id)) })).sort((x, y) => x.media - y.media);
  // per tipo di reperto e incrocio tipo × esame
  const matrice = analisiTemi(P, casiPerId).filter((t) => t.prove && t.tema !== 'tecnica');
  const temi = {};
  for (const t of matrice) { const x = (temi[t.tema] ||= { tema: t.tema, nome: t.nome, prove: 0, errori: 0, mancati: 0, sbagliati: 0, zone: [] }); x.prove += t.prove; x.errori += t.errori; x.mancati += t.mancati; x.sbagliati += t.sbagliati; if (t.errori) x.zone.push({ zona: t.zona, perc: t.perc, errori: t.errori, prove: t.prove }); }
  const perTema = Object.values(temi).map((x) => ({ ...x, perc: x.prove ? Math.round(x.errori / x.prove * 100) : 0, zone: x.zone.sort((a, b) => b.perc - a.perc).slice(0, 3) })).sort((a, b) => b.perc - a.perc || b.errori - a.errori);
  // esempi degli errori (le frasi delle risposte), dai più recenti
  const esempi = {};
  for (const r of [...P].reverse()) { const c = casiPerId[r.caso], zona = METODICA_BREVE(c);
    for (const o of r.opzioni || []) { if (tecnica(c, o)) continue; const atteso = o.tipo !== 'distrattore'; if (atteso ? o.s : !o.s) continue;
      const t = temaOpzione(o.t || '', Number.isInteger(o.z) ? c.sezioni?.[o.z]?.nome || '' : ''); if (t.k === 'conclusioni' || t.k === 'tecnica') continue; const k = `${t.k}|${zona}`;
      if ((esempi[k] ||= []).length < 3) esempi[k].push({ caso: r.caso, testo: String(o.t || '').slice(0, 160), tipo: atteso ? 'mancato' : 'inventato' }); } }
  // punti deboli: tipo di reperto in un esame con almeno 3 prove, 2 errori e il 30% di errori; con i casi per il ripasso mirato
  const deboli = matrice.filter((t) => t.tema !== 'altro' && t.prove >= 3 && t.errori >= 2 && t.perc >= 30).sort((a, b) => b.perc - a.perc || b.errori - a.errori).slice(0, 6)
    .map((t) => ({ tema: t.tema, nome: t.nome, zona: t.zona, prove: t.prove, errori: t.errori, mancati: t.mancati, sbagliati: t.sbagliati, perc: t.perc,
      esempi: esempi[`${t.tema}|${t.zona}`] || [], casi: daProporre([...t.casi, ...casiPerTema(visibili, t.tema, t.zona)]) }));
  // andamento mensile dei primi tentativi
  const mesi = {}; for (const r of P) { const m = String(r.data).slice(0, 7); const x = (mesi[m] ||= { mese: m, n: 0, punti: 0 }); x.n++; x.punti += Number(r.punteggio) || 0; }
  const andamento = Object.values(mesi).sort((a, b) => a.mese.localeCompare(b.mese)).slice(-12).map((x) => ({ mese: x.mese, casi: x.n, media: Math.round(x.punti / x.n) }));
  return { risposte: mie.length, casi: P.length, media: P.length ? Math.round(punti / P.length) : null, sens: pc(vp, fn), spec: pc(vn, fp), mancati: fn, inventati: fp,
    perEsame, perTema, matrice: matrice.map(({ tema, nome, zona, prove, errori, perc }) => ({ tema, nome, zona, prove, errori, perc })), deboli, andamento };
}
const numero = (v, max) => { const n = Number(v); return Number.isFinite(n) && n >= 0 ? Math.min(n, max) : 0; };
export function pulisciDettagli(d) {
  d = d && typeof d === 'object' ? d : {};
  return {
    // 17/12/2026: il tempo passato sul caso non si conta più (né si salva)
    serie: (Array.isArray(d.serie) ? d.serie : []).slice(0, 50).map((x) => ({
      descrizione: String(x?.descrizione || '').slice(0, 80), viste: Math.round(numero(x?.viste, 5000)), totale: Math.round(numero(x?.totale, 5000)) })),
    mpr: !!d.mpr, mip: !!d.mip, vr: !!d.vr, misure: Math.round(numero(d.misure, 1000)), finestra: Math.round(numero(d.finestra, 10000)),
    roi: Math.round(numero(d.roi, 1000)), angoli: Math.round(numero(d.angoli, 1000)), confronto: !!d.confronto, allineamenti: Math.round(numero(d.allineamenti, 1000)), fusione: !!d.fusione,
    referto: String(d.referto || '').slice(0, 4000),
    // checklist di lettura: zone spuntate prima di rispondere
    ...(d.checklist && typeof d.checklist === 'object' ? { checklist: { tipo: String(d.checklist.tipo || '').slice(0, 20), fatte: Math.round(numero(d.checklist.fatte, 50)), totale: Math.round(numero(d.checklist.totale, 50)),
      mancanti: (Array.isArray(d.checklist.mancanti) ? d.checklist.mancanti : []).slice(0, 20).map((x) => String(x || '').slice(0, 120)) } } : {}),
    ...(pulisciComunicazioneFatta(d.comunicazione) ? { comunicazione: pulisciComunicazioneFatta(d.comunicazione) } : {}),
    // scale compilate dallo studente (confrontate con quelle del docente)
    scale: pulisciScale(d.scale).map(({ id, valori, valore, testo }) => ({ id, valori, valore, testo: testo.slice(0, 500) })),
    profili: Math.round(numero(d.profili, 1000)), sottrazione: !!d.sottrazione, note: Math.round(numero(d.note, 1000)),
    // immagini chiave scelte dallo studente: serie, immagine e testo delle annotazioni
    chiavi: (Array.isArray(d.chiavi) ? d.chiavi : []).slice(0, 12).map((x) => ({ s: String(x?.s || '').slice(0, 80), i: Math.round(numero(x?.i, 100000)),
      n: (Array.isArray(x?.n) ? x.n : []).slice(0, 6).map((t) => String(t || '').slice(0, 200)),
      // didascalia e vista (per riaprire l'immagine dal docente): serie, finestra, zoom, spostamento, rotazione, specchio
      ...(x?.d ? { d: String(x.d).slice(0, 200) } : {}),
      ...(x?.si != null && String(x.si).length <= 40 ? { si: String(x.si) } : {}),
      ...(Number.isFinite(+x?.ww) && +x.ww > 0 ? { wc: Math.round(Math.max(-100000, Math.min(100000, +x.wc || 0))), ww: Math.round(Math.min(200000, +x.ww)) } : {}),
      ...(Number.isFinite(+x?.z) && +x.z > 0 ? { z: Math.round(Math.min(50, +x.z) * 1000) / 1000, px: Math.round(Math.max(-1e5, Math.min(1e5, +x.px || 0))), py: Math.round(Math.max(-1e5, Math.min(1e5, +x.py || 0))) } : {}),
      ...([90, 180, 270].includes(+x?.r) ? { r: +x.r } : {}), ...(x?.f ? { f: 1 } : {}),
      // 1.294: immagine chiave di un vetrino (indice, centro in pixel, µm per pixel dello schermo o scala, rotazione, piano focale, ritaglio)
      ...(x?.vt && typeof x.vt === 'object' ? { vt: vistaVetrino(x.vt) } : {}) })),
  };
}

// ---- richiesta clinica, precedenti, comunicazione dell'esito
const PRIORITA_RICH = ['PS', 'R', 'U', 'B', 'D', 'P'];
const testoBreve = (x, n) => String(x ?? '').replace(/[\u0000-\u0008\u000b-\u001f]/g, '').slice(0, n);
function pulisciRichiesta(r) {
  if (!r || typeof r !== 'object') return null;
  const out = { reparto: testoBreve(r.reparto, 80), priorita: PRIORITA_RICH.includes(r.priorita) ? r.priorita : '',
    lab: (Array.isArray(r.lab) ? r.lab : []).slice(0, 20).map((x) => [testoBreve(x?.[0], 60), testoBreve(x?.[1], 60)]).filter(([n, v]) => n.trim() && v.trim()),
    allergie: testoBreve(r.allergie, 200), farmaci: testoBreve(r.farmaci, 300), dispositivi: testoBreve(r.dispositivi, 200), gravidanza: testoBreve(r.gravidanza, 80) };
  return out.reparto || out.priorita || out.lab.length || out.allergie || out.farmaci || out.dispositivi || out.gravidanza ? out : null;
}
// 7/12/2026: informazioni per ogni studio del caso (id «n|regione» come nel visualizzatore): quando è stato fatto, testo o
// anamnesi mostrati quando lo studente apre lo studio, esame precedente con il suo referto, studio «a tappe» (si apre dopo la risposta)
function pulisciStudiInfo(l) {
  return (Array.isArray(l) ? l : []).filter((x) => x && /^\d{1,3}\|[^<>\u0000-\u001f]{0,60}$/.test(String(x.id || ''))).slice(0, 20).map((x) => ({ id: String(x.id),
    ...(String(x.quando || '').trim() ? { quando: testoBreve(x.quando, 60).trim() } : {}), ...(String(x.testo || '').trim() ? { testo: testoBreve(x.testo, 4000).trim() } : {}),
    ...(x.precedente === true ? { precedente: true } : {}), ...(x.precedente === true && String(x.referto || '').trim() ? { referto: testoBreve(x.referto, 6000).trim() } : {}),
    ...(x.tappa === true ? { tappa: true } : {}) })).filter((x) => Object.keys(x).length > 1);
}
function pulisciPrecedenti(l) {
  return (Array.isArray(l) ? l : []).slice(0, 10).map((x) => ({ data: testoBreve(x?.data, 40), esame: testoBreve(x?.esame, 120), referto: testoBreve(x?.referto, 6000),
    ...(Number.isInteger(x?.serie) && x.serie >= 0 ? { serie: x.serie } : {}), ...(x?.didattico ? { didattico: true } : {}) })).filter((x) => x.referto.trim());
}
export const LIVELLI_COM = ['nessuna', 'differita', 'urgente', 'immediata'];
const DEST_COM = ['richiedente', 'ps', 'mmg', 'paziente'];
function pulisciComunicazione(c) {
  if (!c || typeof c !== 'object' || !LIVELLI_COM.includes(c.livello)) return null;
  return { livello: c.livello, accettabili: (Array.isArray(c.accettabili) ? c.accettabili : []).filter((x) => LIVELLI_COM.includes(x) && x !== c.livello),
    destinatari: (Array.isArray(c.destinatari) ? c.destinatari : ['richiedente']).filter((x) => DEST_COM.includes(x)),
    parole: (Array.isArray(c.parole) ? c.parole : []).slice(0, 8).map((x) => testoBreve(x, 40).toLowerCase()).filter(Boolean), motivo: testoBreve(c.motivo, 1000) };
}
function pulisciComunicazioneFatta(c) {
  if (!c || typeof c !== 'object' || !LIVELLI_COM.includes(c.livello)) return null;
  return { livello: c.livello, a: DEST_COM.includes(c.a) ? c.a : '', come: ['telefono', 'messaggio', 'referto'].includes(c.come) ? c.come : '',
    testo: testoBreve(c.testo, 600), dopo_s: Math.round(numero(c.dopo_s, 86400)) };
}
// esito critico: livello di urgenza giusto, persona giusta, mezzo adatto, contenuto, tempo e traccia nel referto.
// Livelli come le categorie ACR degli «actionable findings»: immediata (minuti), urgente (ore), differita (giorni).
export function valutaComunicazione(atteso, fatto, referto) {
  if (!atteso) return null;
  const f = fatto || { livello: 'nessuna' }, ord = (x) => LIVELLI_COM.indexOf(x), righe = [];
  const ok = (cond, punti, si, no) => { righe.push({ ok: !!cond, testo: cond ? si : no }); return cond ? punti : 0; };
  if (atteso.livello === 'nessuna') {
    const p = f.livello === 'nessuna' ? 100 : 60;
    righe.push({ ok: f.livello === 'nessuna', testo: f.livello === 'nessuna' ? 'Giusto: bastava il referto, nessuna comunicazione urgente.' : 'Il reperto non richiedeva una comunicazione oltre al referto: troppe chiamate tolgono peso a quelle importanti.' });
    return { punteggio: p, atteso: atteso.livello, fatto: f.livello, motivo: atteso.motivo, righe };
  }
  if (f.livello === 'nessuna') {
    righe.push({ ok: false, testo: `L'esito andava comunicato (${atteso.livello}): il solo referto non basta.` });
    return { punteggio: atteso.accettabili.includes('nessuna') ? 50 : 0, atteso: atteso.livello, fatto: f.livello, motivo: atteso.motivo, righe };
  }
  let p = 0;
  const dist = Math.abs(ord(f.livello) - ord(atteso.livello));
  if (f.livello === atteso.livello) p += ok(true, 35, 'Urgenza giusta.', '');
  else if (atteso.accettabili.includes(f.livello)) p += ok(true, 25, `Urgenza accettabile (attesa: ${atteso.livello}).`, '');
  else { righe.push({ ok: false, testo: `Urgenza da rivedere: attesa ${atteso.livello}, scelta ${f.livello}.` }); p += dist === 1 ? 12 : 0; }
  p += ok(atteso.destinatari.includes(f.a), 20, 'Persona giusta.', `Andava avvisato: ${atteso.destinatari.map((x) => ({ richiedente: 'il medico richiedente / il reparto', ps: 'il medico del Pronto soccorso', mmg: 'il medico di medicina generale', paziente: 'il paziente' }[x])).join(' o ')}.`);
  const servePresto = ['immediata', 'urgente'].includes(atteso.livello);
  p += ok(servePresto ? f.come === 'telefono' : ['telefono', 'messaggio'].includes(f.come), 15, servePresto ? 'Contatto diretto a voce: giusto per un esito urgente.' : 'Mezzo tracciato adatto.', servePresto ? 'Per un esito urgente serve il contatto diretto (telefono), con conferma della ricezione.' : 'Serve una comunicazione tracciata al medico, non solo il referto.');
  const testo = (f.testo || '').toLowerCase(), trov = atteso.parole.filter((w) => testo.includes(w.slice(0, 6)));
  p += ok(!atteso.parole.length || trov.length >= Math.ceil(atteso.parole.length / 2), 15, 'Il messaggio dice il reperto essenziale.', `Nel messaggio manca il reperto essenziale (${atteso.parole.join(', ')}).`);
  const limite = { immediata: 15 * 60, urgente: 60 * 60 }[atteso.livello];
  p += ok(!limite || (f.dopo_s || 0) <= limite, 5, limite ? `Comunicato dopo ${Math.round((f.dopo_s || 0) / 60)} minuti: in tempo.` : 'Tempo adeguato.', `Comunicato dopo ${Math.round((f.dopo_s || 0) / 60)} minuti: troppo tardi (entro ${limite / 60} minuti).`);
  p += ok(/comunicat|avvisat|contattat|informat|riferit[oa] (telefonicamente|al|alla)/i.test(referto || ''), 10, 'La comunicazione è registrata nel referto.', 'Nel referto va scritto a chi, quando e come è stato comunicato l\'esito.');
  return { punteggio: Math.min(100, p), atteso: atteso.livello, fatto: f.livello, motivo: atteso.motivo, righe };
}
// 6/12/2026 domande per profilo: varianti del caso per studenti di medicina («studente»), medici non radiologi («clinico»)
// e tecnici di radiologia («tsrm»). Stesse immagini, domande e soluzioni diverse; scritte nel caso.json dal Mac (campo livelli).
export const LIVELLI_DOMANDE = ['studente', 'clinico', 'tsrm'];
export function casoAlLivello(caso, livello) {
  const v = LIVELLI_DOMANDE.includes(livello) ? caso?.livelli?.[livello] : null;
  if (!v || !Array.isArray(v.opzioni) || v.opzioni.length < 2) return caso;
  const { comunicazione: _c, scelte: _s, livelli: _l, localizza: _z, localizza_modo: _m, ...resto } = caso;
  const out = { ...resto, domanda: v.domanda || caso.domanda, opzioni: v.opzioni, spiegazione: v.spiegazione || caso.spiegazione, livelloDomande: livello };
  if (Array.isArray(v.sezioni) && v.sezioni.length) out.sezioni = v.sezioni; else delete out.sezioni;
  if (v.regola) out.regola = v.regola;
  return out;
}
const nSezioni = (d) => (Array.isArray(d.sezioni) ? Math.min(d.sezioni.filter((z) => String(z?.nome || '').trim()).length === d.sezioni.length ? d.sezioni.length : 0, 12) : 0);
// 7/12: riferimenti del caso. Ogni voce: tipo (n = linea guida nazionale, i = internazionale, l = letteratura),
// citazione, DOI facoltativo (10.xxx/…) e indirizzo facoltativo (solo https)
export const pulisciRiferimenti = (l) => (Array.isArray(l) ? l : []).filter((x) => x && String(x.testo || '').trim()).slice(0, 20).map((x) => ({
  tipo: ['n', 'i', 'l'].includes(x.tipo) ? x.tipo : 'l', testo: String(x.testo).replace(/[\u0000-\u001f<>]/g, ' ').trim().slice(0, 400),
  ...(/^10\.\d{4,9}\/\S+$/.test(String(x.doi || '')) ? { doi: String(x.doi).slice(0, 200) } : {}),
  ...(/^https:\/\/[^\s<>"]+$/.test(String(x.url || '')) ? { url: String(x.url).slice(0, 300) } : {}) }));
// caso già normalizzato → [caso senza dati personali nei testi, null o { n, riassunto } per l'avviso all'autore].
// «pubblico»: il caso salvato viene da un dataset pubblico (deciso dal caso già salvato, non da ciò che arriva) → resta com'è
const senzaDatiPersonali = (c, pubblico = false) => {
  if (pubblico) return [c, null];
  const r = pulisciTestiCaso(c);
  return [r.caso, r.trovati.length ? { n: r.trovati.length, riassunto: riassuntoDatiPersonali(r.trovati) } : null];
};
// 8/12: linee guida e letteratura di un caso senza riferimenti propri (caso nuovo, anche dall'editor): la regola che
// corrisponde prima nel titolo interno, titolo, quesito, modalità e distretto (stesse regole di assegna_casi.py)
export function riferimentiPredefiniti(c) {
  const voci = (k) => k.map((x) => RIF_VOCI[x]).filter(Boolean).sort((a, b) => 'nil'.indexOf(a.tipo) - 'nil'.indexOf(b.tipo));
  if (c?.screening && typeof c.screening === 'object') return voci(RIF_REGOLE[c.screening.livello === 2 ? 0 : 1][1]);
  const t = ['titolo_interno', 'titolo', 'quesito', 'modalita', 'distretto'].map((k) => String(c?.[k] || '')).join(' ');
  let meglio = null;
  RIF_REGOLE.forEach(([re, k]) => { const m = new RegExp(re, 'i').exec(t); if (m && (!meglio || m.index < meglio[0])) meglio = [m.index, k]; });
  return voci(meglio ? meglio[1] : RIF_DISTRETTI[c?.distretto] || RIF_PREDEFINITI);
}
const pulisciCaso = (id, d) => ({
  id,
  titolo: String(d.titolo || '').slice(0, 200),
  // titolo con la diagnosi, solo per gli autori: agli studenti si mostrano esame e sospetto clinico
  ...(d.titolo_interno ? { titolo_interno: String(d.titolo_interno).slice(0, 200) } : {}),
  distretto: String(d.distretto || '').slice(0, 80),
  // sospetto clinico breve (per la ricerca nell'elenco), es. «nodulo mammario palpabile»
  quesito: String(d.quesito || '').slice(0, 200),
  modalita: String(d.modalita || '').slice(0, 20),
  // 16/12/2026: modello di referto strutturato scelto dall'autore (id di modelli-referto.json); assente = assegnazione automatica
  ...(/^[a-z0-9-]{2,40}$/.test(String(d.modello_referto || '')) ? { modello_referto: String(d.modello_referto) } : {}),
  difficolta: String(d.difficolta || '').slice(0, 40),
  anamnesi: String(d.anamnesi || '').slice(0, 20000),
  domanda: String(d.domanda || '').slice(0, 2000),
  opzioni: (Array.isArray(d.opzioni) ? d.opzioni : []).slice(0, 40)
    .map((o) => {
      const tipo = TIPI.includes(o.tipo) ? o.tipo : null;
      return { testo: String(o.testo || '').slice(0, 500), corretta: tipo ? tipo !== 'distrattore' : !!o.corretta,
        ...(tipo ? { tipo } : {}), nota: String(o.nota || '').slice(0, 2000),
        ...(Number.isInteger(o.sezione) && o.sezione >= 0 && o.sezione < nSezioni(d) ? { sezione: o.sezione } : {}) };
    })
    .filter((o) => o.testo.trim()),
  // referto guidato: distretti in ordine (es. encefalo → torace → addome), ognuno con la sua domanda
  ...(nSezioni(d) ? { sezioni: d.sezioni.slice(0, 12).map((z) => ({ nome: String(z?.nome || '').slice(0, 80), domanda: String(z?.domanda || '').slice(0, 500),
    ...(Number.isInteger(z?.serie) && z.serie >= 0 ? { serie: z.serie } : {}), ...(z?.singola ? { singola: true } : {}),
    // caso a tappe: la serie del distretto resta chiusa finché lo studente non arriva a questa domanda
    ...(z?.scopri && Number.isInteger(z?.serie) && z.serie >= 0 ? { scopri: true } : {}) })) } : {}),
  spiegazione: String(d.spiegazione || '').slice(0, 50000),
  // richiesta clinica (impegnativa) e referti degli esami precedenti, come al lavoro
  ...(pulisciRichiesta(d.richiesta) ? { richiesta: pulisciRichiesta(d.richiesta) } : {}),
  ...(pulisciPrecedenti(d.precedenti).length ? { precedenti: pulisciPrecedenti(d.precedenti) } : {}),
  ...(pulisciStudiInfo(d.studi_info).length ? { studi_info: pulisciStudiInfo(d.studi_info) } : {}),
  // comunicazione dell'esito attesa (esiti critici): livello, destinatari, parole chiave; mai mostrata prima della risposta
  ...(pulisciComunicazione(d.comunicazione) ? { comunicazione: pulisciComunicazione(d.comunicazione) } : {}),
  // appunti per i docenti (fonte dei reperti, cose da verificare): mai mostrati agli studenti
  ...(String(d.nota_docente || '').trim() ? { nota_docente: String(d.nota_docente).slice(0, 5000) } : {}),
  serie_iniziale: Number.isInteger(d.serie_iniziale) ? d.serie_iniziale : null,
  riquadri: Number.isInteger(d.riquadri) && d.riquadri >= 0 && d.riquadri <= 4 ? d.riquadri : 0,
  // serie in ogni riquadro all'apertura e serie nascoste agli studenti (indici di serie.json)
  disposizione: (Array.isArray(d.disposizione) ? d.disposizione : []).filter(Number.isInteger).slice(0, 4),
  serie_nascoste: (Array.isArray(d.serie_nascoste) ? d.serie_nascoste : []).filter(Number.isInteger).slice(0, 500),
  visibile: d.visibile === true,            // in bozza finché il docente non lo pubblica
  ...(d.commentato === true ? { commentato: true } : {}),   // 26/12: condiviso con la spiegazione, senza domande
  ...(d.riservato === true ? { riservato: true } : {}),
  // 18/12: serie che si aprono solo dopo la risposta (indici di serie.json), es. la PET della PET-TC
  ...((Array.isArray(d.serie_dopo) ? d.serie_dopo : []).filter(Number.isInteger).length ? { serie_dopo: d.serie_dopo.filter(Number.isInteger).slice(0, 50) } : {}),
  // vista del reperto per la correzione guidata: serie, immagine, finestra, zoom e un segno (ellisse)
  vista: pulisciVista(d.vista),
  // 1.297 correlazione radio-patologica: immagine radiologica ↔ zona del vetrino, con una nota (mostrata dopo la risposta)
  ...(pulisciCorrelazioni(d.correlazioni).length ? { correlazioni: pulisciCorrelazioni(d.correlazioni) } : {}),
  // 27/12 domanda ponte: dopo la risposta, quale campo di vetrino corrisponde alla lesione (non cambia il punteggio)
  ...(pulisciPonte(d.ponte) ? { ponte: pulisciPonte(d.ponte) } : {}),
  // scale internazionali compilate dal docente (risposta attesa), solo quelle adatte al caso
  ...(pulisciScale(d.scale).length ? { scale: pulisciScale(d.scale) } : {}),
  // domanda sulla figura: lo studente indica il reperto, confrontato con il segno della vista
  ...(d.localizza ? { localizza: true } : {}),
  // 3/12: come si risponde alla domanda sulla figura: clic (assente), contorno del reperto o misura (confronto con quella del docente)
  ...(d.localizza && ['contorno', 'misura'].includes(d.localizza_modo) ? { localizza_modo: d.localizza_modo } : {}),
  // 1.303 zona del reperto sul vetrino (rettangolo in pixel della scansione): domanda sul vetrino e correzione
  ...(pulisciZonaVetrino(d.zona_vetrino) ? { zona_vetrino: pulisciZonaVetrino(d.zona_vetrino) } : {}),
  ...(pulisciSchedaVetrino(d.scheda_vetrino) ? { scheda_vetrino: pulisciSchedaVetrino(d.scheda_vetrino) } : {}),
  // 6/12/2026 screening mammografico di primo livello: mammelle lette ed esito di riferimento (dato solo dopo la risposta)
  ...(pulisciScreening(d.screening) ? { screening: pulisciScreening(d.screening) } : {}),
  // segmentazione con IA (TotalSegmentator) già calcolata: si può nascondere caso per caso
  ...(d.ia === false ? { ia: false } : {}),
  // funzioni per gli studenti scelte dall'amministratore caso per caso (assenti = attive)
  ...(d.anatomia === false ? { anatomia: false } : {}),   // riconoscimento delle strutture anatomiche (?, Anat, vertebre)
  ...(d.scelte === false ? { scelte: false } : {}),       // risposte a scelta multipla: se spente, solo referto scritto
  ...(d.score === false ? { score: false } : {}),
  // checklist di lettura per lo studente: obbligatoria prima di rispondere o nascosta (assente = facoltativa)
  ...(['obbligatoria', 'spenta'].includes(d.checklist) ? { checklist: d.checklist } : {}),         // compilazione delle scale (Σ) da parte dello studente
  // caso nato da un errore reale del reparto («mancato»), con la lezione da trarne (mostrata dopo la risposta)
  ...(d.mancato === true ? { mancato: true } : {}),
  ...(String(d.lezione || '').trim() ? { lezione: String(d.lezione).slice(0, 2000) } : {}),
  // regola da ricordare e «lo stesso segno in altri casi»: mostrate solo dopo la risposta
  ...(String(d.regola || '').trim() ? { regola: String(d.regola).trim().slice(0, 300) } : {}),
  ...(Array.isArray(d.rassegna) && d.rassegna.some((x) => ID_OK.test(String(x?.caso || ''))) ? { rassegna: d.rassegna.filter((x) => ID_OK.test(String(x?.caso || ''))).slice(0, 8)
    .map((x) => ({ caso: String(x.caso), testo: String(x.testo || '').slice(0, 300) })) } : {}),
  // 7/12: linee guida nazionali (n), internazionali (i) e letteratura (l) del caso: mostrate solo dopo la risposta
  ...(pulisciRiferimenti(d.riferimenti).length ? { riferimenti: pulisciRiferimenti(d.riferimenti) } : {}),
  // esito del caso (istologia, follow-up, intervento): mostrato solo dopo la risposta
  ...(String(d.esito_clinico?.testo || '').trim() ? { esito_clinico: { tipo: ['istologia', 'follow-up', 'intervento', 'altro'].includes(d.esito_clinico.tipo) ? d.esito_clinico.tipo : 'altro',
    testo: String(d.esito_clinico.testo).slice(0, 2000) } } : {}),
  // immagini da un archivio pubblico (es. TCIA): archivio e licenza sempre visibili, collezione, DOI e citazione
  // solo dopo la risposta (il nome della collezione può suggerire la diagnosi)
  ...(pulisciFonte(d.fonte) ? { fonte: pulisciFonte(d.fonte) } : {}),
  // 27/11: caso aperto anche senza accesso (prova e caso del giorno); lo decide l'amministratore
  ...(d.prova === true ? { prova: true } : {}),
  // acquisizione sbagliata (posizionamento, artefatti, protocollo): percorso per TSRM e radiologi
  ...(d.acquisizione === true ? { acquisizione: true } : {}),
  // 14/12/2026 «Trova l'errore dell'IA»: gli strumenti IA del visualizzatore sono aperti anche prima della risposta
  ...(d.ia_prima === true ? { ia_prima: true } : {}),
  // schede teoriche collegate (id di schede.json)
  ...(Array.isArray(d.schede) && d.schede.some((x) => ID_OK.test(String(x))) ? { schede: [...new Set(d.schede.map(String).filter((x) => ID_OK.test(x)))].slice(0, 6) } : {}),
  aggiornato: new Date().toISOString().slice(0, 16).replace('T', ' '),
});
// Domanda sulla figura: il punto indicato dallo studente rispetto al segno (ellisse) del docente.
// Stessa serie, immagine entro ±3 da quella del segno; «centrato» dentro l'ellisse allargata del 30%
// (+10 pixel), «vicino» entro 2,5 volte, altrimenti «mancato».
// Modalità «solo referto»: lo studente scrive il referto senza le risposte a scelta. Il punteggio viene dal
// confronto per parole chiave con i reperti del caso (come nel browser, negazioni comprese); le frasi di
// teoria e la sezione «Tecnica» non contano. Reperto principale non citato: punteggio al massimo 50.
const PAROLE_VUOTE = new Set('della delle dello degli dalla dalle nella nelle negli sulla sulle senza circa verso sotto sopra anche quindi oppure ancora tipico tipica segni segno reperto reperti presenza assenza aspetto parte lato destro destra sinistro sinistra'.split(' '));
const normalizzaTesto = (t) => String(t || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
const TEORIA = /\b(si usa|si usano|si stima|si calcola|si intend|si descriv|si valuta|si studia|si riconosc|va |vanno |deve |devono |di norma|indica |indicano )/i;
// sinonimi e varianti del lessico radiologico: parole diverse con lo stesso significato diventano una sola radice
// (lo studente può scrivere «adenopatia» dove il docente ha scritto «linfonodo», «ipoattenuante» per «ipodenso»…)
const SINONIMI = [
  [/^(ipodens|ipoattenu)/, 'ipodens'], [/^(iperdens|iperattenu)/, 'iperdens'],
  [/^(ipointens|iposegnal)/, 'ipointens'], [/^(iperintens|ipersegnal)/, 'iperintens'],
  [/^(linfonod|adenopat|linfoadenopat|linfoaden)/, 'linfonod'],
  [/^(neoplas|neoform|tumor|massa$|masse$|formazion)/, 'neoplas'], [/^(metasta|secondarism)/, 'metasta'],
  [/^(emorrag|sanguinam|ematic)/, 'emorrag'], [/^(ischem|infart)/, 'ischem'],
  [/^(calcol|litiasi|litiasic)/, 'calcol'], [/^(dilataz|dilatat|ectasi|ectasic)/, 'dilataz'], [/^(idronefros|pielectas|ureteroidronefros)/, 'idronefr'],
  [/^(stenos|stenot|restring)/, 'stenos'], [/^(frattur|cediment|crollo|infrazion)/, 'frattur'],
  [/^(edem|imbibiz)/, 'edemat'], [/^(consolidam|addensam|opacam|epatizzaz)/, 'addensam'], [/^(atelettas|collass)/, 'atelett'],
  [/^nodul/, 'nodulo'], [/^(cisti$|cistic|cistich)/, 'cistic'], [/^(fegat|epatic)/, 'fegato'], [/^(rene$|reni$|renal)/, 'renale'],
  [/^(colecist|cistifell)/, 'colecist'], [/^(pneumon|broncopolmon|polmonit|flogos|flogist|infiamm)/, 'flogos'], [/^(milz|splenic)/, 'milza'], [/^polmon/, 'polmon'], [/^(encefal|cerebral|cerebr)/, 'encefal'],
  [/^(pneumotor|pnx$)/, 'pneumotor'], [/^(versam|effusion|ascit|liquid)/, 'versam'], [/^(occlus|ostruz)/, 'occlus'],
  [/^(aument|incrementat|ingrandit|ipertrof|voluminos)/, 'aumentat'], [/^(ridott|diminuit|ipotrof|atrof)/, 'ridott'],
  [/^(enhanc|impregn|captaz|potenziam|contrastograf)/, 'impregn'], [/^(disomogen|eterogen)/, 'disomog'],
  [/^(steatos|steatosic|epatosteat)/, 'steatos'], [/^(spondiloartros|artros|osteoartros|degenerat)/, 'artros'],
  [/^(ernia|ernie|protrus|estrusion)/, 'erniaz'], [/^(osteopor|osteopen|demineraliz|rarefaz)/, 'osteopor'],
  [/^(pneumon|broncopolmon|polmonit|flogos|flogist|infiamm)/, 'flogos'], [/^(fibros|fibrotic|interstiziopat)/, 'fibros'],
  [/^(diametro|diametri|calibro)/, 'calibro'],
];
// parole che negano quella che segue (fino a 3 parole prima) o quella che precede (fino a 2 parole dopo)
const NEGA_PRIMA = /^(non|senza|nessun[aoe]?|assenza|esclus[aoie]|negativ[aoie]|ne|privo|priva|privi|prive)$/;
const NEGA_DOPO = /^(assent[ei]|negativ[aoie]|esclus[aoie])$/;
// radici con la loro polarità (affermata e/o negata) in un testo
function radiciDi(testo) {
  const out = new Map();
  // la negazione non scavalca la punteggiatura: «non versamento, linfonodi aumentati»
  for (const frase of normalizzaTesto(testo).split(/[.;:!?\n()]+/)) {
  const parole = frase.split(/[^a-z0-9]+/).filter(Boolean);
  parole.forEach((w0, i) => {
    // «-ite» (infiammazione) non si confonde con l'organo o con «-osi»: pancreatite ≠ pancreas, diverticolite ≠ diverticolosi
    const ite = /it[ei]$/.test(w0) && w0.length > 6;
    let w = canonico(w0); if (ite && w !== 'flogos') w = w0.slice(0, 6) + '~i';
    if (w.length < 4) return;
    // la negazione vale per tutta la proposizione che segue («non evidenti rime di frattura di clavicola, omero…»),
    // fino alla punteggiatura o a «ma», «con», «mentre», «tuttavia», «invece»
    let negP = false;
    for (let j = i - 1; j >= 0; j--) { if (/^(ma|pero|tuttavia|mentre|invece|con)$/.test(parole[j])) break; if (NEGA_PRIMA.test(parole[j])) { negP = true; break; } }
    const neg = negP || parole.slice(i + 1, i + 3).some((x) => NEGA_DOPO.test(x));
    const r = w.endsWith('~i') ? w : w.slice(0, 6), v = out.get(r) || { pos: false, neg: false };
    if (neg) v.neg = true; else v.pos = true; out.set(r, v);
  });
  }
  return out;
}
const canonico = (w) => { for (const [re, c] of SINONIMI) if (re.test(w)) return c; return w; };
const TEORIA_SBAGLIATA = /\b(sempre|mai|serve|servono|richied\w*|influisc\w*|si puo|si può|bisogna|occorre|basta|inutile)\b/i;
const PAROLE_VUOTE_R = new Set([...PAROLE_VUOTE].map((w) => w.slice(0, 6)));
// modelli di referto strutturato: i titoli in MAIUSCOLO a inizio riga («PARENCHIMA POLMONARE:») e i segnaposto «…»
// non sono reperti scritti dallo studente e non contano (né per il punteggio né per la lunghezza minima)
// 29/12/2026 segni didattici: riquadri { r: [x0, y0, x1, y1] } e frecce { f: [xCoda, yCoda, xPunta, yPunta] }, con un'etichetta
// breve, in pixel dell'immagine; sulla radiologia (vista, correlazioni) e sul vetrino. Si vedono solo dopo la risposta
export function pulisciSegni(l) {
  return (Array.isArray(l) ? l : []).slice(0, 8).map((g) => {
    const k = Array.isArray(g?.r) ? 'r' : 'f', v = g?.[k]; if (!Array.isArray(v) || v.length !== 4 || !v.every((x) => x != null && x !== '' && Number.isFinite(+x))) return null;
    let q = v.map((x) => +Math.max(0, Math.min(1e7, +x)).toFixed(1));
    if (k === 'r') q = [Math.min(q[0], q[2]), Math.min(q[1], q[3]), Math.max(q[0], q[2]), Math.max(q[1], q[3])];
    if (k === 'r' ? q[2] - q[0] < 2 || q[3] - q[1] < 2 : Math.hypot(q[2] - q[0], q[3] - q[1]) < 2) return null;
    const testo = String(g.testo || '').replace(/\s+/g, ' ').trim().slice(0, 80);
    return { [k]: q, ...(testo ? { testo } : {}) };
  }).filter(Boolean);
}
const conSegni = (o, l) => { const s = pulisciSegni(l); return s.length ? { ...o, segni: s } : o; };
function pulisciCorrelazioni(l) {
  if (!Array.isArray(l)) return [];
  const n = (x, a, b) => (Number.isFinite(+x) ? Math.max(a, Math.min(b, +x)) : null);
  return l.slice(0, 8).map((c) => {
    const r = c?.rx || {}; if (!Number.isInteger(r.serie) || r.serie < 0 || !Number.isInteger(r.idx) || r.idx < 0 || !c?.vt || typeof c.vt !== 'object') return null;
    const rx = { serie: r.serie, idx: Math.min(r.idx, 100000), ...(Number.isFinite(+r.ww) && +r.ww > 0 ? { wc: Math.round(n(r.wc, -1e5, 1e5)), ww: Math.round(n(r.ww, 1, 2e5)) } : {}),
      zoom: Math.round((n(r.zoom, 0.2, 20) ?? 1) * 1000) / 1000, panX: Math.round(n(r.panX, -5000, 5000) ?? 0), panY: Math.round(n(r.panY, -5000, 5000) ?? 0),
      ...(['assiale', 'coronale', 'sagittale'].includes(r.piano) ? { piano: r.piano } : {}) };
    return { nota: String(c.nota || '').trim().slice(0, 300), rx: conSegni(rx, r.segni), vt: conSegni(vistaVetrino(c.vt), c.vt.segni) };
  }).filter(Boolean);
}
// domanda ponte: 2-4 campi di vetrino (web/img/ponte/<nome>.webp) e uno solo giusto
export function pulisciPonte(p) {
  if (!p || typeof p !== 'object' || !Array.isArray(p.opzioni)) return null;
  const t = (x, n) => String(x || '').replace(/\s+/g, ' ').trim().slice(0, n), l = p.opzioni.map((o) => ({ img: String(o?.img || ''), testo: t(o?.testo, 200) }));
  if (l.length < 2 || l.length > 4 || !l.every((o) => /^[a-z0-9-]{1,30}$/.test(o.img) && o.testo) || !Number.isInteger(p.giusta) || !l[p.giusta] || !t(p.domanda, 200)) return null;
  return { domanda: t(p.domanda, 200), opzioni: l, giusta: p.giusta, perche: t(p.perche, 300) };
}
function vistaVetrino(v) {
  const int = (x, max) => Math.round(Math.max(0, Math.min(max, Number(x) || 0)));
  const c = Array.isArray(v.c) ? v.c.slice(0, 2).map((x) => int(x, 1e7)) : [0, 0];
  const out = { i: int(v.i, 50), c, r: [90, 180, 270].includes(+v.r) ? +v.r : 0, z: int(v.z, 200) };
  if (Number.isFinite(+v.um) && +v.um > 0) out.um = Math.round(Math.min(1000, Math.max(0.001, +v.um)) * 1e5) / 1e5;
  else if (Number.isFinite(+v.s) && +v.s > 0) out.s = Math.round(Math.min(1e4, Math.max(0.001, +v.s)) * 1e4) / 1e4;
  if (Array.isArray(v.rit) && v.rit.length === 4) out.rit = v.rit.map((x) => int(x, 1e7));
  return out;
}
export function togliModello(testo) {
  return String(testo || '').split('\n').map((r) => r.replace(/^[ \t]*[A-ZÀÈÉÌÒÙ][A-ZÀÈÉÌÒÙ0-9 ,/'’()\-]{1,60}:/, '').replace(/…|\.{3}/g, ' ').trim()).filter(Boolean).join('\n');
}
/** voci del referto del docente: i reperti attesi del caso, sezione per sezione (senza tecnica e frasi di teoria) */
export function vociReferto(caso) {
  const opz = caso.opzioni || [], sez = caso.sezioni || [];
  const tecnica = (o) => Number.isInteger(o.sezione) && /tecnica/i.test(sez[o.sezione]?.nome || '');
  const voci = opz.map((o, i) => ({ o, tipo: tipoOpzione(opz, i) })).filter(({ o, tipo }) => tipo !== 'distrattore' && !tecnica(o) && !TEORIA.test(o.testo))
    .map(({ o, tipo }) => ({ testo: o.testo, principale: tipo === 'principale', sezione: Number.isInteger(o.sezione) ? sez[o.sezione]?.nome || '' : '' }));
  const sbagliate = opz.map((o, i) => ({ o, tipo: tipoOpzione(opz, i) })).filter(({ o, tipo }) => tipo === 'distrattore' && !tecnica(o) && !TEORIA.test(o.testo) && !TEORIA_SBAGLIATA.test(o.testo)).map(({ o }) => o.testo);
  return { voci, sbagliate };
}
export function valutaReferto(caso, testo) {
  testo = togliModello(testo);
  const opz = caso.opzioni || [], sez = caso.sezioni || [];
  const tecnica = (o) => Number.isInteger(o.sezione) && /tecnica/i.test(sez[o.sezione]?.nome || '');
  const attesi = opz.map((o, i) => ({ o, tipo: tipoOpzione(opz, i) })).filter(({ o, tipo }) => tipo !== 'distrattore' && !tecnica(o) && !TEORIA.test(o.testo));
  // le affermazioni sbagliate di teoria («va sempre biopsiata»…) non sono reperti: non contano come errori nel referto
  const sbagliati = opz.map((o, i) => ({ o, tipo: tipoOpzione(opz, i) })).filter(({ o, tipo }) => tipo === 'distrattore' && !tecnica(o) && !TEORIA.test(o.testo) && !TEORIA_SBAGLIATA.test(o.testo));
  const radici = radiciDi(testo);
  // chiavi del reperto atteso con la sua polarità: «assenza di versamento» va ritrovato negato, non affermato
  const chiavi = (a) => { const r = radiciDi(a); return [...r].filter(([w]) => w.length >= 5 && !PAROLE_VUOTE_R.has(w)).map(([w, v]) => ({ w, neg: v.neg && !v.pos })); };
  const trovata = (c) => { const v = radici.get(c.w); return !!v && (c.neg ? v.neg : v.pos); };
  const frazione = (k) => (k.length ? k.filter(trovata).length / k.length : 0);
  // affermazione sbagliata scritta come presente: almeno due parole chiave, o una sola se è un termine specifico (≥ 6 lettere) ritrovato
  const scritto = (o) => { const k = chiavi(o.testo); return (k.length >= 2 && frazione(k) >= (k.length >= 3 ? 0.75 : 0.6)) || (k.length === 1 && k[0].w.length >= 6 && trovata(k[0])); };
  const sbagliatiScritti = sbagliati.filter(({ o }) => scritto(o)), chiaviSbagliate = sbagliatiScritti.map(({ o }) => new Set(chiavi(o.testo).map((c) => c.w)));
  // 1.259: se le parole trovate sono già spiegate da un'affermazione sbagliata scritta («versamento pericardico» al posto di
  // «versamento pleurico»), il reperto atteso conta solo se compare anche una delle sue parole proprie (qui «pleurico»)
  const citato = (t) => {
    const k = chiavi(t), f = frazione(k);
    if (!(f >= 0.4 || (f >= 0.25 && k.filter(trovata).length >= 3))) return false;
    for (const e of chiaviSbagliate) {
      if (!k.some((c) => trovata(c) && e.has(c.w))) continue;
      const proprie = k.filter((c) => !e.has(c.w));
      if (proprie.length && !proprie.some(trovata)) return false;
    }
    return true;
  };
  const righe = attesi.map(({ o, tipo }) => ({ testo: o.testo, principale: tipo === 'principale', ok: citato(o.testo), sezione: Number.isInteger(o.sezione) ? sez[o.sezione]?.nome || '' : '' }));
  const errori = sbagliatiScritti.map(({ o }) => o.testo);
  const n = righe.filter((x) => x.ok).length;
  let punteggio = righe.length ? Math.round(100 * n / righe.length) : 0;
  punteggio = Math.max(0, punteggio - 15 * errori.length);
  if (righe.some((x) => x.principale && !x.ok)) punteggio = Math.min(50, punteggio);
  return { punteggio, citati: n, attesi: righe.length, mancati: righe.filter((x) => !x.ok).map((x) => x.testo), errori, voci: righe };
}
function casoAtteso(caso) {
  const opz = caso.opzioni || [];
  const giuste = opz.map((o, i) => ({ o, tipo: tipoOpzione(opz, i) })).filter((x) => x.tipo !== 'distrattore');
  const sbagliate = opz.map((o, i) => ({ o, tipo: tipoOpzione(opz, i) })).filter((x) => x.tipo === 'distrattore');
  const sez = (o) => (Number.isInteger(o.sezione) && caso.sezioni?.[o.sezione] ? `[${caso.sezioni[o.sezione].nome}] ` : '');
  return [
    `Esame: ${caso.titolo || ''}${caso.quesito ? ' — quesito: ' + caso.quesito : ''}`,
    caso.anamnesi ? `Anamnesi: ${String(caso.anamnesi).slice(0, 1500)}` : '',
    'REPERTI PRESENTI (attesi nel referto):',
    ...giuste.map(({ o, tipo }) => `- ${sez(o)}${o.testo}${tipo === 'principale' ? ' (reperto principale)' : ''}${o.nota ? ' — ' + o.nota : ''}`),
    'AFFERMAZIONI SBAGLIATE (non devono comparire come presenti):',
    ...sbagliate.map(({ o }) => `- ${sez(o)}${o.testo}`),
    caso.spiegazione ? `DISCUSSIONE DEL DOCENTE: ${String(caso.spiegazione).slice(0, 5000)}` : '',
  ].filter(Boolean).join('\n');
}
// 1.303 domanda sul vetrino: punto dello studente {vt, x, y} (pixel della scansione) rispetto alla zona del docente.
// domanda: true → la domanda sulla figura del caso si fa sul vetrino (casi di solo vetrino); altrimenti la zona si mostra solo nella correzione.
// «centrato» dentro la zona allargata del 15% del lato maggiore per parte, «vicino» entro un lato maggiore, altrimenti «mancato».
// 1.323 scheda del vetrino per la pagina «Vetrini» (organo, colorazione, ingrandimento, formato del file, campione)
// screening mammografico (6/12/2026): { mammelle: ['dx'|'sn'], classe: normale|benigno|cancro, lesioni: [{ lato, tipo, sede, e se noti vista, serie, img, x, y, w, h, distorsione }] }
const CLASSI_SCREENING = ['normale', 'benigno', 'cancro'];
// 7/12/2026 secondo livello: { livello: 2, primo: <caso di primo livello>, mammelle } (tomosintesi, RM con mdc, ecografia
// mirata, biopsia della stessa donna); i casi di secondo livello non hanno «classe» e restano fuori dalle sessioni di primo
// livello, dalla doppia lettura e dal confronto con i lettori. Nel primo livello «secondo» rimanda al caso di secondo livello.
export function pulisciScreening(s) {
  if (!s || typeof s !== 'object') return null;
  const mammelle = (Array.isArray(s.mammelle) ? s.mammelle : []).filter((m) => m === 'dx' || m === 'sn').slice(0, 2);
  if (!mammelle.length) return null;
  const idOk = (x) => (typeof x === 'string' && ID_OK.test(x) ? x : '');
  if (s.livello === 2) return { livello: 2, mammelle, ...(idOk(s.primo) ? { primo: s.primo } : {}), ...(s.fonte ? { fonte: String(s.fonte).slice(0, 120) } : {}) };
  if (!CLASSI_SCREENING.includes(s.classe)) return null;
  const num = (v) => (Number.isFinite(+v) ? Math.round(+v * 10) / 10 : 0);
  const lesioni = (Array.isArray(s.lesioni) ? s.lesioni : []).slice(0, 8).map((l) => ({ lato: l?.lato === 'sn' ? 'sn' : 'dx', vista: String(l?.vista || '').slice(0, 8),
    serie: Math.max(0, Math.round(+l?.serie || 0)), img: Math.max(0, Math.round(+l?.img || 0)), x: num(l?.x), y: num(l?.y), w: num(l?.w), h: num(l?.h),
    ...(l?.distorsione ? { distorsione: true } : {}), ...(l?.sede ? { sede: String(l.sede).slice(0, 160) } : {}), ...(l?.tipo ? { tipo: String(l.tipo).slice(0, 60) } : {}) }));
  return { mammelle, classe: s.classe, lesioni, ...(s.fonte ? { fonte: String(s.fonte).slice(0, 120) } : {}), ...(idOk(s.secondo) ? { secondo: s.secondo } : {}) };
}
export function pulisciSchedaVetrino(s) {
  if (!s || typeof s !== 'object') return null;
  const o = {}; for (const k of ['organo', 'colorazione', 'ingrandimento', 'formato', 'campione']) { const v = String(s[k] || '').replace(/\s+/g, ' ').trim().slice(0, 60); if (v) o[k] = v; }
  return Object.keys(o).length ? o : null;
}
export function pulisciZonaVetrino(z) {
  if (!z || typeof z !== 'object' || !Array.isArray(z.r) || z.r.length !== 4 || !z.r.every((x) => Number.isFinite(+x))) return null;
  const v = z.r.map((x) => Math.round(Math.max(0, Math.min(1e7, +x)))), r = [Math.min(v[0], v[2]), Math.min(v[1], v[3]), Math.max(v[0], v[2]), Math.max(v[1], v[3])];
  if (r[2] - r[0] < 2 || r[3] - r[1] < 2) return null;
  const chiedi = String(z.chiedi || '').replace(/\s+/g, ' ').trim().slice(0, 200);   // 1.323: che cosa indicare (testo per lo studente)
  return { i: Math.round(Math.max(0, Math.min(50, Number(z.i) || 0))), r, nota: String(z.nota || '').trim().slice(0, 300), ...(z.domanda === true ? { domanda: true } : {}), ...(chiedi ? { chiedi } : {}) };
}
export function valutaPuntoVetrino(zona, punto) {
  if (!zona) return null;
  if (!punto || !Number.isFinite(+punto.x) || !Number.isFinite(+punto.y) || !Number.isInteger(+punto.vt)) return { esito: 'assente' };
  if (+punto.vt !== zona.i) return { esito: 'mancato', altroVetrino: true };
  const [x0, y0, x1, y1] = zona.r, L = Math.max(x1 - x0, y1 - y0), x = +punto.x, y = +punto.y;
  const dentro = (m) => x >= x0 - m && x <= x1 + m && y >= y0 - m && y <= y1 + m;
  if (dentro(0.15 * L)) return { esito: 'centrato' };
  if (dentro(L)) return { esito: 'vicino' };
  return { esito: 'mancato' };
}
export function valutaPunto(vista, punto) {
  const sg = vista?.segno;
  if (!sg) return null;
  if (!punto || !Number.isFinite(+punto.x) || !Number.isFinite(+punto.y)) return { esito: 'assente' };
  const cx = (sg.a.x + sg.b.x) / 2, cy = (sg.a.y + sg.b.y) / 2, rx = Math.abs(sg.b.x - sg.a.x) / 2, ry = Math.abs(sg.b.y - sg.a.y) / 2;
  const d = (k, m) => ((+punto.x - cx) / (rx * k + m)) ** 2 + ((+punto.y - cy) / (ry * k + m)) ** 2;
  const stessa = +punto.serie === vista.serie, dz = Math.abs((+punto.idx || 0) - (vista.idx || 0));
  if (stessa && dz <= 3 && d(1.3, 10) <= 1) return { esito: 'centrato' };
  if (stessa && dz <= 6 && d(2.5, 20) <= 1) return { esito: 'vicino' };
  return { esito: 'mancato', ...(stessa ? {} : { altraSerie: true }) };
}
// 3/12 domanda sulla figura con il contorno: lo studente contorna il reperto (poligono in pixel dell'immagine) e si
// confronta con il riferimento del docente (contorno se c'è, altrimenti l'ellisse del segno) con il coefficiente di Dice,
// calcolato su una griglia attorno alle due figure. Stessa serie, immagine entro ±2 da quella del riferimento.
// «centrato» con Dice ≥ 0,5, «vicino» con Dice ≥ 0,2 o con il centro del contorno dentro il segno, altrimenti «mancato».
const dentroPoligono = (pts, x, y) => {
  let d = false;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
    const a = pts[i], b = pts[j];
    if ((a.y > y) !== (b.y > y) && x < ((b.x - a.x) * (y - a.y)) / (b.y - a.y) + a.x) d = !d;
  }
  return d;
};
const puntiValidi = (l, max = 600) => (Array.isArray(l) ? l : []).slice(0, max).filter((q) => q && Number.isFinite(+q.x) && Number.isFinite(+q.y)).map((q) => ({ x: +q.x, y: +q.y }));
function riferimentoContorno(vista) {
  const pc = puntiValidi(vista?.contorno);
  if (pc.length >= 3) return (x, y) => dentroPoligono(pc, x, y);
  const sg = vista?.segno; if (!sg) return null;
  const cx = (sg.a.x + sg.b.x) / 2, cy = (sg.a.y + sg.b.y) / 2, rx = Math.max(0.5, Math.abs(sg.b.x - sg.a.x) / 2), ry = Math.max(0.5, Math.abs(sg.b.y - sg.a.y) / 2);
  return (x, y) => ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 <= 1;
}
function scatolaRiferimento(vista) {
  const pc = puntiValidi(vista?.contorno);
  if (pc.length >= 3) return pc;
  const sg = vista.segno; return [sg.a, sg.b];
}
export function dice(dentroA, dentroB, punti) {
  const xs = punti.map((q) => q.x), ys = punti.map((q) => q.y);
  const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
  const passo = Math.max(0.25, Math.max(x1 - x0, y1 - y0) / 200);
  let a = 0, b = 0, ab = 0;
  for (let y = y0 + passo / 2; y < y1; y += passo) for (let x = x0 + passo / 2; x < x1; x += passo) {
    const ia = dentroA(x, y), ib = dentroB(x, y); if (ia) a++; if (ib) b++; if (ia && ib) ab++;
  }
  return a + b ? (2 * ab) / (a + b) : 0;
}
export function valutaContorno(vista, punto) {
  const rif = riferimentoContorno(vista); if (!rif) return null;
  const pts = puntiValidi(punto?.pts);
  if (pts.length < 3) return { esito: 'assente' };
  const stessa = +punto.serie === vista.serie, dz = Math.abs((+punto.idx || 0) - (vista.idx || 0));
  if (!stessa) return { esito: 'mancato', altraSerie: true, dice: 0 };
  const d = dz <= 2 ? dice((x, y) => dentroPoligono(pts, x, y), rif, [...pts, ...scatolaRiferimento(vista)]) : 0;
  const cx = pts.reduce((s, q) => s + q.x, 0) / pts.length, cy = pts.reduce((s, q) => s + q.y, 0) / pts.length;
  const esito = dz <= 2 && d >= 0.5 ? 'centrato' : dz <= 3 && (d >= 0.2 || rif(cx, cy)) ? 'vicino' : 'mancato';
  return { esito, dice: +d.toFixed(2) };
}
// 3/12 domanda sulla figura con la misura: lo studente misura il reperto (una linea, il diametro maggiore) e si confronta
// con la misura del docente salvata nella vista (stessa spaziatura dei pixel: stessa serie). La linea deve stare sul
// reperto (centro dentro il segno allargato, o vicino alla misura del docente) entro ±3 immagini.
// «centrato» con scarto ≤ max(2 mm, 10%), «vicino» ≤ max(4 mm, 25%), altrimenti «mancato».
export function valutaMisura(vista, punto) {
  const m = vista?.misura; if (!m) return null;
  const ok = (q) => q && Number.isFinite(+q.x) && Number.isFinite(+q.y);
  if (!punto || !ok(punto.a) || !ok(punto.b)) return { esito: 'assente' };
  const [sx, sy] = m.sp, lung = (a, b) => Math.hypot((+b.x - +a.x) * sx, (+b.y - +a.y) * sy);
  const atteso = lung(m.a, m.b), mm = lung(punto.a, punto.b), scarto = Math.abs(mm - atteso);
  const base = { mm: +mm.toFixed(1), atteso: +atteso.toFixed(1), scarto: +scarto.toFixed(1) };
  const stessa = +punto.serie === vista.serie, dz = Math.abs((+punto.idx || 0) - (vista.idx || 0));
  if (!stessa) return { esito: 'mancato', altraSerie: true, ...base };
  const cx = (+punto.a.x + +punto.b.x) / 2, cy = (+punto.a.y + +punto.b.y) / 2;
  const sg = vista.segno;
  const sulReperto = sg ? (() => { const ex = (sg.a.x + sg.b.x) / 2, ey = (sg.a.y + sg.b.y) / 2, rx = Math.abs(sg.b.x - sg.a.x) / 2, ry = Math.abs(sg.b.y - sg.a.y) / 2;
    return ((cx - ex) / (rx * 1.3 + 10)) ** 2 + ((cy - ey) / (ry * 1.3 + 10)) ** 2 <= 1; })()
    : Math.hypot((cx - (m.a.x + m.b.x) / 2) * sx, (cy - (m.a.y + m.b.y) / 2) * sy) <= Math.max(10, atteso);
  if (dz > 3 || !sulReperto) return { esito: 'mancato', fuori: true, ...base };
  const esito = scarto <= Math.max(2, atteso * 0.1) ? 'centrato' : scarto <= Math.max(4, atteso * 0.25) ? 'vicino' : 'mancato';
  return { esito, ...base };
}
// scala compilata: { id, valori (campi della scheda), valore (es. «Bosniak IIF»), testo (frase per il referto) }
const ID_SCALA = /^[a-z0-9-]{2,24}$/;
// fonte esterna delle immagini (archivi pubblici con licenza CC BY): testi brevi, link solo https
function pulisciFonte(f) {
  if (!f || typeof f !== 'object' || !String(f.archivio || '').trim()) return null;
  const t = (x, n) => String(x || '').trim().slice(0, n);
  const u = (x) => (/^https:\/\/[^\s"<>]+$/.test(String(x || '')) ? String(x).slice(0, 300) : '');
  const o = { archivio: t(f.archivio, 120), licenza: t(f.licenza, 60), licenza_url: u(f.licenza_url), collezione: t(f.collezione, 120),
    doi: t(f.doi, 120), citazione: t(f.citazione, 1500), soggetto: t(f.soggetto, 60), url: u(f.url) };
  return Object.fromEntries(Object.entries(o).filter(([, v]) => v));
}
function pulisciScale(x) {
  return (Array.isArray(x) ? x : []).slice(0, 8).filter((s) => s && ID_SCALA.test(s.id)).map((s) => {
    let valori = s.valori && typeof s.valori === 'object' && !Array.isArray(s.valori) ? s.valori : {};
    if (JSON.stringify(valori).length > 4000) valori = {};
    return { id: s.id, valori, valore: String(s.valore || '').slice(0, 60), testo: String(s.testo || '').slice(0, 1200) };
  }).filter((s, i, a) => a.findIndex((t) => t.id === s.id) === i);
}
function pulisciVista(v) {
  if (!v || typeof v !== 'object' || !Number.isInteger(v.serie)) return null;
  const n = (x, lo, hi) => (x != null && x !== '' && Number.isFinite(+x) ? Math.max(lo, Math.min(hi, +x)) : null);   // 26/12: +null è 0: la finestra non salvata diventava L 0 W 1
  const punto = (p) => (p && Number.isFinite(+p.x) && Number.isFinite(+p.y) ? { x: +(+p.x).toFixed(1), y: +(+p.y).toFixed(1) } : null);
  const segno = v.segno && punto(v.segno.a) && punto(v.segno.b) ? { a: punto(v.segno.a), b: punto(v.segno.b) } : null;
  // misura di riferimento del docente (distanza o RECIST) con la spaziatura dei pixel, per il confronto con lo studente
  const ms = v.misura, misura = ms && punto(ms.a) && punto(ms.b) && Array.isArray(ms.sp) && ms.sp.length === 2 && ms.sp.every((x) => Number.isFinite(+x) && +x > 0 && +x < 50)
    ? { tipo: ms.tipo === 'recist' ? 'recist' : 'linea', a: punto(ms.a), b: punto(ms.b), ...(punto(ms.c) && punto(ms.d) ? { c: punto(ms.c), d: punto(ms.d) } : {}), sp: ms.sp.map((x) => +(+x).toFixed(5)) } : null;
  const contorno = (Array.isArray(v.contorno) ? v.contorno : []).slice(0, 600).map(punto).filter(Boolean);
  return conSegni({ serie: v.serie, idx: Number.isInteger(v.idx) ? v.idx : 0, wc: n(v.wc, -5000, 70000), ww: n(v.ww, 1, 140000),
    zoom: n(v.zoom, 0.2, 20) ?? 1, panX: n(v.panX, -5000, 5000) ?? 0, panY: n(v.panY, -5000, 5000) ?? 0, segno, ...(misura ? { misura } : {}), ...(contorno.length >= 3 ? { contorno } : {}),
    nota: String(v.nota || '').slice(0, 300) }, v.segni);
}
const visibile = (c) => c.visibile !== false && !c.riservato && !c.commentato;   // 26/12: i casi commentati hanno la loro sezione (commentati.mjs)
// 29/12/2026 gioco «Il turno» senza account (via dell'utente: «puoi usare anche altri casi della piattaforma»): tutti i casi visibili di
// 30/12/2026: casi difficili in vetrina per chi non ha un account (TC e RM, licenza aperta). Si aprono da ospite con la regola di
// casoDaTurno; non entrano nel caso del giorno, che resta tra i casi con «prova».
export const DIFFICILI_OSPITE = ['caso-tcia-063', 'caso-tcia-076', 'caso-tcia-065', 'caso-tcia-129'];
// 2/1/2027 (richiesta: «dobbiamo essere sicuri dell'esito»): i primi casi di chi non ha un account. Solo casi con la diagnosi confermata da
// istologia o segnata dagli esperti della collezione, scelti perché fanno scoprire la piattaforma (MPR e 3D, atlante, IA, fasi, vetrino).
export const SCOPRI_OSPITE = ['caso-tcia-048', 'caso-tcia-062', 'caso-tcia-094', 'caso-tcia-128', 'caso-tcia-088', 'caso-tcia-167'];
// casi con «prova» che restano apribili con il link ma non si propongono a chi non ha un account né come caso del giorno: 166 e 171
// (etichetta estratta dai referti con un programma), 175 (lettura senza conferma), 176 (sede della polmonite non indicata dalla collezione),
// 103 (simulato), 105 (istologia non pubblica), 090 (emangioma senza conferma), 091 (nodulo senza istologia)
export const ESITO_NON_CERTO = new Set(['166', '171', '175', '176', '103', '105', '090', '091'].map((n) => 'caso-tcia-' + n));
// 30/12/2026: un caso che deve ancora uscire nella sfida è chiuso anche agli iscritti (vedrebbero la soluzione prima degli altri).
// Restano fuori dalla regola: autori, docenti, revisori e amministratore; chi al caso ha già risposto; chi lo ha in un compito
// della sua classe o in una sfida tra colleghi già accettata.
export const CHIUSO_SFIDA = 'Questo caso uscirà nella sfida in corso: si apre a tutti dal giorno di uscita.';
export async function chiusiPerSfida(M, io, casi) {
  const attesa = casi.filter((c) => attendeSfida(c.id));
  if (!attesa.length || !io || io.ruolo === 'admin' || io.ruolo === 'docente' || io.ruolo === 'referente' || io.autore || io.revisore) return new Set();
  const aperti = new Set((await M.risultati()).filter((r) => r.account === io.id).map((r) => String(r.caso)));
  if (M.elencoClassi) for (const k of await M.elencoClassi()) if ((k.membri || []).includes(io.id)) for (const t of k.compiti || []) for (const x of t.casi || []) aperti.add(x);
  if (M.leggiSfida) for (const s of await Promise.all((Array.isArray(io.sfide) ? io.sfide : []).map((x) => M.leggiSfida(x).catch(() => null)))) for (const x of s?.casi || []) aperti.add(x);
  return new Set(attesa.map((c) => c.id).filter((x) => !aperti.has(x)));
}
// caso di prova aperto a chi non ha un account: non se deve ancora uscire nella sfida
export const provaAperta = (c) => c?.prova === true && visibile(c) && !attendeSfida(c.id);
export const casoDaTurno = (c) => visibile(c) && /^(TC|RX|RM|Ecografia)/i.test(c.modalita || '') && !c.screening && !c.scheda_vetrino && !c.acquisizione && (c.opzioni || []).length > 1
  && c.distretto !== 'Informatica' && !/fantoccio/i.test(c.distretto || '') && !/SIMULATO/i.test(`${c.titolo || ''} ${c.anamnesi || ''}`) && !(((s) => (s && inCorso(s) ? s.casi : [])) (stagioneDi()) || []).some((x) => (x.id || x) === c.id);
// 30/12/2026 «Il turno del TSRM», aperto a tutti: i casi visibili con le domande per tecnici, anche mammografia e acquisizioni
// 31/12: anche i casi già aperti per il turno del medico e due mammografie: nella sala il TSRM costruisce l'esame, le domande non servono
const SALA_MG = ['caso-tcia-113', 'caso-tcia-122'];
// 1/1/2027, richiesta dell'utente: dodici mammografie di screening nella sala del TSRM (le stesse di MAMMOGRAFIE in web/turno-lista.js). Si aprono anche da ospite
export const SALA_SCREENING = '010 013 017 018 021 028 030 035 036 047 054 059'.split(' ').map((n) => `caso-scr-${n}`);
export const casoDaTurnoTsrm = (c) => visibile(c) && ((c.livelli?.tsrm?.opzioni || []).length > 1 || casoDaTurno(c) || [...SALA_MG, ...SALA_SCREENING].includes(c.id)) && !/^eco|nucl/i.test(c.modalita || '') && (!c.screening || SALA_SCREENING.includes(c.id)) && !c.scheda_vetrino && !attendeSfida(c.id) && !/fantoccio/i.test(c.distretto || '') && !/SIMULATO/i.test(`${c.titolo || ''} ${c.anamnesi || ''}`)
  && !(((s) => (s && inCorso(s) ? s.casi : [])) (stagioneDi()) || []).some((x) => (x.id || x) === c.id);
// controlli di completezza per la gestione dei casi (solo autori): cosa manca prima di pubblicarlo
// 27/11: perché un caso va rivisto da un medico (vuoto = non serve): scritto da Claude e non ancora rivisto, o dubbi nella nota
// 7/12: ambiti del revisore. L'amministratore può escludere dei distretti (per es. «Mammella» per chi non legge
// senologia): quei casi non compaiono nella sua pagina «Casi da rivedere», né nell'email, e non li può confermare.
// vale anche per un amministratore che fa il revisore (per es. Solazzo, 7/12: revisore ma non per la senologia)
export const fuoriAmbito = (a, c) => !!a && Array.isArray(a.revisoreEscludi) && a.revisoreEscludi.includes(c?.distretto || '');
export function motivoRevisione(c) {
  const n = String(c.nota_docente || '');
  if (c.revisione?.esito === 'confermato') return '';
  if (c.revisione?.esito === 'da-correggere') return 'correzioni chieste dal revisore';
  if (/NON ancora rivist/i.test(n)) return 'non ancora rivisto dal medico';
  if (/verificar|da controllare/i.test(n) && !/confermat\w* dal docente/i.test(n)) return 'dubbi aperti nella nota';
  return '';
}
export function notaDopoRevisione(nota, esito, chi, data, testo = '') {
  let n = String(nota || '');
  const quando = `${data.slice(8, 10)}/${data.slice(5, 7)}/${data.slice(0, 4)}`;
  if (esito === 'confermato') n = n.replace(/NON ancora rivist\w* dal medico\.?/gi, `Rivisto dal medico (${chi}) il ${quando}.`);
  const riga = esito === 'confermato' ? `[revisione ${quando}] Confermato dal docente ${chi}${testo ? ': ' + testo : '.'}`
    : `[revisione ${quando}] ${chi}: da correggere: ${testo}`;
  n = (n ? n.trimEnd() + '\n' : '') + riga;
  return n.length > 5000 ? n.slice(n.length - 5000) : n;
}
// 28/11: cruscotto dei revisori: totali, avanzamento per revisore, casi da rivedere con le risposte degli studenti
// (priorità ai più usati) e la riga di dubbio della nota; «corretto» = l'autore ha salvato il caso dopo la richiesta di correzione
export function cruscottoRevisione(casi, stat = {}) {
  const l = casi.filter(visibile).map((c) => {
    const s = stat[c.id], motivo = motivoRevisione(c), rv = c.revisione;
    const dubbio = motivo && motivo !== 'correzioni chieste dal revisore'
      ? ((righe) => righe.find((r) => /verificar|da controllare/i.test(r)) || righe.find((r) => /dubbi/i.test(r)) || '')(String(c.nota_docente || '').split('\n').filter((r) => !/^\s*\[/.test(r)).join('\n').split(/(?<=[.;?!])\s+|\n/).map((r) => r.trim()).filter(Boolean)).slice(0, 240) : '';
    return { id: c.id, titolo: c.titolo || c.id, titolo_interno: c.titolo_interno || '', modalita: c.modalita || '', distretto: c.distretto || '',
      motivo, risposte: s?.n || 0, ...(s?.n ? { media: s.media } : {}), ...(dubbio ? { dubbio } : {}), ...(rv ? { revisione: rv } : {}),
      ...(rv?.esito === 'da-correggere' && c.aggiornato && String(c.aggiornato) > String(rv.data || '') ? { corretto: String(c.aggiornato) } : {}) };
  });
  const daRivedere = l.filter((c) => c.motivo && c.revisione?.esito !== 'confermato').sort((a, b) => (a.id < b.id ? -1 : 1));
  const rivisti = l.filter((c) => c.revisione).sort((a, b) => String(b.revisione.data).localeCompare(String(a.revisione.data)));
  const perRevisore = {};
  for (const c of rivisti) {
    const r = perRevisore[c.revisione.da || 'Revisore'] ||= { confermati: 0, daCorreggere: 0 };
    if (c.revisione.esito === 'confermato') r.confermati++; else r.daCorreggere++;
  }
  const confermati = rivisti.filter((c) => c.revisione.esito === 'confermato').length;
  return { totali: { visibili: l.length, daRivedere: daRivedere.length, confermati, daCorreggere: rivisti.length - confermati,
    corretti: daRivedere.filter((c) => c.corretto).length }, perRevisore, daRivedere, rivisti: rivisti.slice(0, 200) };
}
export function controlliCaso(c) {
  const o = c.opzioni || [], z = c.sezioni || [], out = [];
  if (o.length < 2 && !c.commentato) out.push('meno di 2 risposte');
  const pr = o.filter((_, i) => tipoOpzione(o, i) === 'principale').length;
  if (o.length && pr !== 1) out.push(pr ? `${pr} reperti principali` : 'nessun reperto principale');
  z.forEach((x, k) => { const ops = o.filter((y) => y.sezione === k); if (ops.length && !ops.some((y) => y.corretta)) out.push(`«${x.nome}» senza risposta corretta`); });
  if (z.length && !c.screening && !z.some((x) => /conclusion/i.test(x.nome))) out.push('manca la sezione Conclusioni');
  if (!String(c.spiegazione || '').trim()) out.push('manca la spiegazione');
  // nota del docente: «DA CONTROLLARE» (per es. dall'analisi IA) o un «verificare» non ancora chiuso dalla conferma del docente
  const nota = c.nota_docente || '';
  if (/DA CONTROLLARE/.test(nota)) out.push('nota: DA CONTROLLARE');
  else if (/verificar|da controllare/i.test(nota) && !/confermat\w* dal docente/i.test(nota)) out.push('nota: da verificare');
  if (c.localizza && !c.vista?.segno && !c.zona_vetrino?.domanda) out.push('domanda sulla figura senza segno');
  if (c.localizza && c.localizza_modo === 'misura' && !c.vista?.misura && !c.zona_vetrino?.domanda) out.push('domanda di misura senza la misura del docente');
  if (c.anonimato && c.anonimato.stato !== 'ok') out.push(c.anonimato.stato === 'problemi' ? 'anonimato: problemi trovati' : 'anonimato da controllare');
  return out;
}
// Statistiche per caso dai risultati: solo il primo tentativo di ogni iscritto (non l'amministratore).
// Con almeno MIN_STAT risposte la difficoltà diventa automatica: media ≥75% Base, ≥50% Intermedio, sotto Avanzato.
// Tenute in memoria qualche minuto per non rileggere tutti i risultati a ogni richiesta.
export const MIN_STAT = 5;
let cacheStat = null;
export function difficoltaDa(media) { return media >= 75 ? 'Base' : media >= 50 ? 'Intermedio' : 'Avanzato'; }
export function calcolaStatistiche(righe) {
  const visti = new Set(), per = new Map();
  for (const r of righe || []) {
    if (!r || r.ruolo === 'admin' || !r.caso || !r.account) continue;
    const k = r.account + '|' + r.caso;
    if (visti.has(k)) continue;             // i risultati arrivano in ordine di data: il primo è il primo tentativo
    visti.add(k);
    const p = Number(r.punteggio); if (!Number.isFinite(p)) continue;
    const s = per.get(r.caso) || { n: 0, somma: 0 }; s.n++; s.somma += p; per.set(r.caso, s);
  }
  const out = {};
  for (const [c, s] of per) { const media = Math.round(s.somma / s.n); out[c] = { n: s.n, media, ...(s.n >= MIN_STAT ? { livello: difficoltaDa(media) } : {}) }; }
  return out;
}
async function statistiche(M) {
  if (cacheStat && Date.now() - cacheStat.t < 5 * 60e3) return cacheStat.v;
  const righe = await M.risultati().catch(() => []);
  const ord = [...righe].sort((a, b) => String(a.data).localeCompare(String(b.data)));
  cacheStat = { t: Date.now(), v: calcolaStatistiche(ord) };
  return cacheStat.v;
}   // i casi senza il campo (i primi) sono visibili
// percorsi accettati per il caricamento delle immagini di un caso
const PERCORSO_OK = /^(serie\/[A-Za-z0-9_-]{1,80}\/[A-Za-z0-9_.-]{1,80}\.dcm|serie\.json)$/;
// 1.326: vetrino caricato dal pannello (già pulito nel browser): un file per cartella, solo gli autori, al massimo 4 GB
// 1.327: anche CZI, iSyntax, MRXS (con la cartella «vetrino») e VSI (con vetrino_ets/stack1/frame_t.ets)
const VETRINO_OK = /^serie\/vetrino_[A-Za-z0-9]{1,40}\/vetrino\.(?:svs|tiff?|ndpi|scn|bif|czi|isyntax|mrxs|vsi)$/, MAX_VETRINO = 4 * 2 ** 30;
const VETRINO_PARTE = /^serie\/vetrino_[A-Za-z0-9]{1,40}\/(?:vetrino\/[A-Za-z0-9_.-]{1,80}|vetrino_ets\/stack1\/frame_t\.ets)$/;
const fileVetrino = (f) => VETRINO_OK.test(f) || VETRINO_PARTE.test(f);
const percorsoOk = (f) => PERCORSO_OK.test(f) || fileVetrino(f);
const csvCampo = (v) => { const s = String(v ?? ''); return /[";\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; };
const pubblicoAccount = (a) => ({ id: a.id, nome: a.nome, ruolo: a.ruolo, attivo: a.attivo !== false,
  creato: a.creato || '', ultimoAccesso: a.ultimoAccesso || '', email: a.email || '', autore: !!a.autore,
  categoria: a.categoria || '', sede: a.sede || '', anno: a.anno || '', confermato: a.stato !== 'attesa',
  noDocente: !!a.noDocente, docenti: Array.isArray(a.docenti) ? a.docenti : [], conPassword: !!a.pw, conCodice: !!a.hash, revisore: !!a.revisore, commissione: !!a.commissione, riservato: !!a.riservato,
  revisoreEscludi: Array.isArray(a.revisoreEscludi) ? a.revisoreEscludi : [], revisoreEnte: a.revisoreEnte || '',
  ...(a.invitato && !a.pw ? { invitoInAttesa: a.invitato } : {}) });
const pulisciTesto = (t, n) => String(t ?? '').replace(/[\u0000-\u001f<>]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, n);
// Fase 2 (28/11/2026): casi caricati dalla piattaforma (scuole e aziende). Ogni caso caricato dal pannello porta
// «anonimato»: stato del controllo («da controllare» / «ok» / «problemi») e registro dei caricamenti e dei controlli
// (chi, quando, quanti file, esclusioni, testo impresso coperto o lasciato, voci della checklist). Mai i valori trovati.
export const CHECKLIST_ANON = ['anteprime', 'testo', 'testi', 'autorizzazione'];
const nIntero = (x) => Math.max(0, Math.min(1e6, Math.round(+x || 0)));
// 14/12/2026: versione della dichiarazione di chi carica (condizioni + titolarità dei dati), salvata nel registro
export const CONDIZIONI_CARICAMENTO = 'condizioni e titolarità 2026-12-14';
export function voceRegistro(io, azione, r = {}) {
  const esclusi = {};
  for (const [k, v] of Object.entries(r && typeof r.esclusi === 'object' && r.esclusi ? r.esclusi : {}).slice(0, 12)) esclusi[pulisciTesto(k, 80)] = nIntero(v);
  const v = { data: ora16(), da: io.id, nome: io.nome || '', azione };
  for (const k of ['file', 'serie', 'immagini', 'zone', 'coperte', 'lasciate', 'ocr']) if (r && r[k] != null) v[k] = nIntero(r[k]);
  if (Object.keys(esclusi).length) v.esclusi = esclusi;
  if (Array.isArray(r?.checklist)) v.checklist = CHECKLIST_ANON.filter((x) => r.checklist.includes(x));
  if (r?.esito) v.esito = r.esito === 'ok' ? 'ok' : 'problemi';
  if (r?.condizioni === true) v.condizioni = CONDIZIONI_CARICAMENTO;   // 14/12: condizioni accettate e titolarità dichiarata
  if (r?.origine === 'pacs') v.origine = 'pacs';   // immagini importate dal PACS (on premise)
  if (Array.isArray(r?.problemi) && r.problemi.length) v.problemi = r.problemi.slice(0, 20).map((x) => pulisciTesto(x, 120));
  return v;
}
export const conRegistro = (an, voce, stato) => ({ ...(an || {}), ...(stato ? { stato } : {}), registro: [...((an && an.registro) || []), voce].slice(-50) });
const ritardo = (ms) => new Promise((r) => setTimeout(r, ms));
const EMAIL_OK = /^[^\s@<>",;]{1,64}@[^\s@<>",;]{1,190}\.[a-z]{2,24}$/i;
// 28/11: tipi delle segnalazioni sul programma
export const TIPI_SEGNALAZIONE = { errore: 'Qualcosa non funziona', caso: 'Errore in un caso clinico', idea: 'Suggerimento', illecito: 'Contenuto illecito (DSA)', altro: 'Altro' };
const pulisciEmail = (e) => { const x = String(e || '').trim().toLowerCase().slice(0, 254); return EMAIL_OK.test(x) ? x : ''; };
// Date «italiane» (1.261, test/date.test.mjs): le scadenze sono giorni del calendario italiano, mentre le date salvate
// sono in UTC («AAAA-MM-GG HH:MM»). Senza conversione, un compito che scade il 20 restava aperto fino all'1 o alle 2 di
// notte del 21 e, nel giorno della scadenza, chi è in un altro fuso vedeva date sbagliate. L'ora legale è quella di Roma.
const FMT_ROMA = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Rome', year: 'numeric', month: '2-digit', day: '2-digit' });
const FMT_OFF = new Intl.DateTimeFormat('en-US', { timeZone: 'Europe/Rome', timeZoneName: 'shortOffset' });
/** il giorno di calendario in Italia («AAAA-MM-GG») in un istante (millisecondi o Date) */
export const giornoItalia = (t = Date.now()) => FMT_ROMA.format(new Date(t));
/** n giorni di calendario dopo il giorno «AAAA-MM-GG» (non n×24 ore: col cambio dell'ora un giorno ne ha 23 o 25) */
export const piuGiorni = (g, n) => new Date(Date.parse(g + 'T12:00:00Z') + n * 86400000).toISOString().slice(0, 10);
const minutiRoma = (t) => { const m = (FMT_OFF.formatToParts(new Date(t)).find((p) => p.type === 'timeZoneName')?.value || '').match(/GMT([+-])(\d+)(?::(\d+))?/); return m ? (m[1] === '-' ? -1 : 1) * (+m[2] * 60 + +(m[3] || 0)) : 0; };
/** fine (23:59 in Italia) del giorno «AAAA-MM-GG», nel formato UTC delle date salvate */
export function fineGiornoItalia(g) {
  const [a, m, d] = g.split('-').map(Number), t = Date.UTC(a, m - 1, d, 23, 59);
  return new Date(t - minutiRoma(t - 3 * 3600000) * 60000).toISOString().slice(0, 16).replace('T', ' ');
}
const dataIt = (d) => (/^\d{4}-\d{2}-\d{2}$/.test(d || '') ? `${d.slice(8, 10)}/${d.slice(5, 7)}/${d.slice(0, 4)}` : '');
// ---------------- sponsor (solo nella vetrina gratuita radio-quiz.it; mai nelle istanze delle aziende)
// Sponsor: { id, nome, link (https), testo, logo (data URL png/jpeg/webp/svg, max ~200 kB), posizioni: ['accesso','home','caso'],
//            dal, al ('AAAA-MM-GG', facoltativi), attivo }. Agli sponsor non va alcun dato personale: si contano
//            solo in forma aggregata le visualizzazioni e i clic per giorno.
export const POSIZIONI_SPONSOR = ['accesso', 'home', 'caso'];
const LOGO_OK = /^data:image\/(png|jpeg|webp|svg\+xml);base64,[A-Za-z0-9+/=]+$/;
function pulisciSponsor(d, prima = {}) {
  const t = (x, n) => String(x ?? '').replace(/[\u0000-\u001f<>]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, n);
  const data = (x) => (/^\d{4}-\d{2}-\d{2}$/.test(x || '') ? x : '');
  const link = t(d.link ?? prima.link, 300);
  const logo = typeof d.logo === 'string' ? d.logo : prima.logo || '';
  return { id: prima.id, nome: t(d.nome ?? prima.nome, 80) || 'Sponsor', link: /^https:\/\/[^\s"'<>]+$/.test(link) ? link : '',
    testo: t(d.testo ?? prima.testo, 200), logo: logo.length <= 280000 && LOGO_OK.test(logo) ? logo : '',
    posizioni: (Array.isArray(d.posizioni) ? d.posizioni : prima.posizioni || POSIZIONI_SPONSOR).filter((x) => POSIZIONI_SPONSOR.includes(x)),
    dal: data(d.dal ?? prima.dal), al: data(d.al ?? prima.al), attivo: typeof d.attivo === 'boolean' ? d.attivo : prima.attivo !== false,
    creato: prima.creato || new Date().toISOString().slice(0, 10) };
}
const sponsorAttivo = (x, oggi = giornoItalia()) => x.attivo !== false && (!x.dal || x.dal <= oggi) && (!x.al || x.al >= oggi);
const PAGINE_TRAFFICO = new Set(['community', 'sfida', 'sfide', 'cruscotto', 'vetrini', 'allenamento', 'progressi', 'elenco', 'caso', 'editor', 'nuovo', 'aggiungi', 'analisi', 'esame', 'confronto', 'proponi', 'errore', 'aiuto', 'profilo',
  'gestione-casi', 'classi', 'percorsi', 'revisione', 'account', 'accesso', 'iscriviti', 'conferma', 'nuova-password']);
const ora16 = () => new Date().toISOString().slice(0, 16).replace('T', ' ');

/**
 * req = { metodo, percorso, headers, corpo }
 * cfg = { hashAdmin, segreto, magazzino, sicuro }
 * → { stato, headers, corpo }
 */
// ---------------- elementi di gioco: punti, serie di risposte esatte, livelli
// Calcolati ogni volta dai risultati salvati (nessun dato in più da tenere allineato).
// Punti solo al primo tentativo di ogni caso: ripetere un caso già visto non fa salire la classifica.
export const LIVELLI_GIOCO = [
  [0, 'Matricola'], [50, 'Osservatore'], [150, 'Apprendista'], [300, 'Lettore'],
  [500, 'Lettore esperto'], [800, 'Refertatore'], [1200, 'Radiologo'], [1700, 'Radiologo esperto'],
  [2300, 'Consulente'], [3000, 'Maestro'],
];
export function livelloDi(punti) {
  let n = 0;
  while (n + 1 < LIVELLI_GIOCO.length && punti >= LIVELLI_GIOCO[n + 1][0]) n++;
  const prossimo = LIVELLI_GIOCO[n + 1];
  return { n: n + 1, nome: LIVELLI_GIOCO[n][1], da: LIVELLI_GIOCO[n][0], a: prossimo ? prossimo[0] : null, prossimo: prossimo ? prossimo[1] : null };
}
// punti di una risposta al primo tentativo: fino a 10 per il punteggio, +5 se esatta,
// e un bonus per la serie di risposte esatte di fila (da 2 in su, massimo +5)
export function puntiRisposta(punteggio, perfetta, serie) {
  return Math.round((Number(punteggio) || 0) / 10) + (perfetta ? 5 + Math.min(Math.max(serie - 1, 0), 5) : 0);
}
// Ripasso degli errori (ripetizione dilazionata): un caso sbagliato torna dopo 1 giorno; ogni risposta
// esatta successiva allunga l'attesa (7, poi 30 giorni); dopo 3 risposte esatte di fila esce dal ripasso.
// Un nuovo errore lo riporta a 1 giorno.
export const INTERVALLI_RIPASSO = [1, 7, 30];
export function ripasso(mie, adesso = new Date()) {
  const per = new Map();
  for (const r of mie) { const c = String(r.caso); if (!per.has(c)) per.set(c, []); per.get(c).push(r); }
  const out = [];
  for (const [caso, l] of per) {
    if (!l.some((r) => !r.perfetta)) continue;            // mai sbagliato: niente ripasso
    let k = 0;
    for (const r of l) k = r.perfetta ? k + 1 : 0;        // risposte esatte di fila dopo l'ultimo errore
    if (k >= INTERVALLI_RIPASSO.length) continue;          // imparato
    const ultima = l[l.length - 1], giorni = INTERVALLI_RIPASSO[k];
    const t = new Date(String(ultima.data).replace(' ', 'T') + ':00Z');
    const scadenza = new Date(t.getTime() + giorni * 86400000);
    out.push({ caso, ultimo: Number(ultima.punteggio) || 0, esatte: k, giorni, scadenza: scadenza.toISOString().slice(0, 10), dovuto: scadenza <= adesso });
  }
  return out.sort((a, b) => a.scadenza.localeCompare(b.scadenza));
}
// stato di un compito per una persona: casi svolti (almeno un tentativo), entro la scadenza, punteggio medio (primo tentativo di ogni caso)
export function statoCompito(k, righe) {
  const fine = /^\d{4}-\d{2}-\d{2}$/.test(k.scadenza || '') ? fineGiornoItalia(k.scadenza) : null, migliori = {};
  let inTempo = 0;
  for (const id of k.casi || []) {
    const l = righe.filter((r) => String(r.caso) === id).sort((a, b) => String(a.data).localeCompare(String(b.data)));
    if (!l.length) continue;
    migliori[id] = Number(l[0].punteggio) || 0;   // 18/12: conta il primo tentativo (ripetere il caso non migliora il voto)
    if (!fine || String(l[0].data) <= fine) inTempo++;
  }
  const fatti = Object.keys(migliori).length, v = Object.values(migliori);
  return { fatti, totale: (k.casi || []).length, inTempo, media: v.length ? Math.round(v.reduce((a, b) => a + b, 0) / v.length) : null,
    fatti_ids: Object.keys(migliori) };
}
// 17/12/2026 modalità di risposta: le righe vecchie senza modo sono a scelta multipla
export const MODI_RISPOSTA = ['scelte', 'reperto', 'referto'];
// pesi dei punti (livello, classifiche) per modalità, decisi il 17/12/2026: trovare il reperto ×0,5, scelta multipla ×1,
// scrittura del referto ×2. Il punteggio in % del caso resta quello della modalità.
export const PESI_MODO = { reperto: 0.5, scelte: 1, referto: 2 };
export function modoRisposta(m) { return MODI_RISPOSTA.includes(m) ? m : 'scelte'; }
// il caso ha un reperto da segnare (segno o zona sul vetrino del docente)?
export function localizzabile(c) { return !!(c?.zona_vetrino?.domanda || c?.vista?.segno || (c?.localizza_modo === 'contorno' && c?.vista?.contorno) || (c?.localizza_modo === 'misura' && c?.vista?.misura)); }
// 17/12/2026 obiettivo del giorno (casi diversi fatti oggi, ora italiana) e giorni di fila con almeno un caso
export const OBIETTIVO_GIORNO = 3;
const giornoDi = (data) => { const t = Date.parse(String(data || '').replace(' ', 'T') + ':00Z'); return Number.isFinite(t) ? giornoItalia(t) : ''; };
export function giornate(mie, adesso = Date.now()) {
  const oggi = giornoItalia(adesso), giorni = new Set(mie.map((r) => giornoDi(r.data)).filter(Boolean));
  const casiOggi = new Set(mie.filter((r) => giornoDi(r.data) === oggi).map((r) => String(r.caso))).size;
  let fila = 0, t = adesso;
  if (!giorni.has(oggi)) t -= 86400000;                // la serie resta viva finché oggi non è finito
  while (giorni.has(giornoItalia(t))) { fila++; t -= 86400000; }
  return { oggi: casiOggi, obiettivo: OBIETTIVO_GIORNO, giorni: fila, fattoOggi: giorni.has(oggi) };
}
// risposta data dopo un istante ISO (l'id della risposta comincia con l'istante preciso; le date si fermano al minuto)
export function rispostaDopo(r, da) {
  const id = String(r.id || '');
  return /^\d{4}-\d{2}-\d{2}T[\d:.]+Z/.test(id) ? id.split('#')[0] > da : String(r.data || '') > String(da).slice(0, 16).replace('T', ' ');
}
export function progressi(righe, account, adesso = Date.now()) {
  const mie = righe.filter((r) => r.account === account).sort((a, b) => String(a.data).localeCompare(String(b.data)));
  const visti = new Set(), provati = new Set(), casi = {}, modi = {};
  let punti = 0, serie = 0, migliore = 0, perfetti = 0, ultimi = 0;
  for (const r of mie) {
    const c = String(r.caso), m = modoRisposta(r.dettagli?.modo), k = c + '|' + m;
    casi[c] = Math.max(casi[c] ?? 0, Number(r.punteggio) || 0);
    (modi[c] ||= {})[m] = Math.max(modi[c][m] ?? 0, Number(r.punteggio) || 0);
    visti.add(c);
    // 17/12/2026: i punti si guadagnano al primo tentativo di ogni modalità (scelta multipla, segna il reperto, referto),
    // così rifare lo stesso caso in un altro modo conviene; i tentativi successivi nella stessa modalità non danno punti
    if (provati.has(k)) { ultimi = 0; continue; }
    provati.add(k);
    serie = r.perfetta ? serie + 1 : 0;
    if (r.perfetta) perfetti++;
    migliore = Math.max(migliore, serie);
    ultimi = Math.round(puntiRisposta(r.punteggio, r.perfetta, serie) * PESI_MODO[m]);
    punti += ultimi;
  }
  return { punti, livello: livelloDi(punti), serie, migliore, casiRisolti: visti.size, perfetti, casi, modi, ultimi, ripasso: ripasso(mie), giornata: giornate(mie, adesso) };
}


// ---------------- avvisi per email (testo semplice + HTML essenziale)
const escH = (t) => String(t ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const PIEDE_AVVISI = 'Ricevi questo messaggio perché un tuo docente ti ha assegnato dei casi. Per non ricevere più avvisi, toglili nel tuo profilo («Il mio profilo»).';
function corpoEmail(righe, link, { pulsante = 'Apri la piattaforma', piede = PIEDE_AVVISI } = {}) {
  const testo = righe.join('\n') + `\n\n${pulsante}: ${link}\n\n${piede}`;
  const html = `<div style="font-family:system-ui,sans-serif;font-size:15px;line-height:1.5;color:#1b2430">${righe.map((r) => (r ? `<p style="margin:0 0 8px">${escH(r)}</p>` : '')).join('')}
    <p style="margin:16px 0"><a href="${escH(link)}" style="background:#2f7de1;color:#fff;padding:9px 16px;border-radius:6px;text-decoration:none">${escH(pulsante)}</a></p>
    <p style="color:#6b7684;font-size:12px">${escH(piede)}</p></div>`;
  return { testo, html };
}
const radice = (indirizzo) => String(indirizzo || '').replace(/\/+$/, '');
/** [oggetto, corpo] dell'email di conferma dell'iscrizione. */
export function testoConferma(nome, indirizzo, codice) {
  const link = `${radice(indirizzo)}/#/conferma/${codice}`;
  return ['Conferma la tua iscrizione a Quiz Radiologia', corpoEmail([`Ciao ${nome},`,
    'grazie per esserti iscritto a Quiz Radiologia, la piattaforma di casi radiologici anonimi per la formazione (versione dimostrativa: proof of concept).',
    'Per attivare l\'account conferma il tuo indirizzo email con il pulsante qui sotto. Il link vale 48 ore.'], link,
  { pulsante: 'Conferma l\'indirizzo', piede: 'Se non ti sei iscritto tu, ignora questo messaggio: senza conferma l\'account non viene attivato e viene cancellato.' })];
}
/** [oggetto, corpo] dell'email per scegliere una nuova password. */
export function testoNuovaPassword(nome, indirizzo, codice) {
  const link = `${radice(indirizzo)}/#/nuova-password/${codice}`;
  return ['Nuova password per Quiz Radiologia', corpoEmail([`Ciao ${nome},`,
    'abbiamo ricevuto una richiesta di nuova password per il tuo account. Il link vale un\'ora e si può usare una sola volta.'], link,
  { pulsante: 'Scegli la nuova password', piede: 'Se non l\'hai chiesta tu, ignora questo messaggio: la password attuale resta valida.' })];
}
/** [oggetto, corpo] dell'invito di un account creato dall'amministratore (link per scegliere la password, 7 giorni). */
export function testoInvito(nome, indirizzo, codice, ruolo, azienda = '') {
  const link = `${radice(indirizzo)}/#/nuova-password/${codice}`;
  const come = { admin: 'amministratore', docente: 'docente' }[ruolo] || 'specializzando';
  const dove = azienda ? `la piattaforma di formazione radiologica di ${azienda}` : 'Quiz Radiologia, la piattaforma di casi radiologici anonimi per la formazione';
  return [azienda ? `Invito alla piattaforma di formazione di ${azienda}` : 'Invito a Quiz Radiologia', corpoEmail([`Ciao ${nome},`,
    `sei stato invitato come ${come} in ${dove}.`,
    'Per entrare scegli la tua password con il pulsante qui sotto: il link vale 7 giorni e si può usare una sola volta. Poi entrerai con questo indirizzo email e la password.'], link,
  { pulsante: 'Scegli la password', piede: 'Se non ti aspettavi questo invito, ignora il messaggio o rispondi per segnalarlo.' })];
}
// istanza: la vetrina pubblica (radio-quiz.it, dimostrazione con iscrizione libera) o la piattaforma di un'azienda
// (installazione separata, solo account invitati dall'amministratore, nessuna pagina pubblica)
export const istanzaDi = (cfg) => {
  const i = cfg?.istanza || {}, azienda = i.modo === 'azienda', oggi = giornoItalia();
  const scadenza = azienda && /^\d{4}-\d{2}-\d{2}$/.test(i.scadenza || '') ? i.scadenza : '';
  // piattaforma di un cliente sospesa o con il servizio scaduto: entra solo l'amministratore (per esportare i dati)
  const blocco = !azienda ? '' : i.sospesa ? 'sospesa' : scadenza && oggi > scadenza ? 'scaduta' : '';
  const utentiMax = azienda ? Math.max(0, parseInt(i.utentiMax, 10) || 0) : 0;
  return { modo: azienda ? 'azienda' : 'vetrina', nome: String(i.nome || '').slice(0, 120), contatto: String(i.contatto || '').slice(0, 254),
    ...(blocco ? { blocco } : {}), ...(scadenza ? { scadenza } : {}), ...(utentiMax ? { utentiMax } : {}) };
};
const messaggioBlocco = (IST) => (IST.blocco === 'sospesa' ? 'La piattaforma è sospesa' : `Il servizio della piattaforma è terminato il ${IST.scadenza.split('-').reverse().join('/')}`)
  + `: per informazioni scrivi ${IST.contatto ? 'a ' + IST.contatto : 'al referente della tua azienda'}.`;
/** [oggetto, {testo, html}] per l'assegnazione di uno o più compiti. */
export function testoAssegnazione(a, classe, compiti, titoli, indirizzo = '', docente = '') {
  const righe = [`Ciao ${a.nome},`, `${docente ? docente + ' ti ha' : 'Ti è stato'} assegnato ${compiti.length === 1 ? 'un nuovo compito' : compiti.length + ' nuovi compiti'} nella classe «${classe.nome}»:`];
  for (const k of compiti) {
    righe.push(`• ${k.titolo}: ${k.casi.length} ${k.casi.length === 1 ? 'caso' : 'casi'}${k.scadenza ? `, da completare entro il ${dataIt(k.scadenza)}` : ''}.`);
    k.casi.slice(0, 8).forEach((c) => righe.push(`   – ${titoli.get(c) || c}`));
    if (k.casi.length > 8) righe.push(`   – … e altri ${k.casi.length - 8}`);
  }
  righe.push('', 'Trovi i compiti nella pagina iniziale, sotto «Compiti assegnati».');
  const o = compiti.length === 1 ? `Nuovo compito: ${compiti[0].titolo}` : `${compiti.length} nuovi compiti`;
  return [o, corpoEmail(righe, indirizzo || '/')];
}
/** Promemoria giornaliero (pianificato): due giorni prima della scadenza, a chi non ha ancora finito. */
export async function promemoria(cfg, oggi = new Date()) {
  const M = cfg.magazzino;
  // manutenzione automatica: le iscrizioni mai confermate vengono cancellate dopo una settimana
  let cancellati = 0;
  for (const a of await M.elencoAccount()) {
    if (a.stato === 'attesa' && a.conferma?.scad && a.conferma.scad < oggi.getTime() - 86400000 * 5) { await M.eliminaAccount(a.id); cancellati++; }
  }
  // 29/11: contatori del freno sulle iscrizioni più vecchi di due giorni
  if (M.elencoLimiti) { const lim = oraChiave(oggi.getTime() - 2 * 86400000); for (const sk of await M.elencoLimiti()) if ((sk.split('#')[1] || '') < lim) await M.eliminaLimite(sk); }
  // conservazione: gli account inattivi da 24 mesi vengono cancellati (avviso un mese prima); le risposte restano anonime
  const mesi = (n) => new Date(oggi.getTime() - n * 30.44 * 86400000).toISOString().slice(0, 16).replace('T', ' ');
  for (const a of istanzaDi(cfg).modo === 'azienda' ? [] : await M.elencoAccount()) {   // in un'azienda decide l'amministratore
    if (!a.pw || a.stato === 'attesa') continue;
    const ultimo = a.ultimoAccesso || a.creato || '';
    if (!ultimo) continue;
    if (ultimo < mesi(24) && a.avvisoInattivo) {
      if (M.anonimizzaRisultati) await M.anonimizzaRisultati(a.id);
      await M.eliminaAccount(a.id); cancellati++;
    } else if (ultimo < mesi(23) && !a.avvisoInattivo && cfg.inviaEmail && a.email) {
      await cfg.inviaEmail(a.email, 'Il tuo account Quiz Radiologia sta per essere cancellato', corpoEmail([`Ciao ${a.nome},`,
        'non entri in Quiz Radiologia da quasi due anni. Per non conservare dati inutilmente, tra un mese il tuo account verrà cancellato; le tue risposte resteranno solo in forma anonima.',
        'Se vuoi tenerlo, basta entrare una volta prima di allora.'], radice(cfg.indirizzo) + '/', { pulsante: 'Entra in Quiz Radiologia', piede: 'Messaggio di servizio: non è necessario rispondere.' }))
        .then(() => M.scriviAccount({ ...a, avvisoInattivo: ora16() })).catch((e) => console.error('inattivo', e?.message || e));
    }
  }
  // 28/11: le segnalazioni sul programma restano 12 mesi
  if (M.elencoSegnalazioni && M.eliminaSegnalazione) {
    const limite = new Date(oggi.getTime() - 365 * 86400000).toISOString().slice(0, 16).replace('T', ' ');
    for (const s of await M.elencoSegnalazioni().catch(() => [])) if (String(s.data) < limite) await M.eliminaSegnalazione(s.id).catch(() => {});
  }
  // 5/12: le notifiche della campanella restano 180 giorni
  if (M.elencoNotifiche && M.eliminaNotifica) {
    const limite = new Date(oggi.getTime() - 180 * 86400000).toISOString().slice(0, 16).replace('T', ' ');
    for (const n of await M.elencoNotifiche().catch(() => [])) if (String(n.data) < limite) await M.eliminaNotifica(n.id).catch(() => {});
  }
  const settimana = await emailSettimana(cfg, oggi).catch((e) => { console.error('settimana', e?.message || e); return 0; });
  const richiami = await emailRichiamo(cfg, oggi).catch((e) => { console.error('richiamo', e?.message || e); return 0; });
  if (!cfg.inviaEmail || !M.elencoClassi) return { inviati: 0, cancellati, settimana, richiami };
  const tra = (n) => piuGiorni(giornoItalia(oggi), n);
  const obiettivo = tra(2);
  const [classi, account, righe, casi] = await Promise.all([M.elencoClassi(), M.elencoAccount(), M.risultati(), M.elencoCasi()]);
  const acc = new Map(account.map((a) => [a.id, a])), titoli = new Map(casi.map((c) => [c.id, c.titolo || c.id]));
  let inviati = 0;
  for (const c of classi) for (const k of c.compiti || []) {
    if (k.scadenza !== obiettivo) continue;
    for (const m of c.membri || []) {
      const a = acc.get(m);
      if (!a?.email || a.attivo === false || a.avvisi === false || !segue(a, c)) continue;
      const st = statoCompito(k, righe.filter((r) => r.account === m));
      if (st.fatti >= st.totale) continue;
      const mancano = k.casi.filter((x) => !st.fatti_ids.includes(x));
      const r = [`Ciao ${a.nome},`, `il compito «${k.titolo}» (classe «${c.nome}») scade il ${dataIt(k.scadenza)}: hai svolto ${st.fatti} casi su ${st.totale}.`, 'Mancano:'];
      mancano.slice(0, 10).forEach((x) => r.push(`   – ${titoli.get(x) || x}`));
      if (mancano.length > 10) r.push(`   – … e altri ${mancano.length - 10}`);
      try { await cfg.inviaEmail(a.email, `Promemoria: «${k.titolo}» scade il ${dataIt(k.scadenza)}`, corpoEmail(r, cfg.indirizzo || '/')); inviati++; }
      catch (e) { console.error('promemoria', e?.message || e); }
    }
  }
  // il lunedì: riepilogo settimanale ai docenti
  const riepiloghi = oggi.getUTCDay() === 1 ? await riepilogoDocenti(cfg, oggi) : 0;
  const revisori = oggi.getUTCDay() === 1 ? (await avvisoRevisori(cfg, oggi).catch((e) => { console.error('revisori', e?.message || e); return { inviati: 0 }; })).inviati : 0;
  return { inviati, cancellati, riepiloghi, settimana, richiami, ...(revisori ? { revisori } : {}) };
}
export const firmaSettimana = (segreto, id, cosa = 'settimana') => createHmac('sha256', String(segreto || '')).update(cosa + ':' + id).digest('hex').slice(0, 24);
/** Promemoria con un caso nuovo (2/12/2026): solo a chi l'ha chiesto (richiamo: true), quando non entra da 3 giorni.
 *  Uno solo per ogni assenza: si ricorda in «richiamoInviato» l'ultimo accesso a cui si riferisce, e un altro parte solo
 *  dopo che la persona è tornata e poi è di nuovo sparita. Il caso: uno non ancora risolto, facile, di preferenza una RX. */
export async function emailRichiamo(cfg, oggi = new Date()) {
  const M = cfg.magazzino;
  if (!cfg.inviaEmail || istanzaDi(cfg).modo === 'azienda') return 0;
  const limite = new Date(oggi.getTime() - 3 * 86400000).toISOString().slice(0, 16).replace('T', ' ');
  const da = (await M.elencoAccount()).filter((a) => a.richiamo === true && a.email && a.attivo !== false && a.stato !== 'attesa'
    && a.ruolo !== 'admin' && (a.ultimoAccesso || a.creato || '9') < limite && a.richiamoInviato !== (a.ultimoAccesso || a.creato));
  if (!da.length) return 0;
  const [righe, casi] = await Promise.all([M.risultati(), M.elencoCasi()]);
  const peso = (c) => (c.difficolta === 'Base' ? 0 : c.difficolta === 'Intermedio' ? 2 : 4) + (c.modalita === 'RX' ? 0 : 1);
  const ordinati = casi.filter((c) => visibile(c) && !attendeSfida(c.id) && ID_OK.test(c.id || '')).sort((x, y) => peso(x) - peso(y) || (x.id < y.id ? -1 : 1));
  const sito = radice(cfg.indirizzo);
  let n = 0;
  for (const a of da) {
    const fatti = new Set(righe.filter((r) => r.account === a.id).map((r) => r.caso));
    const c = ordinati.find((x) => !fatti.has(x.id)); if (!c) continue;
    const esci = `${sito}/api/richiamo/esci?u=${encodeURIComponent(a.id)}&t=${firmaSettimana(cfg.segreto, a.id, 'richiamo')}`;
    try {
      await cfg.inviaEmail(a.email, `Un caso ti aspetta: ${c.titolo || 'nuovo caso'}`, corpoEmail([`Ciao ${a.nome},`,
        `è da qualche giorno che non passi da Quiz Radiologia. Ti abbiamo tenuto da parte un caso: «${c.titolo || 'un nuovo caso'}».`,
        `Ci vogliono pochi minuti: apri le immagini, dai la tua diagnosi e la correzione arriva subito.`],
        `${sito}/#/caso/${c.id}`, { pulsante: 'Apri il caso', piede: `Ricevi questa email perché hai chiesto il promemoria. Ne mandiamo al massimo una ogni volta che non passi per qualche giorno. Per non riceverla più: ${esci}` }));
      await M.scriviAccount({ ...a, richiamoInviato: a.ultimoAccesso || a.creato }); n++;
    } catch (e) { console.error('richiamo', e?.message || e); }
  }
  return n;
}
/** Caso della settimana per email (27/11): dal file pubblico settimana.json, a chi l'ha chiesto (settimana: true),
 *  al più una volta per caso, solo nella sua settimana (7 giorni dalla data «da»). */
export async function emailSettimana(cfg, oggi = new Date(), leggi = null) {
  const M = cfg.magazzino;
  if (!cfg.inviaEmail || istanzaDi(cfg).modo === 'azienda') return 0;
  const sito = radice(cfg.indirizzo);
  let l = null; try { l = leggi ? await leggi() : await fetch(sito + '/settimana.json').then((r) => (r.ok ? r.json() : null)); } catch { return 0; }
  const g = giornoItalia(oggi);
  const c = (Array.isArray(l) ? l : []).filter((x) => x && /^\d{4}-\d{2}-\d{2}$/.test(x.da || '') && x.da <= g && ID_OK.test(x.id || '')).sort((x, y) => (x.da < y.da ? 1 : -1))[0];
  if (!c || piuGiorni(c.da, 6) < g) return 0;
  let n = 0;
  for (const a of await M.elencoAccount()) {
    if (a.settimana !== true || !a.email || a.attivo === false || a.stato === 'attesa' || a.settimanaInviata === c.da) continue;
    const esci = `${sito}/api/settimana/esci?u=${encodeURIComponent(a.id)}&t=${firmaSettimana(cfg.segreto, a.id)}`;
    try {
      await cfg.inviaEmail(a.email, `Caso della settimana: ${c.titolo || 'nuovo caso'}`, corpoEmail([`Ciao ${a.nome},`,
        `il caso di questa settimana è «${c.titolo || 'un nuovo caso'}». Ci vogliono pochi minuti: apri le immagini e dai la tua diagnosi.`],
        `${sito}/#/caso/${c.id}`, { pulsante: 'Apri il caso', piede: `Ricevi questa email perché l'hai chiesta nel tuo profilo. Per non riceverla più: ${esci}` }));
      await M.scriviAccount({ ...a, settimanaInviata: c.da }); n++;
    } catch (e) { console.error('settimana', e?.message || e); }
  }
  return n;
}
/** Avviso ai revisori dei casi (27/11): elenco dei casi da rivedere (stesso criterio della pagina «Casi da rivedere»),
 *  al più una volta ogni 7 giorni per revisore salvo forza; nota facoltativa dell'amministratore (domande per il medico). */
export async function avvisoRevisori(cfg, oggi = new Date(), { forza = false, nota = '' } = {}) {
  const M = cfg.magazzino;
  if (!cfg.inviaEmail) return { inviati: 0, casi: 0 };
  const tutti = (await M.elencoCasi()).filter((c) => c.visibile !== false).map((c) => ({ c, motivo: motivoRevisione(c) }))
    .filter((x) => x.motivo && x.c.revisione?.esito !== 'confermato').sort((a, b) => (a.c.id < b.c.id ? -1 : 1));
  if (!tutti.length) return { inviati: 0, casi: 0 };
  const sito = radice(cfg.indirizzo), soglia = new Date(oggi.getTime() - 6.5 * 86400000).toISOString().slice(0, 16).replace('T', ' ');
  const testoNota = String(nota || '').trim().slice(0, 4000).split('\n').map((r) => r.trimEnd());
  let inviati = 0;
  for (const a of await M.elencoAccount()) {
    if (!a.revisore || !a.email || a.attivo === false || a.stato === 'attesa') continue;
    if (!forza && (a.avvisi === false || (a.avvisoRevisore && a.avvisoRevisore > soglia))) continue;
    const casi = tutti.filter((x) => !fuoriAmbito(a, x.c));   // 7/12: solo i distretti del suo ambito
    if (!casi.length) continue;
    const r = [`Ciao ${a.nome},`, casi.length === 1 ? 'c\'è 1 caso in attesa della tua revisione medica su Quiz Radiologia:'
      : `ci sono ${casi.length} casi in attesa della tua revisione medica su Quiz Radiologia:`];
    casi.slice(0, 25).forEach((x) => r.push(`   – n. ${x.c.id.replace(/^caso-tcia-/, '')} · ${x.c.titolo || x.c.id} (${x.motivo})`));
    if (casi.length > 25) r.push(`   – … e altri ${casi.length - 25}`);
    r.push('', 'Per ogni caso: aprilo dalla pagina «Casi da rivedere», controlla immagini, risposte e spiegazione, poi «Confermo» oppure «Da correggere» con una nota.');
    if (testoNota.some(Boolean)) r.push('', ...testoNota);
    try {
      await cfg.inviaEmail(a.email, `Quiz Radiologia: ${casi.length} ${casi.length === 1 ? 'caso' : 'casi'} da rivedere`, corpoEmail(r, `${sito}/#/revisione`,
        { pulsante: 'Apri i casi da rivedere', piede: 'Ricevi questo messaggio perché sei revisore dei casi di Quiz Radiologia. Puoi disattivare gli avvisi per email dal tuo profilo («Il mio profilo»).' }));
      await M.scriviAccount({ ...a, avvisoRevisore: oggi.toISOString().slice(0, 16).replace('T', ' ') }); inviati++;
    } catch (e) { console.error('revisori', e?.message || e); }
  }
  return { inviati, casi: tutti.length };
}
const PIEDE_DOCENTE = 'Ricevi questo messaggio perché sei docente su Quiz Radiologia. Puoi disattivare gli avvisi per email dal tuo profilo («Il mio profilo»).';
/** Riepilogo settimanale per ogni docente: attività di chi lo ha scelto negli ultimi 7 giorni e compiti in scadenza. */
/** Riepilogo mensile per un docente (o per l'amministratore, docente = null): chi è fermo da 30 giorni, i temi
 *  sbagliati più spesso nel mese (per persona e in tutto), i casi troppo facili o troppo difficili per tutti gli iscritti
 *  (primo tentativo, almeno 5 persone) con il distrattore scelto più spesso: serve anche a correggere i casi. */
export function riepilogoMensile({ account, righe, casi, classi = [], errori = [] }, docente, oggi = new Date()) {
  const da = new Date(oggi.getTime() - 30 * 86400000).toISOString().slice(0, 16).replace('T', ' ');
  const membriClassi = new Set(classi.filter((c) => !docente || c.proprietario === docente).flatMap((c) => c.membri || []));
  const studenti = account.filter((a) => a.attivo !== false && a.stato !== 'attesa' && a.ruolo !== 'admin'
    && (!docente ? a.ruolo === 'specializzando' : (a.docenti || []).includes(docente) || membriClassi.has(a.id)));
  const perId = Object.fromEntries(casi.map((c) => [c.id, c]));
  const persone = studenti.map((a) => {
    const tutte = righe.filter((r) => r.account === a.id), mese = tutte.filter((r) => String(r.data) >= da);
    const ultima = tutte.map((r) => String(r.data)).sort().pop() || '';
    const temi = analisiTemi(mese, perId).filter((t) => t.errori >= 3 && t.perc >= 40).sort((x, y) => y.errori - x.errori).slice(0, 3)
      .map((t) => ({ nome: t.nome, zona: t.zona, errori: t.errori, prove: t.prove, perc: t.perc }));
    return { id: a.id, nome: a.nome, categoria: CATEGORIE[a.categoria] || '', risposte: mese.length, casi: new Set(mese.map((r) => r.caso)).size,
      media: mese.length ? Math.round(mese.reduce((t, r) => t + (Number(r.punteggio) || 0), 0) / mese.length) : null, ultima, fermo: !mese.length, temi,
      errore: riassuntoErrori(errori.filter((e) => e.account === a.id && String(e.data) >= da)) };
  }).sort((x, y) => x.nome.localeCompare(y.nome, 'it'));
  const ids = new Set(studenti.map((a) => a.id));
  const temiGruppo = analisiTemi(righe.filter((r) => ids.has(r.account) && String(r.data) >= da), perId).filter((t) => t.errori >= 3)
    .sort((x, y) => y.errori - x.errori).slice(0, 8).map((t) => ({ nome: t.nome, zona: t.zona, errori: t.errori, prove: t.prove, perc: t.perc, casi: t.casi.slice(0, 5) }));
  // taratura dei casi: primo tentativo di ogni persona, su tutti gli iscritti
  const primi = {}; for (const r of [...righe].sort((x, y) => String(x.data).localeCompare(String(y.data)))) { const k = `${r.account}|${r.caso}`; if (!primi[k]) primi[k] = r; }
  const per = {}; for (const r of Object.values(primi)) (per[r.caso] ||= []).push(r);
  const taratura = Object.entries(per).filter(([id, l]) => l.length >= 5 && perId[id] && visibile(perId[id])).map(([id, l]) => {
    const media = Math.round(l.reduce((t, r) => t + (Number(r.punteggio) || 0), 0) / l.length);
    const dist = {}; for (const r of l) for (const o of r.opzioni || []) if (o.tipo === 'distrattore' && o.s) dist[o.t] = (dist[o.t] || 0) + 1;
    const peggiore = Object.entries(dist).sort((a, b) => b[1] - a[1])[0];
    return { id, titolo: perId[id].titolo || id, difficolta: perId[id].difficolta || '', n: l.length, media, ...(peggiore ? { distrattore: peggiore[0], scelto: peggiore[1] } : {}) };
  });
  const errGruppo = riassuntoErrori(errori.filter((e) => ids.has(e.account) && String(e.data) >= da));
  return { dal: da.slice(0, 10), al: oggi.toISOString().slice(0, 10), persone, errore: errGruppo, fermi: persone.filter((p) => p.fermo).map((p) => ({ nome: p.nome, ultima: p.ultima })),
    temi: temiGruppo, facili: taratura.filter((t) => t.media >= 90).sort((a, b) => b.media - a.media).slice(0, 10),
    difficili: taratura.filter((t) => t.media <= 35).sort((a, b) => a.media - b.media).slice(0, 10) };
}
// «Cerca l'errore»: quanti esercizi, media, frasi sbagliate trovate e corrette, reperti mancanti riconosciuti
export function riassuntoErrori(l) {
  if (!l.length) return null;
  const sb = l.filter((e) => e.tipo === 'sbagliata'), ma = l.filter((e) => e.tipo === 'manca');
  return { n: l.length, media: Math.round(l.reduce((t, e) => t + (Number(e.punti) || 0), 0) / l.length),
    trovate: sb.filter((e) => e.trovata).length, sbagliate: sb.length, corrette: sb.filter((e) => e.corretta).length,
    mancanti: ma.filter((e) => e.corretta).length, manca: ma.length, ultima: l.map((e) => String(e.data)).sort().pop() };
}
export async function riepilogoDocenti(cfg, oggi = new Date()) {
  const M = cfg.magazzino;
  if (!cfg.inviaEmail) return 0;
  const [account, righe, classi] = await Promise.all([M.elencoAccount(), M.risultati(), M.elencoClassi ? M.elencoClassi() : []]);
  const da = new Date(oggi.getTime() - 7 * 86400000).toISOString().slice(0, 16).replace('T', ' ');
  const oggiIso = giornoItalia(oggi), fra7 = piuGiorni(oggiIso, 7);
  let n = 0;
  for (const d of account.filter((a) => eDocente(a) && a.email && a.avvisi !== false)) {
    const miei = account.filter((a) => a.attivo !== false && a.stato !== 'attesa' && (a.docenti || []).includes(d.id));
    if (!miei.length) continue;
    const r = [`Ciao ${d.nome},`, `ecco la settimana di chi ti ha scelto come docente (${miei.length} ${miei.length === 1 ? 'studente' : 'studenti'}):`];
    const fermi = [];
    for (const a of miei.sort((x, y) => x.nome.localeCompare(y.nome, 'it'))) {
      const sett = righe.filter((x) => x.account === a.id && String(x.data) >= da);
      if (!sett.length) { fermi.push(a.nome); continue; }
      const casi = new Set(sett.map((x) => x.caso)).size, media = Math.round(sett.reduce((t, x) => t + (Number(x.punteggio) || 0), 0) / sett.length);
      r.push(`• ${a.nome}: ${casi} ${casi === 1 ? 'caso' : 'casi'}, punteggio medio ${media}%.`);
    }
    if (fermi.length) r.push(`• Nessun caso questa settimana: ${fermi.join(', ')}.`);
    const scad = [];
    for (const c of classi.filter((c) => c.proprietario === d.id)) for (const k of c.compiti || []) {
      if (!k.scadenza || k.scadenza < oggiIso || k.scadenza > fra7) continue;
      const membri = (c.membri || []).filter((m) => miei.some((a) => a.id === m));
      const finiti = membri.filter((m) => { const st = statoCompito(k, righe.filter((x) => x.account === m)); return st.fatti >= st.totale; }).length;
      scad.push(`• «${k.titolo}» (${c.nome}) scade il ${dataIt(k.scadenza)}: completato da ${finiti} su ${membri.length}.`);
    }
    if (scad.length) r.push('', 'Compiti in scadenza nei prossimi 7 giorni:', ...scad);
    if (oggi.getUTCDate() <= 7 && M.elencoCasi) {          // primo lunedì del mese: anche il riepilogo mensile
      const m = riepilogoMensile({ account, righe, casi: await M.elencoCasi(), classi, errori: M.elencoErrori ? await M.elencoErrori().catch(() => []) : [] }, d.id, oggi);
      r.push('', 'Il mese in breve:');
      if (m.fermi.length) r.push(`• Fermi da 30 giorni: ${m.fermi.map((f) => f.nome).join(', ')}.`);
      for (const t of m.temi.slice(0, 3)) r.push(`• Tema sbagliato spesso: ${t.nome} (${t.zona}), ${t.errori} errori su ${t.prove}.`);
      if (m.difficili.length) r.push(`• Casi molto difficili per tutti: ${m.difficili.slice(0, 3).map((c) => `${c.titolo} (${c.media}%)`).join('; ')}.`);
      r.push('Il dettaglio è in Analisi → «Mensile».');
    }
    try {
      await cfg.inviaEmail(d.email, 'Quiz Radiologia: la settimana dei tuoi studenti',
        corpoEmail(r, radice(cfg.indirizzo) + '/#/analisi/persone', { pulsante: 'Apri i tuoi studenti', piede: PIEDE_DOCENTE }));
      n++;
    } catch (e) { console.error('riepilogo', e?.message || e); }
  }
  return n;
}
// un iscritto «segue» una classe se ha ancora tra i suoi docenti chi l'ha creata (le classi vecchie non hanno proprietario)
// codice del link della classe: 8 caratteri senza 0/O e 1/I/L, che si confondono a voce
const ALFABETO_CLASSE = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789', CODICE_CLASSE = /^[A-HJKMNP-Z2-9]{8}$/;
// 17/12: impronta di un indirizzo email invitato in una classe (l'indirizzo non si salva)
const improntaEmail = (e) => createHash('sha256').update('invito-classe:' + String(e || '').trim().toLowerCase()).digest('hex').slice(0, 32);
const nuovoCodiceClasse = () => [...randomBytes(8)].map((b) => ALFABETO_CLASSE[b % ALFABETO_CLASSE.length]).join('');
const segue = (a, c) => !c.proprietario || (Array.isArray(a?.docenti) && a.docenti.includes(c.proprietario));
const eDocente = (a) => a && a.attivo !== false && a.stato !== 'attesa' && (a.ruolo === 'docente' || a.ruolo === 'referente');
// dati dell'utente per l'interfaccia: ruolo, nome, profilo e permessi
async function profiloDi(a, M) {
  const tutti = a.id === 'admin' ? [] : await M.elencoAccount();
  const docenti = (a.docenti || []).map((d) => tutti.find((x) => x.id === d)).filter(eDocente).map((x) => ({ id: x.id, nome: x.nome }));
  if (a.id === 'admin' && M.leggiImpostazioni) { const imp = (await M.leggiImpostazioni().catch(() => null)) || {}, pa = imp.adminProfilo || {};
    a = { ...a, passkey: imp.passkeyAdmin || [], ...(pa.nome ? { nome: pa.nome } : {}), avatar: pa.avatar || '' }; }   // 17/12: passkey; 18/12: nome e foto dell'amministratore
  // 17/12/2026: docenti chiesti dall'elenco e non ancora ammessi (li ammette il docente o l'amministratore)
  const docentiInAttesa = (a.richiesteDocenti || []).map((r) => tutti.find((x) => x.id === r.id)).filter(eDocente).map((x) => ({ id: x.id, nome: x.nome }));
  return { id: a.id, ruolo: a.ruolo === 'referente' ? 'docente' : a.ruolo, nome: a.nome, autore: a.ruolo === 'admin' || !!a.autore,
    email: a.email || '', categoria: a.categoria || '', sede: a.sede || '', anno: a.anno || '', docenti, docentiInAttesa, avvisi: a.avvisi !== false,
    settimana: a.settimana === true, richiamo: a.richiamo === true, paese: a.paese || '', ateneo: a.ateneo || '', classificaSedi: a.classificaSedi === true, modoRisposta: MODI_RISPOSTA.includes(a.modoRisposta) ? a.modoRisposta : '', conChecklist: a.conChecklist === true, classificaSettimana: a.classificaSettimana === true, nickname: a.nickname || '', classificaSfida: a.classificaSfida === true, revisore: a.ruolo === 'admin' || !!a.revisore, commissione: a.ruolo === 'admin' || !!a.commissione, riservato: a.ruolo === 'admin' || !!a.riservato, creato: a.creato || '',
    revisoreEscludi: Array.isArray(a.revisoreEscludi) ? a.revisoreEscludi : [],
    esperto: eEsperto(a), noDocente: !!a.noDocente, conPassword: !!a.pw, conGoogle: !!a.google, conLinkedin: !!a.linkedin, conMicrosoft: !!a.microsoft, passkey: (a.passkey || []).map(({ id, nome, creata, usata }) => ({ id, nome, creata, usata: usata || '' })), profilo: profiloDidattico(a.categoria),
    seguaci: a.ruolo === 'docente' ? tutti.filter((x) => (x.docenti || []).includes(a.id) && x.attivo !== false).length : 0,
    avatar: a.id === 'admin' ? a.avatar || '' : a.avatarFoto && M.leggiAvatar ? await M.leggiAvatar(a.id).catch(() => '') : (a.avatar || '') };   // 18/12: foto o avatar del profilo
}
// dati del profilo inviati dall'utente (iscrizione o modifica)
// 11/12/2026: classifiche per paese e per università (richiesta dell'utente: la competizione tra atenei e nazioni spinge a
// condividere il link nei gruppi del corso). Contano solo gli account che lo scelgono (classificaSedi) con paese europeo o
// università; per ogni persona la prima risposta a ogni caso (come i punti del gioco), nel periodo: 100% = 1 punto.
// Una sede compare con almeno MIN_SEDE persone attive nel periodo: solo numeri di gruppo, mai nomi né risposte.
export const PAESI_SEDI = ['AL', 'AT', 'BA', 'BE', 'BG', 'CH', 'CY', 'CZ', 'DE', 'DK', 'EE', 'ES', 'FI', 'FR', 'GB', 'GR', 'HR', 'HU', 'IE', 'IS', 'IT', 'LI', 'LT', 'LU', 'LV',
  'MD', 'ME', 'MK', 'MT', 'NL', 'NO', 'PL', 'PT', 'RO', 'RS', 'SE', 'SI', 'SK', 'UA', 'XK'];
export const MIN_SEDE = 3;
const chiaveAteneo = (s) => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
export function classificheSedi(account, righe, giorni = 30, ora = Date.now()) {
  const da = giorni ? new Date(ora - giorni * 864e5).toISOString().slice(0, 16).replace('T', ' ') : '';
  const chi = new Map(account.filter((a) => a.classificaSedi === true && a.attivo !== false && a.ruolo !== 'admin' && (a.paese || a.ateneo)).map((a) => [a.id, a]));
  const visti = new Set(), per = new Map();
  for (const r of [...righe].sort((x, y) => String(x.data).localeCompare(String(y.data)))) {
    if (!chi.has(r.account)) continue;
    const k = r.account + '|' + r.caso; if (visti.has(k)) continue; visti.add(k);
    if (da && String(r.data) < da) continue;
    const q = per.get(r.account) || { casi: 0, somma: 0 }; q.casi++; q.somma += Number(r.punteggio) || 0; per.set(r.account, q);
  }
  const gruppi = (di) => {
    const g = new Map();
    for (const [id, q] of per) {
      const k = di(chi.get(id)); if (!k) continue;
      const x = g.get(k.id) || { ...k.info, partecipanti: 0, casi: 0, somma: 0 };
      x.partecipanti++; x.casi += q.casi; x.somma += q.somma; g.set(k.id, x);
    }
    return [...g.values()].filter((x) => x.partecipanti >= MIN_SEDE)
      .map(({ somma, ...x }) => ({ ...x, media: Math.round(somma / x.casi), punti: Math.round(somma / 10) / 10 }))
      .sort((a, b) => b.punti - a.punti || b.media - a.media || b.partecipanti - a.partecipanti).map((x, i) => ({ pos: i + 1, ...x }));
  };
  // nome dell'ateneo: la grafia più usata dal gruppo
  const grafie = new Map();
  for (const a of chi.values()) { const k = chiaveAteneo(a.ateneo); if (!k) continue; const m = grafie.get(k) || new Map(); m.set(a.ateneo, (m.get(a.ateneo) || 0) + 1); grafie.set(k, m); }
  const nome = (k) => [...grafie.get(k).entries()].sort((x, y) => y[1] - x[1])[0][0];
  return { giorni, minimo: MIN_SEDE,
    paesi: gruppi((a) => (PAESI_SEDI.includes(a.paese) ? { id: a.paese, info: { paese: a.paese } } : null)),
    atenei: gruppi((a) => { const k = chiaveAteneo(a.ateneo); return k ? { id: k + '|' + (PAESI_SEDI.includes(a.paese) ? a.paese : ''), info: { ateneo: nome(k), paese: PAESI_SEDI.includes(a.paese) ? a.paese : '' } } : null; }) };
}
function datiProfilo(d, prima = {}) {
  const out = {};
  if (typeof d.nome === 'string') out.nome = pulisciTesto(d.nome, 80);
  if (typeof d.categoria === 'string') out.categoria = CATEGORIE[d.categoria] ? d.categoria : prima.categoria || 'altro';
  if (typeof d.sede === 'string') out.sede = pulisciTesto(d.sede, 120);
  if (d.anno !== undefined) out.anno = /^[1-6]$/.test(String(d.anno)) ? String(d.anno) : '';
  if (typeof d.avvisi === 'boolean') out.avvisi = d.avvisi;
  if (typeof d.settimana === 'boolean') out.settimana = d.settimana;   // 27/11: caso della settimana per email (spento di base)
  if (typeof d.richiamo === 'boolean') out.richiamo = d.richiamo;      // 2/12: promemoria dopo 3 giorni di assenza (spento di base)
  // 11/12: paese, università e consenso alle classifiche per sede
  if (typeof d.paese === 'string') out.paese = PAESI_SEDI.includes(d.paese) ? d.paese : '';
  if (typeof d.ateneo === 'string') out.ateneo = pulisciTesto(d.ateneo, 100);
  if (typeof d.classificaSedi === 'boolean') out.classificaSedi = d.classificaSedi;
  // 17/12/2026: come risponde ai casi (sempre quella) e se vuole la checklist di lettura
  if (MODI_RISPOSTA.includes(d.modoRisposta)) out.modoRisposta = d.modoRisposta;
  if (typeof d.conChecklist === 'boolean') out.conChecklist = d.conChecklist;
  if (typeof d.classificaSettimana === 'boolean') out.classificaSettimana = d.classificaSettimana;   // 17/12: classifica della settimana
  // 20/12/2026: nickname (all'iscrizione o dal profilo; vuoto = nessuno) e consenso alla classifica pubblica della sfida
  if (typeof d.nickname === 'string') out.nickname = d.nickname.trim() === '' ? '' : (nickValido(d.nickname) ?? false);
  if (typeof d.classificaSfida === 'boolean') out.classificaSfida = d.classificaSfida;
  return out;
}
// 20/12/2026: controllo del nickname scelto (formato, parole vietate, già usato da un altro account): testo dell'errore o ''
export function erroreNick(nick, mioId, tutti) {
  if (nick === false) return 'Il nickname deve avere da 3 a 20 caratteri: lettere, numeri, punto, trattino o trattino basso, senza spazi.';
  if (!nick) return '';
  if (nickVietato(nick)) return 'Questo nickname non si può usare: scegline un altro.';
  const k = chiaveNick(nick);
  return tutti.some((a) => a.id !== mioId && a.nickname && chiaveNick(a.nickname) === k) ? 'Questo nickname è già usato: scegline un altro.' : '';
}
// ---------------- sfide tra amici (22/11/2026): chi è iscritto sceglie da 3 a 10 casi e condivide un link
// radio-quiz.it/s/<codice>. Chi lo apre e accetta gioca gli stessi casi; conta la prima risposta a ogni caso data dopo
// aver accettato, entro la chiusura (scadenza scelta, al massimo 90 giorni). In classifica solo chi lo sceglie, con il nome
// che sceglie (anche uno pseudonimo): punteggio medio e tempo, mai le risposte.
// Sfida: pk "SFIDA", sk = codice; partecipanti: pk "SFIDA#<codice>", sk = account
export const SFIDA_MIN = 3, SFIDA_MAX = 10, SFIDE_AL_GIORNO = 5, SFIDA_GIORNI = 90, SFIDA_PARTECIPANTI = 500;
const ALFA_SFIDA = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';     // senza 0/O e 1/I: si legge e si detta senza errori
export const CODICE_SFIDA = /^[A-HJ-NP-Z2-9]{8}$/;
export const codiceSfida = () => [...randomBytes(8)].map((x) => ALFA_SFIDA[x & 31]).join('');   // 40 bit, non indovinabile
const piuMinuti = (o16, min) => new Date(Date.parse(o16.replace(' ', 'T') + ':00Z') + min * 60000).toISOString().slice(0, 16).replace('T', ' ');
// fine della sfida (ora16 UTC): la scadenza scelta (fine del giorno in Italia) o 90 giorni dalla creazione
export function fineSfida(s) {
  const max = piuMinuti(s.creata, SFIDA_GIORNI * 1440);
  // durata scelta in ore o in giorni (fine già calcolata alla creazione), oppure scadenza come data (fine del giorno in Italia)
  const sc = /^\d{4}-\d{2}-\d{2} \d{2}:\d{2}$/.test(s.fine || '') ? s.fine : /^\d{4}-\d{2}-\d{2}$/.test(s.scadenza || '') ? fineGiornoItalia(s.scadenza) : '';
  return sc && sc < max ? sc : max;
}
// durata dell'evento: da 1 ora a 90 giorni, in ore o in giorni
export function minutiDurata(durata, unita) {
  const n = Number(durata);
  if (!Number.isInteger(n) || n < 1) return null;
  const min = unita === 'ore' ? n * 60 : unita === 'giorni' ? n * 1440 : null;
  return min && min <= SFIDA_GIORNI * 1440 ? min : null;
}
export const sfidaAperta = (s, adesso = new Date().toISOString().slice(0, 16).replace('T', ' ')) => !s.chiusa && adesso < fineSfida(s) && adesso >= String(s.apre || '');
// esame preparato dal docente (6/12/2026): è una sfida con «esame: { minuti }», da 5 a 40 casi, tempo per la prova contato
// dall'inizio (adesione) di ognuno; il docente vede nome e risultati di tutti, gli specializzandi non vedono la classifica
export const ESAME_DOC_MIN = 5, ESAME_DOC_MAX = 40;
export const inizioGiornoItalia = (g) => piuMinuti(fineGiornoItalia(piuGiorni(g, -1)), 1);
// punteggi dei partecipanti: per ogni caso la prima risposta data dopo l'adesione e prima della fine
// 6/12/2026 doppia lettura dello screening (richiesta dell'utente: due lettori sugli stessi esami, invito a un collega
// iscritto, consenso tra i due sulle discordanze), come la doppia lettura indipendente dei programmi italiani (GISMa,
// linee guida europee ECIBC). Si salva come una sfida con il campo «doppia» (al più 2 lettori); le letture sono le
// risposte normali ai casi, la prima dopo l'ingresso del lettore. Lettura del collega e verità solo a fine lettura.
export const DOPPIA_MIN = 5, DOPPIA_MAX = 40, DOPPIA_INVITI = 10;
export function letturaScreening(scelte) {
  const p = String(scelte || '').split(' | ').map((x) => x.trim()).filter(Boolean);
  const e = p.find((x) => /^(Positivo|Negativo|Incerto)/.test(x)) || '';
  const esito = /^Positivo/.test(e) ? 'positivo' : /^Incerto/.test(e) ? 'incerto' : /^Negativo/.test(e) ? 'negativo' : '';
  const mam = p.filter((x) => /^(Mammella|Entrambe|Nessuna mammella)/.test(x)), rep = p.filter((x) => x !== e && !mam.includes(x));
  return { esito, richiamo: esito === 'positivo' || esito === 'incerto', mammella: mam.join(', '), reperto: rep.join(', ') };
}
const metricheScreening = (l) => {   // l: [{ classe, richiamo }]
  const ca = l.filter((x) => x.classe === 'cancro'), no = l.filter((x) => x.classe === 'normale'), pos = l.filter((x) => x.richiamo);
  const pc = (a, b) => (b ? Math.round(1000 * a / b) / 10 : null);
  return { sens: pc(ca.filter((x) => x.richiamo).length, ca.length), spec: pc(no.filter((x) => !x.richiamo).length, no.length),
    rr: pc(pos.length, l.length), vpp: pc(pos.filter((x) => x.classe === 'cancro').length, pos.length), tumori: ca.length, sani: no.length };
};
// Discordanze (richiesta dell'utente): o i due lettori trovano il consenso, o il caso va all'arbitrato di un terzo lettore
// (invitato come gli altri), che vede le due letture e decide. consenso[caso] = { esito, da, data, tipo: consenso|arbitrato }
// oppure { arbitrato: true } finché l'arbitro non decide.
export function statoDoppia(s, part, righe, casiPerId, mioId) {
  const arbitro = part.find((p) => p.ruolo === 'arbitro') || null;
  const lettori = part.filter((p) => p.ruolo !== 'arbitro').sort((a, b) => String(a.dal).localeCompare(String(b.dal))).slice(0, 2);
  const letture = lettori.map((p) => {
    const per = {};
    for (const r of righe.filter((x) => x.account === p.account && s.casi.includes(String(x.caso)) && String(x.data) >= String(p.dal))
      .sort((a, b) => String(a.data).localeCompare(String(b.data)))) if (!(r.caso in per)) per[r.caso] = letturaScreening(r.scelte);
    return per;
  });
  const fatti = letture.map((l) => Object.keys(l).length), n = s.casi.length;
  const finiti = lettori.length === 2 && fatti.every((x) => x === n);
  const cons = s.doppia?.consenso || {};
  const casi = s.casi.map((id, i) => {
    const a = letture[0]?.[id], b = letture[1]?.[id];
    const concordi = !!(a && b) && a.richiamo === b.richiamo;
    const consenso = concordi ? { esito: a.richiamo ? 'positivo' : 'negativo', auto: true } : cons[id]?.esito ? cons[id] : null;
    const inArbitrato = !concordi && !!cons[id]?.arbitrato && !cons[id]?.esito;
    const latoDiverso = concordi && a.richiamo && !!a.mammella && !!b.mammella && a.mammella !== b.mammella;
    return { id, n: i + 1, concordi, consenso, a, b, ...(inArbitrato ? { inArbitrato } : {}), ...(latoDiverso ? { latoDiverso } : {}) };
  });
  const consensoFatto = finiti && casi.every((c) => c.consenso);
  const io = lettori.findIndex((p) => p.account === mioId);
  const sonoArbitro = !!arbitro && arbitro.account === mioId;
  const out = { codice: s.codice, creata: s.creata, n, minuti: s.doppia?.minuti || 3, finiti, consensoFatto, io, sonoArbitro,
    arbitro: arbitro ? { nome: arbitro.nome || 'Terzo lettore' } : null, inArbitrato: casi.filter((c) => c.inArbitrato).length,
    lettori: lettori.map((p, i) => ({ nome: p.nome || 'Lettore', fatti: fatti[i], io: p.account === mioId })),
    letti: io >= 0 ? Object.keys(letture[io]) : [] };
  // prima della fine: solo le proprie letture (doppia lettura alla cieca)
  if (!finiti) return { ...out, casi: casi.map((c) => ({ id: c.id, n: c.n, ...(io >= 0 && letture[io][c.id] ? { mia: letture[io][c.id] } : {}) })) };
  const conClasse = consensoFatto;
  out.casi = casi.map((c) => ({ ...c, ...(conClasse ? { classe: casiPerId[c.id]?.screening?.classe || '', lati: [...new Set((casiPerId[c.id]?.screening?.lesioni || []).map((x) => x.lato).filter(Boolean))] } : {}) }));
  out.discordi = casi.filter((c) => !c.concordi).length;
  if (conClasse) {
    const base = out.casi.filter((c) => c.classe === 'cancro' || c.classe === 'normale' || c.classe === 'benigno');
    out.metriche = { a: metricheScreening(base.map((c) => ({ classe: c.classe, richiamo: c.a.richiamo }))),
      b: metricheScreening(base.map((c) => ({ classe: c.classe, richiamo: c.b.richiamo }))),
      consenso: metricheScreening(base.map((c) => ({ classe: c.classe, richiamo: c.consenso.esito === 'positivo' }))) };
    // indicatori della doppia lettura (audit): discordanze, arbitrati, tumori visti da un solo lettore e recuperati
    const ca = out.casi.filter((c) => c.classe === 'cancro'), uno = ca.filter((c) => c.a.richiamo !== c.b.richiamo);
    out.audit = { discordanza: Math.round(1000 * out.discordi / n) / 10, arbitrati: out.casi.filter((c) => c.consenso?.tipo === 'arbitrato').length,
      tumoriUnoSolo: ca.length ? uno.length : null, recuperati: uno.filter((c) => c.consenso.esito === 'positivo').length };
  }
  return out;
}
export function punteggiSfida(s, partecipanti, righe) {
  const fine = fineSfida(s), casi = new Set(s.casi), n = s.casi.length;
  return partecipanti.map((p) => {
    const fineP = s.esame?.minuti ? [fine, piuMinuti(p.dal, s.esame.minuti + 2)].sort()[0] : fine;
    const mie = righe.filter((r) => r.account === p.account && casi.has(String(r.caso)) && String(r.data) >= p.dal && String(r.data) <= fineP)
      .sort((a, b) => String(a.data).localeCompare(String(b.data)));
    const per = {};
    for (const r of mie) if (!(r.caso in per)) per[r.caso] = { punteggio: Number(r.punteggio) || 0 };
    const v = Object.values(per), fatti = v.length;
    return { account: p.account, nome: p.nome, classifica: !!p.classifica, dal: p.dal, fatti, finito: fatti === n,
      media: Math.round(v.reduce((t, x) => t + x.punteggio, 0) / n),
      casi: Object.fromEntries(Object.entries(per).map(([k, x]) => [k, x.punteggio])) };
  }).sort((a, b) => b.media - a.media || b.fatti - a.fatti || String(a.dal).localeCompare(String(b.dal)));
}
// 27/11: pagina per i social di un caso (radio-quiz.it/c/<caso>?da=<canale>): anteprima con immagine, titolo e domanda
// solo per i casi di prova (si aprono senza iscrizione); per gli altri un'anteprima generica. Rimanda al caso con la provenienza.
export function paginaCaso(c, id, da, indirizzo, reperto = false) {
  const base = radice(indirizzo), url = `${base}/?da=${encodeURIComponent(da)}${reperto ? '&modo=reperto' : ''}#/caso/${encodeURIComponent(id)}`;
  const titolo = reperto ? '📍 Sfida: trova il reperto in un tocco' : c ? c.titolo || 'Caso clinico' : 'Quiz Radiologia: casi reali di diagnostica per immagini';
  const descr = reperto ? `${c?.titolo ? c.titolo + '. ' : ''}Tocca l'immagine dove vedi il reperto: la correzione è immediata. Ci riesci?`
    : c?.commentato ? `Un caso commentato${c.da ? ' condiviso da ' + c.da : ''}: guarda le immagini nel visualizzatore DICOM, poi leggi la spiegazione. Si apre subito, senza iscriversi.`
    : c ? `${c.domanda ? c.domanda + ' ' : ''}Prova il caso senza iscriverti: immagini vere nel visualizzatore e correzione immediata.` : 'Casi reali e anonimi da leggere nel visualizzatore DICOM, con la correzione subito. Gratuito, a scopo formativo.';
  const foto = c && !c.commentato;   // i casi commentati non hanno l'immagine preparata per i social: una fissa, senza immagini del paziente
  const img = foto ? `${base}/img/condividi/${id}.jpg` : `${base}/img/${c?.commentato ? 'caso-commentato' : 'condivisione'}.jpg`, wh = foto ? [480, 480] : [1200, 630];
  return `<!doctype html><html lang="it"><head><meta charset="utf-8"><title>${escH(titolo)} · Quiz Radiologia</title>
<meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><meta name="description" content="${escH(descr)}">
<meta property="og:type" content="website"><meta property="og:site_name" content="Quiz Radiologia"><meta property="og:locale" content="it_IT">
<meta property="og:title" content="${escH(titolo)}"><meta property="og:description" content="${escH(descr)}">
<meta property="og:url" content="${escH(`${base}/c/${id}`)}"><meta property="og:image" content="${escH(img)}">
<meta property="og:image:width" content="${wh[0]}"><meta property="og:image:height" content="${wh[1]}"><meta property="og:image:alt" content="${escH(foto ? 'Immagine del caso: ' + titolo : 'Quiz Radiologia')}">
<meta name="twitter:card" content="${foto ? 'summary' : 'summary_large_image'}"><meta name="twitter:title" content="${escH(titolo)}"><meta name="twitter:description" content="${escH(descr)}"><meta name="twitter:image" content="${escH(img)}">
<meta http-equiv="refresh" content="0; url=${escH(url)}"></head>
<body style="font-family:system-ui,sans-serif;padding:2em"><p><a href="${escH(url)}">${escH(titolo)}: apri il caso su Quiz Radiologia</a></p></body></html>`;
}
// 30/12: giochi senza account da condividere (radio-quiz.it/c/turno?da=<canale>&s=<sfida>): anteprima con immagine e rimando al gioco
export const GIOCHI_LINK = {
  turno: { img: 'gioco-turno', it: ['🎮 Gioca un turno particolare in radiologia', 'Dieci referti in 60 minuti, con casi veri. Ma ci sono gli imprevisti… Gratis, senza iscriverti.'], en: ['🎮 Play an unusual radiology shift', 'Ten reports in 60 minutes, with real cases. But expect the unexpected… Free, no sign-up.'] },
  'turno-tsrm': { img: 'gioco-tsrm', it: ['🎮 Il turno del TSRM', 'Prepara il paziente, scegli il protocollo e costruisci le immagini di otto esami in 45 minuti. Gratis, senza iscriverti.'], en: ['🎮 The radiographer\'s shift', 'Prepare the patient, choose the protocol and build the images of eight exams in 45 minutes. Free, no sign-up.'] },
  imprevisti: { img: 'gioco-turno', it: ['⚡ Imprevisti! Tu che cosa faresti?', 'Otto imprevisti in ospedale, 45 secondi l\'uno. Gratis, senza iscriverti.'], en: ['⚡ Unexpected! What would you do?', 'Eight unexpected events in a hospital, 45 seconds each. Free, no sign-up.'] },
  tsrm: { img: 'gioco-tsrm', it: ['⚡ Imprevisti! TSRM', 'Oggi il tecnico di radiologia sei tu: otto imprevisti, 45 secondi l\'uno. Gratis, senza iscriverti.'], en: ['⚡ Unexpected! Radiographers', 'Today you are the radiographer: eight events, 45 seconds each. Free, no sign-up.'] },
};
export function paginaGioco(id, q, da, indirizzo) {
  const g = GIOCHI_LINK[id], en = q?.lang === 'en', base = radice(indirizzo), s = /^[a-z0-9]+(-[a-z0-9]+){1,4}$/.test(q?.s || '') && q.s.length <= 60 ? q.s : '', url = `${base}/?da=${encodeURIComponent(da)}${en ? '&lang=en' : ''}#/giochi/${id}${s ? '/' + s : ''}`;
  const titolo = (s ? (en ? '⚔️ You have been challenged! ' : '⚔️ Sei stato sfidato! ') : '') + g[en ? 'en' : 'it'][0], descr = g[en ? 'en' : 'it'][1], img = `${base}/img/${g.img}${en ? '-en' : ''}.jpg`;
  return `<!doctype html><html lang="${en ? 'en' : 'it'}"><head><meta charset="utf-8"><title>${escH(titolo)} · Quiz Radiologia</title>
<meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><meta name="description" content="${escH(descr)}">
<meta property="og:type" content="website"><meta property="og:site_name" content="Quiz Radiologia"><meta property="og:locale" content="${en ? 'en_GB' : 'it_IT'}">
<meta property="og:title" content="${escH(titolo)}"><meta property="og:description" content="${escH(descr)}"><meta property="og:url" content="${escH(`${base}/c/${id}${en || s ? `?${[s && `s=${s}`, en && 'lang=en'].filter(Boolean).join('&')}` : ''}`)}">
<meta property="og:image" content="${escH(img)}"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta property="og:image:alt" content="${escH(titolo)}">
<meta name="twitter:card" content="summary_large_image"><meta name="twitter:title" content="${escH(titolo)}"><meta name="twitter:description" content="${escH(descr)}"><meta name="twitter:image" content="${escH(img)}">
<meta http-equiv="refresh" content="0; url=${escH(url)}"></head>
<body style="font-family:system-ui,sans-serif;padding:2em"><p><a href="${escH(url)}">${escH(titolo)}</a></p></body></html>`;
}
// pagina per i social (radio-quiz.it/s/<codice>): anteprima (Open Graph) e rimando alla pagina della sfida
export function paginaSfida(s, n, indirizzo) {
  const base = radice(indirizzo), url = `${base}/#/sfida/${s ? s.codice : ''}`;
  const titolo = s ? `Sfida: ${s.titolo}` : 'Sfida su Quiz Radiologia';
  const descr = s ? `${n} ${n === 1 ? 'caso' : 'casi'} di diagnostica per immagini da risolvere. Accetti la sfida su Quiz Radiologia?` : 'Sfida non trovata o chiusa.';
  return `<!doctype html><html lang="it"><head><meta charset="utf-8"><title>${escH(titolo)} · Quiz Radiologia</title>
<meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex">
<meta property="og:type" content="website"><meta property="og:site_name" content="Quiz Radiologia">
<meta property="og:title" content="${escH(titolo)}"><meta property="og:description" content="${escH(descr)}">
<meta property="og:url" content="${escH(s ? `${base}/s/${s.codice}` : base)}"><meta property="og:image" content="${escH(base)}/img/sfida.jpg">
<meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta property="og:image:alt" content="Sfida su Quiz Radiologia: casi reali di diagnostica per immagini">
<meta name="twitter:card" content="summary_large_image"><meta name="twitter:title" content="${escH(titolo)}"><meta name="twitter:description" content="${escH(descr)}"><meta name="twitter:image" content="${escH(base)}/img/sfida.jpg">
<meta http-equiv="refresh" content="0; url=${escH(url)}"></head>
<body style="font-family:system-ui,sans-serif;padding:2em"><p><a href="${escH(url)}">${escH(titolo)}: apri la sfida su Quiz Radiologia</a></p></body></html>`;
}

// 11/12/2026: attestati da condividere (radio-quiz.it/a/<codice>, richiesta dell'utente: «condividere su LinkedIn il punteggio o
// l'attestato di completamento dei percorsi»). Il codice è firmato dal server (account, tipo, percorso o esame, nome scelto da
// chi condivide) e a ogni apertura la pagina ricontrolla sui risultati salvati: percorso = tutti i casi superati (≥ 60%),
// esame = esame salvato e superato. Nessun record in più: se l'account viene cancellato o i dati non tornano, la pagina dice
// che l'attestato non è più verificabile. La pagina mostra solo nome scelto, titolo, numero di casi, punteggio medio, mese.
const SOGLIA_ATTESTATO = 60;
const LIVELLI_ATTESTATO = ['Base', 'Intermedio', 'Avanzato', 'Misto', 'anno', 'finale', 'libero'];
export function codiceAttestatoFirmato(segreto, d) {
  const p = Buffer.from(JSON.stringify(d)).toString('base64url');
  return `${p}.${firma(segreto, 'attestato.' + p).slice(0, 24)}`;
}
export function leggiAttestatoFirmato(segreto, codice) {
  const m = /^([A-Za-z0-9_-]{10,600})\.([0-9a-f]{24})$/.exec(String(codice || ''));
  if (!m || firma(segreto, 'attestato.' + m[1]).slice(0, 24) !== m[2]) return null;
  try { const d = JSON.parse(Buffer.from(m[1], 'base64url').toString('utf8')); return d && typeof d === 'object' && ID_OK.test(String(d.a || '')) ? d : null; } catch { return null; }
}
// percorsi del sito (percorsi.json, non nella Lambda): dalla pagina pubblica del sito stesso, tenuti 10 minuti
let PERCORSI_SITO = null;
async function percorsiSito(cfg) {
  if (cfg.percorsiFissi) return cfg.percorsiFissi();
  if (PERCORSI_SITO && Date.now() - PERCORSI_SITO.t < 600000) return PERCORSI_SITO.l;
  try {
    const r = await fetch(radice(cfg.indirizzo) + '/percorsi.json', { signal: AbortSignal.timeout(4000) });
    const l = r.ok ? await r.json() : null; if (Array.isArray(l)) PERCORSI_SITO = { t: Date.now(), l };
  } catch {}
  return PERCORSI_SITO?.l || [];
}
function titoloEsame(e) {
  return e.livello === 'anno' ? `esame simulato del ${e.anno}° anno di specializzazione` : e.livello === 'finale' ? 'esame finale simulato'
    : e.livello === 'libero' ? 'esame simulato' : `esame simulato di livello «${e.livello}»`;
}
// esito di un attestato: { tipo, titolo, n, media, data } se i risultati salvati lo confermano, altrimenti null
async function verificaAttestato(M, cfg, d) {
  const righe = (await M.risultati()).filter((r) => r.account === d.a);
  if (d.t === 'p') {
    const db = M.elencoPercorsi ? await M.elencoPercorsi().catch(() => []) : [];
    let p = db.find((x) => x.id === d.i && !x.fisso);
    if (!p) {
      const f = (await percorsiSito(cfg)).find((x) => x.id === d.i), pers = db.find((x) => x.fisso === d.i);
      if (pers?.nascosto) return null;
      p = f ? { ...f, ...(pers ? { titolo: pers.titolo || f.titolo, casi: pers.casi } : {}) } : null;
      if (p && istanzaDi(cfg).modo === 'azienda' && !pers) p = null;   // nelle aziende i percorsi del sito sono modelli vuoti
    }
    const casi = [...new Set((p?.casi || []).filter((x) => typeof x === 'string'))];
    if (!p || !casi.length) return null;
    const migliore = {}, quando = {};
    for (const r of righe.sort((x, y) => String(x.data).localeCompare(String(y.data)))) {
      if (!casi.includes(r.caso)) continue;
      migliore[r.caso] = Math.max(migliore[r.caso] ?? 0, Number(r.punteggio) || 0);
      if (quando[r.caso] == null && Number(r.punteggio) >= SOGLIA_ATTESTATO) quando[r.caso] = String(r.data || '');
    }
    const richiesti = casiRichiesti(casi, (c) => (migliore[c] ?? -1) >= SOGLIA_ATTESTATO, (c) => quando[c]);
    if (!richiesti.every((c) => (migliore[c] ?? -1) >= SOGLIA_ATTESTATO)) return null;
    return { tipo: 'percorso', titolo: String(p.titolo || 'Percorso'), n: richiesti.length,
      media: Math.round(richiesti.reduce((t, c) => t + migliore[c], 0) / richiesti.length), data: richiesti.map((c) => quando[c]).sort().pop() || '' };
  }
  if (d.t === 'e' && M.elencoEsami) {
    const e = (await M.elencoEsami()).find((x) => x.account === d.a && x.data === d.i);
    if (!e || !LIVELLI_ATTESTATO.includes(e.livello) || !(Number(e.punteggio) >= SOGLIA_ATTESTATO)) return null;
    return { tipo: 'esame', titolo: titoloEsame(e), n: Number(e.n) || (e.casi || []).length, media: Math.round(Number(e.punteggio)), data: String(e.data || '') };
  }
  return null;
}
const MESI_ATT = ['gennaio', 'febbraio', 'marzo', 'aprile', 'maggio', 'giugno', 'luglio', 'agosto', 'settembre', 'ottobre', 'novembre', 'dicembre'];
const meseAnno = (d) => (/^\d{4}-\d{2}/.test(d) ? `${MESI_ATT[Number(d.slice(5, 7)) - 1]} ${d.slice(0, 4)}` : '');
// frase dell'attestato, uguale nella pagina, nell'anteprima dei social e nel testo del post
export function fraseAttestato(nome, v) {
  return v.tipo === 'percorso' ? `${nome} ha completato il percorso «${v.titolo}» su Quiz Radiologia` : `${nome} ha superato l'${v.titolo} su Quiz Radiologia`;
}
// pagina pubblica dell'attestato: verifica e anteprima (Open Graph) per LinkedIn e gli altri social
export function paginaAttestato(nome, v, codice, indirizzo) {
  const base = radice(indirizzo), img = `${base}/img/attestato.jpg`;
  const titolo = v ? fraseAttestato(nome, v) : 'Attestato non verificabile · Quiz Radiologia';
  const descr = v ? `${v.n} casi clinici reali di diagnostica per immagini${v.tipo === 'percorso' ? ', tutti superati' : ''}, punteggio medio ${v.media}%${meseAnno(v.data) ? `, ${meseAnno(v.data)}` : ''}. Attestato verificato da Quiz Radiologia, formazione gratuita in radiologia.`
    : 'Questo attestato non è più verificabile: il link è sbagliato, l\'account è stato cancellato o i risultati non lo confermano più.';
  const prova = `${base}/c/caso?da=attestato`, percorsi = `${base}/?da=attestato#/percorsi`;
  return `<!doctype html><html lang="it"><head><meta charset="utf-8"><title>${escH(titolo)}</title>
<meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><meta name="description" content="${escH(descr)}">
<meta property="og:type" content="website"><meta property="og:site_name" content="Quiz Radiologia"><meta property="og:locale" content="it_IT">
<meta property="og:title" content="${escH(titolo)}"><meta property="og:description" content="${escH(descr)}">
<meta property="og:url" content="${escH(`${base}/a/${codice}`)}"><meta property="og:image" content="${escH(img)}">
<meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta property="og:image:alt" content="Attestato di Quiz Radiologia">
<meta name="twitter:card" content="summary_large_image"><meta name="twitter:title" content="${escH(titolo)}"><meta name="twitter:description" content="${escH(descr)}"><meta name="twitter:image" content="${escH(img)}">
<style>body{margin:0;font-family:system-ui,-apple-system,"Segoe UI",sans-serif;background:#f4f6f9;color:#1b2430}main{max-width:640px;margin:6vh auto;padding:0 18px}
.att{background:#fff;border:1px solid #d9e0ea;border-radius:14px;padding:30px 28px;box-shadow:0 2px 10px rgba(16,24,40,.06)}
.marca{color:#2f7de1;font-weight:700;letter-spacing:.04em;font-size:13px;text-transform:uppercase}h1{font-size:24px;line-height:1.3;margin:14px 0 10px}
.ok{display:inline-block;background:#e6f4ea;color:#1e6b34;border-radius:20px;padding:4px 12px;font-size:14px;font-weight:600}.no{background:#fdecec;color:#9b1c1c}
.dati{margin:18px 0;padding:0;list-style:none}.dati li{padding:6px 0;border-bottom:1px solid #eef1f5}.muted{color:#5b6576;font-size:13px}
.azioni{margin-top:22px;display:flex;flex-wrap:wrap;gap:10px}.azioni a{background:#2f7de1;color:#fff;text-decoration:none;padding:10px 16px;border-radius:8px;font-weight:600}
.azioni a.sec{background:#fff;color:#2f7de1;border:1px solid #2f7de1}</style></head>
<body><main><div class="att"><div class="marca">Quiz Radiologia · attestato</div>
${v ? `<h1>${escH(titolo)}</h1><span class="ok">✓ Verificato sui risultati registrati</span>
<ul class="dati"><li>${escH(v.tipo === 'percorso' ? `Percorso: ${v.titolo}` : `Prova: ${v.titolo}`)}</li><li>${v.n} casi clinici reali${v.tipo === 'percorso' ? `, tutti superati (punteggio ≥ ${SOGLIA_ATTESTATO}%)` : ''}</li>
<li>Punteggio medio: ${v.media}%</li>${meseAnno(v.data) ? `<li>Completato: ${escH(meseAnno(v.data))}</li>` : ''}</ul>
<p class="muted">Il nome è quello scelto da chi ha condiviso l'attestato. Quiz Radiologia è una piattaforma gratuita e open source per la formazione in diagnostica per immagini: casi reali e anonimi da leggere in un visualizzatore DICOM, con la correzione subito. Scopo formativo: non è un titolo ECM né una certificazione professionale.</p>`
    : `<h1>Attestato non verificabile</h1><span class="ok no">✗ Non confermato</span><p>${escH(descr)}</p>`}
<div class="azioni"><a href="${escH(prova)}">Prova un caso gratis</a><a class="sec" href="${escH(percorsi)}">Scopri i percorsi</a></div></div>
<p class="muted" style="text-align:center;margin-top:14px">radio-quiz.it · <span lang="en">Verified certificate of completion — Quiz Radiologia, free radiology training</span></p></main></body></html>`;
}


// 16/12/2026: badge da condividere (vedi badge.mjs). Tutto calcolato dai dati già salvati: risultati, casi, percorsi,
// programma (curriculum ESR), sfide e classifica per sede. Nessun dato in più nell'account.
let PROGRAMMA_SITO = null;
async function programmaSito(cfg) {
  if (cfg.programmaFisso) return cfg.programmaFisso();
  if (PROGRAMMA_SITO && Date.now() - PROGRAMMA_SITO.t < 600000) return PROGRAMMA_SITO.p;
  try {
    const r = await fetch(radice(cfg.indirizzo) + '/programma.json', { signal: AbortSignal.timeout(4000) });
    const p = r.ok ? await r.json() : null; if (p && Array.isArray(p.aree)) PROGRAMMA_SITO = { t: Date.now(), p };
  } catch {}
  return PROGRAMMA_SITO?.p || null;
}
async function percorsiPerBadge(M, cfg) {
  const db = M.elencoPercorsi ? await M.elencoPercorsi().catch(() => []) : [], azienda = istanzaDi(cfg).modo === 'azienda';
  const out = db.filter((x) => !x.fisso && !x.nascosto).map((x) => ({ id: x.id, titolo: x.titolo, casi: x.casi }));
  for (const f of await percorsiSito(cfg)) {
    const pers = db.find((x) => x.fisso === f.id);
    if (pers?.nascosto || (azienda && !pers)) continue;
    out.push({ id: f.id, titolo: pers?.titolo || f.titolo, casi: pers?.casi || f.casi });
  }
  return out;
}
export async function badgeDi(M, cfg, acc) {
  const [tutte, casi, percorsi, programma] = await Promise.all([M.risultati(), M.elencoCasi(), percorsiPerBadge(M, cfg), programmaSito(cfg)]);
  const righe = tutte.filter((r) => r.account === acc.id);
  // sfide: create o accettate, non le doppie letture né gli esami dei docenti; vinta = prima in una sfida chiusa con almeno 2 giocatori
  const sfide = [];
  if (M.elencoSfide && M.partecipantiSfida) {
    const mie = new Set(Array.isArray(acc.sfide) ? acc.sfide : []), adesso = ora16();
    for (const s of (await M.elencoSfide()).filter((s) => !s.doppia && !s.esame && (s.creatore === acc.id || mie.has(s.codice))).slice(0, 200)) {
      const part = await M.partecipantiSfida(s.codice).catch(() => []); if (!part.some((p) => p.account === acc.id)) continue;
      const chi = new Set(part.map((p) => p.account)), pt = punteggiSfida(s, part, tutte.filter((r) => chi.has(r.account))).filter((p) => p.fatti > 0);
      const io = pt.find((p) => p.account === acc.id); if (!io) continue;
      const fine = fineSfida(s), chiusa = s.chiusa || adesso >= fine;
      sfide.push({ giocata: true, vinta: chiusa && pt.length >= 2 && pt[0].account === acc.id, data: chiusa ? fine : String(io.dal || s.creata) });
    }
  }
  // podio: classifica di sempre per università (o paese), solo con il consenso alle classifiche e fuori dalle aziende
  let podio = null;
  if (acc.classificaSedi === true && istanzaDi(cfg).modo !== 'azienda' && M.elencoAccount) {
    const k = classificheSedi(await M.elencoAccount(), tutte, 0), kA = chiaveAteneo(acc.ateneo);
    const at = kA && k.atenei.find((x) => chiaveAteneo(x.ateneo) === kA && (x.paese || '') === (PAESI_SEDI.includes(acc.paese) ? acc.paese : ''));
    const pa = PAESI_SEDI.includes(acc.paese) && k.paesi.find((x) => x.paese === acc.paese);
    let nomePaese = acc.paese; try { nomePaese = new Intl.DisplayNames(['it'], { type: 'region' }).of(acc.paese) || acc.paese; } catch {}
    if (at && at.pos <= 3) podio = { pos: at.pos, nome: at.ateneo, data: '' };
    else if (pa && pa.pos <= 3) podio = { pos: pa.pos, nome: nomePaese, data: '' };
  }
  return calcolaBadge({ account: acc, righe, casi, percorsi, programma, sfide, podio });
}

export async function gestisci(req, cfg) { return conTraduzioni(req, await conNotizie(req, await gestisciRichiesta(req, cfg))); }   // 23/12: inglese dei casi (traduzioni.mjs)
async function gestisciRichiesta(req, cfg) {
  const json = (stato, obj, extra = {}) => ({ stato, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', ...extra }, corpo: JSON.stringify(obj) });
  const { metodo } = req;
  const parti = req.percorso.replace(/\/+$/, '').split('/').filter(Boolean);
  // anteprima per i social di una sfida (radio-quiz.it/s/<codice>, CloudFront → questa funzione)
  if (parti[0] === 's' && (metodo === 'GET' || metodo === 'HEAD') && parti.length === 2) {   // HEAD: alcuni social controllano prima il link
    const c = String(parti[1]).toUpperCase(), M0 = cfg.magazzino;
    const s = CODICE_SFIDA.test(c) && M0.leggiSfida ? await M0.leggiSfida(c) : null;
    const casi = s ? new Set((await M0.elencoCasi()).filter(visibile).map((x) => x.id)) : null;
    const n = s ? s.casi.filter((x) => casi.has(x)).length : 0;
    return { stato: s ? 200 : 404, headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'public, max-age=300' }, corpo: paginaSfida(s, n, cfg.indirizzo) };
  }
  if (parti[0] === 'c' && (metodo === 'GET' || metodo === 'HEAD') && parti.length === 2) {
    if (Object.hasOwn(GIOCHI_LINK, parti[1]) && istanzaDi(cfg).modo !== 'azienda') return { stato: 200, headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store' }, corpo: paginaGioco(parti[1], req.query, pulisciOrigine(req.query?.da) || 'link-gioco', cfg.indirizzo) };
    // 7/12: «caso» = il caso dell'ultimo spot (link fisso per le bio di Instagram, TikTok, YouTube)
    const id = String(parti[1]) === 'caso' ? CASO_SPOT : String(parti[1]), M0 = cfg.magazzino;
    const c = /^(caso|prop)-[a-z0-9-]{1,40}$/i.test(id) ? await M0.leggiCaso(id).catch(() => null) : null;
    const aperto = commentatoPubblico(c) && istanzaDi(cfg).modo !== 'azienda';
    const prova = !!(c && provaAperta(c) && istanzaDi(cfg).modo !== 'azienda');
    let da = pulisciOrigine(req.query?.da);
    if (!da) { let h = ''; try { h = new URL(String(req.headers?.referer || '')).hostname; } catch {} da = origineDaHost(h) || 'link-caso'; }
    const sfidaReperto = req.query?.modo === 'reperto' && !!c && localizzabile(c);   // 17/12: «trova il reperto in un tocco»
    return { stato: c && (visibile(c) || aperto || c.riservato) ? 200 : 404, headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store' }, corpo: paginaCaso(aperto ? { ...c, da: await nomeCondiviso(M0, c) } : prova ? c : null, id, da, cfg.indirizzo, sfidaReperto) };
  }
  // 11/12: attestato condiviso (radio-quiz.it/a/<codice>): verifica a ogni apertura, anteprima per i social
  if (parti[0] === 'a' && (metodo === 'GET' || metodo === 'HEAD') && parti.length === 2) {
    const htmlA = { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'public, max-age=300' };
    if (eSlug(parti[1])) { const p = istanzaDi(cfg).modo === 'azienda' ? null : await paginaCondivisa(cfg.magazzino, parti[1], radice(cfg.indirizzo)); return p ? { stato: p.stato, headers: { ...htmlA, 'cache-control': 'no-store' }, corpo: p.corpo } : json(404, { errore: 'non trovato' }); }   // 27/12: pagina di un esperto
    const codice = String(parti[1]), d = cfg.segreto ? leggiAttestatoFirmato(cfg.segreto, codice) : null, M0 = cfg.magazzino;
    const acc = d ? await M0.leggiAccount(d.a).catch(() => null) : null;
    if (d?.t === 'x') { const n = acc && acc.attivo !== false ? contoAnnuale(await M0.elencoCasi(), d.a, d.i) : 0; return { stato: n ? 200 : 404, headers: htmlA, corpo: paginaAnnuale(pulisciTesto(d.n, 80) || 'Un medico', d.i, n, codice, radice(cfg.indirizzo)) }; }   // 27/12: attestato annuale
    const v = acc && acc.attivo !== false ? await verificaAttestato(M0, cfg, d).catch(() => null) : null;
    return { stato: v ? 200 : 404, headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'public, max-age=300' },
      corpo: paginaAttestato(pulisciTesto(d?.n, 80) || 'Un medico', v, codice, cfg.indirizzo) };
  }
  // 16/12: badge condiviso (radio-quiz.it/b/<codice>): verifica a ogni apertura, anteprima per i social
  if (parti[0] === 'b' && (metodo === 'GET' || metodo === 'HEAD') && parti.length === 2) {
    const codice = String(parti[1]), d0 = cfg.segreto ? leggiAttestatoFirmato(cfg.segreto, codice) : null, M0 = cfg.magazzino;
    const d = d0 && d0.t === 'b' && ID_BADGE.test(String(d0.i || '')) ? d0 : null;
    const acc = d ? await M0.leggiAccount(d.a).catch(() => null) : null;
    const b = acc && acc.attivo !== false && acc.ruolo !== 'admin' ? (await badgeDi(M0, cfg, acc).catch(() => [])).find((x) => x.id === d.i && x.ottenuto) || null : null;
    return { stato: b ? 200 : 404, headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'public, max-age=300' },
      corpo: paginaBadge(pulisciTesto(d?.n, 80) || 'Un medico', b, codice, radice(cfg.indirizzo)) };
  }
  if (parti[0] !== 'api') return json(404, { errore: 'non trovato' });
  let dati = {};
  if (metodo === 'POST' && req.corpo) {
    try { dati = JSON.parse(req.corpo); } catch { return json(400, { errore: 'JSON non valido' }); }
    // 1.259 (trovato con api-fuzz.test.mjs): JSON valido ma non un oggetto («null», un numero, un elenco) → come un corpo vuoto
    if (!dati || typeof dati !== 'object' || Array.isArray(dati)) dati = {};
  }
  // 14/12: i casi di un concorso (codice «conc-…») restano fuori da tutto il resto della piattaforma (elenco, casi,
  // percorsi, sfide, congressi, statistiche): li vedono solo la commissione e i candidati attraverso /api/concorsi
  const MR = cfg.magazzino;
  const casoConcorso = (id) => /^conc-/i.test(String(id || ''));
  const M = { ...MR, elencoCasi: async () => (await MR.elencoCasi()).filter((c) => !casoConcorso(c.id)),
    leggiCaso: async (id) => (casoConcorso(id) ? null : MR.leggiCaso(id)) };
  // 26/12: al più 10 GB per autore, contati sui file salvati (compressi). Non vale per l'amministratore né per le piattaforme delle aziende
  const LIMITE = Number(cfg.limiteAutore) > 0 ? Number(cfg.limiteAutore) : LIMITE_AUTORE;
  const limiteDi = (io) => (AZIENDA || !io || io.id === 'admin' || io.ruolo === 'admin' ? null : LIMITE);
  const spazioLibero = async (io) => { const l = limiteDi(io); return l == null ? null : l - ((await spazioPerAutore(M, io.id))[io.id]?.byte || 0); };
  const oltreLimite = async (io, byte) => { const x = await spazioLibero(io); return x != null && byte > x ? testoLimite(LIMITE) : ''; };
  const H_CONC = { oltreLimite, valuta, cookieCaso, cartelleNascoste, percorsoOk, VETRINO_OK, pulisciCaso, senzaDatiPersonali, voceRegistro, conRegistro };
  const opzCookie = `Path=/; HttpOnly; SameSite=Lax${cfg.sicuro === false ? '' : '; Secure'}`;
  const IST = istanzaDi(cfg), AZIENDA = IST.modo === 'azienda';
  // tipo di istanza, pubblico: la pagina si adatta prima dell'accesso (iscrizione, nome dell'azienda)
  if (parti[1] === 'istanza' && metodo === 'GET') return json(200, { ...IST, ...(cfg.google?.id ? { google: true } : {}), ...(cfg.linkedin?.id ? { linkedin: true } : {}), ...(cfg.microsoft?.id ? { microsoft: true } : {}),
    ...(cfg.ldap ? {} : { passkey: true }),
    ...(cfg.ldap ? { ad: { etichetta: String(cfg.ldap.etichetta || 'Account aziendale').slice(0, 80), esempio: String(cfg.ldap.esempio || '').slice(0, 80) } } : {}),
    ...(cfg.pacs ? { pacs: { etichetta: String(cfg.pacs.etichetta || 'PACS').slice(0, 80) } } : {}),
    // 7/12/2026 on premise: parti facoltative presenti sul server (modello del referto con IA in /dati)
    ...(cfg.onprem ? { onprem: true, modelloReferto: cfg.onprem.modelloReferto?.() || '' } : {}) }, { 'cache-control': 'public, max-age=300' });
  // esito del lavoro di creazione di una piattaforma (AWS CodeBuild, crea-tenant.sh): senza sessione, autorizzato dal
  // gettone monouso consegnato all'avvio (se ne conserva solo l'impronta, scade dopo 3 ore)
  if (parti[1] === 'tenant' && parti[3] === 'esito' && metodo === 'POST' && !AZIENDA && M.leggiAzienda) {
    const tid = parti[2] || '';
    if (!/^[a-z0-9][a-z0-9-]{1,29}$/.test(tid)) return json(404, { errore: 'identificativo non valido' });
    const prima = await M.leggiAzienda(tid), lav = prima?.lavoro || {};
    const a = Buffer.from(improntaGettone(String(dati.token || ''))), b = Buffer.from(String(lav.token || ''));
    if (prima?.tipo !== 'tenant' || !lav.token || !(lav.scade > Date.now()) || a.length !== b.length || !timingSafeEqual(a, b)) return json(403, { errore: 'gettone non valido' });
    const st = ['attiva', 'sospesa', 'errore', 'smontata'].includes(dati.stato) ? dati.stato : 'errore';
    const tn = { ...prima, stato: st, aggiornato: ora16(), lavoro: { ...lav, token: '', fine: ora16(), esito: st }, registro: String(dati.log || '').slice(-6000) };
    if (st === 'attiva' || st === 'sospesa') Object.assign(tn, { pubblicato: ora16(), errore: '', versione: pulisciTesto(dati.versione || '', 20), creata: true, sospesaApplicata: st === 'sospesa' });
    if (st === 'errore') tn.errore = pulisciTesto(dati.errore || 'pubblicazione non riuscita', 300);
    if (st === 'smontata') tn.creata = false;
    if (dati.invitato) tn.invitato = ora16();
    await M.scriviAzienda(tn);
    if (cfg.inviaEmail && cfg.avvisiA) {
      const cosa = { crea: 'creazione', aggiorna: 'aggiornamento', sospendi: 'sospensione', smonta: 'smontaggio' }[lav.azione] || 'lavoro';
      const ok = st !== 'errore';
      try { await cfg.inviaEmail(cfg.avvisiA, `${ok ? '✓' : '⚠'} ${prima.cliente}: ${cosa} ${ok ? 'completato' : 'non riuscito'}`, corpoEmail([
        `Piattaforma «${prima.cliente}» (https://${prima.dominio}): ${cosa} ${ok ? 'completato' : 'NON riuscito'}.`,
        ok ? (dati.invitato ? `Invito inviato al referente (${prima.referenteEmail}).` : 'Stato aggiornato in Gestione → Clienti e piattaforme.') : `Motivo: ${tn.errore}. Il registro è nella scheda del cliente.`],
        radice(cfg.indirizzo) + '/#/tenant', { pulsante: 'Apri Clienti e piattaforme' })); } catch (e) { console.error('avviso esito', e?.message || e); }
    }
    return json(200, { ok: true });
  }

  // traffico: solo contatori per giorno (pagina, accessi, persone attive), senza identificativi; mai bloccanti
  const conta = (voce) => (M.contaVisita ? Promise.resolve(M.contaVisita(ora16().slice(0, 10), voce)).catch(() => {}) : null);
  const entra = async (chi) => {
    if (IST.blocco && chi.ruolo !== 'admin') return json(403, { errore: messaggioBlocco(IST), blocco: IST.blocco });
    if (chi.id !== 'admin') {
      await Promise.all([conta('_login'), String(chi.ultimoAccesso || '').slice(0, 10) !== ora16().slice(0, 10) ? conta('_utenti') : null]);
      await M.scriviAccount({ ...chi, ultimoAccesso: ora16(), errori: 0, bloccatoFino: 0, avvisoInattivo: '' });
    }
    return json(200, await profiloDi(chi, M),
      { 'set-cookie': `quiz=${creaGettone(cfg.segreto, chi.ruolo, chi.id)}; Max-Age=${DURATA}; ${opzCookie}` });
  };
  const perEmail = async (email) => (email ? (await M.elencoAccount()).find((a) => a.email === email) : null);
  const scaduti = (a) => a.stato === 'attesa' && a.conferma?.scad && a.conferma.scad < Date.now() - 86400000 * 5;


  // ---------------- freno ai robot sulle iscrizioni (29/11/2026, api/prova-lavoro.mjs): per indirizzo IP e per ora.
  // Fino a LIMITI.pow nessun freno (un'aula intera esce spesso con un solo IP); oltre, prova di lavoro nel browser; oltre
  // LIMITI.blocco, 429 e un'email all'amministratore (una per IP e per ora). Senza IP noto (simulatore) o senza contatori, niente freno.
  // soglie: quelle scelte dall'amministratore (Iscritti e docenti → «Freno ai robot»), altrimenti LIMITI
  const limitiFreno = async () => ({ ...LIMITI, ...(((M.leggiImpostazioni ? await M.leggiImpostazioni().catch(() => null) : null) || {}).freno || {}) });
  const frenoIscrizioni = async () => {
    const ip = ipDi(req.headers);
    if (!ip || !M.contaLimite) return null;
    const L = await limitiFreno(), ora = oraChiave(), chiave = `iscr#${ora}#${ip}`, n = await M.leggiLimite(chiave);
    if (n >= L.blocco) {
      if (cfg.inviaEmail && cfg.avvisiA && await M.usaUnaVolta(`avviso#${ora}#${ip}`)) {
        await cfg.inviaEmail(cfg.avvisiA, 'Quiz Radiologia: troppe iscrizioni dallo stesso indirizzo', corpoEmail([
          `Nell'ultima ora sono arrivate ${n} richieste di iscrizione dall'indirizzo ${ip}. Le prossime vengono respinte fino all'ora successiva.`,
          'Se è un\'aula o un corso, nessun problema: le iscrizioni riprendono da sole. Se non lo è, probabilmente è un programma automatico.'],
          radice(cfg.indirizzo) + '/#/account', { pulsante: 'Apri gli account' })).catch((e) => console.error('email', e?.message || e));
      }
      return json(429, { errore: 'Troppe iscrizioni da questa rete nell\'ultima ora: riprova più tardi, oppure entra con Google.' });
    }
    if (n >= L.pow) {
      const p = controllaProva(cfg.segreto, dati.prova);
      if (!p.ok || !(await M.usaUnaVolta(`pow#${p.ora}#${p.id}`))) return json(428, { errore: 'Verifica anti-robot: riprova.', sfida: nuovaProva(cfg.segreto) });
    }
    await M.contaLimite(chiave);
    return null;
  };

  // ---------------- accesso: email e password, oppure codice personale (amministratori e vecchi account)
  if (parti[1] === 'accesso' && metodo === 'POST') {
    // on premise (28/11/2026): accesso con le credenziali di dominio (Active Directory, cfg.ldap fornito da onprem/ad.mjs).
    // Il ruolo viene dai gruppi AD a ogni accesso (AD è la fonte); l'account si crea al primo accesso. L'amministratore
    // della piattaforma resta solo con il codice d'accesso.
    if (cfg.ldap && typeof dati.utente === 'string') {
      const utente = dati.utente.trim().slice(0, 200), password = typeof dati.password === 'string' ? dati.password : '';
      if (!utente || !password) { await ritardo(400); return json(401, { errore: 'Scrivi utente e password di dominio.' }); }
      let info;
      try { info = await cfg.ldap.verifica(utente, password); }
      catch (e) { console.error('ldap', e?.message || e); return json(503, { errore: 'Active Directory non raggiungibile: riprova tra poco o avvisa l\'amministratore.' }); }
      if (!info) { await ritardo(400); return json(401, { errore: 'Utente o password di dominio non corretti.' }); }
      if (!['specializzando', 'docente', 'autore'].includes(info.ruolo)) return json(403, { errore: 'Il tuo utente di dominio non è abilitato alla piattaforma: chiedi all\'amministratore di inserirti nel gruppo giusto.' });
      const tutti = await M.elencoAccount(), idAd = String(info.id || '').toLowerCase().slice(0, 200), email = pulisciEmail(info.email);
      if (!idAd) return json(503, { errore: 'Risposta di Active Directory incompleta.' });
      let a = tutti.find((x) => x.ad === idAd) || (email ? tutti.find((x) => x.email === email && !x.ad) : null);
      if (a && a.attivo === false) return json(403, { errore: 'Account disattivato: scrivi all\'amministratore della piattaforma.' });
      if (!a && IST.utentiMax && tutti.filter((x) => x.attivo !== false && !String(x.id).startsWith('eliminato') && x.ruolo !== 'admin').length >= IST.utentiMax)
        return json(403, { errore: 'Limite di utenti della piattaforma raggiunto: avvisa l\'amministratore.' });
      const ruolo = info.ruolo === 'specializzando' ? 'specializzando' : 'docente';
      a = { ...(a || { id: randomBytes(6).toString('hex'), hash: '', pw: '', creato: ora16(), docenti: [], avvisi: true,
        categoria: ruolo === 'specializzando' ? 'specializzando' : '' }),
        ad: idAd, nome: pulisciTesto(info.nome || utente, 120) || utente, ...(email ? { email } : {}), ruolo, autore: info.ruolo === 'autore', attivo: true, stato: '' };
      return entra(a);
    }
    const email = pulisciEmail(dati.email);
    if (email) {
      const a = await perEmail(email);
      if (a && a.bloccatoFino > Date.now()) return json(429, { errore: 'Troppi tentativi sbagliati: riprova tra qualche minuto o scegli una nuova password.' });
      const ok = a && a.pw && verificaPassword(dati.password, a.pw);
      if (!ok) {
        if (a) { const errori = (a.errori || 0) + 1; await M.scriviAccount({ ...a, errori, bloccatoFino: errori >= 5 ? Date.now() + 15 * 60000 : 0 }); }
        await ritardo(400); return json(401, { errore: 'Email o password non corretti.' });
      }
      if (a.stato === 'attesa') return json(403, { errore: 'Devi ancora confermare l\'indirizzo email: apri il link che ti abbiamo inviato.', daConfermare: true });
      if (a.attivo === false) return json(403, { errore: 'Account disattivato: scrivi all\'amministratore della piattaforma.' });
      return entra(a);
    }
    const h = impronta(dati.codice);
    let chi = null;
    if (normalizza(dati.codice) && cfg.hashAdmin && uguali(h, cfg.hashAdmin)) chi = { id: 'admin', nome: 'Amministratore', ruolo: 'admin' };
    else if (normalizza(dati.codice)) {
      for (const a of await M.elencoAccount()) if (a.attivo !== false && a.hash && uguali(h, a.hash)) chi = a;
    }
    if (!chi) { await ritardo(400); return json(401, { errore: 'Codice non valido' }); }
    return entra(chi);
  }
  if (parti[1] === 'esci') return json(200, { ok: true }, { 'set-cookie': `quiz=; Max-Age=0; ${opzCookie}` });
  // sfida: anteprima pubblica (prima dell'accesso), senza dati di chi gioca: titolo, esami (titoli senza diagnosi), quanti
  if (parti[1] === 'sfide' && parti[3] === 'anteprima' && metodo === 'GET' && parti.length === 4) {
    const c = String(parti[2] || '').toUpperCase(), s = CODICE_SFIDA.test(c) && M.leggiSfida ? await M.leggiSfida(c) : null;
    if (!s) return json(404, { errore: 'Sfida non trovata: controlla il link.' });
    const casi = new Map((await M.elencoCasi()).filter(visibile).map((x) => [x.id, x]));
    const n = (await M.partecipantiSfida(c)).length;
    return json(200, { codice: c, titolo: s.titolo, aperta: sfidaAperta(s), fine: fineSfida(s), partecipanti: n,
      casi: s.casi.filter((x) => casi.has(x)).map((x) => ({ titolo: casi.get(x).titolo || 'Caso', modalita: casi.get(x).modalita || '', distretto: casi.get(x).distretto || '' })) });
  }

  // pagina vista (anche prima dell'accesso): solo il nome della pagina, e per i casi l'identificativo del caso
  if (parti[1] === 'visita' && metodo === 'POST') {
    if (ROBOT.test(String(req.headers?.['user-agent'] || ''))) return json(200, { ok: true, robot: true });
    const p = String(dati.p || ''), c = String(dati.c || '');
    const voci = PAGINE_TRAFFICO.has(p) ? [p] : [];
    if (p === 'caso' && /^(caso|prop)-[a-z0-9-]{1,40}$/i.test(c)) voci.push('caso:' + c);
    if (dati.s) voci.push('_sessioni', dati.m ? '_mobile' : '_desktop');
    if (dati.s && ORIGINE_OK.test(String(dati.o || ''))) voci.push('da:' + dati.o);   // 27/11: da dove arriva la visita
    await Promise.all(voci.map(conta));
    return json(200, { ok: true });
  }

  // sponsor: tolti l'11/10/2026, riattivati il 5/11/2026 solo per la vetrina
  // ---------------- sponsor: elenco pubblico (anche senza accesso), visualizzazioni e clic contati in forma aggregata
  // 21/11/2026, decisione dell'utente: sponsor spenti anche nella vetrina (portale open source a scopo educativo); si
  // riaccendono con SPONSOR="1" in .segreti. Spenti: elenco pubblico vuoto, quindi nessun riquadro nelle pagine; la
  // gestione dell'amministratore resta, con i dati, per poterli riattivare
  if (parti[1] === 'sponsor' && (AZIENDA || cfg?.istanza?.sponsor === false)) return metodo === 'GET' && !parti[2] ? json(200, []) : json(404, { errore: 'non disponibile' });
  if (parti[1] === 'sponsor' && M.elencoSponsor && (!parti[2] || parti[3] === 'vai' || parti[2] === 'viste')) {
    const oggi = new Date().toISOString().slice(0, 10);
    if (!parti[2] && metodo === 'GET') {
      const l = (await M.elencoSponsor()).filter((x) => sponsorAttivo(x, oggi) && x.logo)
        .map(({ id, nome, link, testo, logo, posizioni }) => ({ id, nome, link: !!link, testo, logo, posizioni }));
      return json(200, l, { 'cache-control': 'public, max-age=300' });
    }
    if (parti[2] === 'viste' && metodo === 'POST') {                // { ids: [...] } dal browser, una volta per pagina
      const validi = new Set((await M.elencoSponsor()).map((x) => x.id));
      for (const id of [...new Set(Array.isArray(dati.ids) ? dati.ids : [])].filter((x) => validi.has(x)).slice(0, 10)) await M.contaSponsor(id, oggi, 'viste');
      return json(200, { ok: true });
    }
    if (parti[3] === 'vai' && metodo === 'GET') {                   // clic: conta e manda al sito dello sponsor
      const x = ID_OK.test(parti[2] || '') ? (await M.elencoSponsor()).find((y) => y.id === parti[2]) : null;
      if (!x?.link) return json(404, { errore: 'sponsor non trovato' });
      await M.contaSponsor(x.id, oggi, 'clic');
      return { stato: 302, headers: { location: x.link, 'cache-control': 'no-store' }, corpo: '' };
    }
  }

  // ---------------- iscrizione libera, con conferma dell'indirizzo email
  if (parti[1] === 'iscrizione' && metodo === 'POST') {
    if (AZIENDA) return json(403, { errore: `L'accesso è solo su invito: chiedi un account all'amministratore${IST.nome ? ' di ' + IST.nome : ''}.` });
    if (dati.sito) return json(200, { ok: true });                 // campo nascosto: lo compilano solo i programmi automatici
    if (!cfg.inviaEmail) return json(503, { errore: 'Le iscrizioni non sono ancora attive (manca l\'invio delle email).' });
    const email = pulisciEmail(dati.email), p = datiProfilo(dati);
    if (!p.nome || p.nome.length < 3) return json(400, { errore: 'Scrivi nome e cognome.' });
    if (!email) return json(400, { errore: 'Indirizzo email non valido.' });
    if (!passwordValida(dati.password)) return json(400, { errore: 'La password deve avere almeno 10 caratteri, con lettere e almeno un numero o simbolo.' });
    if (dati.privacy !== true) return json(400, { errore: 'Per iscriverti devi accettare le condizioni d\'uso e leggere l\'informativa sul trattamento dei dati.' });
    if (dati.maggiorenne !== true) return json(400, { errore: 'Per iscriverti devi avere almeno 18 anni.' });
    if ('nickname' in p) { const e = erroreNick(p.nickname, '', (await M.elencoAccount()).filter((x) => x.email !== email)); if (e) return json(400, { errore: e }); }
    { const f = await frenoIscrizioni(); if (f) return f; }
    const prima = await perEmail(email);
    const risposta = { ok: true, messaggio: `Ti abbiamo inviato un'email a ${email}: apri il link per attivare l'account.` };
    if (prima && prima.stato !== 'attesa') {
      // indirizzo già iscritto: non lo diciamo a chi compila il modulo, ma avvisiamo il titolare
      await cfg.inviaEmail(email, 'Hai già un account su Quiz Radiologia', corpoEmail([`Ciao ${prima.nome},`,
        'qualcuno (forse tu) ha provato a iscriversi con questo indirizzo, che ha già un account. Se hai dimenticato la password, scegline una nuova dalla pagina di accesso.'],
        radice(cfg.indirizzo) + '/', { pulsante: 'Vai alla pagina di accesso', piede: 'Se non sei stato tu, ignora questo messaggio.' })).catch((e) => console.error('email', e?.message || e));
      return json(200, risposta);
    }
    if (prima && prima.ultimoInvio > Date.now() - 2 * 60000) return json(429, { errore: 'Ti abbiamo appena inviato l\'email: controlla anche nella posta indesiderata e riprova tra qualche minuto.' });
    const { t, salvato } = nuovoGettone(48);
    const acc = { ...(prima || {}), id: prima?.id || randomBytes(6).toString('hex'), ...p, categoria: p.categoria || 'altro', email,
      ruolo: dati.docente === true ? 'docente' : 'specializzando', pw: improntaPassword(dati.password), hash: '', attivo: true, stato: 'attesa', creato: prima?.creato || ora16(),
      conferma: salvato, ultimoInvio: Date.now(), avvisi: true, docenti: [], privacy: ora16(), condizioni: ora16() };
    await M.scriviAccount(acc);
    if (!prima && ORIGINE_OK.test(String(dati.da || ''))) await conta('iscr:' + dati.da);
    // più di LIMITI.giorno iscrizioni nuove oggi: un'email all'amministratore, una volta sola (classe intera o robot?)
    if (!prima && cfg.inviaEmail && cfg.avvisiA) {
      const L = await limitiFreno(), oggi = ora16().slice(0, 10), nOggi = (await M.elencoAccount()).filter((x) => String(x.creato || '').startsWith(oggi)).length;
      if (nOggi === L.giorno + 1) await cfg.inviaEmail(cfg.avvisiA, `Quiz Radiologia: già ${nOggi} iscrizioni oggi`, corpoEmail([
        `Oggi si sono iscritte ${nOggi} persone (confermate o in attesa di conferma). Se è una classe, tutto bene; se gli indirizzi sembrano inventati, controlla gli account.`],
        radice(cfg.indirizzo) + '/#/account', { pulsante: 'Apri gli account' })).catch((e) => console.error('email', e?.message || e));
    }
    try { await cfg.inviaEmail(email, ...testoConferma(acc.nome, cfg.indirizzo, `${acc.id}.${t}`)); }
    catch (e) { console.error('email', e?.message || e); return json(502, { errore: 'Non siamo riusciti a inviare l\'email di conferma: riprova più tardi.' }); }
    return json(200, risposta);
  }
  // nuovo invio dell'email di conferma (dalla pagina di accesso)
  if (parti[1] === 'conferma' && parti[2] === 'invia' && metodo === 'POST') {
    { const f = await frenoIscrizioni(); if (f) return f; }
    const a = await perEmail(pulisciEmail(dati.email));
    if (a && a.stato === 'attesa' && cfg.inviaEmail && !(a.ultimoInvio > Date.now() - 2 * 60000)) {
      const { t, salvato } = nuovoGettone(48);
      await M.scriviAccount({ ...a, conferma: salvato, ultimoInvio: Date.now() });
      await cfg.inviaEmail(a.email, ...testoConferma(a.nome, cfg.indirizzo, `${a.id}.${t}`)).catch((e) => console.error('email', e?.message || e));
    }
    return json(200, { ok: true });
  }
  // conferma dell'indirizzo: attiva l'account ed entra
  if (parti[1] === 'conferma' && metodo === 'POST') {
    const [id, t] = String(dati.codice || '').split('.');
    const a = ID_OK.test(id || '') ? await M.leggiAccount(id) : null;
    if (a && a.stato !== 'attesa' && a.pw) return json(200, { giaAttivo: true });
    if (!a || !gettoneValido(a.conferma, t)) { await ritardo(300); return json(400, { errore: 'Link non valido o scaduto: iscriviti di nuovo o chiedi un nuovo invio dalla pagina di accesso.' }); }
    return entra({ ...a, stato: '', conferma: null });
  }
  // password dimenticata: email con un link valido un'ora (la risposta è la stessa se l'indirizzo non esiste)
  if (parti[1] === 'password' && parti[2] === 'dimenticata' && metodo === 'POST') {
    const a = await perEmail(pulisciEmail(dati.email));
    if (a && a.attivo !== false && a.stato !== 'attesa' && cfg.inviaEmail && !(a.reset?.inviato > Date.now() - 2 * 60000)) {
      const { t, salvato } = nuovoGettone(1);
      await M.scriviAccount({ ...a, reset: { ...salvato, inviato: Date.now() } });
      await cfg.inviaEmail(a.email, ...testoNuovaPassword(a.nome, cfg.indirizzo, `${a.id}.${t}`)).catch((e) => console.error('email', e?.message || e));
    }
    await ritardo(300);
    return json(200, { ok: true, messaggio: 'Se l\'indirizzo è iscritto, riceverai un\'email con il link per scegliere la nuova password.' });
  }
  if (parti[1] === 'password' && parti[2] === 'nuova' && metodo === 'POST') {
    const [id, t] = String(dati.codice || '').split('.');
    const a = ID_OK.test(id || '') ? await M.leggiAccount(id) : null;
    if (!a || !gettoneValido(a.reset, t)) { await ritardo(300); return json(400, { errore: 'Link non valido o scaduto: chiedine uno nuovo dalla pagina di accesso.' }); }
    if (!passwordValida(dati.password)) return json(400, { errore: 'La password deve avere almeno 10 caratteri, con lettere e almeno un numero o simbolo.' });
    if (a.attivo === false) return json(403, { errore: 'Account disattivato.' });
    return entra({ ...a, pw: improntaPassword(dati.password), reset: null, sessioneDa: Date.now() });   // chiude le altre sessioni
  }

  // ---------------- passkey (WebAuthn, 29/11/2026): si creano dal profilo (già entrati) e poi si entra con impronta,
  // volto o PIN del dispositivo. Non on premise con Active Directory (lì il ruolo arriva da AD a ogni accesso).
  if (parti[1] === 'passkey' && metodo === 'POST') {
    if (cfg.ldap) return json(404, { errore: 'accesso con passkey non attivo' });
    const { rpId, origine } = dominioPk(cfg.indirizzo);
    const opzP = opzCookie.replace(/^Path=\/;/, 'Path=/api/passkey;'), via = `qp=; Max-Age=0; ${opzP}`;
    // 17/12/2026: anche l'amministratore della piattaforma (quello del codice) può entrare con una passkey: le sue
    // passkey stanno nelle impostazioni (passkeyAdmin), non in un account. Il codice resta come accesso di emergenza.
    const io = async () => {
      const g = leggiGettone(cfg.segreto, cookie(req.headers));
      if (!g) return null;
      if (g.id === 'admin') return g.ruolo === 'admin' && M.leggiImpostazioni ? { id: 'admin', nome: 'Amministratore', ruolo: 'admin', _admin: true, passkey: ((await M.leggiImpostazioni().catch(() => null)) || {}).passkeyAdmin || [] } : null;
      const a = await M.leggiAccount(g.id);
      return a && a.attivo !== false && a.stato !== 'attesa' && a.ruolo === g.ruolo ? a : null;
    };
    const salvaPk = async (a, lista) => {
      if (a._admin) { await M.scriviImpostazioni({ ...((await M.leggiImpostazioni().catch(() => null)) || {}), passkeyAdmin: lista }); return { ...a, passkey: lista }; }
      const nuovo = { ...a, passkey: lista }; await M.scriviAccount(nuovo); return nuovo;
    };
    const pkAdmin = async () => (M.leggiImpostazioni ? ((await M.leggiImpostazioni().catch(() => null)) || {}).passkeyAdmin || [] : []);
    const elenco = (a) => (a.passkey || []).map(({ id, nome, creata, usata }) => ({ id, nome, creata, usata: usata || '' }));
    if (parti[2] === 'opzioni') {
      const c = nuovaSfida();
      if (dati.scopo === 'registra') {
        const a = await io(); if (!a) return json(401, { errore: 'Entra prima nel tuo account.' });
        const v = firmatoEsterno(cfg.segreto, 'qp', { c, u: a.id, t: 'create', scad: Date.now() + 300000 });
        return json(200, { challenge: c, rp: { id: rpId, name: IST.nome || 'Quiz Radiologia' },
          user: { id: Buffer.from(a.id).toString('base64url'), name: a._admin ? `amministratore@${rpId}` : a.email || a.id, displayName: a._admin ? `Amministratore ${IST.nome || 'Quiz Radiologia'}` : a.nome || a.email || 'Utente' },
          escludi: (a.passkey || []).map((p) => p.id) }, { 'set-cookie': `qp=${v}; Max-Age=300; ${opzP}` });
      }
      const v = firmatoEsterno(cfg.segreto, 'qp', { c, t: 'get', scad: Date.now() + 300000 });
      return json(200, { challenge: c, rpId }, { 'set-cookie': `qp=${v}; Max-Age=300; ${opzP}` });
    }
    const st = leggiFirmato(cfg.segreto, 'qp', leggiCookie(req.headers, 'qp'));
    if (parti[2] === 'registra') {
      const a = await io(); if (!a) return json(401, { errore: 'Entra prima nel tuo account.' });
      if (!st || st.t !== 'create' || st.u !== a.id) return json(400, { errore: 'Richiesta scaduta: premi di nuovo «Crea una passkey».' });
      if ((a.passkey || []).length >= 10) return json(400, { errore: 'Hai già 10 passkey: eliminane una prima di crearne un\'altra.' });
      const r = verificaCreazione(dati, { sfida: st.c, rpId, origine });
      if (!r.ok) { console.error('passkey: creazione rifiutata', r.motivo); return json(400, { errore: `Passkey non accettata (${r.motivo}).` }, { 'set-cookie': via }); }
      if ((await M.elencoAccount()).some((x) => (x.passkey || []).some((p) => p.id === r.id)) || (await pkAdmin()).some((p) => p.id === r.id)) return json(409, { errore: 'Questa passkey è già registrata.' }, { 'set-cookie': via });
      const nuovo = await salvaPk(a, [...(a.passkey || []), { id: r.id, spki: r.spki, alg: r.alg, n: r.contatore, nome: pulisciTesto(dati.nome, 60) || 'Passkey', creata: ora16(), usata: '' }]);
      await conta('_passkeyNuova');
      return json(200, { ok: true, passkey: elenco(nuovo) }, { 'set-cookie': via });
    }
    if (parti[2] === 'accedi') {
      if (!st || st.t !== 'get') return json(400, { errore: 'Richiesta scaduta: premi di nuovo «Entra con una passkey».' });
      const cid = String(dati.id || '').slice(0, 800), tutti = await M.elencoAccount();
      const adm = cid ? await pkAdmin() : [];
      const a = !cid ? null : tutti.find((x) => (x.passkey || []).some((p) => p.id === cid)) || (adm.some((p) => p.id === cid) ? { id: 'admin', nome: 'Amministratore', ruolo: 'admin', _admin: true, passkey: adm } : null);
      const pk = a?.passkey.find((p) => p.id === cid);
      if (!pk) { await ritardo(400); return json(401, { errore: 'Questa passkey non è registrata sul sito (forse è stata eliminata, o creata prima del 18/12/2026, quando le passkey degli account non restavano salvate): entra con email e password, creane una nuova dal profilo e cancella quella vecchia dal telefono o dal computer.' }, { 'set-cookie': via }); }
      if (dati.userHandle && Buffer.from(String(dati.userHandle), 'base64url').toString('utf8') !== a.id) { await ritardo(400); return json(401, { errore: 'Passkey non valida.' }, { 'set-cookie': via }); }
      const r = verificaAccesso(dati, pk, { sfida: st.c, rpId, origine });
      if (!r.ok) { console.error('passkey: accesso rifiutato', r.motivo); await ritardo(400); return json(401, { errore: 'Passkey non valida: riprova o entra con email e password.' }, { 'set-cookie': via }); }
      if (a.attivo === false) return json(403, { errore: 'Account disattivato: scrivi all\'amministratore della piattaforma.' }, { 'set-cookie': via });
      if (a.stato === 'attesa') return json(403, { errore: 'Conferma prima il tuo indirizzo email.' }, { 'set-cookie': via });
      const aggiornate = a.passkey.map((p) => (p.id === cid ? { ...p, n: r.contatore, usata: ora16() } : p));
      if (a._admin) await salvaPk(a, aggiornate);
      const ris = await entra(a._admin ? { id: 'admin', nome: 'Amministratore', ruolo: 'admin' } : { ...a, passkey: aggiornate });
      if (ris.stato === 200) { await conta('_passkey'); ris.headers['set-cookie'] = [ris.headers['set-cookie'], via].flat(); }
      return ris;
    }
    if (parti[2] === 'elimina') {
      const a = await io(); if (!a) return json(401, { errore: 'Entra prima nel tuo account.' });
      const nuovo = await salvaPk(a, (a.passkey || []).filter((p) => p.id !== String(dati.id || '')));
      return json(200, { ok: true, passkey: elenco(nuovo) });
    }
    return json(404, { errore: 'non trovato' });
  }

  // ---------------- accesso con Google e LinkedIn (OpenID Connect): attivo solo se il client del fornitore è configurato
  // (GOOGLE_ID/GOOGLE_SEGRETO, LINKEDIN_ID/LINKEDIN_SEGRETO). Account: campo «google» o «linkedin» = sub del fornitore
  if (FORNITORI[parti[1]]) {
    const prov = parti[1];
    if (!cfg[prov]?.id) return json(404, { errore: `accesso con ${FORNITORI[prov].nome} non attivo` });
    const ritorno = radice(cfg.indirizzo) + `/api/${prov}/ritorno`;
    const opzG = opzCookie.replace(/^Path=\/;/, `Path=/api/${prov};`);
    const vai = (dove, cookies = []) => ({ stato: 302, headers: { location: radice(cfg.indirizzo) + '/' + dove, 'cache-control': 'no-store', 'set-cookie': cookies }, corpo: '' });
    const esito = (e, cookies = []) => vai(`#/${prov}/${e}`, [`qg=; Max-Age=0; ${opzG}`, ...cookies]);
    // chi è già dentro (per «Collega» dal profilo): gettone valido di un account attivo
    const sessione = async () => {
      const g = leggiGettone(cfg.segreto, cookie(req.headers));
      if (!g || g.id === 'admin') return null;
      const a = await M.leggiAccount(g.id);
      return a && a.attivo !== false && a.stato !== 'attesa' && a.ruolo === g.ruolo ? a : null;
    };
    if (parti[2] === 'inizia' && metodo === 'GET') {
      let u = '';
      if (req.query?.collega) { const io = await sessione(); if (!io) return vai('#/profilo'); u = io.id; }
      const { url, valore } = inizioEsterno(cfg, ritorno, u ? '#/profilo' : req.query?.dopo, Date.now(), prov, u);
      return { stato: 302, headers: { location: url, 'cache-control': 'no-store', 'set-cookie': [`qg=${valore}; Max-Age=600; ${opzG}`] }, corpo: '' };
    }
    if (parti[2] === 'ritorno' && metodo === 'GET') {
      const q = req.query || {}, st = leggiFirmato(cfg.segreto, 'qg', leggiCookie(req.headers, 'qg'));
      if (q.error) return esito('annullato');
      if (!st || !q.state || !uguali(q.state, st.s) || !q.code) return esito('scaduto');
      let c;
      try { c = await scambiaEsterno(cfg, String(q.code).slice(0, 2000), st.v, ritorno, prov); } catch (e) { console.error(prov, e?.message || e); return esito('errore'); }
      const motivo = controllaAffermazioni(c, cfg, st.n, Date.now(), prov);
      if (motivo) { console.error(`${prov}: affermazioni non valide`, motivo); return esito(motivo === 'email' ? 'email' : 'errore'); }
      const email = pulisciEmail(c.email);
      if (!email) return esito('email');
      const tutti = await M.elencoAccount();
      const giaSuo = tutti.find((x) => x[prov] === c.sub);
      // collegamento dal profilo: solo nella stessa sessione che l'ha chiesto, e se l'account del fornitore non è già di un altro
      if (st.u) {
        const io = await sessione();
        if (!io || io.id !== st.u) return esito('scaduto');
        if (giaSuo && giaSuo.id !== io.id) return esito('gia-usato');
        await M.scriviAccount({ ...io, [prov]: c.sub });
        return esito('collegato');
      }
      let a = giaSuo;
      if (!a) {
        const stessa = tutti.find((x) => x.email === email);
        if (stessa && !emailAutorevole(c, prov)) return esito('collega');   // si entra con la password e si collega dal profilo
        if (stessa) a = { ...stessa, [prov]: c.sub };
      }
      if (a) {
        if (a.attivo === false) return esito('disattivato');
        // iscrizione in attesa di conferma: il fornitore ha verificato l'indirizzo, ma la password l'ha scelta chi ha compilato
        // il modulo (forse un altro): si toglie, così l'account resta solo del titolare dell'email
        if (a.stato === 'attesa') a = { ...a, stato: '', conferma: null, pw: '', sessioneDa: Date.now(), privacy: a.privacy || ora16(), condizioni: a.condizioni || ora16() };
        const r = await entra(a);
        if (r.stato !== 200) return esito('bloccata');
        await conta('_' + prov);
        return vai(st.d, [`qg=; Max-Age=0; ${opzG}`, r.headers['set-cookie']]);
      }
      if (AZIENDA) return esito('invito');
      const nuovo = firmatoEsterno(cfg.segreto, 'qn', { sub: c.sub, email, nome: pulisciTesto(c.name || [c.given_name, c.family_name].filter(Boolean).join(' '), 80), d: st.d, scad: Date.now() + 1800000 });
      return esito('iscrizione', [`qn=${nuovo}; Max-Age=1800; ${opzG}`]);
    }
    // prima volta: la pagina mostra email e nome e chiede il resto (condizioni, 18 anni, chi sei)
    const nuovo = leggiFirmato(cfg.segreto, 'qn', leggiCookie(req.headers, 'qn'));
    const scaduto = `Il passaggio da ${FORNITORI[prov].nome} è scaduto: premi di nuovo «Continua con ${FORNITORI[prov].nome}».`;
    if (parti[2] === 'nuovo' && metodo === 'GET') return nuovo ? json(200, { email: nuovo.email, nome: nuovo.nome || '' }) : json(404, { errore: scaduto });
    if (parti[2] === 'completa' && metodo === 'POST') {
      if (!nuovo || AZIENDA) return json(400, { errore: scaduto });
      const p = datiProfilo(dati);
      if (!p.nome || p.nome.length < 3) return json(400, { errore: 'Scrivi nome e cognome.' });
      if (dati.privacy !== true) return json(400, { errore: 'Per iscriverti devi accettare le condizioni d\'uso e leggere l\'informativa sul trattamento dei dati.' });
      if (dati.maggiorenne !== true) return json(400, { errore: 'Per iscriverti devi avere almeno 18 anni.' });
      const tutti = await M.elencoAccount();
      if ('nickname' in p) { const e = erroreNick(p.nickname, '', tutti); if (e) return json(400, { errore: e }); }
      if (tutti.some((x) => x[prov] === nuovo.sub || x.email === nuovo.email)) return json(409, { errore: `Questo account esiste già: premi di nuovo «Continua con ${FORNITORI[prov].nome}».` });
      const acc = { id: randomBytes(6).toString('hex'), ...p, categoria: p.categoria || 'altro', email: nuovo.email, [prov]: nuovo.sub,
        ruolo: dati.docente === true ? 'docente' : 'specializzando', pw: '', hash: '', attivo: true, stato: '', creato: ora16(),
        avvisi: true, docenti: [], privacy: ora16(), condizioni: ora16() };
      await M.scriviAccount(acc);
      await conta('_' + prov);
      if (ORIGINE_OK.test(String(dati.da || ''))) await conta('iscr:' + dati.da);
      const r = await entra(acc);
      if (r.stato === 200) r.headers['set-cookie'] = [r.headers['set-cookie'], `qn=; Max-Age=0; ${opzG}`];
      return r;
    }
    return json(404, { errore: 'non trovato' });
  }

  if ((parti[1] === 'settimana' || parti[1] === 'richiamo') && parti[2] === 'esci' && parti.length === 3 && metodo === 'GET') {
    const cosa = parti[1], u = String(req.query?.u || ''), t = String(req.query?.t || '');
    const ok = ID_OK.test(u) && t.length === 24 && timingSafeEqual(Buffer.from(t), Buffer.from(firmaSettimana(cfg.segreto, u, cosa)));
    const a = ok ? await M.leggiAccount(u) : null;
    if (a && a[cosa] === true) await M.scriviAccount({ ...a, [cosa]: false });
    const testo = !a ? 'Link non valido o scaduto.' : cosa === 'settimana' ? 'Non riceverai più il caso della settimana per email. Puoi riattivarlo dal tuo profilo.'
      : 'Non riceverai più il promemoria per email. Puoi riattivarlo dal tuo profilo.';
    return { stato: a ? 200 : 400, headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store' },
      corpo: `<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Quiz Radiologia</title><body style="font-family:system-ui;max-width:32rem;margin:3rem auto;padding:0 1rem"><h1>Quiz Radiologia</h1><p>${testo}</p><p><a href="/">Vai al sito</a></p>` };
  }
  // ---------------- segnalazioni e suggerimenti sul programma (28/11): da ogni pagina, anche senza accesso.
  // Si salvano tipo, testo, pagina, versione e browser; l'account se c'è (nome ed email si leggono solo quando
  // l'amministratore le apre), l'email solo se la scrive un ospite. Al più 10 al giorno per account, 50 al giorno da ospiti.
  if (parti[1] === 'segnalazioni' && parti.length === 2 && metodo === 'POST') {
    if (!M.scriviSegnalazione || !M.elencoSegnalazioni) return json(404, { errore: 'non disponibile' });
    if (String(dati?.sito || '')) return json(200, { ok: true });   // campo nascosto: lo riempiono solo i robot
    const tipo = TIPI_SEGNALAZIONE[dati?.tipo] ? dati.tipo : 'altro';
    const testo = pulisciTesto(dati?.testo, 3000);
    if (testo.length < 5) return json(400, { errore: 'Scrivi almeno qualche parola.' });
    const g0 = leggiGettone(cfg.segreto, cookie(req.headers));
    let chi = null;
    if (g0?.id === 'admin' && g0.ruolo === 'admin') chi = { id: 'admin', nome: 'Amministratore' };
    else if (g0?.id) { const a = await M.leggiAccount(g0.id).catch(() => null); if (a && a.attivo !== false) chi = a; }
    const email = chi ? '' : pulisciEmail(dati?.email);
    // 7/12/2026: contenuto illecito (Reg. UE 2022/2065, DSA, art. 16): dove si trova, perché è illecito, nome ed email di
    // chi segnala e dichiarazione di buona fede; conferma di ricezione per email (art. 16 par. 4)
    const dsa = tipo === 'illecito', dove = dsa ? pulisciTesto(dati?.dove, 300) : '';
    const nomeDsa = dsa ? (chi ? String(chi.nome || '') : pulisciTesto(dati?.nome, 120)) : '', emailDsa = dsa ? (email || pulisciEmail(chi?.email)) : '';
    if (dsa && (dove.length < 5 || testo.length < 20)) return json(400, { errore: 'Indica dove si trova il contenuto e spiega perché è illecito.' });
    if (dsa && dati?.buonaFede !== true) return json(400, { errore: 'Serve la dichiarazione di buona fede.' });
    if (dsa && !chi && (!emailDsa || nomeDsa.length < 3)) return json(400, { errore: 'Per questa segnalazione servono nome ed email.' });
    const adesso = ora16(), diOggi = (await M.elencoSegnalazioni()).filter((s) => String(s.data).slice(0, 10) === adesso.slice(0, 10));
    if (chi && diOggi.filter((s) => s.account === chi.id).length >= 10) return json(429, { errore: 'Hai già mandato 10 segnalazioni oggi: grazie! Riprova domani.' });
    if (!chi && diOggi.filter((s) => !s.account).length >= 50) return json(429, { errore: 'Oggi sono arrivate troppe segnalazioni senza accesso: entra con il tuo account o riprova domani.' });
    const s = { id: adesso.replace(/\D/g, '') + '-' + randomBytes(3).toString('hex'), data: adesso, tipo, testo, stato: 'nuova',
      pagina: pulisciTesto(dati?.pagina, 200), versione: pulisciTesto(dati?.versione, 20), browser: String(req.headers?.['user-agent'] || '').slice(0, 200),
      ...(chi ? { account: chi.id } : {}), ...(email ? { email } : {}), ...(dsa ? { dove, nome: nomeDsa, buonaFede: true } : {}) };
    await M.scriviSegnalazione(s);
    if (cfg.inviaEmail && cfg.avvisiA) {
      // 28/11: avviso al gestore; «Rispondi» nel programma di posta va direttamente a chi ha scritto, se ha un'email
      const sito = radice(cfg.indirizzo), suaEmail = email || (chi?.id !== 'admin' ? pulisciEmail(chi?.email) : '');
      const autore = chi ? `${chi.nome || 'un iscritto'}${chi.ruolo && chi.ruolo !== 'admin' ? ' (' + chi.ruolo + ')' : ''}` : 'un ospite';
      try {
        await cfg.inviaEmail(cfg.avvisiA, `Quiz Radiologia: nuova segnalazione (${TIPI_SEGNALAZIONE[tipo]})`, { ...corpoEmail([
          `Tipo: ${TIPI_SEGNALAZIONE[tipo]}`, `Da: ${autore}${suaEmail ? ' · ' + suaEmail : ' · nessuna email'}`,
          ...(s.pagina ? [`Pagina: ${sito}${s.pagina.startsWith('/') ? '' : '/'}${s.pagina}`] : []), `Versione: ${s.versione || '—'}`, ...(dsa ? [`Contenuto segnalato: ${dove}`, `Segnalato da: ${nomeDsa || '—'} · ${emailDsa || 'nessuna email'}`, 'Dichiarazione di buona fede: sì', 'Decisione e motivi vanno comunicati a chi ha segnalato e a chi ha pubblicato il contenuto (DSA artt. 16-17).'] : []),
          '', ...(testo.length > 2000 ? testo.slice(0, 2000) + '…' : testo).split('\n'), '',
          suaEmail ? 'Per rispondere basta «Rispondi»: la risposta va direttamente a chi ha scritto.' : 'Chi ha scritto non ha lasciato un\'email.'],
          `${sito}/#/segnalazioni`, { pulsante: 'Apri le segnalazioni' }), ...(suaEmail ? { rispondiA: suaEmail } : {}) });
      } catch (e) { console.error('segnalazione', e?.message || e); }
    }
    if (dsa && emailDsa && cfg.inviaEmail) {
      try {
        await cfg.inviaEmail(emailDsa, 'Quiz Radiologia: abbiamo ricevuto la tua segnalazione', corpoEmail([
          `Abbiamo ricevuto la tua segnalazione di contenuto illecito (codice ${s.id}).`, `Contenuto segnalato: ${dove}`, '',
          'La esaminiamo senza ritardo: ti comunicheremo per email la decisione e i motivi. Per aggiungere informazioni rispondi a questo messaggio.',
          'Regolamento (UE) 2022/2065 sui servizi digitali, art. 16.'], radice(cfg.indirizzo)));
      } catch (e) { console.error('conferma segnalazione', e?.message || e); }
    }
    return json(200, { ok: true });
  }
  // ---------------- prova senza registrazione (27/11): i casi con «prova: true» si aprono e si correggono anche senza
  // accesso (solo nel sito pubblico); la risposta dell'ospite non viene salvata. /api/prova dice quali sono e il caso del giorno.
  const casoDiProva = async (id) => { if (AZIENDA || !ID_OK.test(id || '')) return false; const c = await M.leggiCaso(id).catch(() => null); return !!(c && (provaAperta(c) || (SCOPRI_OSPITE.includes(c.id) && visibile(c) && !attendeSfida(c.id)) || commentatoPubblico(c) || casoDaTurno(c) || casoDaTurnoTsrm(c))); };
  // 26/12: elenco dei casi commentati, pubblico sul sito; nelle piattaforme delle aziende solo dopo l'accesso (più sotto)
  if (parti[1] === 'commentati' && parti.length === 2 && metodo === 'GET' && !AZIENDA) return json(200, await elencoCommentati(M));
  // 27/12: community degli esperti: elenco e pagine aperte a tutti
  const H_ESP = { pulisci: (t) => pulisciDatiPersonali(String(t || '')).testo, corpoEmail, radice, firma: (d) => codiceAttestatoFirmato(cfg.segreto, d) };
  if (parti[1] === 'esperti') { if (AZIENDA) return json(404, { errore: 'non disponibile' }); const r = await gestisciEsperti({ parti, metodo, dati, io: null, M, json, cfg, H: { ...H_ESP, pubblico: true } }); if (r) return r; }
  if (parti[1] === 'prova' && parti.length === 2 && metodo === 'GET') {
    if (AZIENDA) return json(200, { giorno: '', casi: [], difficili: [], scopri: [] });
    const tutti = await M.elencoCasi(), l = tutti.filter((c) => provaAperta(c) && !ESITO_NON_CERTO.has(c.id)).sort((x, y) => (x.id < y.id ? -1 : 1));
    // 29/12: i casi del gioco «Il turno», aperti anche a chi non ha un account (?turno=1; niente soluzioni)
    if (['1', 'tsrm'].includes(req.query?.turno)) return json(200, { casi: (await M.elencoCasi()).filter(req.query.turno === 'tsrm' ? casoDaTurnoTsrm : casoDaTurno).map((c) => ({ id: c.id, titolo: c.titolo || c.id, modalita: c.modalita || '', distretto: c.distretto || '', difficolta: c.difficolta || '', quesito: c.quesito || '', ...((p) => (p ? { paz: p } : {}))(pazienteDalTesto(c.anamnesi)) })) });
    const n = Math.floor(Date.parse(giornoItalia()) / 864e5);
    const breve = (c) => ({ id: c.id, titolo: c.titolo || c.id, modalita: c.modalita || '', distretto: c.distretto || '', difficolta: c.difficolta || '', domanda: c.domanda || '' });
    return json(200, { giorno: l.length ? l[n % l.length].id : '', casi: l.map(breve), difficili: DIFFICILI_OSPITE.map((id) => tutti.find((c) => c.id === id)).filter((c) => c && casoDaTurno(c)).map(breve),
      scopri: SCOPRI_OSPITE.map((id) => tutti.find((c) => c.id === id)).filter((c) => c && visibile(c) && !attendeSfida(c.id)).map(breve),
      // aperti con il link (anche dalla sfida e dal caso della settimana) ma non proposti: solo i codici
      link: tutti.filter((c) => provaAperta(c) && ESITO_NON_CERTO.has(c.id)).map((c) => c.id) });
  }
  // ---------------- 11/12: classifiche per paese e per università, pubbliche (solo numeri di gruppo)
  if (parti[1] === 'classifiche' && parti.length === 2 && metodo === 'GET') {
    if (AZIENDA) return json(200, { giorni: 30, minimo: MIN_SEDE, paesi: [], atenei: [] });
    const [acc, righe] = await Promise.all([M.elencoAccount(), M.risultati()]);
    return json(200, classificheSedi(acc, righe, req.query?.periodo === 'tutto' ? 0 : 30));
  }
  // ---------------- 20/12/2026: sfida a stagioni, pubblica (casi usciti, date dei prossimi, classifica con i nickname)
  if (parti[1] === 'stagione' && parti.length === 2 && metodo === 'GET') {
    const s = AZIENDA ? null : stagioneDi();
    if (!s) return json(200, { stagione: null });
    const [acc, righe, casi] = await Promise.all([M.elencoAccount(), M.risultati(), M.elencoCasi()]);
    const per = new Map(casi.map((c) => [c.id, c])), rs = righeStagione(s, righe), { partecipanti, classifica } = classificaPubblica(s, acc, righe);
    const usciti = casiUsciti(s).map((x) => { const c = per.get(x.id); return c && visibile(c) ? { id: x.id, da: x.da, titolo: c.titolo || x.id, modalita: c.modalita || '', distretto: c.distretto || '' } : null; }).filter(Boolean);
    return json(200, { stagione: { id: s.id, titolo: s.titolo, titolo_en: s.titolo_en, dal: s.dal, al: s.al, inCorso: inCorso(s), totale: s.casi.length },
      usciti, prossimi: prossimi(s), giocatori: new Set(rs.map((r) => r.account)).size, partecipanti, classifica,
      atenei: classificheSedi(acc, rs, 0).atenei.slice(0, 30) });
  }
  // ---------------- congressi (6/12): la platea e lo schermo del proiettore senza accesso (stato e risposte)
  if (parti[1] === 'congressi') { const r = await gestisciCongressi({ parti, metodo, dati, query: req.query, io: null, M, json, valuta, visibile, pubblico: true }); if (r) return r; }
  // ---------------- concorsi (14/12): accesso e prova del candidato, senza account (codice del concorso + codice di accesso)
  if (parti[1] === 'concorsi' && (parti[2] === 'accesso' || parti[2] === 'prova')) { const r = await gestisciConcorsi({ parti, metodo, dati, req, io: null, admin: false, M: MR, json, cfg, H: H_CONC, pubblico: true }); if (r) return r; }
  // ---------------- da qui serve un gettone valido, di un account ancora attivo (o un ospite su un caso di prova)
  const g = leggiGettone(cfg.segreto, cookie(req.headers));
  const ospite = !g && parti[1] === 'casi' && ((metodo === 'GET' && parti.length === 3) || (metodo === 'POST' && parti.length === 4 && parti[3] === 'risposta')) && await casoDiProva(parti[2]);
  if (!g && parti[1] === 'io' && parti[2] === 'serie') return gestisciSerie({ metodo, dati, io: null, M, json });   // pagina pubblica: chiede se c'è un accesso
  if (!g && !ospite) return json(401, { errore: 'accesso richiesto', ...(!AZIENDA && parti[1] === 'casi' && metodo === 'GET' && parti.length === 3 && attendeSfida(parti[2]) ? { attende: CHIUSO_SFIDA } : {}) });
  let io;
  if (ospite) io = { id: 'ospite', nome: 'Ospite', ruolo: 'ospite' };
  else if (g.id === 'admin') io = g.ruolo === 'admin' ? { id: 'admin', nome: 'Amministratore', ruolo: 'admin' } : null;
  else {
    const a = await M.leggiAccount(g.id);
    // dopo un cambio o un recupero di password valgono solo i gettoni emessi da allora (la scadenza dice quando è stato emesso)
    const emesso = (g.scad || 0) - DURATA;
    io = a && a.attivo !== false && a.stato !== 'attesa' && a.ruolo === g.ruolo && !(a.sessioneDa && emesso * 1000 < a.sessioneDa - 2000) ? a : null;
  }
  if (!io) return json(401, { errore: 'account non più attivo' });
  // ultimo utilizzo (per la cancellazione degli account inattivi): aggiornato al più una volta al giorno
  if (!ospite && io.id !== 'admin' && String(io.ultimoAccesso || '').slice(0, 10) !== ora16().slice(0, 10)) {
    io = { ...io, ultimoAccesso: ora16(), avvisoInattivo: '' }; await Promise.all([M.scriviAccount(io), conta('_utenti')]);
  }
  const admin = io.ruolo === 'admin';
  if (IST.blocco && !admin) return json(403, { errore: messaggioBlocco(IST), blocco: IST.blocco });
  const docente = admin || io.ruolo === 'docente' || io.ruolo === 'referente';   // classi, compiti, analisi
  // 7/12: autore dei casi e revisore sono permessi a sé, dati dall'amministratore a qualunque account (non solo ai docenti)
  const autore = admin || !!io.autore;              // casi comuni
  // ambito: l'amministratore vede tutti; il docente chi lo ha scelto come riferimento (e sé stesso)
  const nelMioAmbito = (a) => admin || a?.id === io.id || (Array.isArray(a?.docenti) && a.docenti.includes(io.id));
  const accountAmbito = async () => (await M.elencoAccount()).filter((a) => a.stato !== 'attesa' && nelMioAmbito(a));
  const risultatiAmbito = async () => {
    const righe = await M.risultati();
    if (admin) return righe;
    const ids = new Set((await accountAmbito()).map((a) => a.id));
    return righe.filter((r) => ids.has(r.account));
  };
  const classeMia = (c) => admin || c.proprietario === io.id;

  // 17/12/2026 classifica della settimana: compagni di classe (stesso docente) e amici delle mie sfide che hanno scelto di
  // comparire; punti guadagnati da lunedì (ora italiana), con i pesi delle modalità; nome e iniziale del cognome
  if (parti[1] === 'io' && parti[2] === 'settimana' && metodo === 'GET') {
    const tutti = await M.elencoAccount(), mieiDoc = new Set([...(io.docenti || []), ...(eDocente(io) ? [io.id] : [])]);
    const vicini = new Set(tutti.filter((a) => a.id !== io.id && ((a.docenti || []).some((d) => mieiDoc.has(d)) || mieiDoc.has(a.id) && (io.docenti || []).includes(a.id))).map((a) => a.id));
    if (M.elencoSfide && M.partecipantiSfida) {
      const mie = new Set(Array.isArray(io.sfide) ? io.sfide : []);
      for (const s of (await M.elencoSfide()).filter((x) => !x.esame && !x.doppia && (x.creatore === io.id || mie.has(x.codice))).slice(0, 50)) {
        if (s.creatore !== io.id) vicini.add(s.creatore);
        for (const p of await M.partecipantiSfida(s.codice)) if (p.account !== io.id) vicini.add(p.account);
      }
    }
    const oggi = giornoItalia(), dow = (new Date(oggi + 'T12:00:00Z').getUTCDay() + 6) % 7, lunedi = giornoItalia(Date.parse(oggi + 'T12:00:00Z') - dow * 86400000);
    const righe = await M.risultati(), per = new Map(tutti.map((a) => [a.id, a]));
    const breve = (n) => { const p = String(n || '').trim().split(/\s+/); return p.length > 1 ? `${p[0]} ${p[p.length - 1][0]}.` : p[0] || 'senza nome'; };
    const punti = (id) => { const mie = righe.filter((r) => r.account === id), prima = mie.filter((r) => giornoDi(r.data) < lunedi);
      return { punti: progressi(mie, id).punti - progressi(prima, id).punti, casi: new Set(mie.filter((r) => giornoDi(r.data) >= lunedi).map((r) => String(r.caso))).size }; };
    const dentro = [...vicini].map((id) => per.get(id)).filter((a) => a && a.attivo !== false && a.classificaSettimana === true);
    if (io.classificaSettimana === true) dentro.push(io);
    const l = dentro.map((a) => ({ nome: breve(a.nome), ...punti(a.id), ...(a.id === io.id ? { io: true } : {}) })).filter((x) => x.casi > 0 || x.io)
      .sort((a, b) => b.punti - a.punti || b.casi - a.casi).slice(0, 20);
    return json(200, { attivo: io.classificaSettimana === true, dal: lunedi, compagni: vicini.size, classifica: l });
  }
  // 20/12/2026: la mia sfida a stagioni (casi fatti con il punteggio, punti, posizione)
  if (parti[1] === 'io' && parti[2] === 'stagione' && metodo === 'GET') {
    const s = AZIENDA ? null : stagioneDi();
    if (!s || ospite) return json(200, { stagione: null });
    const [acc, righe] = await Promise.all([M.elencoAccount(), M.risultati()]);
    const tutti = punteggiStagione(s, righe), i = tutti.findIndex((q) => q.account === io.id), q = tutti[i];
    const { posizioni } = classificaPubblica(s, acc, righe);
    return json(200, { stagione: s.id, nickname: io.nickname || '', classificaSfida: io.classificaSfida === true,
      fatti: q?.fatti || {}, casi: q?.casi || 0, punti: q?.punti || 0, posizione: posizioni.get(io.id) || 0, giocatori: tutti.length, rango: i + 1 });
  }
  if (parti[1] === 'io' && parti[2] === 'progressi') {
    const righe = await M.risultati();
    const { ultimi, ...p } = progressi(righe, io.id);
    // 29/12/2026 «Ricomincia i casi»: svolti e ripasso ripartono da quel momento; punti, serie, badge e storico restano
    if (io.casiDa) { const q = progressi(righe.filter((r) => rispostaDopo(r, io.casiDa)), io.id); Object.assign(p, { casi: q.casi, modi: q.modi, ripasso: q.ripasso, casiDa: io.casiDa }); }
    // logbook: tutti i tentativi, in ordine di data
    p.storico = righe.filter((r) => r.account === io.id).sort((a, b) => String(a.data).localeCompare(String(b.data)))
      .map((r) => ({ caso: r.caso, data: r.data, punteggio: r.punteggio, perfetta: !!r.perfetta, tentativo: r.tentativo || null,
        ...(r.dettagli?.revisione ? { revisione: r.dettagli.revisione } : {}) }));
    p.nome = io.nome;
    return json(200, p);
  }
  // 16/12: badge — elenco (ottenuti e da sbloccare) e link firmato da condividere, solo se i risultati lo confermano
  if (parti[1] === 'io' && parti[2] === 'badge' && parti.length === 3) {
    if (admin || io.id === 'ospite') return json(metodo === 'GET' ? 200 : 403, metodo === 'GET' ? { badge: [], famiglie: FAMIGLIE_BADGE, personale: false } : { errore: 'serve un account personale' });
    const acc = await M.leggiAccount(io.id).catch(() => null) || io, l = await badgeDi(M, cfg, acc);
    if (metodo === 'GET') return json(200, { badge: l, famiglie: FAMIGLIE_BADGE, personale: true, condivisione: !!cfg.segreto });
    if (metodo === 'POST') {
      if (!cfg.segreto) return json(403, { errore: 'condivisione non disponibile' });
      const id = String(dati.id || ''), nome = pulisciTesto(dati.nome, 80) || pulisciTesto(io.nome, 80), b = ID_BADGE.test(id) && l.find((x) => x.id === id);
      if (!b) return json(400, { errore: 'badge sconosciuto' });
      if (!b.ottenuto) return json(400, { errore: 'questo badge non risulta ancora ottenuto' });
      if (nome.length < 2) return json(400, { errore: 'scrivi il nome da mostrare' });
      const codice = codiceAttestatoFirmato(cfg.segreto, { a: io.id, t: 'b', i: id, n: nome });
      return json(200, { ...b, nome, codice, link: radice(cfg.indirizzo) + '/b/' + codice, frase: fraseBadge(nome, b) });
    }
    return json(405, { errore: 'metodo non ammesso' });
  }
  // 11/12: link firmato per condividere un attestato (percorso completato o esame superato): solo se i risultati lo confermano.
  // Il nome mostrato lo sceglie chi condivide (di base il suo); il link non contiene email né altri dati dell'account.
  if (parti[1] === 'io' && parti[2] === 'attestato' && metodo === 'POST') {
    if (admin || io.id === 'ospite' || !cfg.segreto) return json(403, { errore: 'serve un account personale' });
    const t = dati.tipo === 'esame' ? 'e' : dati.tipo === 'percorso' ? 'p' : '';
    const i = String(dati.id || '').slice(0, 64), nome = pulisciTesto(dati.nome, 80) || pulisciTesto(io.nome, 80);
    if (!t || !i || (t === 'p' && !ID_OK.test(i)) || (t === 'e' && !/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}$/.test(i))) return json(400, { errore: 'attestato non valido' });
    if (nome.length < 2) return json(400, { errore: 'scrivi il nome da mostrare' });
    const d = { a: io.id, t, i, n: nome }, v = await verificaAttestato(M, cfg, d);
    if (!v) return json(400, { errore: t === 'p' ? 'il percorso non risulta completato: servono tutti i casi con almeno il 60%' : 'l\'esame non risulta superato' });
    const codice = codiceAttestatoFirmato(cfg.segreto, d);
    return json(200, { ...v, nome, codice, link: radice(cfg.indirizzo) + '/a/' + codice, frase: fraseAttestato(nome, v) });
  }
  // punti deboli per tema e tipo di esame (5): dalle risposte salvate; con i casi visibili non ancora risolti che li allenano
  if (parti[1] === 'io' && parti[2] === 'temi' && metodo === 'GET') {
    const [righe, casi] = await Promise.all([M.risultati(), M.elencoCasi()]);
    const mie = righe.filter((r) => r.account === io.id), perId = Object.fromEntries(casi.map((c) => [c.id, c]));
    const migliore = {}; for (const r of mie) migliore[r.caso] = Math.max(migliore[r.caso] ?? 0, Number(r.punteggio) || 0);
    const chiusi = AZIENDA ? new Set() : await chiusiPerSfida(M, io, casi), visibili = casi.filter((c) => visibile(c) && !chiusi.has(c.id));
    const temi = analisiTemi(mie, perId).filter((t) => t.prove >= 3 && t.errori >= 2 && t.perc >= 30)
      .sort((a, b) => b.perc - a.perc || b.errori - a.errori).slice(0, 6)
      .map((t) => ({ ...t, proposti: casiPerTema(visibili, t.tema, t.zona).filter((id) => (migliore[id] ?? -1) < 90).sort((a, b) => (migliore[a] ?? -1) - (migliore[b] ?? -1)).slice(0, 6) }));
    return json(200, { risposte: mie.length, temi });
  }
  // statistiche personali: errori ricorrenti per esame e per tipo di reperto, andamento e ripasso mirato
  if (parti[1] === 'io' && parti[2] === 'statistiche' && metodo === 'GET') {
    const [righe, casi] = await Promise.all([M.risultati(), M.elencoCasi()]);
    const mie = righe.filter((r) => r.account === io.id), perId = Object.fromEntries(casi.map((c) => [c.id, c]));
    const chiusi = AZIENDA ? new Set() : await chiusiPerSfida(M, io, casi);
    return json(200, statisticheStudente(mie, perId, casi.filter((c) => visibile(c) && !chiusi.has(c.id))));
  }
  // confronto anonimo con i colleghi per metodica (percentile, sensibilità, specificità)
  // 6/12/2026: screening, confronto con la media di tutti i lettori sugli stessi esami (classe solo come conteggio, mai inviata)
  if (parti[1] === 'screening' && parti[2] === 'confronto' && parti.length === 3 && metodo === 'GET') {
    const [righe, casi] = await Promise.all([M.risultati(), M.elencoCasi()]);
    const cl = Object.fromEntries(casi.filter((c) => c.screening?.classe).map((c) => [c.id, c.screening.classe]));
    return json(200, confrontoScreening(righe, cl, io.id));
  }
  if (parti[1] === 'io' && parti[2] === 'confronto' && metodo === 'GET') {
    const [righe, casi] = await Promise.all([M.risultati(), M.elencoCasi()]);
    return json(200, { aree: confrontoColleghi(letturaPerArea(righe, Object.fromEntries(casi.map((c) => [c.id, c]))), io.id) });
  }
  if (parti[1] === 'esperti') return gestisciEsperti({ parti, metodo, dati, io, M, json, cfg, H: H_ESP });   // 27/12
  if (parti[1] === 'io' && parti[2] === 'serie' && parti.length === 3) return gestisciSerie({ metodo, dati, io, M, json });
  // storico personale di «cerca l'errore»
  if (parti[1] === 'io' && parti[2] === 'errori' && metodo === 'GET') {
    const mie = M.elencoErrori ? (await M.elencoErrori()).filter((e) => e.account === io.id).sort((x, y) => String(x.data).localeCompare(String(y.data))) : [];
    return json(200, { ...(riassuntoErrori(mie) || { n: 0, media: 0 }), ultimi: mie.slice(-20).map(({ caso, tipo, punti, data }) => ({ caso, tipo, punti, data })) });
  }
  // il proprio profilo: nome, categoria, sede, anno, avvisi per email e docenti di riferimento (scelti da sé)
  // 18/12/2026: foto del profilo (data URL JPEG/WebP/PNG, al più ~90 kB, ridotta nel browser) o avatar a emoji su un colore
  if (parti[1] === 'io' && metodo === 'POST' && parti[2] === 'avatar') {
    if (!io?.id) return json(400, { errore: 'non disponibile' });
    const v = typeof dati.avatar === 'string' ? dati.avatar : '';
    const foto = /^data:image\/(jpeg|webp|png);base64,[A-Za-z0-9+/=]+$/.test(v) && v.length <= 120000;
    const emoji = /^emoji:[^|<>"']{1,16}\|#[0-9a-fA-F]{6}$/u.test(v);
    if (v && !foto && !emoji) return json(400, { errore: 'Immagine non valida o troppo grande: scegli una foto JPEG o PNG.' });
    if (io.id === 'admin') {   // 18/12: l'amministratore non ha un account: nome e foto nelle impostazioni
      if (!M.scriviImpostazioni) return json(501, { errore: 'non disponibile' });
      const imp = (await M.leggiImpostazioni().catch(() => null)) || {};
      await M.scriviImpostazioni({ ...imp, adminProfilo: { ...(imp.adminProfilo || {}), avatar: v } });
      return json(200, { ok: true, avatar: v });
    }
    if (!M.scriviAvatar && foto) return json(501, { errore: 'non disponibile' });
    if (M.scriviAvatar && (foto || io.avatarFoto)) await M.scriviAvatar(io.id, foto ? v : '');
    const nuovo = { ...io, avatar: emoji ? v : '', avatarFoto: foto };
    await M.scriviAccount(nuovo);
    return json(200, { ok: true, avatar: v });
  }
  if (parti[1] === 'io' && metodo === 'POST' && (parti[2] === 'profilo' || parti[2] === 'email')) {
    if (admin) {   // 18/12: dell'amministratore si cambia solo il nome (nelle impostazioni)
      const nome = typeof dati.nome === 'string' ? pulisciTesto(dati.nome, 80) : '';
      if (nome.length < 2 || !M.scriviImpostazioni) return json(400, { errore: 'Scrivi il nome.' });
      const imp = (await M.leggiImpostazioni().catch(() => null)) || {};
      await M.scriviImpostazioni({ ...imp, adminProfilo: { ...(imp.adminProfilo || {}), nome } });
      return json(200, await profiloDi({ id: 'admin', nome: 'Amministratore', ruolo: 'admin' }, M));
    }
    const p = datiProfilo(dati, io);
    if ('nome' in p && p.nome.length < 3) return json(400, { errore: 'Scrivi nome e cognome.' });
    if ('nickname' in p) { const e = erroreNick(p.nickname, io.id, await M.elencoAccount()); if (e) return json(400, { errore: e }); }
    const nuovo = { ...io, ...p };
    if (nuovo.classificaSfida === true && !nuovo.nickname) return json(400, { errore: 'Per comparire nella classifica scegli prima un nickname.' });
    if (parti[2] === 'email' && !io.pw) {                         // vecchi account con codice: email solo per gli avvisi
      const email = pulisciEmail(dati.email);
      if (dati.email && !email) return json(400, { errore: 'indirizzo email non valido' });
      if (email && (await perEmail(email))?.id && (await perEmail(email)).id !== io.id) return json(400, { errore: 'indirizzo già usato da un altro account' });
      nuovo.email = email;
    }
    // 17/12/2026: l'iscritto toglie un docente subito, ma un docente nuovo scelto dall'elenco diventa una richiesta:
    // lo ammette (o no) il docente stesso o l'amministratore. Al più 10 docenti tra scelti e richiesti.
    let nuoviDocenti = [];
    if (Array.isArray(dati.docenti)) {
      const tutti = new Map((await M.elencoAccount()).map((a) => [a.id, a]));
      const voluti = [...new Set(dati.docenti)].filter((d) => typeof d === 'string' && d !== io.id && eDocente(tutti.get(d)));
      nuovo.docenti = (io.docenti || []).filter((d) => voluti.includes(d));
      const prima = (io.richiesteDocenti || []).filter((r) => voluti.includes(r.id) && !nuovo.docenti.includes(r.id));
      const aggiunte = voluti.filter((d) => !nuovo.docenti.includes(d) && !prima.some((r) => r.id === d));
      nuovo.richiesteDocenti = [...prima, ...aggiunte.map((d) => ({ id: d, data: ora16() }))].slice(0, Math.max(0, 10 - nuovo.docenti.length));
      nuoviDocenti = nuovo.richiesteDocenti.filter((r) => aggiunte.includes(r.id)).map((r) => tutti.get(r.id));
    }
    let gettone = {};
    if (typeof dati.docente === 'boolean' && io.ruolo !== 'referente' && (dati.docente ? 'docente' : 'specializzando') !== io.ruolo) {
      if (AZIENDA) return json(403, { errore: 'Il ruolo lo assegna l\'amministratore della piattaforma.' });
      if (dati.docente && io.noDocente) return json(403, { errore: 'L\'amministratore ha disattivato la funzione docente per questo account.' });
      nuovo.ruolo = dati.docente ? 'docente' : 'specializzando';
      // 7/12: il permesso di autore (dato dall'amministratore) resta anche se l'iscritto cambia ruolo
      // il ruolo è nel gettone: con il ruolo nuovo serve un gettone nuovo
      if (nuovo.ruolo !== io.ruolo) gettone = { 'set-cookie': `quiz=${creaGettone(cfg.segreto, nuovo.ruolo, io.id)}; Max-Age=${DURATA}; ${opzCookie}` };
    }
    await M.scriviAccount(nuovo);
    // il docente scelto riceve un avviso (se ha gli avvisi attivi)
    for (const d of nuoviDocenti) {
      if (!cfg.inviaEmail || !d?.email || d.avvisi === false) continue;
      const chi = [CATEGORIE[nuovo.categoria], nuovo.anno ? `${nuovo.anno}° anno` : '', nuovo.sede].filter(Boolean).join(', ');
      await cfg.inviaEmail(d.email, `${nuovo.nome} chiede di seguirti come docente`, corpoEmail([`Ciao ${d.nome},`,
        `${nuovo.nome}${chi ? ` (${chi})` : ''} chiede di averti come docente di riferimento su Quiz Radiologia.`,
        'Se lo ammetti, vedi i suoi risultati e puoi assegnargli dei casi. Decidi in Classi e compiti, nella sezione «Chiedono di seguirti».'],
      radice(cfg.indirizzo) + '/#/classi', { pulsante: 'Apri le richieste', piede: PIEDE_DOCENTE })).catch((e) => console.error('email', e?.message || e));
    }
    return json(200, await profiloDi(nuovo, M), gettone);
  }
  if (parti[1] === 'io' && metodo === 'POST' && parti[2] === 'password') {
    if (admin) return json(400, { errore: 'non disponibile per l\'amministratore' });
    if (io.pw && !verificaPassword(dati.attuale, io.pw)) { await ritardo(400); return json(400, { errore: 'La password attuale non è corretta.' }); }
    if (!passwordValida(dati.password)) return json(400, { errore: 'La password deve avere almeno 10 caratteri, con lettere e almeno un numero o simbolo.' });
    if (!io.pw && !io.email) return json(400, { errore: 'Prima indica la tua email: servirà per entrare con la password.' });
    // la password nuova chiude le altre sessioni aperte; questa riceve un gettone nuovo
    await M.scriviAccount({ ...io, pw: improntaPassword(dati.password), sessioneDa: Date.now() });
    return json(200, { ok: true }, { 'set-cookie': `quiz=${creaGettone(cfg.segreto, io.ruolo, io.id, Math.floor(Date.now() / 1000) + 2)}; Max-Age=${DURATA}; ${opzCookie}` });
  }
  // 29/12/2026 «Ricomincia i casi» (e ripristino): cambia solo la data da cui i casi risultano svolti. Le risposte non si
  // cancellano: punti, classifiche, compiti e statistiche usano sempre la prima risposta, che non si può rifare
  if (parti[1] === 'io' && metodo === 'POST' && parti[2] === 'ricomincia') {
    if (admin || io.id === 'ospite') return json(400, { errore: 'serve un account personale' });
    const casiDa = dati.annulla === true ? '' : new Date().toISOString();
    await M.scriviAccount({ ...io, casiDa });
    return json(200, { ok: true, casiDa });
  }
  // cancellazione del proprio account: i risultati restano per le statistiche, senza nome
  if (parti[1] === 'io' && metodo === 'POST' && parti[2] === 'elimina') {
    if (admin) return json(400, { errore: 'non disponibile per l\'amministratore' });
    if (io.pw && !verificaPassword(dati.password, io.pw)) { await ritardo(400); return json(400, { errore: 'Password non corretta.' }); }
    if (M.anonimizzaRisultati) await M.anonimizzaRisultati(io.id);
    if (M.eliminaPartecipante) for (const c of Array.isArray(io.sfide) ? io.sfide : []) await M.eliminaPartecipante(c, io.id).catch(() => {});   // via dalle classifiche
    await dimentica(M, io.id).catch((e) => console.error('pareri', e?.message || e));   // 27/12: letture date agli altri esperti
    await M.eliminaAccount(io.id);
    return json(200, { ok: true }, { 'set-cookie': `quiz=; Max-Age=0; ${opzCookie}` });
  }
  // i propri dati in un file (diritto di accesso e portabilità): profilo, docenti scelti, risposte, classi
  if (parti[1] === 'io' && parti[2] === 'dati' && metodo === 'GET') {
    const { pw, hash, conferma, reset, errori, bloccatoFino, sessioneDa, ...profilo } = io;
    const righe = (await M.risultati()).filter((r) => r.account === io.id);
    const classi = M.elencoClassi ? (await M.elencoClassi()).filter((c) => (c.membri || []).includes(io.id)).map((c) => ({ nome: c.nome, compiti: c.compiti })) : [];
    const sfide = M.partecipantiSfida ? (await Promise.all((Array.isArray(io.sfide) ? io.sfide : []).map(async (c) => {
      const s = await M.leggiSfida(c).catch(() => null), p = s && (await M.partecipantiSfida(c)).find((x) => x.account === io.id);
      return p ? { sfida: s.titolo, codice: c, nome: p.nome, classifica: p.classifica, dal: p.dal } : null; }))).filter(Boolean) : [];
    const doc = { esportato: new Date().toISOString(), titolare: 'Quiz Radiologia — privacy@radio-quiz.it', profilo, classi, sfide, risposte: righe, secondi_pareri: await datiPersonaliEsperto(M, io), radiografie_in_serie: M.serieRxDi ? (await M.serieRxDi(io.id)).map(({ account, ...x }) => x) : [] };
    return { stato: 200, headers: { 'content-type': 'application/json; charset=utf-8', 'content-disposition': 'attachment; filename="i-miei-dati-quiz-radiologia.json"', 'cache-control': 'no-store' },
      corpo: JSON.stringify(doc, null, 2) };
  }
  if (parti[1] === 'io') return json(200, await profiloDi(io, M));

  // impostazioni generali del servizio (per ora: segmentazione con IA attiva o no), decise dall'amministratore
  if (parti[1] === 'impostazioni') {
    const imp = (M.leggiImpostazioni ? await M.leggiImpostazioni().catch(() => null) : null) || {};
    const pubbliche = (x) => ({ ia: x.ia !== false, refertoLocale: x.refertoLocale === true, coronarieNC: x.coronarieNC === true });   // 17/12: albero coronarico (dati NC), versione per le aziende
    // 29/11: soglie del freno sulle iscrizioni, solo per l'amministratore (un robot non deve conoscerle)
    const freno = (x) => { const f = { ...LIMITI, ...(x.freno || {}) }; return { pow: f.pow, blocco: f.blocco, giorno: f.giorno }; };
    if (metodo === 'GET') return json(200, { ...pubbliche(imp), ...(admin ? { freno: freno(imp) } : {}) });
    if (metodo === 'POST') {
      if (!admin) return json(403, { errore: 'solo amministratori' });
      if (!M.scriviImpostazioni) return json(501, { errore: 'non disponibile' });
      const nuovo = { ...imp, aggiornato: ora16() };
      if (typeof dati?.ia === 'boolean') nuovo.ia = dati.ia;
      if (typeof dati?.refertoLocale === 'boolean') nuovo.refertoLocale = dati.refertoLocale;
      if (typeof dati?.coronarieNC === 'boolean') nuovo.coronarieNC = dati.coronarieNC;
      if (dati?.freno && typeof dati.freno === 'object') {
        const n = (v) => (typeof v === 'number' && Number.isInteger(v) ? v : NaN), f = { pow: n(dati.freno.pow), blocco: n(dati.freno.blocco), giorno: n(dati.freno.giorno) };
        if (!(f.pow >= 1 && f.pow <= 10000 && f.blocco > f.pow && f.blocco <= 100000 && f.giorno >= 1 && f.giorno <= 100000)) return json(400, { errore: 'Soglie non valide: numeri interi, con il blocco più alto della verifica anti-robot.' });
        nuovo.freno = f;
      }
      await M.scriviImpostazioni(nuovo);
      return json(200, { ...pubbliche(nuovo), freno: freno(nuovo) });
    }
  }

  // ---------------- statistiche d'uso aggregate (amministratore), per esempio per i resoconti all'azienda: solo conteggi,
  // nessun nome, email o identificativo; le categorie con meno di 3 persone sono accorpate in «altre».
  // traffico (amministratore): pagine viste, accessi e persone attive per giorno, più i consumi AWS (CloudFront, Lambda, spazio)
  if (parti[1] === 'statistiche' && parti[2] === 'traffico' && (parti.length === 3 || (parti.length === 4 && /^\d+$/.test(parti[3]))) && metodo === 'GET') {   // 1.261: niente sotto-indirizzi inventati (OWASP ZAP)
    if (!admin) return json(403, { errore: 'solo amministratori' });
    const n = Math.min(365, Math.max(7, Number(parti[3]) || 30));
    const giorno = (k) => new Date(Date.now() - k * 864e5).toISOString().slice(0, 10), da = giorno(n - 1);
    const [righe, acc, casi, aws] = await Promise.all([M.statVisite ? M.statVisite(da) : [], M.elencoAccount(), M.elencoCasi(),
      cfg.traffico ? cfg.traffico(Math.max(n, 32)).catch((e) => ({ errore: String(e?.message || e) })) : null]);
    const perGiorno = {};
    for (let k = n - 1; k >= 0; k--) perGiorno[giorno(k)] = { giorno: giorno(k), pagine: 0, utenti: 0, login: 0, sessioni: 0, mobile: 0, iscrizioni: 0, provaApri: 0, prova: 0 };
    const pagine = {}, perCaso = {}, prov = {};
    for (const r of righe) {
      const g = perGiorno[r.giorno]; if (!g) continue;
      if (r.voce.startsWith('_')) { const k = r.voce.slice(1); if (k in g) g[k] += r.n; }
      else if (r.voce.startsWith('caso:')) perCaso[r.voce.slice(5)] = (perCaso[r.voce.slice(5)] || 0) + r.n;
      else if (r.voce.startsWith('da:')) (prov[r.voce.slice(3)] ||= { da: r.voce.slice(3), visite: 0, iscrizioni: 0 }).visite += r.n;
      else if (r.voce.startsWith('iscr:')) (prov[r.voce.slice(5)] ||= { da: r.voce.slice(5), visite: 0, iscrizioni: 0 }).iscrizioni += r.n;
      else { g.pagine += r.n; pagine[r.voce] = (pagine[r.voce] || 0) + r.n; }
    }
    const iscritti = acc.filter((a) => a.ruolo !== 'admin' && a.stato !== 'attesa');
    for (const a of iscritti) { const g = perGiorno[String(a.creato || '').slice(0, 10)]; if (g) g.iscrizioni++; }
    const titoli = Object.fromEntries(casi.map((c) => [c.id, c.titolo || c.id]));
    // imbuto del periodo: visite (sessioni) → casi di prova aperti e risolti da ospiti → iscrizioni → iscritti del periodo
    // che hanno risolto almeno un caso → tornati in un giorno diverso da quello dell'iscrizione
    const tot = (k) => Object.values(perGiorno).reduce((t, g) => t + (g[k] || 0), 0);
    const nuovi = iscritti.filter((a) => String(a.creato || '') >= da && a.ruolo !== 'docente');
    const risolti = new Set((await M.risultati().catch(() => [])).map((r) => r.account));
    const imbuto = { visite: tot('sessioni'), provaApri: tot('provaApri'), prova: tot('prova'), iscrizioni: nuovi.length,
      primoCaso: nuovi.filter((a) => risolti.has(a.id)).length,
      tornati: nuovi.filter((a) => String(a.ultimoAccesso || '').slice(0, 10) > String(a.creato || '').slice(0, 10)).length };
    const provenienze = Object.values(prov).sort((a, b) => b.visite - a.visite || b.iscrizioni - a.iscrizioni);
    return json(200, { generato: new Date().toISOString(), da, giorni: Object.values(perGiorno), imbuto, provenienze,
      attiviPeriodo: iscritti.filter((a) => String(a.ultimoAccesso || '') >= da).length, iscritti: iscritti.length,
      pagine: Object.entries(pagine).map(([p, v]) => ({ p, n: v })).sort((a, b) => b.n - a.n),
      casi: Object.entries(perCaso).map(([id, v]) => ({ id, titolo: titoli[id] || id, n: v })).sort((a, b) => b.n - a.n).slice(0, 15), aws });
  }
  if (parti[1] === 'statistiche' && parti.length === 2 && metodo === 'GET') {
    if (!admin) return json(403, { errore: 'solo amministratori' });
    const [acc, righe, esami, casiTutti] = await Promise.all([M.elencoAccount(), M.risultati(), M.elencoEsami ? M.elencoEsami().catch(() => []) : [], M.elencoCasi()]);
    const iscritti = acc.filter((a) => a.stato !== 'attesa' && a.ruolo !== 'admin' && a.attivo !== false);
    const giorni = (n) => new Date(Date.now() - n * 864e5).toISOString().slice(0, 10);
    const conta = (l, f) => { const m = {}; for (const x of l) { const k = f(x); if (k) m[k] = (m[k] || 0) + 1; } return m; };
    const accorpa = (m) => { const o = {}; let altre = 0; for (const [k, v] of Object.entries(m)) { if (v >= 3) o[k] = v; else altre += v; } if (altre) o.altre = altre; return o; };
    const r = righe.filter((x) => x.account && !String(x.account).startsWith('eliminato') && x.ruolo !== 'admin' && x.account !== 'admin');
    const mesi = [...new Set([...r.map((x) => String(x.data).slice(0, 7)), ...iscritti.map((a) => String(a.creato || '').slice(0, 7))])].filter((m) => /^\d{4}-\d{2}$/.test(m)).sort();
    const perMese = mesi.map((m) => { const rm = r.filter((x) => String(x.data).startsWith(m));
      return { mese: m, iscrizioni: iscritti.filter((a) => String(a.creato || '').startsWith(m)).length, risposte: rm.length, attivi: new Set(rm.map((x) => x.account)).size }; });
    const migliori = {}; for (const x of r) { const o = (migliori[x.account] ||= {}); o[x.caso] = Math.max(o[x.caso] ?? 0, x.punteggio); }
    return json(200, {
      generato: ora16(),
      iscritti: { totale: iscritti.length, docenti: iscritti.filter((a) => a.ruolo === 'docente' || a.ruolo === 'referente').length,
        attivi30: iscritti.filter((a) => String(a.ultimoAccesso || '') >= giorni(30)).length, attivi90: iscritti.filter((a) => String(a.ultimoAccesso || '') >= giorni(90)).length,
        categorie: accorpa(conta(iscritti, (a) => CATEGORIE[a.categoria] || 'non indicata')) },
      risposte: { totale: r.length, ultimi30: r.filter((x) => String(x.data) >= giorni(30)).length, casiDiversi: new Set(r.map((x) => x.caso)).size,
        media: r.length ? Math.round(r.reduce((t, x) => t + (x.punteggio || 0), 0) / r.length) : null, referti: r.filter((x) => (x.dettagli?.referto || '').trim()).length },
      perMese,
      // per contare i percorsi completati nel browser (percorsi.json non è nella Lambda): solo i migliori punteggi, senza chi
      migliori: Object.values(migliori).sort(() => Math.random() - 0.5),
      esami: conta(esami, (e) => e.livello),
      // accuratezza di lettura per metodica (mediane, solo con almeno 5 persone): sensibilità e specificità
      lettura: letturaAggregata(letturaPerArea(r, Object.fromEntries(casiTutti.map((c) => [c.id, c])))),
      // test d'ingresso e finale dei percorsi (10): coppie della stessa persona sullo stesso percorso, miglioramento medio
      prePost: (() => { const coppie = [];
        for (const pre of esami.filter((e) => e.livello === 'pre' && e.percorso)) {
          const post = esami.filter((e) => e.livello === 'post' && e.percorso === pre.percorso && e.account === pre.account && String(e.data) > String(pre.data)).pop();
          if (post) coppie.push({ percorso: pre.percorso, prima: pre.punteggio, dopo: post.punteggio });
        }
        const per = {}; for (const c of coppie) (per[c.percorso] ||= []).push(c);
        const media = (l, k) => Math.round(l.reduce((t, x) => t + x[k], 0) / l.length);
        return { coppie: coppie.length, ...(coppie.length ? { prima: media(coppie, 'prima'), dopo: media(coppie, 'dopo') } : {}),
          percorsi: Object.entries(per).filter(([, l]) => l.length >= 3).map(([id, l]) => ({ id, n: l.length, prima: media(l, 'prima'), dopo: media(l, 'dopo') })) }; })(),
    });
  }

  // ---------------- esami simulati: storico per confrontare i risultati nel tempo (e per il docente)
  // Esame: { account, nome, livello (Base|Intermedio|Avanzato|Misto|libero), ambito, n, minuti, punteggio, perfetti, svolti, durata_s, data, casi: [{ id, p }] }
  // Il punteggio lo ricalcola il server dalle risposte salvate durante la prova (non quello mandato dal browser).
  // riepilogo mensile per il docente (9): fermi, temi sbagliati, casi troppo facili o difficili
  if (parti[1] === 'riepilogo-mensile' && metodo === 'GET') {
    if (!docente) return json(403, { errore: 'solo docenti' });
    const [account, righe, casi, classi, errori] = await Promise.all([M.elencoAccount(), M.risultati(), M.elencoCasi(), M.elencoClassi ? M.elencoClassi() : [],
      M.elencoErrori ? M.elencoErrori().catch(() => []) : []]);
    return json(200, riepilogoMensile({ account, righe, casi, classi, errori }, admin ? null : io.id));
  }
  // casi proposti dagli iscritti: gli autori vedono tutte le proposte e le rifiutano o le pubblicano dall'editor;
  // chi propone vede solo le sue, con lo stato e il motivo di un eventuale rifiuto
  // Fase 2: registro dei caricamenti e dei controlli dell'anonimato (amministratore e autori), dal più recente
  if (parti[1] === 'registro-caricamenti' && metodo === 'GET') {
    if (!autore) return json(403, { errore: 'solo amministratore e autori' });
    const casi = await M.elencoCasi();
    const righe = casi.flatMap((c) => (c.anonimato?.registro || []).map((v) => ({ caso: c.id, titolo: c.titolo || c.id, stato: c.anonimato.stato || '', ...v })))
      .sort((x, y) => String(y.data).localeCompare(String(x.data))).slice(0, 2000);
    return json(200, righe.map(({ da: _d, ...r }) => r));
  }
  // 7/12/2026: dati personali nei testi dei casi caricati dagli autori (amministratore; i dataset pubblici restano come sono). GET: elenco in forma mascherata (mai il testo
  // trovato); POST { casi?: [id] }: li toglie (tutti o solo i casi indicati) e riscrive i caso.json.
  if (parti[1] === 'dati-personali' && (metodo === 'GET' || metodo === 'POST')) {
    if (!admin) return json(403, { errore: 'solo amministratore' });
    const scelti = Array.isArray(dati?.casi) ? new Set(dati.casi.map(String)) : null;
    const righe = []; let puliti = 0;
    for (const c of await M.elencoCasi()) {
      if (daDatasetPubblico(c)) continue;   // dataset pubblici: restano come sono
      const d = c.proposta?.descrizione ? pulisciDatiPersonali(c.proposta.descrizione) : null;
      const voci = [...controllaDatiPersonali(c), ...(d?.trovati || []).map((x) => ({ campo: 'proposta.descrizione', ...x }))];
      if (!voci.length) continue;
      righe.push({ caso: c.id, titolo: c.titolo || c.id, visibile: visibile(c), n: voci.length, riassunto: riassuntoDatiPersonali(voci), voci: voci.slice(0, 40) });
      if (metodo === 'POST' && (!scelti || scelti.has(c.id))) {
        const nuovo = pulisciTestiCaso(c).caso;
        if (d) nuovo.proposta = { ...nuovo.proposta, descrizione: d.testo };
        await M.scriviCaso(c.id, nuovo); puliti++;
      }
    }
    return json(200, { casi: righe, ...(metodo === 'POST' ? { puliti } : {}) });
  }
  if (parti[1] === 'proposte') {
    const tutti = (await M.elencoCasi()).filter((c) => c.proposta);
    if (metodo === 'GET') {
      const l = tutti.filter((c) => autore || c.proposta.da === io.id).sort((x, y) => String(y.proposta.data).localeCompare(String(x.proposta.data)));
      return json(200, l.map((c) => ({ id: c.id, titolo: c.titolo || c.id, modalita: c.modalita || '', stato: c.proposta.stato, data: c.proposta.data,
        ...(c.commentato ? { commentato: true } : {}), ...(c.proposta.da === io.id ? { mostraNome: c.condiviso === io.id } : {}),
        ...(c.proposta.motivo ? { motivo: c.proposta.motivo } : {}), ...(c.proposta.esito ? { esito: c.proposta.esito } : {}),
        ...(autore ? { nome: c.proposta.nome, descrizione: c.proposta.descrizione, visibile: visibile(c) || commentatoPubblico(c) } : {}) })));
    }
    if (metodo === 'POST' && ID_PROPOSTA.test(parti[2] || '')) {
      if (!autore) return json(403, { errore: 'solo autori dei casi' });
      const c = tutti.find((x) => x.id === parti[2]);
      if (!c) return json(404, { errore: 'proposta non trovata' });
      // controllo dell'anonimato fatto dal docente nel browser (intestazioni di tutti i file, testo nelle immagini)
      if (dati.azione === 'controllo') {
        const n = (x) => Math.max(0, Math.min(1e6, Math.round(+x || 0)));
        const controllo = { esito: dati.esito === 'ok' ? 'ok' : 'problemi', data: ora16(), docente: io.nome || '', file: n(dati.file), immagini: n(dati.immagini), zone: n(dati.zone),
          ...(dati.esito === 'ok' ? {} : { problemi: (Array.isArray(dati.problemi) ? dati.problemi : []).slice(0, 20).map((x) => pulisciTesto(x, 120)) }) };
        if (controllo.esito === 'ok' && !controllo.file) return json(400, { errore: 'controllo senza file' });
        await M.scriviCaso(c.id, { ...c, proposta: { ...c.proposta, controllo } });
        return json(200, { ok: true, controllo });
      }
      if (dati.azione !== 'rifiuta') return json(400, { errore: 'azione non valida' });
      const motivo = pulisciTesto(dati.motivo, 500);
      if (!motivo) return json(400, { errore: 'scrivi il motivo (lo vede chi ha proposto il caso)' });
      await M.scriviCaso(c.id, { ...c, visibile: false, proposta: { ...c.proposta, stato: 'rifiutata', motivo, esito: ora16(), docente: io.nome || '' } });
      return json(200, { ok: true });
    }
    return json(404, { errore: 'percorso non valido' });
  }
  if (parti[1] === 'esami') {
    if (!M.elencoEsami) return json(501, { errore: 'non disponibile' });
    if (metodo === 'GET') {
      let tutti = await M.elencoEsami();
      if (tutti.some((e) => CON_REVISIONE.includes(e.livello))) { const righe = await M.risultati(); tutti = tutti.map((e) => (CON_REVISIONE.includes(e.livello) ? esitoGuardia(e, righe) : e)); }
      if (parti[2] === 'tutti') {
        if (!docente) return json(403, { errore: 'solo docenti' });
        const amb = new Set((await accountAmbito()).map((a) => a.id));
        return json(200, tutti.filter((e) => amb.has(e.account)).sort((x, y) => String(x.data).localeCompare(String(y.data))));
      }
      return json(200, tutti.filter((e) => e.account === io.id).sort((x, y) => String(x.data).localeCompare(String(y.data))));
    }
    if (metodo === 'POST') {
      const ids = [...new Set((Array.isArray(dati.casi) ? dati.casi : []).filter((x) => typeof x === 'string' && ID_OK.test(x)))].slice(0, 40);
      if (!ids.length) return json(400, { errore: 'esame senza casi' });
      const inizio = /^\d{4}-\d{2}-\d{2} \d{2}:\d{2}$/.test(dati.inizio || '') ? dati.inizio : ora16();
      const mie = (await M.risultati()).filter((r) => r.account === io.id && ids.includes(r.caso) && String(r.data) >= inizio)
        .sort((x, y) => String(x.data).localeCompare(String(y.data)));
      // lista di lavoro: tempo di lettura di ogni caso (secondi) e priorità della richiesta
      const tempo = (id) => { const t = Math.round(+dati.tempi?.[id]); return Number.isFinite(t) && t > 0 ? { t: Math.min(7200, t) } : {}; };
      const prio = (id) => (['urgente', 'prioritaria', 'ordinaria'].includes(dati.priorita?.[id]) ? { prio: dati.priorita[id] } : {});
      const casi = ids.map((id) => { const r = mie.find((x) => x.caso === id); return { id, p: r ? Math.round(r.punteggio) : 0, ...(r ? {} : { ns: true }), ...(r?.perfetta ? { perf: true } : {}),
        ...(dati.livello === 'lista' ? { ...tempo(id), ...prio(id) } : {}) }; });
      const e = { account: io.id, nome: io.nome || '', livello: ['Base', 'Intermedio', 'Avanzato', 'Misto', 'pre', 'post', 'guardia', 'lista', 'anno', 'finale', 'screening'].includes(dati.livello) ? dati.livello : 'libero',
        // esame per anno di specializzazione (1-4) ed esame finale (6/12/2026): con l'anno e i casi a referto scritto
        ...(dati.livello === 'anno' && [1, 2, 3, 4].includes(+dati.anno) ? { anno: +dati.anno } : {}),
        ...(dati.livello === 'finale' && Array.isArray(dati.referto) ? { referto: dati.referto.filter((x) => ids.includes(x)).slice(0, 10) } : {}),
        ...(CON_REVISIONE.includes(dati.livello) ? { inizio } : {}),
        ...(['pre', 'post'].includes(dati.livello) && ID_OK.test(String(dati.percorso || '')) ? { percorso: String(dati.percorso) } : {}),
        ambito: pulisciTesto(dati.ambito, 120), n: ids.length, minuti: Math.max(1, Math.min(20, Math.round(+dati.minuti || 3))),
        punteggio: Math.round(casi.reduce((t, c) => t + c.p, 0) / ids.length), perfetti: casi.filter((c) => c.perf).length, svolti: casi.filter((c) => !c.ns).length,
        durata_s: Math.max(0, Math.min(36000, Math.round(+dati.durata_s || 0))), data: ora16(), casi };
      if (CON_REVISIONE.includes(e.livello)) e.minuti = Math.max(1, Math.min(240, Math.round(+dati.minuti || 60)));
      if (!admin) await M.scriviEsame(e);
      return json(200, { ...(CON_REVISIONE.includes(e.livello) ? esitoGuardia(e, await M.risultati()) : e), salvato: !admin });
    }
    return json(404, { errore: 'percorso non valido' });
  }

  // ---------------- percorsi didattici creati dai docenti (oltre a quelli fissi di percorsi.json)
  // Percorso: { id, titolo, descrizione, casi: [id caso, in ordine], autore, autore_nome, pubblico, aggiornato }
  // pubblico (solo l'amministratore): lo vedono tutti; altrimenti chi ha scelto l'autore come docente di riferimento.
  if (parti[1] === 'percorsi') {
    if (!M.elencoPercorsi) return json(501, { errore: 'percorsi non disponibili' });
    const tutti = await M.elencoPercorsi();
    // percorsi del sito (percorsi.json) personalizzati dall'amministratore: record «f-<id>» con il campo «fisso»,
    // visibili a tutti; i casi, il titolo e la descrizione sostituiscono quelli del modello, «nascosto» lo toglie
    const posso = (p) => admin || (docente && !p.fisso && p.autore === io.id);
    const vedo = (p) => posso(p) || !!p.fisso || p.pubblico === true || (Array.isArray(io.docenti) && io.docenti.includes(p.autore));
    const pid = parti[2];
    if (metodo === 'GET' && !pid) return json(200, tutti.filter(vedo).map((p) => ({ ...p, modificabile: posso(p) })));
    if (!docente) return json(403, { errore: 'solo docenti' });
    const prima = pid ? tutti.find((p) => p.id === pid) : null;
    if (pid && (!prima || !posso(prima))) return json(404, { errore: 'percorso non trovato' });
    if (metodo === 'POST' && pid && parti[3] === 'elimina') { await M.eliminaPercorso(pid); return json(200, { ok: true }); }
    if (metodo === 'POST' && !pid && typeof dati.fisso === 'string') {
      if (!admin) return json(403, { errore: 'i percorsi del sito li personalizza l\'amministratore' });
      if (!ID_OK.test(dati.fisso) || dati.fisso.length > 60) return json(400, { errore: 'percorso non valido' });
      const p = { id: 'f-' + dati.fisso, fisso: dati.fisso, titolo: pulisciTesto(dati.titolo, 100), descrizione: pulisciTesto(dati.descrizione, 300),
        casi: [...new Set((Array.isArray(dati.casi) ? dati.casi : []).filter((x) => typeof x === 'string' && ID_OK.test(x)))].slice(0, 120),
        nascosto: dati.nascosto === true, autore: io.id, aggiornato: ora16() };
      await M.scriviPercorso(p);
      return json(200, { ...p, modificabile: true });
    }
    if (metodo === 'POST') {
      if (!prima && tutti.filter((p) => p.autore === io.id).length >= 50) return json(400, { errore: 'massimo 50 percorsi per docente' });
      const p = { id: prima ? prima.id : 'd-' + randomBytes(5).toString('hex'), titolo: pulisciTesto(dati.titolo, 100) || 'Percorso',
        descrizione: pulisciTesto(dati.descrizione, 300), casi: [...new Set((Array.isArray(dati.casi) ? dati.casi : []).filter((x) => typeof x === 'string' && ID_OK.test(x)))].slice(0, 120),
        autore: prima ? prima.autore : io.id, autore_nome: prima ? prima.autore_nome : (admin ? '' : io.nome || ''),
        pubblico: admin ? dati.pubblico === true : (prima?.pubblico === true), aggiornato: ora16() };
      await M.scriviPercorso(p);
      return json(200, { ...p, modificabile: true });
    }
    return json(404, { errore: 'percorso non valido' });
  }

  // elenco dei docenti tra cui scegliere i propri riferimenti
  if (parti[1] === 'docenti' && metodo === 'GET') {
    const l = (await M.elencoAccount()).filter(eDocente).map((a) => ({ id: a.id, nome: a.nome, sede: a.sede || '', categoria: CATEGORIE[a.categoria] || '' }));
    return json(200, l.sort((x, y) => x.nome.localeCompare(y.nome, 'it')));
  }

  // ---------------- sponsor: gestione (solo amministratore), con viste e clic degli ultimi 90 giorni
  if (parti[1] === 'sponsor') {
    if (!admin) return json(403, { errore: 'solo amministratori' });
    if (!M.elencoSponsor) return json(501, { errore: 'sponsor non disponibili' });
    if (metodo === 'GET' && parti[2] === 'gestione') {
      const da = new Date(Date.now() - 90 * 86400000).toISOString().slice(0, 10);
      const [l, st] = await Promise.all([M.elencoSponsor(), M.statSponsor ? M.statSponsor(da) : []]);
      return json(200, l.map((x) => {
        const mie = st.filter((r) => r.id === x.id);
        const somma = (k, giorni) => mie.filter((r) => r.giorno >= new Date(Date.now() - giorni * 86400000).toISOString().slice(0, 10)).reduce((t, r) => t + (r[k] || 0), 0);
        return { ...x, attivoOra: sponsorAttivo(x), stat: { viste30: somma('viste', 30), clic30: somma('clic', 30), viste90: somma('viste', 90), clic90: somma('clic', 90) } };
      }).sort((a, b) => a.nome.localeCompare(b.nome, 'it')));
    }
    const sid = parti[2];
    if (sid && !ID_OK.test(sid)) return json(404, { errore: 'sponsor non valido' });
    if (metodo === 'POST' && sid && parti[3] === 'elimina') { await M.eliminaSponsor(sid); return json(200, { ok: true }); }
    if (metodo === 'POST') {
      const prima = sid ? (await M.elencoSponsor()).find((x) => x.id === sid) : null;
      if (sid && !prima) return json(404, { errore: 'sponsor non trovato' });
      const x = pulisciSponsor(dati, prima || { id: randomBytes(4).toString('hex') });
      if (typeof dati.logo === 'string' && dati.logo && !x.logo) return json(400, { errore: 'Logo non valido: PNG, JPEG, WebP o SVG, al massimo 200 kB.' });
      if (dati.link && !x.link) return json(400, { errore: 'Il link deve iniziare con https://' });
      await M.scriviSponsor(x);
      return json(200, x);
    }
    return json(404, { errore: 'percorso non valido' });
  }

  // ---------------- clienti e piattaforme (tenant): solo nella vetrina, solo amministratore.
  // Qui si registra la piattaforma di un cliente; la crea (o la aggiorna) sul Mac lo script crea-istanze.command,
  // che legge questo elenco, pubblica lo stack AWS separato, invita il referente come amministratore e segna lo stato.
  if (parti[1] === 'tenant') {
    if (AZIENDA || !admin) return json(403, { errore: 'solo l\'amministratore della vetrina' });
    if (!M.elencoAziende) return json(501, { errore: 'non disponibile' });
    const zona = (() => { try { return new URL(cfg.indirizzo).hostname.replace(/^www\./, ''); } catch { return 'radio-quiz.it'; } })();
    const tid = parti[2];
    if (metodo === 'GET' && !tid) {
      const l = (await M.elencoAziende()).filter((t) => t && t.id && t.tipo === 'tenant');
      const verifica = true;
      await Promise.all(l.map(async (t) => {               // la piattaforma risponde? (solo quelle create)
        if (!verifica || !['attiva', 'sospesa', 'da_aggiornare'].includes(t.stato)) return;
        try { const c = new AbortController(), to = setTimeout(() => c.abort(), 3000);
          const r = await fetch(`https://${t.dominio}/api/istanza`, { signal: c.signal }); clearTimeout(to);
          t.online = r.ok; } catch { t.online = false; }
      }));
      // lavori AWS in corso: se il lavoro è finito senza esito (errore, interrotto, tempo scaduto) lo stato diventa «errore»
      const inCorso = l.filter((t) => t.stato === 'in_corso' && t.lavoro?.build);
      if (inCorso.length && cfg.creazione) {
        try { const s = await cfg.creazione.stato(inCorso.map((t) => t.lavoro.build));
          for (const t of inCorso) { const x = s[t.lavoro.build];
            if (x && x !== 'IN_PROGRESS' && x !== 'SUCCEEDED') { Object.assign(t, { stato: 'errore', errore: `lavoro AWS ${x === 'TIMED_OUT' ? 'scaduto' : x === 'STOPPED' ? 'interrotto' : 'non riuscito'} prima di concludersi`, aggiornato: ora16(), lavoro: { ...t.lavoro, token: '', fine: ora16(), esito: 'errore' } }); await M.scriviAzienda(t); } }
        } catch (e) { console.error('stato lavori', e?.message || e); }
      }
      for (const t of l) if (t.lavoro) t.lavoro = { ...t.lavoro, token: undefined };
      return json(200, { zona, automatica: !!cfg.creazione, elenco: l.sort((a, b) => String(a.cliente).localeCompare(String(b.cliente), 'it')) });
    }
    if (tid && !/^[a-z0-9][a-z0-9-]{1,29}$/.test(tid)) return json(404, { errore: 'identificativo non valido' });
    const prima = tid ? await M.leggiAzienda(tid) : null;
    if (tid && (!prima || prima.tipo !== 'tenant')) return json(404, { errore: 'piattaforma non trovata' });
    if (metodo === 'POST' && tid && parti[3] === 'elimina') {
      if (prima.creata || !['da_creare', 'errore', 'smontata'].includes(prima.stato)) return json(400, { errore: 'La piattaforma esiste già su AWS: prima va smontata dal Mac (scegli «Da smontare»), poi si toglie dall\'elenco.' });
      await M.eliminaAzienda(tid); return json(200, { ok: true });
    }
    // avvio dal pannello: il lavoro AWS crea, aggiorna, sospende o smonta la piattaforma (vedi crea-tenant.sh)
    if (metodo === 'POST' && tid && parti[3] === 'avvia') {
      if (!cfg.creazione) return json(501, { errore: 'Creazione automatica non configurata: usa crea-istanze.command sul Mac.' });
      if (prima.stato === 'in_corso' && prima.lavoro?.scade > Date.now()) return json(409, { errore: 'C\'è già un lavoro in corso per questa piattaforma.' });
      const azione = prima.stato === 'da_smontare' ? 'smonta' : prima.stato === 'sospesa' && !prima.sospesaApplicata ? 'sospendi'
        : prima.stato === 'da_creare' || (prima.stato === 'errore' && !prima.creata) ? 'crea' : ['da_aggiornare', 'attiva', 'errore'].includes(prima.stato) ? 'aggiorna' : null;
      if (!azione) return json(400, { errore: 'Niente da fare per questa piattaforma.' });
      if (azione === 'smonta' && dati.conferma !== tid) return json(400, { errore: 'Per smontare scrivi l\'identificativo della piattaforma come conferma.' });
      const token = randomBytes(24).toString('base64url');
      const datiLavoro = Object.fromEntries(['id', 'cliente', 'nomeIstanza', 'dominio', 'zona', 'contatto', 'referenteNome', 'referenteEmail', 'utentiMax', 'scadenza'].map((k) => [k, prima[k] ?? '']));
      let build;
      try { build = await cfg.creazione.avvia({ id: tid, azione, tenant: datiLavoro, token }); }
      catch (e) { return json(502, { errore: 'AWS non ha avviato il lavoro: ' + (e?.message || e) }); }
      const tn = { ...prima, stato: 'in_corso', statoPrima: prima.stato, errore: '', aggiornato: ora16(),
        lavoro: { azione, build, inizio: ora16(), avviatoMs: Date.now(), scade: Date.now() + 3 * 3600e3, token: improntaGettone(token) } };
      await M.scriviAzienda(tn); return json(200, { ...tn, lavoro: { ...tn.lavoro, token: undefined } });
    }
    // aggiornamento dello stato da parte dello script del Mac
    if (metodo === 'POST' && tid && parti[3] === 'stato') {
      const st = ['attiva', 'errore', 'smontata', 'sospesa'].includes(dati.stato) ? dati.stato : null;
      if (!st) return json(400, { errore: 'stato non valido' });
      const t = { ...prima, stato: st, aggiornato: ora16(), sospesaApplicata: st === 'sospesa' ? true : st === 'attiva' ? false : prima.sospesaApplicata, ...(st === 'attiva' || st === 'sospesa' ? { pubblicato: ora16(), errore: '', versione: pulisciTesto(dati.versione || '', 20) } : {}),
        ...(st === 'errore' ? { errore: pulisciTesto(dati.errore || 'pubblicazione non riuscita', 300) } : {}), ...(dati.invitato ? { invitato: ora16() } : {}) };
      await M.scriviAzienda(t); return json(200, t);
    }
    if (metodo === 'POST' && !parti[3]) {
      const id = tid || String(dati.id || '').toLowerCase().trim();
      if (!/^[a-z0-9][a-z0-9-]{1,29}$/.test(id) || ['www', 'api', 'esempio', 'admin', 'mail', 'posta'].includes(id)) return json(400, { errore: 'Identificativo: da 2 a 30 caratteri tra lettere minuscole, numeri e trattini (diventa l\'indirizzo: <id>.' + zona + ').' });
      if (!tid && await M.leggiAzienda(id)) return json(400, { errore: 'Identificativo già usato.' });
      const email = (x) => pulisciEmail(x) || '';
      const cliente = pulisciTesto(dati.cliente ?? prima?.cliente, 120), nome = pulisciTesto(dati.nomeIstanza ?? prima?.nomeIstanza, 80) || cliente;
      if (!cliente) return json(400, { errore: 'Scrivi il nome del cliente.' });
      const refEmail = email(dati.referenteEmail ?? prima?.referenteEmail);
      if (!refEmail) return json(400, { errore: 'Serve l\'email del referente: riceverà l\'invito come amministratore della piattaforma.' });
      const statiAdmin = ['da_creare', 'da_aggiornare', 'sospesa', 'da_smontare'];
      let stato = prima ? prima.stato : 'da_creare';
      if (statiAdmin.includes(dati.stato) && prima && prima.stato !== 'da_creare' && prima.stato !== 'in_corso') stato = dati.stato;
      const sospesaApplicata = stato === 'sospesa' ? (prima?.stato === 'sospesa' ? !!prima.sospesaApplicata : false) : false;
      const t = { ...(prima || {}), tipo: 'tenant', id, cliente, nomeIstanza: nome, dominio: `${id}.${zona}`, zona,
        contatto: email(dati.contatto ?? prima?.contatto) || refEmail, referenteNome: pulisciTesto(dati.referenteNome ?? prima?.referenteNome, 80), referenteEmail: refEmail,
        piano: ['pilota', 'base', 'pro', 'personalizzato'].includes(dati.piano) ? dati.piano : prima?.piano || 'pilota',
        utentiMax: Math.max(0, Math.min(100000, parseInt(dati.utentiMax ?? prima?.utentiMax ?? 0, 10) || 0)),
        scadenza: /^\d{4}-\d{2}-\d{2}$/.test(dati.scadenza || '') ? dati.scadenza : (dati.scadenza === '' ? '' : prima?.scadenza || ''),
        note: String(dati.note ?? prima?.note ?? '').replace(/[\u0000-\u0008\u000b-\u001f<>]/g, ' ').slice(0, 1000),
        stato, sospesaApplicata, creato: prima?.creato || ora16(), aggiornato: ora16() };
      await M.scriviAzienda(t); return json(200, t);
    }
    return json(404, { errore: 'percorso non valido' });
  }

  // ---------------- gestione account (solo amministratore)
  if (parti[1] === 'account') {
    if (!admin) return json(403, { errore: 'solo amministratori' });
    const ruoliConsentiti = ['admin', 'docente', 'specializzando'];
    const id = parti[2];
    if (!id && metodo === 'GET') {
      const tutti = await M.elencoAccount();
      for (const a of tutti.filter(scaduti)) await M.eliminaAccount(a.id);  // iscrizioni mai confermate: via dopo una settimana
      // passaggio dalle aziende: chi apparteneva a un'azienda tiene come riferimento i docenti della stessa azienda
      for (const a of tutti.filter((x) => x.azienda && !Array.isArray(x.docenti) && x.ruolo === 'specializzando')) {
        a.docenti = tutti.filter((d) => d.azienda === a.azienda && eDocente(d)).map((d) => d.id).slice(0, 10);
        await M.scriviAccount(a);
      }
      const vivi = tutti.filter((a) => !scaduti(a));
      // attività di ciascuno (casi diversi, risposte, punteggio medio al primo tentativo, ultima risposta) e classi dei docenti
      const [righe, classi] = await Promise.all([M.risultati(), M.elencoClassi ? M.elencoClassi() : []]);
      const att = {};
      for (const r of righe) {
        const t = (att[r.account] ||= { risposte: 0, casi: new Set(), punti: 0, primi: 0, ultima: '' });
        t.risposte++; t.casi.add(r.caso);
        if ((r.tentativo || 1) === 1 && Number.isFinite(Number(r.punteggio))) { t.punti += Number(r.punteggio); t.primi++; }
        if (String(r.data) > t.ultima) t.ultima = String(r.data);
      }
      const l = vivi.map((a) => { const t = att[a.id];
        return { ...pubblicoAccount(a), seguaci: vivi.filter((x) => (x.docenti || []).includes(a.id)).length,
          ruolo: a.ruolo === 'referente' ? 'docente' : a.ruolo, avvisi: a.avvisi !== false,
          attivita: t ? { casi: t.casi.size, risposte: t.risposte, media: t.primi ? Math.round(t.punti / t.primi) : null, ultima: t.ultima } : { casi: 0, risposte: 0, media: null, ultima: '' },
          classi: classi.filter((c) => c.proprietario === a.id).length }; });
      l.sort((a, b) => a.ruolo.localeCompare(b.ruolo) || a.nome.localeCompare(b.nome, 'it'));
      return json(200, l);
    }
    if (!id && metodo === 'POST') {                                // account con codice personale (amministratori, prove) o invito per email
      const nome = pulisciTesto(dati.nome, 80);
      const ruolo = ruoliConsentiti.includes(dati.ruolo) ? dati.ruolo : 'specializzando';
      if (!nome) return json(400, { errore: 'serve il nome' });
      const email = pulisciEmail(dati.email);
      if (email && await perEmail(email)) return json(400, { errore: 'indirizzo già usato da un altro account' });
      // limite di utenti del piano del cliente (account attivi, amministratore escluso)
      if (IST.utentiMax) {
        const attivi = (await M.elencoAccount()).filter((a) => a.attivo !== false && !String(a.id).startsWith('eliminato') && a.ruolo !== 'admin').length;
        if (attivi >= IST.utentiMax) return json(400, { errore: `Limite del piano raggiunto: ${IST.utentiMax} utenti attivi. Disattiva un account non più usato o chiedi di ampliare il piano.` });
      }
      if (dati.invita === true) {
        // invito: l'account è attivo ma senza password; il link dell'email (7 giorni) serve a sceglierla
        if (!email) return json(400, { errore: 'Per l\'invito serve l\'indirizzo email.' });
        if (!cfg.inviaEmail) return json(503, { errore: 'Invio delle email non disponibile.' });
        const { t, salvato } = nuovoGettone(24 * 7);
        const acc = { id: randomBytes(6).toString('hex'), nome, ruolo, email, pw: '', hash: '', attivo: true, stato: '', creato: ora16(),
          autore: ruolo !== 'admin' && !!dati.autore, categoria: CATEGORIE[dati.categoria] ? dati.categoria : (ruolo === 'specializzando' ? 'specializzando' : ''),
          sede: pulisciTesto(dati.sede || '', 120), docenti: [], avvisi: true, invitato: ora16(), reset: { ...salvato, inviato: Date.now() } };
        await M.scriviAccount(acc);
        try { await cfg.inviaEmail(email, ...testoInvito(nome, cfg.indirizzo, `${acc.id}.${t}`, ruolo, IST.nome)); }
        catch (e) { console.error('email', e?.message || e); return json(502, { errore: 'Account creato, ma l\'email di invito non è partita: riprova con «Reinvia invito».', account: pubblicoAccount(acc) }); }
        return json(200, { account: pubblicoAccount(acc), invitato: true });
      }
      const codice = generaCodice();
      const acc = { id: randomBytes(5).toString('hex'), nome, ruolo, hash: impronta(codice), attivo: true, creato: ora16(),
        email, autore: ruolo !== 'admin' && !!dati.autore, categoria: CATEGORIE[dati.categoria] ? dati.categoria : '', docenti: [] };
      await M.scriviAccount(acc);
      return json(200, { account: pubblicoAccount(acc), codice });
    }
    if (!id || !ID_OK.test(id) || id === 'admin') return json(404, { errore: 'account non valido' });
    const acc = await M.leggiAccount(id);
    if (!acc) return json(404, { errore: 'account non trovato' });
    if (metodo === 'POST' && parti[3] === 'codice') {
      const codice = generaCodice();
      await M.scriviAccount({ ...acc, hash: impronta(codice) });
      return json(200, { account: pubblicoAccount(acc), codice });
    }
    if (metodo === 'POST' && parti[3] === 'invito') {
      if (acc.pw) return json(400, { errore: 'L\'account ha già una password: può usare «Password dimenticata».' });
      if (!acc.email || !cfg.inviaEmail) return json(400, { errore: 'Manca l\'indirizzo email.' });
      const { t, salvato } = nuovoGettone(24 * 7);
      await M.scriviAccount({ ...acc, invitato: ora16(), reset: { ...salvato, inviato: Date.now() } });
      await cfg.inviaEmail(acc.email, ...testoInvito(acc.nome, cfg.indirizzo, `${acc.id}.${t}`, acc.ruolo, IST.nome));
      return json(200, { ok: true });
    }
    // l'amministratore manda il link per scegliere una nuova password (account con email e password; valido 24 ore)
    if (metodo === 'POST' && parti[3] === 'reset') {
      if (!acc.email || !cfg.inviaEmail) return json(400, { errore: 'Manca l\'indirizzo email.' });
      if (!acc.pw) return json(400, { errore: 'L\'account non ha ancora una password: usa «Reinvia invito».' });
      if (acc.attivo === false) return json(400, { errore: 'Account disattivato: riattivalo prima.' });
      const { t, salvato } = nuovoGettone(24);
      await M.scriviAccount({ ...acc, reset: { ...salvato, inviato: Date.now() } });
      await cfg.inviaEmail(acc.email, ...testoNuovaPassword(acc.nome, cfg.indirizzo, `${acc.id}.${t}`));
      return json(200, { ok: true });
    }
    if (metodo === 'POST' && parti[3] === 'elimina') { if (M.anonimizzaRisultati) await M.anonimizzaRisultati(id); await M.eliminaAccount(id); return json(200, { ok: true }); }
    if (metodo === 'POST' && !parti[3]) {
      const nuovo = { ...acc };
      if (typeof dati.nome === 'string' && dati.nome.trim()) nuovo.nome = pulisciTesto(dati.nome, 80);
      if (ruoliConsentiti.includes(dati.ruolo)) {
        nuovo.ruolo = dati.ruolo;
      }
      // l'amministratore può togliere (e bloccare) la funzione docente a un account, o sbloccarla
      if (typeof dati.noDocente === 'boolean') { nuovo.noDocente = dati.noDocente; if (dati.noDocente && nuovo.ruolo === 'docente') nuovo.ruolo = 'specializzando'; }
      if (typeof dati.attivo === 'boolean') nuovo.attivo = dati.attivo;
      if (dati.conferma === true) { nuovo.stato = ''; nuovo.conferma = null; }   // conferma manuale dell'iscrizione
      if (typeof dati.email === 'string') {
        const email = pulisciEmail(dati.email);
        if (email && (await perEmail(email))?.id && (await perEmail(email)).id !== id) return json(400, { errore: 'indirizzo già usato da un altro account' });
        nuovo.email = email;
      }
      // 7/12: autore dei casi e revisore (pagina «Casi da rivedere», conferma della revisione) sono permessi indipendenti
      // dal ruolo: l'amministratore li dà a qualunque account (docente, specializzando, studente, tecnico…); l'amministratore li ha già di suo
      if (typeof dati.autore === 'boolean') nuovo.autore = dati.autore;
      if (typeof dati.revisore === 'boolean') nuovo.revisore = dati.revisore;
      // 14/12: membro di commissione dei concorsi (crea concorsi, entra nelle commissioni; on premise esporta i casi)
      if (typeof dati.commissione === 'boolean') nuovo.commissione = dati.commissione;
      if (typeof dati.riservato === 'boolean') nuovo.riservato = dati.riservato;
      if (typeof dati.revisoreEnte === 'string') { const e = pulisciTesto(dati.revisoreEnte, 40); if (e) nuovo.revisoreEnte = e; else delete nuovo.revisoreEnte; }
      if (Array.isArray(dati.revisoreEscludi)) nuovo.revisoreEscludi = [...new Set(dati.revisoreEscludi.filter((x) => typeof x === 'string').map((x) => pulisciTesto(x, 40)).filter(Boolean))].slice(0, 30);
      // docenti di riferimento assegnati dall'amministratore: l'iscritto riceve un avviso e può toglierli dal suo profilo
      let aggiunti = [];
      if (Array.isArray(dati.docenti)) {
        const tutti = new Map((await M.elencoAccount()).map((x) => [x.id, x]));
        nuovo.docenti = [...new Set(dati.docenti)].filter((d) => typeof d === 'string' && d !== id && eDocente(tutti.get(d))).slice(0, 10);
        aggiunti = nuovo.docenti.filter((d) => !(acc.docenti || []).includes(d)).map((d) => tutti.get(d));
        nuovo.richiesteDocenti = (acc.richiesteDocenti || []).filter((r) => !nuovo.docenti.includes(r.id));   // 17/12: assegnato dall'amministratore = richiesta accolta
      }
      await M.scriviAccount(nuovo);
      // nuova funzione (docente, autore dei casi): l'interessato riceve un'email con cosa può fare da ora
      const diventaDocente = nuovo.ruolo === 'docente' && acc.ruolo !== 'docente', diventaAutore = !!nuovo.autore && !acc.autore;
      if (nuovo.ruolo === 'admin' && acc.ruolo !== 'admin' && cfg.inviaEmail && nuovo.email && nuovo.stato !== 'attesa' && nuovo.attivo !== false) {
        const sito = IST.nome ? `la piattaforma ${IST.nome}` : 'Quiz Radiologia';
        await cfg.inviaEmail(nuovo.email, `Sei amministratore di ${IST.nome || 'Quiz Radiologia'}`, corpoEmail([`Ciao ${nuovo.nome},`,
          `sei stato reso amministratore di ${sito}.`, 'Da ora gestisci gli account (inviti, ruoli, docenti), i casi, i percorsi e le statistiche: trovi tutto nel menu «Gestione», in alto a destra, dopo l\'accesso.'],
          radice(cfg.indirizzo) + '/#/account', { pulsante: 'Apri la gestione' })).catch((e) => console.error('email', e?.message || e));
      }
      let avvisatoRuolo = false;
      if ((diventaDocente || diventaAutore) && cfg.inviaEmail && nuovo.email && nuovo.stato !== 'attesa' && nuovo.attivo !== false) {
        const sito = IST.nome ? `la piattaforma ${IST.nome}` : 'Quiz Radiologia', righe = [`Ciao ${nuovo.nome},`];
        if (diventaDocente) righe.push(`l'amministratore di ${sito} ti ha reso docente.`,
          'Da ora vedi i risultati degli iscritti che ti scelgono come docente di riferimento (o che l\'amministratore ti assegna), puoi creare classi, assegnare casi con una scadenza, comporre percorsi didattici e rivedere i referti scritti dai tuoi studenti.');
        if (diventaAutore) righe.push(diventaDocente ? 'Sei anche autore dei casi: puoi caricare nuovi casi clinici e modificare quelli esistenti.'
          : `l'amministratore di ${sito} ti ha reso autore dei casi: da ora puoi caricare nuovi casi clinici e modificare quelli esistenti.`,
          'I casi nuovi restano in bozza finché un revisore indipendente non li controlla; le immagini devono essere anonime.');
        righe.push('Le nuove funzioni sono nel menu «Gestione», in alto a destra, dopo l\'accesso.');
        await cfg.inviaEmail(nuovo.email, diventaAutore && !diventaDocente ? `Sei autore dei casi su ${IST.nome || 'Quiz Radiologia'}` : `Sei docente su ${IST.nome || 'Quiz Radiologia'}`,
          corpoEmail(righe, radice(cfg.indirizzo) + (diventaAutore && !diventaDocente ? '/#/gestione-casi' : '/#/classi'), { pulsante: 'Apri la piattaforma', ...(diventaDocente ? { piede: PIEDE_DOCENTE } : {}) }))
          .then(() => { avvisatoRuolo = true; }).catch((e) => console.error('email', e?.message || e));
      }
      if (aggiunti.length && cfg.inviaEmail) {
        const elenco = aggiunti.map((d) => d.nome).join(', ');
        if (nuovo.email && nuovo.stato !== 'attesa') await cfg.inviaEmail(nuovo.email, `Nuovo docente di riferimento su Quiz Radiologia`, corpoEmail([`Ciao ${nuovo.nome},`,
          `l'amministratore di Quiz Radiologia ti ha assegnato come ${aggiunti.length === 1 ? 'docente' : 'docenti'} di riferimento: ${elenco}.`,
          `${aggiunti.length === 1 ? 'Questo docente vede' : 'Questi docenti vedono'} i tuoi risultati e ${aggiunti.length === 1 ? 'può' : 'possono'} assegnarti dei casi.`,
          'Se non sei d\'accordo puoi toglierli in qualsiasi momento dal tuo profilo.'], radice(cfg.indirizzo) + '/#/profilo', { pulsante: 'Apri il profilo' })).catch((e) => console.error('email', e?.message || e));
        for (const d of aggiunti) {
          if (!d.email || d.avvisi === false) continue;
          await cfg.inviaEmail(d.email, `${nuovo.nome} è tra i tuoi studenti`, corpoEmail([`Ciao ${d.nome},`,
            `l'amministratore ti ha assegnato ${nuovo.nome} come studente: da ora vedi i suoi risultati e puoi assegnargli dei casi.`],
          radice(cfg.indirizzo) + '/#/analisi/persone', { pulsante: 'Apri i tuoi studenti', piede: PIEDE_DOCENTE })).catch((e) => console.error('email', e?.message || e));
        }
      }
      return json(200, { account: pubblicoAccount(nuovo), avvisati: aggiunti.length, avvisatoRuolo });
    }
    return json(404, { errore: 'percorso non valido' });
  }

  // ---------------- 17/12/2026: richieste di seguire un docente (scelto dall'elenco nel profilo)
  // GET /api/richieste-docenti: il docente vede chi chiede di seguirlo, l'amministratore tutte le richieste.
  // POST /api/richieste-docenti { account, docente, azione: 'ammetti' | 'rifiuta' }
  if (parti[1] === 'richieste-docenti') {
    if (!docente) return json(403, { errore: 'solo docenti' });
    const tutti = await M.elencoAccount(), per = new Map(tutti.map((a) => [a.id, a]));
    if (metodo === 'GET') {
      const l = [];
      for (const a of tutti) for (const r of a.richiesteDocenti || []) {
        if (a.attivo === false || !eDocente(per.get(r.id)) || (!admin && r.id !== io.id)) continue;
        l.push({ account: a.id, nome: a.nome, categoria: a.categoria || '', anno: a.anno || '', sede: a.sede || '', docente: r.id, nomeDocente: per.get(r.id).nome, data: r.data || '' });
      }
      return json(200, l.sort((x, y) => String(y.data).localeCompare(String(x.data))));
    }
    if (metodo !== 'POST') return json(404, { errore: 'percorso non valido' });
    const a = per.get(String(dati.account || '')), did = String(dati.docente || '');
    if (!a || !(a.richiesteDocenti || []).some((r) => r.id === did)) return json(404, { errore: 'Richiesta non trovata: forse è già stata gestita o ritirata.' });
    if (!admin && did !== io.id) return json(403, { errore: 'Puoi decidere solo sulle richieste che riguardano te.' });
    const resto = (a.richiesteDocenti || []).filter((r) => r.id !== did);
    if (dati.azione === 'ammetti') {
      const docenti = [...new Set([...(a.docenti || []), did])].slice(0, 10);
      await M.scriviAccount({ ...a, docenti, richiesteDocenti: resto });
      const d = per.get(did);
      if (cfg.inviaEmail && a.email && a.avvisi !== false) {
        cfg.inviaEmail(a.email, `${d.nome} è il tuo docente su Quiz Radiologia`, corpoEmail([`Ciao ${a.nome},`,
          `${admin && did !== io.id ? 'L\'amministratore ha accolto' : `${d.nome} ha accolto`} la tua richiesta: ${d.nome} è ora tra i tuoi docenti di riferimento, vede i tuoi risultati e può assegnarti dei casi.`,
          'Puoi toglierlo in qualsiasi momento dal tuo profilo.'], radice(cfg.indirizzo) + '/#/profilo', { pulsante: 'Apri il profilo' })).catch((e) => console.error('email', e?.message || e));
      }
      return json(200, { ok: true });
    }
    if (dati.azione === 'rifiuta') { await M.scriviAccount({ ...a, richiesteDocenti: resto }); return json(200, { ok: true }); }
    return json(400, { errore: 'azione non valida' });
  }
  // ---------------- classi e compiti con scadenza
  // Classe: { id, nome, proprietario, membri: [id account], compiti: [{ id, titolo, casi: [id caso], scadenza: 'AAAA-MM-GG' }] }
  // Il docente compone le classi solo con chi lo ha scelto come riferimento; se l'iscritto toglie il docente, la classe sparisce per lui.
  if (parti[1] === 'classi') {
    if (!M.elencoClassi) return json(501, { errore: 'classi non disponibili' });
    const cid = parti[2];
    if (metodo === 'GET' && !cid) {
      const tutte = await M.elencoClassi();
      const mie = tutte.filter((c) => (c.membri || []).includes(io.id) && segue(io, c));
      const righeMie = (await M.risultati()).filter((r) => r.account === io.id);
      const daStudente = mie.map((c) => ({ id: c.id, nome: c.nome, compiti: (c.compiti || []).map((k) => ({ ...k, stato: statoCompito(k, righeMie) })) }));
      if (!docente) return json(200, daStudente);
      // stato di ogni membro per ogni compito: casi svolti (prima della scadenza / dopo) e punteggio medio
      const righe = await risultatiAmbito(), acc = Object.fromEntries((await M.elencoAccount()).map((a) => [a.id, a]));
      const membriValidi = (c) => (c.membri || []).filter((m) => admin || segue(acc[m], c));
      const gestite = tutte.filter(classeMia).map(({ invitati, tolti, ...c }) => ({ ...c, gestita: true, invitati: (invitati || []).length, membri: membriValidi(c).map((m) => ({ id: m, nome: acc[m]?.nome || '(account eliminato)' })),
        richieste: (c.richieste || []).filter((r) => acc[r.id] && acc[r.id].attivo !== false).map((r) => ({ id: r.id, data: r.data, nome: acc[r.id].nome, categoria: acc[r.id].categoria || '' })),
        compiti: (c.compiti || []).map((k) => ({ ...k, stato: membriValidi(c).map((m) => statoCompito(k, righe.filter((r) => r.account === m))) })) }));
      // un docente può essere anche iscritto alle classi di un altro docente
      return json(200, [...gestite, ...daStudente.filter((c) => !gestite.some((x) => x.id === c.id))]);
    }
    // 6/12/2026: link della classe. Il docente condivide #/classe/<codice>: chi lo apre vede la classe e il docente
    // (GET /api/classi/entra/<codice>) e con POST entra da solo: diventa membro e il docente si aggiunge ai suoi
    // riferimenti (al più 10), come se lo avesse scelto dal profilo. Codice di 8 caratteri (40 bit), un ritardo a ogni
    // codice sbagliato; il docente può crearne uno nuovo o disattivarlo (POST /api/classi/<id>/codice).
    if (cid === 'entra') {
      const cod = String(parti[3] || dati.codice || '').trim().toUpperCase();
      const c = CODICE_CLASSE.test(cod) ? (await M.elencoClassi()).find((x) => x.codice === cod) : null;
      const doc = c?.proprietario ? (await M.elencoAccount()).find((a) => a.id === c.proprietario) : null;
      if (!c || (c.proprietario && !eDocente(doc))) { await ritardo(400); return json(404, { errore: 'Link della classe non valido o disattivato: chiedi al docente il link aggiornato.' }); }
      const dentro = (c.membri || []).includes(io.id) && segue(io, c);
      // 17/12/2026: con «il docente ammette chi entra» chi apre il link manda una richiesta; chi è stato invitato per email
      // (impronta dell'indirizzo in c.invitati) entra subito; chi è stato tolto dalla classe può solo chiedere di rientrare
      const invitato = !!io.email && (c.invitati || []).includes(improntaEmail(io.email));
      const daAmmettere = (!!c.approvazione && !invitato) || ((c.tolti || []).includes(io.id) && !invitato);
      const inAttesa = !dentro && (c.richieste || []).some((r) => r.id === io.id);
      const info = { id: c.id, nome: c.nome, docente: doc?.nome || '', compiti: (c.compiti || []).length, dentro, inAttesa, approvazione: daAmmettere, tua: admin || c.proprietario === io.id };
      if (metodo === 'GET') return json(200, info);
      if (metodo !== 'POST') return json(404, { errore: 'percorso non valido' });
      if (info.tua) return json(400, { errore: admin ? 'L\'amministratore gestisce le classi da Classi e compiti.' : 'È una tua classe: gli studenti entrano con questo link.' });
      if (dentro) return json(200, info);
      const giaMembro = (c.membri || []).includes(io.id);
      if (!giaMembro && (c.membri || []).length >= 300) return json(400, { errore: 'La classe è al completo (300 studenti): scrivi al docente.' });
      if (daAmmettere && !giaMembro) {
        if (inAttesa) return json(200, info);
        const ora = (await M.elencoClassi()).find((x) => x.id === c.id) || c;
        if ((ora.richieste || []).length >= 300) return json(400, { errore: 'Troppe richieste in attesa per questa classe: scrivi al docente.' });
        await M.scriviClasse({ ...ora, richieste: [...(ora.richieste || []).filter((r) => r.id !== io.id), { id: io.id, data: ora16() }], aggiornato: ora16() });
        if (cfg.inviaEmail && doc?.email && doc.avvisi !== false) {
          cfg.inviaEmail(doc.email, `${io.nome} chiede di entrare nella classe «${c.nome}»`, corpoEmail([`Ciao ${doc.nome},`,
            `${io.nome} ha aperto il link della classe «${c.nome}» e chiede di entrare.`,
            'Nella pagina delle classi puoi ammetterlo o rifiutare la richiesta.'],
          radice(cfg.indirizzo) + '/#/classi', { pulsante: 'Apri le classi', piede: PIEDE_DOCENTE })).catch((e) => console.error('email', e?.message || e));
        }
        return json(200, { ...info, inAttesa: true });
      }
      if (c.proprietario && !(io.docenti || []).includes(c.proprietario)) {
        if ((io.docenti || []).length >= 10) return json(400, { errore: 'Hai già 10 docenti di riferimento: togline uno dal profilo e riprova.' });
        await M.scriviAccount({ ...io, docenti: [...(io.docenti || []), c.proprietario] });
      }
      if (!giaMembro) {
        const ora = (await M.elencoClassi()).find((x) => x.id === c.id) || c;      // riletta: altri possono essere entrati nel frattempo
        await M.scriviClasse({ ...ora, membri: [...new Set([...(ora.membri || []), io.id])], richieste: (ora.richieste || []).filter((r) => r.id !== io.id),
          tolti: (ora.tolti || []).filter((x) => x !== io.id), aggiornato: ora16() });
      }
      if (cfg.inviaEmail && doc?.email && doc.avvisi !== false) {
        cfg.inviaEmail(doc.email, `${io.nome} è entrato nella classe «${c.nome}»`, corpoEmail([`Ciao ${doc.nome},`,
          `${io.nome} è entrato nella classe «${c.nome}» con il link che hai condiviso e ti ha aggiunto ai suoi docenti di riferimento.`,
          'Vede i compiti della classe e tu vedi i suoi risultati. Se non lo conosci, toglilo dalla classe con «Modifica»; se il link è finito in mani sbagliate, creane uno nuovo.'],
        radice(cfg.indirizzo) + '/#/classi', { pulsante: 'Apri le classi', piede: PIEDE_DOCENTE })).catch((e) => console.error('email', e?.message || e));
      }
      return json(200, { ...info, dentro: true });
    }
    if (!docente) return json(403, { errore: 'solo docenti' });
    const prima = cid ? (await M.elencoClassi()).find((c) => c.id === cid) : null;
    if (prima && !classeMia(prima)) return json(404, { errore: 'classe non trovata' });
    if (metodo === 'POST' && cid && parti[3] === 'elimina') { await M.eliminaClasse(cid); return json(200, { ok: true }); }
    // 17/12/2026: il docente decide chi sta nella classe. «approvazione»: chi apre il link chiede e il docente ammette;
    // «ammetti» / «rifiuta» una richiesta; «togli» uno studente (può rientrare solo se il docente lo ammette di nuovo)
    if (metodo === 'POST' && prima && parti[3] === 'approvazione') {
      await M.scriviClasse({ ...prima, approvazione: !!dati.attiva, aggiornato: ora16() }); return json(200, { approvazione: !!dati.attiva });
    }
    if (metodo === 'POST' && prima && ['ammetti', 'rifiuta', 'togli'].includes(parti[3])) {
      const chi = String(dati.account || ''); if (!ID_OK.test(chi)) return json(400, { errore: 'studente non valido' });
      const ora = (await M.elencoClassi()).find((x) => x.id === prima.id) || prima;
      const senza = (l) => (l || []).filter((r) => (r.id || r) !== chi);
      if (parti[3] === 'rifiuta') { await M.scriviClasse({ ...ora, richieste: senza(ora.richieste), aggiornato: ora16() }); return json(200, { ok: true }); }
      if (parti[3] === 'togli') {
        await M.scriviClasse({ ...ora, membri: senza(ora.membri), richieste: senza(ora.richieste), tolti: [...new Set([...(ora.tolti || []), chi])].slice(-500), aggiornato: ora16() });
        return json(200, { ok: true });
      }
      const a = (await M.elencoAccount()).find((x) => x.id === chi);
      if (!a || a.attivo === false) return json(404, { errore: 'account non trovato' });
      if (!(ora.richieste || []).some((r) => r.id === chi)) return json(400, { errore: 'Nessuna richiesta di questo studente: forse è già stata gestita.' });
      if ((ora.membri || []).length >= 300) return json(400, { errore: 'La classe è al completo (300 studenti).' });
      if (ora.proprietario && !(a.docenti || []).includes(ora.proprietario)) {
        if ((a.docenti || []).length >= 10) return json(400, { errore: `${a.nome} ha già 10 docenti di riferimento: deve toglierne uno dal suo profilo prima di entrare.` });
        await M.scriviAccount({ ...a, docenti: [...(a.docenti || []), ora.proprietario] });
      }
      await M.scriviClasse({ ...ora, membri: [...new Set([...(ora.membri || []), chi])], richieste: senza(ora.richieste), tolti: (ora.tolti || []).filter((x) => x !== chi), aggiornato: ora16() });
      if (cfg.inviaEmail && a.email && a.avvisi !== false) {
        cfg.inviaEmail(a.email, `Sei nella classe «${ora.nome}»`, corpoEmail([`Ciao ${a.nome},`,
          `${io.nome} ti ha ammesso nella classe «${ora.nome}»: vedi i compiti della classe e il docente vede i tuoi risultati.`,
          'Se non sei d\'accordo puoi togliere il docente in qualsiasi momento dal tuo profilo.'], radice(cfg.indirizzo) + '/#/', { pulsante: 'Apri Quiz Radiologia' }))
          .catch((e) => console.error('email', e?.message || e));
      }
      return json(200, { ok: true });
    }
    // 17/12/2026: inviti per email. Il docente scrive uno o più indirizzi: ognuno riceve il link della classe (creato se
    // manca). Gli indirizzi non si salvano: resta solo l'impronta (SHA-256), per far entrare subito
    // l'invitato anche quando la classe chiede l'approvazione. Al più 30 indirizzi per volta e 100 al giorno per docente;
    // lo stesso indirizzo riceve al più un invito al giorno per classe.
    if (metodo === 'POST' && prima && parti[3] === 'invita') {
      if (!cfg.inviaEmail) return json(503, { errore: 'In questa installazione l\'invio delle email non è attivo: condividi il link della classe.' });
      const indirizzi = [...new Set(String(dati.email || '').split(/[\s,;]+/).map(pulisciEmail).filter(Boolean))];
      if (!indirizzi.length) return json(400, { errore: 'Scrivi almeno un indirizzo email valido.' });
      if (indirizzi.length > 30) return json(400, { errore: 'Al più 30 indirizzi per volta.' });
      const oggi = ora16().slice(0, 10), fatti = io.invitiGiorno?.d === oggi ? io.invitiGiorno.n || 0 : 0;
      if (fatti + indirizzi.length > 100) return json(429, { errore: `Oggi puoi mandare ancora ${Math.max(0, 100 - fatti)} inviti (al più 100 al giorno).` });
      let ora = (await M.elencoClassi()).find((x) => x.id === prima.id) || prima;
      if (!ora.codice) ora = { ...ora, codice: nuovoCodiceClasse(), codiceSpento: false };
      const link = `${radice(cfg.indirizzo)}/#/classe/${ora.codice}`, sito = istanzaDi(cfg).nome || 'Quiz Radiologia';
      let inviati = 0; const giaOggi = [];
      for (const e of indirizzi) {
        const imp = improntaEmail(e);
        if (M.usaUnaVolta && !(await M.usaUnaVolta(`invito#${ora.id}#${imp}#${oggi}`))) { giaOggi.push(e); continue; }
        try {
          await cfg.inviaEmail(e, `${io.nome} ti invita nella classe «${ora.nome}» su ${sito}`, corpoEmail([
            `${io.nome} ti invita nella classe «${ora.nome}» su ${sito}, la piattaforma gratuita di casi radiologici anonimi per la formazione.`,
            'Apri il link: se non hai ancora un account puoi iscriverti gratis, poi entri nella classe. Il docente vedrà i tuoi risultati nei casi della classe.'],
          link, { pulsante: 'Entra nella classe', piede: `Ricevi questo messaggio perché ${io.nome} ha scritto il tuo indirizzo per invitarti. Se non lo conosci, ignoralo: senza il tuo consenso non succede nulla e l'indirizzo non viene conservato.` }));
          inviati++; ora = { ...ora, invitati: [...new Set([...(ora.invitati || []), imp])].slice(-1000) };
        } catch (err) { console.error('email', err?.message || err); }
      }
      await M.scriviClasse({ ...ora, aggiornato: ora16() });
      if (inviati) await M.scriviAccount({ ...io, invitiGiorno: { d: oggi, n: fatti + inviati } });
      return json(200, { inviati, giaOggi: giaOggi.length, codice: ora.codice });
    }
    if (metodo === 'POST' && prima && parti[3] === 'codice') {         // link della classe: nuovo (il vecchio smette di funzionare) o disattivato
      const spento = dati.azione === 'spegni';
      const classe = { ...prima, codice: spento ? '' : nuovoCodiceClasse(), codiceSpento: spento, aggiornato: ora16() };
      await M.scriviClasse(classe); return json(200, { codice: classe.codice });
    }
    if (metodo === 'POST') {
      const id = cid && ID_OK.test(cid) ? cid : randomBytes(5).toString('hex');
      const mieiAccount = new Map((await accountAmbito()).filter((a) => a.id !== io.id).map((a) => [a.id, a]));
      const data = (d) => (/^\d{4}-\d{2}-\d{2}$/.test(d || '') ? d : '');
      const classe = { id, nome: pulisciTesto(dati.nome, 80) || 'Classe', proprietario: prima ? prima.proprietario || '' : (admin ? '' : io.id),
        codice: prima ? (prima.codice || (prima.codiceSpento ? '' : nuovoCodiceClasse())) : nuovoCodiceClasse(), codiceSpento: !!prima?.codiceSpento,
        approvazione: dati.approvazione === undefined ? !!prima?.approvazione : !!dati.approvazione,   // 17/12: il docente ammette chi entra con il link
        richieste: prima?.richieste || [], invitati: prima?.invitati || [], tolti: prima?.tolti || [],
        membri: (Array.isArray(dati.membri) ? dati.membri : []).filter((m) => ID_OK.test(m) && mieiAccount.has(m)).slice(0, 300),
        compiti: (Array.isArray(dati.compiti) ? dati.compiti : []).slice(0, 100).map((k) => ({
          id: ID_OK.test(k.id || '') ? k.id : randomBytes(4).toString('hex'), titolo: pulisciTesto(k.titolo, 120) || 'Compito',
          casi: (Array.isArray(k.casi) ? k.casi : []).filter((x) => ID_OK.test(x)).slice(0, 200), scadenza: data(k.scadenza) })),
        aggiornato: ora16() };
      await M.scriviClasse(classe);
      // avvisi per email: compiti nuovi a tutti i membri, compiti già esistenti solo ai membri appena aggiunti
      let avvisati = 0;
      if (dati.avvisa !== false && cfg.inviaEmail) {
        const vecchi = new Map((prima?.compiti || []).map((k) => [k.id, k])), giaMembri = new Set(prima?.membri || []);
        const casi = new Map((await M.elencoCasi()).map((c) => [c.id, c.titolo || c.id]));
        for (const m of classe.membri) {
          const a = mieiAccount.get(m);
          if (!a?.email || a.attivo === false || a.avvisi === false) continue;
          const nuovi = classe.compiti.filter((k) => !vecchi.has(k.id) || !giaMembri.has(m));
          if (!nuovi.length) continue;
          try { await cfg.inviaEmail(a.email, ...testoAssegnazione(a, classe, nuovi, casi, cfg.indirizzo, io.nome)); avvisati++; }
          catch (e) { console.error('email', e?.message || e); }
        }
      }
      return json(200, { ...classe, avvisati });
    }
    return json(404, { errore: 'percorso non valido' });
  }
  // ---------------- notifiche della campanella (5/12): l'amministratore scrive a tutti, ai docenti, agli iscritti, a una
  // classe o a persone scelte; un docente a chi lo ha scelto come riferimento, a una sua classe o ad alcuni di loro.
  // Chi riceve le vede nella campanella 🔔; letto/non letto è nell'account (notificheLette). Restano 180 giorni.
  if (parti[1] === 'notifiche') {
    if (!M.elencoNotifiche || !M.scriviNotifica) return json(501, { errore: 'notifiche non disponibili' });
    const ruoloDocente = (a) => a?.ruolo === 'docente' || a?.ruolo === 'referente';
    const perMe = (n) => n.da?.id !== io.id && (n.a === 'tutti' || (n.a === 'docenti' && ruoloDocente(io)) || (n.a === 'iscritti' && !ruoloDocente(io) && !admin)
      || (Array.isArray(n.destinatari) && n.destinatari.includes(io.id)));
    const lette = new Set(Array.isArray(io.notificheLette) ? io.notificheLette : []);
    const ogni = (await M.elencoNotifiche()).sort((x, y) => String(y.data).localeCompare(String(x.data)));
    const tutte = ogni.filter((n) => !n.scartata);   // 30/12: le proposte scartate restano solo per non riproporle
    // 30/12: «Da mandare»: testi pronti per sfide, lezioni, esami e novità; partono solo se li manda chi scrive
    if (parti[2] === 'proposte' && parti.length === 3 && metodo === 'GET') {
      if (!docente) return json(403, { errore: 'solo docenti e amministratore' });
      const gestite = new Set(ogni.filter((n) => n.chiave && n.da?.id === io.id).map((n) => n.chiave));
      const [casi, sfide] = await Promise.all([AZIENDA ? [] : M.elencoCasi(), !admin && M.elencoSfide ? M.elencoSfide() : []]);
      return json(200, { proposte: proposteAvvisi({ admin, io, casi, sfide, stagione: AZIENDA ? null : stagioneDi(), oggi: giornoItalia(), gestite }),
        // le novità del sito stanno in novita.json, che legge il browser: qui solo quelle già mandate o scartate
        novita: admin && !AZIENDA, novitaGestite: [...gestite].filter((k) => k.startsWith('novita:')) });
    }
    if (parti[2] === 'scarta' && parti.length === 3 && metodo === 'POST') {
      if (!docente) return json(403, { errore: 'solo docenti e amministratore' });
      const chiave = String(dati?.chiave || ''); if (!CHIAVE_AVVISO.test(chiave)) return json(400, { errore: 'proposta non valida' });
      if (!ogni.some((n) => n.chiave === chiave && n.da?.id === io.id)) {
        const adesso = ora16();
        await M.scriviNotifica({ id: adesso.replace(/\D/g, '') + '-' + randomBytes(3).toString('hex'), data: adesso, titolo: '', testo: '', da: { id: io.id, nome: '' }, a: 'nessuno', scartata: true, chiave });
      }
      return json(200, { ok: true });
    }
    if (metodo === 'GET' && parti.length === 2) {
      const mie = tutte.filter(perMe).slice(0, 50).map((n) => ({ id: n.id, data: n.data, titolo: n.titolo, testo: n.testo, link: n.link || '', da: n.da?.nome || '', letta: lette.has(n.id) }));
      const out = { elenco: mie, nonLette: mie.filter((n) => !n.letta).length };
      if (docente) {
        // inviate: le proprie (l'amministratore le vede tutte), con quanti le hanno ricevute e lette
        const acc = await M.elencoAccount(), attivi = acc.filter((a) => a.attivo !== false && a.stato !== 'attesa');
        const riceve = (n) => attivi.filter((a) => a.id !== n.da?.id && (n.a === 'tutti' || (n.a === 'docenti' && ruoloDocente(a)) || (n.a === 'iscritti' && !ruoloDocente(a)) || (n.destinatari || []).includes(a.id)));
        out.inviate = tutte.filter((n) => admin || n.da?.id === io.id).slice(0, 50).map((n) => { const r = riceve(n);
          return { id: n.id, data: n.data, titolo: n.titolo, testo: n.testo, link: n.link || '', da: n.da?.nome || '', a: n.a, classe: n.classe || '', destinatari: r.length,
            lette: r.filter((a) => (a.notificheLette || []).includes(n.id)).length, email: n.email || 0, push: n.push || 0 }; });
      }
      return json(200, out);
    }
    if (metodo === 'POST' && parti[2] === 'letto' && parti.length === 3) {
      if (io.id === 'admin') return json(200, { ok: true, nonLette: 0 });
      const visibili = tutte.filter(perMe), esistono = new Set(tutte.map((n) => n.id));
      const nuove = dati?.tutte ? visibili.map((n) => n.id) : (Array.isArray(dati?.ids) ? dati.ids.filter((x) => typeof x === 'string' && esistono.has(x)) : []);
      const l = [...new Set([...nuove, ...lette])].filter((x) => esistono.has(x)).slice(0, 300);
      await M.scriviAccount({ ...io, notificheLette: l });
      return json(200, { ok: true, nonLette: visibili.slice(0, 50).filter((n) => !l.includes(n.id)).length });
    }
    // notifiche push sul dispositivo (anche a sito chiuso): la chiave pubblica VAPID e le iscrizioni dei browser dell'account
    if (parti[2] === 'push') {
      if (metodo === 'GET' && parti.length === 3) return json(200, { chiave: cfg.push?.pubblica || '', dispositivi: (io.push || []).length, spenti: io.pushSpenti || [] });
      if (!cfg.push?.pubblica) return json(501, { errore: 'notifiche push non configurate' });
      if (io.id === 'admin') return json(400, { errore: 'Per ricevere le notifiche sul dispositivo serve un account personale.' });
      if (metodo === 'POST' && parti.length === 3) {
        const x = dati?.iscrizione;
        if (!iscrizioneValida(x, cfg.pushPermessi || [])) return json(400, { errore: 'iscrizione del browser non valida' });
        const nuova = { endpoint: String(x.endpoint), keys: { p256dh: String(x.keys.p256dh), auth: String(x.keys.auth) }, dal: ora16(), browser: String(req.headers?.['user-agent'] || '').slice(0, 120) };
        const l = [nuova, ...(io.push || []).filter((s) => s.endpoint !== nuova.endpoint)].slice(0, 5);   // al più 5 dispositivi
        await M.scriviAccount({ ...io, push: l }); return json(200, { ok: true, dispositivi: l.length });
      }
      if (metodo === 'POST' && parti[3] === 'tipi' && parti.length === 4) {   // 30/12: quali avvisi ricevere sul telefono
        if (!Array.isArray(dati?.spenti)) return json(400, { errore: 'scelta non valida' });
        const spenti = TIPI_PUSH.filter((t) => dati.spenti.includes(t));
        await M.scriviAccount({ ...io, pushSpenti: spenti }); return json(200, { ok: true, spenti });
      }
      if (metodo === 'POST' && parti[3] === 'togli' && parti.length === 4) {
        const l = (io.push || []).filter((s) => s.endpoint !== String(dati?.endpoint || ''));
        await M.scriviAccount({ ...io, push: l }); return json(200, { ok: true, dispositivi: l.length });
      }
      return json(404, { errore: 'percorso non valido' });
    }
    if (!docente) return json(403, { errore: 'solo docenti e amministratore' });
    if (metodo === 'POST' && parti.length === 4 && parti[3] === 'elimina') {
      const n = tutte.find((x) => x.id === parti[2]);
      if (!n || !(admin || n.da?.id === io.id)) return json(404, { errore: 'notifica non trovata' });
      await M.eliminaNotifica(n.id); return json(200, { ok: true });
    }
    if (metodo === 'POST' && parti.length === 2) {
      const titolo = pulisciTesto(dati?.titolo, 120);
      // il testo tiene gli a capo (si mostra sempre come testo, mai come HTML)
      const testo = String(dati?.testo ?? '').replace(/\r\n?/g, '\n').replace(/[\u0000-\u0009\u000b-\u001f]/g, ' ').replace(/[ \t]+\n/g, '\n').replace(/\n{3,}/g, '\n\n').trim().slice(0, 2000);
      if (titolo.length < 2) return json(400, { errore: 'Scrivi il titolo della notifica.' });
      // collegamento facoltativo: solo pagine del sito (#/… o /…), mai indirizzi esterni
      const link = String(dati?.link || '').trim();
      if (link && !/^(#\/|\/(?!\/))[A-Za-z0-9\/#?=&._~%-]{0,200}$/.test(link)) return json(400, { errore: 'Il collegamento deve essere una pagina del sito (comincia con #/ o con /).' });
      const chiave = dati?.chiave ? String(dati.chiave) : ''; if (chiave && !CHIAVE_AVVISO.test(chiave)) return json(400, { errore: 'proposta non valida' });
      if (chiave && tutte.some((n) => n.chiave === chiave && n.da?.id === io.id)) return json(409, { errore: 'Questa notifica è già stata mandata.' });
      const oggi = ora16().slice(0, 10), diOggi = tutte.filter((n) => n.da?.id === io.id && String(n.data).slice(0, 10) === oggi).length;
      if (diOggi >= (admin ? 50 : 20)) return json(429, { errore: `Oggi hai già mandato ${diOggi} notifiche: riprova domani.` });
      const tipo = String(dati?.a || '');
      let a = '', destinatari = null, classe = '';
      if (admin && ['tutti', 'docenti', 'iscritti'].includes(tipo)) a = tipo;
      else if (tipo === 'miei' && !admin) { a = 'persone'; destinatari = (await accountAmbito()).filter((x) => x.id !== io.id && x.attivo !== false).map((x) => x.id); }
      else if (tipo === 'classe') {
        const c = M.elencoClassi ? (await M.elencoClassi()).find((x) => x.id === dati?.classe) : null;
        if (!c || !classeMia(c)) return json(404, { errore: 'classe non trovata' });
        const acc = Object.fromEntries((await M.elencoAccount()).map((x) => [x.id, x]));
        a = 'persone'; classe = c.nome || ''; destinatari = (c.membri || []).filter((m) => acc[m] && (admin || segue(acc[m], c)));
      } else if (tipo === 'persone') {
        const ok = new Set((admin ? await M.elencoAccount() : await accountAmbito()).filter((x) => x.id !== io.id && x.stato !== 'attesa').map((x) => x.id));
        a = 'persone'; destinatari = (Array.isArray(dati?.persone) ? dati.persone : []).filter((x) => ok.has(x));
      } else return json(400, { errore: 'Scegli a chi mandare la notifica.' });
      if (destinatari && !destinatari.length) return json(400, { errore: 'Nessun destinatario: la classe o l\'elenco sono vuoti.' });
      const adesso = ora16();
      const n = { id: adesso.replace(/\D/g, '') + '-' + randomBytes(3).toString('hex'), data: adesso, titolo, testo, ...(link ? { link } : {}), ...(chiave ? { chiave } : {}),
        da: { id: io.id, nome: admin ? 'Amministratore' : io.nome || 'Docente' }, a, ...(destinatari ? { destinatari: [...new Set(destinatari)].slice(0, 2000) } : {}), ...(classe ? { classe } : {}) };
      // anche per email, se chiesto: solo a chi accetta gli avvisi, al più 300 persone per notifica
      let email = 0;
      if (dati?.email && cfg.inviaEmail) {
        const acc = (await M.elencoAccount()).filter((x) => x.id !== io.id && x.email && x.attivo !== false && x.stato !== 'attesa' && x.avvisi !== false
          && (a === 'tutti' || (a === 'docenti' && ruoloDocente(x)) || (a === 'iscritti' && !ruoloDocente(x)) || (n.destinatari || []).includes(x.id)));
        if (acc.length > 300) return json(400, { errore: `Per email si scrive al più a 300 persone (qui sono ${acc.length}): togli la spunta «anche per email».` });
        const vai = radice(cfg.indirizzo) + '/' + (link.startsWith('#') ? link : link ? link.replace(/^\//, '') : '#/notifiche');
        for (const x of acc) {
          try { await cfg.inviaEmail(x.email, titolo, corpoEmail([`Ciao ${x.nome},`, `${n.da.nome} ti ha mandato una notifica in Quiz Radiologia:`, '', `«${titolo}»`, ...(testo ? ['', testo] : [])], vai,
            { pulsante: 'Apri Quiz Radiologia', piede: 'Ricevi questo messaggio perché sei iscritto a Quiz Radiologia. Puoi togliere gli avvisi per email dal tuo profilo.' })); email++; }
          catch (e) { console.error('email notifica', e?.message || e); }
        }
        n.email = email;
      }
      // push sui dispositivi di chi l'ha chiesto: titolo, inizio del testo e pagina da aprire (cifrati, RFC 8291)
      let push = 0;
      if (cfg.push?.pubblica && cfg.push?.privata) {
        const ricevono = (await M.elencoAccount()).filter((x) => x.id !== io.id && (x.push || []).length && x.attivo !== false && x.stato !== 'attesa' && vuolePush(x, n)
          && (a === 'tutti' || (a === 'docenti' && ruoloDocente(x)) || (a === 'iscritti' && !ruoloDocente(x)) || (n.destinatari || []).includes(x.id)));
        const lista = ricevono.flatMap((x) => x.push.map((s) => ({ ...s, account: x.id }))).slice(0, 1000);
        if (lista.length) {
          const r = await mandaTutti(lista, { titolo, testo: testo.slice(0, 180), link: link || '#/notifiche', id: n.id, da: n.da.nome }, cfg.push).catch(() => ({ ok: 0, scadute: [] }));
          push = r.ok;
          // iscrizioni scadute (browser disinstallato, permesso tolto): via dall'account
          for (const x of ricevono) { const via = x.push.filter((s) => r.scadute.includes(s.endpoint)); if (via.length) await M.scriviAccount({ ...x, push: x.push.filter((s) => !via.includes(s)) }).catch(() => {}); }
        }
        n.push = push;
      }
      await M.scriviNotifica(n);
      return json(200, { ok: true, id: n.id, email, push });
    }
    return json(404, { errore: 'percorso non valido' });
  }
  // chi ha scelto questo docente come riferimento (per comporre le classi): nome, categoria e sede
  if (parti[1] === 'specializzandi' && metodo === 'GET') {
    if (!docente) return json(403, { errore: 'solo docenti' });
    return json(200, (await accountAmbito()).filter((a) => a.attivo !== false && a.id !== io.id && a.ruolo !== 'admin')
      .map((a) => ({ id: a.id, nome: a.nome, email: !!a.email && a.avvisi !== false, categoria: CATEGORIE[a.categoria] || '', sede: a.sede || '', anno: a.anno || '' }))
      .sort((a, b) => a.nome.localeCompare(b.nome, 'it')));
  }

  // ---------------- dati per il cruscotto di analisi (docenti)
  if (parti[1] === 'analisi' && parti.length === 2 && metodo === 'GET') {
    if (!docente) return json(403, { errore: 'solo docenti' });
    const [righe, casi] = await Promise.all([risultatiAmbito(), M.elencoCasi()]);
    righe.sort((a, b) => String(a.data).localeCompare(String(b.data)));
    return json(200, {
      casi: casi.map((c) => ({ id: c.id, titolo: c.titolo || c.id, distretto: c.distretto || '', modalita: c.modalita || '',
        visibile: visibile(c), ...(c.sezioni?.length ? { sezioni: c.sezioni.map((z) => z.nome) } : {}),
        opzioni: (c.opzioni || []).map((o, i) => ({ testo: o.testo, tipo: tipoOpzione(c.opzioni, i), ...(Number.isInteger(o.sezione) ? { sezione: o.sezione } : {}) })) })),
      risultati: righe,
    });
  }

  // ---------------- revisione del referto da parte del docente: voto e commento, visibili allo studente
  if (parti[1] === 'referti' && parti[2] === 'revisione' && metodo === 'POST') {
    if (!docente) return json(403, { errore: 'solo docenti' });
    const idR = String(dati?.id || '');
    if (!/^[0-9T:.\-Z]+#[0-9a-f]{8}$/.test(idR)) return json(400, { errore: 'risposta non valida' });
    let riga = (await risultatiAmbito()).find((r) => r.id === idR);
    if (!riga && M.elencoClassi) {
      // doppia lettura nelle classi: il docente rivede anche i referti di chi è iscritto alle sue classi
      const membri = new Set((await M.elencoClassi()).filter(classeMia).flatMap((c) => c.membri || []));
      riga = (await M.risultati()).find((r) => r.id === idR && membri.has(r.account));
    }
    if (!riga) return json(404, { errore: 'risposta non trovata' });
    const voto = dati.voto === null || dati.voto === '' || dati.voto === undefined ? null : Math.round(Number(dati.voto));
    if (voto !== null && !(voto >= 0 && voto <= 100)) return json(400, { errore: 'il voto va da 0 a 100' });
    const commento = String(dati.commento || '').trim().slice(0, 2000);
    // frecce con nota e misure disegnate dal docente sulle immagini del caso (doppia lettura)
    const pto = (q) => (q && Number.isFinite(+q.x) && Number.isFinite(+q.y) ? { x: Math.round(+q.x * 10) / 10, y: Math.round(+q.y * 10) / 10 } : null);
    const annotazioni = (Array.isArray(dati.annotazioni) ? dati.annotazioni : []).slice(0, 40).map((m) => ({
      k: String(m?.k || ''), tipo: ['nota', 'linea'].includes(m?.tipo) ? m.tipo : null, a: pto(m?.a), b: pto(m?.b), testo: pulisciTesto(m?.testo || '', 160) }))
      .filter((m) => /^\d{1,3}:\d{1,5}$/.test(m.k) && m.tipo && m.a && m.b);
    const prima = riga.dettagli?.revisione || {};
    const ann = Array.isArray(dati.annotazioni) ? annotazioni : (prima.annotazioni || []);
    // turno di guardia: discrepanza tra il referto e la lettura del docente (maggiore = cambia la gestione del paziente)
    const discrepanza = dati.discrepanza === undefined ? (prima.discrepanza || null) : (DISCREPANZE.includes(dati.discrepanza) ? dati.discrepanza : null);
    const revisione = voto === null && !commento && !ann.length && !discrepanza ? null
      : { voto, commento, docente: io.nome, data: ora16(), ...(ann.length ? { annotazioni: ann } : {}), ...(discrepanza ? { discrepanza } : {}) };
    await M.revisionaRisultato(idR, revisione);
    cacheStat = null;
    return json(200, { ok: true, revisione });
  }

  // ---------------- risultati (docenti)
  if (parti[1] === 'risultati' && metodo === 'GET') {
    if (!docente) return json(403, { errore: 'solo docenti' });
    const righe = await risultatiAmbito();
    const catDi = Object.fromEntries((await M.elencoAccount()).map((a) => [a.id, CATEGORIE[a.categoria] || '']));
    righe.sort((a, b) => String(a.data).localeCompare(String(b.data)));
    const confTesto = (r) => (r.opzioni || []).filter((o) => o.s).map((o) => `${o.t}: ${o.conf || '-'}`).join(' | ');
    const csv = ['data_ora;nome;categoria;caso;tentativo;punteggio_%;risposta_perfetta;scelte;sicurezza;tempo_s;tempo_attivo_s;mpr;mip;misure;roi;angoli;confronto_fasi;profili;sottrazione;annotazioni;immagini_chiave;referto_libero;referto_confronto_auto_%;voto_docente;commento_docente',
      ...righe.map((r) => [r.data, r.nome, catDi[r.account] || '', r.caso, r.tentativo || '', r.punteggio, r.perfetta ? 'si' : 'no', r.scelte, confTesto(r),
        '', '', r.dettagli?.mpr ? 'si' : '', r.dettagli?.mip ? 'si' : '', r.dettagli?.misure ?? '',
        r.dettagli?.roi ?? '', r.dettagli?.angoli ?? '', r.dettagli?.confronto ? 'si' : '',
        r.dettagli?.profili ?? '', r.dettagli?.sottrazione ? 'si' : '', r.dettagli?.note ?? '',
        (r.dettagli?.chiavi || []).map((k) => `${k.d ? '«' + k.d + '» ' : ''}${k.s} img ${k.i}${k.n?.length ? ' (' + k.n.join('; ') + ')' : ''}`).join(' | '), r.dettagli?.referto || '',
        r.dettagli?.valutazione?.punteggio ?? '', r.dettagli?.revisione?.voto ?? '', r.dettagli?.revisione?.commento || '']
        .map(csvCampo).join(';'))].join('\n');
    return { stato: 200, headers: { 'content-type': 'text/csv; charset=utf-8', 'content-disposition': 'attachment; filename="risultati-quiz.csv"', 'cache-control': 'no-store' }, corpo: '﻿' + csv };
  }

  // ---------------- congressi (6/12): il relatore crea e guida le sessioni
  if (parti[1] === 'congressi') { const r = await gestisciCongressi({ parti, metodo, dati, query: req.query, io, M, json, valuta, visibile, pubblico: false }); if (r) return r; }
  // ---------------- concorsi (14/12): la commissione prepara, avvia, corregge, apre le buste e pubblica la graduatoria
  if (parti[1] === 'concorsi' && !ospite) { const r = await gestisciConcorsi({ parti, metodo, dati, req, io, admin, M: MR, json, cfg, H: H_CONC, pubblico: false }); if (r) return r; }
  if (parti[1] === 'formazione' && !ospite) { const r = await gestisciFormazione({ parti, metodo, query: req.query, admin, docente, M, json }); if (r) return r; }
  // ---------------- casi su disco (14/12): esportazione (solo casi degli autori) e importazione, anche nei concorsi
  if (!ospite && ((parti[1] === 'casi' && parti[3] === 'esporta') || parti[1] === 'importa')) { const r = await gestisciPacchetti({ parti, metodo, dati, io, admin, autore, M: MR, json, cfg, H: H_CONC }); if (r) return r; }
  // ---------------- sfide tra amici (vedi punteggiSfida)
  // ---------------- 6/12/2026 doppia lettura dello screening mammografico
  if (parti[1] === 'doppia' && M.leggiSfida) {
    if (admin) return json(403, { errore: 'La doppia lettura si fa con un account personale, non con quello dell\'amministratore.' });
    const c = parti[2] ? String(parti[2]).toUpperCase() : '', azione = parti[3] || '';
    const casiScr = async () => (await M.elencoCasi()).filter((x) => x.screening?.classe && visibile(x));
    if (!c && metodo === 'GET') {
      const mie = new Set(Array.isArray(io.sfide) ? io.sfide : []);
      const l = (await M.elencoSfide()).filter((s) => s.doppia && (s.creatore === io.id || mie.has(s.codice))).sort((a, b) => String(b.creata).localeCompare(String(a.creata))).slice(0, 30);
      const righe = await M.risultati(), cp = Object.fromEntries((await M.elencoCasi()).map((x) => [x.id, x]));
      return json(200, await Promise.all(l.map(async (s) => { const st = statoDoppia(s, await M.partecipantiSfida(s.codice), righe, cp, io.id);
        return { codice: s.codice, creata: s.creata, n: st.n, lettori: st.lettori, finiti: st.finiti, consensoFatto: st.consensoFatto }; })));
    }
    if (!c && metodo === 'POST') {
      const tutti = await casiScr(), n = Math.round(+dati.n), minuti = [2, 3, 5].includes(+dati.minuti) ? +dati.minuti : 3;
      if (!(n >= DOPPIA_MIN && n <= Math.min(DOPPIA_MAX, tutti.length))) return json(400, { errore: `Scegli da ${DOPPIA_MIN} a ${Math.min(DOPPIA_MAX, tutti.length)} esami.` });
      const elenco = await M.elencoSfide(), adesso = ora16();
      if (elenco.filter((s) => s.creatore === io.id && String(s.creata) > piuMinuti(adesso, -1440)).length >= SFIDE_AL_GIORNO) return json(429, { errore: `Puoi creare al massimo ${SFIDE_AL_GIORNO} sessioni al giorno.` });
      const casi = tutti.map((x) => [randomBytes(4).readUInt32LE(0), x.id]).sort((a, b) => a[0] - b[0]).slice(0, n).map((x) => x[1]);
      let codice = codiceSfida(); while (elenco.some((s) => s.codice === codice)) codice = codiceSfida();
      const s = { codice, titolo: 'Doppia lettura dello screening', casi, creatore: io.id, creata: adesso, scadenza: piuGiorni(giornoItalia(), 30), chiusa: false, doppia: { minuti, consenso: {}, inviti: 0 } };
      await M.scriviSfida(s);
      await M.scriviPartecipante(codice, { account: io.id, nome: pulisciTesto(io.nome || String(io.email || '').split('@')[0], 40), classifica: false, dal: adesso });
      const l = Array.isArray(io.sfide) ? io.sfide : []; await M.scriviAccount({ ...io, sfide: [...l, codice].slice(-200) });
      await conta('_doppia');
      return json(200, { codice, link: radice(cfg.indirizzo) + '/#/screening/' + codice });
    }
    if (!CODICE_SFIDA.test(c)) return json(404, { errore: 'Sessione non trovata: controlla il link.' });
    const s = await M.leggiSfida(c);
    if (!s?.doppia) return json(404, { errore: 'Sessione non trovata: controlla il link.' });
    const part = await M.partecipantiSfida(c), mio = part.find((p) => p.account === io.id), nLettori = part.filter((p) => p.ruolo !== 'arbitro').length;
    const arb = part.find((p) => p.ruolo === 'arbitro');
    const stato = async () => statoDoppia(s, part, await M.risultati(), Object.fromEntries((await M.elencoCasi()).map((x) => [x.id, x])), io.id);
    if (metodo === 'GET' && !azione) {
      const st = await stato(), cr = mio ? null : await M.leggiAccount(s.creatore).catch(() => null);
      return json(200, { ...st, link: radice(cfg.indirizzo) + '/#/screening/' + c, linkArbitro: radice(cfg.indirizzo) + '/#/screening/' + c + '?arbitro=1',
        ...(mio ? {} : { invitoDa: cr?.nome || '', posto: nLettori < 2, postoArbitro: nLettori === 2 && !arb }) });
    }
    if (metodo === 'POST' && azione === 'partecipa') {
      if (!mio) {
        const comeArbitro = dati.ruolo === 'arbitro';
        if (comeArbitro && (nLettori < 2 || arb)) return json(400, { errore: arb ? 'C\'è già un terzo lettore.' : 'Il terzo lettore entra quando ci sono i due lettori.' });
        if (!comeArbitro && nLettori >= 2) return json(400, { errore: 'La doppia lettura ha già due lettori.' });
        const p = { account: io.id, nome: pulisciTesto(io.nome || String(io.email || '').split('@')[0], 40), classifica: false, dal: ora16(), ...(comeArbitro ? { ruolo: 'arbitro' } : {}) };
        await M.scriviPartecipante(c, p); part.push(p);
        const l = Array.isArray(io.sfide) ? io.sfide : []; if (!l.includes(c)) await M.scriviAccount({ ...io, sfide: [...l, c].slice(-200) });
      }
      return json(200, await stato());
    }
    if (!mio) return json(403, { errore: 'Non partecipi a questa doppia lettura.' });
    if (metodo === 'POST' && azione === 'invita') {
      const perArbitro = dati.ruolo === 'arbitro';
      if (mio.ruolo === 'arbitro') return json(403, { errore: 'Il terzo lettore non invita altri.' });
      if (perArbitro ? !!arb || nLettori < 2 : nLettori >= 2) return json(400, { errore: perArbitro ? (arb ? 'C\'è già un terzo lettore.' : 'Prima serve il secondo lettore.') : 'Ci sono già due lettori.' });
      if ((s.doppia.inviti || 0) >= DOPPIA_INVITI) return json(429, { errore: 'Troppi inviti per questa sessione: manda il link al collega.' });
      const email = pulisciEmail(dati.email); if (!email) return json(400, { errore: 'Indirizzo email non valido.' });
      const a = await perEmail(email);
      // solo colleghi già iscritti (niente email a sconosciuti); la risposta non distingue chi non è iscritto da chi è disattivato
      if (!a || a.attivo === false || a.stato === 'attesa' || a.id === io.id) return json(400, { errore: 'Nessun collega iscritto con questo indirizzo: mandagli il link, potrà iscriversi e poi aprirlo.' });
      await M.scriviSfida({ ...s, doppia: { ...s.doppia, inviti: (s.doppia.inviti || 0) + 1 } });
      if (cfg.inviaEmail) await cfg.inviaEmail(a.email, perArbitro ? `${mio.nome} ti chiede di fare da terzo lettore (arbitrato) in uno screening` : `${mio.nome} ti invita a una doppia lettura di screening`,
        corpoEmail(perArbitro ? [`Ciao ${a.nome || ''},`, `${mio.nome} ti chiede di fare da terzo lettore su ${IST.nome || 'Quiz Radiologia'}: due lettori hanno letto le stesse mammografie di screening e su alcune non sono d'accordo.`,
          'Vedi le due letture e le immagini degli esami discordanti e decidi tu: richiamo (positivo) o nuovo invito al prossimo round (negativo). Alla fine vedete tutti l\'esito confermato.']
          : [`Ciao ${a.nome || ''},`, `${mio.nome} ti invita a leggere con lui o lei ${s.casi.length} mammografie di screening su ${IST.nome || 'Quiz Radiologia'}, come secondo lettore indipendente.`,
          'Leggete gli stessi esami ognuno per conto suo, senza vedere le risposte dell\'altro; alla fine confrontate le letture: sui casi discordanti trovate il consenso oppure chiedete l\'arbitrato di un terzo lettore. Poi vedete l\'esito confermato e i vostri indicatori (sensibilità, specificità, tasso di richiamo).'],
        radice(cfg.indirizzo) + '/#/screening/' + c + (perArbitro ? '?arbitro=1' : ''), { pulsante: perArbitro ? 'Apri l\'arbitrato' : 'Apri la doppia lettura' })).catch((e) => console.error('email', e?.message || e));
      return json(200, { ok: true });
    }
    if (metodo === 'POST' && azione === 'consenso') {
      const st = await stato();
      if (!st.finiti) return json(400, { errore: 'Il consenso si decide quando tutti e due avete letto tutti gli esami.' });
      const caso = st.casi.find((x) => x.id === dati.caso);
      if (!caso || caso.concordi) return json(400, { errore: 'Il consenso serve solo per gli esami discordanti.' });
      const sonoArb = mio.ruolo === 'arbitro', prec = (s.doppia.consenso || {})[caso.id];
      let v;
      if (dati.arbitrato === true && !sonoArb) {            // un lettore manda il caso al terzo lettore
        if (prec?.tipo === 'arbitrato') return json(400, { errore: 'Il terzo lettore ha già deciso questo esame.' });
        v = { arbitrato: true, chiesto: mio.nome, data: ora16() };
      } else {
        if (!['positivo', 'negativo'].includes(dati.esito)) return json(400, { errore: 'Esito: positivo o negativo.' });
        if (sonoArb && !prec?.arbitrato) return json(400, { errore: 'Questo esame non è stato mandato all\'arbitrato.' });
        if (!sonoArb && prec?.arbitrato) return json(400, { errore: 'L\'esame è all\'arbitrato: decide il terzo lettore.' });
        v = { esito: dati.esito, mammella: pulisciTesto(dati.mammella, 40), nota: pulisciTesto(dati.nota, 300), da: mio.nome, data: ora16(), tipo: sonoArb ? 'arbitrato' : 'consenso', ...(sonoArb ? { arbitrato: true } : {}) };
      }
      const fresco = await M.leggiSfida(c);
      await M.scriviSfida({ ...fresco, doppia: { ...fresco.doppia, consenso: { ...(fresco.doppia.consenso || {}), [caso.id]: v } } });
      s.doppia = { ...fresco.doppia, consenso: { ...(fresco.doppia.consenso || {}), [caso.id]: v } };
      return json(200, await stato());
    }
    return json(404, { errore: 'percorso non valido' });
  }
  if (parti[1] === 'sfide' && M.leggiSfida) {
    if (admin) return json(403, { errore: 'Le sfide si giocano con un account personale, non con quello dell\'amministratore.' });
    const c = parti[2] ? String(parti[2]).toUpperCase() : '';
    const visibili = async () => new Map((await M.elencoCasi()).filter((x) => visibile(x) || (io?.riservato && x.riservato)).map((x) => [x.id, x]));
    const vivi = async (l) => { const ids = new Set((await M.elencoAccount()).map((a) => a.id)); return l.filter((p) => ids.has(p.account)); };   // account cancellati: fuori
    // elenco: le mie sfide (create o accettate)
    if (!c && metodo === 'GET') {
      const mie = new Set(Array.isArray(io.sfide) ? io.sfide : []);
      const tutte = (await M.elencoSfide()).filter((s) => !s.doppia && (s.creatore === io.id || mie.has(s.codice))).sort((a, b) => String(b.creata).localeCompare(String(a.creata)));
      const righe = (await M.risultati()).filter((r) => r.account === io.id);
      return json(200, await Promise.all(tutte.slice(0, 100).map(async (s) => {
        const part = await vivi(await M.partecipantiSfida(s.codice)), mio = part.find((p) => p.account === io.id);
        const pm = mio ? punteggiSfida(s, [mio], righe)[0] : null;
        return { codice: s.codice, titolo: s.titolo, n: s.casi.length, creata: s.creata, fine: fineSfida(s), aperta: sfidaAperta(s), creatore: s.creatore === io.id, ...(s.esame ? { esame: s.esame, apre: s.apre || '' } : {}),
          partecipanti: part.length, ...(pm ? { mio: { fatti: pm.fatti, media: pm.media, finito: pm.finito } } : {}) };
      })));
    }
    // esami preparati dai miei docenti di riferimento (aperti o che apriranno)
    if (c === 'DOCENTI' && metodo === 'GET') {
      const doc = new Set(Array.isArray(io.docenti) ? io.docenti : []), adesso = ora16();
      const l = (await M.elencoSfide()).filter((s) => s.esame && doc.has(s.creatore) && !s.chiusa && adesso < fineSfida(s));
      const righe = (await M.risultati()).filter((r) => r.account === io.id);
      return json(200, await Promise.all(l.map(async (s) => {
        const d = await M.leggiAccount(s.creatore).catch(() => null), mio = (await M.partecipantiSfida(s.codice)).find((p) => p.account === io.id);
        const pm = mio ? punteggiSfida(s, [mio], righe)[0] : null;
        return { codice: s.codice, titolo: s.titolo, n: s.casi.length, minuti: s.esame.minuti, apre: s.apre || '', fine: fineSfida(s), aperta: sfidaAperta(s), docente: d?.nome || '',
          ...(pm ? { mio: { fatti: pm.fatti, media: pm.media, dal: mio.dal } } : {}) };
      })));
    }
    // nuova sfida
    if (!c && metodo === 'POST') {
      const esame = dati.esame === true;
      if (esame && !docente) return json(403, { errore: 'Solo i docenti preparano gli esami.' });
      // 17/12/2026 sfida lampo: 5 casi a caso con il reperto da trovare, si gioca in «Trova il reperto», 7 giorni
      const lampo = dati.lampo === true && !esame;
      if (lampo) { dati = { ...dati, titolo: pulisciTesto(dati.titolo, 80).length >= 3 ? dati.titolo : '⚡ Sfida lampo: trova il reperto', durata: 7, unita: 'giorni' }; }
      const titolo = pulisciTesto(dati.titolo, 80);
      if (titolo.length < 3) return json(400, { errore: 'Dai un titolo alla sfida (almeno 3 caratteri).' });
      const vis = await visibili();
      if (!AZIENDA) for (const x of await chiusiPerSfida(M, io, [...vis.values()])) vis.delete(x);
      let casi = lampo ? [...vis.values()].filter((x) => localizzabile(x) && x.modalita !== 'Vetrini' && !x.screening && !x.riservato).sort(() => Math.random() - 0.5).slice(0, 5).map((x) => x.id)
        : [...new Set((Array.isArray(dati.casi) ? dati.casi : []).filter((x) => typeof x === 'string' && ID_OK.test(x) && vis.has(x)))];
      // dal caso appena risolto («Sfida un amico su questo caso»): basta un caso
      if (!lampo && !esame && dati.daCaso === true && !casi.length && io?.riservato && Array.isArray(dati.casi) && ID_OK.test(String(dati.casi[0] || ''))) {
        const cs = await M.leggiCaso(String(dati.casi[0])).catch(() => null); if (cs?.riservato) casi = [cs.id || String(dati.casi[0])]; }
      const minimo = esame ? ESAME_DOC_MIN : dati.daCaso === true || lampo ? 1 : SFIDA_MIN, massimo = esame ? ESAME_DOC_MAX : SFIDA_MAX;
      if (casi.length < minimo || casi.length > massimo) return json(400, { errore: minimo === 1 ? 'Caso non disponibile per una sfida.' : `Scegli da ${minimo} a ${massimo} casi.` });
      const oggi = giornoItalia(), scadenza = /^\d{4}-\d{2}-\d{2}$/.test(dati.scadenza || '') ? dati.scadenza : '';
      const minEsame = esame ? Math.round(+dati.minuti) : 0, apre = esame && /^\d{4}-\d{2}-\d{2}$/.test(dati.apre || '') ? dati.apre : '';
      if (esame && !(minEsame >= 5 && minEsame <= 240)) return json(400, { errore: 'Il tempo della prova va da 5 a 240 minuti.' });
      if (apre && (apre < oggi || apre > piuGiorni(oggi, SFIDA_GIORNI) || (scadenza && scadenza < apre))) return json(400, { errore: 'La data di apertura va da oggi alla data di chiusura.' });
      if (scadenza && (scadenza < oggi || scadenza > piuGiorni(oggi, SFIDA_GIORNI))) return json(400, { errore: `La scadenza va da oggi a ${SFIDA_GIORNI} giorni.` });
      const conDurata = dati.durata != null && dati.durata !== '', minuti = conDurata ? minutiDurata(dati.durata, dati.unita) : null;
      if (conDurata && !minuti) return json(400, { errore: `La durata va da 1 ora a ${SFIDA_GIORNI} giorni.` });
      const tutte = await M.elencoSfide(), adesso = ora16();
      if (tutte.filter((s) => s.creatore === io.id && String(s.creata) > piuMinuti(adesso, -1440)).length >= SFIDE_AL_GIORNO) return json(429, { errore: `Puoi creare al massimo ${SFIDE_AL_GIORNO} sfide al giorno.` });
      let codice = codiceSfida(); while (tutte.some((s) => s.codice === codice)) codice = codiceSfida();
      const s = { codice, titolo, casi, creatore: io.id, creata: adesso, scadenza: minuti ? '' : scadenza, ...(minuti ? { fine: piuMinuti(adesso, minuti) } : {}), chiusa: false,
        ...(esame ? { esame: { minuti: minEsame }, ...(apre && apre > oggi ? { apre: inizioGiornoItalia(apre) } : {}) } : {}), ...(lampo ? { modo: 'reperto', lampo: true } : {}) };
      await M.scriviSfida(s);
      await conta(esame ? '_esame_docente' : '_sfida');
      return json(200, { codice, titolo, n: casi.length, fine: fineSfida(s), link: radice(cfg.indirizzo) + '/s/' + codice });
    }
    if (!CODICE_SFIDA.test(c)) return json(404, { errore: 'Sfida non trovata: controlla il link.' });
    const s = await M.leggiSfida(c);
    if (!s || s.doppia) return json(404, { errore: 'Sfida non trovata: controlla il link.' });
    const part = await vivi(await M.partecipantiSfida(c)), mio = part.find((p) => p.account === io.id), aperta = sfidaAperta(s);
    const azione = parti[3] || '';
    if (metodo === 'GET' && !azione) {
      const vis = await visibili(), righe = await M.risultati(), pt = punteggiSfida(s, part, righe), io2 = pt.find((p) => p.account === io.id);
      const esDoc = s.esame ? { esame: s.esame, apre: s.apre || '', ...(s.creatore === io.id ? { risultati: pt.map((p) => ({ nome: p.nome || 'senza nome', dal: p.dal, fatti: p.fatti, media: p.media, finito: p.finito, casi: p.casi })) } : {}) } : {};
      return json(200, { codice: c, titolo: s.titolo, aperta, chiusa: !!s.chiusa, fine: fineSfida(s), creata: s.creata, creatore: s.creatore === io.id, link: radice(cfg.indirizzo) + '/s/' + c, ...esDoc, ...(s.modo ? { modo: s.modo, lampo: !!s.lampo } : {}),
        casi: s.casi.filter((x) => vis.has(x)).map((x) => ({ id: x, titolo: vis.get(x).titolo || x, modalita: vis.get(x).modalita || '', distretto: vis.get(x).distretto || '' })),
        partecipanti: part.length,
        io: mio ? { nome: mio.nome, classifica: !!mio.classifica, dal: mio.dal, fatti: io2.fatti, media: io2.media, tempo: io2.tempo, finito: io2.finito, casi: io2.casi } : null,
        // classifica: solo chi ha scelto di entrarci; nome scelto, casi svolti, punteggio medio, tempo (mai le risposte)
        classifica: s.esame ? [] : pt.filter((p) => p.classifica).map((p) => ({ nome: p.nome, fatti: p.fatti, media: p.media, ...(p.account === io.id ? { io: true } : {}) })) });
    }
    if (metodo === 'POST' && azione === 'partecipa') {
      if (s.esame && mio) return json(200, { ok: true, nome: mio.nome, classifica: false, dal: mio.dal });   // la prova è già iniziata: il tempo non riparte
      const nome = s.esame ? pulisciTesto(io.nome || String(io.email || '').split('@')[0], 40) : pulisciTesto(dati.nome, 40), classifica = !s.esame && dati.classifica === true;
      if (classifica && nome.length < 2) return json(400, { errore: 'Scrivi il nome da mostrare in classifica (anche uno pseudonimo).' });
      if (!mio && !aperta) return json(400, { errore: 'La sfida è chiusa: non si possono più aggiungere partecipanti.' });
      if (!mio && part.length >= SFIDA_PARTECIPANTI) return json(400, { errore: 'La sfida ha raggiunto il numero massimo di partecipanti.' });
      const p = { account: io.id, nome, classifica, dal: mio?.dal || ora16() };
      await M.scriviPartecipante(c, p);
      if (!mio) { const l = Array.isArray(io.sfide) ? io.sfide : []; if (!l.includes(c)) await M.scriviAccount({ ...io, sfide: [...l, c].slice(-200) }); }
      return json(200, { ok: true, nome, classifica, dal: p.dal });
    }
    if (metodo === 'POST' && azione === 'lascia') {
      if (mio) await M.eliminaPartecipante(c, io.id);
      const l = Array.isArray(io.sfide) ? io.sfide : [];
      if (l.includes(c)) await M.scriviAccount({ ...io, sfide: l.filter((x) => x !== c) });
      return json(200, { ok: true });
    }
    if (metodo === 'POST' && azione === 'chiudi') {
      if (s.creatore !== io.id) return json(403, { errore: 'Solo chi ha creato la sfida può chiuderla.' });
      await M.scriviSfida({ ...s, chiusa: true });
      return json(200, { ok: true });
    }
    return json(404, { errore: 'percorso non valido' });
  }

  // ---------------- segnalazioni: elenco, stato e nota interna, eliminazione (solo amministratore)
  if (parti[1] === 'segnalazioni' && parti.length === 2 && metodo === 'GET') {
    if (!admin) return json(403, { errore: 'solo l\'amministratore' });
    const l = M.elencoSegnalazioni ? (await M.elencoSegnalazioni()).sort((a, b) => String(b.data).localeCompare(String(a.data))) : [];
    const chi = new Map();
    for (const id of new Set(l.map((s) => s.account).filter((x) => x && x !== 'admin'))) {
      const a = await M.leggiAccount(id).catch(() => null);
      chi.set(id, a ? { nome: a.nome || '', email: a.email || '', ruolo: a.ruolo || '' } : { nome: 'account cancellato' });
    }
    return json(200, l.map((s) => ({ ...s, ...(s.account ? { chi: s.account === 'admin' ? { nome: 'Amministratore' } : chi.get(s.account) } : {}) })));
  }
  if (parti[1] === 'segnalazioni' && parti.length === 4 && metodo === 'POST') {
    if (!admin) return json(403, { errore: 'solo l\'amministratore' });
    const s = /^[0-9]{12}-[0-9a-f]{6}$/.test(parti[2]) ? (await M.elencoSegnalazioni()).find((x) => x.id === parti[2]) : null;
    if (!s) return json(404, { errore: 'segnalazione non trovata' });
    if (parti[3] === 'elimina') { await M.eliminaSegnalazione(s.id); return json(200, { ok: true }); }
    if (parti[3] === 'stato') {
      const stato = ['nuova', 'letta', 'risolta'].includes(dati?.stato) ? dati.stato : s.stato;
      const n = { ...s, stato, nota: pulisciTesto(dati?.nota, 1000), aggiornata: ora16() };
      if (!n.nota) delete n.nota;
      await M.scriviSegnalazione(n); return json(200, { ok: true, stato });
    }
    return json(404, { errore: 'percorso non valido' });
  }

  // ---------------- revisione dei casi (27/11): il revisore (account qualunque scelto dall'amministratore, 7/12) vede i casi da
  // rivedere (scritti da Claude o con dubbi aperti nella nota) e conferma o chiede correzioni; tutto resta nel caso
  const revisore = admin || !!io.revisore;
  if (parti[1] === 'revisione' && parti[2] === 'casi' && parti.length === 3 && metodo === 'GET') {
    if (!revisore) return json(403, { errore: 'solo il revisore dei casi' });
    return json(200, cruscottoRevisione((await M.elencoCasi()).filter((c) => !fuoriAmbito(io, c)), M.risultati ? await statistiche(M) : {}));
  }

  // avviso ai revisori per email, subito (solo amministratore), con nota facoltativa
  if (parti[1] === 'revisione' && parti[2] === 'avvisa' && parti.length === 3 && metodo === 'POST') {
    if (!admin) return json(403, { errore: 'solo l\'amministratore' });
    return json(200, await avvisoRevisori(cfg, new Date(), { forza: true, nota: String(dati?.nota || '') }));
  }

  // ---------------- 26/12/2026: casi commentati e spazio degli autori (commentati.mjs)
  if (parti[1] === 'commentati' && parti.length === 2 && metodo === 'GET') return json(200, await elencoCommentati(M));
  if (parti[1] === 'spazio' && parti.length === 2 && metodo === 'GET') {   // il proprio
    const x = (await spazioPerAutore(M, io.id))[io.id] || { byte: 0, casi: 0 };
    return json(200, { ...x, limite: limiteDi(io), soglia: SOGLIA_AVVISO });
  }
  if (parti[1] === 'spazio' && parti[2] === 'autori' && parti.length === 3 && metodo === 'GET') {   // dashboard dell'amministratore
    if (!admin) return json(403, { errore: 'solo amministratori' });
    const [per, acc] = await Promise.all([spazioPerAutore(M), M.elencoAccount()]), nomi = new Map(acc.map((a) => [a.id, a])), limite = AZIENDA ? null : LIMITE;
    return json(200, { limite, soglia: SOGLIA_AVVISO, ...(AZIENDA ? {} : { totale: SPAZIO_TOTALE }), autori: Object.entries(per).map(([id, x]) => ({ id, nome: nomi.get(id)?.nome || 'Account cancellato', ...x,
      ...(limite ? { perc: Math.round(1000 * x.byte / limite) / 10 } : {}) })).sort((x, y) => y.byte - x.byte) });
  }
  // ---------------- casi
  if (parti[1] !== 'casi') return json(404, { errore: 'non trovato' });
  if (parti.length === 2 && metodo === 'GET') {
    // ?indice=1: elenco leggero per la pagina iniziale (niente controlli, conteggi di opzioni e sezioni, proposte)
    const indice = req.query?.indice === '1';
    // 26/12: i casi commentati solo dove si gestiscono (?commentati=1: gestione, revisione, numero del caso nuovo), mai negli elenchi per scegliere
    const conComm = autore && req.query?.commentati === '1';
    const tuttiC = await M.elencoCasi(), chiusi = AZIENDA ? new Set() : await chiusiPerSfida(M, io, tuttiC);
    const casi = tuttiC.filter((c) => (autore || visibile(c)) && (conComm || !c.commentato) && !chiusi.has(c.id));
    const st = M.risultati ? await statistiche(M) : {};
    return json(200, casi.map((c) => {
      const s = st[c.id];
      // difficoltà mostrata: quella calcolata dalle risposte quando ce ne sono abbastanza, altrimenti quella del docente
      return { id: c.id, titolo: c.titolo || c.id, distretto: c.distretto || '', difficolta: s?.livello || c.difficolta || '', modalita: c.modalita || '', quesito: c.quesito || '',
        ...((p) => (p ? { paz: p } : {}))(pazienteDalTesto(c.anamnesi)),   // 29/12: età e sesso del caso, per la lista di lavoro
        ...(s?.livello ? { difficoltaAuto: true, media: s.media, risposte: s.n } : {}), ...(localizzabile(c) ? { localizza: true } : {}),
        ...(c.mancato ? { mancato: true } : {}), ...(c.acquisizione ? { acquisizione: true } : {}), ...(c.esito_clinico ? { esitoNoto: true } : {}),
        // origine delle immagini: casi del Polime (predefinito) o da archivi pubblici (es. TCIA), tenuti separati nell'elenco
        ...(c.fonte?.archivio ? { origine: /TCIA|Cancer Imaging Archive/i.test(c.fonte.archivio) ? 'TCIA' : 'Archivio pubblico' } : {}),
        ...(c.area ? { area: c.area } : {}),
        ...(c.scheda_vetrino ? { schedaVetrino: c.scheda_vetrino } : {}),   // 1.323 pagina «Vetrini»
        ...(c.screening ? { screening: c.screening.livello === 2 ? 2 : true } : {}),   // 6/12/2026 pagina «Screening»: solo il segno, mai l'esito (2 = secondo livello)
        ...(c.livelli && Object.keys(c.livelli).length ? { livelli: Object.keys(c.livelli) } : {}),   // 6/12 domande per profilo
        ...(autore ? { visibile: visibile(c) || commentatoPubblico(c), ...(c.commentato ? { commentato: true } : {}), difficoltaDocente: c.difficolta || '', ...(s ? { media: s.media, risposte: s.n } : {}),
          ...(indice ? {} : { aggiornato: c.aggiornato || '', eliminabile: admin || chiHaCaricato(c) === io.id, controlli: controlliCaso(c), nOpzioni: (c.opzioni || []).length, nSezioni: (c.sezioni || []).length,
            ...(c.proposta ? { proposta: { stato: c.proposta.stato, nome: c.proposta.nome, data: c.proposta.data } } : {}),
            // 7/12: «I miei casi»: caricati dall'autore (registro dei caricamenti) o proposti da lui
            ...((c.anonimato?.registro || []).some((v) => v.da === io.id && (v.azione === 'caricamento' || v.azione === 'aggiunta')) || c.proposta?.da === io.id ? { mio: true } : {}) }) } : {}) };
    }));
  }
  const id = parti[2];
  if (!ID_OK.test(id) || casoConcorso(id)) return json(404, { errore: 'caso non valido' });   // 14/12: i casi dei concorsi solo da /api/concorsi
  const azione = parti[3] || '';
  const caso = await M.leggiCaso(id);

  // nuovo caso: URL firmati per caricare le immagini già anonimizzate nel browser
  // proposta di un iscritto (non autore): codice «prop-…» nuovo, al massimo 5 proposte in attesa per persona
  const proposta = !autore && dati.proposta === true && ID_PROPOSTA.test(id);
  if (proposta && metodo === 'POST' && (azione === 'caricamento' || azione === '')) {
    if (caso) return json(409, { errore: 'codice già usato' });
    const mie = (await M.elencoCasi()).filter((c) => c.proposta?.da === io.id && c.proposta.stato === 'in attesa');
    if (mie.length >= (eEsperto(io) ? 50 : 5)) return json(429, { errore: 'Hai già 5 proposte in attesa: aspetta che un docente le controlli.' });
  }
  if (metodo === 'POST' && azione === 'caricamento') {
    if (!autore && !proposta) return json(403, { errore: 'solo autori dei casi' });
    if (proposta && dati.aggiunta === true) return json(403, { errore: 'solo autori dei casi' });
    // aggiunta di immagini a un caso esistente: solo file di serie nuove (serie.json lo scrive il server)
    const aggiunta = dati.aggiunta === true;
    if (caso && !aggiunta) return json(409, { errore: `Il caso ${id} esiste già: scegli un altro codice.` });
    if (!caso && aggiunta) return json(404, { errore: 'caso non trovato' });
    const files = Array.isArray(dati.files) ? dati.files : [], extraCaricamento = {};
    if (aggiunta && files.some((f) => f === 'serie.json')) return json(400, { errore: 'serie.json non si carica in aggiunta' });
    if (aggiunta) {                                                // mai sovrascrivere immagini già nel caso
      const esistenti = new Set(((M.leggiSerie ? await M.leggiSerie(id) : null) || []).flatMap((x) => x.files || []));
      if (files.some((f) => esistenti.has(f))) return json(409, { errore: 'alcuni file esistono già nel caso' });
    }
    if (!files.length || files.length > 300) return json(400, { errore: 'da 1 a 300 file per richiesta' });
    const urls = {};
    for (const f of files) {
      if (typeof f !== 'string' || !percorsoOk(f)) return json(400, { errore: `percorso non valido: ${String(f).slice(0, 80)}` });
      if (fileVetrino(f) && (!autore || !aggiunta)) return json(403, { errore: 'i vetrini si aggiungono solo a un caso esistente, dagli autori' });
      urls[f] = cfg.firmaCaricamento(`casi/${id}/${f}`);
    }
    // 14/12/2026: chi carica (autore, scuola, iscritto che propone) accetta le condizioni e dichiara la titolarità dei dati:
    // le immagini sono messe a disposizione della comunità, gratis e solo per la didattica. Senza la spunta niente URL.
    { const l = await spazioLibero(io); if (l != null && l <= 0) return json(413, { errore: testoLimite(LIMITE) }); if (l != null) extraCaricamento.libero = l; }
    if (dati.condizioni !== true) return json(400, { errore: 'Per caricare accetta le condizioni e dichiara di avere la titolarità dei dati (casella sopra il pulsante).' });
    // «comprimi»: il browser manda i DICOM già compressi (gzip, Content-Encoding): S3 li conserva così e chi li apre riceve il file identico
    return json(200, { urls, ...extraCaricamento, ...(cfg.comprimiCaricamento ? { comprimi: true } : {}) });
  }
  // spazio del caso appena caricato: file delle serie (e quelli già nella cartella); oltre il limite si cancellano e il caso non nasce
  const controllaSpazioNuovo = async (serie) => {
    const byte = await byteDi(M, id), errore = await oltreLimite(io, byte);
    if (errore && M.cancellaFile) await M.cancellaFile(id, (serie || []).flatMap((x) => x.files || []).filter((f) => typeof f === 'string' && percorsoOk(f)));
    return { byte, errore };
  };
  if (metodo === 'POST' && azione === '' && !caso && proposta) {  // proposta: bozza con i dati scritti dall'iscritto
    const serie = M.leggiSerie ? await M.leggiSerie(id).catch(() => null) : null;
    if (!Array.isArray(serie) || !serie.length) return json(400, { errore: 'carica prima le immagini' });
    const troppo = await controllaSpazioNuovo(serie); if (troppo.errore) return json(413, { errore: troppo.errore });
    const solo = dati.commentato === true;   // «Solo spiegazione»: la descrizione è già la spiegazione da condividere
    const descr = pulisciDatiPersonali(String(dati.descrizione || '').trim()).testo;
    if (descr.length < 20) return json(400, { errore: 'Descrivi cosa mostra l\'esame (almeno una riga).' });
    if (dati.dichiarazione !== true) return json(400, { errore: 'Serve la dichiarazione su anonimato e autorizzazione.' });
    const [base] = senzaDatiPersonali(pulisciCaso(id, { titolo: dati.titolo, quesito: dati.quesito, anamnesi: dati.anamnesi, modalita: dati.modalita, distretto: dati.distretto, opzioni: [], ...(solo ? { commentato: true, spiegazione: descr } : {}),
      domanda: solo ? '' : 'Quali dei seguenti reperti sono presenti in questo esame? (seleziona tutte le risposte corrette)',
      nota_docente: `PROPOSTA DA CONTROLLARE (${io.nome || 'iscritto'}, ${ora16()}): anonimato delle immagini, ${solo ? 'spiegazione da rileggere (caso senza domande)' : 'reperti e domande da scrivere'}.\n\nDescrizione dell'iscritto:\n${descr.slice(0, 4000)}` }));
    await M.scriviCaso(id, { ...base, visibile: false, spazio: { [io.id]: troppo.byte }, ...(dati.mostraNome === true || eEsperto(io) ? { condiviso: io.id } : {}), proposta: { da: io.id, nome: io.nome || '', data: ora16(), stato: 'in attesa', descrizione: descr.slice(0, 4000) } });
    return json(200, { ok: true, creato: true, proposta: true });
  }
  if (metodo === 'POST' && azione === '' && !caso) {              // creazione (dopo il caricamento)
    if (!autore) return json(403, { errore: 'solo autori dei casi' });
    // Fase 2: nelle aziende e nelle scuole la checklist di anonimato è obbligatoria; il caso nasce «da controllare»
    const reg = dati.registro && typeof dati.registro === 'object' ? dati.registro : {};
    if (AZIENDA && !CHECKLIST_ANON.every((x) => Array.isArray(reg.checklist) && reg.checklist.includes(x)))
      return json(400, { errore: 'Completa la checklist di anonimato prima di caricare il caso.' });
    const troppo = await controllaSpazioNuovo(M.leggiSerie ? await M.leggiSerie(id).catch(() => null) : null); if (troppo.errore) return json(413, { errore: troppo.errore });
    const [nuovoCaso, datiPers] = senzaDatiPersonali(pulisciCaso(id, dati));
    await M.scriviCaso(id, { ...nuovoCaso, visibile: false, spazio: { [io.id]: troppo.byte }, ...(dati.mostraNome === true && io.id !== 'admin' ? { condiviso: io.id } : {}), anonimato: conRegistro(null, voceRegistro(io, 'caricamento', reg), 'da controllare') });
    if (M.ripristinaCodice) await M.ripristinaCodice(id);         // un codice già eliminato torna utilizzabile
    return json(200, { ok: true, creato: true, ...(datiPers ? { datiPersonali: datiPers } : {}) });
  }
  // 26/12: mostrare o togliere il proprio nome: decide solo chi ha caricato il caso, in qualsiasi momento (anche se non è autore)
  if (metodo === 'POST' && azione === 'nome') {
    if (!caso || ospite || io.id === 'admin' || chiHaCaricato(caso) !== io.id) return json(403, { errore: 'solo chi ha caricato il caso' });
    const { condiviso: _c, ...senza } = caso;
    await M.scriviCaso(id, dati.mostra === true ? { ...senza, condiviso: io.id } : senza);
    return json(200, { ok: true, mostra: dati.mostra === true });
  }
  const vedeEsperto = !!caso && !AZIENDA && !ospite && vedeCaso(io, caso);   // 27/12: il proprio caso o un secondo parere aperto, solo in lettura
  if (vedeEsperto && !autore && !visibile(caso) && !commentatoPubblico(caso) && !(metodo === 'GET' && azione === '') && !(metodo === 'POST' && azione === 'elimina')) return json(403, { errore: 'solo autori dei casi' });
  if (!caso || (!autore && !visibile(caso) && !commentatoPubblico(caso) && !vedeEsperto && !(io?.riservato && caso.riservato))) return json(404, { errore: 'caso non trovato' });
  if (!AZIENDA && !ospite && attendeSfida(id) && (await chiusiPerSfida(M, io, [{ id }])).size) return json(403, { errore: CHIUSO_SFIDA, attende: true });
  if (caso.commentato && ['risposta', 'errore', 'atteso', 'scala'].includes(azione)) return json(400, { errore: 'Questo caso è commentato: non ha domande.' });
  const autoreC = autore || !!(io?.riservato && caso.riservato);
  // eliminazione: immagini cancellate, domande archiviate, risultati conservati. 27/12: un autore elimina solo i casi caricati da lui, l'amministratore tutti
  if (metodo === 'POST' && azione === 'elimina') {
    if (!autore && !casoDiEsperto(io, caso)) return json(403, { errore: 'solo autori dei casi' });
    if (!admin && chiHaCaricato(caso) !== io.id) return json(403, { errore: 'Puoi eliminare solo i casi che hai caricato tu. Per gli altri chiedi all\'amministratore.' });
    if (dati.conferma !== id) return json(400, { errore: 'conferma mancante' });
    const n = await M.eliminaCaso(id, { caso, da: io.nome || io.id, quando: ora16() });
    if (caso.parere) await dimenticaCaso(M, id);
    return json(200, { ok: true, immagini: n });
  }

  // immagini di un caso esistente: serie aggiunte (file già caricati con gli URL firmati) e immagini tolte.
  // Gli indici delle serie usati dal caso (serie iniziale, riquadri, nascoste, sezioni, vista del reperto)
  // vengono riallineati; le immagini tolte sono cancellate. Il Mac le riprende alla prossima pubblicazione.
  if (metodo === 'POST' && azione === 'immagini') {
    if (!autoreC) return json(403, { errore: 'solo autori dei casi' });
    if (!M.leggiSerie || !M.scriviSerie) return json(501, { errore: 'non disponibile' });
    const serie = await M.leggiSerie(id);
    if (!Array.isArray(serie)) return json(409, { errore: 'elenco delle serie non trovato' });
    const fileOk = (f) => typeof f === 'string' && f !== 'serie.json' && percorsoOk(f);
    const togli = new Set((Array.isArray(dati.togli) ? dati.togli : []).filter(fileOk));
    const esistenti = new Set(serie.flatMap((x) => x.files || []));
    const voci = (Array.isArray(dati.aggiungi) ? dati.aggiungi : []).slice(0, 100);
    // vetrino: un solo file, già caricato; il server rilegge le intestazioni e le zone azzerate (vetrino-tiff.mjs) e lo
    // pubblica solo se il controllo è pulito, altrimenti lo cancella
    const vetrini = voci.filter((x) => x?.tipo === 'vetrino').map((x) => {
      const fl = (Array.isArray(x?.files) ? x.files : []).filter((f) => fileOk(f) && fileVetrino(f) && !esistenti.has(f)).slice(0, 2000);
      const p = fl[0], cart = p && VETRINO_OK.test(p) ? p.slice(0, p.lastIndexOf('/') + 1) : null;   // il primo è il file principale
      return { descrizione: String(x?.descrizione || 'Vetrino').slice(0, 200), tipo: 'vetrino', files: cart && fl.slice(1).every((f) => f.startsWith(cart) && VETRINO_PARTE.test(f)) && new Set(fl).size === fl.length ? fl : [] };
    }).filter((x) => x.files.length);
    for (const x of vetrini) {
      if (!M.leggiIntervallo || !M.dimensioneFile) return json(501, { errore: 'non disponibile' });
      const cart = x.files[0].slice(0, x.files[0].lastIndexOf('/') + 1), dim = [];
      for (const f of x.files) dim.push(await M.dimensioneFile(id, f));
      if (dim.some((d) => !d)) { if (M.cancellaFile) await M.cancellaFile(id, x.files); return json(400, { errore: 'vetrino non trovato o incompleto: caricalo prima' }); }
      let prob;
      if (dim.reduce((a, b) => a + b, 0) > MAX_VETRINO) prob = ['un vetrino più grande di 4 GB'];
      else try {
        const apri = async (rel) => { const k = x.files.indexOf(cart + rel); if (k < 0) throw new Error('manca ' + rel);
          return { size: dim[k], leggi: (o, n) => M.leggiIntervallo(id, x.files[k], o, Math.max(0, Math.min(n, dim[k] - o))) }; };
        prob = await problemiVetrino(x.files[0].slice(cart.length), apri);
      } catch (e) { prob = ['file non leggibili come vetrino']; }
      if (prob.length) {
        if (M.cancellaFile) await M.cancellaFile(id, x.files);
        return json(422, { errore: `Vetrino non pubblicato e cancellato: il controllo del server ha trovato ${prob.slice(0, 3).join('; ')}.` });
      }
      x.dimensioni = dim;
      if (M.copiaFile) for (const f of x.files.filter((f) => /\.ini$/i.test(f))) await M.copiaFile(id, f, f + '.txt');   // 2/12: vedi fileRemoto
    }
    const nuove = voci.filter((x) => x?.tipo !== 'vetrino').map((x) => ({
      descrizione: String(x?.descrizione || 'Serie aggiunta').slice(0, 200), numero: Number.isFinite(+x?.numero) ? Math.trunc(+x.numero) : 0,
      files: (Array.isArray(x?.files) ? x.files : []).filter((f) => fileOk(f) && !esistenti.has(f)).slice(0, 5000),
      ...(x?.regione ? { regione: String(x.regione).slice(0, 40) } : {}), ...(x?.data ? { data: String(x.data).slice(0, 20) } : {}),
      ...(Number.isFinite(+x?.eta) && x?.eta !== null && x?.eta !== '' ? { eta: Math.trunc(+x.eta) } : {}), ...(Number.isFinite(+x?.suv) && +x.suv > 0 ? { suv: +x.suv } : {}),
    })).map((x) => ({ ...x, files: x.files.filter((f) => !fileVetrino(f)) })).filter((x) => x.files.length);
    nuove.push(...vetrini);
    // intervalli tra gli studi (ore dal primo), ricalcolati nel browser dai DICOM originali: solo numeri
    const tempi = dati.tempi && typeof dati.tempi === 'object' ? Object.entries(dati.tempi).filter(([i, h]) => /^\d+$/.test(i) && +i < serie.length && Number.isFinite(+h) && +h >= 0 && +h < 24 * 365 * 30) : [];
    for (const [i, h] of tempi) serie[+i] = { ...serie[+i], ore: Math.round(+h * 10) / 10 };
    if (!togli.size && !nuove.length) {
      if (!tempi.length) return json(400, { errore: 'nessuna modifica' });
      await M.scriviSerie(id, serie);
      if (M.segnaModificaImmagini) await M.segnaModificaImmagini(id, ora16());
      return json(200, { ok: true, tempi: tempi.length });
    }
    const mappa = [], tolteIn = [], risultato = [];
    serie.forEach((x, i) => {
      const files = (x.files || []).filter((f) => !togli.has(f));
      tolteIn[i] = (x.files || []).map((f) => togli.has(f));
      if (!files.length) { mappa[i] = -1; return; }
      mappa[i] = risultato.length; risultato.push({ ...x, files });
    });
    risultato.push(...nuove);
    if (!risultato.length) return json(400, { errore: 'il caso resterebbe senza immagini: per eliminarlo usa «Elimina caso»' });
    const nuovoIdx = (i) => (Number.isInteger(i) && i >= 0 && i < mappa.length ? mappa[i] : i);
    const c = { ...caso };
    if (Number.isInteger(c.serie_iniziale)) { const k = nuovoIdx(c.serie_iniziale); c.serie_iniziale = k >= 0 ? k : null; }
    for (const campo of ['disposizione', 'serie_nascoste']) if (Array.isArray(c[campo])) c[campo] = c[campo].map(nuovoIdx).filter((k) => k >= 0);
    if (Array.isArray(c.sezioni)) c.sezioni = c.sezioni.map((z) => { if (!Number.isInteger(z.serie)) return z; const k = nuovoIdx(z.serie); const { serie: _, ...r } = z; return k >= 0 ? { ...r, serie: k } : r; });
    if (c.vista && Number.isInteger(c.vista.serie)) {
      const vs = c.vista.serie, k = nuovoIdx(vs), tolte = tolteIn[vs] || [];
      if (k < 0 || tolte[c.vista.idx]) { delete c.vista; if (!c.zona_vetrino?.domanda) delete c.localizza; }
      else c.vista = { ...c.vista, serie: k, idx: c.vista.idx - tolte.slice(0, c.vista.idx).filter(Boolean).length };
    }
    if (Array.isArray(c.correlazioni)) c.correlazioni = c.correlazioni.map((x) => { const vs = x.rx?.serie, k = nuovoIdx(vs), tolte = tolteIn[vs] || [];
      return k < 0 || tolte[x.rx.idx] ? null : { ...x, rx: { ...x.rx, serie: k, idx: x.rx.idx - tolte.slice(0, x.rx.idx).filter(Boolean).length } }; }).filter(Boolean);
    // immagini aggiunte a una proposta non ancora pubblicata: il controllo dell'anonimato va rifatto
    if (nuove.length && c.proposta?.controllo && c.proposta.stato !== 'approvata') { const { controllo: _c, ...pr } = c.proposta; c.proposta = pr; }
    // Fase 2: immagini nuove caricate dal pannello → registro e anonimato da ricontrollare (anche nei casi arrivati dal Mac)
    const nuoveImm = nuove.filter((x) => !(x.files || []).some(fileVetrino));
    if (nuoveImm.length && !c.proposta) {   // le proposte hanno il loro controllo (proposta.controllo)
      const reg = dati.registro && typeof dati.registro === 'object' ? dati.registro : {};
      c.anonimato = conRegistro(c.anonimato, voceRegistro(io, 'aggiunta', { ...reg, file: nuoveImm.reduce((n, x) => n + (x.files || []).length, 0), serie: nuoveImm.length }), 'da controllare');
    }
    // 26/12: spazio di chi aggiunge o toglie (oltre il limite i file nuovi si cancellano e il caso resta com'era)
    const nuoviFile = nuove.flatMap((x) => x.files || []);
    if (nuoviFile.length || togli.size) {
      const agg = nuoviFile.length ? await byteDi(M, id, nuoviFile) : 0, via = togli.size ? await byteDi(M, id, [...togli]) : 0;
      const errore = agg ? await oltreLimite(io, agg - (chiHaCaricato(caso) === io.id ? via : 0)) : '';
      if (errore) { if (M.cancellaFile) await M.cancellaFile(id, nuoviFile); return json(413, { errore }); }
      const base = caso.spazio || (chiHaCaricato(caso) ? { [chiHaCaricato(caso)]: Math.max(0, await byteDi(M, id) - agg) } : {});
      const sp = togliSpazio(base, caso, via); sp[io.id] = (sp[io.id] || 0) + agg; c.spazio = sp;
    }
    await M.scriviSerie(id, risultato);
    await M.scriviCaso(id, c);
    if (togli.size && M.cancellaFile) await M.cancellaFile(id, [...togli]);
    if (M.segnaModificaImmagini) await M.segnaModificaImmagini(id, ora16());
    return json(200, { ok: true, serie: risultato.length, aggiunte: nuove.reduce((n, x) => n + x.files.length, 0), tolte: togli.size });
  }

  // cookie «qc» per le immagini del caso (la guardia di CloudFront lo chiede a tutti tranne l'amministratore):
  // per gli autori tutte le serie, per gli altri senza le serie nascoste
  const cookieImmagini = async () => {
    if (admin) return {};
    const nasc = !autore && Array.isArray(caso.serie_nascoste) ? caso.serie_nascoste : [];
    const serie = nasc.length && M.leggiSerie ? await M.leggiSerie(id).catch(() => null) : null;
    const nome = ospite ? 'qo' : 'qc';   // 27/11: l'ospite (caso di prova) riceve «qo», che la guardia accetta senza accesso
    const val = cookieCaso(cfg.segreto, id, nasc.length ? cartelleNascoste(serie, nasc) : [], undefined, nome);
    return { 'set-cookie': `${nome}=${val}; Path=/casi/${id}; Max-Age=${DURATA}; ${opzCookie.replace(/^Path=\/; /, "")}` };
  };
  if (metodo === 'GET' && azione === '') {
    // 17/12/2026 anteprima dalla gestione: il caso come lo vede uno studente online (?anteprima=1)
    const prev = req.query?.anteprima === '1', vAut = autore && !prev, vDoc = docente && !prev, vRev = revisore && !prev;
    if (ospite && !caso.commentato) await conta('_provaApri');
    const casoL = casoAlLivello(caso, String(req.query?.livello || ''));   // 6/12 domande per profilo
    const { spiegazione, opzioni, vista, titolo_interno, nota_docente, localizza, scale, lezione, esito_clinico, riferimenti: _rif, proposta, regola, rassegna, fonte, comunicazione, correlazioni, ponte: _ponte, zona_vetrino, anonimato, screening, livelli: _livelli, livelloDomande, spazio: _spazio, condiviso: _condiviso, parere: _parere, ...resto } = casoL;
    { const n = await nomeCondiviso(M, caso); if (n) resto.condivisoDa = n; }
    if (chiHaCaricato(caso) === io.id && !ospite) resto.mioCaso = { mostraNome: caso.condiviso === io.id };
    if (parereAperto(caso) && eEsperto(io)) return json(200, { ...resto, id, opzioni: [], ...(await rispostaCaso(M, io, { ...caso, id })) }, await cookieImmagini());   // 27/12: secondo parere
    if (caso.commentato) return json(200, { ...resto, id, opzioni: [], commento: commentoDi(caso, caso.riferimenti || []), ...(fonte ? { fonte } : {}) }, await cookieImmagini());
    if (caso.livelli && Object.keys(caso.livelli).length) resto.livelli = Object.keys(caso.livelli);
    if (!vAut && !vDoc && !vRev) { delete resto.revisione; if (caso.revisione?.esito === 'confermato' && caso.revisione.ente) resto.rivistoDa = caso.revisione.ente; }
    if (livelloDomande) resto.livello = livelloDomande;
    if (zona_vetrino && (vAut || vDoc)) resto.zona_vetrino = zona_vetrino;   // agli studenti con la correzione
    // screening: prima della risposta solo quali mammelle si leggono; classe e lesioni con la correzione (autori e docenti subito)
    if (screening) resto.screening = vAut || vDoc ? screening : { mammelle: screening.mammelle || [], ...(screening.livello === 2 ? { livello: 2, primo: screening.primo || '' } : {}) };
    if (comunicazione && (vAut || vDoc)) resto.comunicazione = comunicazione;
    if (correlazioni?.length && (vAut || vDoc)) resto.correlazioni = correlazioni;   // agli studenti con la correzione
    // fonte delle immagini: prima della risposta solo archivio e licenza (agli autori e ai docenti tutto)
    if (fonte) resto.fonte = vAut || vDoc ? fonte : { archivio: fonte.archivio, ...(fonte.licenza ? { licenza: fonte.licenza } : {}), ...(fonte.licenza_url ? { licenza_url: fonte.licenza_url } : {}) };
    // scale: lo studente sa quali compilare, il risultato del vDoc arriva con la correzione (gli autori lo vedono subito)
    if (Array.isArray(scale) && scale.length) { resto.scaleRichieste = scale.map((x) => x.id); if (vAut || vDoc) resto.scale = scale; }   // vista e titolo con la diagnosi: solo dopo la risposta / agli autori
    // domanda sulla figura: allo studente si dice solo in quale serie indicare il reperto
    // 17/12/2026: «Segna il reperto» è una modalità di risposta: disponibile in ogni caso con il segno del vDoc
    const segnabile = localizzabile(caso);
    if (segnabile && zona_vetrino?.domanda) resto.localizza = { vetrino: zona_vetrino.i, ...(zona_vetrino.chiedi ? { chiedi: zona_vetrino.chiedi } : {}) };   // domanda sul vetrino: quale vetrino e che cosa cercare, mai la zona
    else if (segnabile && caso.localizza_modo === 'misura' && vista?.misura) resto.localizza = { serie: vista.serie, modo: 'misura' };
    else if (segnabile && (vista?.segno || vista?.contorno)) resto.localizza = { serie: vista.serie, ...(caso.localizza_modo === 'contorno' ? { modo: 'contorno' } : {}) };
    return json(200, { ...resto, id, opzioni: (opzioni || []).map((o) => ({ testo: o.testo, ...(Number.isInteger(o.sezione) ? { sezione: o.sezione } : {}) })) }, await cookieImmagini());
  }
  // Fase 2: controllo dell'anonimato di un caso caricato dal pannello, fatto da un autore nel browser (intestazioni di tutti
  // i file, testo impresso, anteprime guardate). Con «ok» il caso si può pubblicare; si rifà se si aggiungono immagini.
  if (metodo === 'POST' && azione === 'anonimato') {
    if (!autoreC) return json(403, { errore: 'solo autori dei casi' });
    const esito = dati.esito === 'ok' ? 'ok' : 'problemi';
    const voce = voceRegistro(io, 'controllo', { ...dati, esito });
    if (esito === 'ok' && !voce.file) return json(400, { errore: 'controllo senza file' });
    if (esito === 'ok' && dati.conferma !== true) return json(400, { errore: 'conferma di aver guardato le anteprime' });
    const an = conRegistro(caso.anonimato, voce, esito);
    an.controllo = { esito, data: voce.data, docente: io.nome || '', file: voce.file || 0, immagini: voce.immagini || 0, zone: voce.zone || 0 };
    await M.scriviCaso(id, { ...caso, anonimato: an });
    return json(200, { ok: true, controllo: an.controllo });
  }
  if (metodo === 'POST' && azione === 'revisione') {
    if (!revisore) return json(403, { errore: 'solo il revisore dei casi' });
    if (!caso) return json(404, { errore: 'caso non trovato' });
    if (fuoriAmbito(io, caso)) return json(403, { errore: `I casi del distretto «${caso.distretto}» non sono tra quelli che rivedi.` });
    const esito = dati.esito === 'confermato' ? 'confermato' : dati.esito === 'da-correggere' ? 'da-correggere' : '';
    if (!esito) return json(400, { errore: 'esito non valido' });
    const nota = pulisciTesto(dati.nota, 1000);
    if (esito === 'da-correggere' && nota.length < 3) return json(400, { errore: 'Scrivi che cosa va corretto.' });
    const data = ora16(), chi = io.nome || 'Revisore';
    await M.scriviCaso(id, { ...caso, revisione: { esito, da: chi, account: io.id, data, ...(nota ? { nota } : {}), ...(io.revisoreEnte ? { ente: io.revisoreEnte } : {}) },
      nota_docente: notaDopoRevisione(caso.nota_docente, esito, chi, data, nota) });
    return json(200, { ok: true, esito, data });
  }
  if (metodo === 'GET' && azione === 'completo') {
    if (!autoreC) return json(403, { errore: 'solo autori dei casi' });
    return json(200, { ...caso, id, eliminabile: admin || chiHaCaricato(caso) === io.id }, await cookieImmagini());
  }
  // «Cerca l'errore» (6): referto fatto con i reperti attesi, con una frase sostituita da un distrattore della stessa
  // sezione o un reperto tolto. Solo sui casi a cui si è già risposto (la soluzione viaggia con l'esercizio).
  if (metodo === 'GET' && azione === 'errore') {
    if (!caso || (!autore && !visibile(caso) && !(io?.riservato && caso.riservato))) return json(404, { errore: 'caso non trovato' });
    if (!autoreC && !(await M.risultati()).some((r) => r.account === io.id && String(r.caso) === id)) return json(403, { errore: 'rispondi prima al caso' });
    const opz = caso.opzioni || [], sez = caso.sezioni || [];
    const zc = sez.findIndex((z) => /conclusion/i.test(z.nome || '')), zt = sez.findIndex((z) => /tecnica/i.test(z.nome || ''));
    const giuste = opz.map((o, i) => ({ ...o, i })).filter((o) => o.corretta);
    const distr = opz.filter((o) => !o.corretta);
    const candidati = giuste.filter((o) => o.sezione !== zc && o.sezione !== zt && (sez.length ? distr.some((d) => d.sezione === o.sezione) : distr.length));
    if (giuste.length < 3 || !candidati.length || distr.length < 2) return json(422, { errore: 'caso non adatto' });
    const caso1 = (l) => l[Math.floor(Math.random() * l.length)];
    const pref = candidati.filter((o) => o.tipo === 'principale' || tipoOpzione(opz, o.i) === 'principale');
    const bersaglio = Math.random() < 0.4 && pref.length ? caso1(pref) : caso1(candidati);
    const tipo = Math.random() < 0.6 ? 'sbagliata' : 'manca';
    const stessaSez = distr.filter((d) => !sez.length || d.sezione === bersaglio.sezione);
    const inserito = caso1(stessaSez);
    const altri = distr.filter((d) => d !== inserito).sort(() => Math.random() - 0.5).slice(0, 2).map((d) => d.testo);
    const ordine = (o) => (Number.isInteger(o.sezione) ? o.sezione : 0);
    const frasi = giuste.filter((o) => tipo === 'sbagliata' || o !== bersaglio).sort((a, b) => ordine(a) - ordine(b) || a.i - b.i)
      .map((o) => ({ testo: o === bersaglio ? inserito.testo : o.testo, sezione: sez[ordine(o)]?.nome || '', ...(o === bersaglio ? { errata: true } : {}) }));
    return json(200, { id, titolo: caso.titolo, modalita: caso.modalita || '', anamnesi: String(caso.anamnesi || '').slice(0, 600), tipo, frasi,
      giusta: bersaglio.testo, sbagliata: tipo === 'sbagliata' ? inserito.testo : null,
      alternative: [bersaglio.testo, ...(tipo === 'sbagliata' ? altri : [inserito.testo, ...altri.slice(0, 1)])].sort(() => Math.random() - 0.5) });
  }
  // risultato di «cerca l'errore»: salvato per lo storico personale e per il docente (riepilogo mensile)
  if (metodo === 'POST' && azione === 'errore') {
    if (!caso || (!autore && !visibile(caso) && !(io?.riservato && caso.riservato))) return json(404, { errore: 'caso non trovato' });
    if (!autoreC && !(await M.risultati()).some((r) => r.account === io.id && String(r.caso) === id)) return json(403, { errore: 'rispondi prima al caso' });
    const tipo = dati.tipo === 'manca' ? 'manca' : 'sbagliata', trovata = tipo === 'sbagliata' && dati.trovata === true, corretta = dati.corretta === true;
    const e = { account: io.id, nome: io.nome || '', caso: id, tipo, ...(tipo === 'sbagliata' ? { trovata } : {}), corretta,
      punti: tipo === 'manca' ? (corretta ? 100 : 0) : (trovata ? 50 : 0) + (corretta ? 50 : 0), data: ora16() };
    const salva = !admin && !!M.scriviErrore;
    if (salva) await M.scriviErrore(e);
    return json(200, { ...e, salvato: salva });
  }
  if (metodo === 'POST' && azione === 'risposta') {
    const cl = casoAlLivello(caso, String(dati.livello || ''));   // 6/12 domande per profilo
    // 17/12/2026 tre modalità separate, scelte all'inizio del caso (di base la scelta multipla): «scelte» (solo le opzioni),
    // «reperto» (solo la localizzazione sull'immagine o sul vetrino) e «referto» (solo il referto). Ogni tentativo usa una
    // modalità; lo stesso caso si può rifare nelle altre.
    const modo = modoRisposta(dati.modo);
    const soloReferto = modo === 'referto', soloReperto = modo === 'reperto';
    if (cl.scelte === false && modo === 'scelte') return json(400, { errore: 'In questo caso si risponde solo scrivendo il referto.' });
    if (soloReperto && !localizzabile(cl)) return json(400, { errore: 'Questo caso non ha un reperto da segnare.' });
    const r = valuta(cl, modo === 'scelte' ? dati.scelte : []);
    // comunicazione dell'esito (esiti critici): valutata solo se il docente l'ha indicata nel caso
    if (cl.comunicazione && !soloReperto) r.comunicazione = valutaComunicazione(cl.comunicazione, pulisciComunicazioneFatta(dati.dettagli?.comunicazione), String(dati.dettagli?.referto || ''));
    if (soloReferto) {
      const testoRef = String(dati.dettagli?.referto || '').slice(0, 4000);
      if (togliModello(testoRef).length < 40) return json(400, { errore: 'Scrivi il referto (almeno qualche riga).' });
      const vr = valutaReferto(cl, testoRef);
      r.punteggio = vr.punteggio; r.perfetta = false; r.refertoAuto = vr; r.modo = 'referto';
    }
    // «Segna il reperto»: il punteggio è solo la localizzazione (centrato 100, vicino 50)
    const loc = !soloReperto ? null : cl.zona_vetrino?.domanda ? valutaPuntoVetrino(cl.zona_vetrino, dati.punto)
      : cl.localizza_modo === 'misura' && cl.vista?.misura ? valutaMisura(cl.vista, dati.punto)
      : cl.localizza_modo === 'contorno' ? valutaContorno(cl.vista, dati.punto) : valutaPunto(cl.vista, dati.punto);
    if (loc) {
      r.localizzazione = loc; r.modo = 'reperto';
      r.punteggio = loc.esito === 'centrato' ? 100 : loc.esito === 'vicino' ? 50 : 0;
      r.perfetta = loc.esito === 'centrato';
    }
    // confronto automatico del referto con i reperti attesi (anche quello facoltativo): resta per il docente
    const testoLibero = String(dati.dettagli?.referto || '').slice(0, 4000);
    const vrL = r.refertoAuto || (togliModello(testoLibero).length >= 40 ? valutaReferto(cl, testoLibero) : null);
    const valutazioneRef = vrL ? { punteggio: vrL.punteggio, citati: vrL.citati, attesi: vrL.attesi, mancati: vrL.mancati.slice(0, 20), errori: vrL.errori.slice(0, 10) } : null;
    const opz = cl.opzioni || [];
    const sic = dati.sicurezza && typeof dati.sicurezza === 'object' ? dati.sicurezza : {};
    // istantanea delle opzioni: l'analisi resta corretta anche se il docente modifica il caso dopo
    const istantanea = modo !== 'scelte' ? [] : opz.map((o, i) => ({ t: o.testo, tipo: tipoOpzione(opz, i), s: r.esito[i].stato === 'corretta' || r.esito[i].stato === 'errata',
      ...(LIVELLI_SICUREZZA.includes(sic[i]) ? { conf: sic[i] } : {}), ...(Number.isInteger(o.sezione) ? { z: o.sezione } : {}) }));
    // 17/12/2026 anteprima dalla gestione (autori e docenti): correzione completa, niente salvato, niente punti
    const prova = dati.anteprima === true && (autore || docente || !!io.riservato);
    const tentativo = ospite || prova ? 1 : await M.contaTentativo(io.id, id);
    const prima = ospite || prova ? null : await M.risultati().catch(() => null);         // per i punti: risultati prima di questa risposta
    const riga = { data: ora16(), nome: io.nome, account: io.id, ruolo: io.ruolo, caso: id,
      punteggio: r.punteggio, perfetta: r.perfetta, scelte: r.scelteTesti.join(' | '),
      tentativo, ...(cl.livelloDomande ? { livello: cl.livelloDomande } : {}), opzioni: istantanea, dettagli: { ...pulisciDettagli(dati.dettagli), modo, ...(valutazioneRef ? { valutazione: valutazioneRef } : {}), ...(r.comunicazione ? { valComunicazione: { punteggio: r.comunicazione.punteggio, atteso: r.comunicazione.atteso, fatto: r.comunicazione.fatto } } : {}) }, ...(loc ? { loc: loc.esito } : {}) };
    if (prova) { /* anteprima: nulla da salvare */ } else if (!ospite) { await M.salvaRisultato(riga); cacheStat = null; } else await conta('_prova');   // l'ospite: nessun dato salvato, solo il conteggio
    const { scelteTesti, ...pubblico } = r;
    if (cl.vista) pubblico.vista = cl.vista;
    if (cl.lezione) pubblico.lezione = cl.lezione;
    if (cl.correlazioni?.length) pubblico.correlazioni = cl.correlazioni;
    if (cl.ponte) pubblico.ponte = cl.ponte;
    if (cl.zona_vetrino) pubblico.zonaVetrino = cl.zona_vetrino;
    if (cl.regola) pubblico.regola = cl.regola;
    // altri casi con lo stesso segno: solo quelli pubblicati, con il titolo che vedono gli studenti
    if (cl.rassegna?.length) {
      const altri = await Promise.all(cl.rassegna.map((x) => M.leggiCaso(x.caso).catch(() => null)));
      pubblico.rassegna = cl.rassegna.map((x, k) => (altri[k] && (visibile(altri[k]) || (io?.riservato && altri[k].riservato)) ? { ...x, titolo: altri[k].titolo || x.caso, ...(altri[k].modalita === 'Vetrini' ? { vetrino: true } : {}) } : null)).filter(Boolean);
    }
    if (cl.esito_clinico) pubblico.esitoClinico = cl.esito_clinico;
    pubblico.riferimenti = cl.riferimenti?.length ? cl.riferimenti : riferimentiPredefiniti(cl);   // 7/12: linee guida e letteratura; 8/12: predefinite per i casi nuovi
    { const e = epidemiologiaDi(cl); if (e) pubblico.epidemiologia = e; }   // 27/12: registri tumori, solo dopo la risposta
    if (cl.screening) pubblico.screening = cl.screening;
    if (cl.fonte) pubblico.fonte = cl.fonte;
    if (Array.isArray(cl.scale) && cl.scale.length) pubblico.scale = cl.scale;
    pubblico.modo = modo;
    // 17/12/2026 confronto con la community: primo tentativo degli altri iscritti nella stessa modalità, solo con
    // almeno 5 persone (come il confronto anonimo); mai nomi, solo la percentuale e la media
    if (prima) {
      const altri = new Map();
      for (const x of prima) {
        if (String(x.caso) !== id || x.account === io.id || !x.account || modoRisposta(x.dettagli?.modo) !== modo) continue;
        const g = altri.get(x.account); if (!g || String(x.data) < String(g.data)) altri.set(x.account, x);
      }
      const v = [...altri.values()].map((x) => Number(x.punteggio) || 0);
      if (v.length >= 5) pubblico.community = { n: v.length, meglio: Math.round((100 * v.filter((x) => x < r.punteggio).length) / v.length), media: Math.round(v.reduce((a, b) => a + b, 0) / v.length) };
    }
    if (prima) {
      const mie = prima.filter((x) => x.account === io.id && String(x.data) <= riga.data);
      const p0 = progressi(mie, io.id), p1 = progressi([...mie, riga], io.id);
      const primoTentativo = !mie.some((x) => String(x.caso) === id && modoRisposta(x.dettagli?.modo) === modo);   // 17/12: per modalità
      pubblico.gioco = { guadagnati: primoTentativo ? p1.ultimi : 0, primoTentativo, punti: p1.punti, livello: p1.livello, giornata: p1.giornata,
        obiettivoRaggiunto: p1.giornata.oggi >= OBIETTIVO_GIORNO && p0.giornata.oggi < OBIETTIVO_GIORNO,
        serie: p1.serie, migliore: p1.migliore, salito: p1.livello.n > p0.livello.n };
    }
    if (ospite) pubblico.ospite = true;
    if (prova) pubblico.anteprima = true;
    return json(200, pubblico);
  }
  // testo del caso di riferimento per la correzione del referto con il modello open source nel browser (refertolocale.js):
  // solo se l'amministratore l'ha attivata e solo dopo aver risposto al caso (autori e docenti sempre)
  if (metodo === 'GET' && azione === 'atteso') {
    const imp = (M.leggiImpostazioni ? await M.leggiImpostazioni().catch(() => null) : null) || {};
    if (imp.refertoLocale !== true && !admin) return json(403, { errore: 'correzione nel browser non attiva' });
    if (!autore && !docente && !(await M.tentativi(io.id, id))) return json(403, { errore: 'prima rispondi al caso' });
    return json(200, { testo: casoAtteso(caso).slice(0, 7000), ...vociReferto(caso) });
  }
  // scala di riferimento del caso: compilata dal docente nel pannello Σ («Salva come risposta del caso»)
  if (metodo === 'POST' && azione === 'scala') {
    if (!autore && !docente) return json(403, { errore: 'solo docenti' });
    const altre = (caso.scale || []).filter((x) => x.id !== (dati.rimuovi || dati.scala?.id));
    const nuova = dati.rimuovi ? [] : pulisciScale([dati.scala]);
    if (!dati.rimuovi && !nuova.length) return json(400, { errore: 'scala non valida' });
    const scale = [...altre, ...nuova];
    const c = { ...caso }; if (scale.length) c.scale = scale; else delete c.scale;
    await M.scriviCaso(id, c);
    return json(200, { ok: true, scale });
  }
  if (metodo === 'POST' && azione === '') {
    if (!autoreC) return json(403, { errore: 'solo autori dei casi' });
    const [nuovo, datiPers] = senzaDatiPersonali(pulisciCaso(id, dati), daDatasetPubblico(caso));
    // le funzioni del caso per gli studenti le decide solo l'amministratore: per gli altri autori restano come erano
    if (!admin) for (const f of ['anatomia', 'scelte', 'score']) { delete nuovo[f]; if (caso[f] === false) nuovo[f] = false; }
    if (!admin) { delete nuovo.prova; if (caso.prova === true) nuovo.prova = true; }
    if (caso.revisione) nuovo.revisione = caso.revisione;   // la revisione la scrive solo POST /api/casi/<id>/revisione
    if (caso.riservato) {
      delete nuovo.revisione_riservato;
      if (dati.revisione_riservato_ok === true && (admin || io?.riservato)) nuovo.revisione_riservato = caso.revisione_riservato?.data ? caso.revisione_riservato : { da: io.nome || io.id, data: ora16() };
      else if (dati.revisione_riservato_ok !== false && caso.revisione_riservato) nuovo.revisione_riservato = caso.revisione_riservato;
      if (!admin) nuovo.riservato = true;
    }
    if (caso.redazione) nuovo.redazione = true;   // esempio preparato dal progetto: l'editor non lo trasforma nel caso di un collega
    if (caso.parere) nuovo.parere = caso.parere;   // 27/12: lo scrive solo /api/esperti
    if (caso.spazio) nuovo.spazio = caso.spazio; if (caso.condiviso) nuovo.condiviso = caso.condiviso;   // 26/12: li scrivono solo il caricamento e POST /api/casi/<id>/nome
    if (caso.anonimato) nuovo.anonimato = caso.anonimato;   // lo scrivono solo il caricamento e POST /api/casi/<id>/anonimato
    if (caso?.livelli) nuovo.livelli = caso.livelli;   // 6/12 domande per profilo: dal Mac, l'editor non le tocca
    if (caso.anonimato && !caso.proposta && caso.anonimato.stato !== 'ok' && nuovo.visibile && caso.visibile === false)
      return json(400, { errore: 'Prima di pubblicarlo serve il controllo dell\'anonimato delle immagini (Gestione → Revisione delle bozze).' });
    if (caso.proposta && nuovo.visibile && caso.proposta.stato !== 'approvata' && caso.proposta.controllo?.esito !== 'ok')
      return json(400, { errore: 'Caso proposto da un iscritto: prima di pubblicarlo controlla l\'anonimato in Gestione → Revisione delle bozze.' });
    if (caso.proposta) nuovo.proposta = nuovo.visibile && caso.proposta.stato !== 'approvata'
      ? { ...caso.proposta, stato: 'approvata', esito: ora16(), docente: io.nome || '' } : caso.proposta;
    if (nuovo.commentato) { const m = nuovo.visibile ? motivoNonPubblicabile(nuovo) : ''; if (m) return json(400, { errore: m }); }   // 26/12: senza domande basta la spiegazione
    else if (nuovo.visibile && (nuovo.opzioni.length < 2 || !nuovo.opzioni.some((o) => o.corretta))) {
      return json(400, { errore: 'Per renderlo visibile servono almeno 2 opzioni, di cui almeno una corretta. Puoi salvarlo come bozza.' });
    }
    await M.scriviCaso(id, nuovo);
    return json(200, { ok: true, ...(datiPers ? { datiPersonali: datiPers } : {}) });
  }
  return json(404, { errore: 'percorso non valido' });
}
