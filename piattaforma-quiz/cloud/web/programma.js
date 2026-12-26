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
// 10/12: curriculum europeo ESR (European Training Curriculum for Radiology, aggiornamento 2025). Ogni argomento ha i
// suoi capitoli («esr» in programma.json); per capitolo: argomenti, casi diversi, argomenti con casi e coperti
export function perCapitolo(P, elenco, gioco, soglia) {
  const temi = P.aree.flatMap((a) => a.temi.map((t) => ({ t, st: statoTema(t, elenco, gioco, soglia) })));
  return (P.esr?.capitoli || []).map((c) => {
    const miei = temi.filter(({ t }) => (t.esr || []).includes(c.codice)), casi = new Set(miei.flatMap(({ st }) => st.casi));
    const conCasi = miei.filter(({ st }) => st.casi.length), coperti = conCasi.filter(({ st }) => st.coperto).length;
    const superati = new Set(conCasi.flatMap(({ st }) => st.superati));
    return { c, temi: miei.length, casi: casi.size, conCasi: conCasi.length, coperti, superati: superati.size, completo: conCasi.length > 0 && coperti === conCasi.length, argomenti: conCasi.map(({ t }) => t.nome) };
  });
}
// 10/12: curriculum ESR completato = tutti i capitoli che hanno casi con tutti i loro argomenti coperti (i capitoli
// ancora senza casi non contano: non si possono allenare). Dà il certificato scaricabile in PDF.
// 11/12: due livelli (I = anni 1-3, II = anni 4-5), ognuno col suo certificato: con «livello» contano solo i suoi capitoli
export const livelloCap = (c) => c.livello || (/^B-II-/.test(c.codice) ? 2 : 1);
export function statoEsr(capitoli, livello) {
  const conCasi = capitoli.filter((x) => x.conCasi && (!livello || livelloCap(x.c) === livello)), completi = conCasi.filter((x) => x.completo);
  return { capitoli: conCasi.length, completi: completi.length, completo: conCasi.length > 0 && completi.length === conCasi.length };
}
// punteggio migliore per caso di un account, dalle righe dei risultati (come /api/io/progressi)
export function migliori(righe, account) {
  const casi = {};
  for (const r of righe) if (r.account === account) casi[r.caso] = Math.max(casi[r.caso] ?? 0, Number(r.punteggio) || 0);
  return { casi };
}

