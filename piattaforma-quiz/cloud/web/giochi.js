// Giochi e sfide (26/12/2026, richiesta dell'utente): una pagina sola con tutto quello che si gioca, #/giochi, pubblica.
// Prima il gioco era un link dentro «Allenamento» e la voce «Sfide» non compariva all'amministratore.
let A = null;
export function collega(ponte) { A = ponte; }
const inglese = () => document.documentElement.lang === 'en';
const giorniA = (s) => { const oggi = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Rome' }).format(new Date()); return Math.round((Date.parse(s + 'T12:00:00Z') - Date.parse(oggi + 'T12:00:00Z')) / 864e5); };
const figReferto = () => `<svg class="gi-fig" viewBox="0 0 340 250" aria-hidden="true"><g transform="rotate(-5 150 120)"><rect x="66" y="16" width="168" height="208" rx="12" fill="#f3f7f6"/><rect x="86" y="38" width="84" height="12" rx="6" fill="#12343a"/>
  <g fill="#a9bcc0"><rect x="86" y="66" width="128" height="8" rx="4"/><rect x="86" y="84" width="108" height="8" rx="4"/></g><g fill="#12343a"><rect x="86" y="104" width="76" height="13" rx="3"/><rect x="170" y="104" width="44" height="13" rx="3"/><rect x="86" y="125" width="50" height="13" rx="3"/><rect x="144" y="125" width="70" height="13" rx="3"/></g><rect x="86" y="150" width="96" height="8" rx="4" fill="#a9bcc0"/></g>
  <g transform="translate(196 104)"><path d="M22 44V28a26 26 0 0 1 52 0v16" fill="none" stroke="#ffc66b" stroke-width="11"/><rect y="42" width="96" height="76" rx="15" fill="#ffc66b"/><circle cx="48" cy="74" r="10" fill="#3a2600"/><path d="m44 80-4 20h16l-4-20z" fill="#3a2600"/></g>
  <g font-family="system-ui,sans-serif" font-weight="800" font-size="25" text-anchor="middle">${[0, 1, 2, 3].map((k) => `<rect x="${44 + k * 50}" y="196" width="42" height="48" rx="10" fill="#0b1f2a" stroke="#8fe3c0" stroke-width="2.5"/><text x="${65 + k * 50}" y="229" fill="#8fe3c0">?</text>`).join('')}</g></svg>`;
const figura = (c, d) => `<svg class="gi-min" viewBox="0 0 120 72" aria-hidden="true" style="--c:${c}">${d}</svg>`;
const FIG = {
  inverno: () => figura('#214a7c', '<circle cx="96" cy="16" r="8" fill="#fdf6d8"/><path d="M8 72 44 24l20 26 16-20 34 42z" fill="#6f9fd0"/><path d="m44 24 11 14-8 5-7-6-8 3zM80 30l10 12-8 4-8-5-4 1z" fill="#fff"/><path d="M-200 76V60c90-8 150 8 230 2s180-8 290 0v400h-520z" fill="#fff"/><g fill="#fff"><circle cx="20" cy="14" r="2"/><circle cx="62" cy="12" r="2"/><circle cx="34" cy="8" r="1.6"/></g>'),
  sfida: () => figura('#7a3d12', '<g fill="#ffd9a8"><circle cx="30" cy="26" r="11"/><path d="M12 62a18 18 0 0 1 36 0z"/></g><g fill="#a9d8ff"><circle cx="90" cy="26" r="11"/><path d="M72 62a18 18 0 0 1 36 0z"/></g><path d="M65 12 50 40h11l-6 22 18-30H61z" fill="#ffc94d"/>'),
  ia: () => figura('#123d44', '<rect x="12" y="8" width="42" height="56" rx="6" fill="#0a1218"/><path d="M27 14v18l-3 26M38 14v18l3 26" stroke="#dfe8ea" stroke-width="5" stroke-linecap="round" fill="none"/><path d="m22 36 9 4" stroke="#ff8a5c" stroke-width="3" stroke-linecap="round"/><rect x="68" y="20" width="40" height="34" rx="10" fill="#8fe3c0"/><circle cx="80" cy="36" r="4" fill="#0b1f2a"/><circle cx="96" cy="36" r="4" fill="#0b1f2a"/><path d="M88 20v-9" stroke="#8fe3c0" stroke-width="3"/><circle cx="88" cy="9" r="4" fill="#ffc66b"/>'),
  errore: () => figura('#4a2b6b', '<rect x="22" y="8" width="56" height="58" rx="6" fill="#f3f0f8"/><g fill="#b9acd0"><rect x="30" y="18" width="40" height="5" rx="2.5"/><rect x="30" y="29" width="32" height="5" rx="2.5"/><rect x="30" y="51" width="28" height="5" rx="2.5"/></g><rect x="30" y="40" width="24" height="5" rx="2.5" fill="#e0533d"/><circle cx="80" cy="42" r="15" fill="#ffffff30" stroke="#ffc66b" stroke-width="5"/><path d="m91 53 14 13" stroke="#ffc66b" stroke-width="7" stroke-linecap="round"/>'),
};
export async function apri() {
  const box = A.$('#giochi-corpo'), u = A.UTENTE, azienda = A.AZIENDA(), en = inglese() ? '.en' : '';
  const st = azienda ? null : (await A.stagione().catch(() => null)), s = st?.stagione?.inCorso ? st.stagione : null, fine = s ? giorniA(s.al) : 0;
  const carta = (fig, tit, testo, info, href, va, spento = '') => `<article class="gi-carta"><span class="gi-fr">${fig}</span><div class="gi-corpo"><h2>${tit}</h2><p>${testo}</p><small>${info}</small>${spento ? `<p class="gi-spento">${spento}</p>` : `<a class="btn primary" href="${href}">${va}</a>`}</div></article>`;
  box.innerHTML = `<section class="gi-testa"><h1>Giochi e sfide</h1><p>Impara divertendoti: enigmi, casi a punti e gare con i colleghi, sempre su immagini vere.</p></section>
    ${azienda ? '' : `<section class="hero-scura gi-primo"><div><span class="gi-bollo">🎮 Gioco a enigmi</span><h2>Il referto perduto</h2>
      <p>Un referto è bloccato da un codice che nessuno ricorda. Risolvi quattro enigmi nel visualizzatore, vinci una cifra per ognuno e apri il referto.</p>
      <ul class="gi-fatti"><li>⏱ Circa 10 minuti</li><li>👥 Da soli o in gruppo</li><li>🔓 Senza account</li></ul>
      <p class="gi-azioni"><a class="gi-gioca" href="/referto-perduto${en}.html">▶ Gioca</a></p></div>${figReferto()}</section>`}
    <div class="gi-griglia">
      ${s ? carta(FIG.inverno(), A.esc(inglese() && s.titolo_en ? s.titolo_en : s.titolo), 'Casi nuovi ogni settimana, uguali per tutti. Conta la prima risposta, e la classifica è pubblica con il nickname.', fine > 0 ? (fine === 1 ? 'Finisce domani' : `Finisce tra ${fine} giorni`) : 'Ultimo giorno', '#/stagione', 'Vai alla sfida') : ''}
      ${carta(FIG.sfida(), 'Sfida un collega', 'Scegli i casi, manda il link e vedete chi legge meglio. Hai poco tempo? C\'è la sfida lampo da 5 casi.', 'Da 3 a 10 casi · correzioni alla fine', '#/sfide', u ? 'Crea o apri una sfida' : 'Accedi e crea una sfida', A.ADMIN ? 'Le sfide si giocano con un account personale, non con quello di amministratore.' : '')}
      ${carta(FIG.ia(), 'Prima tu, poi l\'IA', 'Frattura sì o no? Rispondi sulla radiografia, poi guarda che cosa ha detto un\'intelligenza artificiale: può sbagliare anche lei.', 'Radiografie in serie, una dopo l\'altra', `/radiografie-in-serie${en}.html`, 'Inizia')}
      ${carta(FIG.errore(), 'Cerca l\'errore', 'Il referto non torna con le immagini: trova che cosa è sbagliato.', 'Esercizi brevi, senza tempo', '#/errore', u ? 'Inizia' : 'Accedi e inizia')}
    </div>
    <section class="gi-fondo"><a href="#/classifiche"><span aria-hidden="true">🏆</span><b>Classifiche</b><small>università e paesi a confronto</small></a>${u && !A.ADMIN ? '<a href="#/badge"><span aria-hidden="true">🏅</span><b>I miei badge</b><small>quelli ottenuti e quelli da sbloccare</small></a>' : ''}</section>
    <p class="muted small">Sono esercizi per imparare, non strumenti per la diagnosi. I testi sono preparati con l'intelligenza artificiale e non ancora verificati da un medico, salvo dove indicato.</p>`;
}
