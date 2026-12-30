// imprevisti-gioco.js (29/12/2026): gioco «Imprevisti!» dentro #/giochi. Tre scenari (Pronto soccorso, reparto, CUP), 8 imprevisti,
// 45 secondi ciascuno. La partita dipende da un seme: con il link chi riceve la sfida gioca gli stessi imprevisti, nello stesso
// ordine. Niente server: punteggio nel link (sfida tra amici, senza classifica) e miglior risultato nel browser.
import { parla, zitto, suona, suonaImprevisto, suonaRisposta, tastoAudio } from './suoni.js';
import { linkGioco, tastoCondividi } from './condividi-gioco.js';
import { figuraDi, impVisti, segnaVisto, testoDi, IMPREVISTI, avatarDi, nomeDi, effetto, riferimenti, adatto } from './imprevisti.js';
export const N = 8, SECONDI = 45;
export const SCENARI = {
  ps: { ico: '🚑', it: 'Pronto soccorso', en: 'Emergency department', dit: 'Urgenze, parenti agitati e macchine che si fermano sul più bello.', den: 'Emergencies, upset relatives and machines that stop at the worst moment.' },
  reparto: { ico: '🏥', it: 'Reparto', en: 'Hospital ward', dit: 'Richieste su carta, operai con il trapano e la risonanza da proteggere.', den: 'Paper requests, workmen with drills and an MRI to protect.' },
  cup: { ico: '☎️', it: 'CUP', en: 'Booking office', dit: 'Code, ricette urgenti, computer bloccati e qualcuno che urla.', den: 'Queues, urgent referrals, frozen computers and someone shouting.' },
};
// il gioco di base; la sezione dei TSRM (tsrm-gioco.js) passa il suo: ambienti, imprevisti, riferimenti e testi
export const BASE = {
  rotta: 'imprevisti', record: 'rq-imprevisti', visti: 'rq-imp-visti', ricorda: 60, gruppo: ['parente', 'operaio', 'tecnico'], scenari: SCENARI, lista: (s) => IMPREVISTI.filter((y) => adatto(y, s)), rif: riferimenti,
  titolo: ['Imprevisti!', 'Unexpected!'], nome: ['', ''],
  sotto: ['Otto imprevisti, 45 secondi l\'uno. Scegli come risolverli: conta la scelta giusta, e un po\' anche la velocità.', 'Eight unexpected events, 45 seconds each. Choose how to solve them: the right choice counts, and speed a little too.'],
  avviso: ['Alla fine puoi mandare la sfida a un collega: giocherà gli stessi imprevisti. Esercizio didattico: testi preparati con l\'intelligenza artificiale, non ancora verificati da un medico. Valgono sempre le procedure della tua azienda.', 'At the end you can challenge a colleague, who will play the same events. Teaching exercise: texts prepared with artificial intelligence, not yet verified by a physician. Your own hospital\'s procedures always apply.'],
};
// generatore ripetibile: stesso seme, stessa partita
export function generatore(seme) { let a = 2166136261; for (const c of String(seme)) a = Math.imul(a ^ c.charCodeAt(0), 16777619); return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const mescola = (l, r) => { const o = [...l]; for (let i = o.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [o[i], o[j]] = [o[j], o[i]]; } return o; };
export function partita(scenario, seme, G = BASE) {
  const r = generatore(`${scenario}-${seme}`), per = {}, scelti = [];
  for (const x of mescola(G.lista(scenario), r)) (per[x.cat] ||= []).push(x);
  // libero = sorteggio senza equilibrio tra categorie (TSRM: con pochi imprevisti per categoria tornerebbero sempre gli stessi)
  if (G.libero) scelti.push(...Object.values(per).flat().map((x) => [r(), x]).sort((a, b) => a[0] - b[0]).slice(0, N).map((y) => y[1]));
  const code = Object.values(per); while (scelti.length < N && code.some((q) => q.length)) for (const q of code) if (q.length && scelti.length < N) scelti.push(q.shift());
  return mescola(scelti, r).map((x) => ({ x, opz: mescola(x.opz, r), m: r() < 0.5 ? 0 : 1 }));
}
// giusta 100 più fino a 50 per la velocità; accettabile 50; sbagliata o fuori tempo 0
export const punti = (v, restano) => (v === 1 ? 100 + Math.round(50 * Math.max(0, Math.min(1, restano / SECONDI))) : v ? 50 : 0);
// partita nuova: tra trecento semi a caso, quello con meno imprevisti già comparsi
export function semeFresco(s, visti = null, G = BASE) { visti ||= impVisti(G.visti); let a = '', m = 99; for (let i = 0; i < 300 && m; i++) { const k = nuovoSeme(), q = partita(s, k, G).filter((z) => visti.includes(z.x.id)).length; if (q < m) { m = q; a = k; } } return a; }
export function leggiSfida(id, G = BASE) { const m = /^([a-z]+)-([a-z0-9]{4,8})(?:-(\d{1,4}))?$/.exec(id || ''); return m && Object.hasOwn(G.scenari, m[1]) ? { scenario: m[1], seme: m[2], daBattere: m[3] ? Math.min(+m[3], N * 150) : null } : null; }
const nuovoSeme = () => Math.random().toString(36).slice(2, 8).padEnd(4, 'x');
let tic = null;
export function apriGioco(box, id, { esc }, G = BASE) {
  clearInterval(tic); const k = document.documentElement.lang === 'en' ? 1 : 0, T = (it, en) => (k ? en : it), SC = G.scenari, S = (s) => SC[s][k ? 'en' : 'it'];
  const migliore = (s, p) => { let v = 0; try { const o = JSON.parse(localStorage.getItem(G.record) || '{}'); v = o[s] || 0; if (p > v) { o[s] = p; localStorage.setItem(G.record, JSON.stringify(o)); } } catch {} return v; };
  const testa = (h, sotto) => `<p><a href="#/giochi">← ${T('Giochi e sfide', 'Games and challenges')}</a></p><section class="wl-testa"><div><h1>${h}</h1><p>${sotto}</p></div><span class="ig-gruppo" aria-hidden="true">${G.gruppo.map((c) => avatarDi(c, 0)).join('')}</span></section>`;
  const sfida = leggiSfida(id, G);
  const scelta = () => {
    window.scrollTo({ top: 0 });
    box.innerHTML = `<div class="ig no-tr">${testa(G.titolo[k], G.sotto[k])}
      <h2>${T('Dove sei di turno oggi?', 'Where are you on duty today?')}</h2><div class="ig-scen">${Object.keys(SC).map((s) => { const b = migliore(s, 0); return `<button type="button" data-s="${s}"><span class="ig-ico" aria-hidden="true">${SC[s].ico}</span><b>${S(s)}</b><span>${T(SC[s].dit, SC[s].den)}</span><small>${b ? `${T('Il tuo record:', 'Your best:')} ${b}` : T('Mai giocato', 'Never played')}</small></button>`; }).join('')}</div>
      <div class="ig-cond"></div><p class="muted small">${G.avviso[k]}</p></div>`;
    tastoCondividi(box.querySelector('.ig-cond'), G.rotta);
    box.querySelectorAll('[data-s]').forEach((b) => { b.onclick = () => gioca(b.dataset.s, semeFresco(b.dataset.s, null, G), null); });
  };
  const invito = () => {
    box.innerHTML = `<div class="ig no-tr">${testa(T('Sei stato sfidato!', 'You have been challenged!'), `${G.nome[k] ? `${G.nome[k]} · ` : ''}${SC[sfida.scenario].ico} ${S(sfida.scenario)}${sfida.daBattere != null ? ` · ${T('da battere:', 'to beat:')} ${sfida.daBattere} ${T('punti', 'points')}` : ''}`)}
      <p>${T('Giocherai gli stessi otto imprevisti di chi ti ha sfidato, nello stesso ordine. Hai 45 secondi per ognuno.', 'You will play the same eight events as your challenger, in the same order. You have 45 seconds for each.')}</p><p><button type="button" class="primary ig-via">▶ ${T('Accetta la sfida', 'Accept the challenge')}</button></p></div>`;
    box.querySelector('.ig-via').onclick = () => gioca(sfida.scenario, sfida.seme, sfida.daBattere);
  };
  const gioca = (s, seme, daBattere) => {
    const P = partita(s, seme, G), esiti = []; let i = 0, tot = 0;
    const turno = () => {
      segnaVisto(P[i].x.id, G.visti, G.ricorda); const { x, opz } = P[i], m = x.fig ?? figuraDi(x.id, P[i].m), fine = Date.now() + SECONDI * 1000; let dato = false;
      const voce = testoDi(x, k); box.innerHTML = `<div class="ig ig-turno no-tr cat-${x.cat}"><div class="imp-fx" aria-hidden="true">${effetto(x.fx)}</div><header class="ig-barra"><span>${SC[s].ico} ${S(s)}</span><b>${i + 1}/${N}</b><b class="ig-tot">${tot} ${T('punti', 'points')}</b></header><div class="ig-tempo" role="timer" aria-label="${T('Tempo rimasto', 'Time left')}"><i></i><span>${SECONDI}</span></div>
        <section class="ig-carta"><div class="imp-chi">${avatarDi(x.chi, m)}<small>${nomeDi(x.chi, m, k)}</small></div><div class="imp-corpo"><h2 tabindex="-1">${esc(x.titolo[k])}</h2><p class="imp-voce">${esc(voce)}</p><div class="imp-opz">${opz.map((o, j) => `<button type="button" data-i="${j}">${esc(o[1 + k])}</button>`).join('')}</div><div class="imp-esito" role="status"></div></div></section></div>`;
      suonaImprevisto(x); parla(voce, m, x.chi || 'tsrm', 900); tastoAudio(box.querySelector('.ig-barra')); let sec = 99;
      window.scrollTo({ top: 0 }); box.querySelector('h2').focus({ preventScroll: true });
      const chiudi = (j) => {
        if (dato) return; dato = true; clearInterval(tic); const o = j == null ? null : opz[j], buona = opz.find((q) => q[0] === 1), pt = o ? punti(o[0], (fine - Date.now()) / 1000) : 0;
        zitto(); suonaRisposta(o ? o[0] : 0); tot += pt; esiti.push({ x, v: o ? o[0] : 0, pt }); box.querySelector('.ig-tot').textContent = `${tot} ${T('punti', 'points')}`;
        box.querySelectorAll('.imp-opz button').forEach((b, q) => { b.disabled = true; b.classList.toggle('giusta', opz[q][0] === 1); b.classList.toggle('scelta', q === j); b.classList.toggle('no', q === j && opz[q][0] === 0); });
        box.querySelector('.imp-esito').innerHTML = `<p class="${o?.[0] === 1 ? 'ok' : o?.[0] ? 'mezza' : 'ko'}"><b>${!o ? T('⏱ Tempo scaduto', '⏱ Time is up') : o[0] === 1 ? T('✓ Ben gestito', '✓ Well handled') : o[0] ? T('◐ Accettabile', '◐ Acceptable') : T('✗ Non così', '✗ Not like this')} · +${pt}</b></p>${o ? `<p>${esc(o[3 + k])}</p>` : ''}${o === buona ? '' : `<p><b>${T('La scelta migliore:', 'The best choice:')}</b> ${esc(buona[1 + k])}. ${esc(buona[3 + k])}</p>`}<p class="imp-rif"><b>${T('Riferimenti:', 'References:')}</b> ${G.rif(x).map(esc).join(' ')}</p><p class="imp-piede"><button type="button" class="primary ig-avanti">${i + 1 < N ? T('Avanti →', 'Next →') : T('Vedi il risultato', 'See the result')}</button></p>`;
        const a = box.querySelector('.ig-avanti'); a.onclick = () => { i++; if (i < N) turno(); else finale(); }; a.focus({ preventScroll: true }); a.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
      };
      box.querySelectorAll('.imp-opz button').forEach((b) => { b.onclick = () => chiudi(+b.dataset.i); });
      clearInterval(tic); tic = setInterval(() => {
        const t = box.querySelector('.ig-tempo'); if (!t || !t.isConnected || location.hash.split('/')[2] !== G.rotta) { clearInterval(tic); zitto(); return; }
        const r = Math.max(0, (fine - Date.now()) / 1000); t.querySelector('span').textContent = Math.ceil(r); t.querySelector('i').style.width = `${100 * r / SECONDI}%`; t.classList.toggle('poco', r < 10); if (r < 10 && Math.ceil(r) < sec) { sec = Math.ceil(r); suona('tic'); } if (r <= 0) chiudi(null);
      }, 200);
    };
    const finale = () => {
      suona('fine');
      const prima = migliore(s, tot), bene = esiti.filter((e) => e.v === 1).length, codice = `${s}-${seme}-${tot}`, link = linkGioco(G.rotta, 'sfida', codice);
      const testo = T(`Ho gestito ${bene} imprevisti su ${N} in ${S(s)}${G.nome[k] ? ` (${G.nome[k]})` : ''} e ho fatto ${tot} punti su Quiz Radiologia. Ce la fai a battermi? Gli imprevisti sono gli stessi: `, `I handled ${bene} of ${N} unexpected events in the ${S(s)} scenario${G.nome[k] ? ` (${G.nome[k]})` : ''} and scored ${tot} points on Quiz Radiologia. Can you beat me? Same events for you: `);
      // da ripassare: per ogni imprevisto non risolto bene la scelta migliore, il perché e i riferimenti
      const male = G.ripassa ? esiti.filter((e) => e.v !== 1) : [], ripasso = male.length ? `<details class="tu-ripassa" open><summary><b>${T('Da ripassare', 'To review')} (${male.length})</b></summary>${male.map(({ x }) => { const b = x.opz.find((o) => o[0] === 1); return `<p><b>${esc(x.titolo[k])}</b><br>${esc(b[1 + k])}. ${esc(b[3 + k])}<br><small class="muted">${G.rif(x).map(esc).join(' ')}</small></p>`; }).join('')}</details>` : '';
      const grado = bene >= 7 ? T('Nervi d\'acciaio', 'Nerves of steel') : bene >= 5 ? T('Turno sotto controllo', 'Shift under control') : bene >= 3 ? T('Giornata difficile', 'Rough day') : T('Serve un caffè', 'Coffee needed');
      box.innerHTML = `<div class="ig no-tr">${testa(grado, `${SC[s].ico} ${S(s)} · ${bene}/${N} ${T('gestiti bene', 'well handled')}`)}
        <p class="ig-punti"><b>${tot}</b> ${T('punti', 'points')}${tot > prima ? ` · 🏅 ${T('nuovo record', 'new best')}` : ` · ${T('record', 'best')} ${prima}`}</p>
        ${daBattere != null ? `<p class="ig-duello ${tot > daBattere ? 'ok' : tot === daBattere ? 'mezza' : 'ko'}"><b>${tot > daBattere ? T('🏆 Hai vinto la sfida!', '🏆 You won the challenge!') : tot === daBattere ? T('🤝 Pareggio!', '🤝 A draw!') : T('Sfida persa: chiedi la rivincita', 'Challenge lost: ask for a rematch')}</b> ${tot} – ${daBattere}</p>` : ''}
        <div class="ig-azioni"><button type="button" class="primary" data-sfida>⚔️ ${T('Sfida un collega', 'Challenge a colleague')}</button><button type="button" class="ghost" data-ancora>${T('Altri imprevisti', 'More events')}</button><button type="button" class="ghost" data-scen>${T('Cambia scenario', 'Change scenario')}</button></div><p class="ig-msg" role="status"></p><div class="ig-cond"></div>
        <h2>${T('Com\'è andata', 'How it went')}</h2><ul class="imp-riepilogo">${esiti.map((e) => `<li class="${e.v === 1 ? 'ok' : e.v ? 'mezza' : 'ko'}"><span>${e.v === 1 ? '✓' : e.v ? '◐' : '✗'} +${e.pt}</span> <b>${esc(e.x.titolo[k])}</b></li>`).join('')}</ul>${ripasso}</div>`;
      window.scrollTo({ top: 0 }); tastoCondividi(box.querySelector('.ig-cond'), G.rotta, { sfida: codice, testo });
      box.querySelector('[data-sfida]').onclick = async () => {
        if (navigator.share && matchMedia('(pointer:coarse)').matches) { try { await navigator.share({ text: testo, url: link }); return; } catch (e) { if (e.name === 'AbortError') return; } }
        let ok = true; try { await navigator.clipboard.writeText(testo + link); } catch { ok = false; }
        const m = box.querySelector('.ig-msg'); m.textContent = ok ? T('✓ Testo e link copiati: incollali dove vuoi.', '✓ Text and link copied: paste them wherever you like.') : link;
      };
      box.querySelector('[data-ancora]').onclick = () => gioca(s, semeFresco(s, null, G), null); box.querySelector('[data-scen]').onclick = scelta;
    };
    turno();
  };
  if (sfida) invito(); else scelta();
}