// ------------------------------------------------------------------ pagina
let VISTA = { fino: null, altro: null, esr: null };   // esr: capitolo scelto (filtra gli argomenti)   // anno scelto; altro = { id, nome, anno, casi } quando un docente guarda uno specializzando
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
  const capNome = new Map((P.esr?.capitoli || []).map((c) => [c.codice, c.nome]));
  const etEsr = (t) => (t.esr || []).map((k) => `<button type="button" class="prg-esr-chip${k === VISTA.esr ? ' attiva' : ''}" data-esr="${esc(k)}" title="Curriculum europeo ESR: ${esc(k)} ${esc(capNome.get(k) || '')}">${esc(k)}</button>`).join('');
  const aree = R.aree.map((x) => ({ ...x, temi: VISTA.esr ? x.temi.filter(({ t }) => (t.esr || []).includes(VISTA.esr)) : x.temi })).filter((x) => x.temi.length).map((x) => {
    const righe = x.temi.map(({ t, st }) => {
      const etAnno = `<span class="prg-anno${t.anno === fino ? ' prg-anno-mio' : ''}" title="anno di corso">${t.anno || 1}°</span>`;
      if (!st.casi.length) return `<li class="prg-tema prg-vuoto"><span class="prg-nome">${etAnno} ${esc(t.nome)} ${etEsr(t)}</span><span class="muted small">nessun caso ancora</span></li>`;
      const pc = Math.round(st.superati.length / st.casi.length * 100);
      if (st.proposta.length) avvii[t.id] = { titolo: t.nome, casi: st.proposta };
      const stato = st.completo ? '<span class="ok small">✓ completo</span>' : st.coperto ? '<span class="ok small">✓ coperto</span>' : '';
      const azione = altro ? '' : avvii[t.id] ? `<button class="${st.fatti.length ? 'ghost' : 'primary'} piccolo" data-tema="${esc(t.id)}">${st.fatti.length ? 'Continua' : 'Inizia'}</button>` : '';
      const assegna = A.DOCENTE ? `<button class="ghost piccolo" data-assegna="${esc(t.id)}" title="Assegna i casi di questo argomento a una classe">📌 Assegna</button>` : '';
      // i casi già svolti si possono rivedere per titolo (dopo la risposta il titolo non svela più nulla)
      const svolti = altro ? [] : st.fatti.map((id) => `<a href="#/caso/${encodeURIComponent(id)}" class="${(giochi?.casi?.[id] ?? 0) >= soglia ? 'ok' : 'ko'}">${esc(perId.get(id)?.titolo || id)}</a> <small>${giochi.casi[id]}%</small>`);
      return `<li class="prg-tema${st.coperto ? ' prg-coperto' : ''}"><span class="prg-nome">${etAnno} ${esc(t.nome)} ${etEsr(t)}</span>
        <span class="prg-dati"><span class="gioco-barra"><span style="width:${pc}%"></span></span><small>${st.fatti.length}/${st.casi.length} svolti · ${st.superati.length} superati</small>
        ${stato}${azione}${assegna}</span>
        ${svolti.length ? `<details class="prg-svolti"><summary>Casi svolti</summary>${svolti.join(' · ')}</details>` : ''}</li>`;
    }).join('');
    const att = x.completa && !altro && giochi ? ` <button class="ghost piccolo" data-attestato="${esc(x.a.id)}">🎓 Attestato dell'area</button>` : '';
    // 26/12: un'area per volta; con un capitolo ESR scelto le aree sono già aperte
    return `<details class="prg-area" data-area="${esc(x.a.id)}"${VISTA.esr || VISTA.aperte?.has(x.a.id) ? ' open' : ''}><summary><h2>${esc(x.a.nome)} <small class="muted">${x.coperti}/${x.conCasi} argomenti coperti</small></h2>${giochi && x.conCasi ? `<span class="gioco-barra"><span style="width:${Math.round(x.coperti / x.conCasi * 100)}%"></span></span>` : ''}</summary>${att ? `<p class="riga">${att}</p>` : ''}<ul class="prg-temi">${righe}</ul></details>`;
  }).join('');
  const lac = (A.AUTORE || A.ADMIN) && !altro && lacune.length
    ? `<details class="prg-lacune"><summary><b>Lacune dell'archivio: ${lacune.length} argomenti senza casi</b></summary><ul>${lacune.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>
       <p class="muted small">La mappa è in web/programma.json: quando aggiungi un caso, mettilo nel suo argomento.</p></details>` : '';
  // riquadro del curriculum ESR: un capitolo per riga, con argomenti, casi e (per chi è collegato) argomenti coperti
  const E = P.esr, capitoli = E ? perCapitolo(P, A.ELENCO, giochi, soglia) : [];
  const esrBox = E ? `<details class="prg-esr"${VISTA.esr || (VISTA.esrAperto ?? innerWidth > 700) ? ' open' : ''}><summary><b>🇪🇺 Curriculum europeo ESR</b> <span class="muted small">${esc(E.titolo)} · <span>${esc(E.edizione)}</span></span></summary>
      <p class="muted small">Ogni argomento è collegato ai capitoli del curriculum di formazione della ${esc(E.ente)}. Clicca un capitolo per vedere solo i suoi argomenti.
        <a href="${esc(E.url)}" target="_blank" rel="noopener">Il curriculum (PDF) ↗</a></p>
      ${[1, 2].map((L) => { const cl = capitoli.filter(({ c }) => livelloCap(c) === L); if (!cl.length) return '';
        const LL = L === 1 ? 'I' : 'II', s = statoEsr(capitoli, L);
        return `<h3 class="prg-esr-livello">Livello ${LL} <small class="muted">${L === 1 ? 'anni 1-3' : 'anni 4-5'}</small></h3>
      <div class="prg-esr-griglia">${cl.map(({ c, temi, casi, conCasi, coperti }) => {
        const pc = conCasi ? Math.round(coperti / conCasi * 100) : 0, vuoto = !casi;
        return `<button type="button" class="prg-esr-cap${c.codice === VISTA.esr ? ' attiva' : ''}${vuoto ? ' scoperto' : ''}" data-esr="${esc(c.codice)}">
          <b>${esc(c.codice)}</b> <span>${esc(c.nome)}</span>
          <small>${temi} ${temi === 1 ? 'argomento' : 'argomenti'} · ${casi} ${casi === 1 ? 'caso' : 'casi'}${vuoto ? ' · <span class="ko">ancora scoperto</span>' : ''}</small>
          ${giochi && conCasi ? `<span class="gioco-barra"><span style="width:${pc}%"></span></span><small>${coperti}/${conCasi} coperti</small>` : ''}</button>`; }).join('')}</div>
      ${giochi && !altro ? (s.completo ? `<p class="riga prg-esr-cert"><b>🎓 Hai completato il livello ${LL}: tutti i ${s.capitoli} capitoli con casi.</b> <button type="button" class="primary piccolo" data-cert-esr="${L}">Scarica il certificato «Livello ${LL}» (PDF)</button></p>`
          : `<p class="muted small prg-esr-cert">🎓 Livello ${LL}, capitoli completati: ${s.completi}/${s.capitoli}. Quando tutti i capitoli con casi hanno tutti gli argomenti coperti, qui scarichi il certificato «Livello ${LL}» in PDF.</p>`) : ''}`; }).join('')}
      ${VISTA.esr ? `<p class="riga"><button type="button" class="ghost piccolo" data-esr="">Mostra tutti i capitoli</button></p>` : ''}
      <p class="muted small">${esc(E.nota)}</p></details>
      <p class="small prg-esr-nota"><b>Programma mappato sull'European Training Curriculum, non approvato né riconosciuto dall'ESR: serve solo a prepararsi. La corrispondenza tra argomenti e capitoli è di Quiz Radiologia e il certificato non è un titolo.</b></p>` : '';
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
    ${esrBox}
    <div class="prg-scelta" role="group" aria-label="Anno di corso">${scelte}</div>
    ${giochi ? `<div class="esame-sintesi st-sintesi"><div><div class="grande">${R.affrontati}/${R.conCasi}</div><small>argomenti affrontati</small></div><div><div class="grande">${R.coperti}</div><small>argomenti coperti</small></div></div>${anni}
      ${altro ? '' : '<p class="riga"><button type="button" class="ghost piccolo" data-riepilogo>🖨 Riepilogo per il tutor</button></p>'}`
      : '<p class="muted">Accedi per vedere cosa hai già coperto.</p>'}
    ${docente ? '<details class="prg-docente" id="prg-docente"><summary><b>I tuoi specializzandi</b> <span class="muted small">a che punto sono nel programma</span></summary><div class="prg-doc-corpo muted">Carico…</div></details>' : ''}
    ${lac}${aree}`;
  box.querySelectorAll('[data-esr]').forEach((b) => { b.onclick = () => { const k = b.dataset.esr || null; VISTA.esr = k === VISTA.esr ? null : k; disegna(box, P);
    if (VISTA.esr) box.querySelector('.prg-area')?.scrollIntoView({ behavior: 'smooth', block: 'start' }); }; });
  box.querySelectorAll('[data-fino]').forEach((b) => { b.onclick = () => { VISTA.fino = Number(b.dataset.fino); disegna(box, P); }; });
  box.querySelectorAll('.prg-area').forEach((d) => d.addEventListener('toggle', () => { if (VISTA.esr) return; const s = VISTA.aperte ||= new Set(); if (d.open) s.add(d.dataset.area); else s.delete(d.dataset.area); }));
  box.querySelector('.prg-esr')?.addEventListener('toggle', (e) => { VISTA.esrAperto = e.target.open; });
  box.querySelector('[data-torna]')?.addEventListener('click', () => { VISTA = { fino: null, altro: null }; disegna(box, P); });
  box.querySelector('[data-riepilogo]')?.addEventListener('click', () => stampaRiepilogo(P));
  box.querySelectorAll('button[data-tema]').forEach((b) => { b.onclick = () => { const g = avvii[b.dataset.tema];
    A.iniziaGiro({ tipo: 'percorso', id: 'programma-' + b.dataset.tema, titolo: g.titolo, casi: g.casi }, g.casi[0]); }; });
  box.querySelectorAll('button[data-attestato]').forEach((b) => { b.onclick = () => stampaAttestato(P, b.dataset.attestato); });
  box.querySelectorAll('[data-cert-esr]').forEach((b) => b.addEventListener('click', () => stampaCertificatoEsr(P, Number(b.dataset.certEsr) || 1)));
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
// 10/12: certificato del curriculum europeo ESR, in italiano e in inglese (si stampa o si salva in PDF dalla finestra).
// Lo rilascia Quiz Radiologia, non l'ESR: lo dice il certificato stesso. 11/12: un certificato per livello (I e II)
function stampaCertificatoEsr(P, livello = 1) {
  const esc = A.esc, E = P.esr, tutti = perCapitolo(P, A.ELENCO, A.GIOCO, A.SOGLIA_SUPERATO), s = statoEsr(tutti, livello); if (!E || !s.completo) return;
  const LL = livello === 2 ? 'II' : 'I', cap = tutti.filter((x) => livelloCap(x.c) === livello);
  const codici = new Set(cap.map((x) => x.c.codice)), temiL = P.aree.flatMap((a) => a.temi).filter((t) => (t.esr || []).some((k) => codici.has(k)));
  const righe = cap.filter((x) => x.conCasi), sup = new Set(temiL.flatMap((t) => statoTema(t, A.ELENCO, A.GIOCO, A.SOGLIA_SUPERATO).superati)).size;
  const fine = fineArea(temiL.map((t) => ({ st: statoTema(t, A.ELENCO, A.GIOCO, A.SOGLIA_SUPERATO) }))), nome = nomeUtente();
  const codice = A.codiceAttestato(nome, livello === 2 ? 'curriculum-esr-2' : 'curriculum-esr', fine, sup);
  A.stampa(`Certificato curriculum ESR – Livello ${LL}`, `<style>@page{size:A4;margin:9mm}.att.esr{max-width:820px;padding:20px 30px;margin:8px auto}.att.esr h1{font-size:23px;margin:4px 0 0}.att.esr .nome{font-size:23px;margin:8px 0}
    .att.esr .perc{font-size:17px;margin:6px 0 8px}.att .en{color:#555;font-size:11.5px;font-style:italic}.att.esr .firma{margin-top:22px}
    .att table{margin:10px 0 2px;font-size:10.5px;text-align:left}.att th,.att td{padding:2.5px 5px}.att td.n{text-align:right}.att .nota{font-size:9.5px;color:#555;margin-top:10px;text-align:left}
    @media print{body{margin:0}}</style>
    <div class="att esr"><div class="muted">Quiz Radiologia · formazione in diagnostica per immagini</div>
    <h1>CERTIFICATO DI COMPLETAMENTO · LIVELLO ${LL}</h1><div class="en">Certificate of completion · Level ${LL}</div>
    <div>si attesta che <span class="en">· this is to certify that</span></div><div class="nome">${esc(nome)}</div>
    <div>ha coperto tutti gli argomenti del programma collegati ai capitoli del <b>Livello ${LL}</b> (${livello === 2 ? 'anni 4-5' : 'anni 1-3'}) del</div><div class="perc">${esc(E.titolo)}<br><small>${esc(E.ente)} · aggiornamento 2025</small></div>
    <div class="en">has covered all programme topics mapped to the Level ${LL} chapters (${livello === 2 ? 'years 4-5' : 'years 1-3'}) of the ESR European Training Curriculum for Radiology (2025 update)</div>
    <div>${s.capitoli} capitoli, ${sup} casi clinici superati (punteggio ≥ ${A.SOGLIA_SUPERATO}%)${fine ? `, completato il ${esc(dataIt(fine))}` : ''}.</div>
    <table><thead><tr><th>Capitolo / Chapter</th><th class="n">Argomenti coperti</th><th class="n">Casi superati</th></tr></thead><tbody>
    ${righe.map((x) => `<tr><td><b>${esc(x.c.codice)}</b> ${esc(x.c.nome)}${x.c.en ? ` <span class="en">· ${esc(x.c.en)}</span>` : ''}</td><td class="n">${x.coperti}/${x.conCasi}</td><td class="n">${x.superati}</td></tr>`).join('')}</tbody></table>
    <div class="firma"><span>Data: ${A.oggi()} · codice ${codice}</span><span>Il responsabile della formazione</span></div>
    <div class="nota">Certificato rilasciato da Quiz Radiologia (radio-quiz.it), strumento di formazione che serve solo a prepararsi: programma mappato sull'European Training Curriculum, non approvato né riconosciuto dalla European Society of Radiology. Il certificato non è un titolo. La corrispondenza tra argomenti e capitoli del curriculum è di Quiz Radiologia. Un argomento è coperto con ${MIN_COPERTO} casi superati (o tutti, se ne ha meno).<br>
    <i>Issued by Quiz Radiologia (radio-quiz.it), a training tool for self-preparation only: programme mapped to the European Training Curriculum, not approved or endorsed by the European Society of Radiology. The certificate is not a qualification. The mapping between topics and curriculum chapters is Quiz Radiologia's own.</i></div></div>
    ${A.bottoneLinkedIn(`Preparazione sul curriculum europeo ESR, livello ${LL} – Quiz Radiologia (non riconosciuto dall'ESR)`, fine, codice)}`);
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
    ${P.esr ? `<h2>Curriculum europeo ESR</h2><p class="muted">${esc(P.esr.titolo)} (${esc(P.esr.ente)}), ${esc(P.esr.edizione)}.</p><p class="small">Programma mappato sull'European Training Curriculum, non approvato né riconosciuto dall'ESR: serve solo a prepararsi. La corrispondenza tra argomenti e capitoli è di Quiz Radiologia e il certificato non è un titolo.</p>
      <table><thead><tr><th>Capitolo</th><th class="n">Argomenti con casi</th><th class="n">Coperti</th></tr></thead><tbody>
      ${perCapitolo(P, A.ELENCO, A.GIOCO, soglia).filter((x) => x.conCasi).map(({ c, conCasi, coperti }) => `<tr><td>${esc(c.codice)} ${esc(c.nome)}</td><td class="n">${conCasi}</td><td class="n">${coperti}</td></tr>`).join('')}</tbody></table>` : ''}
    <h2>Argomenti</h2><table><thead><tr><th>Anno</th><th>Area</th><th>Argomento</th><th>ESR</th><th class="n">Svolti</th><th class="n">Superati</th><th class="n">Disponibili</th><th>Stato</th></tr></thead><tbody>
    ${righe.map(({ area, t, st }) => `<tr><td>${t.anno || 1}°</td><td>${esc(area)}</td><td>${esc(t.nome)}</td><td>${esc((t.esr || []).join(', '))}</td><td class="n">${st.fatti.length}</td><td class="n">${st.superati.length}</td><td class="n">${st.casi.length}</td>
      <td class="${st.coperto ? 'ok' : ''}">${st.completo ? 'completo' : st.coperto ? 'coperto' : st.fatti.length ? 'in corso' : 'da iniziare'}</td></tr>`).join('')}</tbody></table>
    <p class="muted" style="margin-top:18px">Strumento didattico, non è un dispositivo medico. Il riepilogo riporta i risultati dei casi di allenamento della piattaforma.</p>`);
}
