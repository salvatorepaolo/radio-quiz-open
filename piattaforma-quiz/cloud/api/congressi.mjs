/* Congressi e lezioni in aula (6/12/2026): il relatore sottopone i casi a una platea, che risponde dal telefono.
   - Il relatore (docente, autore o amministratore) crea una sessione con un titolo e da 1 a 40 casi: riceve un codice
     di 6 caratteri; la platea entra da radio-quiz.it/#/congresso/<codice> (o dal QR), senza iscrizione e senza dati
     personali: un identificativo casuale del browser e, se vuole, un soprannome.
   - Il relatore guida dalla regia (anche dal telefono): avvia, mostra la risposta, caso successivo, termina. Lo schermo
     per il proiettore (#/congresso/<codice>/schermo) mostra codice, QR, domanda, quante risposte e, dopo, la distribuzione.
   - Le immagini si mostrano dal visualizzatore del relatore sul proiettore: la platea risponde alle domande del caso.
   - Correzione con la stessa funzione dei casi (valuta), classifica sui casi già rivelati.
   Rotte: GET  /api/congressi/<c>/stato?pid=…      pubblica (platea e schermo)
          POST /api/congressi/<c>/risposta          pubblica { pid, nome, idx, scelte }
          GET  /api/congressi                       le mie sessioni (relatore)
          POST /api/congressi                       nuova sessione { titolo, casi }
          GET  /api/congressi/<c>/regia             stato + distribuzione dal vivo + classifica (relatore)
          POST /api/congressi/<c>/comando           { azione: avvia | rivela | avanti | indietro | vai (idx) | fine | riapri }
   Archivio: M.leggiCongresso, M.scriviCongresso, M.elencoCongressi, M.risposteCongresso, M.scriviRispostaCongresso. */
export const CONGRESSO_MAX_CASI = 40, CONGRESSO_MAX_RISPOSTE = 20000, CONGRESSO_GIORNI = 30, CONGRESSI_AL_GIORNO = 20;
const ALFABETO = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';           // niente O/0, I/1: si detta a voce in sala
export const CODICE_OK = /^[A-HJ-NP-Z2-9]{6}$/;
const PID_OK = /^[a-z0-9]{12,40}$/;
const FASI = ['attesa', 'domanda', 'risposta', 'fine'];
const ora16 = () => new Date().toISOString().slice(0, 16).replace('T', ' ');
const piuGiorni = (o16, g) => new Date(Date.parse(o16.replace(' ', 'T') + ':00Z') + g * 864e5).toISOString().slice(0, 16).replace('T', ' ');
const testo = (t, n) => String(t ?? '').replace(/[\u0000-\u001f<>]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, n);
export function nuovoCodice(rnd = Math.random) { let s = ''; for (let i = 0; i < 6; i++) s += ALFABETO[Math.floor(rnd() * ALFABETO.length)]; return s; }
export const congressoAperto = (x, adesso = ora16()) => x && x.fase !== 'fine' && adesso < (x.scade || '9999');

