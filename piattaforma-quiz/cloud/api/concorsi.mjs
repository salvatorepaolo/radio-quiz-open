/* Concorsi con correzione anonima (14/12/2026): radiologia e anatomia patologica (anche con i vetrini dei casi).
   - Commissione: account con il permesso «commissione» (dato dall'amministratore) e amministratore. Chi crea il concorso
     ne è il presidente e sceglie gli altri commissari. Prepara il concorso: casi sorteggiati caricati da un disco esterno
     (chiavetta USB, pacchetti esportati: api/pacchetti.mjs), strumenti del visualizzatore concessi ai candidati, tipo di
     correzione (scelta multipla, referto, referto strutturato o misto, caso per caso), punti di ogni caso, durata, soglia.
   - Candidati: inseriti a mano dalla commissione. Nome, cognome e data di nascita si cifrano NEL BROWSER con la chiave
     pubblica del concorso (ECDH P-256 + HKDF-SHA256 + AES-256-GCM): il server conserva solo la «busta» cifrata. La chiave
     privata (chiave di apertura, 43 caratteri) la riceve solo il presidente alla creazione e va custodita in busta chiusa.
   - Ogni candidato ha due codici: il codice di ACCESSO (sul biglietto consegnato al candidato: con quello entra) e l'id del
     COMPITO (mai stampato, mai mostrato accanto all'accesso): correzione e graduatoria usano solo l'id del compito.
   - Prova: il candidato entra con codice del concorso e codice di accesso, senza account; vede i casi senza soluzioni,
     risponde e consegna. Una sola sessione per codice (un nuovo accesso chiude la precedente). Tempo dal comando «avvia».
   - Correzione: la commissione vede le risposte per id del compito. Scelta multipla: punti calcolati dalla chiave del caso
     (la commissione può cambiarli con una motivazione). Referto e referto strutturato: voto solo della commissione, senza
     punteggi automatici. «Chiudi la correzione» fissa i voti (impronta SHA-256); solo dopo, con la chiave di apertura, si
     aprono le buste e si abbinano i dati anagrafici agli id dei compiti. Graduatoria con id del compito e punteggio.
   - Registro (verbale) di ogni passaggio, con data, ora e chi l'ha fatto.
   Archivio: M.elencoConcorsi, M.leggiConcorso, M.scriviConcorso, M.candidatiConcorso, M.scriviCandidatoConcorso,
             M.risposteConcorso, M.scriviRispostaConcorso, M.votiConcorso, M.scriviVotoConcorso. */
import { createHash, createHmac, createECDH, createDecipheriv, hkdfSync, randomInt, timingSafeEqual } from 'node:crypto';

export const CODICE_CONC = /^[A-HJ-NP-Z2-9]{6}$/, CODICE_CAND = /^[A-HJ-NP-Z2-9]{8}$/;
const ALFABETO = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';      // niente O/0, I/1: si legge e si detta senza errori
export const nuovoCodice = (n) => Array.from({ length: n }, () => ALFABETO[randomInt(ALFABETO.length)]).join('');
export const MAX_AVVISI = 50;   // 30/12: avvisi della commissione ai candidati durante la prova
export const MAX_CASI = 60, MAX_CANDIDATI = 3000, MAX_COMMISSARI = 10, MAX_REFERTO = 20000;
export const STATI = ['preparazione', 'in corso', 'terminata', 'corretto', 'graduatoria'];
export const TIPI_CORREZIONE = ['scelta', 'referto', 'strutturato', 'misto'];
export const TIPI_CASO = ['scelta', 'referto', 'strutturato'];
// strumenti del visualizzatore che la commissione può concedere (scorrere, finestra, zoom, spostamento e cine ci sono sempre)
export const GRUPPI_STRUMENTI = ['misure', 'mpr', 'lente', 'elaborazione', 'confronto', 'aiuti'];
export const INFO_HKDF = 'radio-quiz-concorso-v1';
const ora16 = () => new Date().toISOString().slice(0, 16).replace('T', ' ');
const testo = (t, n) => String(t ?? '').replace(/[\u0000-\u001f<>]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, n);
const b64u = (b) => Buffer.from(b).toString('base64url');
const da64u = (s) => Buffer.from(String(s || ''), 'base64url');
const num = (x, min, max, def) => { const v = Number(x); return Number.isFinite(v) ? Math.min(max, Math.max(min, v)) : def; };
const arrotonda = (x) => Math.round(x * 100) / 100;

export const tipoCaso = (x, k) => (x.correzione === 'misto' ? (TIPI_CASO.includes(x.casi?.[k]?.tipo) ? x.casi[k].tipo : 'scelta') : x.correzione);
export const membro = (x, io, admin) => !!x && !!io && (admin || x.presidente === io.id || (x.commissione || []).includes(io.id));
export const presidente = (x, io, admin) => !!x && !!io && (admin || x.presidente === io.id);
// 30/12: tempo aggiuntivo del singolo candidato (cand.extra, minuti), deciso dal presidente: DSA, disabilità, un guasto al computer
export const MAX_EXTRA = 480;
export const fineProva = (x, cand = null) => (x?.avvio && x.durata ? new Date(Date.parse(x.avvio) + (x.durata + (cand?.extra || 0)) * 60e3).toISOString() : '');
// la prova accetta risposte: concorso avviato e tempo non scaduto (un minuto di tolleranza per la rete)
export const provaAperta = (x, adesso = Date.now(), cand = null) => x?.stato === 'in corso' && (!x.durata || adesso <= Date.parse(fineProva(x, cand)) + 60e3);

