// Programma per problemi clinici (4/12/2026): gli argomenti della specializzazione raggruppati per area (programma.json),
// formulati come problemi clinici e non come diagnosi, per non suggerire la risposta. Per ogni argomento: casi
// disponibili, svolti e superati da chi è collegato, e un allenamento con i casi non ancora fatti (prima i più semplici).
// Gli argomenti senza casi mostrano dove l'archivio è scoperto (per autori e amministratori anche l'elenco delle lacune).
// 4/12 sera: anno di corso (1-4) per argomento, vista «fino al tuo anno»; un argomento è «coperto» con almeno
// MIN_COPERTO casi superati (o tutti, se ne ha meno); attestato per area quando tutti i suoi argomenti sono coperti;
// riepilogo da stampare per il tutor; per i docenti: copertura di ogni specializzando (dai risultati di /api/analisi),
// il programma visto con i suoi punteggi e l'assegnazione di un argomento come compito di una classe.
// Si carica solo quando si apre la pagina (#/programma).
// nomi di app.js: arrivano con collega(PONTE_PRG) (vedi app.js); niente import './app.js'
let A = null;
export const collega = (p) => { A = p; };
export const NOMI_APP = ["$","ADMIN","AUTORE","DOCENTE","ELENCO","GIOCO","SOGLIA_SUPERATO","UTENTE","bottoneLinkedIn","codiceAttestato","esc","getJSON","iniziaGiro","oggi","postJSON","stampa"];

let PROGRAMMA = null;
const ORDINE_DIFF = { Base: 0, Intermedio: 1, Avanzato: 2 };
export const MIN_COPERTO = 3;
export const ANNI = [1, 2, 3, 4];

async function leggiProgramma() {
  if (!PROGRAMMA) PROGRAMMA = await (await fetch('programma.json', { cache: 'no-store' })).json();
  return PROGRAMMA;
}
// stato di un argomento per chi è collegato: casi visibili, svolti, superati e quelli da proporre
export function statoTema(tema, elenco, gioco, soglia) {
  const perId = new Map(elenco.map((c) => [c.id, c]));
  const casi = tema.casi.filter((id) => perId.has(id));
  const punti = (id) => gioco?.casi?.[id];
  const fatti = casi.filter((id) => punti(id) != null), superati = casi.filter((id) => (punti(id) ?? -1) >= soglia);
  const diff = (id) => ORDINE_DIFF[perId.get(id).difficolta] ?? 1;
  const nuovi = casi.filter((id) => punti(id) == null).sort((a, b) => diff(a) - diff(b));
  const daRifare = casi.filter((id) => punti(id) != null && punti(id) < soglia);
  const coperto = casi.length > 0 && superati.length >= Math.min(MIN_COPERTO, casi.length);
  return { casi, fatti, superati, coperto, completo: casi.length > 0 && superati.length === casi.length, proposta: [...nuovi, ...daRifare] };
}
// anno di corso di chi guarda: 1-4 dal profilo (5° e 6° anno o nessun anno: tutto il programma)
export const annoDi = (u) => { const n = Number(u?.anno); return n >= 1 && n <= 4 ? n : 0; };
// riepilogo per anno e per area: argomenti con casi, coperti e completi (fino = 0: tutti gli anni)
export function riepilogo(P, elenco, gioco, soglia, fino = 0) {
  const perAnno = Object.fromEntries(ANNI.map((n) => [n, { conCasi: 0, coperti: 0 }]));
  const aree = P.aree.map((a) => {
    const temi = a.temi.map((t) => ({ t, st: statoTema(t, elenco, gioco, soglia) }));
    for (const { t, st } of temi) if (st.casi.length && perAnno[t.anno]) { perAnno[t.anno].conCasi++; if (st.coperto) perAnno[t.anno].coperti++; }
    const vis = temi.filter(({ t }) => !fino || (t.anno || 1) <= fino), conCasi = vis.filter(({ st }) => st.casi.length);
    const tuttiConCasi = temi.filter(({ st }) => st.casi.length);
    return { a, temi: vis, conCasi: conCasi.length, coperti: conCasi.filter(({ st }) => st.coperto).length, affrontati: conCasi.filter(({ st }) => st.fatti.length).length,
      completa: tuttiConCasi.length > 0 && tuttiConCasi.every(({ st }) => st.coperto) };
  });
  const tot = (k) => aree.reduce((s, x) => s + x[k], 0);
  return { aree, perAnno, conCasi: tot('conCasi'), coperti: tot('coperti'), affrontati: tot('affrontati') };
}
// punteggio migliore per caso di un account, dalle righe dei risultati (come /api/io/progressi)
export function migliori(righe, account) {
  const casi = {};
  for (const r of righe) if (r.account === account) casi[r.caso] = Math.max(casi[r.caso] ?? 0, Number(r.punteggio) || 0);
  return { casi };
}

