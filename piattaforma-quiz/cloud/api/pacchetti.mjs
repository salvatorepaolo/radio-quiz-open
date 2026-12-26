/* Esportazione e importazione dei casi (14/12/2026): pacchetto su disco (cartella con radio-quiz-caso.json e le immagini,
   anche su una chiavetta USB) da reimportare in un'altra installazione o nella stessa, anche dentro un concorso.
   Regole scelte dall'utente:
   - si esportano solo i casi inseriti dagli autori: mai quelli degli archivi pubblici (fonte.archivio), mai le proposte
     degli iscritti, mai i casi di un concorso;
   - sul sito (radio-quiz.it e istanze cloud) esportano gli autori; nella versione on premise autori, commissione e
     amministratore. Studenti e candidati mai.
   - L'impronta SHA-256 di ogni file è nel pacchetto: il browser la ricontrolla all'importazione (file alterati = stop).
   Il browser fa il lavoro pesante (web/pacchetti.js): legge e scrive i file, calcola le impronte, carica le immagini con
   gli URL firmati. Il server controlla permessi, percorsi, dimensioni dei file caricati e i vetrini (vetrino-tiff.mjs).
   Rotte: GET  /api/casi/<id>/esporta
          POST /api/importa/prepara        { id?, titolo, concorso? }       → { id }
          POST /api/importa/<id>/url       { files: [...] }                 → { urls }
          POST /api/importa/<id>/fine      { caso, serie, file: [{ percorso, byte }], impronta }
          POST /api/importa/<id>/annulla */
import { problemiInsieme as problemiVetrino } from './vetrino-tiff.mjs';
import { concorsoPerImport, registra } from './concorsi.mjs';
export const FORMATO = 'radio-quiz-caso', VERSIONE = 1;
const ID_OK = /^[A-Za-z0-9_-]{1,64}$/;
const ora16 = () => new Date().toISOString().slice(0, 16).replace('T', ' ');
export const casoEsportabile = (c) => !!c && !c.fonte?.archivio && !c.proposta && !/^conc-/i.test(c.id || '') && !c.importazione?.stato;
export const puoEsportare = ({ admin, autore, io, onprem }) => admin || autore || (onprem && !!io?.commissione);
// il caso come va nel pacchetto: senza registro interno (nomi di chi ha caricato e controllato), revisioni e statistiche
export function casoPerPacchetto(c) {
  const { anonimato, revisione, proposta, importazione, aggiornato, statistiche, concorso, ...resto } = c;
  return resto;
}
async function aGruppi(l, n, f) { const out = []; let i = 0; await Promise.all(Array.from({ length: Math.min(n, l.length) }, async () => { while (i < l.length) { const k = i++; out[k] = await f(l[k], k); } })); return out; }
// serie.json dal pacchetto: solo campi noti e percorsi validi; i vetrini con la loro cartella
export function serieDaPacchetto(serie, H) {
  return (Array.isArray(serie) ? serie : []).slice(0, 500).map((x) => {
    const files = (Array.isArray(x?.files) ? x.files : []).filter((f) => typeof f === 'string' && f !== 'serie.json' && H.percorsoOk(f)).slice(0, 5000);
    const s = { descrizione: String(x?.descrizione || 'Serie').slice(0, 200), files };
    if (x?.tipo === 'vetrino') s.tipo = 'vetrino';
    if (Number.isFinite(+x?.numero)) s.numero = Math.trunc(+x.numero);
    for (const k of ['regione', 'data']) if (x?.[k]) s[k] = String(x[k]).slice(0, 40);
    if (Number.isFinite(+x?.eta) && x?.eta !== null && x?.eta !== '') s.eta = Math.trunc(+x.eta);
    if (Number.isFinite(+x?.suv) && +x.suv > 0) s.suv = +x.suv;
    if (Number.isFinite(+x?.ore) && +x.ore >= 0) s.ore = Math.round(+x.ore * 10) / 10;
    return s;
  }).filter((s) => s.files.length);
}