// chiave pubblica del concorso (JWK P-256: x e y in base64url, 32 byte ciascuno)
export function chiavePubblicaValida(k) {
  return !!k && typeof k === 'object' && /^[A-Za-z0-9_-]{43}$/.test(k.x || '') && /^[A-Za-z0-9_-]{43}$/.test(k.y || '');
}
export const bustaValida = (b) => !!b && typeof b === 'object' && /^[A-Za-z0-9_-]{87}$/.test(b.e || '') && /^[A-Za-z0-9_-]{16}$/.test(b.iv || '')
  && typeof b.ct === 'string' && /^[A-Za-z0-9_-]{24,3000}$/.test(b.ct);
// apertura di una busta con la chiave privata (d, base64url): stessa costruzione del browser (web/concorsi.js, sigilla)
export function apriBusta(d, busta) {
  const ec = createECDH('prime256v1'); ec.setPrivateKey(da64u(d));
  const segreto = ec.computeSecret(da64u(busta.e));
  const chiave = Buffer.from(hkdfSync('sha256', segreto, Buffer.alloc(0), INFO_HKDF, 32));
  const ct = da64u(busta.ct), tag = ct.subarray(ct.length - 16), dati = ct.subarray(0, ct.length - 16);
  const dc = createDecipheriv('aes-256-gcm', chiave, da64u(busta.iv), { authTagLength: 16 }); dc.setAuthTag(tag);   // 16/12: lunghezza del tag fissata (semgrep gcm-no-tag-length)
  return JSON.parse(Buffer.concat([dc.update(dati), dc.final()]).toString('utf8'));
}
// la chiave di apertura corrisponde alla chiave pubblica del concorso?
export function chiaveCorrisponde(d, pub) {
  try {
    if (!/^[A-Za-z0-9_-]{43}$/.test(String(d || ''))) return false;
    const ec = createECDH('prime256v1'); ec.setPrivateKey(da64u(d));
    const p = ec.getPublicKey();
    return b64u(p.subarray(1, 33)) === pub.x && b64u(p.subarray(33, 65)) === pub.y;
  } catch { return false; }
}
export const pulisciAnagrafica = (a) => ({ cognome: testo(a?.cognome, 80), nome: testo(a?.nome, 80), nascita: testo(a?.nascita, 20), ...(a?.documento ? { documento: testo(a.documento, 60) } : {}) });

