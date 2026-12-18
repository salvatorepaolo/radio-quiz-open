/* Casi SIRM (17/12/2026), PROTOTIPO solo per l'amministratore: nessuna pagina pubblica, nessun caso esce davvero.
   Obiettivo: preparare la collaborazione con la SIRM (un caso alla settimana fornito dalle sezioni di studio).
   L'amministratore sceglie i casi, per ognuno indica la sezione SIRM che lo fornisce, la data e l'ora di uscita (ora di
   Roma) e una nota. La soluzione si vede subito dopo la risposta, come in tutti i casi: nessuna data per la soluzione. Il calendario si esporta in un file (radio-quiz-sirm.json, con i
   pacchetti dei casi degli autori accanto, web/sirm.js) e si reimporta, anche in un'altra installazione.
   Dove sta: nelle impostazioni del servizio (M.leggiImpostazioni / M.scriviImpostazioni, chiave «sirm»), quindi uguale
   sul sito, nelle istanze e on premise. GET /api/impostazioni non la mostra (solo i campi «pubblici» scelti lì).
   Le date di uscita per ora sono solo un programma: lo «stato» (da programmare, programmato, uscito) è calcolato per
   l'amministratore e non cambia nulla per gli iscritti.
   Rotte (solo amministratore): GET  /api/sirm            calendario + catalogo dei casi tra cui scegliere
                                POST /api/sirm            { voci: [...] } sostituisce il calendario (dopo i controlli)
                                GET  /api/sirm/esporta    il calendario come file radio-quiz-sirm.json */
import { casoEsportabile } from './pacchetti.mjs';
export const FORMATO_SIRM = 'radio-quiz-sirm', VERSIONE_SIRM = 1, FUSO = 'Europe/Rome', MAX_VOCI = 260;
const ID_OK = /^[A-Za-z0-9_-]{1,64}$/;
const DATA_ORA = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})$/;
const testo = (t, n) => String(t ?? '').replace(/[\u0000-\u001f<>]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, n);
// sezioni di studio proposte nell'elenco (si può scrivere anche altro: l'elenco ufficiale lo fornirà la SIRM)
export const SEZIONI_SIRM = ['Cardioradiologia', 'Neuroradiologia', 'Radiologia toracica', 'Radiologia addominale e gastroenterologica',
  'Radiologia genito-urinaria', 'Radiologia muscolo-scheletrica', 'Senologia', 'Radiologia pediatrica', 'Radiologia d\'urgenza',
  'Radiologia oncologica', 'Radiologia del capo e del collo', 'Radiologia interventistica', 'Radiologia vascolare', 'Ecografia',
  'Risonanza magnetica', 'Tomografia computerizzata', 'Mezzi di contrasto', 'Informatica e intelligenza artificiale',
  'Radiologia odontostomatologica', 'Radiologia forense', 'SIRM Giovani'];

