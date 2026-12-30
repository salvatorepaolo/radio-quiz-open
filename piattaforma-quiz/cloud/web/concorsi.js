// Concorsi con correzione anonima (14/12/2026), radiologia e anatomia patologica. Regole sul server: api/concorsi.mjs.
// Pagine della commissione: #/concorsi (elenco), #/concorsi/nuovo, #/concorsi/<C>/<scheda> (impostazioni, casi, candidati,
// prova, correzione, graduatoria), #/concorsi/<C>/caso/<n> (il caso con la soluzione, con gli strumenti concessi).
// Pagine del candidato, senza account: #/concorso[/<C>] (accesso con i due codici), #/concorso/prova, #/concorso/caso/<n>.
// I dati anagrafici dei candidati si cifrano qui (concorsi-cifra.js): al server arrivano solo le buste.
// Si carica solo quando serve (app.js, caricaConcorsi). Niente import './app.js'.
import { EN } from './i18n.js';
import * as K from './concorsi-cifra.js';
let A = null;
export const collega = (p) => { A = p; };
const L = (it, en) => (EN ? en : it);
const e = (s) => A.esc(s);
const corpo = () => A.$('#concorsi-corpo');
const STATI = { preparazione: L('in preparazione', 'in preparation'), 'in corso': L('prova in corso', 'exam in progress'), terminata: L('prova terminata: correzione', 'exam over: marking'),
  corretto: L('correzione chiusa', 'marking closed'), graduatoria: L('graduatoria pubblicata', 'ranking published') };
const TIPI = { scelta: L('Scelta multipla', 'Multiple choice'), referto: L('Referto libero', 'Free-text report'), strutturato: L('Referto strutturato', 'Structured report') };
const CORREZIONI = { scelta: L('Scelta multipla: punti dalla chiave del caso (la commissione può cambiarli con una motivazione)', 'Multiple choice: points from the case key (the board may change them with a reason)'),
  referto: L('Referto libero: voto della commissione', 'Free-text report: marked by the board'), strutturato: L('Referto strutturato (schema di referto): voto della commissione', 'Structured report (report template): marked by the board'),
  misto: L('Misto: tipo scelto caso per caso', 'Mixed: type chosen case by case') };
const GRUPPI = [['misure', L('Misure: distanza, ROI e densità, angoli, RECIST, volumi, frecce', 'Measurements: distance, ROI and density, angles, RECIST, volumes, arrows')],
  ['mpr', L('Ricostruzioni: piani coronale e sagittale, MPR e 3D, spessore', 'Reconstructions: coronal and sagittal planes, MPR and 3D, slab')],
  ['lente', L('Lente d\'ingrandimento', 'Magnifier')], ['elaborazione', L('Elaborazione: inverti, nitidezza, equalizzazione', 'Processing: invert, sharpening, equalisation')],
  ['confronto', L('Confronto: punto collegato tra riquadri, confronto con l\'esame precedente', 'Comparison: linked point between panes, comparison with the prior exam')],
  ['aiuti', L('Aiuti alla diagnosi: score, calcolatori, IA, anatomia (sconsigliati in un concorso)', 'Diagnostic aids: scores, calculators, AI, anatomy (not advised in an exam)')]];
const SEMPRE = L('Sempre disponibili: scorrimento delle immagini, finestra e livello, zoom, spostamento, cine, più riquadri e i vetrini digitali del caso.',
  'Always available: image scrolling, window and level, zoom, pan, cine, multiple panes and the digital slides of the case.');
const fmtOra = (iso) => { const t = Date.parse(String(iso || '').length === 16 ? iso.replace(' ', 'T') + 'Z' : iso); return Number.isFinite(t) ? new Date(t).toLocaleString(EN ? 'en-GB' : 'it-IT', { dateStyle: 'short', timeStyle: 'medium' }) : ''; };
const codiceLeggibile = (c) => (c?.length === 8 ? c.slice(0, 4) + '-' + c.slice(4) : c);
let giro = null;
export function ferma() { if (giro) clearTimeout(giro.t); giro = null; }
function ripeti(fn, ms) { ferma(); const g = { k: location.hash }; giro = g; const p = async () => { if (giro !== g || location.hash !== g.k) return; try { await fn(); } catch {} if (giro === g) g.t = setTimeout(p, document.hidden ? ms * 3 : ms); }; g.t = setTimeout(p, ms); }
// chiamate del candidato: senza il pannello di accesso della piattaforma
async function api(url, dati) {
  const r = await fetch(url, dati ? { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(dati), credentials: 'same-origin', cache: 'no-store' } : { credentials: 'same-origin', cache: 'no-store' });
  let j = null; try { j = await r.json(); } catch {}
  if (!r.ok) { const x = new Error(j?.errore || `errore ${r.status}`); x.stato = r.status; x.dati = j; throw x; }
  return j;
}
function stile() {
  if (document.getElementById('cc-stile')) return;
  const s = document.createElement('style'); s.id = 'cc-stile';
  const via = (g, sel) => sel.split(',').map((x) => `body.conc-no-${g} ${x.trim()}`).join(',') + '{display:none!important}';
  s.textContent = `
.cc{max-width:1060px;margin:0 auto;padding:12px}
.cc h2{margin:.2em 0 .3em}.cc h3{margin:1em 0 .4em}
.cc .cc-card{background:var(--pan);border:1px solid var(--bord);border-radius:14px;padding:14px;margin:10px 0}
.cc .cc-riga{display:flex;gap:8px;flex-wrap:wrap;align-items:center}.cc .cc-spazio{flex:1}
.cc .cc-codice{font:700 1.8rem/1.1 ui-monospace,Menlo,monospace;letter-spacing:.14em}
.cc .cc-chiave{font:600 1.25rem/1.5 ui-monospace,Menlo,monospace;letter-spacing:.06em;background:var(--pan2);padding:10px 12px;border-radius:10px;word-break:break-all;user-select:all}
.cc .cc-stato{display:inline-block;padding:.15em .6em;border-radius:99px;background:var(--pan2);border:1px solid var(--bord);font-size:.85rem}
.cc .cc-tab{display:flex;gap:4px;flex-wrap:wrap;border-bottom:1px solid var(--bord);margin:10px 0}
.cc .cc-tab a{padding:.5em .9em;border-radius:10px 10px 0 0;text-decoration:none;color:var(--txt)}.cc .cc-tab a.on{background:var(--pan);border:1px solid var(--bord);border-bottom-color:var(--pan);font-weight:600}
.cc table{border-collapse:collapse;width:100%}.cc td,.cc th{border-bottom:1px solid var(--bord);padding:6px 8px;text-align:left;vertical-align:top}
.cc .cc-num{font-variant-numeric:tabular-nums;text-align:right}
.cc .cc-compito{border:1px solid var(--bord);border-radius:12px;padding:10px;margin:8px 0;background:var(--pan2)}
.cc .cc-referto{white-space:pre-wrap;background:var(--pan);border-radius:8px;padding:8px;max-height:340px;overflow:auto;font-size:.95rem}
.cc .ok{color:var(--ok)}.cc .ko{color:var(--ko)}.cc .avviso{border-left:4px solid var(--acc);padding:8px 12px;background:var(--pan2);border-radius:8px}
.cc label.cc-blocco{display:block;margin:6px 0}.cc input.cc-voto{width:6em}
.cc .cc-timer{font:700 1.4rem ui-monospace,Menlo,monospace}.cc-timer.cc-ultimi{color:var(--ko)}
#cc-avviso{position:fixed;z-index:300;left:50%;top:12px;transform:translateX(-50%);width:min(560px,94vw);box-sizing:border-box;padding:14px;border-radius:14px;background:var(--pan);color:var(--txt);border:2px solid var(--acc);box-shadow:0 18px 50px rgba(0,0,0,.4)}
#cc-avviso p{margin:.4em 0 .8em;white-space:pre-wrap;overflow-wrap:anywhere;font-size:1.05rem}
.cc textarea.cc-testo{width:100%;box-sizing:border-box;font:inherit}.cc .cc-avvisi{margin:.4em 0;padding-left:1.1em;overflow-wrap:anywhere}
#conc-pannello{padding:10px 12px;overflow:auto}
#conc-pannello .cp-opz{display:flex;gap:8px;align-items:flex-start;padding:8px;border:1px solid var(--bord);border-radius:10px;margin:6px 0;cursor:pointer}
#conc-pannello .cp-opz.giusta{border-color:var(--ok)} #conc-pannello textarea{width:100%;min-height:340px;font:14px/1.45 ui-monospace,Menlo,monospace}
#conc-pannello .cp-testa{display:flex;gap:6px;align-items:center;flex-wrap:wrap}
body.modo-concorso aside.quiz>:not(#conc-pannello){display:none!important}
body.modo-concorso #mr-referto,body.modo-concorso #cl-referto,body.modo-concorso #btn-al-referto,body.modo-concorso #btn-gsps,body.modo-concorso #btn-sr,body.modo-concorso #btn-wa-testa,body.modo-concorso #btn-editor,body.modo-concorso #btn-reperto,body.modo-concorso #btn-prossimo{display:none!important}
body.conc-candidato #nav-principale,body.conc-candidato #menu-gestione,body.conc-candidato #menu-utente,body.conc-candidato #btn-client,body.conc-candidato #btn-segnala,body.conc-candidato #campanella,body.conc-candidato #btn-indietro,body.conc-candidato #gioco-chip,body.conc-candidato #campo-nome,body.conc-candidato #btn-aiuto,body.conc-candidato #home-link{pointer-events:none}
body.conc-candidato #nav-principale,body.conc-candidato #menu-gestione,body.conc-candidato #menu-utente,body.conc-candidato #btn-client,body.conc-candidato #btn-segnala,body.conc-candidato #campanella,body.conc-candidato #btn-indietro,body.conc-candidato #gioco-chip,body.conc-candidato #campo-nome,body.conc-candidato #btn-aiuto{display:none!important}
${via('misure', '[data-tool=misura],[data-tool=roi],[data-tool=roi-libera],[data-tool=angolo],[data-tool=recist],[data-tool=profilo],[data-tool=nota],[data-tool=volume],[data-tool=cobb],[data-tool=ict],[data-tool=t2s],[data-tool=cmr],[data-tool=eco],[data-tool=calcio],[data-tool=ftc],[data-tool=anca],[data-tool=doppler],#menu-misure')}
${via('mpr', '#modo-mpr,#grp-piani,#slab,#slab-modo,#btn-raddrizza,#sott-wrap,#btn-sott,#mpr-vertebre,[data-tool=mpr]')}
${via('lente', '[data-tool=lente]')}
${via('elaborazione', '#btn-inverti,#btn-nitid,#nitid-liv,#btn-eq')}
${via('confronto', '[data-tool=collega],#btn-confronta,#btn-riallinea,#btn-deforma,#btn-diffprec')}
${via('aiuti', '#btn-guida-cardio,#gcar,#menu-referto,#btn-scale,#btn-aspects,#mpr-vertebre,[data-tool=anatomia],#menu-altro button:not([data-tool=calcio]):not([data-tool=ftc]),#menu-altro .mg-sez:not(:has([data-tool=calcio])),#menu-altro:not(:has([data-tool=calcio]:not(.non-adatto)))')}
body.conc-no-aiuti.conc-no-misure #menu-altro{display:none!important}
@media print{body.cc-stampa>*:not(#cc-foglio){display:none!important}#cc-foglio{display:block!important}}
`;
  document.head.appendChild(s);
}
// stampa di un foglio (biglietti, chiave, graduatoria, verbale) senza finestre in più
function stampa(titolo, html) {
  let f = document.getElementById('cc-foglio'); if (!f) { f = document.createElement('div'); f.id = 'cc-foglio'; f.style.display = 'none'; document.body.appendChild(f); }
  f.innerHTML = `<style>#cc-foglio{font:12pt/1.4 system-ui,sans-serif;color:#000}#cc-foglio table{border-collapse:collapse;width:100%}#cc-foglio td,#cc-foglio th{border:1px solid #888;padding:4px 6px;text-align:left}
    #cc-foglio .big{font:700 20pt ui-monospace,Menlo,monospace;letter-spacing:.08em}#cc-foglio .bigl{page-break-inside:avoid;border:1px dashed #000;padding:12px;margin:0 0 12px}</style><h2>${e(titolo)}</h2>${html}`;
  document.body.classList.add('cc-stampa'); const via = () => { document.body.classList.remove('cc-stampa'); removeEventListener('afterprint', via); }; addEventListener('afterprint', via); print(); setTimeout(via, 2000);
}
function scarica(nome, testo, tipo = 'text/plain') { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([testo], { type: tipo + ';charset=utf-8' })); a.download = nome; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 30e3); }
let MODELLI = null;
async function modelli() { try { MODELLI ||= (await fetch('modelli-referto.json', { cache: 'no-cache' }).then((r) => r.json())).modelli || []; } catch { MODELLI = []; } return MODELLI; }
const metodica = (c) => (c?.modalita || '').replace(/^MG$/, 'Mammografia');
async function modelloPer(caso, id) {
  // 16/12/2026: scelta della commissione, poi quella dell'autore del caso o l'assegnazione automatica della piattaforma
  const l = await modelli(); return l.find((m) => m.id === id) || A.modelloDelCaso?.({ ...caso, modalita: metodica(caso) }, l) || l.find((m) => !m.metodiche?.length) || null;
}

