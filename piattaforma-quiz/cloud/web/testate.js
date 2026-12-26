// SPDX-License-Identifier: EUPL-1.2
// Testate delle pagine (26/12/2026): stesso aspetto ovunque, titolo e testo a sinistra e un disegno a destra, su fondo scuro.
// Vale per le testate già presenti (.acc-hero, .sf-testa) e per le pagine che avevano solo un titolo (SOLO_TITOLO). Il contenuto resta
// quello scritto dalle pagine: qui si sposta e si aggiunge il disegno. Stile in style.css (.tst).
const foglio = (x = 20, y = 10, w = 62, h = 80) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="8" fill="#f3f7f6"/>`;
const righe = (x, y, l, c = '#a9bcc0') => l.map((w, i) => `<rect x="${x}" y="${y + i * 12}" width="${w}" height="6" rx="3" fill="${c}"/>`).join('');
const omino = (x, y, r, c) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/><path d="M${x - r * 1.6} ${y + r * 3}a${r * 1.6} ${r * 1.6} 0 0 1 ${r * 3.2} 0z" fill="${c}"/>`;
const barre = (x, y, l, c) => l.map((h, i) => `<rect x="${x + i * 18}" y="${y - h}" width="12" height="${h}" rx="3" fill="${c[i % c.length]}"/>`).join('');
const spunta = (x, y, c = '#2fa37c') => `<circle cx="${x}" cy="${y}" r="16" fill="${c}"/><path d="m${x - 7} ${y} 5 6 9-11" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>`;
const piu = (x, y) => `<circle cx="${x}" cy="${y}" r="17" fill="#ffc66b"/><path d="M${x} ${y - 8}v16M${x - 8} ${y}h16" stroke="#3a2600" stroke-width="4.5" stroke-linecap="round"/>`;
const A = '#ffc66b', V = '#8fe3c0', B = '#7fb4ff', L = '#b39bff', R = '#ff8a66';
const lastra = (x, y, w, h) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="7" fill="#0a1218" stroke="#ffffff55" stroke-width="2.5"/><g fill="none" stroke="#c3d3da" stroke-width="3" stroke-linecap="round"><path d="M${x + w / 2} ${y + 8}v${h - 16}"/>${[0, 1, 2].map((i) => `<path d="M${x + w / 2 - 4} ${y + 15 + i * 12}q-${w * .3} 0-${w * .34} 13M${x + w / 2 + 4} ${y + 15 + i * 12}q${w * .3} 0 ${w * .34} 13"/>`).join('')}</g>`;
const FIG = {
  profilo: () => `<rect x="10" y="20" width="100" height="64" rx="11" fill="#f3f7f6"/>${omino(37, 43, 9, '#2fa37c')}${righe(62, 38, [38, 28, 34])}<circle cx="102" cy="24" r="13" fill="${A}"/><path d="m96 24 4 5 8-9" fill="none" stroke="#3a2600" stroke-width="3.5" stroke-linecap="round"/>`,
  badge: () => `<path d="m42 52-14 40 18-6 9 14 12-38zM78 52l14 40-18-6-9 14-12-38z" fill="${B}"/><circle cx="60" cy="40" r="32" fill="${A}"/><circle cx="60" cy="40" r="23" fill="#e59f36"/><path d="m60 25 5 10 11 1-8 8 2 11-10-5-10 5 2-11-8-8 11-1z" fill="#fff"/>`,
  sfide: () => `${omino(28, 38, 13, '#ffd9a8')}${omino(92, 38, 13, '#a9d8ff')}<path d="M65 14 46 52h13l-7 34 24-44H62z" fill="${A}"/>`,
  programma: () => `<path d="M60 26C46 16 28 14 10 18v62c18-4 36-2 50 8z" fill="#f3f7f6"/><path d="M60 26c14-10 32-12 50-8v62c-18-4-36-2-50 8z" fill="#dfeae8"/>${righe(20, 34, [30, 24, 28])}<path d="m72 40 5 5 9-10M72 60l5 5 9-10" fill="none" stroke="#2fa37c" stroke-width="4.5" stroke-linecap="round"/>`,
  aiuto: () => `<circle cx="56" cy="48" r="36" fill="${V}"/><path d="m34 74-10 20 26-10z" fill="${V}"/><path d="M45 38c0-14 23-14 23 0 0 9-11 9-11 18" fill="none" stroke="#0b1f2a" stroke-width="7" stroke-linecap="round"/><circle cx="57" cy="69" r="4.5" fill="#0b1f2a"/><circle cx="100" cy="26" r="10" fill="${A}"/>`,
  confronto: () => `<path d="M10 88h100" stroke="#ffffff55" stroke-width="3" stroke-linecap="round"/>${barre(18, 85, [26, 38, 52, 66, 48], ['#5d8f97'])}<rect x="72" y="19" width="12" height="66" rx="3" fill="${A}"/>${omino(78, 5, 4, A)}<path d="M12 48h96" stroke="${V}" stroke-width="2.5" stroke-dasharray="3 6" stroke-linecap="round"/>`,
  statistiche: () => `<path d="M10 88h100" stroke="#ffffff55" stroke-width="3" stroke-linecap="round"/>${barre(18, 85, [20, 34, 30, 50, 62], ['#3c9a7c', '#5fc3a0'])}<path d="m24 54 18-14 18 4 18-20 18-10" fill="none" stroke="${A}" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round"/><circle cx="96" cy="14" r="6" fill="${A}"/>`,
  errore: () => `${foglio(16, 8, 62, 82)}${righe(26, 22, [42, 34, 26, 40, 30])}<rect x="26" y="46" width="26" height="6" rx="3" fill="#e0533d"/><circle cx="76" cy="50" r="19" fill="#ffffff2e" stroke="${A}" stroke-width="6"/><path d="m90 64 17 18" stroke="${A}" stroke-width="8" stroke-linecap="round"/>`,
  percorsi: () => `<path d="M20 82c34 0 6-34 40-34S72 16 102 16" fill="none" stroke="#ffffff66" stroke-width="5" stroke-dasharray="1 11" stroke-linecap="round"/><circle cx="20" cy="82" r="12" fill="${V}"/><circle cx="60" cy="48" r="12" fill="${B}"/><path d="M98 44V8l20 9-20 9" fill="${A}" stroke="${A}" stroke-width="4" stroke-linejoin="round"/>`,
  classi: () => `${omino(24, 44, 10, B)}${omino(96, 44, 10, L)}${omino(60, 32, 14, V)}${spunta(94, 82)}`,
  analisi: () => `<rect x="8" y="12" width="104" height="72" rx="10" fill="#0a1a22" stroke="#ffffff45" stroke-width="2.5"/>${barre(20, 74, [18, 32, 24], [V])}<circle cx="86" cy="48" r="20" fill="#35535c"/><path d="M86 48V28a20 20 0 0 1 17 30z" fill="${A}"/>`,
  casi: () => `<path d="M8 26a7 7 0 0 1 7-7h26l9 10h55a7 7 0 0 1 7 7v44a8 8 0 0 1-8 8H16a8 8 0 0 1-8-8z" fill="#e59f36"/>${lastra(30, 6, 60, 58)}<path d="M8 48h104l-5 34a7 7 0 0 1-7 6H20a7 7 0 0 1-7-6z" fill="${A}"/>`,
  nuovo: () => `${lastra(14, 10, 72, 74)}${piu(92, 74)}`,
  revisione: () => `${foglio(18, 8, 64, 82)}${righe(30, 22, [40, 32, 40, 24])}${spunta(86, 72)}`,
  editor: () => `${foglio(14, 8, 66, 82)}${righe(26, 22, [42, 32, 40, 24])}<path d="m62 78 6-18 34-34 12 12-34 34z" fill="${A}"/><path d="m62 78 6-18 12 12z" fill="#fff"/>`,
  cruscotto: () => `<rect x="6" y="10" width="108" height="74" rx="10" fill="#0a1a22" stroke="#ffffff45" stroke-width="2.5"/><path d="m16 66 16-14 14 8 18-26 16 12 22-24" fill="none" stroke="${V}" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round"/><path d="M16 74h88" stroke="#ffffff3a" stroke-width="3"/><circle cx="102" cy="22" r="6" fill="${A}"/>`,
  clienti: () => `<rect x="30" y="16" width="60" height="70" rx="6" fill="#f3f7f6"/><path d="M60 24v20M50 34h20" stroke="#e0533d" stroke-width="7"/><g fill="#7fa9b0"><rect x="40" y="54" width="10" height="10" rx="2"/><rect x="70" y="54" width="10" height="10" rx="2"/></g><path d="M53 86V66h14v20z" fill="#12343a"/><rect x="8" y="44" width="18" height="42" rx="4" fill="${B}"/><rect x="94" y="44" width="18" height="42" rx="4" fill="${V}"/>`,
  segnalazioni: () => `<path d="M12 20a9 9 0 0 1 9-9h56a9 9 0 0 1 9 9v28a9 9 0 0 1-9 9H40L24 71V57h-3a9 9 0 0 1-9-9z" fill="${V}"/><g fill="#0b1f2a"><circle cx="34" cy="34" r="4"/><circle cx="49" cy="34" r="4"/><circle cx="64" cy="34" r="4"/></g><path d="M112 46a8 8 0 0 0-8-8H94v14a13 13 0 0 1-13 13H56v3a8 8 0 0 0 8 8h24l14 12V76a8 8 0 0 0 10-8z" fill="${A}"/>`,
  concorsi: () => `<path d="M60 6 10 32h100z" fill="${A}"/><g fill="#f3f7f6"><rect x="20" y="38" width="11" height="36" rx="2"/><rect x="42" y="38" width="11" height="36" rx="2"/><rect x="67" y="38" width="11" height="36" rx="2"/><rect x="89" y="38" width="11" height="36" rx="2"/></g><rect x="12" y="78" width="96" height="9" rx="3" fill="${V}"/>`,
  congressi: () => `${lastra(22, 4, 76, 54)}<path d="M60 58v8" stroke="#ffffff66" stroke-width="4"/>${omino(24, 72, 7, V)}${omino(60, 74, 7, A)}${omino(96, 72, 7, B)}`,
  importa: () => `<rect x="42" y="4" width="36" height="20" rx="4" fill="#c3d3da"/><rect x="32" y="22" width="56" height="34" rx="8" fill="${B}"/><path d="M60 50v26M48 66l12 13 12-13" fill="none" stroke="${A}" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/><path d="M14 72v16h92V72" fill="none" stroke="#f3f7f6" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/>`,
  formazione: () => `<path d="M60 10 8 34l52 24 52-24z" fill="${V}"/><path d="M28 46v22c18 14 46 14 64 0V46L60 61z" fill="#3c9a7c"/><path d="M104 38v30" stroke="${A}" stroke-width="5" stroke-linecap="round"/><circle cx="104" cy="74" r="7" fill="${A}"/>`,
  calendario: () => `<rect x="14" y="14" width="92" height="74" rx="10" fill="#f3f7f6"/><path d="M14 24a10 10 0 0 1 10-10h72a10 10 0 0 1 10 10v12H14z" fill="${R}"/><g fill="#b9cbd0">${[0, 1, 2, 3].map((i) => [0, 1].map((j) => `<rect x="${24 + i * 20}" y="${46 + j * 18}" width="12" height="11" rx="3"/>`).join('')).join('')}</g><rect x="64" y="64" width="12" height="11" rx="3" fill="#2fa37c"/>`,
};
// pagina (primo pezzo dell'indirizzo) → disegno
const DISEGNO = { sfida: 'sfide', 'mie-statistiche': 'statistiche', 'gestione-casi': 'casi', tenant: 'clienti', statistiche: 'cruscotto', sponsor: 'cruscotto', google: 'cruscotto', linkedin: 'cruscotto', microsoft: 'cruscotto', 'riservati-calendario': 'calendario', riservati: 'percorsi', congresso: 'congressi', compito: 'classi' };
// pagine che avevano solo un titolo: dove si trova (il titolo e i paragrafi subito dopo entrano nella testata)
const SOLO_TITOLO = ['#badge-corpo>h2:first-child', '#confronto-corpo>h1:first-child', '#errore-corpo>h1:first-child', '#concorsi-corpo>.cc>.cc-riga:first-child', '#concorsi-corpo>.pk>h2:first-child',
  '#congresso-corpo>.cg>h2:first-child', '#vista-segnalazioni>.testa-elenco', '#concorsi-corpo>.tst-qui>h2:first-child', '#concorsi-corpo>.dm.ps>h2'];
