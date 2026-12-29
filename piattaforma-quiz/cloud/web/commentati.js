// SPDX-License-Identifier: EUPL-1.2
// Casi commentati (26/12/2026), #/commentati: un autore condivide un esame con la spiegazione, senza domande, come una lezione. Pubblica:
// si apre anche senza accesso. Qui l'elenco, il riquadro accanto alle immagini e la barra dello spazio degli autori. Il server
// (api/commentati.mjs) li tiene fuori da elenco dei casi, esami, sfide e statistiche. Niente import './app.js'.
import { EN } from './i18n.js';
const L = (it, en) => (EN ? en : it);
const STILE = `.cc{display:flex;flex-direction:column;gap:18px}.cc h1,.cc p{margin:0}.cc-testa{border-radius:22px;padding:22px 26px;color:#f2f7fa;background:linear-gradient(120deg,#0b2b3c,#14506a);display:flex;flex-direction:column;gap:12px}
.cc-testa h1{color:#fff;font-size:clamp(1.6rem,3.2vw,2.3rem);line-height:1.15}.cc-testa p{max-width:70ch;font-size:1.06rem;line-height:1.5}.cc-testa a{align-self:flex-start;display:inline-flex;align-items:center;min-height:48px;padding:0 20px;border-radius:999px;background:#ffc66b;color:#2a1a00;font-weight:700;text-decoration:none}
.cc-cerca{width:100%;max-width:460px;min-height:48px;font-size:1rem}.cc-lista{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(100%,270px),1fr));gap:14px;align-items:start}
.cc-scheda{display:flex;flex-direction:column;gap:6px}.cc-scheda>.cc-carta{flex:1}.cc-cond>summary{display:inline-flex;align-items:center;gap:6px;min-height:44px;padding:0 14px;border:1px solid var(--bord,#d7dde6);border-radius:999px;cursor:pointer;font-weight:600;list-style:none}.cc-cond>summary::-webkit-details-marker{display:none}.cc-cond[open]>summary{border-color:var(--acc,#0b7f58)}
.cc-tasti{display:flex;flex-wrap:wrap;gap:8px;margin:10px 0 4px}.cc-tasti .btn,.cc-tasti button{min-height:44px;display:inline-flex;align-items:center;margin:0}
.cc-carta{display:flex;flex-direction:column;gap:8px;border:1px solid var(--bord,#d7dde6);border-radius:16px;padding:16px;background:var(--pan,#fff);color:inherit;text-decoration:none;min-height:120px}.cc-carta:hover,.cc-carta:focus-visible{border-color:var(--acc,#0b7f58)}
.cc-carta h2{margin:0;font-size:1.1rem;line-height:1.3}.cc-carta small{margin-top:auto}.cc-vuoto{border:1px dashed var(--bord,#d7dde6);border-radius:16px;padding:22px}
.sp-barra{height:10px;border-radius:99px;background:var(--bord,#d7dde6);overflow:hidden;margin:6px 0}.sp-barra i{display:block;height:100%;background:var(--ok,#18794e)}.sp-barra.quasi i{background:#d97706}.sp-barra.pieno i{background:var(--ko,#c62828)}
.sp-voci{list-style:none;margin:10px 0;padding:0;font-size:.92rem}.sp-voci li{display:flex;justify-content:space-between;gap:12px;padding:5px 0;border-bottom:1px solid var(--bord,#d7dde6)}.sp-voci b{white-space:nowrap;font-variant-numeric:tabular-nums}`;
function stile() { if (!document.getElementById('stile-cc')) document.head.append(Object.assign(document.createElement('style'), { id: 'stile-cc', textContent: STILE })); }