// risposte in memoria per qualche secondo: la platea interroga lo stato ogni 2-3 secondi
const CACHE = new Map();
async function risposte(M, c, fresche = false) {
  const m = CACHE.get(c);
  if (!fresche && m && Date.now() - m.t < 2000) return m.l;
  const l = (await M.risposteCongresso(c)).filter((r) => r && PID_OK.test(r.pid || '') && Number.isInteger(r.idx));
  CACHE.set(c, { t: Date.now(), l }); if (CACHE.size > 200) CACHE.delete(CACHE.keys().next().value);
  return l;
}
// casi in memoria per un minuto: durante una sessione si rileggono a ogni interrogazione
const CASI = new Map();
async function leggiCaso(M, id) {
  const m = CASI.get(id); if (m && Date.now() - m.t < 60e3) return m.caso;
  const caso = await M.leggiCaso(id).catch(() => null);
  CASI.set(id, { t: Date.now(), caso }); if (CASI.size > 300) CASI.delete(CASI.keys().next().value);
  return caso;
}
// il caso come lo vede la platea: testi, sezioni e opzioni, mai la soluzione (che arriva solo dopo «rivela»)
function casoPubblico(caso) {
  if (!caso) return null;
  return { id: caso.id, titolo: caso.titolo || caso.id, modalita: caso.modalita || '', distretto: caso.distretto || '', quesito: caso.quesito || '',
    anamnesi: caso.anamnesi || '', domanda: caso.domanda || '',
    sezioni: (caso.sezioni || []).map((z) => ({ nome: z.nome || '', domanda: z.domanda || '', ...(z.singola ? { singola: true } : {}) })),
    opzioni: (caso.opzioni || []).map((o) => ({ testo: o.testo || '', ...(Number.isInteger(o.sezione) ? { sezione: o.sezione } : {}) })) };
}
// distribuzione delle scelte sul caso idx: per ogni opzione la percentuale di chi l'ha scelta
function distribuzione(caso, l, idx) {
  const qui = l.filter((r) => r.idx === idx), n = qui.length, conta = (caso?.opzioni || []).map(() => 0);
  for (const r of qui) for (const i of new Set(r.scelte || [])) if (i >= 0 && i < conta.length) conta[i]++;
  return { risposte: n, perOpzione: conta.map((k) => (n ? Math.round((k / n) * 100) : 0)), conteggi: conta };
}
// classifica sui casi già rivelati (indici < idx, più idx se la fase è «risposta» o «fine»)
function classifica(x, l, casi, valuta) {
  const rivelati = new Set(x.casi.map((_, i) => i).filter((i) => i < x.idx || (i === x.idx && (x.fase === 'risposta' || x.fase === 'fine'))));
  const per = new Map();
  for (const r of l) {
    if (!rivelati.has(r.idx)) continue;
    const caso = casi.get(x.casi[r.idx]); if (!caso) continue;
    const v = valuta(caso, r.scelte || []);
    const p = per.get(r.pid) || { pid: r.pid, nome: '', punti: 0, casi: 0, perfette: 0 };
    p.punti += v.punteggio; p.casi++; if (v.perfetta) p.perfette++; if (r.nome) p.nome = r.nome;
    per.set(r.pid, p);
  }
  return [...per.values()].sort((a, b) => b.punti - a.punti || b.perfette - a.perfette);
}

