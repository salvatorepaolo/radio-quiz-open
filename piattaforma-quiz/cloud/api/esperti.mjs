// SPDX-License-Identifier: EUPL-1.2
// 27/12/2026: community dei radiologi esperti (richiesta dell'utente). Solo nel sito pubblico, mai nelle piattaforme delle aziende.
// - Si diventa esperti chiedendolo dal proprio profilo; approva l'amministratore. L'approvazione NON dà il permesso di autore
//   (che apre tutti i casi): l'esperto carica, controlla, pubblica e ritira solo i casi suoi, che escono con la sua firma.
// - Pagina pubblica facoltativa, spenta all'inizio: foto, struttura, casi firmati, casi rivisti, aperture. Ogni voce si toglie.
// - Secondo parere: un caso non ancora pubblicato si mostra ai soli esperti; ognuno scrive la sua lettura e solo dopo vede le altre.
// - Attestato annuale di autore o revisore: numero di casi ricontato a ogni apertura del link, senza valore ECM.
// Dati: campo «esperto» dell'account; campo «parere» del caso; letture in M.pareriDi / scriviParere / eliminaParere.
import { randomBytes } from 'node:crypto';
import { commentatoPubblico, chiHaCaricato, motivoNonPubblicabile, commentoDi } from './commentati.mjs';

