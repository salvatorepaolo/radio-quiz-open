// Sfida a stagioni (20/12/2026, richiesta dell'utente): i casi che escono ogni settimana sui social e in homepage, a
// scelta multipla per tutti, con una classifica pubblica per chi lo sceglie (nickname, mai nome o email) e la classifica
// delle università sugli stessi casi. Pagina pubblica #/stagione, anche senza accesso (link da condividere nei gruppi).
let A = null;
export function collega(ponte) { A = ponte; }
const lingua = () => (document.documentElement.lang === 'en' ? 'en' : 'it');
const giorno = (s) => { try { return new Intl.DateTimeFormat(lingua() === 'en' ? 'en-GB' : 'it-IT', { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'UTC' }).format(new Date(s + 'T12:00:00Z')); } catch { return s; } };
const medaglia = (p) => (p === 1 ? ' 🥇' : p === 2 ? ' 🥈' : p === 3 ? ' 🥉' : '');
const NICK = /^[\p{L}\p{N}._-]{3,20}$/u;

export async function apri() {
  const box = A.$('#stagione-corpo'); box.innerHTML = '<p class="muted">Carico la sfida…</p>';
  let d, mia = null;
  try { d = await A.getJSON('/api/stagione'); } catch (e) { box.innerHTML = `<p class="avviso">Sfida non disponibile: ${A.esc(e.message)}</p>`; return; }
  const s = d.stagione;
  if (!s) { box.innerHTML = '<section class="sf-scheda"><h2>❄️ Sfida</h2><p>Nessuna sfida in corso al momento. Torna presto!</p></section>'; return; }
  const io = A.UTENTE && !A.ADMIN ? A.UTENTE : null;
  if (io) { try { mia = await A.getJSON('/api/io/stagione'); } catch {} }
  const titolo = lingua() === 'en' && s.titolo_en ? s.titolo_en : s.titolo, fatti = mia?.fatti || {};
  const casi = d.usciti.map((c) => {
    const p = fatti[c.id];
    return `<li class="st-caso${p != null ? ' fatto' : ''}"><span class="st-data">${A.esc(giorno(c.da))}</span>
      <span class="st-tit"><b>${A.esc(c.modalita)}</b> ${A.esc(c.titolo)}</span>
      ${p != null ? `<span class="st-esito">✓ ${p}%</span>` : `<a class="btn ${s.inCorso ? 'primary' : 'ghost'} piccolo" href="#/caso/${encodeURIComponent(c.id)}">${s.inCorso ? 'Rispondi' : 'Apri'}</a>`}</li>`;
  }).join('');
  const prox = d.prossimi.length ? `<p class="muted small">${d.prossimi.length === 1 ? 'Ancora 1 caso' : `Ancora ${d.prossimi.length} casi`}: il prossimo esce ${A.esc(giorno(d.prossimi[0]))}.</p>` : '';
  const riga = (x) => `<tr class="${mia && mia.nickname && x.nickname === mia.nickname && mia.classificaSfida ? 'io' : ''}"><td>${x.pos}${medaglia(x.pos)}</td><td>${A.esc(x.nickname)}</td><td class="n">${x.casi}</td><td class="n">${x.media}%</td><td class="n"><b>${x.punti}</b></td></tr>`;
  const tab = d.classifica.length ? `<div class="tab-scorre"><table class="tab-classifica"><thead><tr><th>#</th><th>Nickname</th><th class="n">Casi</th><th class="n">Media</th><th class="n">Punti</th></tr></thead><tbody>${d.classifica.map(riga).join('')}</tbody></table></div>`
    : '<p class="muted">Ancora nessuno in classifica: rispondi al primo caso e scegli il tuo nickname!</p>';
  const atenei = d.atenei?.length ? `<section class="sf-scheda"><h2>🎓 Università</h2><p class="muted small">Sugli stessi casi, solo chi ha scelto la sua università nel profilo; un'università compare con almeno 3 persone.</p>
    <div class="tab-scorre"><table class="tab-classifica"><thead><tr><th>#</th><th>Università</th><th class="n">Persone</th><th class="n">Media</th><th class="n">Punti</th></tr></thead><tbody>
    ${d.atenei.map((x) => `<tr><td>${x.pos}${medaglia(x.pos)}</td><td>${A.esc(x.ateneo)}</td><td class="n">${x.partecipanti}</td><td class="n">${x.media}%</td><td class="n">${x.punti}</td></tr>`).join('')}</tbody></table></div></section>` : '';
  let tu;
  if (!io) tu = `<p>Entra o iscriviti gratis, scegli un nickname e rispondi ai casi: ogni caso vale fino a 1 punto.</p><p class="riga"><a class="btn primary" href="#/iscriviti">Iscriviti gratis</a> <a class="btn ghost" href="#" data-st="entra">🔑 Entra</a></p>`;
  else {
    const stato = mia?.casi ? `<p class="st-mia"><b>${mia.punti}</b> punti · ${mia.casi} ${mia.casi === 1 ? 'caso' : 'casi'} su ${d.usciti.length}${mia.posizione ? ` · <b>${mia.posizione}° posto</b>` : ` · ${mia.rango}° su ${mia.giocatori} (non compari in classifica)`}</p>` : '<p>Non hai ancora risposto a nessun caso della sfida: comincia dal primo qui sopra.</p>';
    tu = `${stato}
      <div class="st-nick"><label class="campo">Il tuo nickname <input data-st="nick" maxlength="20" autocomplete="nickname" value="${A.esc(mia?.nickname || io.nickname || '')}" placeholder="es. Lettrice.TC"></label>
      <label class="check"><input type="checkbox" data-st="ok"${(mia?.classificaSfida ?? io.classificaSfida) ? ' checked' : ''}> Compaio con il nickname nella classifica pubblica (mai nome ed email)</label>
      <p class="riga"><button type="button" class="primary" data-st="salva">Salva</button> <span class="stato small" data-st="msg" role="status"></span></p>
      <p class="muted small">Da 3 a 20 caratteri: lettere, numeri, punto, trattino o trattino basso, senza spazi. Lo cambi quando vuoi, anche dal profilo.</p></div>`;
  }
  const link = `${location.origin}/?da=sfida#/stagione`;
  const testoCond = () => (lingua() === 'en' ? (mia?.posizione ? `I am number ${mia.posizione} in “${titolo}” on Radiology Quiz: real imaging cases every week, free. Can you beat me?`
    : `Join me in “${titolo}” on Radiology Quiz: real imaging cases every week, free, with a leaderboard.`) : mia?.posizione ? `Sono ${mia.posizione}° in «${titolo}» su Quiz Radiologia: un caso reale di diagnostica per immagini a settimana, gratis. Mi superi?`
    : `Partecipa con me a «${titolo}» su Quiz Radiologia: un caso reale di diagnostica per immagini a settimana, gratis, con classifica.`);
  box.innerHTML = `<section class="sf-scheda st-testa"><h2>❄️ ${A.esc(titolo)}</h2>
      <p class="st-periodo">${A.esc(giorno(s.dal))} – ${A.esc(giorno(s.al))}${s.inCorso ? '' : ' · <b>conclusa</b>'}</p>
      <p>Ogni settimana un caso nuovo, lo stesso che esce sui social e in homepage. Si risponde <b>a scelta multipla</b> e conta la <b>prima risposta</b>: un caso perfetto vale 1 punto. Se arrivi tardi recuperi i casi già usciti, fino a ${A.esc(giorno(s.al))}.</p></section>
    <section class="sf-scheda"><h2>I casi</h2><ol class="st-casi">${casi || '<li class="muted">Il primo caso esce a breve.</li>'}</ol>${prox}</section>
    <section class="sf-scheda"><h2>La tua sfida</h2>${tu}</section>
    <section class="sf-scheda"><h2>🏆 Classifica</h2><p class="muted small">${d.giocatori} ${d.giocatori === 1 ? 'persona ha' : 'persone hanno'} giocato; in classifica ${d.partecipanti}, chi l'ha scelto, con il nickname.</p>${tab}
      <div class="sf-condividi"><p><b>Sfida i colleghi</b>: manda il link nel gruppo del corso.</p><p class="riga">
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
