// turno.js (30/12/2026): regole del gioco «Il turno»: partita da un seme (sfida tra colleghi), turni a tema, stress e pausa caffè, conseguenze
// delle scelte, esami in arrivo dal Pronto soccorso, telefonate da gestire e pagella. Le schermate comuni con la lista di lavoro sono in esami.js.
import { trova, impVisti, programmaImprevisti, riferimenti, titoloImprevisto } from './imprevisti.js';
import { GRAZIE, SEGUITI, TEMI, TELEFONATE_VERE } from './turno-dati.js';
import { suona } from './suoni.js';
import { annotaTelefonata, telefonateFinite, SEGUITI_TELEFONO } from './turno-telefono.js';
import { linkGioco } from './condividi-gioco.js';
import { VERSIONE_LISTA, daPS } from './turno-lista.js';
export { TEMI };
// prova «Urgenze e richieste» (31/12, turno-urgenze.js, solo medico): il modulo riempie questo oggetto quando si carica
export const PROVA_URGENZE = {};
export const GUASTI_TURNO = {};   // guasti di macchine e sistemi (turno-guasti.js), nei due giochi: si riempie quando il modulo è caricato
export const conUrgenze = (g) => !!TEMI[g?.tema]?.urgenze;
// altri giochi con lo stesso motore («Il turno del TSRM», turno-tsrm.js): turni a tema, conseguenze, telefonate e parole loro
const GIOCHI = {};
export function aggiungiGioco(id, x) { GIOCHI[id] = x; Object.assign(TEMI, x.temi); for (const y of x.leggeri) LEGGERI.add(y); }
export const giocoDi = (g) => GIOCHI[TEMI[g?.tema]?.gioco] || null;
export const temiDi = (gioco = '') => Object.entries(TEMI).filter(([, t]) => (t.gioco || '') === gioco);
export const rottaTurno = (g) => (TEMI[g?.tema]?.gioco === 'tsrm' || g?.gioco === 'tsrm' ? '#/giochi/turno-tsrm' : '#/giochi/turno');
const telefonataDi = (id) => TELEFONATE_VERE.find((z) => z.id === id) || Object.values(GIOCHI).flatMap((x) => x.telefonate).find((z) => z.id === id);
const en = () => document.documentElement.lang === 'en';
export const T = (a, b) => (en() ? b : a);
const min = 60e3, stringi = (x) => Math.max(0, Math.min(100, x));
// ---- partita ripetibile: stesso seme, stessi casi e stessi imprevisti
export const nuovoSeme = () => Math.random().toString(36).slice(2, 8).padEnd(6, 'x');
export function conSeme(seme, fai) {   // Math.random diventa ripetibile solo mentre si prepara la partita (codice sincrono)
  let a = 2166136261; for (const c of String(seme)) a = Math.imul(a ^ c.charCodeAt(0), 16777619);
  const vero = Math.random; Math.random = () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  try { return fai(); } finally { Math.random = vero; }
}
// 1/1/2027: in fondo al codice la versione della lista (turno-lista.js). Senza, il link è di prima: si ripete la vecchia estrazione
export function leggiSfidaTurno(p, gioco = '') { const m = /^([a-z0-9]{6})-([a-z]+)-(calmo|vero|folle)-(\d{1,4})(?:-([234]))?$/.exec(p || ''); return m && TEMI[m[2]] && (TEMI[m[2]].gioco || '') === gioco ? { seme: m[1], tema: m[2], ritmo: m[3], daBattere: +m[4], ...(m[5] ? { lista: +m[5] } : {}) } : null; }
// 1/1/2027, lista 3. Urgenze e richieste: sette urgenze e tre esami per cui basta il referto, a caso fra tutti. TSRM: al massimo una mammografia di screening, mai di notte
const aCaso = (l, k) => l.map((c) => [Math.random(), c]).sort((a, b) => a[0] - b[0]).slice(0, k).map((x) => x[1]);
function fonteNuova(casi, tema, Te, n) {
  if (Te.urgenze) { const calmo = (c) => PROVA_URGENZE.calmo?.(c.id), k = Math.round(n * 0.3); return [...aCaso(casi.filter((c) => !calmo(c)), n - k), ...aCaso(casi.filter(calmo), k)]; }
  const mg = (c) => /^caso-scr-/.test(c.id); return [...casi.filter((c) => !mg(c)), ...aCaso(casi.filter(mg), /notte/.test(tema) ? 0 : 1)];
}
// casi (10 tuoi, 3 dei colleghi, alcuni in arrivo dal PS) e imprevisti di una partita
export function preparaPartita({ seme, tema, passo, pool, casiLista, dividiLista, voce = null, lista = VERSIONE_LISTA, durata = 60, n = 10 }) {
  const Te = TEMI[tema] || TEMI.normale, gio = GIOCHI[Te.gioco], tipo = gio ? 'tsrm' : 'reparto';
  return conSeme(`${seme}-${tema}`, () => {
    const casi = (voce ? pool.filter((c) => voce(c.id)) : [...pool]).sort((a, b) => (a.id < b.id ? -1 : 1)), lungo = (c) => /^(TC|RM)/i.test(c.modalita), brevi = casi.filter((c) => !lungo(c)), q = brevi.length / Math.max(1, casi.length - brevi.length);
    const fonte = voce && lista >= 3 && (gio || Te.urgenze) ? fonteNuova(casi, tema, Te, n) : gio || Te.urgenze ? casi : casi.filter((c) => !lungo(c) || Math.random() < q), tutti = casiLista(Te.colleghi && !gio ? n + 3 : n, tipo, [...fonte], voce, Te.ps); if (tutti.length < n) throw new Error('casi');
    const miei = dividiLista(tutti, n), usati = new Set(tutti.map((x) => x.id)), ps = casiLista(Te.ps, tipo, fonte.filter((c) => !usati.has(c.id) && !/^RM/i.test(c.modalita) && (!voce || daPS(voce(c.id)))), voce);
    for (const x of tutti) { x.atteso = Math.min(x.atteso, 8); if (x.arrivo) x.arrivo = Math.min(x.arrivo, Math.ceil(durata / 3)); }
    // dal PS: uno ogni tanto fino a dieci minuti dalla fine; se nessuno lo prende, dopo un po' lo referta un collega (di notte no)
    ps.forEach((x, i) => { Object.assign(x, { ps: true, ...(voce ? {} : { prov: 'Pronto soccorso' }), atteso: Math.min(x.atteso, 8), arrivo: Math.round(6 + (i + Math.random() * 0.8) * (durata - 18) / ps.length) }); x.quando = 0; x.via = Te.colleghi ? x.arrivo + 9 : 9e6; x.fine = x.via + x.atteso; });
    const prog = programmaImprevisti(999, 1, 'tutti', Math.random, { passo, fonte: gio?.imprevisti || null }), nuovi = Te.urgenze ? PROVA_URGENZE.imprevisti || [] : [], primi = (nuovi.length ? nuovi : Te.primi).map((id) => [Math.random(), id]).sort((a, b) => a[0] - b[0]).slice(0, nuovi.length || 4).map((x) => x[1]), ids = prog.map((x) => x.id).filter((id) => !primi.includes(id) && !Te.no.includes(id));
    if (!nuovi.length) primi.forEach((id, i) => ids.splice(i * 2, 0, id));
    if (GUASTI_TURNO.scegli) { const mod = casi.filter((c) => miei.has(c.id)).map((c) => c.modalita || ''), gu = GUASTI_TURNO.scegli(gio ? 'tsrm' : 'medico', mod, Te.no, /notte/.test(tema)), resto = GUASTI_TURNO.senza(ids, gu); ids.length = 0; ids.push(...resto); gu.forEach((id, i) => ids.splice(nuovi.length ? i * 2 : 1 + i * 3, 0, id)); }
    const tipi = ['lente', 'buio', 'mouse', 'aggiorna', ...(GUASTI_TURNO.scegli ? ['righe', 'pixel', 'tinta', 'chiaro', 'spento'] : [])], quanti = passo >= 300e3 ? 0 : passo < 60e3 ? 9 : 6, fetta = (durata - 8) / Math.max(1, quanti), guasti = Array.from({ length: quanti }, (_, i) => ({ t: Math.round((3 + (i + Math.random() * 0.7) * fetta) * min), tipo: tipi[Math.floor(Math.random() * tipi.length)] }));
    if (quanti && !guasti.slice(0, 2).some((x) => x.tipo === 'aggiorna')) guasti[Math.floor(Math.random() * 2)].tipo = 'aggiorna';   // 31/12: «Aggiornamento in corso» capita in ogni turno, tra i primi due guasti
    guasti.forEach((x, i) => { if (i && x.tipo === guasti[i - 1].tipo) x.tipo = tipi[(tipi.indexOf(x.tipo) + 1) % tipi.length]; });
    return { ...(voce ? { lista } : {}), guasti, casi: tutti.filter((x) => miei.has(x.id)).map((x) => x.id), info: [...tutti, ...ps], imprevisti: nuovi.length && PROVA_URGENZE.intreccia ? PROVA_URGENZE.intreccia(prog, ids, durata) : prog.slice(0, ids.length).map((p, i) => ({ ...p, id: ids[i] })) };
  });
}
// tra venti partite possibili, quella con meno casi e imprevisti già capitati su questo browser
export function partitaFresca(dati, giocati) {
  const v = impVisti(GIOCHI[TEMI[dati.tema]?.gioco]?.visti[0]); let meglio = null;
  for (let i = 0; i < 20; i++) { const seme = nuovoSeme(), p = preparaPartita({ ...dati, seme }), k = p.casi.filter((x) => giocati.includes(x)).length * 3 + p.imprevisti.slice(0, 20).filter((x) => v.includes(x.id)).length; if (!meglio || k < meglio.k) meglio = { ...p, seme, k }; if (!k) break; }
  return meglio;
}
// ---- stress: sale quando va male o quando le urgenze aspettano, scende quando va bene e con la pausa caffè
const piu = (g, d) => { g.stress = stringi((g.stress ?? 15) + d); };
export const PAUSE = 3;
export const facciaStress = (s) => (s >= 85 ? '🤯' : s >= 70 ? '😰' : s >= 45 ? '😬' : s >= 25 ? '😐' : '😌');
const urgenzeFerme = (g, dopo) => { const m = (Date.now() - g.inizio) / min; return g.info.filter((x) => x.prio === 'urgente' && !g.risultati[x.id] && x.arrivo <= m && (x.mio || (x.ps && m < x.via)) && m - x.arrivo > dopo).length; };
export function pausaPossibile(g) { const p = g.pause || [], ora = Date.now(); return p.length < PAUSE && (!p.length || ora - p.at(-1) > 8 * min) && g.scadenza - ora > 5 * min; }
export function faiPausa(g) {   // due minuti in meno, stress in giù; con un'urgenza ferma da un po' si riposa male
  if (!pausaPossibile(g)) return ''; const ferme = urgenzeFerme(g, 3); (g.pause ||= []).push(Date.now()); g.scadenza -= 2 * min; piu(g, ferme ? -10 : -30); if (ferme) g.pauseMale = (g.pauseMale || 0) + 1;
  return ferme ? T('☕ Caffè amaro: di là c\'era un\'urgenza che aspettava. Due minuti in meno, stress quasi uguale.', '☕ Bitter coffee: there was an emergency waiting. Two minutes gone, stress almost the same.') : T('☕ Due minuti, un caffè e nessuno che bussa. Stress in discesa.', '☕ Two minutes, a coffee and nobody knocking. Stress going down.');
}
// una volta al secondo sullo schermo del turno: cambia g e restituisce gli avvisi da mostrare (null = niente di nuovo)
export function battito(g) {
  const ora = Date.now(), avvisi = [], m = Math.floor((ora - g.inizio) / min); let cambiato = false;
  if (m > (g.minuto || 0)) { g.minuto = m; cambiato = true; const f = Math.min(urgenzeFerme(g, 12), g.lista ? (giocoDi(g) ? 3 : 5) : 99); piu(g, f ? 3 * f : 0.5); }   // 1/1/2027: con le priorità vere le urgenze sono di più, lo stress non sale più in fretta di prima
  if (g.grazie && ora >= g.grazie.t) { { const G = giocoDi(g)?.grazie || GRAZIE; avvisi.push((G[g.grazie.chi] || G.altro)[en() ? 1 : 0]); } piu(g, -10); g.grazie = null; cambiato = true; suona('giusto'); }
  if ((g.stress || 0) >= 100) { g.crolli = (g.crolli || 0) + 1; g.stress = 55; g.scadenza -= 3 * min; cambiato = true; suona('sbagliato'); avvisi.push(T('🤯 Troppo stress: hai fissato la parete per tre minuti. Si riparte da lì.', '🤯 Too much stress: you stared at the wall for three minutes. Back to it.')); }
  const nuovi = g.info.filter((x) => x.ps && !x.mio && x.arrivo <= (ora - g.inizio) / min && !(g.notificati || []).includes(x.id));
  if (nuovi.length) { g.notificati = [...(g.notificati || []), ...nuovi.map((x) => x.id)]; cambiato = true; suona('avviso'); const u = nuovi.some((x) => x.prio === 'urgente');
    avvisi.push(TEMI[g.tema]?.colleghi === false ? T(`🚑 Dal PS arriva un altro esame${u ? ' urgente' : ''}. Stanotte ci sei solo tu.`, `🚑 Another ${u ? 'urgent ' : ''}exam from the ED. Tonight there is only you.`) : T(`🚑 Dal PS arriva un altro esame${u ? ' urgente' : ''}: è in lista. Lo prendi tu o lo lasci al collega?`, `🚑 Another ${u ? 'urgent ' : ''}exam from the ED is on the list. Will you take it or leave it to your colleague?`)); }
  if (typeof document !== 'undefined') { const c = document.body.classList; c.toggle('stress-alto', (g.stress || 0) >= 70); clearTimeout(battito.via); battito.via = setTimeout(() => c.remove('stress-alto'), 3500); }
  return cambiato || avvisi.length ? avvisi : null;
}
// ---- guasti del visualizzatore: il prossimo da far partire; mai due vicini né negli ultimi due minuti
export function prossimoGuasto(g) {
  const ora = Date.now() - g.inizio, x = (g.guasti || []).find((y) => !y.fatto && ora >= y.t); if (!x || g.scadenza - Date.now() < 2 * min || ora < (g.guastoDopo || 0)) return null;
  x.fatto = true; g.guastoDopo = ora + 3.5 * min; piu(g, 4); return x.tipo;
}
// ---- due alla volta: ogni tanto, mentre uno parla, ne irrompe un altro. Le coppie sono sempre tra chi non può aspettare e chi può
const GRAVI = new Set(['aggrava', 'bombola', 'stravaso', 'incendio', 'autobus', 'elio', 'fuocorm', 'terremoto', 'rosso', 'zucchero', 'vomito', 'sparito', 'ascensore', 'magneti', 'ignoto', 'irreperibile', 'scambio', 'blackout', 'macchina', 'allagamento', 'allarme', 'iniettore', 'valanga', 'isolamento', 'scala', 'delivery', 'c-allergia', 'c-scivolata', 'c-vero', 'c-critico', 'c-scambio', 'cognome', 'ieri', 'dimesso', 'agitato', 'capodanno', 'c-ieri', 'c-dimesso', 'c-agitato', 'c-negativo']);
const LEGGERI = new Set(['informatore', 'grazie', 'torta', 'selfie', 'pranzo', 'compagnia', 'colomba', 'topi', 'macchinetta', 'stressato', 'indicazioni', 'comeva', 'visita', 'grasso', 'cambioturno', 'chatbot', 'vip', 'giorno', 'caffe', 'anticipo', 'sedia', 'fisico', 'consulto', 'aggiorna', 'appropriato', 'avvocato', 'riunione', 'lastre', 'suocera', 'telefono', 'acciughe', 'sindromerara', 'cambiobloccato', 'dueesami']);
export const gravita = (id) => (GRAVI.has(id) || (/^tc?-/.test(id) && trova(id)?.cat === 'emergenza') ? 3 : LEGGERI.has(id) ? 1 : 2);
export function compagno(g, p) {
  if (g.ritmoId === 'calmo' || p.doppio || p.da || p.prima || gravita(p.id) === 2) return null;
  const fatti = g.imprevisti.filter((y) => y.v != null).length; if (fatti < 2 || fatti - (g.doppi?.at(-1)?.n ?? 0) < 2) return null;
  return g.imprevisti.find((y) => y.v == null && !y.da && y.id !== p.id && gravita(y.id) === 4 - gravita(p.id)) || null;
}
export function dopoDoppio(g, p, q, scelto) {   // scelto = ha ascoltato prima il secondo; chi resta torna subito dopo
  const ora = Date.now() - g.inizio, primo = scelto ? q : p, altro = scelto ? p : q, v = gravita(primo.id) > gravita(altro.id) ? 1 : 0;
  (g.doppi ||= []).push({ a: primo.id, b: altro.id, v, n: g.imprevisti.filter((y) => y.v != null).length }); piu(g, v ? -3 : 6);
  g.imprevisti = g.imprevisti.map((y) => (y.id === q.id ? { ...y, t: ora, prima: 1, doppio: 1 } : y.id === p.id ? { ...y, doppio: 1 } : y));
  const grave = titoloImprevisto(v ? primo.id : altro.id).replace(/[«»"]/g, ''); return v ? T(`✓ Ordine giusto: «${grave}» non poteva aspettare.`, `✓ Right order: "${grave}" could not wait.`) : T(`Ordine sbagliato: «${grave}» non poteva aspettare.`, `Wrong order: "${grave}" could not wait.`);
}
// ---- conseguenze: una scelta sbagliata torna dopo qualche minuto; una giusta, ogni tanto, viene ricambiata
export function dopoImprevisto(g, p, v, scelta = -1, caso = Math.random) {   // scelta = numero della risposta data
  const x = trova(p.id), ora = Date.now() - g.inizio, resta = g.scadenza - Date.now(); if (!x) return;
  piu(g, v === 1 ? -6 : v ? 0 : 12);
  const gu = GUASTI_TURNO.dopo?.(g, p.id, v, caso); if (gu) { if (gu.fine != null) annotaTelefonata(g, GUASTI_TURNO.chiave(p.id), gu.fine, caso()); return; }   // un guasto dura, si risolve e lascia qualcosa
  const st = conUrgenze(g) ? PROVA_URGENZE.esitoStoria?.(p.id, v) : null; if (st != null) { annotaTelefonata(g, PROVA_URGENZE.chiaveStoria(p.id), st, caso()); return; }   // prova: di norma si sa com'è finita, anche se era giusta
  if (x.seguito) return;
  GUASTI_TURNO.finale?.(g, p.id, v, caso);   // com'è finita, al telefono (turno-seguiti.js); se la scelta è sbagliata resta anche la conseguenza
  if (v === 0 && resta > 4 * min && (g.seguiti || 0) < 6) {
    const gio = giocoDi(g), seguiti = gio?.seguiti || (conUrgenze(g) && PROVA_URGENZE.seguiti) || SEGUITI, generale = gio?.generale || 'c-direttore', no = TEMI[g.tema]?.no || [], libera = (y) => !no.includes(y.id) && !g.imprevisti.some((z) => z.id === y.id), s = seguiti.find((y) => (y.da.includes(p.id) || y.da.includes(`${p.id}:${scelta}`)) && libera(y)) || (x.chi === 'direttore' ? null : seguiti.find((y) => y.id === generale && libera(y)));
    if (s) { g.seguiti = (g.seguiti || 0) + 1; g.imprevisti.push({ id: s.id, da: p.id, t: ora + Math.min(resta - 90e3, (2.5 + caso() * 3.5) * min), m: caso() < 0.5 ? 0 : 1 }); }
  }
  if (v === 1 && !g.grazie && caso() < 0.35) g.grazie = { t: Date.now() + (1.5 + caso() * 2.5) * min, chi: x.chi || 'tsrm' };
}
// v: 1 giusta, 0 sbagliata, null persa; senza id era una chiamata qualunque
export function dopoTelefonata(g, id, v) {
  if (!id) { piu(g, 1); return; }
  const y = (g.telefonate ||= []).find((z) => z.id === id && z.v == null); if (y && v == null) { piu(g, 1); return; }   // persa due volte
  if (y) y.v = v; else g.telefonate.push({ id, v }); annotaTelefonata(g, id, v); piu(g, v === 1 ? -4 : v === 0 ? 8 : 10);
}
// confronto con il medico (turno del TSRM): v da 0 a 100
export function dopoConfronto(g, id, r) { (g.medico ||= {})[id] = r; piu(g, r.v >= 75 ? -3 : r.v < 50 ? 5 : 0); }
export const dopoReferto = (g, id) => { (g.fatto ||= {})[id] = Date.now(); piu(g, -4); };
// ---- punti e pagella
const AREA = { l219: 'persone', gdpr: 'persone', com: 'persone', viol: 'persone', doni: 'persone', asten: 'persone', gelli: 'persone', falso: 'persone', claustro: 'persone', cane: 'persone', acog: 'persone', org: 'priorita', maxi: 'priorita', triage: 'priorita', dem: 'priorita', liste: 'priorita', mon: 'priorita', mammo: 'persone', prof: 'persone', latte: 'persone', schermi: 'persone', mater: 'persone', riposo: 'priorita', colon: 'priorita', schiena: 'priorita', hu: 'priorita', flei: 'priorita', polso: 'priorita' };
export const areaDi = (x) => AREA[[].concat(x.rif)[0]] || 'sicurezza';
export function riassunto(g) {   // ciò che serve all'esito: si salva con la sessione chiusa
  const urg = g.info.filter((x) => g.casi.includes(x.id) && x.prio === 'urgente').map((x) => ({ id: x.id, attesa: g.fatto?.[x.id] ? (g.fatto[x.id] - g.inizio) / min - x.arrivo : null }));
  return { seme: g.seme, ...(g.lista ? { lista: g.lista } : {}), tema: g.tema, ritmo: g.ritmoId, daBattere: g.daBattere ?? null, stress: Math.round(g.stress || 0), crolli: g.crolli || 0, pause: (g.pause || []).length, pauseMale: g.pauseMale || 0, telefonate: g.telefonate || [], ...(g.medico ? { medico: Object.fromEntries(Object.entries(g.medico).filter(([id]) => g.casi.includes(id))) } : {}), doppi: (g.doppi || []).map(({ a, b, v }) => ({ a, b, v })), urg,
    ...(conUrgenze(g) ? { urgenze: { casi: Object.fromEntries(Object.entries(g.urg || {}).filter(([id, x]) => g.risultati[id] && x.v != null)), richieste: g.richieste || {} } } : {}),
    ps: g.info.filter((x) => x.ps && g.casi.includes(x.id)).map((x) => x.id), da: Object.fromEntries(g.imprevisti.filter((y) => y.da).map((y) => [y.id, y.da])) };
}
export function puntiTurno(e) {
  const t = e.turno || {}, casi = e.casi.reduce((s, c) => s + (c.punteggio || 0), 0), imp = (e.imprevisti || []).reduce((s, y) => s + (y.v === 1 ? 50 : y.v ? 25 : 0), 0);
  return Math.max(0, Math.round(casi) + imp + 25 * (t.telefonate || []).filter((y) => y.v === 1).length + 20 * (t.doppi || []).filter((y) => y.v).length + Math.round(Object.values(t.medico || {}).reduce((s, y) => s + y.v, 0) * 0.3) + 30 * e.casi.filter((c) => !c.nonSvolto && t.ps?.includes(c.id)).length - 50 * (t.crolli || 0) + (t.urgenze && PROVA_URGENZE.punti ? PROVA_URGENZE.punti(t) : 0));
}
const media = (l) => (l.length ? l.reduce((a, b) => a + b, 0) / l.length : null);
export function pagella(e) {
  const t = e.turno || {}, per = { persone: [], sicurezza: [], priorita: [] };
  for (const y of e.imprevisti || []) { const x = trova(y.id); if (x) per[areaDi(x)].push(y.v * 100); }
  for (const y of t.telefonate || []) { const x = telefonataDi(y.id); if (x) per[x.a].push(y.v === 1 ? 100 : 0); }
  for (const y of t.doppi || []) per.priorita.push(y.v * 100);
  // urgenze: pieno voto entro 15 minuti dall'arrivo, poi scende; zero se non refertate
  const voti = { referti: media(e.casi.map((c) => c.punteggio || 0)), medico: media(Object.values(t.medico || {}).map((y) => y.v)), urgenze: media((t.urg || []).map((u) => (u.attesa == null ? 0 : stringi(100 - Math.max(0, u.attesa - 15) * 3)))), sicurezza: media(per.sicurezza), persone: media(per.persone), priorita: media(per.priorita), ...(t.urgenze && PROVA_URGENZE.voti ? PROVA_URGENZE.voti(t) : {}) };
  const pesi = { referti: 4, segno: 2, comunica: 2, richieste: 2, medico: 2, urgenze: 2, sicurezza: 1.5, persone: 1.25, priorita: 1.25 }, k = Object.keys(pesi).filter((x) => voti[x] != null), tot = k.reduce((s, x) => s + pesi[x], 0);
  return { voti, finale: tot ? Math.round(k.reduce((s, x) => s + voti[x] * pesi[x], 0) / tot / 5) / 2 : 0 };
}
const NOMI = { referti: ['Referti', 'Reports'], segno: ['Reperto segnato', 'Finding marked'], comunica: ['Comunicazione dell\'urgenza', 'Telling the right person'], richieste: ['Appropriatezza delle richieste', 'Appropriateness of requests'], medico: ['Confronto con il medico', 'Working with the doctor'], urgenze: ['Urgenze', 'Emergencies'], sicurezza: ['Sicurezza', 'Safety'], persone: ['Persone e riservatezza', 'People and privacy'], priorita: ['Organizzazione e priorità', 'Organisation and priorities'] };
const CONSIGLI = { segno: ['Prima di leggere le domande, scorri tutte le immagini e decidi dove metteresti il dito.', 'Before reading the questions, scroll through all the images and decide where you would point.'], comunica: ['Al telefono: che cosa, dove, che cosa serve. Poi fatti ripetere.', 'On the phone: what, where, what is needed. Then have it repeated back.'], richieste: ['Per ogni richiesta chiediti: cambierà la cura? C\'è un esame che risponde meglio o con meno radiazioni?', 'For each request ask: will it change treatment? Is there an exam that answers better or with less radiation?'], referti: ['Rivedi qui sotto i casi andati male, uno per uno, con le immagini.', 'Review the cases that went wrong below, one by one, with the images.'], urgenze: ['Apri prima le righe rosse: un\'urgenza ferma pesa più di tre referti ordinari.', 'Open the red rows first: one stalled emergency weighs more than three routine reports.'],
  sicurezza: ['Quando c\'è un dubbio su un paziente o su una macchina, ci si ferma e si controlla.', 'When in doubt about a patient or a scanner, stop and check.'], persone: ['Le notizie si danno di persona, a chi ne ha diritto, e con due parole in più.', 'News is given in person, to those entitled to it, with a couple of extra words.'], priorita: ['Se tutto è urgente, chiedi: chi peggiora se aspetta?', 'If everything is urgent, ask: who gets worse by waiting?'] };
const giudizio = (v) => (v >= 9 ? T('Da primario', 'Chief material') : v >= 7.5 ? T('Turno solido', 'A solid shift') : v >= 6 ? T('Sufficiente, con qualche brivido', 'A pass, with a few shivers') : v >= 4.5 ? T('Da ripassare', 'Needs review') : T('Domani si ricomincia', 'Tomorrow is another day'));
export function htmlPagella(e, esc) {
  const { voti, finale } = pagella(e), t = e.turno || {}, gio = giocoDi(t), nomi = { ...NOMI, ...gio?.nomi }, consigli = { ...CONSIGLI, ...gio?.consigli }, k = en() ? 1 : 0, num = (v) => String(v).replace('.', k ? '.' : ','), col = (v) => (v >= 75 ? 'ok' : v >= 50 ? 'mezza' : 'ko');
  const tel = telefonateFinite(t), presenti = Object.keys(NOMI).filter((a) => voti[a] != null), debole = presenti.reduce((a, b) => (a && voti[a] <= voti[b] ? a : b), null);
  const male = [...(t.urgenze && PROVA_URGENZE.ripassa ? PROVA_URGENZE.ripassa(t, k, (id) => e.casi.find((c) => c.id === id)?.titolo || '') : []), ...Object.entries(t.medico || {}).filter(([, r]) => r.v < 100).map(([id, r]) => gio?.medico?.(id, r, k, e.casi.find((c) => c.id === id)?.titolo || '')), ...(e.imprevisti || []).filter((y) => y.v !== 1).map((y) => { const x = trova(y.id), b = x?.opz.find((o) => o[0] === 1); return x && { t: (['c-direttore', 'tc-coordinatore'].includes(y.id) ? x.titolo[k] : titoloImprevisto(y.id)), da: t.da?.[y.id], g: b[1 + k], p: b[3 + k], r: riferimenti(x).join(' ') }; }),
    ...(t.telefonate || []).filter((y) => y.v !== 1).map((y) => { const x = telefonataDi(y.id); return x && { t: `☎️ ${y.v == null ? T('Chiamata persa', 'Missed call') : T('Telefonata', 'Phone call')}: ${x.t[k]}`, g: x.si[k], p: x.si[2 + k] }; }),
    ...(t.doppi || []).filter((y) => !y.v).map((y) => ({ t: `✋ ${T('Due alla volta', 'Two at once')}: ${titoloImprevisto(y.b)}`, g: T('Prima chi non può aspettare', 'First whoever cannot wait'), p: T(`Hai ascoltato prima «${titoloImprevisto(y.a).replace(/[«»"]/g, '')}», che poteva attendere un minuto.`, `You listened first to "${titoloImprevisto(y.a).replace(/[«»"]/g, '')}", which could have waited a minute.`) }))].filter(Boolean);
  return `<section class="tu-pagella no-tr"><h2>${T('La pagella del turno', 'Your shift report card')}</h2><div class="tu-voto ${finale >= 7.5 ? 'ok' : finale >= 6 ? 'mezza' : 'ko'}"><b>${num(finale)}</b><span>${giudizio(finale)}</span></div>
    <ul class="tu-aree">${presenti.map((a) => `<li><span>${nomi[a][k]}</span><i><em class="${col(voti[a])}" style="width:${Math.round(voti[a])}%"></em></i><b>${num(Math.round(voti[a] / 5) / 2)}</b></li>`).join('')}</ul>
    ${debole && voti[debole] < 90 ? `<p><b>${T('Da dove ripartire:', 'Where to start:')}</b> ${consigli[debole][k]}</p>` : ''}
    <p class="muted small">${T('Stress alla fine', 'Stress at the end')}: ${facciaStress(t.stress)} ${t.stress}% · ${T('pause', 'breaks')}: ${t.pause}${t.crolli ? ` · ${T('crolli', 'meltdowns')}: ${t.crolli} (−${50 * t.crolli} ${T('punti', 'points')})` : ''}${t.ps?.length ? ` · ${T('esami presi dal PS', 'exams taken from the ED')}: ${t.ps.length}` : ''}</p>
    ${t.urgenze && PROVA_URGENZE.racconto ? `<details class="tu-tel tu-storia" open><summary>📖 ${T('La storia del turno', 'The story of the shift')}</summary><ol>${((l) => l.filter((y) => y.v != null).map((y) => `<li value="${y.n}">${y.v === 1 ? '✓' : y.v ? '◐' : '✗'} <b>${y.ora}</b> ${esc(y.t)}${y.c ? ` <small>${T('poi', 'then')}: ${esc(y.c)}</small>` : ''}${y.f ? `<br><span class="muted">${esc(y.f)}</span>` : ''}</li>`).join('') + (l.some((y) => y.v == null) ? `<li style="list-style:none" class="muted">${T(`Capitoli che non hai visto: ${l.filter((y) => y.v == null).length} su ${l.length}.`, `Chapters you have not seen: ${l.filter((y) => y.v == null).length} of ${l.length}.`)}</li>` : ''))(PROVA_URGENZE.racconto(e, k, titoloImprevisto))}</ol></details>` : ''}
    ${tel.length ? `<details class="tu-tel"><summary>☎️ ${T('Com\'è finita: le telefonate di oggi', 'How it ended: today\'s phone calls')} (${tel.length})</summary><ul>${tel.map((y) => `<li>${y.v ? '✓' : '✗'} ${esc(SEGUITI_TELEFONO[y.id][y.v ? 'si' : 'no'][k])}</li>`).join('')}</ul></details>` : ''}
    ${male.length ? `<details class="tu-ripassa"><summary>${T('Da ripassare', 'To review')} (${male.length})</summary>${male.map((x) => `<div><b>${esc(x.t)}</b>${x.da ? ` <small>${T('conseguenza di', 'consequence of')} «${esc(titoloImprevisto(x.da))}»</small>` : ''}<p><b>${T('La scelta migliore:', 'The best choice:')}</b> ${esc(x.g)}. ${esc(x.p)}</p>${x.r ? `<p class="muted small">${esc(x.r)}</p>` : ''}${x.h ? `<p class="muted small">${x.h.map((y) => `<a href="${esc(y.u)}" target="_blank" rel="noopener">${esc(y.t)}</a>`).join(' · ')}</p>` : ''}</div>`).join('')}</details>` : ''}</section>`;
}
// ---- sfida tra colleghi: il link ripete casi, esami in arrivo e imprevisti (le conseguenze dipendono dalle scelte)
export const linkSfida = (e, p) => linkGioco(rottaTurno(e.turno).split('/')[2], 'sfida', codiceSfida(e, p));
export const codiceSfida = (e, p) => `${e.turno.seme}-${e.turno.tema}-${e.turno.ritmo}-${Math.min(9999, p)}${e.turno.lista ? `-${e.turno.lista}` : ''}`;
export function testoSfida(e, p) { const chi = giocoDi(e.turno) ? T(' da TSRM', ' as a radiographer') : ''; return T(`Ho fatto un turno${chi} su Quiz Radiologia: ${p} punti, voto ${String(pagella(e).finale).replace('.', ',')}. Stessi casi e stessi imprevisti per te: ce la fai a battermi? `, `I did a shift${chi} on Quiz Radiologia: ${p} points, grade ${pagella(e).finale}. Same cases and same events for you: can you beat me? `); }
export async function condividiSfida(e, p, msg) {
  const link = linkSfida(e, p), testo = testoSfida(e, p);
  if (navigator.share && matchMedia('(pointer:coarse)').matches) { try { await navigator.share({ text: testo, url: link }); return; } catch (x) { if (x.name === 'AbortError') return; } }
  let ok = true; try { await navigator.clipboard.writeText(testo + link); } catch { ok = false; }
  msg.textContent = ok ? T('✓ Testo e link copiati: incollali dove vuoi.', '✓ Text and link copied: paste them wherever you like.') : link;
}