export const VOCI_PAGINA = ['foto', 'struttura', 'casi', 'revisioni', 'aperture'];
export const CERTEZZE = ['sicuro', 'probabile', 'ipotesi'];
const SLUG = /^esperto-[a-z0-9-]{3,70}$/;
export const eSlug = (s) => SLUG.test(String(s || ''));
const testo = (t, n) => String(t ?? '').replace(/[\u0000-\u001f<>]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, n);
const testoRighe = (t, n) => String(t ?? '').replace(/\r/g, '').replace(/[\u0000-\u0009\u000b-\u001f<>]/g, ' ').trim().slice(0, n);
const ora16 = () => new Date().toISOString().slice(0, 16).replace('T', ' ');
const escH = (t) => String(t ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const vivo = (a) => !!a && a.attivo !== false && a.stato !== 'attesa';
export const eEsperto = (a) => vivo(a) && a.esperto?.stato === 'approvato';
// il caso è di questo esperto: solo le proposte sue (codice «prop-…»), mai i casi della piattaforma
export const casoDiEsperto = (io, c) => eEsperto(io) && !!c?.proposta && c.proposta.da === io.id && chiHaCaricato(c) === io.id;
export const nuovoSlug = (nome) => `esperto-${String(nome || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 50) || 'radiologo'}-${randomBytes(3).toString('hex')}`;
const link = (t) => { try { const u = new URL(String(t || '').trim()); return u.protocol === 'https:' && !u.username ? u.href.slice(0, 200) : ''; } catch { return ''; } };
const pubblicato = (c) => !c.riservato && !c.riservato && (commentatoPubblico(c) || (c.visibile !== false && !c.commentato));
const dataCaso = (c) => String(c.proposta?.esito || (c.anonimato?.registro || [])[0]?.data || c.proposta?.data || '').slice(0, 10);
const firmati = (casi, id) => casi.filter((c) => c.condiviso === id && !c.redazione && pubblicato(c)).sort((x, y) => dataCaso(y).localeCompare(dataCaso(x)));
const rivisti = (casi, id) => casi.filter((c) => c.revisione?.account === id && c.revisione.esito === 'confermato' && !c.riservato && !c.riservato);

// aperture dei casi: somma dei conteggi anonimi già esistenti («caso:<id>»), tenuta 10 minuti
let APERTURE = null;
async function aperture(M) {
  if (APERTURE?.M === M.statVisite && Date.now() - APERTURE.t < 600000) return APERTURE.per;
  const per = {};
  for (const r of M.statVisite ? await M.statVisite('2026-01-01').catch(() => []) : []) if (r.voce.startsWith('caso:')) per[r.voce.slice(5)] = (per[r.voce.slice(5)] || 0) + r.n;
  APERTURE = { M: M.statVisite, t: Date.now(), per };
  return per;
}
export async function paginaDi(M, a, casi) {
  const e = a.esperto, si = (v) => e.mostra?.[v] !== false, miei = firmati(casi, a.id), ap = si('aperture') ? await aperture(M) : {};
  return { slug: e.slug, nome: String(a.nome || '').slice(0, 120), specialita: e.specialita || '', bio: e.bio || '', ...(e.link && e.mostraLink ? { link: e.link } : {}),
    ...(si('struttura') && e.struttura ? { struttura: e.struttura } : {}),
    ...(si('casi') ? { casi: miei.map((c) => ({ id: c.id, titolo: c.titolo || c.id, modalita: c.modalita || '', distretto: c.distretto || '', data: dataCaso(c), ...(c.commentato ? { commentato: true } : {}), ...(si('aperture') ? { aperture: ap[c.id] || 0 } : {}) })) } : {}),
    ...(si('revisioni') ? { rivisti: rivisti(casi, a.id).length } : {}), ...(si('aperture') ? { aperture: miei.reduce((t, c) => t + (ap[c.id] || 0), 0) } : {}) };
}
const conPagina = (a) => eEsperto(a) && a.esperto.pagina === true && eSlug(a.esperto.slug);
const fotoDi = async (M, a) => (a.esperto.mostra?.foto === false ? '' : a.avatarFoto && M.leggiAvatar ? await M.leggiAvatar(a.id).catch(() => '') : a.avatar || '');

// ---- attestato annuale: { t: 'x', i: '2026-autore', a: account, n: nome } firmato come gli altri attestati
export const ID_ANNUALE = /^20\d{2}-(autore|revisore)$/;
export function contoAnnuale(casi, account, i) {
  if (!ID_ANNUALE.test(String(i || ''))) return 0;
  const [anno, ruolo] = i.split('-');
  return ruolo === 'autore' ? firmati(casi, account).filter((c) => dataCaso(c).startsWith(anno)).length
    : rivisti(casi, account).filter((c) => String(c.revisione.data || '').startsWith(anno)).length;
}
export const fraseAnnuale = (nome, i, n) => { const [anno, r] = i.split('-');
  return r === 'autore' ? `${nome} nel ${anno} ha pubblicato ${n} ${n === 1 ? 'caso' : 'casi'} su Quiz Radiologia` : `${nome} nel ${anno} ha rivisto ${n} ${n === 1 ? 'caso' : 'casi'} su Quiz Radiologia`; };
const guscio = (base, url, img, titolo, descr, corpo, extra = '') => `<!doctype html><html lang="it"><head><meta charset="utf-8"><title>${escH(titolo)}</title>
<meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><meta name="description" content="${escH(descr)}">
<meta property="og:type" content="website"><meta property="og:site_name" content="Quiz Radiologia"><meta property="og:locale" content="it_IT"><meta property="og:title" content="${escH(titolo)}"><meta property="og:description" content="${escH(descr)}">
<meta property="og:url" content="${escH(url)}"><meta property="og:image" content="${escH(base + img)}"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta property="og:image:alt" content="Quiz Radiologia">
<meta name="twitter:card" content="summary_large_image"><meta name="twitter:title" content="${escH(titolo)}"><meta name="twitter:description" content="${escH(descr)}"><meta name="twitter:image" content="${escH(base + img)}">${extra}
<style>body{margin:0;font-family:system-ui,-apple-system,"Segoe UI",sans-serif;background:#f4f6f9;color:#1b2430}main{max-width:640px;margin:6vh auto;padding:0 18px}.att{background:#fff;border:1px solid #d9e0ea;border-radius:14px;padding:30px 28px}
.marca{color:#1d62bd;font-weight:700;font-size:14px}h1{font-size:24px;line-height:1.3;margin:14px 0 10px}.muted{color:#5b6576;font-size:14px;line-height:1.5}a.b{display:inline-block;margin-top:14px;background:#1d62bd;color:#fff;text-decoration:none;padding:13px 18px;border-radius:8px;font-weight:600}</style></head><body><main><div class="att">${corpo}</div></main></body></html>`;
export function paginaAnnuale(nome, i, n, codice, base) {
  const ok = n > 0, titolo = ok ? fraseAnnuale(nome, i, n) : 'Attestato non verificabile · Quiz Radiologia';
  const descr = ok ? 'Attestato annuale di Quiz Radiologia, formazione gratuita in diagnostica per immagini. Senza valore ECM.' : 'Il link è sbagliato, l\'account è stato cancellato o i casi non lo confermano più.';
  return guscio(base, `${base}/a/${codice}`, '/img/attestato.jpg', titolo, descr, `<div class="marca">Quiz Radiologia · attestato annuale</div><h1>${escH(titolo)}</h1><p>${ok ? '✓ Numero ricontato adesso sui casi della piattaforma.' : escH(descr)}</p>
<p class="muted">Il nome è quello scelto da chi condivide l'attestato. Attività volontaria e gratuita: non dà crediti ECM e non è una certificazione professionale.</p><a class="b" href="${escH(base)}/#/community">Scopri la community</a>`);
}
// link da condividere radio-quiz.it/a/esperto-…: anteprima per i social e rimando alla pagina
export async function paginaCondivisa(M, slug, base) {
  const a = (await M.elencoAccount()).find((x) => conPagina(x) && x.esperto.slug === slug);
  if (!a) return { stato: 404, corpo: guscio(base, base, '/img/condivisione.jpg', 'Pagina non disponibile · Quiz Radiologia', 'Questa pagina è chiusa o non esiste.', `<div class="marca">Quiz Radiologia</div><h1>Pagina non disponibile</h1><p>È stata chiusa dal suo autore oppure il link è sbagliato.</p><a class="b" href="${escH(base)}/#/community">Vai alla community</a>`) };
  const p = await paginaDi(M, a, await M.elencoCasi()), n = p.casi?.length || 0, url = `${base}/#/community/${slug}`, titolo = `${p.nome} · Community di Quiz Radiologia`;
  const descr = [p.specialita, p.struttura, n ? `${n} ${n === 1 ? 'caso condiviso' : 'casi condivisi'}` : ''].filter(Boolean).join(' · ') || 'Casi di diagnostica per immagini, gratis e nel visualizzatore DICOM.';
  return { stato: 200, corpo: guscio(base, `${base}/a/${slug}`, '/img/condivisione.jpg', titolo, descr, `<div class="marca">Quiz Radiologia · community</div><h1>${escH(p.nome)}</h1><p>${escH(descr)}</p><a class="b" href="${escH(url)}">Apri la pagina</a>`, `<meta http-equiv="refresh" content="0; url=${escH(url)}">`) };
}

// ---- secondo parere: caso visibile ai soli esperti finché è aperto
export const parereAperto = (c) => !!c?.parere && c.parere.stato === 'aperto' && c.visibile === false && c.commentato === true;
export const vedeCaso = (io, c) => casoDiEsperto(io, c) || (eEsperto(io) && parereAperto(c));
const letture = async (M, c, nomi) => (await M.pareriDi(c.id)).filter((x) => x.dal >= c.parere.data).sort((x, y) => x.data.localeCompare(y.data)).map((x) => ({ nome: nomi.get(x.account) || 'Un collega', testo: x.testo, certezza: x.certezza, data: x.data, _a: x.account }));
// quello che riceve chi apre il caso: la spiegazione dell'autore e le letture degli altri solo dopo la propria
export async function rispostaCaso(M, io, c) {
  const mio = c.proposta?.da === io.id, nomi = new Map((await M.elencoAccount()).filter(vivo).map((a) => [a.id, a.nome])), l = await letture(M, c, nomi), mia = l.find((x) => x._a === io.id), vede = mio || !!mia;
  const pul = ({ _a, ...x }) => ({ ...x, ...(_a === io.id ? { mia: true } : {}) });
  return { ...(vede ? { commento: commentoDi(c, c.riferimenti || []) } : {}), parere: { quesito: c.parere.quesito, da: nomi.get(c.proposta?.da) || 'Un collega', mio, n: l.length, ...(vede ? { letture: l.map(pul) } : {}) } };
}
// account cancellato: via le sue letture; caso cancellato: via le letture del caso
export async function dimentica(M, account) { if (M.eliminaParere) for (const c of await M.elencoCasi()) if (c.parere) await M.eliminaParere(c.id, account).catch(() => {}); }
export async function dimenticaCaso(M, id) { if (M.pareriDi) for (const x of await M.pareriDi(id).catch(() => [])) await M.eliminaParere(id, x.account).catch(() => {}); }
export async function datiPersonaliEsperto(M, io) {
  const out = []; if (M.pareriDi) for (const c of await M.elencoCasi()) if (c.parere) out.push(...(await M.pareriDi(c.id)).filter((x) => x.account === io.id).map((x) => ({ caso: c.id, testo: x.testo, certezza: x.certezza, data: x.data })));
  return out;
}

// H = { pulisci (toglie i dati personali da un testo), corpoEmail, radice, firma (codice firmato), pubblico }
export async function gestisciEsperti({ parti, metodo, dati, io, M, json, cfg, H }) {
  const id = String(parti[2] || ''), base = H.radice(cfg.indirizzo);
  if (H.pubblico) {
    if (metodo !== 'GET' || parti.length > 3) return null;
    if (!id) {
      const [acc, casi] = await Promise.all([M.elencoAccount(), M.elencoCasi()]);
      const l = await Promise.all(acc.filter(conPagina).map(async (a) => { const { casi: c, bio, ...p } = await paginaDi(M, a, casi); return { ...p, n: c ? c.length : null }; }));
      return json(200, l.sort((x, y) => (y.n || 0) - (x.n || 0) || x.nome.localeCompare(y.nome, 'it')));
    }
    if (!eSlug(id)) return null;
    const a = (await M.elencoAccount()).find((x) => conPagina(x) && x.esperto.slug === id);
    if (!a) return json(404, { errore: 'Questa pagina è chiusa o non esiste.' });
    return json(200, { ...(await paginaDi(M, a, await M.elencoCasi())), avatar: await fotoDi(M, a) });
  }
  const admin = io.ruolo === 'admin';
  const manda = async (a, oggetto, righe, dove, pulsante) => { if (cfg.inviaEmail && a) await cfg.inviaEmail(a, oggetto, H.corpoEmail(righe, base + dove, { pulsante, piede: 'Ricevi questo messaggio per la tua richiesta nella community di Quiz Radiologia.' })).catch((e) => console.error('email', e?.message || e)); };

  // ---- richieste: solo l'amministratore
  if (id === 'richieste') {
    if (!admin) return json(403, { errore: 'solo l\'amministratore' });
    if (metodo === 'GET') return json(200, (await M.elencoAccount()).filter((a) => a.esperto?.stato).map((a) => ({ id: a.id, nome: a.nome, email: a.email || '', categoria: a.categoria || '', stato: a.esperto.stato, data: a.esperto.data || '', struttura: a.esperto.struttura || '',
      specialita: a.esperto.specialita || '', nota: a.esperto.nota || '', link: a.esperto.link || '', motivo: a.esperto.motivo || '', pagina: conPagina(a) ? a.esperto.slug : '' })).sort((x, y) => (x.stato === 'richiesto' ? 0 : 1) - (y.stato === 'richiesto' ? 0 : 1) || y.data.localeCompare(x.data)));
    const a = await M.leggiAccount(String(parti[3] || '')).catch(() => null);
    if (!a?.esperto) return json(404, { errore: 'richiesta non trovata' });
    if (dati.esito === 'approva') {
      const e = { ...a.esperto, stato: 'approvato', approvato: ora16(), slug: eSlug(a.esperto.slug) ? a.esperto.slug : nuovoSlug(a.nome) }; delete e.motivo;
      await M.scriviAccount({ ...a, esperto: e });
      await manda(a.email, 'Benvenuto tra gli esperti di Quiz Radiologia', [`Ciao ${a.nome},`, 'la tua richiesta è stata approvata: ora puoi caricare i tuoi casi, controllarli e pubblicarli con la tua firma.', 'La tua pagina pubblica è spenta: la accendi tu, scegliendo che cosa mostrare. Puoi anche leggere i casi difficili dei colleghi e chiedere un secondo parere didattico.'], '/#/community/io', 'Apri il tuo spazio');
      return json(200, { ok: true });
    }
    if (dati.esito === 'rifiuta' || dati.esito === 'revoca') {
      const motivo = testo(dati.motivo, 400); if (motivo.length < 3) return json(400, { errore: 'Scrivi il motivo: lo legge chi ha fatto la richiesta.' });
      await M.scriviAccount({ ...a, esperto: { ...a.esperto, stato: 'rifiutato', motivo, pagina: false } });
      if (dati.esito === 'revoca') for (const c of await M.elencoCasi()) if (parereAperto(c) && c.proposta?.da === a.id) await M.scriviCaso(c.id, { ...c, parere: { ...c.parere, stato: 'chiuso' } });
      await manda(a.email, 'La tua richiesta alla community di Quiz Radiologia', [`Ciao ${a.nome},`, dati.esito === 'revoca' ? 'il tuo profilo di esperto è stato sospeso.' : 'per ora non abbiamo approvato la tua richiesta di diventare esperto.', `Motivo: ${motivo}`, 'Il tuo account resta attivo e puoi inviare una nuova richiesta dal profilo.'], '/#/profilo', 'Apri il profilo');
      return json(200, { ok: true });
    }
    return json(400, { errore: 'esito non valido' });
  }
  if (admin) return json(400, { errore: 'Serve un account personale: l\'amministratore gestisce solo le richieste.' });

  // ---- il mio spazio
  if (id === 'io' && metodo === 'GET') {
    const e = io.esperto || {}, casi = await M.elencoCasi(), anni = [];
    const oggi = Number(ora16().slice(0, 4));
    for (let y = oggi; y >= 2026; y--) for (const r of ['autore', 'revisore']) { const n = contoAnnuale(casi, io.id, `${y}-${r}`); if (n) anni.push({ id: `${y}-${r}`, anno: y, ruolo: r, n }); }
    const out = { stato: e.stato || '', nome: io.nome || '', data: e.data || '', motivo: e.motivo || '', struttura: e.struttura || io.sede || '', specialita: e.specialita || '', bio: e.bio || '', link: e.link || '', attestati: anni };
    if (!eEsperto(io)) return json(200, out);
    const miei = casi.filter((c) => casoDiEsperto(io, c)).sort((x, y) => String(y.proposta.data).localeCompare(String(x.proposta.data)));
    const lista = []; for (const c of miei) lista.push({ id: c.id, titolo: c.titolo || c.id, data: String(c.proposta.data || '').slice(0, 10), stato: pubblicato(c) ? 'pubblicato' : c.proposta.stato === 'rifiutata' ? 'rifiutato' : parereAperto(c) ? 'parere' : 'bozza', controllo: c.proposta.controllo?.esito || '', commentato: c.commentato === true,
      ...(c.proposta.stato === 'rifiutata' ? { motivo: c.proposta.motivo || '' } : {}), quesito: c.quesito || '', spiegazione: c.spiegazione || '', diagnosi: c.titolo_interno || '', ...(c.parere ? { letture: (await M.pareriDi(c.id)).filter((x) => x.dal >= c.parere.data).length } : {}) });
    return json(200, { ...out, slug: e.slug, pagina: e.pagina === true, mostraLink: e.mostraLink === true, mostra: Object.fromEntries(VOCI_PAGINA.map((v) => [v, e.mostra?.[v] !== false])), indirizzo: `${base}/a/${e.slug}`, casi: lista });
  }
  if (id === 'richiesta' && metodo === 'POST') {
    if (eEsperto(io)) return json(409, { errore: 'Sei già tra gli esperti.' });
    if (io.esperto?.stato === 'richiesto') return json(409, { errore: 'La tua richiesta è già in attesa.' });
    if (io.esperto?.stato === 'rifiutato' && String(io.esperto.data || '').slice(0, 10) === ora16().slice(0, 10)) return json(429, { errore: 'Puoi inviare una nuova richiesta da domani.' });
    const struttura = testo(dati.struttura, 120), specialita = testo(dati.specialita, 80), nota = testo(dati.nota, 600), l = link(dati.link);
    if (struttura.length < 3 || specialita.length < 3) return json(400, { errore: 'Scrivi dove lavori e di che cosa ti occupi.' });
    if (dati.link && !l) return json(400, { errore: 'Il link deve cominciare con https://' });
    if (dati.dichiaro !== true) return json(400, { errore: 'Conferma che i dati sono veri.' });
    await M.scriviAccount({ ...io, esperto: { ...(io.esperto || {}), stato: 'richiesto', data: ora16(), struttura, specialita, nota, link: l, pagina: false } });
    await manda(cfg.avvisiA, `Quiz Radiologia: ${testo(io.nome, 80)} chiede di diventare esperto`, [`${io.nome} (${io.email || 'nessuna email'}) chiede di entrare tra gli esperti.`, `Struttura: ${struttura}`, `Si occupa di: ${specialita}`, ...(l ? [`Link: ${l}`] : []), ...(nota ? [`Nota: ${nota}`] : [])], '/#/community/richieste', 'Apri le richieste');
    return json(200, { ok: true });
  }
  // attestato annuale: anche per autori e revisori che non sono esperti
  if (id === 'attestato' && metodo === 'POST') {
    const i = String(dati.id || ''), nome = testo(dati.nome, 80) || testo(io.nome, 80), n = contoAnnuale(await M.elencoCasi(), io.id, i);
    if (!cfg.segreto || !n) return json(400, { errore: 'Per quest\'anno non risultano casi.' });
    const codice = H.firma({ a: io.id, t: 'x', i, n: nome });
    return json(200, { codice, link: `${base}/a/${codice}`, frase: fraseAnnuale(nome, i, n) });
  }
  if (!eEsperto(io)) return json(403, { errore: 'Questa parte è per gli esperti: chiedilo dal tuo profilo.' });
  if (id === 'pagina' && metodo === 'POST') {
    const e = { ...io.esperto };
    if (typeof dati.pagina === 'boolean') e.pagina = dati.pagina;
    for (const [k, n] of [['struttura', 120], ['specialita', 80], ['bio', 600]]) if (typeof dati[k] === 'string') e[k] = testo(H.pulisci(dati[k]), n);
    if (typeof dati.link === 'string') { const l = link(dati.link); if (dati.link && !l) return json(400, { errore: 'Il link deve cominciare con https://' }); e.link = l; }
    if (typeof dati.mostraLink === 'boolean') e.mostraLink = dati.mostraLink;
    if (dati.mostra && typeof dati.mostra === 'object') e.mostra = Object.fromEntries(VOCI_PAGINA.map((v) => [v, typeof dati.mostra[v] === 'boolean' ? dati.mostra[v] : e.mostra?.[v] !== false]));
    await M.scriviAccount({ ...io, esperto: e });
    return json(200, { ok: true, pagina: e.pagina === true });
  }
  // ---- i miei casi: testi, pubblicazione, ritiro, secondo parere
  if (id === 'casi' && metodo === 'POST') {
    const c = await M.leggiCaso(String(parti[3] || '')).catch(() => null);
    if (!c || !casoDiEsperto(io, { ...c, id: parti[3] })) return json(404, { errore: 'caso non trovato' });
    const cid = String(parti[3]), salva = (x) => M.scriviCaso(cid, x), controllato = c.proposta.controllo?.esito === 'ok';
    if (c.proposta.stato === 'rifiutata') return json(403, { errore: 'Questo caso è stato fermato dalla revisione: leggi il motivo e caricane uno nuovo.' });
    if (dati.azione === 'controllo') {
      if (pubblicato(c)) return json(409, { errore: 'Il caso è già pubblicato.' });
      const n = (x) => Math.max(0, Math.min(1e6, Math.round(+x || 0))), ok = dati.esito === 'ok' && dati.conferma === true && n(dati.file) > 0;
      await salva({ ...c, proposta: { ...c.proposta, controllo: { esito: ok ? 'ok' : 'problemi', data: ora16(), docente: io.nome || '', file: n(dati.file), immagini: n(dati.immagini), zone: n(dati.zone) } } });
      return json(200, { ok });
    }
    if (dati.azione === 'testi') {
      const x = { ...c };
      for (const [k, campo, n] of [['titolo', 'titolo', 200], ['quesito', 'quesito', 1000], ['diagnosi', 'titolo_interno', 200]]) if (typeof dati[k] === 'string') x[campo] = testo(H.pulisci(dati[k]), n);
      if (typeof dati.spiegazione === 'string') x.spiegazione = testoRighe(H.pulisci(dati.spiegazione), 8000);
      if (!x.titolo) return json(400, { errore: 'Scrivi il titolo.' });
      const m = pubblicato(c) ? motivoNonPubblicabile(x) : ''; if (m) return json(400, { errore: m });
      await salva(x); return json(200, { ok: true });
    }
    if (dati.azione === 'ritira') { if (!pubblicato(c)) return json(409, { errore: 'Il caso non è pubblicato.' }); await salva({ ...c, visibile: false }); return json(200, { ok: true }); }
    if (!['pubblica', 'parere'].includes(dati.azione)) return json(400, { errore: 'azione non valida' });
    if (c.commentato !== true) return json(400, { errore: 'I casi con le domande li prepara un autore della piattaforma. Per pubblicare da solo carica un caso «Solo spiegazione».' });
    if (!controllato) return json(400, { errore: 'Prima controlla che le immagini siano anonime.' });
    if (dati.azione === 'parere') {
      if (pubblicato(c)) return json(409, { errore: 'Il caso è già pubblicato, con la spiegazione: ritiralo prima di chiedere un parere.' });
      const quesito = testo(H.pulisci(dati.quesito), 500); if (quesito.length < 10) return json(400, { errore: 'Scrivi che cosa vuoi chiedere ai colleghi.' });
      if (dati.didattico !== true) return json(400, { errore: 'Conferma che il caso è concluso e che il confronto è solo didattico.' });
      await salva({ ...c, visibile: false, parere: { stato: 'aperto', quesito, data: parereAperto(c) ? c.parere.data : new Date().toISOString() } });
      return json(200, { ok: true });
    }
    const m = motivoNonPubblicabile(c); if (m) return json(400, { errore: m });
    await salva({ ...c, visibile: true, condiviso: io.id, ...(c.parere ? { parere: { ...c.parere, stato: 'chiuso' } } : {}), proposta: { ...c.proposta, stato: 'approvata', esito: c.proposta.stato === 'approvata' && c.proposta.esito ? c.proposta.esito : ora16(), docente: io.nome || '' } });
    return json(200, { ok: true, link: `${base}/c/${cid}` });
  }
  // ---- secondi pareri aperti
  if (id === 'pareri') {
    if (!M.pareriDi) return json(501, { errore: 'non disponibile' });
    if (metodo === 'GET') {
      const nomi = new Map((await M.elencoAccount()).filter(vivo).map((a) => [a.id, a.nome])), out = [];
      for (const c of (await M.elencoCasi()).filter(parereAperto)) { const l = (await M.pareriDi(c.id)).filter((x) => x.dal >= c.parere.data); out.push({ id: c.id, titolo: c.titolo || c.id, modalita: c.modalita || '', distretto: c.distretto || '', quesito: c.parere.quesito, da: nomi.get(c.proposta?.da) || 'Un collega', data: c.parere.data.slice(0, 10), letture: l.length, mio: c.proposta?.da === io.id, letto: l.some((x) => x.account === io.id) }); }
      return json(200, out.sort((x, y) => x.letto - y.letto || y.data.localeCompare(x.data)));
    }
    const cid = String(parti[3] || ''), c = await M.leggiCaso(cid).catch(() => null);
    if (!parereAperto(c)) return json(404, { errore: 'Questo parere è chiuso.' });
    if (c.proposta?.da === io.id) return json(400, { errore: 'È un tuo caso: aspetta le letture dei colleghi.' });
    if ((await M.pareriDi(cid)).some((x) => x.account === io.id && x.dal >= c.parere.data)) return json(409, { errore: 'Hai già dato la tua lettura.' });
    const t = testoRighe(H.pulisci(dati.testo), 3000); if (t.length < 15) return json(400, { errore: 'Scrivi la tua lettura (almeno una riga).' });
    if (!CERTEZZE.includes(dati.certezza)) return json(400, { errore: 'Indica quanto sei sicuro.' });
    await M.scriviParere(cid, { account: io.id, testo: t, certezza: dati.certezza, data: ora16(), dal: new Date().toISOString() });
    const aut = await M.leggiAccount(c.proposta.da).catch(() => null);
    if (vivo(aut) && aut.avvisi !== false) await manda(aut.email, 'Un collega ha letto il tuo caso', [`Ciao ${aut.nome},`, `${io.nome} ha dato la sua lettura del caso «${c.titolo || cid}».`], `/#/caso/${cid}`, 'Leggi la risposta');
    return json(200, { ok: true });
  }
  return json(404, { errore: 'percorso non valido' });
}
