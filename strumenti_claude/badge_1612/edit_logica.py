# 16/12/2026 badge: modifiche idempotenti a cloud/api/logica.mjs
import sys, pathlib
p = pathlib.Path(sys.argv[1]); s = p.read_text()
def una(vecchio, nuovo, chiave):
    global s
    if chiave in s: return
    assert s.count(vecchio) == 1, vecchio[:80]
    s = s.replace(vecchio, nuovo)
una("import { CASO_SPOT } from './spot.mjs';",
    "import { CASO_SPOT } from './spot.mjs';\nimport { calcolaBadge, paginaBadge, fraseBadge, ID_BADGE, FAMIGLIE_BADGE } from './badge.mjs';   // 16/12: badge da condividere sui social",
    "from './badge.mjs'")
helper = r'''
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
'''
una("export async function gestisci(req, cfg) {", helper + "\nexport async function gestisci(req, cfg) {", "export async function badgeDi(")
pagina = r'''  // 16/12: badge condiviso (radio-quiz.it/b/<codice>): verifica a ogni apertura, anteprima per i social
  if (parti[0] === 'b' && (metodo === 'GET' || metodo === 'HEAD') && parti.length === 2) {
    const codice = String(parti[1]), d0 = cfg.segreto ? leggiAttestatoFirmato(cfg.segreto, codice) : null, M0 = cfg.magazzino;
    const d = d0 && d0.t === 'b' && ID_BADGE.test(String(d0.i || '')) ? d0 : null;
    const acc = d ? await M0.leggiAccount(d.a).catch(() => null) : null;
    const b = acc && acc.attivo !== false && acc.ruolo !== 'admin' ? (await badgeDi(M0, cfg, acc).catch(() => [])).find((x) => x.id === d.i && x.ottenuto) || null : null;
    return { stato: b ? 200 : 404, headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'public, max-age=300' },
      corpo: paginaBadge(pulisciTesto(d?.n, 80) || 'Un medico', b, codice, radice(cfg.indirizzo)) };
  }
'''
una("  if (parti[0] !== 'api') return json(404, { errore: 'non trovato' });", pagina + "  if (parti[0] !== 'api') return json(404, { errore: 'non trovato' });", "radio-quiz.it/b/<codice>")
api = r'''  // 16/12: badge — elenco (ottenuti e da sbloccare) e link firmato da condividere, solo se i risultati lo confermano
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
'''
una("  // 11/12: link firmato per condividere un attestato", api + "  // 11/12: link firmato per condividere un attestato", "parti[2] === 'badge'")
p.write_text(s); print('ok')
