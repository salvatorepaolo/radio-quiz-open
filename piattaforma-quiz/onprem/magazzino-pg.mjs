/* Quiz Radiologia on premise — magazzino su PostgreSQL e archivio delle immagini su disco.
   Stessa interfaccia del magazzino della Lambda (cloud/api/lambda.mjs, DynamoDB + S3) e del simulatore dei test:
   api/logica.mjs non cambia. Una sola tabella «voci» (pk, sk, dati JSONB), come le chiavi della tabella DynamoDB:
     CASO/<id> · ELIMINATO/<id> · ACCOUNT/<id> · RISULTATO/<iso#casuale> · TENTATIVI/<account#caso> · VISITE/<giorno#voce>
     CLASSE · PERCORSO · ESAME · ERRORE · SFIDA · SFIDA#<codice> · SEGNALAZIONE · AZIENDA · SPONSOR · SPONSORSTAT · IMPOSTAZIONI
   Immagini, serie.json e vetrini: <CARTELLA_CASI>/<id>/… (mai caso.json su disco: le domande stanno nel database). */
import fs from 'node:fs';
import path from 'node:path';
import { randomBytes } from 'node:crypto';

export const SCHEMA = `
CREATE TABLE IF NOT EXISTS voci (
  pk text NOT NULL,
  sk text NOT NULL,
  dati jsonb NOT NULL DEFAULT '{}'::jsonb,
  aggiornato timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (pk, sk)
);
CREATE INDEX IF NOT EXISTS voci_risultati_account ON voci ((dati->>'account')) WHERE pk = 'RISULTATO';`;

export async function preparaSchema(pool) { await pool.query(SCHEMA); }

const ID_OK = /^[A-Za-z0-9_-]{1,64}$/;
const casuale = (n = 4) => randomBytes(n).toString('hex');

