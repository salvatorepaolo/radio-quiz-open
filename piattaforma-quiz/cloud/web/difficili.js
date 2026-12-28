// Casi difficili (28/12/2026), #/difficili: i casi di livello «Avanzato» (nella pagina «Specialistico») in una sezione loro, divisi
// per parte del corpo, con quelli da fare davanti e una serie da seguire. Il livello è quello dell'elenco: calcolato dalle risposte
// (media al primo tentativo sotto il 50%, da 5 risposte in su), prima quello indicato dall'autore. Niente import './app.js'.
import { EN } from './i18n.js';
const L = (it, en) => (EN ? en : it);
// screening e vetrini hanno già la loro sezione; le bozze e i casi riservati (visibile: false per gli autori) non entrano
export const difficili = (elenco, metodicaDi = (c) => c.modalita) => (elenco || []).filter((c) => c.difficolta === 'Avanzato' && c.visibile !== false && !c.screening && !c.commentato && metodicaDi(c) !== 'Vetrini');
// prima quelli da fare; tra questi prima quelli con la media più bassa, poi quelli indicati dall'autore
const media = (c) => (c.difficoltaAuto && Number.isFinite(c.media) ? c.media : 101);
export const ordina = (l, fatti = {}) => [...l].sort((a, b) => (fatti[a.id] != null) - (fatti[b.id] != null) || media(a) - media(b) || a.id.localeCompare(b.id));
const STILE = `.dff{display:flex;flex-direction:column;gap:18px}.dff h1,.dff h2,.dff p{margin:0}.dff h2{font-size:1.2rem}.dff h2 small{font-weight:500;color:var(--muto,#5b6472)}
.dff-via{align-self:flex-start;min-height:48px;padding:0 22px;border:0;border-radius:999px;background:#ffc66b;color:#2a1a00;font:inherit;font-weight:700;cursor:pointer}.dff-via:hover{background:#ffd48e}
.dff .dff-monte{width:clamp(220px,32vw,400px);height:auto;display:block;align-self:end}
.dff-filtri{display:flex;flex-wrap:wrap;gap:8px}.dff-filtri button{min-height:44px;padding:0 16px;border-radius:999px;border:1px solid var(--bord,#d7dde6);background:var(--pan,#fff);color:inherit;font:inherit;cursor:pointer;white-space:nowrap}
.dff-filtri button[aria-pressed=true]{background:var(--acc);border-color:var(--acc);color:#fff;font-weight:600}.dff-filtri small{opacity:.8}:root[data-tema="scuro"] .dff-filtri button[aria-pressed=true]{color:#04111f}
.dff .lista{grid-template-columns:repeat(auto-fill,minmax(min(100%,250px),1fr));margin-top:10px}.dff-media{font-size:.86rem;margin-top:6px}.dff details summary{cursor:pointer;min-height:44px;display:flex;align-items:center;font-weight:600}.dff details p{max-width:80ch}.dff details p+p{margin-top:8px}
@media(max-width:700px){.dff .dff-monte{width:100%;max-width:320px;justify-self:center}.dff-filtri{flex-wrap:nowrap;overflow-x:auto;scrollbar-width:none;margin:0 -4px;padding:2px 4px}.dff-filtri button{flex:none}.dff-via{align-self:stretch}}`;
// la salita: il tratto chiaro è la parte già fatta, il punto è dove sei arrivato
const VIA = [[18, 158], [78, 134], [112, 140], [166, 96], [196, 102], [262, 30]];
function monte(q) {
  const tr = VIA.slice(1).map((p, i) => Math.hypot(p[0] - VIA[i][0], p[1] - VIA[i][1])), tot = tr.reduce((a, b) => a + b, 0);
  let r = tot * q, i = 0; while (i < tr.length - 1 && r > tr[i]) r -= tr[i++];
  const k = Math.min(1, r / tr[i]), x = VIA[i][0] + (VIA[i + 1][0] - VIA[i][0]) * k, y = VIA[i][1] + (VIA[i + 1][1] - VIA[i][1]) * k, d = 'M' + VIA.map((p) => p.join(' ')).join('L');
  return `<svg class="dff-monte" viewBox="0 0 320 172" aria-hidden="true"><path d="M150 172 232 74l26 22 62 76z" fill="#1c4a4d"/><path d="M0 172 78 134l34 6 54-44 30 6 66-72 58 142z" fill="#2c6a69"/><path d="m262 30-24 26 14-3 9 9 10-10 9 3z" fill="#e8f3f3"/>
    <path d="${d}" fill="none" stroke="#0d2c33" stroke-opacity=".55" stroke-width="4" stroke-linecap="round" stroke-dasharray="1 9"/>${q > 0 ? `<path d="${d}" pathLength="100" fill="none" stroke="#ffc66b" stroke-width="4" stroke-linecap="round" stroke-dasharray="${(100 * q).toFixed(1)} 200"/>` : ''}
    <path d="M262 30V8l17 6-17 6" fill="#ffc66b" stroke="#ffc66b" stroke-width="2" stroke-linejoin="round"/><circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="7" fill="#fff" stroke="#ffc66b" stroke-width="3"/></svg>`;
}
export function apri(corpo, A) {
  if (!document.getElementById('stile-dff')) document.head.append(Object.assign(document.createElement('style'), { id: 'stile-dff', textContent: STILE }));
  const fatti = A.GIOCO?.casi || {}, tutti = ordina(difficili(A.ELENCO, A.metodicaDi), fatti), nFatti = tutti.filter((c) => fatti[c.id] != null).length;
  if (!tutti.length) { corpo.innerHTML = `<div class="dff"><h1>${L('Casi difficili', 'Difficult cases')}</h1><p class="muted">${L('Per ora non c’è nessun caso difficile.', 'There are no difficult cases yet.')}</p></div>`; return; }
  const parti = new Map(A.PARTI.map(([k, n]) => [k, { nome: n, casi: [] }])); parti.set('altro', { nome: L('Altre parti', 'Other parts'), casi: [] });
  for (const c of tutti) parti.get(A.parteDi(c)).casi.push(c);
  // le parti con meno di 3 casi stanno insieme in fondo; le altre dalla più ricca
  const altre = parti.get('altro'); for (const [k, g] of parti) if (k !== 'altro' && g.casi.length < 3) { altre.casi.push(...g.casi); g.casi = []; }
  altre.casi = ordina(altre.casi, fatti);
  const gruppi = [...parti].filter(([, g]) => g.casi.length).sort(([a, x], [b, y]) => (a === 'altro') - (b === 'altro') || y.casi.length - x.casi.length);
  let scelta = A.leggiSessione('quiz-difficili', ''); if (!gruppi.some(([k]) => k === scelta)) scelta = '';
  const punti = tutti.filter((c) => fatti[c.id] != null).map((c) => fatti[c.id]), mia = punti.length ? Math.round(punti.reduce((a, b) => a + b, 0) / punti.length) : 0;
  const disegna = () => {
    const visti = gruppi.filter(([k]) => !scelta || k === scelta), inOrdine = visti.flatMap(([, g]) => g.casi), daFare = inOrdine.filter((c) => fatti[c.id] == null);
    corpo.innerHTML = `<div class="dff"><section class="hero-scura"><div><h1>${L('Casi difficili', 'Difficult cases')}</h1>
      <p>${L('Reperti piccoli, trappole e malattie che si somigliano: i casi più impegnativi della raccolta.', 'Small findings, pitfalls and diseases that look alike: the most demanding cases in the collection.')}</p>
      <p>${nFatti ? L(`Ne hai fatti ${nFatti} su ${tutti.length}, con una media del ${mia}%.`, `You have done ${nFatti} of ${tutti.length}, with an average of ${mia}%.`) : L(`${tutti.length} casi da affrontare.`, `${tutti.length} cases to tackle.`)}</p>
      ${daFare.length ? `<button type="button" class="dff-via">${nFatti ? L('Continua la salita', 'Continue the climb') : L('Comincia la salita', 'Start the climb')}</button>` : `<p><b>${L('Qui li hai fatti tutti.', 'You have done them all here.')}</b></p>`}</div>${monte(nFatti / tutti.length)}</section>
      <div class="dff-filtri" role="group" aria-label="${L('Parte del corpo', 'Body part')}">${[['', { nome: L('Tutti', 'All'), casi: tutti }], ...gruppi].map(([k, g]) => `<button type="button" data-parte="${k}" aria-pressed="${k === scelta}"><span>${A.esc(g.nome)}</span> <small>${g.casi.length}</small></button>`).join('')}</div>
      ${visti.map(([, g]) => `<section><h2><span>${A.esc(g.nome)}</span> <small>${g.casi.length}</small></h2><div class="lista">${g.casi.map(A.cardCaso).join('')}</div></section>`).join('')}
      <details><summary>${L('Come si sceglie un caso difficile', 'How a difficult case is chosen')}</summary>
        <p>${L('Quando almeno 5 iscritti hanno risposto, contano le risposte: il caso è difficile se il punteggio medio al primo tentativo è sotto il 50%. Prima vale il livello indicato da chi ha preparato il caso. L’elenco quindi cambia nel tempo.', 'Once at least 5 members have answered, their answers decide: a case is difficult if the average first-attempt score is below 50%. Until then, the level set by the case author applies. The list therefore changes over time.')}</p>
        <p>${L('Misurare la difficoltà di una domanda dal punteggio medio è il metodo della teoria classica dei test; le soglie e il minimo di 5 risposte sono scelte di questa piattaforma, e con poche risposte la stima è incerta.', 'Measuring the difficulty of a question from its average score is the classical test theory method; the thresholds and the 5-answer minimum are choices of this platform, and with few answers the estimate is uncertain.')} De Champlain AF. A primer on classical test theory and item response theory for assessments in medical education. Med Educ 2010;44(1):109-117. <a href="https://doi.org/10.1111/j.1365-2923.2009.03425.x" target="_blank" rel="noopener">doi:10.1111/j.1365-2923.2009.03425.x</a></p>
        <p>${L('Alcuni casi, tra cui quelli di TC del cuore, sono stati letti con l’intelligenza artificiale e non ancora verificati da un radiologo. Se vedi un errore, segnalalo.', 'Some cases, including the cardiac CT ones, were read with artificial intelligence and have not yet been verified by a radiologist. If you see an error, please report it.')}</p>
        <p>${L('Lo screening mammografico e i vetrini hanno la loro sezione.', 'Screening mammography and digital slides have their own sections.')}</p></details></div>`;
    const perId = new Map(tutti.map((c) => [c.id, c]));
    // la serie: dal caso scelto in poi, solo quelli non ancora fatti (lo decide prossimoGiro in app.js)
    const parti1 = (id) => A.iniziaGiro({ tipo: 'difficili', titolo: L('Casi difficili', 'Difficult cases'), casi: inOrdine.map((c) => c.id) }, id);
    corpo.querySelectorAll('.card').forEach((x) => { const c = perId.get(x.dataset.id);
      if (c?.difficoltaAuto) x.append(Object.assign(document.createElement('div'), { className: 'dff-media muted', textContent: L(`Media dei colleghi: ${c.media}%`, `Colleagues' average: ${c.media}%`) }));
      x.onclick = (e) => { if (!e.target.closest('a.no-apri')) parti1(x.dataset.id); }; });
    corpo.querySelector('.dff-via')?.addEventListener('click', () => parti1(daFare[0].id));
    corpo.querySelectorAll('[data-parte]').forEach((b) => { b.onclick = () => { const sx = corpo.querySelector('.dff-filtri').scrollLeft; scelta = b.dataset.parte; A.scriviSessione('quiz-difficili', scelta); disegna();
      corpo.querySelector('.dff-filtri').scrollLeft = sx; corpo.querySelector(`[data-parte="${scelta}"]`).focus({ preventScroll: true }); }; });
  };
  disegna();
}
