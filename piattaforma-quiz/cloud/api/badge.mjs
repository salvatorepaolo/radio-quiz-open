// 16/12/2026: badge da condividere sui social (richiesta dell'utente: «Possiamo mettere speciali badge da condividere sui
// social?»; scelte: traguardi di casi, distretto e metodica, percorsi/ESR/screening, sfide e community; link con anteprima,
// immagine da scaricare, bacheca nel profilo). Come gli attestati, i badge non sono salvati da nessuna parte: si calcolano
// ogni volta dai risultati registrati, quindi il link condiviso (radio-quiz.it/b/<codice>) si verifica a ogni apertura.
// Un badge ottenuto resta: le condizioni si controllano in ordine di tempo e vale la prima volta che sono vere.
// Funzioni pure: logica.mjs passa risultati, casi, percorsi, programma, sfide e classifica.

import { casiRichiesti } from './stagione.mjs';
export const SOGLIA_BADGE = 60;            // caso superato, come gli attestati
export const MEDIA_DISTRETTO = 80;         // media richiesta per i badge di distretto e di metodica
export const CASI_DISTRETTO = 10;          // casi diversi richiesti (e casi visibili minimi perché il badge esista)
export const FAMIGLIE_BADGE = {
  traguardi: { nome: 'Traguardi', en: 'Milestones' },
  distretti: { nome: 'Distretti e metodiche', en: 'Body areas and modalities' },
  percorsi: { nome: 'Percorsi, ESR e screening', en: 'Paths, ESR and screening' },
  community: { nome: 'Sfide e community', en: 'Challenges and community' },
};
const ICONE_DISTRETTO = { Torace: '🫁', Encefalo: '🧠', Cuore: '🫀', Mammella: '🎀', Addome: '🩻', Fegato: '🩻', Rene: '🩻', 'Muscolo-scheletrico': '🦴', Rachide: '🦴', 'Arti inferiori': '🦴', Pelvi: '🩻', Ostetricia: '🤰' };
const ICONE_METODICA = { TC: '🌀', RM: '🧲', RX: '☢️', Ecografia: '📡', Mammografia: '🎀', 'Medicina nucleare': '⚛️', Vetrini: '🔬', Angiografia: '🩸' };
export const slugBadge = (s) => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40);
export const ID_BADGE = /^[a-z0-9][a-z0-9-]{1,60}$/;

const giornoRoma = (d) => { const t = Date.parse(String(d).replace(' ', 'T') + ':00Z'); return Number.isFinite(t) ? new Date(t).toLocaleDateString('sv-SE', { timeZone: 'Europe/Rome' }) : ''; };
const giornoDopo = (g) => new Date(Date.parse(g + 'T12:00:00Z') + 864e5).toISOString().slice(0, 10);

/**
 * Badge di un account. x = {
 *   account: { id, autore, revisore, classificaSedi, ateneo, paese },
 *   righe: risultati dell'account (caso, data, punteggio, perfetta),
 *   casi: tutti i casi (id, distretto, modalita, visibile, screening, autore, revisione),
 *   percorsi: [{ id, titolo, casi }], programma: programma.json o null,
 *   sfide: [{ vinta: bool, giocata: bool, data }], podio: { pos, nome, data } | null }
 * → [{ id, famiglia, icona, titolo, en, descr, ottenuto, data, val, soglia }]
 */