export async function gestisciCongressi({ parti, metodo, dati, query, io, M, json, valuta, visibile, pubblico }) {
  if (parti[1] !== 'congressi' || !M.leggiCongresso) return null;
  const c = parti[2] ? String(parti[2]).toUpperCase() : '', azione = parti[3] || '';
  if (c && !CODICE_OK.test(c)) return json(404, { errore: 'Codice non valido.' });

  // ---- rotte pubbliche (platea e schermo del proiettore): nessun accesso richiesto
  if (pubblico) {
    if (c && azione === 'stato' && metodo === 'GET') {
      const x = await M.leggiCongresso(c);
      if (!x) return json(404, { errore: 'Sessione non trovata: controlla il codice.' });
      const fase = congressoAperto(x) ? x.fase : 'fine', idx = x.idx;
      const caso = (fase === 'domanda' || fase === 'risposta') ? await leggiCaso(M, x.casi[idx]) : null;
      const l = await risposte(M, c);
      const pid = PID_OK.test(String(query?.pid || '')) ? String(query.pid) : '';
      const mia = pid ? l.find((r) => r.pid === pid && r.idx === idx) : null;
      const out = { codice: c, titolo: x.titolo, relatore: x.nomeCreatore || '', n: x.casi.length, idx, fase, aggiornato: x.aggiornato || '',
        partecipanti: new Set(l.map((r) => r.pid)).size, risposteCaso: l.filter((r) => r.idx === idx).length,
        ...(caso ? { caso: { ...casoPubblico({ ...caso, id: x.casi[idx] }) } } : {}), ...(mia ? { mia: { scelte: mia.scelte || [] } } : {}) };
      if (fase === 'risposta' && caso) {
        const d = distribuzione(caso, l, idx);
        out.soluzione = { corrette: (caso.opzioni || []).map((o, i) => (o.corretta ? i : -1)).filter((i) => i >= 0),
          note: (caso.opzioni || []).map((o) => o.nota || ''), spiegazione: caso.spiegazione || '', regola: caso.regola || '', ...d,
          ...(mia ? { mio: valuta(caso, mia.scelte || []) } : {}) };
      }
      if (fase === 'fine' || fase === 'risposta') {
        const casi = new Map(); for (const id of new Set(x.casi)) casi.set(id, await leggiCaso(M, id));
        const cl = classifica({ ...x, fase }, l, casi, valuta);
        out.classifica = cl.slice(0, 10).map((p, i) => ({ posto: i + 1, nome: p.nome || 'Anonimo', punti: p.punti, perfette: p.perfette }));
        if (pid) { const k = cl.findIndex((p) => p.pid === pid); if (k >= 0) out.mioPosto = { posto: k + 1, di: cl.length, punti: cl[k].punti, perfette: cl[k].perfette, casi: cl[k].casi }; }
      }
      return json(200, out, { 'cache-control': 'no-store' });
    }
    if (c && azione === 'risposta' && metodo === 'POST') {
      const x = await M.leggiCongresso(c);
      if (!x) return json(404, { errore: 'Sessione non trovata.' });
      if (!congressoAperto(x) || x.fase !== 'domanda') return json(409, { errore: x.fase === 'risposta' ? 'Il relatore ha già mostrato la risposta.' : 'In questo momento non si risponde.' });
      const pid = String(dati.pid || ''); if (!PID_OK.test(pid)) return json(400, { errore: 'Identificativo non valido: ricarica la pagina.' });
      if (dati.idx !== x.idx) return json(409, { errore: 'Il relatore è passato a un altro caso.' });
      const caso = await leggiCaso(M, x.casi[x.idx]); if (!caso) return json(404, { errore: 'Caso non disponibile.' });
      const n = (caso.opzioni || []).length;
      const scelte = [...new Set((Array.isArray(dati.scelte) ? dati.scelte : []).map(Number).filter((i) => Number.isInteger(i) && i >= 0 && i < n))].sort((a, b) => a - b);
      if (!scelte.length) return json(400, { errore: 'Scegli almeno una risposta.' });
      const l = await risposte(M, c);
      if (l.length >= CONGRESSO_MAX_RISPOSTE && !l.some((r) => r.pid === pid && r.idx === x.idx)) return json(429, { errore: 'Sessione piena.' });
      const r = { pid, idx: x.idx, scelte, nome: testo(dati.nome, 30), data: ora16() };
      await M.scriviRispostaCongresso(c, r);
      const m = CACHE.get(c); if (m) m.l = [...m.l.filter((y) => !(y.pid === pid && y.idx === x.idx)), r];
      return json(200, { ok: true });
    }
    return null;   // le altre rotte vogliono l'accesso: le gestisce la seconda chiamata
  }

  // ---- relatore: docenti, autori dei casi, amministratore
  const relatore = io && (io.ruolo === 'admin' || io.ruolo === 'docente' || io.autore);
  if (!relatore) return json(403, { errore: 'Le sessioni per i congressi le crea un docente.' });
  const mia = (x) => x && (x.creatore === io.id || io.ruolo === 'admin');
  if (!c && metodo === 'GET') {
    const l = (await M.elencoCongressi()).filter(mia).sort((a, b) => String(b.creata).localeCompare(String(a.creata)));
    return json(200, l.slice(0, 100).map((x) => ({ codice: x.codice, titolo: x.titolo, n: x.casi.length, creata: x.creata, fase: congressoAperto(x) ? x.fase : 'fine', idx: x.idx, scade: x.scade })));
  }
  if (!c && metodo === 'POST') {
    const titolo = testo(dati.titolo, 120);
    if (titolo.length < 3) return json(400, { errore: 'Dai un titolo alla sessione (almeno 3 caratteri).' });
    const tutti = new Map((await M.elencoCasi()).map((x) => [x.id, x]));
    const casi = [...new Set(Array.isArray(dati.casi) ? dati.casi.map(String) : [])].filter((id) => { const x = tutti.get(id); return x && (visibile(x) || io.autore || io.ruolo === 'admin'); });
    if (!casi.length || casi.length > CONGRESSO_MAX_CASI) return json(400, { errore: `Scegli da 1 a ${CONGRESSO_MAX_CASI} casi.` });
    const tutte = await M.elencoCongressi(), adesso = ora16();
    if (tutte.filter((x) => x.creatore === io.id && String(x.creata) > piuGiorni(adesso, -1)).length >= CONGRESSI_AL_GIORNO) return json(429, { errore: 'Troppe sessioni create oggi.' });
    const esistenti = new Set(tutte.map((x) => x.codice));
    let codice = nuovoCodice(); for (let k = 0; esistenti.has(codice) && k < 20; k++) codice = nuovoCodice();
    const x = { codice, titolo, casi, creatore: io.id, nomeCreatore: testo(io.nome, 80), creata: adesso, scade: piuGiorni(adesso, CONGRESSO_GIORNI), idx: 0, fase: 'attesa', aggiornato: adesso };
    await M.scriviCongresso(x);
    return json(200, { codice });
  }
  const x = await M.leggiCongresso(c);
  if (!x) return json(404, { errore: 'Sessione non trovata.' });
  if (!mia(x)) return json(403, { errore: 'Solo chi ha creato la sessione la guida.' });
  if (azione === 'regia' && metodo === 'GET') {
    const l = await risposte(M, c, true), casi = new Map();
    for (const id of new Set(x.casi)) casi.set(id, await leggiCaso(M, id));
    const caso = casi.get(x.casi[x.idx]);
    return json(200, { ...x, fase: congressoAperto(x) ? x.fase : 'fine', partecipanti: new Set(l.map((r) => r.pid)).size,
      casiInfo: x.casi.map((id) => ({ id, titolo: casi.get(id)?.titolo || id, titolo_interno: casi.get(id)?.titolo_interno || '' })),
      caso: caso ? { ...casoPubblico({ ...caso, id: x.casi[x.idx] }), corrette: (caso.opzioni || []).map((o, i) => (o.corretta ? i : -1)).filter((i) => i >= 0) } : null,
      dal_vivo: distribuzione(caso, l, x.idx),
      classifica: classifica(x, l, casi, valuta).slice(0, 20).map((p, i) => ({ posto: i + 1, nome: p.nome || 'Anonimo', punti: p.punti, perfette: p.perfette, casi: p.casi })) },
    { 'cache-control': 'no-store' });
  }
  if (azione === 'comando' && metodo === 'POST') {
    const a = String(dati.azione || ''), ultimo = x.casi.length - 1;
    if (a === 'avvia') { x.fase = 'domanda'; }
    else if (a === 'rivela') { if (x.fase !== 'domanda') return json(409, { errore: 'Prima fai rispondere la platea.' }); x.fase = 'risposta'; }
    else if (a === 'avanti') { if (x.idx >= ultimo) x.fase = 'fine'; else { x.idx++; x.fase = 'domanda'; } }
    else if (a === 'indietro') { if (x.idx > 0) { x.idx--; x.fase = 'risposta'; } }
    else if (a === 'vai') { const i = Number(dati.idx); if (!Number.isInteger(i) || i < 0 || i > ultimo) return json(400, { errore: 'Caso non valido.' }); x.idx = i; x.fase = 'domanda'; }
    else if (a === 'fine') { x.fase = 'fine'; }
    else if (a === 'riapri') { x.fase = x.fase === 'fine' ? 'risposta' : x.fase; x.scade = piuGiorni(ora16(), CONGRESSO_GIORNI); }
    else return json(400, { errore: 'Comando sconosciuto.' });
    if (!FASI.includes(x.fase)) x.fase = 'attesa';
    x.aggiornato = new Date().toISOString();
    await M.scriviCongresso(x);
    return json(200, { ok: true, idx: x.idx, fase: x.fase });
  }
  return json(404, { errore: 'non trovato' });
}
