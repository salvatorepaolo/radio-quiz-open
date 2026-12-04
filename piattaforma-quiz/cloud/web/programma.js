// Programma per problemi clinici (4/12/2026): gli argomenti della specializzazione raggruppati per area (programma.json),
// formulati come problemi clinici e non come diagnosi, per non suggerire la risposta. Per ogni argomento: casi
// disponibili, svolti e superati da chi è collegato, e un allenamento con i casi non ancora fatti (prima i più semplici).
// Gli argomenti senza casi mostrano dove l'archivio è scoperto (per autori e amministratori anche l'elenco delle lacune).
// Si carica solo quando si apre la pagina (#/programma).
// nomi di app.js: arrivano con collega(PONTE_PRG) (vedi app.js); niente import './app.js'
let A = null;
export const collega = (p) => { A = p; };
export const NOMI_APP = ["$","ADMIN","AUTORE","ELENCO","GIOCO","SOGLIA_SUPERATO","esc","iniziaGiro"];

let PROGRAMMA = null;
const ORDINE_DIFF = { Base: 0, Intermedio: 1, Avanzato: 2 };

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
  return { casi, fatti, superati, proposta: [...nuovi, ...daRifare] };
}
export async function apriProgramma() {
  const box = A.$('#confronto-corpo'), esc = A.esc;
  box.innerHTML = '<h1>Programma</h1><p class="muted">Carico…</p>';
  let P; try { P = await leggiProgramma(); } catch (e) { box.innerHTML = `<h1>Programma</h1><p class="stato ko">Programma non disponibile: ${esc(e.message)}</p>`; return; }
  const soglia = A.SOGLIA_SUPERATO, giochi = A.GIOCO, perId = new Map(A.ELENCO.map((c) => [c.id, c]));
  const avvii = {};
  let conCasi = 0, affrontati = 0, completi = 0;
  const lacune = [];
  const aree = P.aree.map((a) => {
    const righe = a.temi.map((t) => {
      const st = statoTema(t, A.ELENCO, giochi, soglia);
      if (!st.casi.length) { lacune.push(`${a.nome}: ${t.nome}`); return `<li class="prg-tema prg-vuoto"><span class="prg-nome">${esc(t.nome)}</span><span class="muted small">nessun caso ancora</span></li>`; }
      conCasi++; if (st.fatti.length) affrontati++; if (st.superati.length === st.casi.length) completi++;
      const pc = Math.round(st.superati.length / st.casi.length * 100);
      if (st.proposta.length) avvii[t.id] = { titolo: t.nome, casi: st.proposta };
      // i casi già svolti si possono rivedere per titolo (dopo la risposta il titolo non svela più nulla)
      const svolti = st.fatti.map((id) => `<a href="#/caso/${encodeURIComponent(id)}" class="${(giochi?.casi?.[id] ?? 0) >= soglia ? 'ok' : 'ko'}">${esc(perId.get(id)?.titolo || id)}</a> <small>${giochi.casi[id]}%</small>`);
      return `<li class="prg-tema"><span class="prg-nome">${esc(t.nome)}</span>
        <span class="prg-dati"><span class="gioco-barra"><span style="width:${pc}%"></span></span><small>${st.fatti.length}/${st.casi.length} svolti · ${st.superati.length} superati</small>
        ${avvii[t.id] ? `<button class="${st.fatti.length ? 'ghost' : 'primary'} piccolo" data-tema="${esc(t.id)}">${st.fatti.length ? 'Continua' : 'Inizia'}</button>` : '<span class="ok small">✓ completo</span>'}</span>
        ${svolti.length ? `<details class="prg-svolti"><summary>Casi svolti</summary>${svolti.join(' · ')}</details>` : ''}</li>`;
    }).join('');
    return `<section class="prg-area"><h2>${esc(a.nome)}</h2><ul class="prg-temi">${righe}</ul></section>`;
  }).join('');
  const lac = (A.AUTORE || A.ADMIN) && lacune.length
    ? `<details class="prg-lacune" open><summary><b>Lacune dell'archivio: ${lacune.length} argomenti senza casi</b></summary><ul>${lacune.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>
       <p class="muted small">La mappa è in web/programma.json: quando aggiungi un caso, mettilo nel suo argomento.</p></details>` : '';
  box.innerHTML = `<h1>Programma</h1>
    <p class="muted">Gli argomenti della specializzazione come problemi clinici: per ognuno vedi quanti casi hai svolto e superato (≥${soglia}%) e ti alleni con quelli che mancano, dai più semplici.
      Gli argomenti non dicono la diagnosi: la scopri risolvendo il caso.</p>
    ${giochi ? `<div class="esame-sintesi st-sintesi"><div><div class="grande">${affrontati}/${conCasi}</div><small>argomenti affrontati</small></div><div><div class="grande">${completi}</div><small>argomenti completati</small></div></div>`
      : '<p class="muted">Accedi per vedere cosa hai già coperto.</p>'}
    ${lac}${aree}`;
  box.querySelectorAll('button[data-tema]').forEach((b) => { b.onclick = () => { const g = avvii[b.dataset.tema];
    A.iniziaGiro({ tipo: 'percorso', id: 'programma-' + b.dataset.tema, titolo: g.titolo, casi: g.casi }, g.casi[0]); }; });
}