export function calcolaBadge(x) {
  const out = [], add = (b) => out.push({ ottenuto: false, data: '', val: 0, ...b });
  const visibili = (x.casi || []).filter((c) => c.visibile !== false), perId = new Map(visibili.map((c) => [c.id, c]));
  const righe = [...(x.righe || [])].filter((r) => perId.has(String(r.caso))).sort((a, b) => String(a.data).localeCompare(String(b.data)));

  // ---- traguardi: casi diversi letti, risposte esatte di fila (primo tentativo, come i punti), giorni di fila
  const visti = new Set(), quandoN = {}; let serie = 0, serieMax = 0; const quandoSerie = {};
  const giorni = []; for (const r of righe) { const g = giornoRoma(r.data); if (g && giorni[giorni.length - 1] !== g) giorni.push(g); }
  for (const r of righe) {
    const c = String(r.caso); if (visti.has(c)) continue; visti.add(c);
    quandoN[visti.size] = r.data;
    serie = r.perfetta ? serie + 1 : 0; if (serie > serieMax) { serieMax = serie; quandoSerie[serie] = r.data; }
  }
  for (const n of [10, 50, 100, 250]) add({ id: `casi-${n}`, famiglia: 'traguardi', icona: n >= 100 ? '🏅' : '🩻', titolo: `${n} casi letti`, en: `${n} cases read`,
    descr: `${n} casi clinici diversi letti e corretti`, ottenuto: visti.size >= n, data: quandoN[n] || '', val: Math.min(visti.size, n), soglia: n });
  for (const n of [5, 10]) add({ id: `serie-${n}`, famiglia: 'traguardi', icona: '🎯', titolo: `${n} risposte esatte di fila`, en: `${n} correct answers in a row`,
    descr: `${n} casi nuovi di fila con la risposta esatta al primo tentativo`, ottenuto: serieMax >= n, data: quandoSerie[n] || '', val: Math.min(serieMax, n), soglia: n });
  let corsa = 0, corsaMax = 0; const quandoCorsa = {};
  for (let i = 0; i < giorni.length; i++) { corsa = i && giorni[i] === giornoDopo(giorni[i - 1]) ? corsa + 1 : 1; if (corsa > corsaMax) { corsaMax = corsa; quandoCorsa[corsa] = giorni[i]; } }
  for (const n of [7, 30]) add({ id: `giorni-${n}`, famiglia: 'traguardi', icona: '🔥', titolo: `${n} giorni di fila`, en: `${n}-day streak`,
    descr: `almeno un caso al giorno per ${n} giorni consecutivi`, ottenuto: corsaMax >= n, data: quandoCorsa[n] ? quandoCorsa[n] + ' 23:59' : '', val: Math.min(corsaMax, n), soglia: n });

  // ---- distretti e metodiche: almeno CASI_DISTRETTO casi diversi con media dei migliori punteggi ≥ MEDIA_DISTRETTO
  const gruppo = (campo, pref, icone, etichetta, en) => {
    const conta = new Map(); for (const c of visibili) if (c[campo]) conta.set(c[campo], (conta.get(c[campo]) || 0) + 1);
    for (const [nome, tot] of [...conta].filter(([, t]) => t >= CASI_DISTRETTO).sort((a, b) => b[1] - a[1])) {
      const migliore = new Map(); let data = '', fatti = 0, media = 0;
      for (const r of righe) {
        if (perId.get(String(r.caso))[campo] !== nome) continue;
        migliore.set(String(r.caso), Math.max(migliore.get(String(r.caso)) ?? 0, Number(r.punteggio) || 0));
        const v = [...migliore.values()]; fatti = v.length; media = Math.round(v.reduce((s, y) => s + y, 0) / v.length);
        if (!data && fatti >= CASI_DISTRETTO && media >= MEDIA_DISTRETTO) data = r.data;
      }
      add({ id: `${pref}-${slugBadge(nome)}`, famiglia: 'distretti', icona: icone[nome] || '🩻', titolo: `${etichetta} ${nome}`, en: `${en}: ${nome}`,
        descr: `almeno ${CASI_DISTRETTO} casi di ${nome} con punteggio medio ≥ ${MEDIA_DISTRETTO}%`, ottenuto: !!data, data,
        val: Math.min(fatti, CASI_DISTRETTO), soglia: CASI_DISTRETTO, ...(fatti ? { media } : {}), totale: tot });
    }
  };
  gruppo('distretto', 'd', ICONE_DISTRETTO, 'Distretto', 'Body area');
  gruppo('modalita', 'm', ICONE_METODICA, 'Metodica', 'Modality');

  // ---- percorsi completati (tutti i casi superati), curriculum ESR (livelli I e II), screening mammografico
  const migliore = new Map(), primaSup = new Map();
  for (const r of righe) {
    const c = String(r.caso), p = Number(r.punteggio) || 0;
    migliore.set(c, Math.max(migliore.get(c) ?? 0, p));
    if (p >= SOGLIA_BADGE && !primaSup.has(c)) primaSup.set(c, r.data);
  }
  const sup = (id) => (migliore.get(id) ?? -1) >= SOGLIA_BADGE;
  for (const p of x.percorsi || []) {
    const casi = [...new Set((p.casi || []).filter((id) => typeof id === 'string' && perId.has(id)))];
    if (casi.length < 3) continue;
    const richiesti = casiRichiesti(casi, sup, (c) => primaSup.get(c)), fatti = casi.filter(sup), ok = fatti.length === richiesti.length;
    add({ id: `p-${slugBadge(p.id)}`, famiglia: 'percorsi', icona: '🎓', titolo: `Percorso «${p.titolo}»`, en: `Path: ${p.titolo}`,
      descr: `tutti i ${richiesti.length} casi del percorso superati (punteggio ≥ ${SOGLIA_BADGE}%)`, ottenuto: ok,
      data: ok ? richiesti.map((c) => primaSup.get(c)).sort().pop() : '', val: fatti.length, soglia: richiesti.length, percorso: p.id });
  }
  const P = x.programma;
  if (P?.aree && P.esr?.capitoli) {
    const temi = P.aree.flatMap((a) => a.temi || []).map((t) => {
      const casi = (t.casi || []).filter((id) => perId.has(id)), s = casi.filter(sup);
      return { t, casi, s, coperto: casi.length > 0 && s.length >= Math.min(3, casi.length) };
    });
    for (const L of [1, 2]) {
      const cap = P.esr.capitoli.filter((c) => (c.livello || (/^B-II-/.test(c.codice) ? 2 : 1)) === L).map((c) => {
        const miei = temi.filter((y) => (y.t.esr || []).includes(c.codice) && y.casi.length);
        return { miei, completo: miei.length > 0 && miei.every((y) => y.coperto) };
      }).filter((c) => c.miei.length);
      if (!cap.length) continue;
      const fatti = cap.filter((c) => c.completo).length, ok = fatti === cap.length, LL = L === 2 ? 'II' : 'I';
      const data = ok ? [...new Set(cap.flatMap((c) => c.miei.flatMap((y) => y.s)))].map((id) => primaSup.get(id)).sort().pop() : '';
      add({ id: `esr-${L}`, famiglia: 'percorsi', icona: '🇪🇺', titolo: `Curriculum europeo ESR · Livello ${LL}`, en: `European curriculum (ESR) · Level ${LL}`,
        descr: `tutti i capitoli del livello ${LL} coperti con casi superati (mappato sull'European Training Curriculum, non approvato né riconosciuto dall'ESR)`,
        ottenuto: ok, data, val: fatti, soglia: cap.length });
    }
  }
  const scr = new Set(visibili.filter((c) => c.screening?.classe).map((c) => c.id));
  if (scr.size >= 10) {
    const letti = new Set(), quando = {};
    for (const r of righe) { const c = String(r.caso); if (!scr.has(c) || letti.has(c)) continue; letti.add(c); quando[letti.size] = r.data; }
    for (const n of [20, 50].filter((n) => n <= scr.size)) add({ id: `screening-${n}`, famiglia: 'percorsi', icona: '🎀', titolo: `Screening mammografico: ${n} esami`, en: `Screening mammography: ${n} exams`,
      descr: `${n} mammografie di screening lette (primo livello)`, ottenuto: letti.size >= n, data: quando[n] || '', val: Math.min(letti.size, n), soglia: n });
  }

  // ---- sfide e community
  const sf = x.sfide || [], vinte = sf.filter((s) => s.vinta).sort((a, b) => String(a.data).localeCompare(String(b.data)));
  const giocate = sf.filter((s) => s.giocata).sort((a, b) => String(a.data).localeCompare(String(b.data)));
  add({ id: 'sfida-vinta', famiglia: 'community', icona: '🏆', titolo: 'Sfida vinta', en: 'Challenge won', descr: 'primo posto in una sfida chiusa con almeno un altro partecipante',
    ottenuto: vinte.length > 0, data: vinte[0]?.data || '', val: Math.min(vinte.length, 1), soglia: 1 });
  add({ id: 'sfide-5', famiglia: 'community', icona: '⚔️', titolo: '5 sfide giocate', en: '5 challenges played', descr: 'cinque sfide con almeno un caso svolto',
    ottenuto: giocate.length >= 5, data: giocate[4]?.data || '', val: Math.min(giocate.length, 5), soglia: 5 });
  const a = x.account || {};
  if (x.podio || a.classificaSedi) add({ id: 'podio', famiglia: 'community', icona: '🥇', titolo: x.podio ? `${x.podio.nome}: sul podio` : 'Sede sul podio', en: 'Top 3 university or country',
    descr: 'la tua università (o il tuo paese) tra le prime 3 della classifica di sempre, con il tuo contributo', ottenuto: !!x.podio, data: x.podio?.data || '', val: x.podio ? 1 : 0, soglia: 1, ...(x.podio ? { pos: x.podio.pos } : {}) });
  const miei = visibili.filter((c) => c.autore && c.autore === a.id).map((c) => String(c.aggiornato || '')).sort();
  if (a.autore || miei.length) add({ id: 'autore', famiglia: 'community', icona: '✍️', titolo: 'Autore di casi', en: 'Case author', descr: 'almeno un caso scritto e pubblicato per la community',
    ottenuto: miei.length > 0, data: miei[0] || '', val: Math.min(miei.length, 1), soglia: 1 });
  const rev = visibili.filter((c) => c.revisione?.account && c.revisione.account === a.id).map((c) => String(c.revisione.data || '')).sort();
  if (a.revisore || rev.length) add({ id: 'revisore-10', famiglia: 'community', icona: '🔍', titolo: 'Revisore: 10 casi', en: 'Reviewer: 10 cases', descr: 'dieci casi rivisti come revisore della piattaforma',
    ottenuto: rev.length >= 10, data: rev[9] || '', val: Math.min(rev.length, 10), soglia: 10 });
  return out;
}