// ------------------------------------------------------------------ pagina
let VISTA = { fino: null, altro: null };   // anno scelto; altro = { id, nome, anno, casi } quando un docente guarda uno specializzando
export async function apriProgramma() {
  const box = A.$('#confronto-corpo'), esc = A.esc;
  box.innerHTML = '<h1>Programma</h1><p class="muted">Carico…</p>';
  let P; try { P = await leggiProgramma(); } catch (e) { box.innerHTML = `<h1>Programma</h1><p class="stato ko">Programma non disponibile: ${esc(e.message)}</p>`; return; }
  disegna(box, P);
}
function disegna(box, P) {
  const esc = A.esc, soglia = A.SOGLIA_SUPERATO, altro = VISTA.altro;
  const giochi = altro ? { casi: altro.casi } : A.GIOCO, perId = new Map(A.ELENCO.map((c) => [c.id, c]));
  const mioAnno = altro ? annoDi(altro) : annoDi(A.UTENTE);
  const fino = VISTA.fino ?? mioAnno;
  const R = riepilogo(P, A.ELENCO, giochi, soglia, fino);
  const avvii = {}, lacune = [];
  for (const a of P.aree) for (const t of a.temi) if (!statoTema(t, A.ELENCO, null, soglia).casi.length) lacune.push(`${a.nome}: ${t.nome}`);
  const docente = A.DOCENTE && !altro;
  const aree = R.aree.filter((x) => x.temi.length).map((x) => {
    const righe = x.temi.map(({ t, st }) => {
      const etAnno = `<span class="prg-anno${t.anno === fino ? ' prg-anno-mio' : ''}" title="anno di corso">${t.anno || 1}°</span>`;
      if (!st.casi.length) return `<li class="prg-tema prg-vuoto"><span class="prg-nome">${etAnno} ${esc(t.nome)}</span><span class="muted small">nessun caso ancora</span></li>`;
      const pc = Math.round(st.superati.length / st.casi.length * 100);
      if (st.proposta.length) avvii[t.id] = { titolo: t.nome, casi: st.proposta };
      const stato = st.completo ? '<span class="ok small">✓ completo</span>' : st.coperto ? '<span class="ok small">✓ coperto</span>' : '';
      const azione = altro ? '' : avvii[t.id] ? `<button class="${st.fatti.length ? 'ghost' : 'primary'} piccolo" data-tema="${esc(t.id)}">${st.fatti.length ? 'Continua' : 'Inizia'}</button>` : '';
      const assegna = A.DOCENTE ? `<button class="ghost piccolo" data-assegna="${esc(t.id)}" title="Assegna i casi di questo argomento a una classe">📌 Assegna</button>` : '';
      // i casi già svolti si possono rivedere per titolo (dopo la risposta il titolo non svela più nulla)
      const svolti = altro ? [] : st.fatti.map((id) => `<a href="#/caso/${encodeURIComponent(id)}" class="${(giochi?.casi?.[id] ?? 0) >= soglia ? 'ok' : 'ko'}">${esc(perId.get(id)?.titolo || id)}</a> <small>${giochi.casi[id]}%</small>`);
      return `<li class="prg-tema${st.coperto ? ' prg-coperto' : ''}"><span class="prg-nome">${etAnno} ${esc(t.nome)}</span>
        <span class="prg-dati"><span class="gioco-barra"><span style="width:${pc}%"></span></span><small>${st.fatti.length}/${st.casi.length} svolti · ${st.superati.length} superati</small>
        ${stato}${azione}${assegna}</span>
        ${svolti.length ? `<details class="prg-svolti"><summary>Casi svolti</summary>${svolti.join(' · ')}</details>` : ''}</li>`;
    }).join('');
    const att = x.completa && !altro && giochi ? ` <button class="ghost piccolo" data-attestato="${esc(x.a.id)}">🎓 Attestato dell'area</button>` : '';
    return `<section class="prg-area"><h2>${esc(x.a.nome)} <small class="muted">${x.coperti}/${x.conCasi} argomenti coperti</small>${att}</h2><ul class="prg-temi">${righe}</ul></section>`;
  }).join('');
  const lac = (A.AUTORE || A.ADMIN) && !altro && lacune.length
    ? `<details class="prg-lacune"><summary><b>Lacune dell'archivio: ${lacune.length} argomenti senza casi</b></summary><ul>${lacune.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>
       <p class="muted small">La mappa è in web/programma.json: quando aggiungi un caso, mettilo nel suo argomento.</p></details>` : '';
  const scelte = [...ANNI.map((n) => [n, `fino al ${n}° anno`]), [0, 'tutti gli anni']]
    .map(([n, et]) => `<button type="button" class="prg-pill${n === fino ? ' attiva' : ''}" data-fino="${n}">${et}${n && n === mioAnno ? (altro ? ' (il suo)' : ' (il tuo)') : ''}</button>`).join('');
  const anni = giochi ? `<div class="prg-anni">${ANNI.map((n) => { const s = R.perAnno[n], pc = s.conCasi ? Math.round(s.coperti / s.conCasi * 100) : 0;
    return `<div class="${n === mioAnno ? 'mio' : ''}"><b>${n}° anno</b><span class="gioco-barra"><span style="width:${pc}%"></span></span><small>${s.coperti}/${s.conCasi} coperti</small></div>`; }).join('')}</div>` : '';
  const testa = altro
    ? `<p class="avviso prg-altro">Stai guardando il programma di <b>${esc(altro.nome)}</b>${altro.anno ? ` (${esc(altro.anno)}° anno)` : ''}. <button type="button" class="ghost piccolo" data-torna>← Torna al tuo</button></p>`
    : !mioAnno && A.GIOCO && !A.DOCENTE ? '<p class="muted small">Indica il tuo anno di corso nel <a href="#/profilo">profilo</a>: vedrai prima gli argomenti del tuo anno.</p>' : '';
  box.innerHTML = `<h1>Programma</h1>${testa}
    <p class="muted">Gli argomenti della specializzazione come problemi clinici, divisi per anno di corso: per ognuno vedi quanti casi ${altro ? 'ha' : 'hai'} svolto e superato (≥${soglia}%).
      Un argomento è <b>coperto</b> con ${MIN_COPERTO} casi superati (o tutti, se ne ha meno). Gli argomenti non dicono la diagnosi: la ${altro ? 'si scopre' : 'scopri'} risolvendo il caso.</p>
    <div class="prg-scelta" role="group" aria-label="Anno di corso">${scelte}</div>
    ${giochi ? `<div class="esame-sintesi st-sintesi"><div><div class="grande">${R.affrontati}/${R.conCasi}</div><small>argomenti affrontati</small></div><div><div class="grande">${R.coperti}</div><small>argomenti coperti</small></div></div>${anni}
      ${altro ? '' : '<p class="riga"><button type="button" class="ghost piccolo" data-riepilogo>🖨 Riepilogo per il tutor</button></p>'}`
      : '<p class="muted">Accedi per vedere cosa hai già coperto.</p>'}
    ${docente ? '<details class="prg-docente" id="prg-docente"><summary><b>I tuoi specializzandi</b> <span class="muted small">a che punto sono nel programma</span></summary><div class="prg-doc-corpo muted">Carico…</div></details>' : ''}
    ${lac}${aree}`;
  box.querySelectorAll('[data-fino]').forEach((b) => { b.onclick = () => { VISTA.fino = Number(b.dataset.fino); disegna(box, P); }; });
  box.querySelector('[data-torna]')?.addEventListener('click', () => { VISTA = { fino: null, altro: null }; disegna(box, P); });
  box.querySelector('[data-riepilogo]')?.addEventListener('click', () => stampaRiepilogo(P));
  box.querySelectorAll('button[data-tema]').forEach((b) => { b.onclick = () => { const g = avvii[b.dataset.tema];
    A.iniziaGiro({ tipo: 'percorso', id: 'programma-' + b.dataset.tema, titolo: g.titolo, casi: g.casi }, g.casi[0]); }; });
  box.querySelectorAll('button[data-attestato]').forEach((b) => { b.onclick = () => stampaAttestato(P, b.dataset.attestato); });
  box.querySelectorAll('button[data-assegna]').forEach((b) => { b.onclick = () => assegna(b, P); });
  const dd = box.querySelector('#prg-docente');
  if (dd) dd.addEventListener('toggle', () => { if (dd.open && !dd.dataset.caricato) { dd.dataset.caricato = '1'; specializzandi(dd.querySelector('.prg-doc-corpo'), box, P); } });
}