function chiave() {
  const [a, b] = location.hash.replace(/^#\/?/, '').split(/[/?]/);
  return a === 'riservati' && b && b !== 'percorsi' ? 'revisione' : DISEGNO[a] || a;
}
const disegno = (k) => (FIG[k] ? `<svg viewBox="0 0 120 96" aria-hidden="true">${FIG[k]()}</svg>` : '');
function vesti() {
  if (document.documentElement.classList.contains('client')) return;
  for (const sel of SOLO_TITOLO) { const t = document.querySelector(sel); if (!t) continue;
    const s = document.createElement('section'), d = document.createElement('div'); s.className = 'tst-nuda'; t.before(s); s.append(d); d.append(t);
    for (let n = 0, e = s.nextElementSibling; n < 2 && e?.tagName === 'P' && e.textContent.length > 40 && !e.querySelector('button,input,.btn') && !/avv|errore/.test(e.className); n++, e = s.nextElementSibling) d.append(e); }
  for (const s of document.querySelectorAll('main:not([hidden]) .acc-hero:not(.tst),main:not([hidden]) .sf-testa:not(.tst),main:not([hidden]) .tst-nuda:not(.tst)')) {
    const g = disegno(chiave()); s.classList.add('tst'); s.querySelector('.acc-hero-ico,.sf-ico')?.remove();
    if (g) s.insertAdjacentHTML('beforeend', `<span class="tst-fig">${g}</span>`);
  }
}
let chiesto = false;
const chiedi = () => { if (!chiesto) { chiesto = true; queueMicrotask(() => { chiesto = false; vesti(); }); } };
new MutationObserver(chiedi).observe(document.body, { subtree: true, childList: true, attributes: true, attributeFilter: ['hidden'] });
chiedi();