// frase del badge, uguale nella pagina, nell'anteprima dei social e nel testo del post
export function fraseBadge(nome, b) {
  return `${nome} ha ottenuto il badge «${b.titolo}» su Quiz Radiologia`;
}
const MESI = ['gennaio', 'febbraio', 'marzo', 'aprile', 'maggio', 'giugno', 'luglio', 'agosto', 'settembre', 'ottobre', 'novembre', 'dicembre'];
export const meseBadge = (d) => (/^\d{4}-\d{2}/.test(d || '') ? `${MESI[Number(d.slice(5, 7)) - 1]} ${d.slice(0, 4)}` : '');
const escH = (t) => String(t ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
// pagina pubblica del badge: verifica e anteprima (Open Graph) per LinkedIn, Facebook, WhatsApp e Telegram
export function paginaBadge(nome, b, codice, base) {
  const img = `${base}/img/badge-${b ? b.famiglia : 'traguardi'}.jpg`;
  const titolo = b ? fraseBadge(nome, b) : 'Badge non verificabile · Quiz Radiologia';
  const descr = b ? `${b.icona} ${b.titolo}: ${b.descr}${meseBadge(b.data) ? `, ${meseBadge(b.data)}` : ''}. Verificato sui risultati registrati da Quiz Radiologia, formazione gratuita e open source in radiologia.`
    : 'Questo badge non è più verificabile: il link è sbagliato, l\'account è stato cancellato o i risultati non lo confermano più.';
  const prova = `${base}/c/caso?da=badge`, scopri = `${base}/?da=badge`;
  return `<!doctype html><html lang="it"><head><meta charset="utf-8"><title>${escH(titolo)}</title>
<meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><meta name="description" content="${escH(descr)}">
<meta property="og:type" content="website"><meta property="og:site_name" content="Quiz Radiologia"><meta property="og:locale" content="it_IT">
<meta property="og:title" content="${escH(titolo)}"><meta property="og:description" content="${escH(descr)}">
<meta property="og:url" content="${escH(`${base}/b/${codice}`)}"><meta property="og:image" content="${escH(img)}">
<meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta property="og:image:alt" content="Badge di Quiz Radiologia">
<meta name="twitter:card" content="summary_large_image"><meta name="twitter:title" content="${escH(titolo)}"><meta name="twitter:description" content="${escH(descr)}"><meta name="twitter:image" content="${escH(img)}">
<style>body{margin:0;font-family:system-ui,-apple-system,"Segoe UI",sans-serif;background:#0f172a;color:#1b2430}main{max-width:560px;margin:6vh auto;padding:0 18px}
.att{background:#fff;border-radius:18px;padding:30px 28px;text-align:center;box-shadow:0 8px 30px rgba(0,0,0,.25)}
.marca{color:#2f7de1;font-weight:700;letter-spacing:.06em;font-size:13px;text-transform:uppercase}
.medaglia{width:132px;height:132px;margin:18px auto 8px;border-radius:50%;display:flex;align-items:center;justify-content:center;font-size:62px;background:radial-gradient(circle at 35% 30%,#fff6d5,#f5c542 55%,#c8901a);box-shadow:0 0 0 6px #fde68a,0 6px 18px rgba(200,144,26,.45)}
.no .medaglia{filter:grayscale(1);opacity:.5}h1{font-size:23px;line-height:1.3;margin:12px 0 6px}.tit{font-size:18px;font-weight:700;color:#0f172a}
.ok{display:inline-block;background:#e6f4ea;color:#1e6b34;border-radius:20px;padding:4px 12px;font-size:14px;font-weight:600;margin:10px 0}.ko{background:#fdecec;color:#9b1c1c}
.muted{color:#5b6576;font-size:13px}.azioni{margin-top:20px;display:flex;flex-wrap:wrap;gap:10px;justify-content:center}.azioni a{background:#2f7de1;color:#fff;text-decoration:none;padding:10px 16px;border-radius:8px;font-weight:600}
.azioni a.sec{background:#fff;color:#2f7de1;border:1px solid #2f7de1}.piede{color:#94a3b8;text-align:center;margin-top:14px;font-size:13px}</style></head>
<body><main><div class="att${b ? '' : ' no'}"><div class="marca">Quiz Radiologia · badge</div><div class="medaglia">${b ? escH(b.icona) : '🏅'}</div>
${b ? `<div class="tit">${escH(b.titolo)}</div><h1>${escH(nome)}</h1><p>${escH(b.descr.charAt(0).toUpperCase() + b.descr.slice(1))}${meseBadge(b.data) ? ` · ${escH(meseBadge(b.data))}` : ''}</p>
<span class="ok">✓ Verificato sui risultati registrati</span>
<p class="muted">Il nome è quello scelto da chi ha condiviso il badge. Quiz Radiologia è una piattaforma gratuita e open source per la formazione in diagnostica per immagini: casi reali e anonimi da leggere in un visualizzatore DICOM, con la correzione subito. Scopo formativo: non è un titolo ECM né una certificazione professionale.</p>`
    : `<h1>Badge non verificabile</h1><span class="ok ko">✗ Non confermato</span><p>${escH(descr)}</p>`}
<div class="azioni"><a href="${escH(prova)}">Prova un caso gratis</a><a class="sec" href="${escH(scopri)}">Scopri Quiz Radiologia</a></div></div>
<p class="piede">radio-quiz.it · <span lang="en">Verified badge — Quiz Radiologia, free radiology training</span></p></main></body></html>`;
}