export async function gestisciPacchetti({ parti, metodo, dati, io, admin, autore, M, json, cfg, H }) {
  const onprem = !!cfg.onprem;
  // ---- esportazione
  if (parti[1] === 'casi' && parti[3] === 'esporta' && metodo === 'GET') {
    const id = parti[2];
    if (!ID_OK.test(id || '')) return json(404, { errore: 'caso non trovato' });
    if (!puoEsportare({ admin, autore, io, onprem })) return json(403, { errore: onprem ? 'Esportano i casi solo autori, commissione e amministratore.' : 'Esportano i casi solo gli autori.' });
    const c = await M.leggiCaso(id);
    if (!c) return json(404, { errore: 'caso non trovato' });
    if (!casoEsportabile({ ...c, id })) return json(403, { errore: 'Si esportano solo i casi inseriti dagli autori (non quelli degli archivi pubblici, non le proposte, non i casi di un concorso).' });
    const serie = (M.leggiSerie ? await M.leggiSerie(id).catch(() => null) : null) || [];
    const percorsi = [...new Set(serie.flatMap((s) => s.files || []).filter((f) => typeof f === 'string' && H.percorsoOk(f) && f !== 'serie.json'))];
    const byte = await aGruppi(percorsi, 16, (f) => (M.dimensioneFile ? M.dimensioneFile(id, f) : 0));
    const val = H.cookieCaso(cfg.segreto, id, []);
    return json(200, { formato: FORMATO, versione: VERSIONE, id, esportato: new Date().toISOString(), caso: casoPerPacchetto({ ...c, id }), serie,
      file: percorsi.map((p, i) => ({ percorso: p, byte: byte[i] || 0 })) },
    { 'set-cookie': `qc=${val}; Path=/casi/${id}; Max-Age=43200; HttpOnly; SameSite=Lax${cfg.sicuro === false ? '' : '; Secure'}` });
  }
  if (parti[1] !== 'importa') return null;
  // ---- importazione
  const C = dati.concorso ? String(dati.concorso).toUpperCase() : '';
  if (parti[2] === 'prepara' && metodo === 'POST') {
    let id, conc = null;
    if (C) {
      conc = await concorsoPerImport(M, C, io, admin);
      if (!conc) return json(403, { errore: 'Concorso non trovato o già avviato: i casi si caricano solo durante la preparazione.' });
      if (conc.casi.length >= 60) return json(400, { errore: 'Al più 60 casi per concorso.' });
      for (let n = conc.casi.length + 1; ; n++) { id = `conc-${C}-${String(n).padStart(2, '0')}`; if (!(await M.leggiCaso(id))) break; }
    } else {
      if (!puoEsportare({ admin, autore, io, onprem })) return json(403, { errore: onprem ? 'Importano i casi solo autori, commissione e amministratore.' : 'Importano i casi solo gli autori.' });
      const base = String(dati.id || '').toLowerCase().replace(/[^a-z0-9_-]/g, '-').replace(/^conc-/, 'caso-').slice(0, 50) || 'caso-importato';
      id = base; for (let n = 2; await M.leggiCaso(id); n++) id = `${base}-imp${n}`.slice(0, 64);
    }
    await M.scriviCaso(id, { id, titolo: String(dati.titolo || 'Caso importato').slice(0, 200), visibile: false, opzioni: [],
      importazione: { da: io.id, stato: 'in corso', quando: ora16(), ...(C ? { concorso: C } : {}) } });
    return json(200, { id });
  }
  const id = parti[2];
  if (!ID_OK.test(id || '')) return json(404, { errore: 'importazione non trovata' });
  const c = await M.leggiCaso(id);
  if (!c?.importazione || c.importazione.stato !== 'in corso' || (c.importazione.da !== io.id && !admin)) return json(404, { errore: 'importazione non trovata' });
  const concC = c.importazione.concorso || '';
  if (parti[3] === 'url' && metodo === 'POST') {
    const files = Array.isArray(dati.files) ? dati.files : [];
    { const e = !concC && H.oltreLimite ? await H.oltreLimite(io, 1) : ''; if (e) return json(413, { errore: e }); }   // 26/12: spazio dell'autore
    if (!files.length || files.length > 300) return json(400, { errore: 'da 1 a 300 file per richiesta' });
    const urls = {};
    for (const f of files) {
      if (typeof f !== 'string' || f === 'serie.json' || !H.percorsoOk(f)) return json(400, { errore: `percorso non valido: ${String(f).slice(0, 80)}` });
      urls[f] = cfg.firmaCaricamento(`casi/${id}/${f}`);
    }
    return json(200, { urls });
  }
  if (parti[3] === 'annulla' && metodo === 'POST') {
    const serie = serieDaPacchetto(dati.serie, H);
    if (M.cancellaFile && serie.length) await M.cancellaFile(id, serie.flatMap((s) => s.files)).catch(() => {});
    if (M.eliminaCaso) await M.eliminaCaso(id, { caso: c, da: io.nome || io.id, quando: ora16() }).catch(() => {});
    return json(200, { ok: true });
  }
  if (parti[3] === 'fine' && metodo === 'POST') {
    let conc = null;
    if (concC) { conc = await concorsoPerImport(M, concC, io, admin); if (!conc) return json(409, { errore: 'Il concorso è già stato avviato o non esiste più.' }); }
    const serie = serieDaPacchetto(dati.serie, H);
    if (!serie.length) return json(400, { errore: 'Il pacchetto non contiene immagini.' });
    const attesi = new Map((Array.isArray(dati.file) ? dati.file : []).map((f) => [f?.percorso, Number(f?.byte) || 0]));
    const tutti = [...new Set(serie.flatMap((s) => s.files))];
    const dim = await aGruppi(tutti, 16, (f) => (M.dimensioneFile ? M.dimensioneFile(id, f) : 1));
    { const byte = dim.reduce((a, b) => a + b, 0), e = !concC && H.oltreLimite ? await H.oltreLimite(io, byte) : '';
      if (e) { if (M.cancellaFile) await M.cancellaFile(id, tutti).catch(() => {}); return json(413, { errore: e }); } }
    const mancano = tutti.filter((f, i) => !dim[i] || (attesi.get(f) && attesi.get(f) !== dim[i]));
    if (mancano.length) return json(400, { errore: `${mancano.length} file non arrivati o incompleti (per es. ${mancano[0]}): riprova l'importazione.` });
    // vetrini (formati dei produttori): stesso secondo controllo del caricamento dal pannello (etichetta, panoramica, dati)
    for (const s of serie.filter((x) => x.tipo === 'vetrino' && H.VETRINO_OK.test(x.files[0]))) {
      const cart = s.files[0].slice(0, s.files[0].lastIndexOf('/') + 1), d = s.files.map((f) => dim[tutti.indexOf(f)]);
      let prob;
      try {
        prob = await problemiVetrino(s.files[0].slice(cart.length), async (rel) => { const k = s.files.indexOf(cart + rel); if (k < 0) throw new Error('manca ' + rel);
          return { size: d[k], leggi: (o, n) => M.leggiIntervallo(id, s.files[k], o, Math.max(0, Math.min(n, d[k] - o))) }; });
      } catch { prob = ['file non leggibili come vetrino']; }
      if (prob.length) return json(422, { errore: `Vetrino non importato: il controllo del server ha trovato ${prob.slice(0, 3).join('; ')}.` });
      s.dimensioni = d;
    }
    for (const s of serie.filter((x) => x.tipo === 'vetrino' && !x.dimensioni)) s.dimensioni = s.files.map((f) => dim[tutti.indexOf(f)]);
    const [pulito, datiPers] = H.senzaDatiPersonali(H.pulisciCaso(id, { ...(dati.caso || {}), visibile: false }));
    const impronta = /^[a-f0-9]{64}$/.test(String(dati.impronta || '')) ? dati.impronta : '';
    const reg = H.voceRegistro(io, 'importazione', { file: tutti.length, serie: serie.length });
    const caso = { ...pulito, visibile: false, ...(M.dimensioneFile ? { spazio: { [io.id]: dim.reduce((a, b) => a + b, 0) } } : {}), anonimato: H.conRegistro(null, reg, 'da controllare'),
      origine_pacchetto: { id: String(dati.caso?.id || '').slice(0, 64), quando: ora16(), ...(impronta ? { impronta } : {}) }, ...(concC ? { concorso: concC } : {}) };
    await M.scriviSerie(id, serie);
    await M.scriviCaso(id, caso);
    if (M.segnaModificaImmagini) await M.segnaModificaImmagini(id, ora16()).catch(() => {});
    if (conc) {
      const x = await M.leggiConcorso(concC);
      x.casi.push({ id, titolo: caso.titolo || id, neutro: [caso.modalita, caso.distretto].filter(Boolean).join(' · '), punti: 10, modello: '', origine: caso.origine_pacchetto.id, ...(impronta ? { impronta } : {}) });
      registra(x, io, 'Caso caricato dal disco', `${caso.titolo || id} (${tutti.length} file${serie.some((s) => s.tipo === 'vetrino') ? ', con vetrino' : ''})${impronta ? `; impronta del pacchetto ${impronta}` : ''}`);
      await M.scriviConcorso(x);
    }
    return json(200, { ok: true, id, ...(datiPers ? { datiPersonali: datiPers } : {}) });
  }
  return json(404, { errore: 'non trovato' });
}