// ------------------------------------------------------------------ docenti
async function specializzandi(el, box, P) {
  const esc = A.esc, soglia = A.SOGLIA_SUPERATO;
  let persone, an;
  try { [persone, an] = await Promise.all([A.getJSON('/api/specializzandi'), A.getJSON('/api/analisi')]); }
  catch (e) { el.innerHTML = `<p class="stato ko">Dati non disponibili: ${esc(e.message)}</p>`; return; }
  const righe = an.risultati || [];
  if (!persone.length) { el.innerHTML = '<p class="muted">Nessuno ti ha ancora scelto come docente di riferimento.</p>'; return; }
  const dati = persone.map((p) => { const g = migliori(righe, p.id), fino = annoDi(p), R = riepilogo(P, A.ELENCO, g, soglia, fino);
    const ultima = righe.filter((r) => r.account === p.id).map((r) => String(r.data)).sort().pop() || '';
    return { p, g, fino, R, ultima }; }).sort((a, b) => (a.R.conCasi ? a.R.coperti / a.R.conCasi : 0) - (b.R.conCasi ? b.R.coperti / b.R.conCasi : 0));
  el.classList.remove('muted');
  el.innerHTML = `<p class="muted small">Per ognuno: argomenti coperti fino al suo anno di corso (dal profilo; senza anno: tutto il programma), dal più indietro. «Vedi» apre il programma con i suoi punteggi.</p>
    <table class="tabella"><thead><tr><th>Nome</th><th>Anno</th><th>Coperti</th><th>Affrontati</th><th>Ultima risposta</th><th></th></tr></thead><tbody>
    ${dati.map(({ p, fino, R, ultima }, i) => { const pc = R.conCasi ? Math.round(R.coperti / R.conCasi * 100) : 0;
      return `<tr><td>${esc(p.nome)}</td><td>${fino ? `${fino}°` : '—'}</td><td><span class="gioco-barra" style="display:inline-block;width:70px;vertical-align:middle"><span style="width:${pc}%"></span></span> ${R.coperti}/${R.conCasi}</td>
        <td>${R.affrontati}/${R.conCasi}</td><td>${ultima ? esc(ultima.slice(0, 10).split('-').reverse().join('/')) : '<span class="muted">mai</span>'}</td><td><button type="button" class="ghost piccolo" data-vedi="${i}">Vedi</button></td></tr>`; }).join('')}</tbody></table>`;
  el.querySelectorAll('[data-vedi]').forEach((b) => { b.onclick = () => { const d = dati[Number(b.dataset.vedi)];
    VISTA = { fino: null, altro: { id: d.p.id, nome: d.p.nome, anno: d.p.anno, casi: d.g.casi } }; disegna(box, P); window.scrollTo(0, 0); }; });
}
// assegna i casi di un argomento come compito di una classe del docente (stesso formato di Gestione → Classi)
async function assegna(btn, P) {
  const esc = A.esc, tema = P.aree.flatMap((a) => a.temi).find((t) => t.id === btn.dataset.assegna); if (!tema) return;
  const casi = statoTema(tema, A.ELENCO, null, A.SOGLIA_SUPERATO).proposta;
  const vecchio = btn.closest('li').querySelector('.prg-assegna'); if (vecchio) { vecchio.remove(); return; }
  const f = document.createElement('div'); f.className = 'prg-assegna'; f.innerHTML = '<span class="muted small">Carico le classi…</span>';
  btn.closest('li').appendChild(f);
  let classi; try { classi = (await A.getJSON('/api/classi')).filter((c) => c.gestita); } catch (e) { f.innerHTML = `<span class="stato ko">${esc(e.message)}</span>`; return; }
  if (!classi.length) { f.innerHTML = '<span class="muted small">Non hai ancora classi: creane una in <a href="#/classi">Classi e compiti</a>.</span>'; return; }
  const tra2 = new Date(Date.now() + 14 * 864e5).toLocaleDateString('sv-SE');
  f.innerHTML = `<label>Classe <select>${classi.map((c, i) => `<option value="${i}">${esc(c.nome)} (${c.membri.length})</option>`).join('')}</select></label>
    <label>Scadenza <input type="date" value="${tra2}"></label> <button type="button" class="primary piccolo">Assegna ${casi.length} casi</button> <span class="small" data-esito></span>`;
  f.querySelector('button').onclick = async () => {
    const c = classi[Number(f.querySelector('select').value)], scad = f.querySelector('input').value, esito = f.querySelector('[data-esito]');
    const compiti = (c.compiti || []).map(({ id, titolo, casi: k, scadenza }) => ({ id, titolo, casi: k, scadenza }));
    compiti.push({ titolo: `Programma: ${tema.nome}`.slice(0, 120), casi, scadenza: scad });
    try { const r = await A.postJSON(`/api/classi/${encodeURIComponent(c.id)}`, { nome: c.nome, membri: c.membri.map((m) => m.id), compiti });
      esito.className = 'small ok'; esito.textContent = `✓ assegnato${r.avvisati ? `, avvisati per email: ${r.avvisati}` : ''}`; f.querySelector('button').disabled = true; }
    catch (e) { esito.className = 'small ko'; esito.textContent = e.message; }
  };
}