export const titoloNeutro = (c) => [c?.modalita, c?.distretto].filter(Boolean).join(' · ') || 'Caso';
// il caso come lo vede il candidato: testi e (solo per la scelta multipla) le opzioni, mai soluzioni, note o fonte
export function casoCandidato(caso, tipo, strumenti = []) {
  const s = new Set(strumenti);
  return {
    // titolo neutro: il titolo del caso può suggerire il reperto («TC del torace: nodulo polmonare»)
    id: caso.id, titolo: titoloNeutro(caso), modalita: caso.modalita || '', distretto: caso.distretto || '', quesito: caso.quesito || '',
    anamnesi: caso.anamnesi || '', domanda: caso.domanda || '',
    ...(tipo === 'scelta' ? {
      sezioni: (caso.sezioni || []).map((z) => ({ nome: z.nome || '', domanda: z.domanda || '', ...(z.singola ? { singola: true } : {}) })),
      opzioni: (caso.opzioni || []).map((o) => ({ testo: o.testo || '', ...(Number.isInteger(o.sezione) ? { sezione: o.sezione } : {}) })) } : { sezioni: [], opzioni: [] }),
    ...(caso.richiesta ? { richiesta: caso.richiesta } : {}), ...(caso.precedenti?.length ? { precedenti: caso.precedenti } : {}),
    ...(caso.studi_info?.length ? { studi_info: caso.studi_info } : {}),
    serie_iniziale: Number.isInteger(caso.serie_iniziale) ? caso.serie_iniziale : null, riquadri: caso.riquadri || 0,
    disposizione: caso.disposizione || [], serie_nascoste: caso.serie_nascoste || [],
    // senza «aiuti» niente segmentazioni IA già calcolate, riconoscimento anatomico, score e calcolatori
    ...(s.has('aiuti') ? {} : { ia: false, anatomia: false, score: false }), scelte: tipo === 'scelta' ? undefined : false,
    concorso: true,
  };
}
// punti della scelta multipla dalla chiave del caso: stessa formula della piattaforma (valuta), riportata ai punti del caso
export const puntiScelta = (valuta, caso, scelte, punti) => arrotonda((valuta(caso, scelte || []).punteggio / 100) * punti);
// voto di un compito su un caso: per la scelta multipla quello calcolato, salvo correzione motivata della commissione;
// per referto e strutturato solo quello della commissione (null = da correggere); senza risposta: 0
export function votoCompito(x, k, caso, risposta, voto, valuta) {
  const punti = x.casi[k]?.punti ?? 10, tipo = tipoCaso(x, k);
  if (voto && Number.isFinite(voto.voto)) return { voto: voto.voto, da: 'commissione', nota: voto.nota || '' };
  if (!risposta || (tipo === 'scelta' ? !(risposta.scelte || []).length : !String(risposta.referto || '').trim())) return { voto: 0, da: 'nessuna risposta' };
  if (tipo === 'scelta') return { voto: puntiScelta(valuta, caso, risposta.scelte, punti), da: 'chiave' };
  return { voto: null, da: '' };
}
// ordine stabile ma mescolato dei compiti in correzione (per caso): nessuno legge sempre per primo lo stesso candidato
export const ordineCorrezione = (compiti, id) => [...compiti].sort((a, b) => createHash('sha256').update(id + a).digest('hex').localeCompare(createHash('sha256').update(id + b).digest('hex')));
// impronta dei voti alla chiusura della correzione: cambia se cambia anche un solo voto
export function improntaVoti(righe) {
  const h = createHash('sha256');
  for (const r of [...righe].sort((a, b) => a.compito.localeCompare(b.compito))) h.update(`${r.compito}:${r.voti.map((v) => v ?? '-').join(',')}\n`);
  return h.digest('hex');
}
// tabella dei voti: per ogni compito (candidati presenti) i voti caso per caso e il totale
export function tabellaVoti(x, candidati, risposte, voti, casi, valuta) {
  const R = new Map(risposte.map((r) => [`${r.compito}#${r.idx}`, r])), W = new Map(voti.map((v) => [`${v.compito}#${v.idx}`, v]));
  return candidati.map((c) => {
    const presente = !!c.primoAccesso || risposte.some((r) => r.compito === c.compito);
    const det = x.casi.map((_, k) => (presente ? votoCompito(x, k, casi.get(x.casi[k].id), R.get(`${c.compito}#${k}`), W.get(`${c.compito}#${k}`), valuta) : { voto: 0, da: 'assente' }));
    const vv = det.map((d) => d.voto);
    return { compito: c.compito, presente, consegnato: !!c.consegnato, voti: vv, dettagli: det, mancanti: vv.filter((v) => v === null).length,
      totale: arrotonda(vv.reduce((a, b) => a + (b || 0), 0)) };
  });
}
// graduatoria: presenti per punteggio decrescente (pari merito con la stessa posizione), poi gli assenti
export function graduatoria(tab, soglia = 0, anagrafica = null) {
  const pres = tab.filter((r) => r.presente).sort((a, b) => b.totale - a.totale || a.compito.localeCompare(b.compito));
  let pos = 0, prima = null;
  const out = pres.map((r, i) => { if (r.totale !== prima) { pos = i + 1; prima = r.totale; } return { posizione: pos, ...r, idoneo: r.totale >= (soglia || 0) }; });
  for (const r of tab.filter((x) => !x.presente)) out.push({ posizione: null, ...r, idoneo: false, assente: true });
  return out.map(({ dettagli, mancanti, ...r }) => ({ ...r, ...(anagrafica?.[r.compito] ? { anagrafica: anagrafica[r.compito] } : {}) }));
}
// sessione del candidato (cookie «qcc», solo per /api/concorsi): concorso~accesso~sessione~scadenza~firma
export const firmaSessione = (segreto, s) => createHmac('sha256', String(segreto)).update('concorso:' + s).digest('base64url');
export function leggiSessioneCandidato(segreto, cookie) {
  const v = /(?:^|;\s*)qcc=([^;]+)/.exec(cookie || '')?.[1]; if (!v) return null;
  const p = v.split('~'); if (p.length !== 5) return null;
  const [c, a, s, scad, f] = p, atteso = firmaSessione(segreto, `${c}~${a}~${s}~${scad}`);
  if (!CODICE_CONC.test(c) || !CODICE_CAND.test(a) || !(+scad > Date.now() / 1000)) return null;
  const x = Buffer.from(f), y = Buffer.from(atteso); if (x.length !== y.length || !timingSafeEqual(x, y)) return null;
  return { concorso: c, accesso: a, sessione: s };
}
function voce(x, io, azione, dettagli = '') {
  x.registro = [...(x.registro || []), { quando: new Date().toISOString(), chi: io?.nome || io?.id || 'candidato', azione, ...(dettagli ? { dettagli: String(dettagli).slice(0, 400) } : {}) }].slice(-1000);
}
export const registra = voce;
// riepilogo del concorso per la commissione (mai le buste, mai l'abbinamento accesso → compito)
function vistaCommissione(x, io, admin, candidati = null) {
  return { codice: x.codice, titolo: x.titolo, ente: x.ente || '', data: x.data || '', stato: x.stato, creato: x.creato, presidente: x.presidente, nomePresidente: x.nomePresidente || '',
    commissione: x.commissione || [], nomiCommissione: x.nomiCommissione || [], correzione: x.correzione, strumenti: x.strumenti || [], durata: x.durata || 0, soglia: x.soglia || 0,
    avvio: x.avvio || '', fine: fineProva(x), adesso: new Date().toISOString(), avvisi: x.avvisi || [], termine: x.termine || '', impronta: x.impronta || '', aperto: !!x.abbinamento,
    casi: (x.casi || []).map((c, k) => ({ ...c, tipo: tipoCaso(x, k) })), registro: x.registro || [], sonoPresidente: presidente(x, io, admin), chiave: x.chiave,
    ...(candidati ? { candidati: candidati.length, presenti: candidati.filter((c) => c.primoAccesso).length, consegnati: candidati.filter((c) => c.consegnato).length,
      // chi ha tempo in più e non ha ancora consegnato: quanti e fino a quando (chi termina la prova deve saperlo)
      conExtra: candidati.filter((c) => c.extra && !c.consegnato).length, fineUltima: candidati.filter((c) => c.extra && !c.consegnato).map((c) => fineProva(x, c)).sort().pop() || '',
      // codici di accesso con lo stato, solo finché la prova non è finita (per aiutare chi non riesce a entrare)
      ...(['preparazione', 'in corso'].includes(x.stato) ? { accessi: candidati.map((c) => ({ accesso: c.accesso, creato: c.creato, entrato: !!c.primoAccesso, consegnato: !!c.consegnato, ...(c.extra ? { extra: c.extra } : {}) })).sort((a, b) => a.creato.localeCompare(b.creato)) } : {}) } : {}) };
}