// =============================================================== candidato
let PROVA = null, SCARTO = 0;   // stato della prova; scarto tra l'orologio del server e quello del computer
const msRestanti = (fine) => Date.parse(fine) - (Date.now() + SCARTO);
function restante(fine = PROVA?.fine) { if (!fine) return ''; const ms = msRestanti(fine); if (ms <= 0) return '0:00'; const m = Math.floor(ms / 60e3), s = Math.floor(ms / 1000) % 60; return `${Math.floor(m / 60) ? Math.floor(m / 60) + ':' + String(m % 60).padStart(2, '0') : m}:${String(s).padStart(2, '0')}`; }
async function statoProva() { PROVA = await api('/api/concorsi/prova'); SCARTO = Date.parse(PROVA.adesso) - Date.now(); mostraAvvisi(); return PROVA; }
// 30/12: avvisi della commissione, sopra qualunque pagina della prova finché il candidato non preme «Ho letto»
const AVV_LETTI = 'rq-conc-avvisi';
const avvisiLetti = () => { try { return JSON.parse(sessionStorage.getItem(AVV_LETTI) || '[]'); } catch { return avvisiLetti.m || []; } };
function mostraAvvisi() {
  const letti = new Set(avvisiLetti()), nuovi = (PROVA?.avvisi || []).filter((a) => !letti.has(a.id)), vecchio = document.getElementById('cc-avviso');
  if (!nuovi.length) { vecchio?.remove(); return; }
  if (vecchio?.dataset.ids === nuovi.map((a) => a.id).join()) return;
  const el = vecchio || document.body.appendChild(Object.assign(document.createElement('div'), { id: 'cc-avviso' }));
  el.dataset.ids = nuovi.map((a) => a.id).join(); el.setAttribute('role', 'alert');
  el.innerHTML = `<b>📢 ${L('Avviso della commissione', 'Notice from the board')}</b>${nuovi.map((a) => `<p>${e(a.testo)}</p>`).join('')}<button type="button" class="primary">${L('Ho letto', 'I have read it')}</button>`;
  el.querySelector('button').onclick = () => { const l = [...letti, ...nuovi.map((a) => a.id)]; avvisiLetti.m = l; try { sessionStorage.setItem(AVV_LETTI, JSON.stringify(l)); } catch {} el.remove(); };
}
const elencoAvvisi = (l) => (l?.length ? `<ul class="cc-avvisi">${[...l].reverse().map((a) => `<li><span class="muted small">${e(fmtOra(a.quando))}</span> ${e(a.testo)}</li>`).join('')}</ul>` : '');
let orologio = null;
function avviaOrologio() { clearInterval(orologio); orologio = setInterval(() => { for (const el of document.querySelectorAll('.cc-timer[data-fine]')) { const f = el.dataset.fine === '1' ? PROVA?.fine : el.dataset.fine, t = restante(f); el.textContent = t ? `⏱ ${t}` : ''; el.classList.toggle('cc-ultimi', !!t && msRestanti(f) < 5 * 60e3); } }, 1000); }
export async function apriCandidato(parti) {
  stile(); A.vista('concorsi');
  if (parti[0] === 'caso') return apriCasoCandidato(Number(parti[1]));
  try { await statoProva(); A.applicaConcorso({ candidato: true, strumenti: PROVA.strumenti }); return homeProva(); }
  catch (x) { if (x.stato !== 401 && x.stato !== 409) throw x; if (x.stato === 409 && x.dati?.concorso) { PROVA = x.dati; return homeProva(); } }
  A.applicaConcorso({ candidato: true, strumenti: [] });
  const c = /^[A-Za-z0-9]{6}$/.test(parti[0] || '') ? parti[0].toUpperCase() : '';
  corpo().innerHTML = `<div class="cc" style="max-width:520px"><h2>${L('Prova di concorso', 'Competitive exam')}</h2>
    <p class="muted">${L('Inserisci il codice del concorso e il codice di accesso scritto sul tuo biglietto. La correzione è anonima: la commissione vede solo l\'id del compito, non il tuo nome.', 'Enter the exam code and the access code on your slip. Marking is anonymous: the board only sees the paper id, not your name.')}</p>
    <form class="cc-card" id="cc-entra"><label class="cc-blocco">${L('Codice del concorso', 'Exam code')}<br><input id="cc-c" required maxlength="6" autocomplete="off" spellcheck="false" value="${e(c)}" style="text-transform:uppercase;font-size:1.3rem;letter-spacing:.15em"></label>
    <label class="cc-blocco">${L('Codice di accesso', 'Access code')}<br><input id="cc-a" required maxlength="9" autocomplete="off" spellcheck="false" placeholder="XXXX-XXXX" style="text-transform:uppercase;font-size:1.3rem;letter-spacing:.15em"></label>
    <p><button class="primary" type="submit">${L('Entra nella prova', 'Enter the exam')}</button></p><p id="cc-msg" class="ko" aria-live="polite"></p></form></div>`;
  A.$(c ? '#cc-a' : '#cc-c').focus();
  A.$('#cc-entra').onsubmit = async (ev) => {
    ev.preventDefault(); A.$('#cc-msg').textContent = '';
    try { await api('/api/concorsi/accesso', { concorso: A.$('#cc-c').value, codice: A.$('#cc-a').value }); location.hash = '#/concorso/prova'; if (parti[0] === 'prova') apriCandidato(['prova']); }
    catch (x) { A.$('#cc-msg').textContent = x.message; }
  };
}
function homeProva() {
  A.vista('concorsi'); const P = PROVA;
  const fatti = P.casi.filter((c) => c.risposto).length;
  corpo().innerHTML = `<div class="cc"><div class="cc-riga"><h2>${e(P.titolo)}</h2><span class="cc-spazio"></span><span class="cc-timer" data-fine="1"></span></div>
    ${P.ente ? `<p class="muted">${e(P.ente)}</p>` : ''}
    ${P.consegnato ? `<p class="avviso">✓ ${L('Compito consegnato. Puoi chiudere questa pagina.', 'Paper handed in. You can close this page.')}</p>` : !P.aperta ? `<p class="avviso">${L('La prova è terminata.', 'The exam is over.')}</p>` : ''}
    ${P.avvisi?.length ? `<div class="cc-card"><b>📢 ${L('Avvisi della commissione', 'Notices from the board')}</b>${elencoAvvisi(P.avvisi)}</div>` : ''}
    <p class="muted">${L(`Hai risposto a ${fatti} casi su ${P.casi.length}. Puoi tornare su un caso e cambiare la risposta fino alla consegna.`, `You answered ${fatti} of ${P.casi.length} cases. You can go back to a case and change the answer until you hand in.`)}</p>
    <div>${P.casi.map((c) => `<div class="cc-card cc-riga"><b>${L('Caso', 'Case')} ${c.idx + 1}</b> ${e(c.titolo)} <span class="muted small">· ${e(TIPI[c.tipo] || c.tipo)} · ${c.punti} ${L('punti', 'points')}</span><span class="cc-spazio"></span>
      ${c.risposto ? `<span class="ok">✓ ${L('risposta salvata', 'answer saved')}</span>` : `<span class="muted">${L('da fare', 'to do')}</span>`}
      ${P.aperta ? `<a class="btn" href="#/concorso/caso/${c.idx}">${L('Apri', 'Open')}</a>` : ''}</div>`).join('')}</div>
    ${P.aperta ? `<p><button type="button" class="primary" id="cc-consegna">📤 ${L('Consegna il compito', 'Hand in the paper')}</button></p>` : ''}
    <p class="muted small">${L('Codice di accesso', 'Access code')}: ${e(codiceLeggibile(P.accesso))}</p></div>`;
  avviaOrologio();
  const b = A.$('#cc-consegna');
  if (b) b.onclick = async () => {
    const manca = P.casi.filter((c) => !c.risposto).length;
    if (!confirm(L(`${manca ? `Mancano ${manca} risposte. ` : ''}Dopo la consegna non potrai più cambiare le risposte. Consegnare?`, `${manca ? `${manca} answers missing. ` : ''}After handing in you cannot change your answers. Hand in?`))) return;
    try { await api('/api/concorsi/prova/consegna', {}); PROVA = { ...P, consegnato: true, aperta: false }; homeProva(); } catch (x) { alert(x.message); }
  };
  ripeti(async () => { const prima = PROVA.aperta, avv = PROVA.avvisi?.length || 0; await statoProva().catch((x) => { if (x.dati?.concorso) PROVA = x.dati; else throw x; }); if (prima !== PROVA.aperta || avv !== (PROVA.avvisi?.length || 0)) homeProva(); }, 20000);
}
async function apriCasoCandidato(k) {
  try { await statoProva(); } catch (x) { if (x.stato === 401) { location.hash = '#/concorso'; return; } PROVA = x.dati || PROVA; }
  if (!PROVA?.aperta) { location.hash = '#/concorso/prova'; return; }
  A.applicaConcorso({ candidato: true, strumenti: PROVA.strumenti });
  let d; try { d = await api(`/api/concorsi/prova/caso/${k}`); } catch (x) { alert(x.message); location.hash = '#/concorso/prova'; return; }
  const serie = await (await fetch(`/casi/${encodeURIComponent(d.caso.id)}/serie.json`, { credentials: 'same-origin', cache: 'no-store' })).json();
  await A.apriCaso(d.caso.id, { caso: d.caso, serie, buf: new Map() });
  await pannello({ k, n: PROVA.casi.length, caso: d.caso, tipo: d.tipo, punti: d.punti, modello: d.modello, risposta: d.risposta, candidato: true });
  ripeti(async () => { await statoProva(); if (!PROVA.aperta) { alert(L('La prova è terminata.', 'The exam is over.')); location.hash = '#/concorso/prova'; } }, 20000);
}
// pannello della risposta al posto di quello del quiz (candidato) o con la soluzione (commissione)
async function pannello(o) {
  const aside = document.querySelector('aside.quiz'); if (!aside) return;
  let p = document.getElementById('conc-pannello'); if (!p) { p = document.createElement('div'); p.id = 'conc-pannello'; aside.prepend(p); }
  const c = o.caso, base = o.candidato ? '#/concorso' : `#/concorsi/${o.C}`;
  const nav = `<div class="cp-testa"><a class="btn ghost" href="${o.candidato ? '#/concorso/prova' : `${base}/casi`}">☰ ${L('Casi', 'Cases')}</a>
    ${o.k > 0 ? `<a class="btn ghost" href="${base}/caso/${o.k - 1}">◀</a>` : ''}<b>${L('Caso', 'Case')} ${o.k + 1} / ${o.n}</b>${o.k < o.n - 1 ? `<a class="btn ghost" href="${base}/caso/${o.k + 1}">▶</a>` : ''}
    <span style="flex:1"></span>${o.candidato ? '<span class="cc-timer" data-fine="1"></span>' : `<span class="cc-stato">${L('anteprima della commissione', 'board preview')}</span>`}</div>`;
  const testi = `<h3 style="margin:.5em 0 .2em">${e(c.titolo || '')}</h3><p class="muted small">${e([c.modalita, c.distretto].filter(Boolean).join(' · '))} · ${e(TIPI[o.tipo] || o.tipo)} · ${o.punti} ${L('punti', 'points')}</p>
    ${c.quesito ? `<p><b>${L('Quesito', 'Clinical question')}:</b> ${e(c.quesito)}</p>` : ''}${c.anamnesi ? `<p>${e(c.anamnesi)}</p>` : ''}
    ${c.richiesta?.reparto ? `<p class="small muted">${L('Richiesta da', 'Requested by')}: ${e(c.richiesta.reparto)}</p>` : ''}
    ${(c.precedenti || []).map((x) => `<details class="small"><summary>${L('Referto precedente', 'Prior report')} ${e(x.data || '')} ${e(x.esame || '')}</summary><p style="white-space:pre-wrap">${e(x.referto)}</p></details>`).join('')}
    ${c.domanda && o.tipo === 'scelta' ? `<p><b>${e(c.domanda)}</b></p>` : ''}`;
  let risposta = '';
  if (o.tipo === 'scelta') {
    const scelte = new Set(o.risposta?.scelte || []), sez = c.sezioni?.length ? c.sezioni : [{ nome: '', domanda: '' }];
    risposta = sez.map((z, si) => { const opz = c.opzioni.map((x, i) => ({ x, i })).filter(({ x }) => (c.sezioni?.length ? x.sezione === si : true));
      return `${z.nome ? `<h4 style="margin:.8em 0 .2em">${e(z.nome)}</h4>` : ''}${z.domanda ? `<p class="small">${e(z.domanda)}</p>` : ''}${opz.map(({ x, i }) => `<label class="cp-opz${!o.candidato && x.corretta ? ' giusta' : ''}"><input type="${z.singola ? 'radio' : 'checkbox'}" name="cp-s${si}" value="${i}" ${scelte.has(i) ? 'checked' : ''} ${o.candidato ? '' : 'disabled'}> <span>${e(x.testo)}${!o.candidato && x.corretta ? ' <b class="ok">✓</b>' : ''}</span></label>`).join('')}`; }).join('');
  } else {
    let testo = o.risposta?.referto || '';
    if (!testo && o.tipo === 'strutturato') testo = (await modelloPer(c, o.modello))?.testo || '';
    risposta = `<p class="small muted">${o.tipo === 'strutturato' ? L('Compila lo schema: Tab porta al campo «…» successivo.', 'Fill in the template: Tab moves to the next «…» field.') : L('Scrivi il referto come al lavoro: tecnica, reperti, conclusione (per i vetrini: materiale, descrizione microscopica, diagnosi).', 'Write the report as at work: technique, findings, conclusion (for slides: specimen, microscopic description, diagnosis).')}</p>
      <textarea id="cp-referto" spellcheck="true" ${o.candidato ? '' : 'readonly'}>${e(testo)}</textarea>`;
  }
  const sol = !o.candidato && o.soluzione ? `<details open class="cc-card"><summary><b>${L('Soluzione (solo commissione)', 'Answer key (board only)')}</b></summary>${o.soluzione.titolo_interno ? `<p><b>${e(o.soluzione.titolo_interno)}</b></p>` : ''}<p style="white-space:pre-wrap" class="small">${e(o.soluzione.spiegazione || '')}</p></details>` : '';
  p.innerHTML = `${nav}${testi}<form id="cp-form">${risposta}</form>${o.candidato ? `<p class="cp-testa"><button type="button" class="primary" id="cp-salva">💾 ${L('Salva la risposta', 'Save the answer')}</button><span id="cp-msg" class="small muted" aria-live="polite"></span></p>
    <p class="small muted">${L('La risposta si salva anche da sola mentre scrivi. Puoi cambiarla fino alla consegna.', 'The answer also saves itself as you type. You can change it until you hand in.')}</p>` : ''}${sol}`;
  avviaOrologio();
  if (!o.candidato) return;
  const msg = p.querySelector('#cp-msg'), ta = p.querySelector('#cp-referto');
  if (ta) ta.addEventListener('keydown', (ev) => { if (ev.key !== 'Tab' || !ta.value.includes('…')) return; const v = ta.value, i = ev.shiftKey ? v.lastIndexOf('…', Math.max(0, ta.selectionStart - 1)) : v.indexOf('…', ta.selectionEnd); if (i < 0) return; ev.preventDefault(); ta.setSelectionRange(i, i + 1); });
  let attesa = null, ultima = JSON.stringify(o.risposta || null);
  const salva = async () => {
    clearTimeout(attesa); const dati = o.tipo === 'scelta' ? { idx: o.k, scelte: [...p.querySelectorAll('#cp-form input:checked')].map((x) => +x.value) } : { idx: o.k, referto: ta.value };
    const ora = JSON.stringify(dati); if (ora === ultima) { msg.textContent = '✓ ' + L('salvata', 'saved'); return; }
    msg.textContent = L('Salvo…', 'Saving…');
    try { const r = await api('/api/concorsi/prova/risposta', dati); ultima = ora; msg.textContent = `✓ ${L('Salvata alle', 'Saved at')} ${new Date(r.salvata).toLocaleTimeString(EN ? 'en-GB' : 'it-IT')}`; }
    catch (x) { msg.innerHTML = `<span class="ko">${e(x.message)}</span>`; if (x.stato === 401 || x.stato === 409) setTimeout(() => { location.hash = '#/concorso/prova'; }, 2500); }
  };
  p.querySelector('#cp-salva').onclick = salva;
  p.querySelector('#cp-form').addEventListener('change', salva);
  if (ta) ta.addEventListener('input', () => { clearTimeout(attesa); msg.textContent = L('modifiche da salvare…', 'unsaved changes…'); attesa = setTimeout(salva, 2500); });
  addEventListener('hashchange', () => { if (ta && ta.value && JSON.stringify({ idx: o.k, referto: ta.value }) !== ultima) salva(); }, { once: true });
}