// ---- condivisione sui social (26/12): il link /c/<caso> si apre senza account e porta l'anteprima (titolo, chi condivide, immagine).
// Il sito non pubblica nulla da solo: ogni tasto apre il social con il testo o, dove non si può, lo copia da incollare
export const condivisibile = (A, c) => !A.CLIENT && !A.AZIENDA && c?.visibile !== false && /^(caso|prop)-[a-z0-9-]{1,40}$/i.test(c?.id || '');
const TASTI = [['whatsapp', 'WhatsApp'], ['linkedin', 'LinkedIn'], ['facebook', 'Facebook'], ['telegram', 'Telegram'], ['x', 'X'], ['email', 'Email']];
export function tastiCondividi(A, c, aperto = false) {
  if (!condivisibile(A, c)) return '';
  return `<details class="cc-cond" data-cond="${A.esc(c.id)}" ${aperto ? 'open' : ''}><summary>📤 ${L('Condividi', 'Share')}</summary>
    <div class="cc-tasti">${navigator.share ? `<button type="button" class="primary" data-c="altro">${L('Scegli l’app…', 'Choose an app…')}</button>` : ''}${TASTI.map(([k, n]) => `<a class="btn ghost" data-c="${k}" ${k === 'email' ? '' : 'target="_blank" rel="noopener"'}>${n}</a>`).join('')}<button type="button" class="ghost" data-c="copia">🔗 ${L('Copia il link', 'Copy link')}</button></div>
    <p class="muted small">${c.commentato === false ? '' : L('Chi riceve il link apre il caso subito, anche senza account.', 'Anyone with the link opens the case right away, even without an account.')} <span class="cc-msg" role="status"></span></p></details>`;
}
export function attivaCondividi(radice, A, casi) {
  stile();
  for (const d of radice.querySelectorAll('.cc-cond')) {
    const c = casi.find((x) => x.id === d.dataset.cond); if (!c) continue;
    const link = (da) => `${location.origin}/c/${encodeURIComponent(c.id)}?da=${da}`, testo = `${c.titolo}. ${c.commentato === false ? L('Un caso con domande, con immagini vere, su Quiz Radiologia.', 'A case with questions and real images, on Quiz Radiologia.') : L('Un caso commentato, con immagini vere e spiegazione. Si apre subito, senza iscriversi.', 'An annotated case, with real images and an explanation. It opens right away, no sign-up.')}`;
    const u = (da) => encodeURIComponent(link(da)), t = encodeURIComponent(testo), msg = d.querySelector('.cc-msg');
    const copia = async (x, m) => { try { await navigator.clipboard.writeText(x); msg.textContent = m; } catch { msg.textContent = x; } };
    const vie = { whatsapp: `https://wa.me/?text=${encodeURIComponent(testo + ' ' + link('whatsapp'))}`, linkedin: `https://www.linkedin.com/sharing/share-offsite/?url=${u('linkedin')}`, facebook: `https://www.facebook.com/sharer/sharer.php?u=${u('facebook')}`,
      telegram: `https://t.me/share/url?url=${u('telegram')}&text=${t}`, x: `https://x.com/intent/post?text=${t}&url=${u('x')}`, email: `mailto:?subject=${encodeURIComponent(c.titolo + ' · Quiz Radiologia')}&body=${encodeURIComponent(testo + '\n\n' + link('email'))}` };
    d.querySelectorAll('a[data-c]').forEach((a) => { const k = a.dataset.c; a.href = vie[k]; if (k === 'linkedin' || k === 'facebook') a.addEventListener('click', () => copia(testo, L('Testo copiato: incollalo nel post.', 'Text copied: paste it into the post.'))); });
    d.querySelector('[data-c="copia"]').onclick = () => copia(link('copia'), L('Link copiato ✓', 'Link copied ✓'));
    const al = d.querySelector('[data-c="altro"]'); if (al) al.onclick = () => navigator.share({ title: c.titolo, text: testo, url: link('app') }).catch(() => {});
  }
}

