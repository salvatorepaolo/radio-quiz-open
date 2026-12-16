# edit_logica.py (11/12/2026): attestati condivisibili e verificabili (radio-quiz.it/a/<codice>). Uso: python edit_logica.py <logica.mjs>
import sys
p = sys.argv[1]; s = open(p, encoding='utf-8').read()
if 'paginaAttestato' in s: print('già applicato'); sys.exit(0)
def rep(a, b):
    global s
    assert s.count(a) == 1, a[:80]; s = s.replace(a, b)

FUNZ = r'''
// 11/12/2026: attestati da condividere (radio-quiz.it/a/<codice>, richiesta dell'utente: «condividere su LinkedIn il punteggio o
// l'attestato di completamento dei percorsi»). Il codice è firmato dal server (account, tipo, percorso o esame, nome scelto da
// chi condivide) e a ogni apertura la pagina ricontrolla sui risultati salvati: percorso = tutti i casi superati (≥ 60%),
// esame = esame salvato e superato. Nessun record in più: se l'account viene cancellato o i dati non tornano, la pagina dice
// che l'attestato non è più verificabile. La pagina mostra solo nome scelto, titolo, numero di casi, punteggio medio, mese.
const SOGLIA_ATTESTATO = 60;
const LIVELLI_ATTESTATO = ['Base', 'Intermedio', 'Avanzato', 'Misto', 'anno', 'finale', 'libero'];
export function codiceAttestatoFirmato(segreto, d) {
  const p = Buffer.from(JSON.stringify(d)).toString('base64url');
  return `${p}.${firma(segreto, 'attestato.' + p).slice(0, 24)}`;
}
export function leggiAttestatoFirmato(segreto, codice) {
  const m = /^([A-Za-z0-9_-]{10,600})\.([0-9a-f]{24})$/.exec(String(codice || ''));
  if (!m || firma(segreto, 'attestato.' + m[1]).slice(0, 24) !== m[2]) return null;
  try { const d = JSON.parse(Buffer.from(m[1], 'base64url').toString('utf8')); return d && typeof d === 'object' && ID_OK.test(String(d.a || '')) ? d : null; } catch { return null; }
}
// percorsi del sito (percorsi.json, non nella Lambda): dalla pagina pubblica del sito stesso, tenuti 10 minuti
let PERCORSI_SITO = null;
async function percorsiSito(cfg) {
  if (cfg.percorsiFissi) return cfg.percorsiFissi();
  if (PERCORSI_SITO && Date.now() - PERCORSI_SITO.t < 600000) return PERCORSI_SITO.l;
  try {
    const r = await fetch(radice(cfg.indirizzo) + '/percorsi.json', { signal: AbortSignal.timeout(4000) });
    const l = r.ok ? await r.json() : null; if (Array.isArray(l)) PERCORSI_SITO = { t: Date.now(), l };
  } catch {}
  return PERCORSI_SITO?.l || [];
}
function titoloEsame(e) {
  return e.livello === 'anno' ? `esame simulato del ${e.anno}° anno di specializzazione` : e.livello === 'finale' ? 'esame finale simulato'
    : e.livello === 'libero' ? 'esame simulato' : `esame simulato di livello «${e.livello}»`;
}
// esito di un attestato: { tipo, titolo, n, media, data } se i risultati salvati lo confermano, altrimenti null
async function verificaAttestato(M, cfg, d) {
  const righe = (await M.risultati()).filter((r) => r.account === d.a);
  if (d.t === 'p') {
    const db = M.elencoPercorsi ? await M.elencoPercorsi().catch(() => []) : [];
    let p = db.find((x) => x.id === d.i && !x.fisso);
    if (!p) {
      const f = (await percorsiSito(cfg)).find((x) => x.id === d.i), pers = db.find((x) => x.fisso === d.i);
      if (pers?.nascosto) return null;
      p = f ? { ...f, ...(pers ? { titolo: pers.titolo || f.titolo, casi: pers.casi } : {}) } : null;
      if (p && istanzaDi(cfg).modo === 'azienda' && !pers) p = null;   // nelle aziende i percorsi del sito sono modelli vuoti
    }
    const casi = [...new Set((p?.casi || []).filter((x) => typeof x === 'string'))];
    if (!p || !casi.length) return null;
    const migliore = {}, quando = {};
    for (const r of righe.sort((x, y) => String(x.data).localeCompare(String(y.data)))) {
      if (!casi.includes(r.caso)) continue;
      migliore[r.caso] = Math.max(migliore[r.caso] ?? 0, Number(r.punteggio) || 0);
      if (quando[r.caso] == null && Number(r.punteggio) >= SOGLIA_ATTESTATO) quando[r.caso] = String(r.data || '');
    }
    if (!casi.every((c) => (migliore[c] ?? -1) >= SOGLIA_ATTESTATO)) return null;
    return { tipo: 'percorso', titolo: String(p.titolo || 'Percorso'), n: casi.length,
      media: Math.round(casi.reduce((t, c) => t + migliore[c], 0) / casi.length), data: casi.map((c) => quando[c]).sort().pop() || '' };
  }
  if (d.t === 'e' && M.elencoEsami) {
    const e = (await M.elencoEsami()).find((x) => x.account === d.a && x.data === d.i);
    if (!e || !LIVELLI_ATTESTATO.includes(e.livello) || !(Number(e.punteggio) >= SOGLIA_ATTESTATO)) return null;
    return { tipo: 'esame', titolo: titoloEsame(e), n: Number(e.n) || (e.casi || []).length, media: Math.round(Number(e.punteggio)), data: String(e.data || '') };
  }
  return null;
}
const MESI_ATT = ['gennaio', 'febbraio', 'marzo', 'aprile', 'maggio', 'giugno', 'luglio', 'agosto', 'settembre', 'ottobre', 'novembre', 'dicembre'];
const meseAnno = (d) => (/^\d{4}-\d{2}/.test(d) ? `${MESI_ATT[Number(d.slice(5, 7)) - 1]} ${d.slice(0, 4)}` : '');
// frase dell'attestato, uguale nella pagina, nell'anteprima dei social e nel testo del post
export function fraseAttestato(nome, v) {
  return v.tipo === 'percorso' ? `${nome} ha completato il percorso «${v.titolo}» su Quiz Radiologia` : `${nome} ha superato l'${v.titolo} su Quiz Radiologia`;
}
// pagina pubblica dell'attestato: verifica e anteprima (Open Graph) per LinkedIn e gli altri social
export function paginaAttestato(nome, v, codice, indirizzo) {
  const base = radice(indirizzo), img = `${base}/img/attestato.jpg`;
  const titolo = v ? fraseAttestato(nome, v) : 'Attestato non verificabile · Quiz Radiologia';
  const descr = v ? `${v.n} casi clinici reali di diagnostica per immagini${v.tipo === 'percorso' ? ', tutti superati' : ''}, punteggio medio ${v.media}%${meseAnno(v.data) ? `, ${meseAnno(v.data)}` : ''}. Attestato verificato da Quiz Radiologia, formazione gratuita in radiologia.`
    : 'Questo attestato non è più verificabile: il link è sbagliato, l\'account è stato cancellato o i risultati non lo confermano più.';
  const prova = `${base}/c/caso?da=attestato`, percorsi = `${base}/?da=attestato#/percorsi`;
  return `<!doctype html><html lang="it"><head><meta charset="utf-8"><title>${escH(titolo)}</title>
<meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><meta name="description" content="${escH(descr)}">
<meta property="og:type" content="website"><meta property="og:site_name" content="Quiz Radiologia"><meta property="og:locale" content="it_IT">
<meta property="og:title" content="${escH(titolo)}"><meta property="og:description" content="${escH(descr)}">
<meta property="og:url" content="${escH(`${base}/a/${codice}`)}"><meta property="og:image" content="${escH(img)}">
<meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta property="og:image:alt" content="Attestato di Quiz Radiologia">
<meta name="twitter:card" content="summary_large_image"><meta name="twitter:title" content="${escH(titolo)}"><meta name="twitter:description" content="${escH(descr)}"><meta name="twitter:image" content="${escH(img)}">
<style>body{margin:0;font-family:system-ui,-apple-system,"Segoe UI",sans-serif;background:#f4f6f9;color:#1b2430}main{max-width:640px;margin:6vh auto;padding:0 18px}
.att{background:#fff;border:1px solid #d9e0ea;border-radius:14px;padding:30px 28px;box-shadow:0 2px 10px rgba(16,24,40,.06)}
.marca{color:#2f7de1;font-weight:700;letter-spacing:.04em;font-size:13px;text-transform:uppercase}h1{font-size:24px;line-height:1.3;margin:14px 0 10px}
.ok{display:inline-block;background:#e6f4ea;color:#1e6b34;border-radius:20px;padding:4px 12px;font-size:14px;font-weight:600}.no{background:#fdecec;color:#9b1c1c}
.dati{margin:18px 0;padding:0;list-style:none}.dati li{padding:6px 0;border-bottom:1px solid #eef1f5}.muted{color:#5b6576;font-size:13px}
.azioni{margin-top:22px;display:flex;flex-wrap:wrap;gap:10px}.azioni a{background:#2f7de1;color:#fff;text-decoration:none;padding:10px 16px;border-radius:8px;font-weight:600}
.azioni a.sec{background:#fff;color:#2f7de1;border:1px solid #2f7de1}</style></head>
<body><main><div class="att"><div class="marca">Quiz Radiologia · attestato</div>
${v ? `<h1>${escH(titolo)}</h1><span class="ok">✓ Verificato sui risultati registrati</span>
<ul class="dati"><li>${escH(v.tipo === 'percorso' ? `Percorso: ${v.titolo}` : `Prova: ${v.titolo}`)}</li><li>${v.n} casi clinici reali${v.tipo === 'percorso' ? `, tutti superati (punteggio ≥ ${SOGLIA_ATTESTATO}%)` : ''}</li>
<li>Punteggio medio: ${v.media}%</li>${meseAnno(v.data) ? `<li>Completato: ${escH(meseAnno(v.data))}</li>` : ''}</ul>
<p class="muted">Il nome è quello scelto da chi ha condiviso l'attestato. Quiz Radiologia è una piattaforma gratuita e open source per la formazione in diagnostica per immagini: casi reali e anonimi da leggere in un visualizzatore DICOM, con la correzione subito. Scopo formativo: non è un titolo ECM né una certificazione professionale.</p>`
    : `<h1>Attestato non verificabile</h1><span class="ok no">✗ Non confermato</span><p>${escH(descr)}</p>`}
<div class="azioni"><a href="${escH(prova)}">Prova un caso gratis</a><a class="sec" href="${escH(percorsi)}">Scopri i percorsi</a></div></div>
<p class="muted" style="text-align:center;margin-top:14px">radio-quiz.it · <span lang="en">Verified certificate of completion — Quiz Radiologia, free radiology training</span></p></main></body></html>`;
}
'''
rep("\nexport async function gestisci(req, cfg) {", FUNZ + "\nexport async function gestisci(req, cfg) {")