/* Rotte: pubbliche (candidato): POST /api/concorsi/accesso, GET /api/concorsi/prova, GET /api/concorsi/prova/caso/<k>,
   POST /api/concorsi/prova/risposta, POST /api/concorsi/prova/consegna, POST /api/concorsi/prova/esci.
   Commissione: GET /api/concorsi, GET /api/concorsi/commissari, POST /api/concorsi, GET /api/concorsi/<C>,
   POST /api/concorsi/<C>/impostazioni | candidati | comando | avviso | tempo | voto | chiudi-correzione | apri | togli-caso | elimina,
   GET /api/concorsi/<C>/correzione | caso/<k> | graduatoria.  H: funzioni di logica.mjs (valuta, cookieCaso…). */
export async function gestisciConcorsi({ parti, metodo, dati, req, io, admin, M, json, cfg, H, pubblico }) {
  if (parti[1] !== 'concorsi' || !M.leggiConcorso) return null;
  const opz = `HttpOnly; SameSite=Strict${cfg.sicuro === false ? '' : '; Secure'}`;
  const casoMem = new Map(); const leggiCaso = async (id) => { if (!casoMem.has(id)) casoMem.set(id, await M.leggiCaso(id).catch(() => null)); return casoMem.get(id); };
  // immagini del caso: la commissione (con accesso) riceve «qc» con tutte le serie; il candidato, senza account, «qo»
  // (lo stesso cookie dei casi di prova, che la guardia di CloudFront accetta senza accesso), senza le serie nascoste
  const cookieImmagini = async (caso, candidato) => {
    const nasc = candidato && Array.isArray(caso.serie_nascoste) ? caso.serie_nascoste : [], nome = candidato ? 'qo' : 'qc';
    const serie = nasc.length && M.leggiSerie ? await M.leggiSerie(caso.id).catch(() => null) : null;
    const val = H.cookieCaso(cfg.segreto, caso.id, nasc.length ? H.cartelleNascoste(serie, nasc) : [], undefined, nome);
    return `${nome}=${val}; Path=/casi/${caso.id}; Max-Age=43200; HttpOnly; SameSite=Lax${cfg.sicuro === false ? '' : '; Secure'}`;
  };

  // ---------------- candidato (nessun account)
  if (pubblico) {
    if (parti[2] === 'accesso' && metodo === 'POST') {
      const c = String(dati.concorso || '').toUpperCase().replace(/[\s-]/g, ''), a = String(dati.codice || '').toUpperCase().replace(/[\s-]/g, '');
      if (!CODICE_CONC.test(c) || !CODICE_CAND.test(a)) return json(400, { errore: 'Controlla i due codici.' });
      const x = await M.leggiConcorso(c); const cand = x ? await M.leggiCandidatoConcorso(c, a) : null;
      if (!x || !cand) { await new Promise((r) => setTimeout(r, 400)); return json(404, { errore: 'Codici non riconosciuti.' }); }
      if (x.stato === 'preparazione') return json(409, { errore: 'La prova non è ancora cominciata: attendi l\'avvio della commissione.' });
      if (!provaAperta(x, Date.now(), cand)) return json(409, { errore: 'La prova è terminata.' });
      if (cand.consegnato) return json(409, { errore: 'Hai già consegnato il compito.' });
      const sess = nuovoCodice(10), scad = Math.floor(Date.now() / 1000) + 12 * 3600, s = `${c}~${a}~${sess}~${scad}`;
      await M.scriviCandidatoConcorso(c, { ...cand, sessione: sess, primoAccesso: cand.primoAccesso || new Date().toISOString(), ultimoAccesso: new Date().toISOString(), accessi: (cand.accessi || 0) + 1 });
      return json(200, { ok: true }, { 'set-cookie': `qcc=${s}~${firmaSessione(cfg.segreto, s)}; Path=/api/concorsi; Max-Age=43200; ${opz}` });
    }
    if (parti[2] !== 'prova') return null;
    const sc = leggiSessioneCandidato(cfg.segreto, req.headers?.cookie);
    const esci = { 'set-cookie': `qcc=; Path=/api/concorsi; Max-Age=0; ${opz}` };
    if (parti[3] === 'esci' && metodo === 'POST') return json(200, { ok: true }, esci);
    if (!sc) return json(401, { errore: 'Entra con il codice del concorso e il tuo codice di accesso.', candidato: true });
    const x = await M.leggiConcorso(sc.concorso), cand = x ? await M.leggiCandidatoConcorso(sc.concorso, sc.accesso) : null;
    if (!x || !cand) return json(401, { errore: 'Codici non più validi.', candidato: true }, esci);
    if (cand.sessione !== sc.sessione) return json(401, { errore: 'Il tuo codice è stato usato per entrare da un altro computer: questa sessione è chiusa. Avvisa la commissione.', candidato: true }, esci);
    const mie = (await M.risposteConcorso(x.codice)).filter((r) => r.compito === cand.compito);
    const stato = () => ({ concorso: x.codice, titolo: x.titolo, ente: x.ente || '', stato: x.stato, aperta: provaAperta(x, Date.now(), cand) && !cand.consegnato, consegnato: !!cand.consegnato,
      fine: fineProva(x, cand), adesso: new Date().toISOString(), avvisi: (x.avvisi || []).map(({ id, quando, testo: t }) => ({ id, quando, testo: t })), strumenti: x.strumenti || [], accesso: cand.accesso,
      casi: x.casi.map((c, k) => ({ idx: k, titolo: c.neutro || '', tipo: tipoCaso(x, k), punti: c.punti, modello: c.modello || '', risposto: mie.some((r) => r.idx === k && ((r.scelte || []).length || String(r.referto || '').trim())) })) });
    if (!parti[3] && metodo === 'GET') return json(200, stato());
    if (!provaAperta(x, Date.now(), cand) || cand.consegnato) return json(409, { errore: cand.consegnato ? 'Hai già consegnato il compito.' : 'La prova è terminata: non si possono più aprire i casi né cambiare le risposte.', ...stato() });
    if (parti[3] === 'caso' && metodo === 'GET') {
      const k = Number(parti[4]); if (!Number.isInteger(k) || !x.casi[k]) return json(404, { errore: 'caso non trovato' });
      const caso = await leggiCaso(x.casi[k].id); if (!caso) return json(404, { errore: 'caso non trovato' });
      const r = mie.find((y) => y.idx === k);
      return json(200, { caso: casoCandidato(caso, tipoCaso(x, k), x.strumenti), tipo: tipoCaso(x, k), punti: x.casi[k].punti, modello: x.casi[k].modello || '',
        risposta: r ? { scelte: r.scelte || [], referto: r.referto || '' } : null }, { 'set-cookie': await cookieImmagini(caso, true) });
    }
    if (parti[3] === 'risposta' && metodo === 'POST') {
      const k = Number(dati.idx); if (!Number.isInteger(k) || !x.casi[k]) return json(400, { errore: 'caso non valido' });
      const tipo = tipoCaso(x, k), caso = await leggiCaso(x.casi[k].id), n = (caso?.opzioni || []).length;
      const scelte = tipo === 'scelta' ? [...new Set((Array.isArray(dati.scelte) ? dati.scelte : []).map(Number).filter((i) => Number.isInteger(i) && i >= 0 && i < n))].sort((a, b) => a - b) : [];
      const referto = tipo === 'scelta' ? '' : String(dati.referto ?? '').replace(/\u0000/g, '').slice(0, MAX_REFERTO);
      await M.scriviRispostaConcorso(x.codice, { compito: cand.compito, idx: k, caso: x.casi[k].id, scelte, referto, quando: new Date().toISOString() });
      return json(200, { ok: true, salvata: new Date().toISOString() });
    }
    if (parti[3] === 'consegna' && metodo === 'POST') {
      await M.scriviCandidatoConcorso(x.codice, { ...cand, consegnato: new Date().toISOString() });
      return json(200, { ok: true }, esci);
    }
    return json(404, { errore: 'non trovato' });
  }

  // ---------------- commissione
  const puoCreare = admin || !!io.commissione;
  if (!parti[2] && metodo === 'GET') {
    const l = (await M.elencoConcorsi()).filter((x) => x.stato !== 'eliminato' && membro(x, io, admin));
    return json(200, { puoCreare, concorsi: l.sort((a, b) => String(b.creato).localeCompare(String(a.creato))).map((x) => ({ codice: x.codice, titolo: x.titolo, ente: x.ente || '', data: x.data || '', stato: x.stato, casi: x.casi.length, presidente: x.nomePresidente || '' })) });
  }
  if (parti[2] === 'commissari' && metodo === 'GET') {
    if (!puoCreare && !(await M.elencoConcorsi()).some((x) => presidente(x, io, admin))) return json(403, { errore: 'solo la commissione' });
    return json(200, (await M.elencoAccount()).filter((a) => a.commissione && a.attivo !== false && a.id !== io.id).map((a) => ({ id: a.id, nome: a.nome || a.id })));
  }
  if (!parti[2] && metodo === 'POST') {
    if (!puoCreare) return json(403, { errore: 'Solo i membri di commissione indicati dall\'amministratore possono creare un concorso.' });
    const titolo = testo(dati.titolo, 200); if (titolo.length < 4) return json(400, { errore: 'Scrivi il titolo del concorso.' });
    if (!chiavePubblicaValida(dati.chiave)) return json(400, { errore: 'Chiave pubblica del concorso mancante.' });
    let c; do c = nuovoCodice(6); while (await M.leggiConcorso(c));
    const x = { codice: c, titolo, ente: testo(dati.ente, 200), data: testo(dati.data, 20), stato: 'preparazione', creato: new Date().toISOString(),
      presidente: io.id, nomePresidente: io.nome || io.id, commissione: [], nomiCommissione: [], correzione: 'scelta', strumenti: ['misure'], durata: 0, soglia: 0, casi: [],
      chiave: { x: dati.chiave.x, y: dati.chiave.y }, registro: [] };
    voce(x, io, 'Concorso creato', `codice ${c}; chiave di apertura consegnata al presidente`);
    await M.scriviConcorso(x);
    return json(200, { ok: true, codice: c });
  }
  const C = String(parti[2] || '').toUpperCase();
  if (!CODICE_CONC.test(C)) return json(404, { errore: 'concorso non trovato' });
  const x = await M.leggiConcorso(C);
  if (!x || x.stato === 'eliminato' || !membro(x, io, admin)) return json(404, { errore: 'concorso non trovato' });
  const az = parti[3] || '', pres = presidente(x, io, admin);
  const candidati = async () => M.candidatiConcorso(C);
  const casiMappa = async () => { const m = new Map(); for (const c of x.casi) m.set(c.id, await leggiCaso(c.id)); return m; };
  const salva = () => M.scriviConcorso(x);

  if (!az && metodo === 'GET') return json(200, vistaCommissione(x, io, admin, await candidati()));
  if (az === 'impostazioni' && metodo === 'POST') {
    if (x.stato !== 'preparazione') return json(409, { errore: 'Il concorso è già cominciato: le impostazioni non si cambiano più.' });
    const cambi = [];
    if (dati.titolo !== undefined) { const t = testo(dati.titolo, 200); if (t.length >= 4) x.titolo = t; }
    if (dati.ente !== undefined) x.ente = testo(dati.ente, 200);
    if (dati.data !== undefined) x.data = testo(dati.data, 20);
    if (TIPI_CORREZIONE.includes(dati.correzione) && dati.correzione !== x.correzione) { x.correzione = dati.correzione; cambi.push('correzione: ' + x.correzione); }
    if (Array.isArray(dati.strumenti)) { const s = GRUPPI_STRUMENTI.filter((g) => dati.strumenti.includes(g)); if (s.join() !== (x.strumenti || []).join()) cambi.push('strumenti: ' + (s.join(', ') || 'solo di base')); x.strumenti = s; }
    if (dati.durata !== undefined) x.durata = Math.round(num(dati.durata, 0, 24 * 60, 0));
    if (dati.soglia !== undefined) x.soglia = num(dati.soglia, 0, 100000, 0);
    if (Array.isArray(dati.commissione) && pres) {
      const tutti = new Map((await M.elencoAccount()).map((a) => [a.id, a]));
      x.commissione = [...new Set(dati.commissione)].filter((id) => typeof id === 'string' && id !== x.presidente && tutti.get(id)?.commissione).slice(0, MAX_COMMISSARI);
      x.nomiCommissione = x.commissione.map((id) => tutti.get(id)?.nome || id);
      cambi.push('commissione: ' + ([x.nomePresidente + ' (presidente)', ...x.nomiCommissione].join(', ')));
    }
    if (Array.isArray(dati.casi)) {
      // ordine, tipo, punti e modello di referto dei casi già caricati (nessun caso nuovo da qui: si caricano dal disco)
      const per = new Map(x.casi.map((c) => [c.id, c]));
      const nuovi = dati.casi.map((d) => { const c = per.get(d?.id); if (!c) return null;
        return { ...c, punti: num(d.punti, 0, 1000, c.punti ?? 10), ...(TIPI_CASO.includes(d.tipo) ? { tipo: d.tipo } : {}), modello: testo(d.modello, 80) }; }).filter(Boolean);
      if (nuovi.length === x.casi.length) x.casi = nuovi;
    }
    if (cambi.length) voce(x, io, 'Impostazioni', cambi.join('; '));
    await salva(); return json(200, vistaCommissione(x, io, admin, await candidati()));
  }
  if (az === 'togli-caso' && metodo === 'POST') {
    if (x.stato !== 'preparazione') return json(409, { errore: 'Il concorso è già cominciato.' });
    const k = Number(dati.idx); if (!x.casi[k]) return json(400, { errore: 'caso non valido' });
    const [c] = x.casi.splice(k, 1);
    if (M.eliminaCaso) await M.eliminaCaso(c.id, { caso: await leggiCaso(c.id), da: io.nome || io.id, quando: ora16() }).catch(() => {});
    voce(x, io, 'Caso tolto', `${c.titolo || c.id}`); await salva();
    return json(200, vistaCommissione(x, io, admin, await candidati()));
  }
  if (az === 'candidati' && metodo === 'POST') {
    if (!['preparazione', 'in corso'].includes(x.stato)) return json(409, { errore: 'La prova è finita: non si aggiungono candidati.' });
    const buste = Array.isArray(dati.buste) ? dati.buste : [];
    if (!buste.length || buste.length > 500 || !buste.every(bustaValida)) return json(400, { errore: 'Dati dei candidati non validi (servono le buste cifrate nel browser).' });
    const gia = await candidati(); if (gia.length + buste.length > MAX_CANDIDATI) return json(400, { errore: `Al più ${MAX_CANDIDATI} candidati.` });
    const usati = new Set(gia.flatMap((c) => [c.accesso, c.compito])), nuovo = () => { let k; do k = nuovoCodice(8); while (usati.has(k)); usati.add(k); return k; };
    const out = [];
    for (const b of buste) {
      const c = { accesso: nuovo(), compito: nuovo(), busta: { e: b.e, iv: b.iv, ct: b.ct }, creato: new Date().toISOString() };
      await M.scriviCandidatoConcorso(C, c); out.push({ accesso: c.accesso });
    }
    voce(x, io, 'Candidati inseriti', `${buste.length} (dati anagrafici cifrati); totale ${gia.length + buste.length}`); await salva();
    return json(200, { ok: true, codici: out });
  }
  if (az === 'comando' && metodo === 'POST') {
    if (!pres) return json(403, { errore: 'Solo il presidente della commissione.' });
    const a = dati.azione;
    if (a === 'avvia') {
      if (x.stato !== 'preparazione') return json(409, { errore: 'Il concorso è già stato avviato.' });
      if (!x.casi.length) return json(400, { errore: 'Carica prima i casi sorteggiati.' });
      if (!(await candidati()).length) return json(400, { errore: 'Inserisci prima i candidati.' });
      x.stato = 'in corso'; x.avvio = new Date().toISOString();
      voce(x, io, 'Prova avviata', `${x.casi.length} casi; ${x.durata ? `durata ${x.durata} minuti, fine alle ${new Date(fineProva(x)).toLocaleTimeString('it-IT', { timeZone: 'Europe/Rome', hour: '2-digit', minute: '2-digit' })} (ora italiana)` : 'senza limite di tempo'}; strumenti: ${(x.strumenti || []).join(', ') || 'solo di base'}`);
    } else if (a === 'termina') {
      if (x.stato !== 'in corso') return json(409, { errore: 'La prova non è in corso.' });
      x.stato = 'terminata'; x.termine = new Date().toISOString();
      const cc = await candidati(); voce(x, io, 'Prova terminata', `presenti ${cc.filter((c) => c.primoAccesso).length} su ${cc.length}; consegnati ${cc.filter((c) => c.consegnato).length}`);
    } else return json(400, { errore: 'comando non valido' });
    await salva(); return json(200, vistaCommissione(x, io, admin, await candidati()));
  }
  // 30/12/2026: tempo aggiuntivo di un candidato, per codice di accesso. Lo decide il presidente e resta nel verbale con il solo
  // codice: il motivo può essere un dato sulla salute, quindi non si chiede e non si scrive qui. In correzione non compare
  if (az === 'tempo' && metodo === 'POST') {
    if (!pres) return json(403, { errore: 'Solo il presidente della commissione.' });
    if (!['preparazione', 'in corso'].includes(x.stato)) return json(409, { errore: 'La prova è finita.' });
    if (!x.durata) return json(409, { errore: 'La prova non ha un limite di tempo: imposta prima la durata.' });
    const minuti = Number(dati.minuti), a = String(dati.accesso || '');
    if (!Number.isInteger(minuti) || minuti < 0 || minuti > MAX_EXTRA) return json(400, { errore: `I minuti in più vanno da 0 a ${MAX_EXTRA}.` });
    const cand = CODICE_CAND.test(a) ? await M.leggiCandidatoConcorso(C, a) : null; if (!cand) return json(404, { errore: 'candidato non trovato' });
    if (cand.consegnato) return json(409, { errore: 'Il candidato ha già consegnato.' });
    if ((cand.extra || 0) !== minuti) {
      const { extra: _, ...resto } = cand; await M.scriviCandidatoConcorso(C, { ...resto, ...(minuti ? { extra: minuti } : {}) });
      voce(x, io, 'Tempo aggiuntivo', `codice di accesso ${a}: ${minuti ? `${minuti} minuti in più` : 'tolto'}`); await salva();
    }
    return json(200, vistaCommissione(x, io, admin, await candidati()));
  }
  // 30/12/2026: avviso a tutti i candidati durante la prova. Uguale per tutti (mai a uno solo: parità e anonimato) e nel verbale
  if (az === 'avviso' && metodo === 'POST') {
    if (x.stato !== 'in corso') return json(409, { errore: 'Gli avvisi si mandano durante la prova.' });
    const t = testo(dati.testo, 400); if (t.length < 3) return json(400, { errore: 'Scrivi il testo dell\'avviso.' });
    if ((x.avvisi || []).length >= MAX_AVVISI) return json(429, { errore: `Al più ${MAX_AVVISI} avvisi per prova.` });
    x.avvisi = [...(x.avvisi || []), { id: nuovoCodice(8), quando: new Date().toISOString(), testo: t, da: io.nome || io.id }];
    voce(x, io, 'Avviso ai candidati', t); await salva();
    return json(200, vistaCommissione(x, io, admin, await candidati()));
  }
  if (az === 'caso' && metodo === 'GET') {   // il caso completo, con la soluzione, per la commissione (e le immagini)
    const k = Number(parti[4]); if (!x.casi[k]) return json(404, { errore: 'caso non trovato' });
    const caso = await leggiCaso(x.casi[k].id); if (!caso) return json(404, { errore: 'caso non trovato' });
    return json(200, { caso, tipo: tipoCaso(x, k), punti: x.casi[k].punti, modello: x.casi[k].modello || '' }, { 'set-cookie': await cookieImmagini(caso) });
  }
  if (az === 'correzione' && metodo === 'GET') {
    if (!['terminata', 'corretto', 'graduatoria'].includes(x.stato)) return json(409, { errore: 'La correzione si apre quando la prova è terminata.' });
    const [cc, rr, vv, casi] = await Promise.all([candidati(), M.risposteConcorso(C), M.votiConcorso(C), casiMappa()]);
    const tab = tabellaVoti(x, cc, rr, vv, casi, H.valuta), R = new Map(rr.map((r) => [`${r.compito}#${r.idx}`, r]));
    const presenti = tab.filter((t) => t.presente).map((t) => t.compito);
    return json(200, { stato: x.stato, impronta: x.impronta || '', mancanti: tab.reduce((a, t) => a + t.mancanti, 0),
      casi: x.casi.map((c, k) => { const caso = casi.get(c.id) || {}, tipo = tipoCaso(x, k);
        return { idx: k, id: c.id, titolo: c.titolo || caso.titolo || '', tipo, punti: c.punti, modello: c.modello || '',
          soluzione: { domanda: caso.domanda || '', sezioni: caso.sezioni || [], opzioni: (caso.opzioni || []).map((o) => ({ testo: o.testo, corretta: !!o.corretta, ...(Number.isInteger(o.sezione) ? { sezione: o.sezione } : {}) })),
            spiegazione: caso.spiegazione || '', titolo_interno: caso.titolo_interno || '' },
          compiti: ordineCorrezione(presenti, c.id).map((comp) => { const r = R.get(`${comp}#${k}`), d = tab.find((t) => t.compito === comp).dettagli[k];
            return { compito: comp, scelte: r?.scelte || [], referto: r?.referto || '', voto: d.voto, da: d.da, nota: d.nota || '' }; }) }; }) });
  }
  if (az === 'voto' && metodo === 'POST') {
    if (x.stato !== 'terminata') return json(409, { errore: x.stato === 'in corso' ? 'La prova è ancora in corso.' : 'La correzione è chiusa: i voti non si cambiano più.' });
    const k = Number(dati.idx), comp = String(dati.compito || ''); if (!x.casi[k] || !CODICE_CAND.test(comp)) return json(400, { errore: 'dati non validi' });
    if (!(await candidati()).some((c) => c.compito === comp)) return json(404, { errore: 'compito non trovato' });
    const tipo = tipoCaso(x, k), punti = x.casi[k].punti ?? 10;
    if (dati.voto === null && tipo === 'scelta') { await M.scriviVotoConcorso(C, { compito: comp, idx: k, voto: null, annullato: true, da: io.nome || io.id, quando: new Date().toISOString() }); return json(200, { ok: true }); }
    const v = dati.voto === null || dati.voto === '' || dati.voto === undefined ? NaN : Number(dati.voto);
    if (!Number.isFinite(v) || v < 0 || v > punti) return json(400, { errore: `Il voto va da 0 a ${punti}.` });
    const nota = testo(dati.nota, 1000);
    if (tipo === 'scelta' && !nota) return json(400, { errore: 'Per cambiare i punti della scelta multipla scrivi la motivazione.' });
    await M.scriviVotoConcorso(C, { compito: comp, idx: k, voto: arrotonda(v), nota, da: io.nome || io.id, quando: new Date().toISOString() });
    return json(200, { ok: true });
  }
  if (az === 'chiudi-correzione' && metodo === 'POST') {
    if (!pres) return json(403, { errore: 'Solo il presidente della commissione.' });
    if (x.stato !== 'terminata') return json(409, { errore: 'La correzione non è aperta.' });
    const [cc, rr, vv, casi] = await Promise.all([candidati(), M.risposteConcorso(C), M.votiConcorso(C), casiMappa()]);
    const tab = tabellaVoti(x, cc, rr, vv, casi, H.valuta), manca = tab.reduce((a, t) => a + t.mancanti, 0);
    if (manca) return json(409, { errore: `Mancano ancora ${manca} voti (referti da correggere).` });
    x.stato = 'corretto'; x.impronta = improntaVoti(tab); x.votiChiusi = tab.map((t) => ({ compito: t.compito, presente: t.presente, consegnato: t.consegnato, voti: t.voti, totale: t.totale }));
    voce(x, io, 'Correzione chiusa', `${tab.filter((t) => t.presente).length} compiti corretti; impronta dei voti ${x.impronta}`);
    await salva(); return json(200, vistaCommissione(x, io, admin, cc));
  }
  if (az === 'apri' && metodo === 'POST') {
    if (!pres) return json(403, { errore: 'Solo il presidente della commissione.' });
    if (x.stato !== 'corretto') return json(409, { errore: x.stato === 'graduatoria' ? 'Le buste sono già state aperte.' : 'Le buste si aprono solo dopo la chiusura della correzione.' });
    const d = String(dati.chiave || '').replace(/\s/g, '');   // solo gli spazi: «-» fa parte del base64url
    if (!chiaveCorrisponde(d, x.chiave)) return json(400, { errore: 'La chiave di apertura non corrisponde a questo concorso.' });
    const cc = await candidati(), abb = {};
    for (const c of cc) { try { abb[c.compito] = pulisciAnagrafica(apriBusta(d, c.busta)); } catch { return json(422, { errore: 'Una busta non si apre: dati danneggiati.' }); } }
    x.abbinamento = abb; x.stato = 'graduatoria';
    voce(x, io, 'Buste aperte', `${cc.length} dati anagrafici abbinati agli id dei compiti con la chiave di apertura`);
    await salva(); return json(200, vistaCommissione(x, io, admin, cc));
  }
  if (az === 'graduatoria' && metodo === 'GET') {
    if (!['corretto', 'graduatoria'].includes(x.stato)) return json(409, { errore: 'La graduatoria esce dopo la chiusura della correzione.' });
    const righe = graduatoria(x.votiChiusi.map((t) => ({ ...t, dettagli: [], mancanti: 0 })), x.soglia, x.abbinamento || null);
    return json(200, { codice: C, titolo: x.titolo, ente: x.ente || '', data: x.data || '', stato: x.stato, impronta: x.impronta, soglia: x.soglia || 0, aperto: !!x.abbinamento,
      casi: x.casi.map((c, k) => ({ titolo: c.titolo || '', punti: c.punti, tipo: tipoCaso(x, k) })), massimo: arrotonda(x.casi.reduce((a, c) => a + (c.punti ?? 10), 0)),
      commissione: [x.nomePresidente + ' (presidente)', ...(x.nomiCommissione || [])], righe, registro: x.registro || [] });
  }
  if (az === 'elimina' && metodo === 'POST') {
    if (!pres) return json(403, { errore: 'Solo il presidente della commissione.' });
    if (x.stato !== 'preparazione') return json(409, { errore: 'Un concorso già avviato non si elimina: resta agli atti.' });
    for (const c of x.casi) if (M.eliminaCaso) await M.eliminaCaso(c.id, { caso: await leggiCaso(c.id), da: io.nome || io.id, quando: ora16() }).catch(() => {});
    x.stato = 'eliminato'; voce(x, io, 'Concorso eliminato'); x.casi = []; await salva();
    return json(200, { ok: true });
  }
  return json(404, { errore: 'non trovato' });
}
// usato da api/pacchetti.mjs per i casi caricati dal disco dentro un concorso
export async function concorsoPerImport(M, C, io, admin) {
  if (!CODICE_CONC.test(String(C || ''))) return null;
  const x = await M.leggiConcorso(C);
  return x && membro(x, io, admin) && x.stato === 'preparazione' ? x : null;
}