// =============================================================== commissione
export async function apriCommissione(parti) {
  stile(); ferma(); A.vista('concorsi');
  if (!parti[0]) return elenco();
  if (parti[0] === 'nuovo') return nuovo();
  const C = parti[0].toUpperCase();
  if (parti[1] === 'caso') return casoCommissione(C, Number(parti[2]));
  A.applicaConcorso(null);
  return scheda(C, parti[1] || '');
}
async function elenco() {
  const r = await A.getJSON('/api/concorsi');
  corpo().innerHTML = `<div class="cc"><div class="cc-riga"><h2>${L('Concorsi', 'Competitive exams')}</h2><span class="cc-spazio"></span>${r.puoCreare ? `<a class="btn primary" href="#/concorsi/nuovo">＋ ${L('Nuovo concorso', 'New exam')}</a>` : ''}</div>
    <p class="muted">${L('Prova con correzione anonima per radiologia e anatomia patologica: casi sorteggiati caricati dal disco, candidati identificati da un codice, voto della commissione, graduatoria. I dati anagrafici si abbinano agli id dei compiti solo dopo la chiusura della correzione.', 'Anonymous-marking exam for radiology and pathology: drawn cases loaded from disk, candidates identified by a code, marks from the board, ranking. Personal data is matched to paper ids only after marking is closed.')}</p>
    ${r.concorsi.length ? r.concorsi.map((x) => `<a class="cc-card cc-riga" href="#/concorsi/${x.codice}" style="text-decoration:none;color:inherit"><b>${e(x.titolo)}</b><span class="muted small">${e(x.ente)} ${e(x.data)}</span><span class="cc-spazio"></span><span class="cc-stato">${e(STATI[x.stato] || x.stato)}</span><span class="muted small">${x.casi} ${L('casi', 'cases')} · ${L('presidente', 'chair')} ${e(x.presidente)}</span></a>`).join('')
      : `<p class="muted">${L('Nessun concorso.', 'No exams yet.')}</p>`}</div>`;
}
async function nuovo() {
  const k = await K.generaChiavi(), ch = K.formattaChiave(k.privata);
  corpo().innerHTML = `<div class="cc" style="max-width:760px"><h2>＋ ${L('Nuovo concorso', 'New exam')}</h2>
    <div class="cc-card"><label class="cc-blocco">${L('Titolo', 'Title')}<br><input id="cn-titolo" style="width:100%" placeholder="${L('es. Concorso per dirigente medico di radiodiagnostica', 'e.g. Consultant radiologist post')}"></label>
    <div class="cc-riga"><label>${L('Ente', 'Institution')}<br><input id="cn-ente" size="40"></label><label>${L('Data della prova', 'Exam date')}<br><input id="cn-data" type="date"></label></div></div>
    <div class="cc-card"><h3 style="margin-top:0">🔑 ${L('Chiave di apertura delle buste', 'Envelope opening key')}</h3>
    <p>${L('I nomi dei candidati vengono cifrati su questo computer con la chiave del concorso: la piattaforma non li può leggere. Per abbinarli ai compiti, dopo la correzione, serve questa chiave. <b>Esiste solo qui e non si può recuperare</b>: stampala o salvala, chiudila in una busta firmata dalla commissione e custodiscila fino all\'apertura.', 'Candidate names are encrypted on this computer with the exam key: the platform cannot read them. Matching them to papers after marking requires this key. <b>It exists only here and cannot be recovered</b>: print or save it, seal it in an envelope signed by the board and keep it until opening.')}</p>
    <div class="cc-chiave" id="cn-chiave">${e(ch)}</div>
    <p class="cc-riga"><button type="button" id="cn-stampa">🖨 ${L('Stampa la chiave', 'Print the key')}</button><button type="button" id="cn-file">💾 ${L('Salva come file', 'Save as file')}</button></p>
    <label class="cc-blocco"><input type="checkbox" id="cn-ok"> ${L('Ho stampato o salvato la chiave e la custodisco in busta chiusa', 'I printed or saved the key and keep it in a sealed envelope')}</label></div>
    <p><button type="button" class="primary" id="cn-crea" disabled>${L('Crea il concorso', 'Create the exam')}</button> <span id="cn-msg" class="ko"></span></p></div>`;
  const tit = () => A.$('#cn-titolo').value.trim() || L('Concorso', 'Exam');
  A.$('#cn-stampa').onclick = () => stampa(L('Chiave di apertura delle buste', 'Envelope opening key'), `<p>${e(tit())} — ${e(A.$('#cn-ente').value)} ${e(A.$('#cn-data').value)}</p><p class="big">${e(ch)}</p><p>${L('Da custodire in busta chiusa fino alla chiusura della correzione. Serve per abbinare i dati anagrafici agli id dei compiti.', 'Keep sealed until marking is closed. Needed to match personal data to paper ids.')}</p>`);
  A.$('#cn-file').onclick = () => scarica(`chiave-concorso-${tit().replace(/[^A-Za-z0-9]+/g, '-').slice(0, 40)}.txt`, `${tit()}\n${L('Chiave di apertura delle buste', 'Envelope opening key')}:\n${ch}\n`);
  A.$('#cn-ok').onchange = (ev) => { A.$('#cn-crea').disabled = !ev.target.checked; };
  A.$('#cn-crea').onclick = async () => {
    try { const r = await A.postJSON('/api/concorsi', { titolo: A.$('#cn-titolo').value, ente: A.$('#cn-ente').value, data: A.$('#cn-data').value, chiave: k.pubblica }); location.hash = `#/concorsi/${r.codice}/impostazioni`; }
    catch (x) { A.$('#cn-msg').textContent = x.message; }
  };
}
const SCHEDE = () => [['impostazioni', L('Impostazioni', 'Settings')], ['casi', L('Casi', 'Cases')], ['candidati', L('Candidati', 'Candidates')], ['prova', L('Prova', 'Exam')], ['correzione', L('Correzione', 'Marking')], ['graduatoria', L('Graduatoria e verbale', 'Ranking and minutes')]];
async function scheda(C, tab) {
  const x = await A.getJSON(`/api/concorsi/${C}`);
  if (!tab) tab = { preparazione: 'impostazioni', 'in corso': 'prova', terminata: 'correzione' }[x.stato] || 'graduatoria';
  corpo().innerHTML = `<div class="cc"><p class="small"><a href="#/concorsi">← ${L('Concorsi', 'Exams')}</a></p>
    <div class="cc-riga"><h2>${e(x.titolo)}</h2><span class="cc-spazio"></span><span class="cc-stato">${e(STATI[x.stato] || x.stato)}</span></div>
    <p class="muted">${e(x.ente)} ${e(x.data)} · ${L('codice del concorso', 'exam code')} <b class="cc-codice" style="font-size:1.1rem">${e(x.codice)}</b> · ${L('presidente', 'chair')} ${e(x.nomePresidente)}${x.nomiCommissione.length ? ` · ${e(x.nomiCommissione.join(', '))}` : ''}</p>
    <nav class="cc-tab">${SCHEDE().map(([k, t]) => `<a href="#/concorsi/${C}/${k}" class="${k === tab ? 'on' : ''}">${t}</a>`).join('')}</nav><div id="cc-sch"></div></div>`;
  const sch = A.$('#cc-sch');
  await ({ impostazioni, casi: schedaCasi, candidati: schedaCandidati, prova: schedaProva, correzione: schedaCorrezione, graduatoria: schedaGraduatoria }[tab] || impostazioni)(x, sch);
}
const ricarica = () => apriCommissione(location.hash.split('/').slice(2).map(decodeURIComponent));
const msgDi = (sch) => (t, cl = '') => { const m = sch.querySelector('.cc-msg'); if (m) { m.innerHTML = t; m.className = 'cc-msg small ' + cl; } };
async function impostazioni(x, sch) {
  const prep = x.stato === 'preparazione', comm = x.sonoPresidente && prep ? await A.getJSON('/api/concorsi/commissari').catch(() => []) : [];
  sch.innerHTML = `<div class="cc-card"><label class="cc-blocco">${L('Titolo', 'Title')}<br><input id="ci-titolo" style="width:100%" value="${e(x.titolo)}" ${prep ? '' : 'disabled'}></label>
    <div class="cc-riga"><label>${L('Ente', 'Institution')}<br><input id="ci-ente" size="40" value="${e(x.ente)}" ${prep ? '' : 'disabled'}></label><label>${L('Data', 'Date')}<br><input id="ci-data" type="date" value="${e(x.data)}" ${prep ? '' : 'disabled'}></label></div></div>
    <div class="cc-card"><h3 style="margin-top:0">${L('Commissione', 'Board')}</h3><p>${e(x.nomePresidente)} (${L('presidente', 'chair')})${x.nomiCommissione.map((n) => ', ' + e(n)).join('')}</p>
    ${comm.length ? `<p class="small muted">${L('Componenti (account con il permesso «commissione» dato dall\'amministratore):', 'Members (accounts given the «board» permission by the administrator):')}</p>${comm.map((a) => `<label class="cc-blocco"><input type="checkbox" class="ci-comm" value="${e(a.id)}" ${x.commissione.includes(a.id) ? 'checked' : ''}> ${e(a.nome)}</label>`).join('')}` : ''}</div>
    <div class="cc-card"><h3 style="margin-top:0">${L('Tipo di correzione', 'Marking type')}</h3>${Object.entries(CORREZIONI).map(([k, t]) => `<label class="cc-blocco"><input type="radio" name="ci-corr" value="${k}" ${x.correzione === k ? 'checked' : ''} ${prep ? '' : 'disabled'}> ${e(t)}</label>`).join('')}</div>
    <div class="cc-card"><h3 style="margin-top:0">${L('Strumenti del visualizzatore per i candidati', 'Viewer tools for candidates')}</h3><p class="small muted">${SEMPRE}</p>
    ${GRUPPI.map(([k, t]) => `<label class="cc-blocco"><input type="checkbox" class="ci-str" value="${k}" ${x.strumenti.includes(k) ? 'checked' : ''} ${prep ? '' : 'disabled'}> ${e(t)}</label>`).join('')}
    <p class="small muted">${L('Esportazioni, refertatore con i dati del paziente e immagini chiave non sono mai disponibili durante la prova.', 'Exports, the report writer with patient data and key images are never available during the exam.')}</p></div>
    <div class="cc-card cc-riga"><label>${L('Durata della prova (minuti, 0 = senza limite)', 'Exam duration (minutes, 0 = no limit)')}<br><input id="ci-durata" type="number" min="0" max="1440" value="${x.durata}" ${prep ? '' : 'disabled'}></label>
    <label>${L('Punteggio minimo di idoneità (0 = nessuno)', 'Pass mark (0 = none)')}<br><input id="ci-soglia" type="number" min="0" step="0.5" value="${x.soglia}" ${prep ? '' : 'disabled'}></label></div>
    ${prep ? `<p><button type="button" class="primary" id="ci-salva">${L('Salva', 'Save')}</button> <span class="cc-msg"></span></p>` : ''}
    ${prep && x.sonoPresidente ? `<details class="small"><summary>${L('Elimina il concorso', 'Delete the exam')}</summary><p>${L('Solo prima dell\'avvio. I casi caricati vengono cancellati.', 'Only before the start. Loaded cases are deleted.')} <button type="button" class="pericolo" id="ci-elimina">${L('Elimina', 'Delete')}</button></p></details>` : ''}`;
  if (!prep) return;
  const msg = msgDi(sch);
  A.$('#ci-salva').onclick = async () => {
    try { await A.postJSON(`/api/concorsi/${x.codice}/impostazioni`, { titolo: A.$('#ci-titolo').value, ente: A.$('#ci-ente').value, data: A.$('#ci-data').value,
      correzione: sch.querySelector('input[name=ci-corr]:checked')?.value, strumenti: [...sch.querySelectorAll('.ci-str:checked')].map((i) => i.value), durata: +A.$('#ci-durata').value, soglia: +A.$('#ci-soglia').value,
      ...(comm.length ? { commissione: [...sch.querySelectorAll('.ci-comm:checked')].map((i) => i.value) } : {}) }); msg('✓ ' + L('Salvato', 'Saved'), 'ok'); }
    catch (e2) { msg(e(e2.message), 'ko'); }
  };
  const el = A.$('#ci-elimina'); if (el) el.onclick = async () => { if (!confirm(L('Eliminare il concorso e i suoi casi?', 'Delete the exam and its cases?'))) return; await A.postJSON(`/api/concorsi/${x.codice}/elimina`, {}); location.hash = '#/concorsi'; };
}
async function schedaCasi(x, sch) {
  const prep = x.stato === 'preparazione', misto = x.correzione === 'misto', mod = await modelli();
  const tot = x.casi.reduce((a, c) => a + (+c.punti || 0), 0);
  sch.innerHTML = `${prep ? `<div class="cc-card"><h3 style="margin-top:0">📂 ${L('Carica i casi sorteggiati dal disco', 'Load the drawn cases from disk')}</h3>
    <p class="small">${L('Inserisci la chiavetta USB con i casi esportati (pulsante «💾 Esporta su disco» dell\'editor) e scegli la cartella: ogni file viene ricontrollato con la sua impronta SHA-256 prima del caricamento. Radiologia, anatomia patologica e casi con vetrini digitali.', 'Insert the USB drive with the exported cases («💾 Export to disk» in the editor) and choose the folder: every file is checked against its SHA-256 before loading. Radiology, pathology and cases with digital slides.')}</p>
    <p><button type="button" class="primary" id="cc-carica">📂 ${L('Scegli la cartella', 'Choose the folder')}</button></p><div id="cc-pk"></div><p id="cc-pk-stato" class="small" aria-live="polite"></p></div>` : ''}
    <div class="cc-card"><h3 style="margin-top:0">${L('Casi del concorso', 'Exam cases')} (${x.casi.length}) · ${L('totale', 'total')} ${tot} ${L('punti', 'points')}</h3>
    ${x.casi.length ? `<table><thead><tr><th>#</th><th>${L('Caso', 'Case')}</th><th>${L('Tipo', 'Type')}</th><th>${L('Punti', 'Points')}</th><th></th></tr></thead><tbody>${x.casi.map((c, k) => `<tr data-id="${e(c.id)}">
      <td>${k + 1}</td><td><b>${e(c.titolo)}</b><br><span class="small muted">${e(c.origine || '')}${c.impronta ? ` · SHA-256 ${e(c.impronta.slice(0, 12))}…` : ''}</span></td>
      <td>${misto && prep ? `<select class="cs-tipo">${Object.entries(TIPI).map(([t, n]) => `<option value="${t}" ${c.tipo === t ? 'selected' : ''}>${n}</option>`).join('')}</select>` : e(TIPI[c.tipo] || c.tipo)}
        ${c.tipo === 'strutturato' ? `<br><select class="cs-mod" ${prep ? '' : 'disabled'}><option value="">${L('schema adatto all\'esame', 'template fitting the exam')}</option>${mod.map((m) => `<option value="${e(m.id)}" ${c.modello === m.id ? 'selected' : ''}>${e(m.nome)}</option>`).join('')}</select>` : ''}</td>
      <td><input type="number" class="cs-punti cc-voto" min="0" step="0.5" value="${c.punti}" ${prep ? '' : 'disabled'}></td>
      <td class="cc-riga"><a class="btn ghost" href="#/concorsi/${x.codice}/caso/${k}">👁 ${L('Apri', 'Open')}</a>${prep ? `<button type="button" class="ghost cs-su" ${k ? '' : 'disabled'}>↑</button><button type="button" class="ghost cs-togli">✕</button>` : ''}</td></tr>`).join('')}</tbody></table>
      ${prep ? `<p><button type="button" class="primary" id="cs-salva">${L('Salva ordine, tipi e punti', 'Save order, types and points')}</button> <span class="cc-msg"></span></p>` : ''}` : `<p class="muted">${L('Nessun caso caricato.', 'No cases loaded.')}</p>`}</div>`;
  if (!prep) return;
  const msg = msgDi(sch), righe = () => [...sch.querySelectorAll('tr[data-id]')];
  const leggi = () => righe().map((r) => ({ id: r.dataset.id, punti: +r.querySelector('.cs-punti').value, ...(r.querySelector('.cs-tipo') ? { tipo: r.querySelector('.cs-tipo').value } : {}), modello: r.querySelector('.cs-mod')?.value || '' }));
  for (const b of sch.querySelectorAll('.cs-su')) b.onclick = () => { const r = b.closest('tr'); r.previousElementSibling?.before(r); };
  for (const b of sch.querySelectorAll('.cs-togli')) b.onclick = async () => { const r = b.closest('tr'); if (!confirm(L('Togliere il caso dal concorso? Viene cancellato.', 'Remove the case from the exam? It will be deleted.'))) return; await A.postJSON(`/api/concorsi/${x.codice}/togli-caso`, { idx: righe().indexOf(r) }); ricarica(); };
  const sv = A.$('#cs-salva'); if (sv) sv.onclick = async () => { try { await A.postJSON(`/api/concorsi/${x.codice}/impostazioni`, { casi: leggi() }); msg('✓ ' + L('Salvato', 'Saved'), 'ok'); setTimeout(ricarica, 600); } catch (x2) { msg(e(x2.message), 'ko'); } };
  A.$('#cc-carica').onclick = async () => {
    const PK = await A.caricaCasiDisco(), st = A.$('#cc-pk-stato'), stato = (t, cl = '') => { st.innerHTML = t; st.className = 'small ' + cl; };
    try {
      const voci = await PK.scegliOrigine(), pk = await PK.trovaPacchetti(voci), box = A.$('#cc-pk');
      if (!pk.length) { stato(L('Nessun caso esportato in questa cartella (manca radio-quiz-caso.json).', 'No exported case in this folder (radio-quiz-caso.json missing).'), 'ko'); return; }
      box.innerHTML = `${pk.map((p, i) => `<label class="cc-blocco"><input type="checkbox" data-i="${i}" ${p.errore ? 'disabled' : 'checked'}> <b>${e(p.titolo || p.base)}</b> <span class="small muted">${e(p.base)} · ${p.errore ? e(p.errore) : `${p.m.file.length} file${p.vetrino ? L(', con vetrino', ', with slide') : ''}`}</span></label>`).join('')}
        <p><button type="button" class="primary" id="cc-pk-vai">${L('Controlla e carica nel concorso', 'Check and load into the exam')}</button></p>`;
      A.$('#cc-pk-vai').onclick = async (ev) => {
        ev.target.disabled = true; let n = 0;
        try { for (const el of box.querySelectorAll('input:checked')) { const p = pk[+el.dataset.i]; await PK.controllaPacchetto(p, voci, stato); await PK.importaPacchetto(p, voci, { concorso: x.codice }, stato); el.checked = false; el.disabled = true; n++; }
          stato(`✓ ${L('Casi caricati', 'Cases loaded')}: ${n}`, 'ok'); setTimeout(ricarica, 900); }
        catch (x2) { stato(`${L('Caricamento interrotto', 'Loading stopped')}: ${e(x2.message)}${n ? ` · ${L('già caricati', 'already loaded')}: ${n}` : ''}`, 'ko'); if (n) setTimeout(ricarica, 2500); }
        finally { ev.target.disabled = false; }
      };
    } catch (x2) { if (x2?.name !== 'AbortError') stato(e(x2.message), 'ko'); }
  };
}
async function schedaCandidati(x, sch) {
  const aperto = ['preparazione', 'in corso'].includes(x.stato);
  sch.innerHTML = `<div class="cc-card"><p><b>${x.candidati}</b> ${L('candidati', 'candidates')} · ${L('entrati', 'signed in')} ${x.presenti} · ${L('consegnati', 'handed in')} ${x.consegnati}</p>
    <p class="small muted">${L('Cognome, nome e data di nascita vengono cifrati su questo computer prima dell\'invio: la piattaforma assegna a ciascuno un codice di accesso, da stampare sul biglietto del candidato. Correzione e graduatoria usano un altro id, quello del compito, che nessuno vede accanto al nome; l\'abbinamento si fa con la chiave di apertura dopo la chiusura della correzione.', 'Surname, name and date of birth are encrypted on this computer before sending: the platform gives each one an access code, printed on the candidate\'s slip. Marking and ranking use another id, the paper id, which nobody sees next to the name; matching is done with the opening key after marking is closed.')}</p></div>
    ${aperto ? `<div class="cc-card"><h3 style="margin-top:0">${L('Inserisci i candidati', 'Add candidates')}</h3>
    <p class="small">${L('Una riga per candidato: Cognome; Nome; Data di nascita; Documento (facoltativo).', 'One line per candidate: Surname; Name; Date of birth; ID document (optional).')}</p>
    <textarea id="cd-righe" rows="8" style="width:100%" placeholder="Rossi; Maria; 12/03/1990; CI AB1234567"></textarea>
    <p><button type="button" class="primary" id="cd-ins">${L('Cifra, inserisci e stampa i biglietti', 'Encrypt, add and print the slips')}</button> <span class="cc-msg"></span></p><div id="cd-bigl"></div></div>` : ''}
    ${x.accessi ? `<details class="cc-card"><summary>${L('Codici di accesso, stato e tempo aggiuntivo', 'Access codes, status and extra time')}</summary>${x.sonoPresidente ? `<p class="small muted">${x.durata ? L('I minuti in più valgono solo per quel candidato e si salvano appena cambi il numero, anche a prova in corso. Nel verbale resta il codice, senza il motivo: può essere un dato sulla salute.', 'Extra minutes apply only to that candidate and are saved as soon as you change the number, even during the exam. The minutes record the code, not the reason: it may be health data.') : L('Per dare tempo in più a un candidato imposta prima la durata della prova.', 'To give a candidate extra time, first set the exam duration.')}</p><p class="small" id="cd-esito" role="status"></p>` : ''}<table><tbody>${x.accessi.map((a) => `<tr><td class="cc-codice" style="font-size:1rem">${e(codiceLeggibile(a.accesso))}</td><td>${a.consegnato ? L('consegnato', 'handed in') : a.entrato ? L('entrato', 'signed in') : '—'}</td><td>${x.sonoPresidente && x.durata && !a.consegnato ? `<label class="cc-riga"><input type="number" class="cd-extra" data-a="${e(a.accesso)}" min="0" max="480" step="1" value="${a.extra || 0}" style="width:5em"> ${L('minuti in più', 'extra minutes')}</label>` : a.extra ? `+${a.extra} min` : ''}</td></tr>`).join('')}</tbody></table></details>` : ''}`;
  for (const i of sch.querySelectorAll('.cd-extra')) i.onchange = async () => {
    const es = A.$('#cd-esito'), prima = i.defaultValue; i.disabled = true;
    try { await A.postJSON(`/api/concorsi/${x.codice}/tempo`, { accesso: i.dataset.a, minuti: i.value === '' ? 0 : Number(i.value) }); i.defaultValue = i.value = String(Number(i.value) || 0); es.className = 'small ok'; es.textContent = `✓ ${codiceLeggibile(i.dataset.a)}: +${i.value} min`; }
    catch (x2) { i.value = prima; es.className = 'small ko'; es.textContent = x2.message; } i.disabled = false;
  };
  if (!aperto) return;
  const msg = msgDi(sch);
  A.$('#cd-ins').onclick = async (ev) => {
    const righe = A.$('#cd-righe').value.split('\n').map((r) => r.split(/[;\t]/).map((s) => s.trim())).filter((r) => r[0]);
    const male = righe.findIndex((r) => !r[0] || !r[1] || !r[2]); if (male >= 0) { msg(L(`Riga ${male + 1}: servono cognome, nome e data di nascita.`, `Line ${male + 1}: surname, name and date of birth are required.`), 'ko'); return; }
    if (!righe.length) return;
    ev.target.disabled = true;
    try {
      const pers = righe.map(([cognome, nome, nascita, documento]) => ({ cognome, nome, nascita, ...(documento ? { documento } : {}) })), out = [];
      for (let i = 0; i < pers.length; i += 200) {
        msg(L('Cifratura…', 'Encrypting…')); const buste = await Promise.all(pers.slice(i, i + 200).map((p) => K.sigilla(x.chiave, p)));
        const r = await A.postJSON(`/api/concorsi/${x.codice}/candidati`, { buste }); r.codici.forEach((c, j) => out.push({ ...pers[i + j], accesso: c.accesso }));
      }
      A.$('#cd-righe').value = '';
      { const b = sch.querySelector('.cc-card b'); if (b) b.textContent = String(x.candidati += out.length); }
      const url = `${location.origin}/#/concorso/${x.codice}`;
      const bigl = out.map((p) => `<div class="bigl"><b>${e(x.titolo)}</b><br>${e(p.cognome)} ${e(p.nome)} · ${e(p.nascita)}<br>${L('Codice del concorso', 'Exam code')}: <b>${e(x.codice)}</b> · ${L('Codice di accesso', 'Access code')}:<div class="big">${e(codiceLeggibile(p.accesso))}</div><small>${e(url)} — ${L('consegnare al candidato dopo l\'identificazione; il codice è personale', 'hand to the candidate after identification; the code is personal')}</small></div>`).join('');
      A.$('#cd-bigl').innerHTML = `<p class="avviso">${L(`${out.length} candidati inseriti. <b>Stampa ora i biglietti</b>: i nomi non restano sulla piattaforma e la lista non si potrà ristampare.`, `${out.length} candidates added. <b>Print the slips now</b>: names are not kept on the platform and the list cannot be printed again.`)}</p><p><button type="button" class="primary" id="cd-stampa">🖨 ${L('Stampa i biglietti', 'Print the slips')}</button></p>`;
      A.$('#cd-stampa').onclick = () => stampa(L('Biglietti dei candidati', 'Candidate slips'), bigl);
      msg('✓', 'ok');
    } catch (x2) { msg(e(x2.message), 'ko'); } finally { ev.target.disabled = false; }
  };
}
const testoExtra = (x) => (x.conExtra ? `⏱ ${L('Con tempo aggiuntivo, ancora da consegnare', 'With extra time, not yet handed in')}: <b>${x.conExtra}</b> · ${L('ultima fine', 'last end')} ${e(fmtOra(x.fineUltima))}` : '');
async function schedaProva(x, sch) {
  const url = `${location.origin}/#/concorso/${x.codice}`;
  let qr = ''; try { const { default: qrcode } = await import('./lib/qrcode.mjs'); const q = qrcode(0, 'M'); q.addData(url); q.make(); qr = q.createSvgTag({ cellSize: 5, margin: 2, scalable: true }); } catch {}
  sch.innerHTML = `<div class="cc-card cc-riga"><div style="width:150px">${qr}</div><div><p>${L('I candidati aprono', 'Candidates open')}<br><b>${e(url)}</b></p><p>${L('e inseriscono il codice di accesso del biglietto.', 'and enter the access code on their slip.')}</p>
    <p class="small muted">${L('Casi', 'Cases')}: ${x.casi.length} · ${L('candidati', 'candidates')}: ${x.candidati} · ${x.durata ? `${L('durata', 'duration')} ${x.durata} min` : L('senza limite di tempo', 'no time limit')} · ${L('strumenti', 'tools')}: ${e(x.strumenti.join(', ') || L('solo di base', 'basic only'))}</p></div></div>
    ${x.stato === 'in corso' ? `<div class="cc-card"><p class="cc-riga"><b>${L('Prova in corso', 'Exam in progress')}</b> · ${L('avviata', 'started')} ${e(fmtOra(x.avvio))}${x.fine ? ` · ${L('fine', 'end')} ${e(fmtOra(x.fine))}` : ''}${x.fine ? `<span class="cc-spazio"></span><span class="cc-timer" data-fine="${e(x.fine)}"></span>` : ''}</p>
      <p>${L('Entrati', 'Signed in')}: <b id="cp-pres">${x.presenti}</b> / ${x.candidati} · ${L('consegnati', 'handed in')}: <b id="cp-cons">${x.consegnati}</b></p><p class="small" id="cp-extra">${testoExtra(x)}</p></div>
      <form class="cc-card" id="cp-avviso"><label class="cc-blocco"><b>📢 ${L('Avviso a tutti i candidati', 'Notice to all candidates')}</b><br><textarea class="cc-testo" rows="2" maxlength="400" required placeholder="${L('Es. Mancano 15 minuti alla fine della prova', 'E.g. 15 minutes left')}"></textarea></label>
      <p class="cc-riga"><button type="submit" class="primary">${L('Manda l\'avviso', 'Send the notice')}</button><span class="small muted">${L('Compare entro 20 secondi sullo schermo di chi sta svolgendo la prova e resta nel verbale.', 'It appears within 20 seconds on the screen of everyone taking the exam and stays in the minutes.')}</span></p>
      <div id="cp-avvisi">${elencoAvvisi(x.avvisi)}</div></form>` : ''}
    <p class="cc-riga">${x.stato === 'preparazione' && x.sonoPresidente ? `<button type="button" class="primary" id="cp-avvia">▶ ${L('Avvia la prova', 'Start the exam')}</button>` : ''}
    ${x.stato === 'in corso' && x.sonoPresidente ? `<button type="button" class="pericolo" id="cp-termina">■ ${L('Termina la prova', 'End the exam')}</button>` : ''}<span class="cc-msg"></span></p>
    ${!x.sonoPresidente && ['preparazione', 'in corso'].includes(x.stato) ? `<p class="small muted">${L('Avvio e termine della prova li comanda il presidente.', 'The chair starts and ends the exam.')}</p>` : ''}`;
  const msg = msgDi(sch), cmd = async (azione, dom) => { if (!confirm(dom)) return; try { await A.postJSON(`/api/concorsi/${x.codice}/comando`, { azione }); ricarica(); } catch (x2) { msg(e(x2.message), 'ko'); } };
  const av = A.$('#cp-avvia'); if (av) av.onclick = () => cmd('avvia', L('Avviare la prova? Da questo momento casi e impostazioni non si cambiano più e i candidati possono entrare.', 'Start the exam? From now on cases and settings are locked and candidates can sign in.'));
  const te = A.$('#cp-termina'); if (te) te.onclick = () => cmd('termina', (x.conExtra && Date.parse(x.fineUltima) > Date.now() + SCARTO ? L(`Attenzione: ${x.conExtra} candidati hanno ancora tempo aggiuntivo, fino a ${fmtOra(x.fineUltima)}. `, `Warning: ${x.conExtra} candidates still have extra time, until ${fmtOra(x.fineUltima)}. `) : '') + L('Terminare la prova? Nessun candidato potrà più rispondere.', 'End the exam? No candidate will be able to answer any more.'));
  if (x.adesso) SCARTO = Date.parse(x.adesso) - Date.now();
  if (x.stato === 'in corso') avviaOrologio();
  const fa = A.$('#cp-avviso'); if (fa) fa.onsubmit = async (ev) => {
    ev.preventDefault(); const ta = fa.querySelector('textarea'), b = fa.querySelector('button'), t = ta.value.trim(); if (t.length < 3) return;
    b.disabled = true;
    try { const y = await A.postJSON(`/api/concorsi/${x.codice}/avviso`, { testo: t }); ta.value = ''; A.$('#cp-avvisi').innerHTML = elencoAvvisi(y.avvisi); msg('✓ ' + L('Avviso mandato', 'Notice sent')); }
    catch (x2) { msg(e(x2.message), 'ko'); } b.disabled = false;
  };
  if (x.stato === 'in corso') ripeti(async () => { const y = await A.getJSON(`/api/concorsi/${x.codice}`); A.$('#cp-pres').textContent = y.presenti; A.$('#cp-cons').textContent = y.consegnati; A.$('#cp-avvisi').innerHTML = elencoAvvisi(y.avvisi); A.$('#cp-extra').innerHTML = testoExtra(y); x.conExtra = y.conExtra; x.fineUltima = y.fineUltima; }, 10000);
}
async function schedaCorrezione(x, sch) {
  if (!['terminata', 'corretto', 'graduatoria'].includes(x.stato)) { sch.innerHTML = `<p class="muted">${L('La correzione si apre quando la prova è terminata.', 'Marking opens when the exam is over.')}</p>`; return; }
  const d = await A.getJSON(`/api/concorsi/${x.codice}/correzione`), aperta = d.stato === 'terminata';
  const k = Math.min(+(sessionStorage.getItem('cc-corr-' + x.codice) || 0), d.casi.length - 1), c = d.casi[k];
  sch.innerHTML = `<div class="cc-card cc-riga"><span>${d.mancanti ? `${L('Voti mancanti', 'Missing marks')}: <b>${d.mancanti}</b>` : `✓ ${L('Tutti i compiti hanno un voto', 'Every paper has a mark')}`}</span><span class="cc-spazio"></span>
    ${aperta && x.sonoPresidente ? `<button type="button" class="primary" id="cr-chiudi" ${d.mancanti ? 'disabled' : ''}>🔒 ${L('Chiudi la correzione', 'Close marking')}</button>` : ''}${d.impronta ? `<span class="small muted">${L('Impronta dei voti', 'Marks fingerprint')} ${e(d.impronta.slice(0, 16))}…</span>` : ''}</div>
    <nav class="cc-tab">${d.casi.map((z, i) => `<a href="#" data-k="${i}" class="${i === k ? 'on' : ''}">${L('Caso', 'Case')} ${i + 1}</a>`).join('')}</nav>
    <div class="cc-card"><b>${e(c.titolo)}</b> · ${e(TIPI[c.tipo])} · ${c.punti} ${L('punti', 'points')} · <a href="#/concorsi/${x.codice}/caso/${k}">👁 ${L('Apri il caso', 'Open the case')}</a>
      <details ${c.tipo === 'scelta' ? '' : 'open'}><summary>${L('Soluzione e discussione del caso', 'Answer key and case discussion')}</summary>${c.soluzione.titolo_interno ? `<p><b>${e(c.soluzione.titolo_interno)}</b></p>` : ''}
      <ul>${c.soluzione.opzioni.filter((o) => o.corretta).map((o) => `<li>${e(o.testo)}</li>`).join('')}</ul><p class="small" style="white-space:pre-wrap">${e(c.soluzione.spiegazione)}</p></details></div>
    ${c.compiti.map((t) => `<div class="cc-compito" data-c="${e(t.compito)}"><div class="cc-riga"><b class="cc-codice" style="font-size:1rem">${L('Compito', 'Paper')} ${e(codiceLeggibile(t.compito))}</b><span class="cc-spazio"></span>
      <label>${L('Voto', 'Mark')} <input type="number" class="cc-voto cr-voto" min="0" max="${c.punti}" step="0.25" value="${t.voto ?? ''}" ${aperta ? '' : 'disabled'}> / ${c.punti}</label>
      <span class="small muted cr-da">${t.da === 'chiave' ? L('dalla chiave', 'from the key') : t.da === 'nessuna risposta' ? L('nessuna risposta', 'no answer') : t.da === 'commissione' ? L('commissione', 'board') : ''}</span></div>
      ${c.tipo === 'scelta' ? `<ul class="small">${c.soluzione.opzioni.map((o, i) => { const s = t.scelte.includes(i); return s || o.corretta ? `<li class="${s && o.corretta ? 'ok' : s ? 'ko' : 'muted'}">${s ? (o.corretta ? '✓' : '✗') : L('non scelta:', 'not chosen:')} ${e(o.testo)}</li>` : ''; }).join('')}</ul>`
        : t.referto ? `<div class="cc-referto">${e(t.referto)}</div>` : `<p class="muted">${L('Nessun referto.', 'No report.')}</p>`}
      ${aperta ? `<label class="cc-blocco small">${c.tipo === 'scelta' ? L('Motivazione (obbligatoria per cambiare i punti della chiave)', 'Reason (required to change the key points)') : L('Nota (facoltativa)', 'Note (optional)')} <input class="cr-nota" style="width:100%" value="${e(t.nota)}"></label>
        <button type="button" class="cr-salva">${L('Salva il voto', 'Save the mark')}</button> <span class="cr-msg small"></span>` : t.nota ? `<p class="small muted">${e(t.nota)}</p>` : ''}</div>`).join('') || `<p class="muted">${L('Nessun candidato presente.', 'No candidate attended.')}</p>`}`;
  for (const a of sch.querySelectorAll('.cc-tab a[data-k]')) a.onclick = (ev) => { ev.preventDefault(); sessionStorage.setItem('cc-corr-' + x.codice, a.dataset.k); ricarica(); };
  for (const b of sch.querySelectorAll('.cr-salva')) b.onclick = async () => {
    const box = b.closest('.cc-compito'), m = box.querySelector('.cr-msg'), v = box.querySelector('.cr-voto').value;
    try { await A.postJSON(`/api/concorsi/${x.codice}/voto`, { compito: box.dataset.c, idx: k, voto: v === '' ? null : +v, nota: box.querySelector('.cr-nota').value }); m.textContent = '✓'; m.className = 'cr-msg small ok'; box.querySelector('.cr-da').textContent = L('commissione', 'board'); }
    catch (x2) { m.textContent = x2.message; m.className = 'cr-msg small ko'; }
  };
  const ch = A.$('#cr-chiudi'); if (ch) ch.onclick = async () => {
    if (!confirm(L('Chiudere la correzione? I voti diventano definitivi e si calcola la loro impronta; poi si possono aprire le buste.', 'Close marking? Marks become final and their fingerprint is computed; then the envelopes can be opened.'))) return;
    try { await A.postJSON(`/api/concorsi/${x.codice}/chiudi-correzione`, {}); location.hash = `#/concorsi/${x.codice}/graduatoria`; } catch (x2) { alert(x2.message); }
  };
}
async function schedaGraduatoria(x, sch) {
  const reg = `<details class="cc-card"><summary><b>${L('Verbale (registro delle operazioni)', 'Minutes (log of operations)')}</b></summary><table><tbody>${x.registro.map((r) => `<tr><td class="small">${e(fmtOra(r.quando))}</td><td>${e(r.chi)}</td><td><b>${e(r.azione)}</b><br><span class="small">${e(r.dettagli || '')}</span></td></tr>`).join('')}</tbody></table>
    <p><button type="button" id="gr-verbale">🖨 ${L('Stampa il verbale', 'Print the minutes')}</button></p></details>`;
  if (!['corretto', 'graduatoria'].includes(x.stato)) { sch.innerHTML = `<p class="muted">${L('La graduatoria esce dopo la chiusura della correzione.', 'The ranking comes out after marking is closed.')}</p>${reg}`; verbale(x); return; }
  const g = await A.getJSON(`/api/concorsi/${x.codice}/graduatoria`);
  const tab = (perStampa) => `<table><thead><tr><th>${L('Pos.', 'Rank')}</th><th>${L('Id del compito', 'Paper id')}</th>${g.aperto ? `<th>${L('Cognome e nome', 'Name')}</th><th>${L('Nascita', 'Born')}</th>` : ''}${g.casi.map((c, i) => `<th class="cc-num" title="${e(c.titolo)}">C${i + 1}<br><small>/${c.punti}</small></th>`).join('')}<th class="cc-num">${L('Totale', 'Total')}<br><small>/${g.massimo}</small></th>${g.soglia ? `<th>${L('Idoneo', 'Pass')}</th>` : ''}</tr></thead>
    <tbody>${g.righe.map((r) => `<tr><td>${r.assente ? L('assente', 'absent') : r.posizione}</td><td style="font-family:ui-monospace,Menlo,monospace">${e(codiceLeggibile(r.compito))}</td>${g.aperto ? `<td>${e(r.anagrafica?.cognome || '')} ${e(r.anagrafica?.nome || '')}</td><td>${e(r.anagrafica?.nascita || '')}</td>` : ''}${r.voti.map((v) => `<td class="cc-num">${v ?? ''}</td>`).join('')}<td class="cc-num"><b>${r.totale}</b></td>${g.soglia ? `<td>${r.idoneo ? '✓' : '—'}</td>` : ''}</tr>`).join('')}</tbody></table>
    ${perStampa ? `<p>${L('Commissione', 'Board')}: ${e(g.commissione.join(', '))}</p><p>${L('Impronta SHA-256 dei voti', 'SHA-256 of the marks')}: ${e(g.impronta)}</p>` : ''}`;
  sch.innerHTML = `${g.aperto ? '' : `<div class="cc-card"><p>${L('Graduatoria anonima: id dei compiti e punteggi. Per abbinare i dati anagrafici il presidente apre le buste con la chiave di apertura.', 'Anonymous ranking: paper ids and scores. To match personal data the chair opens the envelopes with the opening key.')}</p>
    ${x.sonoPresidente ? `<div class="cc-riga"><input id="gr-chiave" placeholder="${L('chiave di apertura (43 caratteri)', 'opening key (43 characters)')}" size="60" autocomplete="off" spellcheck="false" style="font-family:ui-monospace,Menlo,monospace"><button type="button" class="primary" id="gr-apri">🔓 ${L('Apri le buste', 'Open the envelopes')}</button></div><p class="cc-msg"></p>` : ''}</div>`}
    <div class="cc-card">${tab(false)}<p class="small muted">${L('Impronta SHA-256 dei voti', 'SHA-256 of the marks')}: ${e(g.impronta)}</p>
    <p class="cc-riga"><button type="button" id="gr-stampa">🖨 ${L('Stampa la graduatoria', 'Print the ranking')}</button><button type="button" id="gr-csv">⬇ CSV</button></p></div>${reg}`;
  A.$('#gr-stampa').onclick = () => stampa(`${L('Graduatoria', 'Ranking')} — ${g.titolo}`, `<p>${e(g.ente)} ${e(g.data)} · ${L('codice', 'code')} ${e(g.codice)}</p>${tab(true)}`);
  A.$('#gr-csv').onclick = () => { const q = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
    scarica(`graduatoria-${g.codice}.csv`, '﻿' + [[L('posizione', 'rank'), L('compito', 'paper'), ...(g.aperto ? [L('cognome', 'surname'), L('nome', 'name'), L('nascita', 'born')] : []), ...g.casi.map((_, i) => `C${i + 1}`), L('totale', 'total'), L('idoneo', 'pass')].map(q).join(';'),
      ...g.righe.map((r) => [r.assente ? L('assente', 'absent') : r.posizione, codiceLeggibile(r.compito), ...(g.aperto ? [r.anagrafica?.cognome, r.anagrafica?.nome, r.anagrafica?.nascita] : []), ...r.voti.map((v) => String(v ?? '').replace('.', ',')), String(r.totale).replace('.', ','), r.idoneo ? 'sì' : 'no'].map(q).join(';'))].join('\n'), 'text/csv'); };
  const ap = A.$('#gr-apri'); if (ap) ap.onclick = async () => {
    const msg = msgDi(sch), ch = A.$('#gr-chiave').value;
    if (!(await K.chiaveValida(ch, x.chiave))) { msg(L('La chiave non corrisponde a questo concorso: controlla di averla copiata tutta.', 'The key does not match this exam: check you copied all of it.'), 'ko'); return; }
    if (!confirm(L('Aprire le buste e abbinare i dati anagrafici agli id dei compiti? L\'operazione resta nel verbale.', 'Open the envelopes and match personal data to paper ids? The operation is recorded in the minutes.'))) return;
    try { await A.postJSON(`/api/concorsi/${x.codice}/apri`, { chiave: ch }); ricarica(); } catch (x2) { msg(e(x2.message), 'ko'); }
  };
  verbale(x);
}
function verbale(x) {
  const b = A.$('#gr-verbale'); if (!b) return;
  b.onclick = () => stampa(`${L('Verbale', 'Minutes')} — ${x.titolo}`, `<p>${e(x.ente)} ${e(x.data)} · ${L('codice', 'code')} ${e(x.codice)} · ${L('commissione', 'board')}: ${e([x.nomePresidente + ' (' + L('presidente', 'chair') + ')', ...x.nomiCommissione].join(', '))}</p>
    <table><thead><tr><th>${L('Data e ora', 'Date and time')}</th><th>${L('Chi', 'Who')}</th><th>${L('Operazione', 'Operation')}</th></tr></thead><tbody>${x.registro.map((r) => `<tr><td>${e(fmtOra(r.quando))}</td><td>${e(r.chi)}</td><td><b>${e(r.azione)}</b> ${e(r.dettagli || '')}</td></tr>`).join('')}</tbody></table>`);
}
// il caso visto dalla commissione: con la soluzione e con gli strumenti concessi ai candidati (anteprima della prova)
async function casoCommissione(C, k) {
  const [x, d] = await Promise.all([A.getJSON(`/api/concorsi/${C}`), A.getJSON(`/api/concorsi/${C}/caso/${k}`)]);
  A.applicaConcorso({ candidato: false, strumenti: x.strumenti });
  const serie = await A.getJSON(`/casi/${encodeURIComponent(d.caso.id)}/serie.json`, { cache: 'no-store' });
  const { opzioni, ...resto } = d.caso;
  await A.apriCaso(d.caso.id, { caso: { ...resto, opzioni: (opzioni || []).map((o) => ({ testo: o.testo, ...(Number.isInteger(o.sezione) ? { sezione: o.sezione } : {}) })) }, serie, buf: new Map() });
  await pannello({ C, k, n: x.casi.length, caso: d.caso, tipo: d.tipo, punti: d.punti, modello: d.modello, candidato: false, soluzione: { titolo_interno: d.caso.titolo_interno, spiegazione: d.caso.spiegazione } });
}