export function creaMagazzino({ pool, casi }) {
  const q = (t, v) => pool.query(t, v);
  const righe = async (pk) => (await q('SELECT sk, dati FROM voci WHERE pk = $1 ORDER BY sk', [pk])).rows;
  const lista = async (pk) => (await righe(pk)).map((r) => r.dati);
  const leggi = async (pk, sk) => (await q('SELECT dati FROM voci WHERE pk = $1 AND sk = $2', [pk, sk])).rows[0]?.dati ?? null;
  const scrivi = (pk, sk, d) => q(`INSERT INTO voci (pk, sk, dati) VALUES ($1, $2, $3::jsonb)
    ON CONFLICT (pk, sk) DO UPDATE SET dati = EXCLUDED.dati, aggiornato = now()`, [pk, sk, JSON.stringify(d ?? {})]);
  const togli = (pk, sk) => q('DELETE FROM voci WHERE pk = $1 AND sk = $2', [pk, sk]);
  // contatore atomico (come ADD di DynamoDB): restituisce il nuovo valore
  const incrementa = async (pk, sk, campo = 'n') => (await q(`INSERT INTO voci (pk, sk, dati) VALUES ($1, $2, jsonb_build_object($3::text, 1))
    ON CONFLICT (pk, sk) DO UPDATE SET dati = jsonb_set(voci.dati, ARRAY[$3::text], to_jsonb(COALESCE((voci.dati->>$3)::bigint, 0) + 1)), aggiornato = now()
    RETURNING (dati->>$3)::bigint AS n`, [pk, sk, campo])).rows[0].n;

  // ---- file dei casi su disco, sempre dentro la cartella del caso
  const cartella = (id) => { if (!ID_OK.test(String(id))) throw new Error('codice del caso non valido'); return path.join(casi, id); };
  const file = (id, f) => {
    const base = cartella(id), p = path.resolve(base, String(f));
    if (!p.startsWith(base + path.sep) || String(f).split('/').some((x) => x === '..' || x === '')) throw new Error('percorso non valido');
    return p;
  };
  const contaFile = (dir) => { let n = 0; try { for (const e of fs.readdirSync(dir, { withFileTypes: true })) n += e.isDirectory() ? contaFile(path.join(dir, e.name)) : 1; } catch {} return n; };

  const account = (a) => (a ? { nome: '', ruolo: 'specializzando', hash: '', creato: '', ultimoAccesso: '', azienda: '', email: '', ...a, attivo: a.attivo !== false, autore: !!a.autore } : null);
  const risultato = (r) => ({ account: '', ruolo: '', perfetta: false, scelte: '', opzioni: null, dettagli: null, ...r.dati,
    punteggio: Number(r.dati.punteggio || 0), tentativo: r.dati.tentativo ? Number(r.dati.tentativo) : null, id: r.sk });

  return {
    // ---- casi (domande nel database)
    elencoCasi: async () => (await righe('CASO')).map((r) => ({ ...r.dati, id: r.sk })),
    leggiCaso: (id) => leggi('CASO', id),
    scriviCaso: (id, c) => scrivi('CASO', id, c),
    async eliminaCaso(id, { caso, da, quando }) {
      await scrivi('ELIMINATO', id, { ...caso, eliminato: { da, quando } });
      await togli('CASO', id);
      const dir = cartella(id), n = contaFile(dir);
      fs.rmSync(dir, { recursive: true, force: true });
      return n;
    },
    ripristinaCodice: (id) => togli('ELIMINATO', id),
    // ---- serie e immagini (disco)
    async leggiSerie(id) { try { return JSON.parse(fs.readFileSync(file(id, 'serie.json'), 'utf8')); } catch { return null; } },
    async scriviSerie(id, serie) { fs.mkdirSync(cartella(id), { recursive: true }); const p = file(id, 'serie.json'), t = p + '.' + casuale() + '.tmp';
      fs.writeFileSync(t, JSON.stringify(serie, null, 1)); fs.renameSync(t, p); },
    segnaModificaImmagini: async () => {},   // nel cloud avvisa il Mac; on premise l'archivio è già questo
    async dimensioneFile(id, f) { try { return fs.statSync(file(id, f)).size; } catch { return 0; } },
    async dimensioni(id) {   // 26/12: byte di ogni immagine del caso
      const out = {}, giro = (rel) => { let l = []; try { l = fs.readdirSync(file(id, rel), { withFileTypes: true }); } catch { return; }
        for (const e of l) { const r = `${rel}/${e.name}`; if (e.isDirectory()) giro(r); else out[r] = fs.statSync(file(id, r)).size; } };
      giro('serie'); return out;
    },
    async leggiIntervallo(id, f, o, n) {
      if (n <= 0) return new Uint8Array(0);
      const fd = fs.openSync(file(id, f), 'r');
      try { const b = Buffer.alloc(n); const k = fs.readSync(fd, b, 0, n, o); return new Uint8Array(b.buffer, b.byteOffset, k); } finally { fs.closeSync(fd); }
    },
    async cancellaFile(id, files) { for (const f of files || []) { try { fs.rmSync(file(id, f), { force: true }); } catch {} } },
    // ---- risultati e tentativi
    salvaRisultato: (r) => scrivi('RISULTATO', `${new Date().toISOString()}#${casuale()}`, r),
    risultati: async () => (await righe('RISULTATO')).map(risultato),
    async revisionaRisultato(id, revisione) {
      const r = await leggi('RISULTATO', id); if (!r) return;
      const d = { ...(r.dettagli || {}) }; if (revisione) d.revisione = revisione; else delete d.revisione;
      await scrivi('RISULTATO', id, { ...r, dettagli: d });
    },
    contaTentativo: (a, c) => incrementa('TENTATIVI', `${a}#${c}`).then(Number),
    tentativi: async (a, c) => Number((await leggi('TENTATIVI', `${a}#${c}`))?.n || 0),
    // ---- account
    elencoAccount: async () => (await lista('ACCOUNT')).map(account),
    leggiAccount: async (id) => account(await leggi('ACCOUNT', id)),
    scriviAccount: (a) => scrivi('ACCOUNT', a.id, a),
    eliminaAccount: (id) => togli('ACCOUNT', id),
    async anonimizzaRisultati(id) {
      await q(`UPDATE voci SET dati = dati || jsonb_build_object('nome', 'Account eliminato', 'account', 'eliminato-' || left($1, 4)), aggiornato = now()
        WHERE pk = 'RISULTATO' AND dati->>'account' = $1`, [id]);
      await q(`DELETE FROM voci WHERE pk IN ('ESAME', 'ERRORE') AND starts_with(sk, $1 || '#')`, [id]);
      await q('DELETE FROM voci WHERE pk = $1', ['SERIERX#' + id]);
    },
    // ---- aziende, sponsor (non usati on premise, ma l'interfaccia è completa)
    elencoAziende: () => lista('AZIENDA'), leggiAzienda: (id) => leggi('AZIENDA', id), scriviAzienda: (a) => scrivi('AZIENDA', a.id, a), eliminaAzienda: (id) => togli('AZIENDA', id),
    elencoSponsor: () => lista('SPONSOR'), scriviSponsor: (x) => scrivi('SPONSOR', x.id, x), eliminaSponsor: (id) => togli('SPONSOR', id),
    contaSponsor: (id, giorno, campo) => incrementa('SPONSORSTAT', `${id}#${giorno}`, campo === 'clic' ? 'clic' : 'viste'),
    async statSponsor(da) {
      return (await righe('SPONSORSTAT')).map((r) => { const [id, giorno] = r.sk.split('#'); return { id, giorno, viste: Number(r.dati.viste || 0), clic: Number(r.dati.clic || 0) }; })
        .filter((r) => r.giorno >= da);
    },
    // ---- traffico interno (pagine aperte), impostazioni
    contaVisita: (giorno, voce) => incrementa('VISITE', `${giorno}#${voce}`),
    async statVisite(da) {
      return (await q(`SELECT sk, dati FROM voci WHERE pk = 'VISITE' AND sk >= $1 ORDER BY sk`, [da])).rows
        .map((r) => { const k = r.sk.indexOf('#'); return { giorno: r.sk.slice(0, k), voce: r.sk.slice(k + 1), n: Number(r.dati.n || 0) }; });
    },
    leggiImpostazioni: async () => (await leggi('IMPOSTAZIONI', 'generali')) || {},
    scriviImpostazioni: (x) => scrivi('IMPOSTAZIONI', 'generali', x),
    // ---- esami simulati, «cerca l'errore», percorsi, classi, sfide, segnalazioni
    elencoEsami: () => lista('ESAME'), scriviEsame: (e) => scrivi('ESAME', `${e.account}#${e.data}#${casuale(3)}`, e),
    elencoErrori: () => lista('ERRORE'), scriviErrore: (e) => scrivi('ERRORE', `${e.account}#${e.data}#${casuale(3)}`, e),
    serieRxDi: (id) => lista('SERIERX#' + id), scriviSerieRx: (e) => scrivi('SERIERX#' + e.account, `${e.data}#${casuale(3)}`, e), eliminaSerieRx: (id) => q('DELETE FROM voci WHERE pk = $1', ['SERIERX#' + id]),   // 24/12
    pareriDi: (c) => lista('PARERE#' + c), scriviParere: (c, x) => scrivi('PARERE#' + c, x.account, x), eliminaParere: (c, a) => togli('PARERE#' + c, a),   // 27/12
    elencoPercorsi: () => lista('PERCORSO'), scriviPercorso: (p) => scrivi('PERCORSO', p.id, p), eliminaPercorso: (id) => togli('PERCORSO', id),
    elencoClassi: () => lista('CLASSE'), scriviClasse: (c) => scrivi('CLASSE', c.id, c), eliminaClasse: (id) => togli('CLASSE', id),
    elencoSfide: () => lista('SFIDA'), leggiSfida: (c) => leggi('SFIDA', c), scriviSfida: (x) => scrivi('SFIDA', x.codice, x),
    partecipantiSfida: (c) => lista('SFIDA#' + c), scriviPartecipante: (c, p) => scrivi('SFIDA#' + c, p.account, p), eliminaPartecipante: (c, a) => togli('SFIDA#' + c, a),
    elencoCongressi: () => lista('CONGRESSO'), leggiCongresso: (c) => leggi('CONGRESSO', c), scriviCongresso: (x) => scrivi('CONGRESSO', x.codice, x),
    risposteCongresso: (c) => lista('CONGRESSO#' + c), scriviRispostaCongresso: (c, r) => scrivi('CONGRESSO#' + c, `${r.idx}#${r.pid}`, r),
    // concorsi (14/12): come su AWS (api/lambda.mjs)
    leggiAvatar: async (id) => (await leggi('AVATAR', id))?.v || '', scriviAvatar: (id, v) => scrivi('AVATAR', id, { v: v || '' }),   // 18/12 foto del profilo
    elencoConcorsi: () => lista('CONCORSO'), leggiConcorso: (c) => leggi('CONCORSO', c), scriviConcorso: (x) => scrivi('CONCORSO', x.codice, x),
    candidatiConcorso: (c) => lista('CONCORSOCAND#' + c), leggiCandidatoConcorso: (c, a) => leggi('CONCORSOCAND#' + c, a), scriviCandidatoConcorso: (c, x) => scrivi('CONCORSOCAND#' + c, x.accesso, x),
    risposteConcorso: (c) => lista('CONCORSORISP#' + c), scriviRispostaConcorso: (c, r) => scrivi('CONCORSORISP#' + c, `${r.compito}#${r.idx}`, r),
    votiConcorso: (c) => lista('CONCORSOVOTO#' + c), scriviVotoConcorso: (c, v) => scrivi('CONCORSOVOTO#' + c, `${v.compito}#${v.idx}`, v),
    elencoSegnalazioni: () => lista('SEGNALAZIONE'), scriviSegnalazione: (s) => scrivi('SEGNALAZIONE', s.id, s), eliminaSegnalazione: (id) => togli('SEGNALAZIONE', id),
    elencoNotifiche: () => lista('NOTIFICA'), scriviNotifica: (n) => scrivi('NOTIFICA', n.id, n), eliminaNotifica: (id) => togli('NOTIFICA', id),
    // ---- uso interno del server: backup e percorso dei file
    _file: file,
    async _esporta() { return (await q('SELECT pk, sk, dati FROM voci ORDER BY pk, sk')).rows; },
  };
}