let elenco = null;
export async function carica(A, nuovo = false) { if (!elenco || nuovo) elenco = await A.getJSON('/api/commentati'); return elenco; }
// nelle piattaforme delle aziende la sezione ha una pagina sua; sul sito pubblico l'elenco sta nella community (esperti.js, 27/12)
export async function apri(corpo, A) {
  stile(); const { esc } = A, invito = A.AUTORE ? ['#/nuovo/spiegazione', L('Condividi un tuo caso', 'Share your case')] : ['#/proponi/spiegazione', L('Proponi un tuo caso', 'Submit your case')];
  corpo.innerHTML = `<div class="cc"><section class="cc-testa"><h1>${L('Casi commentati', 'Annotated cases')}</h1>
    <p>${L('Casi condivisi dai colleghi, senza domande: guarda le immagini nel visualizzatore DICOM, poi leggi la spiegazione. Come una lezione, su un esame vero.', 'Cases shared by colleagues, with no questions: look at the images in the DICOM viewer, then read the explanation. Like a lesson, on a real exam.')}</p>
    ${A.CLIENT ? '' : `<a href="${invito[0]}">${esc(invito[1])}</a>`}</section><div class="cc-corpo cc"></div></div>`;
  await elencoCasi(corpo.querySelector('.cc-corpo'), A);
}
export async function elencoCasi(corpo, A) {
  stile(); corpo.innerHTML = `<p class="muted">${L('Carico…', 'Loading…')}</p>`;
  const { esc } = A, l = await carica(A, true), normal = (t) => String(t || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  const chi = (c) => (c.pagina ? `<a href="#/community/${encodeURIComponent(c.pagina)}"><b>${esc(c.da)}</b></a>` : `<b>${esc(c.da)}</b>`);
  const carta = (c) => `<div class="cc-scheda"><a class="cc-carta" href="#/caso/${encodeURIComponent(c.id)}"><span class="muted small">${esc([...new Set([c.modalita, c.distretto])].filter(Boolean).join(' · '))}</span><h2>${esc(c.titolo)}</h2></a>
    <small class="muted">${c.esempio ? L('Esempio preparato da ', 'Example prepared by ') + chi(c) : c.da ? L('Condiviso da ', 'Shared by ') + chi(c) : L('Caso condiviso', 'Shared case')}</small>${tastiCondividi(A, c)}</div>`;
  corpo.innerHTML = `${l.length > 6 ? `<input type="search" class="cc-cerca" placeholder="${L('Cerca per titolo, distretto o autore', 'Search by title, region or author')}" aria-label="${L('Cerca un caso', 'Search cases')}">` : ''}<div class="cc-lista"></div>`;
  const box = corpo.querySelector('.cc-lista'), mostra = (x) => { box.innerHTML = x.length ? x.map(carta).join('') : `<p class="cc-vuoto">${l.length ? L('Nessun caso con queste parole.', 'No case matches these words.') : L('Non c’è ancora nessun caso condiviso.', 'There are no shared cases yet.')}</p>`; attivaCondividi(box, A, x); };
  mostra(l);
  corpo.querySelector('.cc-cerca')?.addEventListener('input', (e) => { const p = normal(e.target.value).split(/\s+/).filter(Boolean); mostra(l.filter((c) => p.every((w) => normal([c.titolo, c.quesito, c.modalita, c.distretto, c.da].join(' ')).includes(w)))); });
}

// ---- accanto alle immagini: prima il pulsante, poi la spiegazione
export function pannello(A, c) {
  const { $, esc } = A, k = c.commento || {}, box = $('#q-commento'), m = c.mioCaso;
  if (c.parere) { box.hidden = false; $('#q-prom-domanda').textContent = L('guarda le immagini, poi scrivi la tua lettura', 'look at the images, then write your reading'); import('./esperti.js').then((m2) => m2.pannelloParere(box, A, c)); return; }   // 27/12: secondo parere tra esperti
  box.hidden = false; $('#q-prom-domanda').textContent = L('guarda le immagini, poi leggi la spiegazione', 'look at the images, then read the explanation');
  box.innerHTML = `<p class="cm-chi">${c.redazione ? `📖 ${L('Esempio preparato da', 'Example prepared by')} <b>Quiz Radiologia</b>` : c.condivisoDa ? `👤 ${L('Condiviso da', 'Shared by')} <b>${esc(c.condivisoDa)}</b>` : L('📖 Caso commentato', '📖 Annotated case')}</p>
    ${m ? `<label class="spunta cm-nome"><input type="checkbox" id="cm-nome" ${m.mostraNome ? 'checked' : ''}> <span>${L('Mostra il mio nome a chi apre il caso', 'Show my name to anyone who opens the case')} <span id="cm-nome-st" class="muted small" role="status"></span></span></label>` : ''}
    ${tastiCondividi(A, c)}
    <p class="cm-invito">${L('Guarda prima le immagini: che cosa vedi?', 'Look at the images first: what do you see?')}</p>
    <button type="button" id="cm-mostra" class="primary">${L('Mostra la spiegazione', 'Show the explanation')}</button>
    <div id="cm-testo" hidden tabindex="-1">
      ${k.vista ? `<button type="button" id="cm-reperto" class="ghost">📍 ${L('Mostra il reperto', 'Show the finding')}</button>` : ''}
      ${k.diagnosi ? `<h3>${L('Diagnosi', 'Diagnosis')}</h3><p><b>${esc(k.diagnosi)}</b></p>` : ''}
      <h3>${L('Spiegazione', 'Explanation')}</h3><div class="spiegazione">${esc(k.spiegazione || L('Manca ancora la spiegazione.', 'The explanation is still missing.'))}</div>
      ${k.esitoClinico ? `<h3>${L('Com’è andata', 'Outcome')}</h3><p class="spiegazione">${esc(k.esitoClinico.testo)}</p>` : ''}
      ${k.regola ? `<div class="regola"><h3>${L('Regola da ricordare', 'Rule to remember')}</h3><p>${esc(k.regola)}</p></div>` : ''}
      ${k.lezione ? `<div class="lezione"><h3>${L('Lezione da un errore reale', 'Lesson from a real mistake')}</h3><p>${esc(k.lezione)}</p></div>` : ''}
      ${A.htmlRiferimenti(k.riferimenti)}
      <p class="muted small">${c.redazione ? L('Spiegazione preparata con il supporto dell’IA e non ancora rivista da un medico: può contenere errori. Uso didattico, non per la diagnosi.', 'Explanation prepared with AI support and not yet reviewed by a physician: it may contain errors. For teaching, not for diagnosis.') : L('La spiegazione è di chi ha condiviso il caso. Uso didattico, non per la diagnosi.', 'The explanation is by the person who shared the case. For teaching, not for diagnosis.')} <button type="button" class="link" id="cm-segnala">${L('Segnala un errore', 'Report an error')}</button></p>
      <p><a class="btn" href="${A.AZIENDA ? '#/commentati' : '#/community'}">${L('Altri casi commentati', 'More annotated cases')} →</a></p>
    </div>`;
  attivaCondividi(box, A, [c]);
  $('#cm-mostra').onclick = () => { $('#cm-mostra').hidden = true; box.querySelector('.cm-invito').hidden = true; $('#cm-testo').hidden = false; A.svelato(); $('#cm-testo').focus({ preventScroll: true }); $('#cm-testo').scrollIntoView({ block: 'start', behavior: 'smooth' }); };
  if (k.vista) $('#cm-reperto').onclick = () => A.vaiReperto(k.vista);
  $('#cm-segnala').onclick = () => document.getElementById('btn-segnala')?.click();
  if (m) $('#cm-nome').onchange = async (e) => {
    const x = e.target, st = $('#cm-nome-st'); x.disabled = true; st.textContent = '';
    try { await A.postJSON(`/api/casi/${encodeURIComponent(c.id)}/nome`, { mostra: x.checked }); st.textContent = L('✓ Salvato', '✓ Saved'); } catch (er) { x.checked = !x.checked; st.textContent = er.message; }
    x.disabled = false;
  };
}

// ---- menu in alto: la voce c'è per tutti (26/12, richiesta dell'utente), anche prima del primo caso: la pagina spiega come condividerne uno
export function voceMenu(A) { const a = A.$('#btn-comm-pagina'); if (a) a.hidden = !!A.CLIENT || !A.AZIENDA; }   // 27/12: sul sito pubblico c'è «Community»
// ---- editor: «Caso commentato, senza domande» nasconde domande e opzioni (style.css) e cambia i testi
export function modoEditor(A) {
  const { $ } = A, si = $('#ed-commentato').checked; $('#vista-editor').classList.toggle('ed-solo-spiegazione', si);
  $('#ed-visibile-testo').innerHTML = si ? `<b>${L('Pubblicato nei casi commentati', 'Published in the annotated cases')}</b> — ${L('lo apre chiunque abbia il link, anche senza account; se non spunti, resta in bozza', 'anyone with the link can open it, even without an account; if unticked, it stays a draft')}` : '<b>Visibile agli studenti</b> — se non spunti, il caso resta in bozza e lo vedono solo i docenti';
  if (si) $('#ed-avviso').textContent = L('Bozza: nessuno vede ancora questo caso. Scrivi la spiegazione, controlla l’anonimato in «Revisione delle bozze», poi pubblica.', 'Draft: nobody can see this case yet. Write the explanation, check anonymity in “Draft review”, then publish.');
}

// ---- spazio dell'autore
export const gb = (b) => { const v = b / 1e9; return (v >= 0.1 || !b ? v.toLocaleString(EN ? 'en-GB' : 'it-IT', { maximumFractionDigits: 1 }) + ' GB' : Math.max(1, Math.round(b / 1e6)) + ' MB'); };
// 27/12: messaggio se un vetrino non entra nello spazio rimasto (libero = null: nessun limite)
const gb2 = (b) => (b / 1e9).toLocaleString(EN ? 'en-GB' : 'it-IT', { maximumFractionDigits: 2 }) + ' GB';
export const vetrinoOltre = (byte, libero) => (libero != null && byte > libero ? `Il vetrino è di ${gb2(byte)}, ma ti restano ${gb2(Math.max(0, libero))}. Scegli un vetrino più piccolo, oppure elimina un caso che non serve più.` : '');
export const classeSpazio = (perc, soglia) => (perc >= 100 ? 'pieno' : perc >= soglia ? 'quasi' : '');
export function barraSpazio(s) {
  stile(); if (!s?.limite) return '';
  const p = Math.min(100, 100 * s.byte / s.limite), k = classeSpazio(100 * s.byte / s.limite, s.soglia);
  return `<p class="small">${L('Il tuo spazio', 'Your space')}: <b>${gb(s.byte)}</b> ${L('su', 'of')} ${gb(s.limite)} <span class="muted">${L('(immagini compresse)', '(compressed images)')}</span></p>
    <div class="sp-barra ${k}" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${Math.round(p)}" aria-label="${L('Spazio usato', 'Space used')}"><i style="width:${p.toFixed(1)}%"></i></div>
    ${k ? `<p class="small avviso">${k === 'pieno' ? L('Spazio esaurito: per caricare altro elimina un caso o delle immagini.', 'No space left: delete a case or some images to upload more.') : L('Sei vicino al limite.', 'You are close to the limit.')}</p>` : ''}`;
}
// ---- 27/12: spazio totale su AWS (dashboard dell'amministratore): quanto, di che cosa, quanto costa, quando si arriva alla soglia
export function spazioTotale(aws, d) {
  const T = d?.totale, s = aws?.sito || [], g = aws?.dati || []; if (!T || !s.length) return null;
  const ult = (l) => (l.length ? l[l.length - 1][1] : 0), sito = ult(s), dati = ult(g), byte = sito + dati;
  const autori = Math.min(sito, (d.autori || []).reduce((t, a) => t + a.byte, 0));
  // crescita media al giorno nel periodo; con meno di 7 giorni non si stima niente
  const m = new Map(g), giorni = (Date.parse(s[s.length - 1][0]) - Date.parse(s[0][0])) / 864e5, crescita = giorni >= 7 ? (byte - s[0][1] - (m.get(s[0][0]) || (g[0]?.[1] ?? 0))) / giorni : null;
  const mancano = crescita > 0 && byte < T.avviso ? Math.ceil((T.avviso - byte) / crescita) : null;
  return { ...T, sito, dati, byte, autori, casi: sito - autori, giorno: s[s.length - 1][0], giorni, crescita, mancano, perc: 100 * byte / T.limite, oltre: byte >= T.avviso, spesa: Math.max(0, byte - T.compresi) / 1e9 * T.prezzo };
}
export function riquadroTotale(aws, d) {
  const x = spazioTotale(aws, d); if (!x) return '';
  stile(); const num = (v, n = 1) => v.toLocaleString(EN ? 'en-GB' : 'it-IT', { maximumFractionDigits: n }), data = (t) => new Date(t).toLocaleDateString(EN ? 'en-GB' : 'it-IT', { day: 'numeric', month: 'long', year: 'numeric' });
  const riga = (n, b) => `<li><span>${n}</span><b>${gb(b)}</b></li>`;
  return `<div class="tr-box" id="tr-totale" style="margin-bottom:14px"><h3>${L('Spazio su AWS', 'Storage on AWS')}</h3>
    ${x.oltre ? `<p class="avviso" role="alert">⚠ ${x.byte >= x.limite ? L(`Superati i ${gb(x.limite)} previsti: elimina qualcosa o alza la soglia.`, `Over the planned ${gb(x.limite)}: delete something or raise the threshold.`) : L(`Superata la soglia di ${gb(x.avviso)}: ne restano ${gb(x.limite - x.byte)} prima dei ${gb(x.limite)} previsti.`, `Over the ${gb(x.avviso)} threshold: ${gb(x.limite - x.byte)} left before the planned ${gb(x.limite)}.`)}</p>` : ''}
    <p class="small"><b>${gb(x.byte)}</b> ${L('su', 'of')} ${gb(x.limite)} · ${L(`avviso a ${gb(x.avviso)}`, `warning at ${gb(x.avviso)}`)}</p>
    <div class="sp-barra ${x.byte >= x.limite ? 'pieno' : x.oltre ? 'quasi' : ''}" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${Math.round(Math.min(100, x.perc))}" aria-label="${L('Spazio totale usato', 'Total space used')}"><i style="width:${Math.min(100, x.perc).toFixed(1)}%"></i></div>
    <ul class="sp-voci">${riga(L('Casi della piattaforma, pagine e vetrini', 'Platform cases, pages and slides'), x.casi)}${riga(L('Casi caricati dagli autori', 'Cases uploaded by authors'), x.autori)}${riga(L('Dati e copie di sicurezza', 'Data and backups'), x.dati)}</ul>
    <p class="small">${x.spesa ? L(`Oltre i ${gb(x.compresi)} compresi nel piano: circa ${num(x.spesa, 2)} $ al mese in più (stima).`, `Beyond the ${gb(x.compresi)} included in the plan: about $${num(x.spesa, 2)} more per month (estimate).`) : L(`Dentro i ${gb(x.compresi)} compresi nel piano: nessuna spesa in più.`, `Within the ${gb(x.compresi)} included in the plan: no extra cost.`)}
    ${x.crescita == null ? '' : x.mancano && x.mancano < 1100 ? L(`Al ritmo degli ultimi ${Math.round(x.giorni)} giorni (${gb(x.crescita * 30)} al mese) la soglia arriva intorno al ${data(Date.now() + x.mancano * 864e5)}.`, `At the pace of the last ${Math.round(x.giorni)} days (${gb(x.crescita * 30)} per month) the threshold comes around ${data(Date.now() + x.mancano * 864e5)}.`) : x.oltre ? '' : L(`Negli ultimi ${Math.round(x.giorni)} giorni lo spazio è rimasto quasi fermo.`, `Storage has been almost steady over the last ${Math.round(x.giorni)} days.`)}</p>
    <p class="muted small">${L(`Misura di AWS del ${data(x.giorno)}, aggiornata una volta al giorno. Immagini in JPEG lossless; i vetrini restano nel formato dello scanner.`, `AWS measurement of ${data(x.giorno)}, updated once a day. Images in JPEG Lossless; slides stay in the scanner format.`)}</p></div>`;
}
// dashboard dell'amministratore: chi usa più spazio, in evidenza chi è vicino al limite
export function riquadroAutori(d, esc) {
  stile(); if (!d?.autori?.length) return '';
  const vicini = d.autori.filter((a) => a.perc >= d.soglia);
  return `<div class="tr-box" id="tr-spazio" style="margin-bottom:14px"><h3>${L('Spazio degli autori', 'Author storage')}</h3>
    <p class="small ${vicini.length ? 'avviso' : 'muted'}">${vicini.length ? `⚠ ${L(`Vicini al limite di ${gb(d.limite)} (dall’${d.soglia}%): ${vicini.length}`, `Close to the ${gb(d.limite)} limit (${d.soglia}% or more): ${vicini.length}`)}` : d.limite ? L(`Nessuno è vicino al limite di ${gb(d.limite)}.`, `Nobody is close to the ${gb(d.limite)} limit.`) : L('Nessun limite in questa piattaforma.', 'No limit on this platform.')}</p>
    ${d.autori.slice(0, 15).map((a) => `<div class="sp-riga"><div class="small"><b>${esc(a.nome)}</b> · ${gb(a.byte)}${a.perc != null ? ` · ${Math.round(a.perc)}%` : ''} · ${a.casi} ${a.casi === 1 ? L('caso', 'case') : L('casi', 'cases')}</div>${d.limite ? `<div class="sp-barra ${classeSpazio(a.perc, d.soglia)}"><i style="width:${Math.min(100, a.perc)}%"></i></div>` : ''}</div>`).join('')}</div>`;
}