// data e ora valide nel formato dei campi «datetime-local» (YYYY-MM-DDTHH:MM), oppure vuota
export function dataOraOk(s) {
  if (s === '' || s == null) return true;
  const m = DATA_ORA.exec(String(s)); if (!m) return false;
  const [, a, me, g, h, mi] = m.map(Number), d = new Date(Date.UTC(a, me - 1, g, h, mi));
  return a >= 2025 && a <= 2100 && d.getUTCMonth() === me - 1 && d.getUTCDate() === g && h < 24 && mi < 60;
}
// adesso, come ora di Roma nello stesso formato (le date del calendario sono scritte in ora di Roma)
export function adessoRoma(d = new Date()) {
  const p = Object.fromEntries(new Intl.DateTimeFormat('en-GB', { timeZone: FUSO, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' })
    .formatToParts(d).map((x) => [x.type, x.value]));
  return `${p.year}-${p.month}-${p.day}T${p.hour}:${p.minute}`;
}
// stato di una voce rispetto all'ora data (solo informativo: il prototipo non pubblica nulla)
export function statoVoce(v, adesso = adessoRoma()) {
  if (!v.uscita) return 'da-programmare';
  return adesso < v.uscita ? 'programmato' : 'uscito';
}
// controlli sul calendario mandato dal browser: voci pulite, ordinate per uscita, e l'elenco degli errori (in italiano)
export function normalizzaVoci(lista) {
  const errori = [], voci = [], visti = new Set();
  if (!Array.isArray(lista)) return { voci, errori: ['Calendario mancante.'] };
  if (lista.length > MAX_VOCI) errori.push(`Troppi casi: al massimo ${MAX_VOCI}.`);
  for (const [i, x] of lista.slice(0, MAX_VOCI).entries()) {
    const n = i + 1, id = String(x?.id || '').trim();
    if (!ID_OK.test(id) || /^conc-/i.test(id)) { errori.push(`Riga ${n}: codice del caso non valido.`); continue; }
    if (visti.has(id)) { errori.push(`Riga ${n}: il caso ${id} è già nel calendario.`); continue; }
    visti.add(id);
    const uscita = String(x.uscita || '');
    if (!dataOraOk(uscita)) errori.push(`Riga ${n} (${id}): data e ora di uscita non valide.`);
    voci.push({ id, sezione: testo(x.sezione, 80), uscita, note: testo(x.note, 500) });
  }
  voci.sort((a, b) => (a.uscita || '9999').localeCompare(b.uscita || '9999') || a.id.localeCompare(b.id));
  return { voci, errori };
}
// avvisi che non bloccano il salvataggio: due uscite nello stesso giorno, casi che non ci sono, casi nascosti
export function avvisi(voci, casi) {
  const out = [], perGiorno = new Map();
  for (const v of voci) if (v.uscita) { const g = v.uscita.slice(0, 10); perGiorno.set(g, [...(perGiorno.get(g) || []), v.id]); }
  for (const [g, ids] of perGiorno) if (ids.length > 1) out.push(`Il ${g.split('-').reverse().join('/')} escono ${ids.length} casi (${ids.join(', ')}).`);
  for (const v of voci) { const c = casi.get(v.id); if (!c) out.push(`Il caso ${v.id} non c'è in questa installazione: importalo da disco.`); }
  return out;
}
const scheda = (c) => (c ? { titolo: c.titoloInterno || c.titolo || c.id, modalita: c.modalita || '', distretto: c.distretto || '', visibile: c.visibile !== false,
  bozza: (!!c.bozza || c.visibile === false) && !c.sirm, sirm: !!c.sirm, esportabile: casoEsportabile(c), archivio: c.fonte?.archivio || '',
  ...(c.sirm ? { revisioneSirm: c.revisione_sirm?.data ? { da: c.revisione_sirm.da || '', data: c.revisione_sirm.data } : null } : {}) } : null);   // 18/12: revisione del revisore SIRM

export async function gestisciSirm({ parti, metodo, dati, admin, lettore = false, M, json }) {
  if (parti[1] !== 'sirm') return null;
  // 17/12/2026: il «profilo SIRM» (dato dall'amministratore a un account) fa tutto nella sezione, come l'amministratore
  if (!admin && !lettore) return json(403, { errore: 'Sezione riservata all\'amministratore e al profilo SIRM.' });
  if (!M.leggiImpostazioni || !M.scriviImpostazioni) return json(501, { errore: 'non disponibile' });
  const imp = (await M.leggiImpostazioni().catch(() => null)) || {};
  const sirm = imp.sirm || { voci: [] };
  const casi = new Map((await M.elencoCasi()).map((c) => [c.id, c]));
  const risposta = (s) => {
    const adesso = adessoRoma();
    return { prototipo: true, pubblico: false, fuso: FUSO, adesso, aggiornato: s.aggiornato || '', sezioni: SEZIONI_SIRM,
      voci: s.voci.map((v) => ({ ...v, stato: statoVoce(v, adesso), caso: scheda(casi.get(v.id)) })),
      avvisi: avvisi(s.voci, casi),
      catalogo: [...casi.values()].map((c) => ({ id: c.id, ...scheda(c) })).sort((a, b) => a.titolo.localeCompare(b.titolo, 'it')) };
  };
  if (parti.length === 2 && metodo === 'GET') return json(200, risposta(sirm));
  if (parti.length === 2 && metodo === 'POST') {
    const { voci, errori } = normalizzaVoci(dati?.voci);
    if (errori.length) return json(400, { errore: errori.slice(0, 8).join(' '), errori });
    const nuovo = { voci, aggiornato: adessoRoma() };
    await M.scriviImpostazioni({ ...((await M.leggiImpostazioni().catch(() => null)) || {}), sirm: nuovo });
    return json(200, risposta(nuovo));
  }
  if (parti.length === 3 && parti[2] === 'esporta' && metodo === 'GET') {
    const doc = { formato: FORMATO_SIRM, versione: VERSIONE_SIRM, esportato: new Date().toISOString(), fuso: FUSO,
      nota: 'Calendario dei casi SIRM (prototipo). Date e ore in ora di Roma. I casi degli autori sono nelle cartelle accanto (radio-quiz-caso.json); i casi degli archivi pubblici si ritrovano con il loro codice.',
      voci: sirm.voci.map((v) => ({ ...v, titolo: scheda(casi.get(v.id))?.titolo || '', esportabile: !!scheda(casi.get(v.id))?.esportabile })) };
    return { stato: 200, headers: { 'content-type': 'application/json; charset=utf-8', 'content-disposition': 'attachment; filename="radio-quiz-sirm.json"', 'cache-control': 'no-store' }, corpo: JSON.stringify(doc, null, 1) };
  }
  return json(404, { errore: 'non trovato' });
}
