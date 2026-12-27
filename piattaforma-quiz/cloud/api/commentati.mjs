// SPDX-License-Identifier: EUPL-1.2
// 26/12/2026: casi commentati, nome di chi condivide e spazio degli autori.
// - Caso commentato (campo «commentato»): un autore condivide un esame con la spiegazione, senza domande, come una lezione. Sta in una
//   sezione sua (#/commentati), si apre anche senza accesso nel sito pubblico e resta fuori da elenco, esami, sfide, percorsi e statistiche:
//   per questo visibile() in logica.mjs lo esclude, come i casi riservati.
// - Nome di chi condivide (campo «condiviso» = id dell'account): solo se lui lo ha scelto; il nome si legge dall'account a ogni apertura,
//   quindi segue i cambi di nome e sparisce se l'account viene cancellato. L'id non esce mai dal server.
// - Spazio (campo «spazio» = { id dell'account: byte }): file come sono salvati, cioè già compressi. Al più 10 GB per autore sul sito.
export const LIMITE_AUTORE = 10e9, SOGLIA_AVVISO = 80;
// 27/12: spazio totale su S3 (Dashboard): avviso a 80 GB, spesa ritenuta sostenibile fino a 100; 50 GB sono compresi nel piano CloudFront Pro.
// «prezzo»: stima in dollari per GB al mese (S3 Standard), solo per dare l'ordine di grandezza. Non blocca i caricamenti: avvisa
export const SPAZIO_TOTALE = { limite: 100e9, avviso: 80e9, compresi: 50e9, prezzo: 0.025 };
export const commentatoPubblico = (c) => !!c && c.commentato === true && c.visibile !== false && !c.riservato;
export const chiHaCaricato = (c) => (c?.anonimato?.registro || []).find((v) => v.azione === 'caricamento' || v.azione === 'importazione')?.da || c?.proposta?.da || '';
export const testoLibero = (t) => String(t || '').trim();
export const motivoNonPubblicabile = (c) => (testoLibero(c.spiegazione).length >= 20 ? '' : 'Per condividerlo senza domande scrivi la spiegazione (almeno una riga). Puoi salvarlo come bozza.');

// campo «redazione»: esempi preparati dal progetto (dal Mac, con il supporto dell'IA): mai presentati come il caso di un collega
export const REDAZIONE = 'Quiz Radiologia';
export async function nomeCondiviso(M, c) {
  if (c?.redazione === true) return REDAZIONE;
  if (!c?.condiviso || !M.leggiAccount) return '';
  const a = await M.leggiAccount(c.condiviso).catch(() => null);
  return a && a.attivo !== false && a.stato !== 'attesa' ? String(a.nome || '').slice(0, 120) : '';
}
// quello che si vede con «Mostra la spiegazione»
export const commentoDi = (c, riferimenti) => ({ spiegazione: c.spiegazione || '', ...(c.titolo_interno ? { diagnosi: c.titolo_interno } : {}), ...(c.vista ? { vista: c.vista } : {}),
  ...(c.regola ? { regola: c.regola } : {}), ...(c.lezione ? { lezione: c.lezione } : {}), ...(c.esito_clinico ? { esitoClinico: c.esito_clinico } : {}), ...(c.fonte ? { fonte: c.fonte } : {}), riferimenti });

// 27/12: chi ha la pagina pubblica nella community (accesa da lui) si raggiunge dal suo caso
const paginaPubblica = (a) => (a.esperto?.stato === 'approvato' && a.esperto.pagina === true && a.esperto.slug ? { pagina: a.esperto.slug } : {});
export async function elencoCommentati(M) {
  const l = (await M.elencoCasi()).filter(commentatoPubblico);
  const nomi = new Map(l.some((c) => c.condiviso) ? (await M.elencoAccount()).filter((a) => a.attivo !== false && a.stato !== 'attesa').map((a) => [a.id, a]) : []);
  return l.map((c) => ({ id: c.id, titolo: c.titolo || c.id, modalita: c.modalita || '', distretto: c.distretto || '', quesito: c.quesito || '',
    ...(c.redazione === true ? { da: REDAZIONE, esempio: true } : nomi.get(c.condiviso)?.nome ? { da: String(nomi.get(c.condiviso).nome).slice(0, 120), ...paginaPubblica(nomi.get(c.condiviso)) } : {}), data: String((c.anonimato?.registro || [])[0]?.data || c.proposta?.data || '').slice(0, 10) }))
    .sort((x, y) => y.data.localeCompare(x.data) || (x.id < y.id ? -1 : 1));
}

// ---- spazio
const MISURATI = new Map();   // casi caricati prima del 26/12, senza «spazio»: misurati una volta finché la funzione resta calda
export async function dimensioniCaso(M, id) { return (M.dimensioni ? await M.dimensioni(id).catch(() => null) : null) || {}; }
const somma = (o, soli = null) => (soli || Object.keys(o)).reduce((t, f) => t + (Number(o[f]) || 0), 0);
export async function byteDi(M, id, files) { return somma(await dimensioniCaso(M, id), files); }
export async function spazioPerAutore(M, soloDi = '') {
  const per = {}, aggiungi = (a, b) => { if (!a || a === 'admin') return; const x = (per[a] ||= { byte: 0, casi: 0 }); x.byte += b; x.casi++; };
  for (const c of await M.elencoCasi()) {
    if (c.spazio && typeof c.spazio === 'object') { for (const [a, b] of Object.entries(c.spazio)) aggiungi(a, Number(b) || 0); continue; }
    const a = chiHaCaricato(c); if (!a || a === 'admin' || (soloDi && a !== soloDi)) continue;
    const k = c.id + '#' + (c.anonimato?.registro || []).length;
    if (!MISURATI.has(k)) MISURATI.set(k, await byteDi(M, c.id));
    aggiungi(a, MISURATI.get(k));
  }
  return per;
}
// file tolti: lo spazio scende a chi li aveva caricati (se sono in più, prima al primo che ha caricato il caso)
export function togliSpazio(spazio, c, byte) {
  if (!spazio) return undefined;
  const s = { ...spazio }, primo = chiHaCaricato(c); let resto = byte;
  for (const a of [primo, ...Object.keys(s)]) { const t = Math.min(resto, s[a] || 0); if (t > 0) { s[a] -= t; resto -= t; } }
  return s;
}
export const testoLimite = (limite) => `Hai raggiunto il limite di ${Math.round(limite / 1e8) / 10} GB per autore. Elimina un caso o delle immagini che non servono più, oppure scrivici da «Segnalazioni».`;