rep("  if (parti[0] !== 'api') return json(404, { errore: 'non trovato' });",
"""  // 11/12: attestato condiviso (radio-quiz.it/a/<codice>): verifica a ogni apertura, anteprima per i social
  if (parti[0] === 'a' && (metodo === 'GET' || metodo === 'HEAD') && parti.length === 2) {
    const codice = String(parti[1]), d = cfg.segreto ? leggiAttestatoFirmato(cfg.segreto, codice) : null, M0 = cfg.magazzino;
    const acc = d ? await M0.leggiAccount(d.a).catch(() => null) : null;
    const v = acc && acc.attivo !== false ? await verificaAttestato(M0, cfg, d).catch(() => null) : null;
    return { stato: v ? 200 : 404, headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'public, max-age=300' },
      corpo: paginaAttestato(pulisciTesto(d?.n, 80) || 'Un medico', v, codice, cfg.indirizzo) };
  }
  if (parti[0] !== 'api') return json(404, { errore: 'non trovato' });""")

rep("""    p.nome = io.nome;
    return json(200, p);
  }
""", """    p.nome = io.nome;
    return json(200, p);
  }
  // 11/12: link firmato per condividere un attestato (percorso completato o esame superato): solo se i risultati lo confermano.
  // Il nome mostrato lo sceglie chi condivide (di base il suo); il link non contiene email né altri dati dell'account.
  if (parti[1] === 'io' && parti[2] === 'attestato' && metodo === 'POST') {
    if (admin || io.id === 'ospite' || !cfg.segreto) return json(403, { errore: 'serve un account personale' });
    const t = dati.tipo === 'esame' ? 'e' : dati.tipo === 'percorso' ? 'p' : '';
    const i = String(dati.id || '').slice(0, 64), nome = pulisciTesto(dati.nome, 80) || pulisciTesto(io.nome, 80);
    if (!t || !i || (t === 'p' && !ID_OK.test(i)) || (t === 'e' && !/^\\d{4}-\\d{2}-\\d{2} \\d{2}:\\d{2}$/.test(i))) return json(400, { errore: 'attestato non valido' });
    if (nome.length < 2) return json(400, { errore: 'scrivi il nome da mostrare' });
    const d = { a: io.id, t, i, n: nome }, v = await verificaAttestato(M, cfg, d);
    if (!v) return json(400, { errore: t === 'p' ? 'il percorso non risulta completato: servono tutti i casi con almeno il 60%' : 'l\\'esame non risulta superato' });
    const codice = codiceAttestatoFirmato(cfg.segreto, d);
    return json(200, { ...v, nome, codice, link: radice(cfg.indirizzo) + '/a/' + codice, frase: fraseAttestato(nome, v) });
  }
""")
open(p, 'w', encoding='utf-8').write(s); print('ok')
