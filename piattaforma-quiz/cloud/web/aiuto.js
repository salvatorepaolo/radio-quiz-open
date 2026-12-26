// SPDX-License-Identifier: EUPL-1.2
// Pagina Aiuto (26/12/2026, prima in app.js): sezioni che si aprono e ricerca. Testi in aiuto.json, gli stessi del manuale PDF.
let AIUTO = null;
/** Riempie la pagina Aiuto (o il riquadro sopra l'esame); «ancora» è la sezione da aprire. */
export async function mostra(A, ancora = '') {
  const { $, esc, CLOUD, UTENTE, ADMIN, DOCENTE, ISTANZA } = A;
  AIUTO ||= await fetch('aiuto.json', { cache: 'no-cache' }).then((r) => r.json());
  const mio = !UTENTE && CLOUD ? ['tutti', 'specializzando'] : ADMIN ? null : DOCENTE ? ['tutti', 'docente', 'specializzando'] : ['tutti', 'specializzando'];
  const sez = AIUTO.sezioni.filter((z) => !mio || mio.includes(z.per));
  // video tutorial: su YouTube, solo come link (la copertina è nostra, la pagina non si collega a YouTube finché non si apre il video)
  const blocco = (b, legale) => (b && b.solo === 'vetrina' && !A.sostieni ? ''   // 19/12/2026: es. il sostegno al progetto, solo su radio-quiz.it
    : b && b.youtube
    ? `<figure class="aiuto-video"><a class="aiuto-yt" href="${esc(b.youtube)}" target="_blank" rel="noopener noreferrer" aria-label="${esc(b.titolo)} (YouTube)"><img src="${esc(b.poster || '')}" alt="" loading="lazy"><span class="aiuto-play" aria-hidden="true">▶</span></a><figcaption><b>${esc(b.titolo)}</b><br>${esc(b.testo || '')}<br><a href="${esc(b.youtube)}" target="_blank" rel="noopener noreferrer">Guarda su YouTube ↗</a></figcaption></figure>`
    : b && b.video   // video ospitato nel sito (non più usato dal 22/11/2026: i tutorial sono su YouTube)
    ? `<figure class="aiuto-video"><video controls playsinline preload="none" src="${esc(b.video)}" poster="${esc(b.poster || '')}"></video><figcaption><b>${esc(b.titolo)}</b><br>${esc(b.testo || '')}</figcaption></figure>`
    : b && typeof b === 'object' && !Array.isArray(b) && typeof b.link === 'string'   // 6/12/2026 (attenzione: le stringhe hanno il metodo .link): collegamento esterno (es. il profilo LinkedIn dell'autore in «Chi l'ha realizzato»)
    ? `<p class="aiuto-link"><a href="${esc(b.link)}" target="_blank" rel="noopener noreferrer">${esc(b.testo || b.link)}</a></p>`
    : Array.isArray(b) ? (b.length > 7 && !legale ? `<div class="ai-voci">${b.map(voce).join('')}</div>` : `<ul>${b.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>`) : `<p>${esc(b)}</p>`);
  // 26/12/2026: pagina a sezioni che si aprono; negli elenchi lunghi si apre anche la singola voce («Titolo: spiegazione»)
  const voce = (x) => { const m = /^(.{2,110}?): (.+)$/s.exec(x); if (!m) return `<p class="ai-corta">${esc(x)}</p>`;
    return m[2].length < 110 ? `<p class="ai-corta"><b>${esc(m[1])}</b>${esc(m[2])}</p>` : `<details class="ai-voce"><summary>${esc(m[1])}</summary><p>${esc(m[2][0].toUpperCase() + m[2].slice(1))}</p></details>`; };
  const ICONE = { intro: '🩻', 'primi-passi': '🚀', video: '🎬', ruoli: '👥', accesso: '🔑', elenco: '🗂', visualizzatore: '🖥', quiz: '✍️', formazione: '🎓', screening: '🎀', docente: '🧑‍🏫', amministratore: '⚙️', chi: '👋', privacy: '🔒', dati: '📄', condizioni: '⚖️' };
  // piattaforma di un'azienda: titolare del trattamento è l'azienda (l'informativa qui sotto descrive il servizio)
  const avvisoAz = (z) => (A.azienda && (z.id === 'dati' || z.id === 'condizioni' || z.id === 'privacy') ? `<p class="avviso">In questa piattaforma il titolare del trattamento dei dati è <b>${esc(ISTANZA.nome || 'l\'azienda')}</b>${ISTANZA.contatto ? ` (contatto: ${esc(ISTANZA.contatto)})` : ''}: valgono l'informativa e le regole dell'azienda. Il testo che segue descrive il servizio Quiz Radiologia nella versione pubblica e va letto alla luce di queste.</p>` : '');
  // 6/12/2026: «Chi l'ha realizzato» con l'avatar a cartone
  const avatarChi = (z) => (z.id === 'chi' ? '<img class="aiuto-chi-avatar" src="img/avatar.svg" alt="" width="96" height="141">' : '');
  $('#aiuto-corpo').innerHTML = sez.map((z) => `<details id="aiuto-${z.id}" class="ai-sez"><summary><span class="ai-ico" aria-hidden="true">${ICONE[z.id] || '📖'}</span><h2>${esc(z.titolo)}</h2></summary><div class="ai-testo">${avatarChi(z)}${avvisoAz(z)}${z.blocchi.map((b) => blocco(b, /^(privacy|dati|condizioni)$/.test(z.id))).join('')}</div></details>`).join('');
  const cerca = $('#aiuto-cerca'); cerca.value = ''; cercaAiuto(A); cerca.oninput = () => cercaAiuto(A);
  const dove = ancora && document.getElementById('aiuto-' + ancora); if (dove) { dove.open = true; setTimeout(() => dove.scrollIntoView(), 50); }
}
// ricerca: restano solo le sezioni e le voci che contengono tutte le parole, già aperte
function cercaAiuto({ $, normal }) {
  const p = normal($('#aiuto-cerca').value).split(/\s+/).filter((x) => x.length > 1), c = $('#aiuto-corpo'); let n = 0;
  const ha = (e) => { const t = normal(e.textContent); return p.every((x) => t.includes(x)); };
  for (const s of c.children) {
    const pezzi = [...s.querySelectorAll('.ai-testo>:not(.ai-voci),.ai-voci>*')];
    if (!p.length) { s.hidden = s.open = false; for (const e of pezzi) { e.hidden = false; if (e.matches('details')) e.open = false; } continue; }
    let q = 0; for (const e of pezzi) { const si = ha(e); e.hidden = !si; if (si) q++; if (e.matches('details')) e.open = si; }
    if (!q && ha(s.querySelector('h2'))) { q = 1; for (const e of pezzi) e.hidden = false; }
    s.hidden = !q; s.open = q > 0; n += q;
  }
  $('#aiuto-esito').textContent = !p.length ? 'Tocca un argomento per aprirlo.' : n ? `Punti trovati: ${n}` : 'Nessun risultato: prova con un\'altra parola.';
}
