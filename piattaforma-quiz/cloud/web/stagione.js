// Sfida a stagioni (20/12/2026, richiesta dell'utente): i casi che escono ogni settimana sui social e in homepage, a
// scelta multipla per tutti, con una classifica pubblica per chi lo sceglie (nickname, mai nome o email) e la classifica
// delle università sugli stessi casi. Pagina pubblica #/stagione, anche senza accesso (link da condividere nei gruppi).
let A = null;
export function collega(ponte) { A = ponte; }
const lingua = () => (document.documentElement.lang === 'en' ? 'en' : 'it');
const giorno = (s) => { try { return new Intl.DateTimeFormat(lingua() === 'en' ? 'en-GB' : 'it-IT', { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'UTC' }).format(new Date(s + 'T12:00:00Z')); } catch { return s; } };
const medaglia = (p) => (p === 1 ? ' 🥇' : p === 2 ? ' 🥈' : p === 3 ? ' 🥉' : '');
const NICK = /^[\p{L}\p{N}._-]{3,20}$/u;
// 25/12/2026: immagini dei casi della sfida, lontane dal reperto (miniature_sfida.py; solo archivi CC BY). Un caso senza immagine ha il disegno
const FOTO = new Set(['118', '064', '028', '060', '193', '134', '005', '022', '133', '098', '096', '158'].map((n) => `caso-tcia-${n}`));
const foto = (id) => (id === 'caso-tcia-002' ? 'img/primi/caso-tcia-002.webp' : FOTO.has(id) ? `img/sfida/${id}.webp` : '');
const giorniA = (s) => { const oggi = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Rome' }).format(new Date()); return Math.round((Date.parse(s + 'T12:00:00Z') - Date.parse(oggi + 'T12:00:00Z')) / 864e5); };
const figInverno = () => `<svg class="nv-sfondo" viewBox="0 0 1000 300" preserveAspectRatio="xMidYMax slice" aria-hidden="true"><circle cx="850" cy="62" r="30" fill="#fdf6d8"/><circle cx="838" cy="54" r="30" fill="#1b3c69"/>
  <path d="M360 300 560 132l84 78 116-122 142 138 48-42 50 40v76z" fill="#5f90c2"/><path d="m560 132 36 33-24 12-22-14-28 5zM760 88l50 49-28 14-24-18-34 14-14-10z" fill="#fff"/><path d="M0 300c190-44 400-12 580-36s300 6 420-18v54z" fill="#f4f9ff"/>
  <g fill="#1d4a4c"><path d="m676 270 20-52 20 52zM681 246l15-40 15 40zM916 262l26-66 26 66zM922 230l20-52 20 52zM640 272l13-34 13 34z"/></g><g fill="#fff" class="nv-fiocchi"><circle cx="620" cy="60" r="3.5"/><circle cx="690" cy="34" r="2.6"/><circle cx="720" cy="150" r="3"/><circle cx="960" cy="120" r="3"/><circle cx="900" cy="150" r="2.6"/><circle cx="560" cy="96" r="2.6"/><circle cx="800" cy="26" r="3"/></g></svg>`;

export async function apri() {
  const box = A.$('#stagione-corpo'); box.innerHTML = '<p class="muted">Carico la sfida…</p>';
  let d, mia = null;
  try { d = await A.getJSON('/api/stagione'); } catch (e) { box.innerHTML = `<p class="avviso">Sfida non disponibile: ${A.esc(e.message)}</p>`; return; }
  const s = d.stagione;
  if (!s) { box.innerHTML = '<section class="sf-scheda"><h2>❄️ Sfida</h2><p>Nessuna sfida in corso al momento. Torna presto!</p></section>'; return; }
  const io = A.UTENTE && !A.ADMIN ? A.UTENTE : null;
  if (io) { try { mia = await A.getJSON('/api/io/stagione'); } catch {} }
  const titolo = lingua() === 'en' && s.titolo_en ? s.titolo_en : s.titolo, fatti = mia?.fatti || {};
  const fine = giorniA(s.al), casi = d.usciti.map((c) => {
    const p = fatti[c.id], f = foto(c.id), va = `#/caso/${encodeURIComponent(c.id)}`;
    return `<li class="st-caso nv-caso${p != null ? ' fatto' : ''}"><a class="nv-foto" href="${va}" tabindex="-1" aria-hidden="true">${f ? `<img src="${f}" alt="" width="512" height="320" loading="lazy" decoding="async">` : '<span>🩻</span>'}<i>${A.esc(c.modalita)}</i></a>
      <div class="nv-corpo"><span class="st-data">${A.esc(giorno(c.da))}</span><b class="st-tit">${A.esc(c.titolo)}</b>
      ${p != null ? `<span class="nv-piede"><span class="st-esito">✓ ${p}%</span> <a href="${va}">Rivedi</a></span>` : `<a class="btn ${s.inCorso ? 'primary' : 'ghost'}" href="${va}">${s.inCorso ? 'Rispondi' : 'Apri'}</a>`}</div></li>`;
  }).join('');
  const mancano = d.prossimi.length ? giorniA(d.prossimi[0]) : 0;
  const prox = d.prossimi.length ? `<li class="nv-caso nv-dopo"><span class="nv-pacco" aria-hidden="true">🎁</span><div class="nv-corpo"><b>${d.prossimi[1] === d.prossimi[0] ? 'Prossimi casi' : 'Prossimo caso'}</b><span class="nv-quando">${A.esc(giorno(d.prossimi[0]))}</span>${mancano > 0 ? `<small>${mancano === 1 ? 'manca 1 giorno' : `mancano ${mancano} giorni`}</small>` : ''}</div></li>` : '';
  // il cammino della sfida: un segno per ogni caso (risolto, da fare, prossimo, più avanti)
  const passi = [...d.usciti.map((c, k) => { const p = fatti[c.id]; return `<li class="${p != null ? 'fatto' : 'uscito'}"><a href="#/caso/${encodeURIComponent(c.id)}" aria-label="${A.esc(c.titolo)}">${p != null ? '✓' : k + 1}</a><small>${A.esc(giorno(c.da).replace(/^\S+\s/, ''))}</small></li>`; }),
    ...d.prossimi.map((x, k) => `<li class="${x === d.prossimi[0] ? 'prossimo' : ''}"><span>${d.usciti.length + k + 1}</span><small>${A.esc(giorno(x).replace(/^\S+\s/, ''))}</small></li>`)].join('');
  const riga = (x) => `<tr class="${mia && mia.nickname && x.nickname === mia.nickname && mia.classificaSfida ? 'io' : ''}"><td>${x.pos}${medaglia(x.pos)}</td><td>${A.esc(x.nickname)}</td><td class="n">${x.casi}</td><td class="n">${x.media}%</td><td class="n"><b>${x.punti}</b></td></tr>`;
  const tab = d.classifica.length ? `<div class="tab-scorre"><table class="tab-classifica"><thead><tr><th>#</th><th>Nickname</th><th class="n">Casi</th><th class="n">Media</th><th class="n">Punti</th></tr></thead><tbody>${d.classifica.map(riga).join('')}</tbody></table></div>`
    : `<div class="cf-vuoto"><div class="nv-podio" aria-hidden="true"><i>2</i><i>1</i><i>3</i></div><p>Ancora nessuno in classifica: rispondi al primo caso e scegli il tuo nickname!</p></div>`;
  const atenei = d.atenei?.length ? `<section class="sf-scheda"><h2>🎓 Università</h2><p class="muted small">Sugli stessi casi, solo chi ha scelto la sua università nel profilo; un'università compare con almeno 3 persone.</p>
    <div class="tab-scorre"><table class="tab-classifica"><thead><tr><th>#</th><th>Università</th><th class="n">Persone</th><th class="n">Media</th><th class="n">Punti</th></tr></thead><tbody>
    ${d.atenei.map((x) => `<tr><td>${x.pos}${medaglia(x.pos)}</td><td>${A.esc(x.ateneo)}</td><td class="n">${x.partecipanti}</td><td class="n">${x.media}%</td><td class="n">${x.punti}</td></tr>`).join('')}</tbody></table></div></section>` : '';
  let tu;
  if (A.ADMIN) tu = '<p>Con l\'accesso da amministratore non si gareggia: per partecipare serve un account personale.</p>';
  else if (!io) tu = `<p>Entra o iscriviti gratis, scegli un nickname e rispondi ai casi: ogni caso vale fino a 1 punto.</p><p class="riga"><a class="btn primary" href="#/iscriviti">Iscriviti gratis</a> <a class="btn ghost" href="#" data-st="entra">🔑 Entra</a></p>`;
  else {
    const stato = mia?.casi ? `<p class="st-mia"><b>${mia.punti}</b> punti · ${mia.casi} ${mia.casi === 1 ? 'caso' : 'casi'} su ${d.usciti.length}${mia.posizione ? ` · <b>${mia.posizione}° posto</b>` : ` · ${mia.rango}° su ${mia.giocatori} (non compari in classifica)`}</p>` : '<p>Non hai ancora risposto a nessun caso della sfida: comincia dal primo qui sopra.</p>';
    tu = `${stato}
      <div class="st-nick"><label class="campo">Il tuo nickname <input data-st="nick" maxlength="20" autocomplete="nickname" value="${A.esc(mia?.nickname || io.nickname || '')}" placeholder="es. Lettrice.TC"></label>
      <label class="check"><input type="checkbox" data-st="ok"${(mia?.classificaSfida ?? io.classificaSfida) ? ' checked' : ''}> Compaio con il nickname nella classifica pubblica (mai nome ed email)</label>
      <p class="riga"><button type="button" class="primary" data-st="salva">Salva</button> <span class="stato small" data-st="msg" role="status"></span></p>
      <p class="muted small">Da 3 a 20 caratteri: lettere, numeri, punto, trattino o trattino basso, senza spazi. Lo cambi quando vuoi, anche dal profilo.</p></div>`;
  }
  const link = `${location.origin}/?da=sfida#/stagione`;
  const testoCond = () => (lingua() === 'en' ? (mia?.posizione ? `I am number ${mia.posizione} in “${titolo}” on Radiology Quiz: two real imaging cases every week, free. Can you beat me?`
    : `Join me in “${titolo}” on Radiology Quiz: two real imaging cases every week, free, with a leaderboard.`) : mia?.posizione ? `Sono ${mia.posizione}° in «${titolo}» su Quiz Radiologia: due casi reali di diagnostica per immagini a settimana, gratis. Mi superi?`
    : `Partecipa con me a «${titolo}» su Quiz Radiologia: due casi reali di diagnostica per immagini a settimana, gratis, con classifica.`);
  box.innerHTML = `<header class="nv-testa">${figInverno()}<div><h1>❄️ ${A.esc(titolo)}</h1>
      <p class="nv-periodo">${A.esc(giorno(s.dal))} – ${A.esc(giorno(s.al))}</p>
      <p>Ogni settimana due casi nuovi, gli stessi che escono sui social e in homepage.</p>
      <ul class="es-regole"><li><b>${d.usciti.length}</b> <span>casi usciti</span></li><li><b>${d.prossimi.length}</b> <span>in arrivo</span></li>${s.inCorso && fine >= 0 ? `<li><b>${fine}</b> <span>${fine === 1 ? 'giorno alla fine' : 'giorni alla fine'}</span></li>` : '<li><b>conclusa</b></li>'}</ul></div></header>
    <ol class="nv-cammino" aria-label="Il calendario della sfida">${passi}</ol>
    <ol class="cf-passi"><li><span class="cf-n" aria-hidden="true">✅</span><div><b>Scelta multipla</b><small>Le stesse domande per tutti.</small></div></li>
      <li><span class="cf-n" aria-hidden="true">1️⃣</span><div><b>Conta la prima risposta</b><small>Un caso perfetto vale 1 punto.</small></div></li>
      <li><span class="cf-n" aria-hidden="true">⏳</span><div><b>Arrivi tardi?</b><small>Recuperi tutti i casi già usciti, fino all'ultimo giorno.</small></div></li></ol>
    <h2 class="nv-tit">I casi</h2><ol class="st-casi nv-casi">${casi || '<li class="muted">Il primo caso esce a breve.</li>'}${prox}</ol>
    <div class="cf-due">
    <section class="sf-scheda"><h2>⛷️ La tua sfida</h2>${tu}</section>
    <section class="sf-scheda"><h2>🏆 Classifica</h2><p class="muted small">${d.giocatori} ${d.giocatori === 1 ? 'persona ha' : 'persone hanno'} giocato; in classifica ${d.partecipanti}, chi l'ha scelto, con il nickname.</p>${tab}</section></div>
    <section class="sf-scheda nv-condividi"><div class="sf-condividi"><p><b>Sfida i colleghi</b>: manda il link nel gruppo del corso.</p><p class="riga">
        <a class="btn wa" data-cl="wa" target="_blank" rel="noopener">💬 WhatsApp</a> <a class="btn ghost" data-cl="tg" target="_blank" rel="noopener">Telegram</a>
        <button type="button" class="ghost" data-cl="copia">🔗 Copia testo e link</button>${navigator.share ? ' <button type="button" class="ghost" data-cl="altro">📤 Altro…</button>' : ''}</p><p class="stato small" data-cl="msg" role="status"></p></div></section>
    ${atenei}
    <p class="muted small st-nota">Strumento didattico, non è un dispositivo medico. I casi vengono da archivi pubblici, anonimi.</p>`;
  const q = (k) => box.querySelector(`[data-st="${k}"]`);
  if (q('entra')) q('entra').onclick = (e) => { e.preventDefault(); A.mostraAccesso?.(); };
  if (q('salva')) q('salva').onclick = async () => {
    const nickname = q('nick').value.trim(), ok = q('ok').checked, msg = q('msg');
    if (nickname && !NICK.test(nickname)) { msg.textContent = 'Il nickname deve avere da 3 a 20 caratteri: lettere, numeri, punto, trattino o trattino basso, senza spazi.'; return; }
    if (ok && !nickname) { msg.textContent = 'Per comparire in classifica scegli un nickname.'; return; }
    try {
      await A.postJSON('/api/io/profilo', { nickname, classificaSfida: ok });
      Object.assign(A.UTENTE || {}, { nickname, classificaSfida: ok });
      msg.textContent = 'Salvato ✓'; setTimeout(() => apri(), 700);
    } catch (e) { if (!(e instanceof A.NonAutorizzato)) msg.textContent = e.message; }
  };
  const t = testoCond(), u = encodeURIComponent(link);
  box.querySelector('[data-cl="wa"]').href = `https://wa.me/?text=${encodeURIComponent(`${t} ${link}`)}`;
  box.querySelector('[data-cl="tg"]').href = `https://t.me/share/url?url=${u}&text=${encodeURIComponent(t)}`;
  box.querySelector('[data-cl="copia"]').onclick = async () => { let ok = false; try { await navigator.clipboard.writeText(`${t} ${link}`); ok = true; } catch {} box.querySelector('[data-cl="msg"]').textContent = ok ? 'Testo e link copiati: incollali nel gruppo.' : link; };
  const al = box.querySelector('[data-cl="altro"]'); if (al) al.onclick = () => navigator.share({ title: 'Quiz Radiologia', text: t, url: link }).catch(() => {});
}