// ------------------------------------------------------------------ attestato e riepilogo
const dataIt = (d) => String(d || '').slice(0, 10).split('-').reverse().join('/');
function nomeUtente() { return A.GIOCO?.nome || A.UTENTE?.nome || ''; }
function fineArea(temi) {
  const casi = new Set(temi.flatMap(({ st }) => st.superati));
  return (A.GIOCO?.storico || []).filter((r) => casi.has(r.caso)).map((r) => String(r.data)).sort().pop() || '';
}
function stampaAttestato(P, idArea) {
  const esc = A.esc, R = riepilogo(P, A.ELENCO, A.GIOCO, A.SOGLIA_SUPERATO, 0), x = R.aree.find((y) => y.a.id === idArea); if (!x?.completa) return;
  const conCasi = x.temi.filter(({ st }) => st.casi.length), sup = conCasi.reduce((s, { st }) => s + st.superati.length, 0);
  const fine = fineArea(conCasi), nome = nomeUtente(), codice = A.codiceAttestato(nome, 'area-' + idArea, fine, sup);
  A.stampa('Attestato', `<div class="att"><div class="muted">Quiz Radiologia · formazione in diagnostica per immagini</div>
    <h1>ATTESTATO DI COMPLETAMENTO</h1><div>si attesta che</div><div class="nome">${esc(nome)}</div>
    <div>ha coperto tutti gli argomenti dell'area del programma</div><div class="perc">«${esc(x.a.nome)}»</div>
    <div>${conCasi.length} argomenti, ${sup} casi clinici superati (punteggio ≥ ${A.SOGLIA_SUPERATO}%)${fine ? `, completata il ${esc(dataIt(fine))}` : ''}.</div>
    <div class="small">Argomenti: ${conCasi.map(({ t }) => esc(t.nome)).join('; ')}.</div>
    <div class="firma"><span>Data: ${A.oggi()} · codice ${codice}</span><span>Il responsabile della formazione</span></div></div>
    ${A.bottoneLinkedIn(`Programma, area «${x.a.nome}» – Quiz Radiologia`, fine, codice)}`);
}
function stampaRiepilogo(P) {
  const esc = A.esc, soglia = A.SOGLIA_SUPERATO, R = riepilogo(P, A.ELENCO, A.GIOCO, soglia, 0), anno = annoDi(A.UTENTE);
  const righe = R.aree.flatMap((x) => x.temi.filter(({ st }) => st.casi.length).map(({ t, st }) => ({ area: x.a.nome, t, st })))
    .sort((a, b) => (a.t.anno || 1) - (b.t.anno || 1));
  A.stampa('Riepilogo del programma', `<h1>Programma di formazione: riepilogo</h1>
    <div class="muted">${esc(nomeUtente())}${anno ? ` · ${anno}° anno di corso` : ''} · Quiz Radiologia · ${A.oggi()}</div>
    <h2>Per anno di corso</h2><p>${ANNI.map((n) => `${n}° anno: ${R.perAnno[n].coperti}/${R.perAnno[n].conCasi} argomenti coperti`).join(' · ')}.<br>
    Un argomento è coperto con ${MIN_COPERTO} casi superati (punteggio ≥ ${soglia}%), o tutti se ne ha meno.
    Aree completate: ${R.aree.filter((x) => x.completa).map((x) => esc(x.a.nome)).join(', ') || 'nessuna'}.</p>
    <h2>Argomenti</h2><table><thead><tr><th>Anno</th><th>Area</th><th>Argomento</th><th class="n">Svolti</th><th class="n">Superati</th><th class="n">Disponibili</th><th>Stato</th></tr></thead><tbody>
    ${righe.map(({ area, t, st }) => `<tr><td>${t.anno || 1}°</td><td>${esc(area)}</td><td>${esc(t.nome)}</td><td class="n">${st.fatti.length}</td><td class="n">${st.superati.length}</td><td class="n">${st.casi.length}</td>
      <td class="${st.coperto ? 'ok' : ''}">${st.completo ? 'completo' : st.coperto ? 'coperto' : st.fatti.length ? 'in corso' : 'da iniziare'}</td></tr>`).join('')}</tbody></table>
    <p class="muted" style="margin-top:18px">Strumento didattico, non è un dispositivo medico. Il riepilogo riporta i risultati dei casi di allenamento della piattaforma.</p>`);
}
