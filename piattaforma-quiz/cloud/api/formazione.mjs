// formazione.mjs (17/12/2026): dati anonimi e aggregati sulla formazione, per la SIRM e per il dialogo con le scuole.
// Dove sbagliano di più gli specializzandi: per distretto e per metodica, punteggio medio, risposte esatte, reperto
// principale mancato, distrattori più scelti, reperto trovato («Trova il reperto»); per anno di corso.
// Regole: si conta solo il PRIMO tentativo di ogni persona su ogni caso in ogni modalità; un gruppo compare solo con
// almeno MINIMO persone diverse (come il confronto anonimo); mai nomi, account, sedi o date delle singole risposte.
// Solo amministratore e docenti. Esportazione CSV dalla pagina.
export const MINIMO = 5;
const MODI = ['scelte', 'reperto', 'referto'];
const modoDi = (r) => (MODI.includes(r?.dettagli?.modo) ? r.dettagli.modo : 'scelte');

/** righe: risultati salvati; account: Map id → account; casi: Map id → caso. */
export function datiFormazione(righe, account, casi, { categoria = 'specializzando', minimo = MINIMO } = {}) {
  // primo tentativo per persona, caso e modalità
  const prime = new Map();
  for (const r of [...righe].sort((a, b) => String(a.data).localeCompare(String(b.data)))) {
    const a = account.get(r.account); if (!a || a.ruolo === 'admin') continue;
    if (categoria && (a.categoria || '') !== categoria) continue;
    const c = casi.get(String(r.caso)); if (!c) continue;
    const k = `${r.account}|${r.caso}|${modoDi(r)}`; if (!prime.has(k)) prime.set(k, { r, a, c });
  }
  const nuovo = () => ({ persone: new Set(), tentativi: 0, somma: 0, esatte: 0, scelte: 0, principaleMancato: 0, reperto: 0, centrato: 0, referto: 0, sommaReferto: 0, distrattori: new Map() });
  const perDistretto = new Map(), perMetodica = new Map(), perAnno = new Map(), tot = nuovo();
  const aggiungi = (g, { r, a }, modo) => {
    g.persone.add(a.id); g.tentativi++; g.somma += Number(r.punteggio) || 0; if (r.perfetta) g.esatte++;
    if (modo === 'scelte' && Array.isArray(r.opzioni) && r.opzioni.length) {
      g.scelte++;
      if (r.opzioni.some((o) => o.tipo === 'principale' && !o.s)) g.principaleMancato++;
      for (const o of r.opzioni) if (o.tipo === 'distrattore' && o.s) g.distrattori.set(o.t, (g.distrattori.get(o.t) || 0) + 1);
    }
    if (modo === 'reperto') { g.reperto++; if (r.loc === 'centrato') g.centrato++; }
    if (modo === 'referto') { g.referto++; g.sommaReferto += Number(r.punteggio) || 0; }
  };
  const gruppo = (m, k) => { if (!m.has(k)) m.set(k, nuovo()); return m.get(k); };
  for (const x of prime.values()) {
    const modo = modoDi(x.r);
    aggiungi(tot, x, modo);
    aggiungi(gruppo(perDistretto, x.c.distretto || 'Non indicato'), x, modo);
    aggiungi(gruppo(perMetodica, x.c.modalita || 'Altro'), x, modo);
    if (categoria === 'specializzando' && /^[1-6]$/.test(String(x.a.anno || ''))) aggiungi(gruppo(perAnno, `${x.a.anno}° anno`), x, modo);
  }
  const pc = (n, d) => (d ? Math.round((100 * n) / d) : null);
  const riassunto = (nome, g) => ({
    nome, persone: g.persone.size, tentativi: g.tentativi, punteggio: pc(g.somma, g.tentativi * 100), esatte: pc(g.esatte, g.tentativi),
    principaleMancato: pc(g.principaleMancato, g.scelte), repertoTrovato: pc(g.centrato, g.reperto), referto: g.referto ? Math.round(g.sommaReferto / g.referto) : null,
    // distrattori scelti da almeno 3 persone: % sulle risposte a scelta multipla del gruppo
    errori: [...g.distrattori].filter(([, n]) => n >= 3).sort((p, q) => q[1] - p[1]).slice(0, 5).map(([t, n]) => ({ testo: t, quota: pc(n, g.scelte) })),
  });
  const elenco = (m) => [...m].filter(([, g]) => g.persone.size >= minimo).map(([k, g]) => riassunto(k, g)).sort((p, q) => (p.punteggio ?? 101) - (q.punteggio ?? 101));
  const nascosti = (m) => [...m].filter(([, g]) => g.persone.size < minimo).length;
  return {
    categoria, minimo, totale: riassunto('Totale', tot), distretti: elenco(perDistretto), metodiche: elenco(perMetodica),
    anni: elenco(perAnno).sort((p, q) => p.nome.localeCompare(q.nome)), nascosti: nascosti(perDistretto) + nascosti(perMetodica),
  };
}

export async function gestisciFormazione({ parti, metodo, query, admin, docente, M, json }) {
  if (parti[1] !== 'formazione' || metodo !== 'GET' || parti.length !== 2) return null;
  if (!admin && !docente) return json(403, { errore: 'solo amministratore e docenti' });
  const categoria = ['specializzando', 'studente', 'radiologo', 'medico', 'tsrm', ''].includes(query?.categoria) ? query.categoria : 'specializzando';
  const [righe, acc, casi] = await Promise.all([M.risultati(), M.elencoAccount(), M.elencoCasi()]);
  return json(200, datiFormazione(righe, new Map(acc.map((a) => [a.id, a])), new Map(casi.map((c) => [c.id, c])), { categoria }));
}
