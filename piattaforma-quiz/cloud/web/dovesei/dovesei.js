// SPDX-License-Identifier: EUPL-1.2
// «Dove sei?» (26/12/2026): il visualizzatore del sito (?incorpora=vista) e, accanto, il ritaglio da ritrovare.
// Prova del giorno: 5 punti uguali per tutti, una volta al giorno. Allenamento: quante volte si vuole, non conta.
import { SECONDI, oggi, delGiorno, allenamento, diFila, distanza, punti, colore } from './prove.js';
const EN = document.documentElement.lang === 'en', L = (it, en) => (EN ? en : it), $ = (q) => document.querySelector(q);
const el = (tag, attr = {}, ...f) => { const e = document.createElement(tag); for (const [k, v] of Object.entries(attr)) { if (k === 'class') e.className = v; else if (k.startsWith('on')) e[k] = v; else e.setAttribute(k, v); } e.append(...f.filter((x) => x != null)); return e; };
const metti = (q, ...f) => $(q).replaceChildren(...f.filter((x) => x != null));   // senza il filtro, un elemento assente si leggerebbe «null»
// { 'AAAA-MM-GG': [{ x: punti, mm, sec }, …] }: solo in questo browser, ultimi 90 giorni
const leggi = () => { try { return JSON.parse(localStorage.getItem('dove-sei') || '{}') || {}; } catch { return {}; } };
let STORIA = leggi(), giorno = oggi(), daily = true, PROVE = [], esiti = [], ora = 0, crono = 0, scade = 0, attesa = 0;
function salva() { STORIA[giorno] = esiti; STORIA = Object.fromEntries(Object.entries(STORIA).sort().slice(-90)); try { localStorage.setItem('dove-sei', JSON.stringify(STORIA)); } catch { /* resta in memoria */ } }
const finiti = () => Object.keys(STORIA).filter((g) => STORIA[g]?.length === 5), somma = (l) => l.reduce((s, e) => s + e.x, 0);
const data = (g) => new Date(g + 'T12:00:00Z').toLocaleDateString(EN ? 'en-GB' : 'it-IT', { day: 'numeric', month: 'long', timeZone: 'Europe/Rome' });
const pagina = (id) => { for (const x of ['inizio', 'gioco', 'fine']) $('#' + x).hidden = x !== id; document.body.classList.toggle('gioca', id === 'gioco'); scrollTo(0, 0); };
const doc = () => { try { return $('#visore').contentDocument; } catch { return null; } };
const cursore = () => doc()?.querySelector('#slider');
// immagine e serie del riquadro attivo, solo quando il visualizzatore mostra già il caso della prova
function immagine() { const c = cursore(); if (!c || doc().location.hash !== '#/caso/' + PROVE[ora].caso) return null; const s = doc().querySelector('#lista-serie .s.on')?.dataset.i; return { n: +c.value + 1, totale: +c.max + 1, serie: s == null ? null : +s }; }
// un solo riquadro, grande: due esami affiancati sul telefono non si leggono. Vero se era già così
function unRiquadro() { const s = doc()?.querySelector('#riquadri'); if (!s || s.value === '1') return true; s.value = '1'; s.dispatchEvent(new (doc().defaultView.Event)('change', { bubbles: true })); return false; }
function vaiA(n) { const c = cursore(); if (!c) return; c.value = n - 1; c.dispatchEvent(new (doc().defaultView.Event)('input', { bubbles: true })); }
function apriCaso() { const h = '#/caso/' + PROVE[ora].caso, v = $('#visore'); if (!v.src) v.src = `/?incorpora=vista&originali=1${EN ? '&lang=en' : ''}${h}`; else v.contentWindow.location.hash = h; }
function ferma() { clearInterval(crono); clearInterval(attesa); }
const totali = () => { $('#totale').textContent = L(`${somma(esiti)} punti`, `${somma(esiti)} points`); };
function mostra() {
  ferma(); const p = PROVE[ora], t = p[EN ? 'en' : 'it']; apriCaso();
  $('#conto').textContent = (daily ? L('Prova del giorno', 'Daily round') : L('Allenamento', 'Practice')) + ` · ${ora + 1}/${PROVE.length}`; totali();
  $('#scheda').classList.remove('finita'); $('#ritaglio').src = '/dovesei/' + p.img; $('#zona').textContent = t.zona; $('#tempo').textContent = SECONDI; $('#barra').style.width = '100%'; $('#barra').classList.remove('poco');
  const ok = el('button', { class: 'si', id: 'qui', disabled: '' }, L('Carico l\'esame…', 'Loading the exam…')); ok.onclick = () => rispondi(false);
  metti('#risposta', ok, p.finestra ? el('p', { class: 'dito2' }, L('Il ritaglio è in finestra mediastino: se l\'esame si apre in finestra polmone, cambiala con «W/L».', 'The crop uses the mediastinal window: if the exam opens in the lung window, change it with “W/L”.')) : null, el('p', { id: 'esito', role: 'status' }));
  // il tempo parte quando l'esame si vede
  let fermo = 0; attesa = setInterval(() => { const r = immagine(); if (!r || r.totale < 2 || !unRiquadro()) { fermo = 0; return; } if (++fermo < 4) return; clearInterval(attesa); ok.disabled = false; ok.textContent = L('È qui', 'It is here'); scade = Date.now() + SECONDI * 1000; crono = setInterval(batti, 200); }, 300);
}
function batti() { if (scade - Date.now() > (SECONDI - 4) * 1000) unRiquadro(); const s = Math.max(0, (scade - Date.now()) / 1000); $('#tempo').textContent = Math.ceil(s); $('#barra').style.width = s / SECONDI * 100 + '%'; $('#barra').classList.toggle('poco', s <= 10); if (s <= 0) rispondi(true); }
function rispondi(scaduto) {
  const p = PROVE[ora], t = p[EN ? 'en' : 'it'], mm = distanza(p, immagine());
  if (mm === null && !scaduto) { $('#esito').textContent = L('Hai attiva un\'altra serie o un altro piano: torna alla serie assiale del ritaglio.', 'Another series or plane is active: go back to the axial series of the crop.'); return; }
  ferma(); const x = punti(p, mm), sec = Math.round(SECONDI - Math.max(0, scade - Date.now()) / 1000); esiti.push({ x, mm, sec }); if (daily) salva(); if (mm !== null) vaiA(p.n);
  const q = mm === null ? 0 : Math.round(Math.abs(mm)), dove = mm === null ? L('Avevi attiva un\'altra serie.', 'Another series was active.') : Math.abs(mm) <= Math.max(3, p.passo) ? L('Centro!', 'Spot on!') : L(`Eri ${q} mm troppo in ${mm < 0 ? 'alto' : 'basso'}.`, `You were ${q} mm too ${mm < 0 ? 'high' : 'low'}.`);
  totali(); $('#scheda').classList.add('finita');
  metti('#risposta', el('p', { class: 'punti' }, el('b', {}, `${colore(x)} ${x}/100`), ' ' + (scaduto ? L('Tempo scaduto. ', 'Time is up. ') : '') + dove), el('p', {}, el('b', {}, t.che), ' ' + t.perche), mm === null ? null : el('p', { class: 'dito2' }, L('Il visualizzatore ora mostra l\'immagine giusta.', 'The viewer now shows the right image.')),
    el('button', { class: 'si', id: 'avanti', onclick: () => { ora++; if (ora < PROVE.length) mostra(); else fine(); } }, ora + 1 < PROVE.length ? L('Prossima prova', 'Next round') : L('Vedi il risultato', 'See the result')));
  $('#avanti').focus({ preventScroll: true });
}
function fine() {
  ferma(); const tot = somma(esiti), max = PROVE.length * 100, griglia = esiti.map((e) => colore(e.x)).join(''), fila = diFila(finiti(), oggi()), meglio = Math.max(0, ...finiti().map((g) => somma(STORIA[g])));
  $('#fine-tit').textContent = daily ? L(`Prova del ${data(giorno)}`, `Daily round, ${data(giorno)}`) : L('Allenamento', 'Practice');
  $('#fine-punti').textContent = `${tot}/${max}`; $('#fine-griglia').textContent = griglia;
  $('#fine-nota').textContent = daily ? L(`${fila > 1 ? `🔥 ${fila} giorni di fila. ` : ''}Il tuo miglior giorno: ${meglio}. La prossima prova esce a mezzanotte.`, `${fila > 1 ? `🔥 ${fila} days in a row. ` : ''}Your best day: ${meglio}. The next round comes out at midnight (Rome time).`) : L('L\'allenamento non entra nei giorni di fila.', 'Practice does not count towards your streak.');
  $('#dettagli').replaceChildren(...PROVE.map((p, i) => { const e = esiti[i]; return el('li', {}, el('img', { src: '/dovesei/' + p.img, alt: '', width: '64', height: '64' }), el('span', {}, el('b', {}, `${colore(e.x)} ${e.x}`), ` ${p[EN ? 'en' : 'it'].che} `, el('small', {}, `${e.mm === null ? L('altra serie', 'other series') : Math.round(Math.abs(e.mm)) + ' mm'} · ${e.sec} s`))); }));
  const url = 'https://radio-quiz.it/dove-sei' + (EN ? '.en' : '') + '.html'; $('#wa').hidden = !daily;
  $('#wa').href = 'https://wa.me/?text=' + encodeURIComponent(L(`«Dove sei?», il gioco di radiologia di radio-quiz.it, prova del ${data(giorno)}: ${tot}/${max} ${griglia} Batti il mio punteggio:`, `“Where are you?”, the radiology game on radio-quiz.it, ${data(giorno)}: ${tot}/${max} ${griglia} Beat my score:`) + ' ' + url); pagina('fine');
}
function giocaGiorno() { giorno = oggi(); daily = true; PROVE = delGiorno(giorno); esiti = [...(STORIA[giorno] || [])]; ora = esiti.length; if (ora >= PROVE.length) { fine(); return; } pagina('gioco'); mostra(); }
function giocaAllena() { daily = false; PROVE = allenamento(oggi()); esiti = []; ora = 0; pagina('gioco'); mostra(); }
function inizio() {
  const g = oggi(), n = (STORIA[g] || []).length, fila = diFila(finiti(), g); $('#entra').disabled = $('#allena').disabled = false;
  $('#entra').textContent = n >= 5 ? L('Rivedi il risultato di oggi', 'See today\'s result') : n ? L(`Riprendi la prova di oggi (${n}/5)`, `Resume today's round (${n}/5)`) : L('Gioca la prova di oggi', 'Play today\'s round');
  $('#record').textContent = fila ? L(`🔥 ${fila} ${fila === 1 ? 'giorno' : 'giorni di fila'}`, `🔥 ${fila} ${fila === 1 ? 'day' : 'days in a row'}`) : '';
}
$('#entra').onclick = giocaGiorno; $('#allena').onclick = $('#ancora').onclick = giocaAllena; inizio();
