// Sfide tra amici (22/11/2026): chi è iscritto sceglie da 3 a 10 casi, li condivide con un link (radio-quiz.it/s/<codice>)
// e chi lo apre gioca gli stessi casi. Correzioni alla fine (come l'esame simulato), classifica solo per chi la sceglie,
// con il nome che sceglie. Le regole stanno sul server (api/logica.mjs, punteggiSfida); qui le pagine.
// Si carica solo quando serve (app.js, caricaSfide). Niente import './app.js': i nomi dell'app arrivano dal ponte.
let A = null;
export const collega = (p) => { A = p; };
const MIN = 3, MAX = 10;
// esame preparato dal docente (6/12/2026): una sfida con «esame: { minuti }», da 5 a 40 casi, apertura e chiusura a date
const ES_MIN = 5, ES_MAX = 40;
const daOra16 = (o16) => Date.parse(String(o16).replace(' ', 'T') + ':00Z');
const ora16 = () => new Date().toISOString().slice(0, 16).replace('T', ' ');
const mmss = (s) => { s = Math.max(0, Math.round(s)); const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), x = s % 60; return h ? `${h}:${String(m).padStart(2, '0')}:${String(x).padStart(2, '0')}` : `${m}:${String(x).padStart(2, '0')}`; };
const corpo = () => A.$('#sfida-corpo');
const dataOra = (o16) => { const d = new Date(String(o16).replace(' ', 'T') + ':00Z'); return isNaN(d) ? '' : d.toLocaleString(document.documentElement.lang === 'en' ? 'en-GB' : 'it-IT', { weekday: 'short', day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' }); };
// «chiude tra 5 ore e 20 minuti», «chiude tra 3 giorni»
function traQuanto(o16) {
  const ms = new Date(String(o16).replace(' ', 'T') + ':00Z') - Date.now(); if (!(ms > 0)) return 'chiusa';
  const min = Math.round(ms / 60000), g = Math.floor(min / 1440), h = Math.floor((min % 1440) / 60), m = min % 60;
  if (g >= 2) return `chiude tra ${g} giorni`;
  if (g === 1) return `chiude tra 1 giorno${h ? ` e ${h} ${h === 1 ? 'ora' : 'ore'}` : ''}`;
  if (h) return `chiude tra ${h} ${h === 1 ? 'ora' : 'ore'}${m ? ` e ${m} min` : ''}`;
  return `chiude tra ${Math.max(1, m)} min`;
}
const leggiLocale = (k) => { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } };
const scriviLocale = (k, v) => { try { if (v == null) localStorage.removeItem(k); else localStorage.setItem(k, JSON.stringify(v)); } catch {} };

// ---------------------------------------------------------------- condivisione
// i social non permettono di taggare dal sito: si condivide il link e gli amici li tagga chi pubblica
function testoPost(titolo, n, fine, mio) {
  // sfida nata da un caso appena risolto: il punteggio di chi la lancia (mai la diagnosi)
  if (Number.isFinite(mio)) return mio >= 50 ? `🏁 Ti sfido su Quiz Radiologia: ho risolto «${titolo}» con il ${mio}%. Fai meglio di me? Hai tempo fino a ${dataOra(fine)}.\n@ @ @` : `🏁 Questo caso su Quiz Radiologia mi ha messo in difficoltà (${mio}%): «${titolo}». Tu come te la cavi? Hai tempo fino a ${dataOra(fine)}.\n@ @ @`;
  return `🏁 Ti sfido su Quiz Radiologia: «${titolo}», ${n} ${n === 1 ? 'caso' : 'casi'} di diagnostica per immagini. Hai tempo fino a ${dataOra(fine)}: chi legge meglio?\n@ @ @`;
}
function htmlCondividi(link, titolo, n, fine, mio) {
  return `<div class="sf-condividi">
    <ol class="sf-passi"><li>Scrivi il post: sostituisci le <b>@</b> con gli amici da sfidare (sui social, scrivendo @ e il nome compaiono i tuoi contatti).</li>
      <li>Scegli dove pubblicarlo: il link della sfida è già aggiunto.</li></ol>
    <label>Testo del post <textarea id="sf-testo" rows="4">${A.esc(testoPost(titolo, n, fine, mio))}</textarea></label>
    <div class="sf-social">
      ${navigator.share ? '<button type="button" class="primary" id="sf-condividi">📤 Condividi…</button>' : ''}
      <a class="btn ghost" target="_blank" rel="noopener" data-sf="wa">WhatsApp</a>
      <a class="btn ghost" target="_blank" rel="noopener" data-sf="x">X</a>
      <a class="btn ghost" target="_blank" rel="noopener" data-sf="li" title="LinkedIn apre il post con il link: incolla il testo (è già copiato)">LinkedIn</a>
      <a class="btn ghost" target="_blank" rel="noopener" data-sf="fb" title="Facebook apre il post con il link: incolla il testo (è già copiato)">Facebook</a>
      <a class="btn ghost" data-sf="mail">Email</a>
      <button type="button" class="ghost" id="sf-copia-tutto">Copia testo e link</button>
    </div>
    <div class="sf-link"><input id="sf-link" readonly value="${A.esc(link)}" aria-label="Link della sfida"><button type="button" class="ghost" id="sf-copia">Copia il link</button></div>
    <p class="muted small">Il sito non pubblica nulla per te e non conosce i contatti dei tuoi amici: i tag li metti tu nel post o nella storia (Instagram: copia testo e link e incollali nella storia). LinkedIn e Facebook non accettano un testo già scritto: lo copiamo noi, tu lo incolli.</p>
  </div>`;
}
function attivaCondividi(link, titolo) {
  const testo = () => (A.$('#sf-testo')?.value || '').trim(), tutto = () => `${testo()}\n${link}`;
  const copia = async (t, b, et) => { try { await navigator.clipboard.writeText(t); } catch { const x = document.createElement('textarea'); x.value = t; document.body.append(x); x.select(); document.execCommand?.('copy'); x.remove(); }
    if (b) { b.textContent = 'Copiato ✓'; setTimeout(() => { b.textContent = et; }, 2500); } };
  const b = A.$('#sf-copia'); if (b) b.onclick = () => copia(link, b, 'Copia il link');
  const bt = A.$('#sf-copia-tutto'); if (bt) bt.onclick = () => copia(tutto(), bt, 'Copia testo e link');
  const u = encodeURIComponent(link);
  const indirizzi = { wa: () => `https://wa.me/?text=${encodeURIComponent(tutto())}`, x: () => `https://x.com/intent/post?text=${encodeURIComponent(testo())}&url=${u}`,
    li: () => `https://www.linkedin.com/sharing/share-offsite/?url=${u}`, fb: () => `https://www.facebook.com/sharer/sharer.php?u=${u}`,
    mail: () => `mailto:?subject=${encodeURIComponent('Sfida su Quiz Radiologia: ' + titolo)}&body=${encodeURIComponent(tutto())}` };
  for (const a of document.querySelectorAll('#sfida-corpo [data-sf]')) {
    const k = a.dataset.sf; a.href = indirizzi[k]();
    a.onclick = () => { a.href = indirizzi[k](); if (k === 'li' || k === 'fb') { copia(tutto()); A.avvisoBreve('Testo copiato: incollalo nel post e tagga gli amici.'); } };
  }
  const s = A.$('#sf-condividi'); if (s) s.onclick = () => navigator.share({ title: 'Sfida su Quiz Radiologia', text: testo(), url: link }).catch(() => {});
}

// ---------------------------------------------------------------- dopo l'accesso: si torna alla sfida
export function inSospeso() {
  const x = leggiLocale('rq-sfida-dopo'); scriviLocale('rq-sfida-dopo', null);
  return x && Date.now() - x.t < 864e5 && /^[A-HJ-NP-Z2-9]{8}$/.test(x.c) ? x.c : '';
}

// ---------------------------------------------------------------- pagina pubblica (prima dell'accesso)
export async function apriPubblica(codice) {
  const c = String(codice || '').toUpperCase();
  corpo().innerHTML = '<p class="muted">Carico la sfida…</p>';
  let d = null, err = '';
  try { const r = await fetch(`/api/sfide/${encodeURIComponent(c)}/anteprima`, { credentials: 'same-origin' }); if (r.ok) d = await r.json(); else err = (await r.json().catch(() => ({}))).errore || 'Sfida non trovata.'; } catch { err = 'Connessione assente: riprova.'; }
  if (!d) { corpo().innerHTML = `<section class="sf-testa"><h1>🏁 Sfida</h1><p class="stato errore">${A.esc(err)}</p><p><a href="#/">Vai a Quiz Radiologia</a></p></section>`; return; }
  corpo().innerHTML = `<section class="sf-testa"><span class="sf-ico" aria-hidden="true">🏁</span><div>
      <p class="sf-sopra">Sfida su Quiz Radiologia</p><h1>${A.esc(d.titolo)}</h1>
      <p class="muted">${d.casi.length} ${d.casi.length === 1 ? 'caso' : 'casi'} · ${d.partecipanti} ${d.partecipanti === 1 ? 'partecipante' : 'partecipanti'} · ${d.aperta ? `<b>${traQuanto(d.fine)}</b> (${dataOra(d.fine)})` : 'sfida chiusa'}</p></div></section>
    <ol class="sf-casi">${d.casi.map((x) => `<li><b>${A.esc(x.titolo)}</b> <span class="muted small">${A.esc([x.modalita, x.distretto].filter(Boolean).join(' · '))}</span></li>`).join('')}</ol>
    ${d.aperta ? `<div class="sf-azioni"><button type="button" class="primary" id="sf-entra">Entra o iscriviti per accettare</button></div>
      <p class="muted small">Serve un account gratuito (per salvare il punteggio; solo per maggiorenni). Con Google o LinkedIn bastano due clic, poi torni qui.</p>` : '<p class="avviso">La sfida è chiusa: non si possono più aggiungere partecipanti.</p>'}
    <p class="muted small">Strumento solo formativo, non è un dispositivo medico. Immagini anonime da archivi pubblici.</p>`;
  const b = A.$('#sf-entra'); if (b) b.onclick = () => { scriviLocale('rq-sfida-dopo', { c, t: Date.now() }); A.mostraAccesso('Entra o iscriviti: poi torni alla sfida «' + d.titolo + '».'); };
}

// ---------------------------------------------------------------- pagina della sfida (con l'accesso)
export async function apriSfida(codice) {
  const c = String(codice || '').toUpperCase();
  corpo().innerHTML = '<p class="muted">Carico la sfida…</p>';
  let d;
  try { d = await A.getJSON('/api/sfide/' + encodeURIComponent(c)); }
  catch (e) { if (e instanceof A.NonAutorizzato) throw e; corpo().innerHTML = `<section class="sf-testa"><h1>🏁 Sfida</h1><p class="stato errore">${A.esc(e.message)}</p><p><a href="#/sfide">Le mie sfide</a></p></section>`; return; }
  A.$('#titolo-caso').textContent = '';
  if (d.esame) { paginaEsame(c, d); return; }
  const io = d.io, n = d.casi.length, daFare = io ? d.casi.filter((x) => io.casi[x.id] == null) : d.casi;
  const corr = leggiLocale('rq-sfida-corr-' + c);
  // chi ha appena creato la sfida (e non gioca ancora): l'invito agli amici viene per primo
  const invitoInCima = d.creatore && !io && d.aperta;
  const invito = `<section class="sf-scheda"><h2>${io?.finito ? 'Rilancia la sfida' : 'Invita gli amici'}</h2>${htmlCondividi(d.link, d.titolo, n, d.fine, d.creatore ? leggiLocale('rq-sfida-mio-' + c) : null)}</section>`;
  const stato = !d.aperta ? 'Sfida chiusa' : io?.finito ? 'Hai completato la sfida' : io ? `Ne hai svolti ${io.fatti} su ${n}` : '';
  corpo().innerHTML = `<section class="sf-testa"><span class="sf-ico" aria-hidden="true">🏁</span><div>
      <p class="sf-sopra">Sfida${d.creatore ? ' · l\'hai creata tu' : ''}</p><h1>${A.esc(d.titolo)}</h1>
      <p class="muted">${n} ${n === 1 ? 'caso' : 'casi'} · ${d.partecipanti} ${d.partecipanti === 1 ? 'partecipante' : 'partecipanti'} · ${d.aperta ? `<b>${traQuanto(d.fine)}</b> (${dataOra(d.fine)})` : 'chiusa'}</p>
      ${stato ? `<p class="sf-stato">${A.esc(stato)}${io ? ` · punteggio medio <b>${io.media}%</b>` : ''}</p>` : ''}</div></section>

    ${invitoInCima ? invito : ''}
    ${!io && d.aperta ? `<section class="sf-scheda sf-accetta"><h2>${d.creatore ? 'Giochi anche tu?' : 'Accetti la sfida?'}</h2>
      <p>Risolvi i casi come al solito: <b>le correzioni le vedi alla fine</b>, quando hai consegnato tutti i casi. Conta la prima risposta che dai a ogni caso da adesso.</p>
      <label class="check"><input type="checkbox" id="sf-in-classifica"> Mostra il mio nome e il mio punteggio nella classifica della sfida</label>
      <label id="sf-nome-riga" hidden>Nome da mostrare (anche uno pseudonimo) <input id="sf-nome" maxlength="40" value="${A.esc((A.UTENTE?.nome || '').split(/\s+/)[0] || '')}"></label>
      <p class="muted small">La classifica la vede chi ha il link della sfida: nome scelto, casi svolti e punteggio medio, mai le tue risposte. Se non scegli la classifica, il punteggio lo vedi solo tu. Puoi cambiare idea o lasciare la sfida quando vuoi.</p>
      <div class="sf-azioni"><button type="button" class="primary" id="sf-accetta">Accetta e inizia</button></div><p class="stato" id="sf-msg"></p></section>` : ''}

    ${d.lampo ? `<p class="sf-lampo">📍 Si gioca in «Trova il reperto»: tocca l'immagine dove vedi il reperto principale. ${d.casi.length} casi, un tocco ciascuno.</p>` : ''}
    ${d.lampo && io?.finito ? '<div class="sf-azioni"><button type="button" class="primary" id="sf-rivincita">⚡ Rivincita: altri 5 casi</button></div>' : ''}
    ${io && d.aperta && daFare.length ? `<div class="sf-azioni"><button type="button" class="primary" id="sf-gioca">${io.fatti ? '▶ Continua la sfida' : '▶ Inizia la sfida'} (${daFare.length} ${daFare.length === 1 ? 'caso' : 'casi'})</button></div>` : ''}

    <section class="sf-scheda"><h2>Casi</h2><ol class="sf-casi">${d.casi.map((x) => {
      const p = io?.casi[x.id];
      return `<li><b>${A.esc(x.titolo)}</b> <span class="muted small">${A.esc([x.modalita, x.distretto].filter(Boolean).join(' · '))}</span>
        ${p != null ? `<span class="sf-punti ${p >= 75 ? 'ok' : p >= 50 ? 'medio' : 'ko'}">${p}%</span>` : io ? '<span class="muted small">da fare</span>' : ''}</li>`; }).join('')}</ol>
      ${io?.finito || (!d.aperta && io) ? `<p class="muted small">Correzioni: ${corr ? '<button type="button" class="ghost" id="sf-corr">Mostra le correzioni</button>' : 'riapri un caso per rivederlo con le immagini.'} Chi non ha ancora giocato potrebbe leggere i tuoi commenti: non svelare le risposte sui social.</p>` : ''}
      <div id="sf-corr-box" hidden></div></section>

    <section class="sf-scheda"><h2>Classifica</h2>
      ${d.classifica.length ? `<table class="sf-classifica"><thead><tr><th>#</th><th>Nome</th><th>Casi</th><th>Punteggio medio</th></tr></thead><tbody>
        ${d.classifica.map((x, i) => `<tr class="${x.io ? 'io' : ''}"><td>${i + 1}${i === 0 && x.fatti ? ' 🥇' : i === 1 && x.fatti ? ' 🥈' : i === 2 && x.fatti ? ' 🥉' : ''}</td><td>${A.esc(x.nome)}${x.io ? ' <span class="muted small">(tu)</span>' : ''}</td><td>${x.fatti}/${n}</td><td><b>${x.media}%</b></td></tr>`).join('')}</tbody></table>
        <p class="muted small">Ordine: punteggio medio sui ${n} casi (i casi non svolti valgono 0), poi casi svolti.</p>`
        : '<p class="muted">Nessuno in classifica per ora: entra in classifica solo chi lo sceglie.</p>'}</section>

    ${(io || d.creatore) && !invitoInCima ? invito : ''}

    ${io ? `<details class="sf-scheda"><summary>La mia partecipazione</summary>
      <label class="check"><input type="checkbox" id="sf-in-classifica2" ${io.classifica ? 'checked' : ''}> Mostra il mio nome e il mio punteggio nella classifica</label>
      <label>Nome da mostrare <input id="sf-nome2" maxlength="40" value="${A.esc(io.nome || '')}"></label>
      <div class="sf-azioni"><button type="button" class="ghost" id="sf-salva">Salva</button><button type="button" class="ghost pericolo" id="sf-lascia">Lascia la sfida</button></div><p class="stato" id="sf-msg2"></p></details>` : ''}
    ${d.creatore && d.aperta ? '<p><button type="button" class="ghost" id="sf-chiudi">Chiudi la sfida</button> <span class="muted small">Nessuno potrà più accettarla; la classifica resta.</span></p>' : ''}
    <p><a href="#/sfide">← Le mie sfide</a></p>`;

  const nomeRiga = A.$('#sf-nome-riga'), chk = A.$('#sf-in-classifica');
  if (chk) chk.onchange = () => { nomeRiga.hidden = !chk.checked; if (chk.checked) A.$('#sf-nome').focus(); };
  const gioca = (casi) => {
    const ora = Date.now();
    A.scriviSessione('quiz-casuale', null);
    A.scriviSessione('quiz-giro', { tipo: 'esame', livello: 'sfida', sfida: c, id: 'sfida-' + c, titolo: d.titolo, casi: casi.map((x) => x.id), visti: [], inizio: ora, ...(d.modo ? { modo: d.modo } : {}),
      scadenza: ora + 30 * 864e5, minuti: 0, ambito: `sfida «${d.titolo}»`, risultati: {}, totale: n, giaFatti: io?.fatti || 0 });
    location.hash = '#/caso/' + encodeURIComponent(casi[0].id);
  };
  const acc = A.$('#sf-accetta');
  if (acc) acc.onclick = async () => {
    acc.disabled = true;
    try { await A.postJSON(`/api/sfide/${c}/partecipa`, { nome: chk.checked ? A.$('#sf-nome').value : '', classifica: chk.checked }); gioca(d.casi); }
    catch (e) { if (!(e instanceof A.NonAutorizzato)) A.$('#sf-msg').textContent = e.message; acc.disabled = false; }
  };
  const g = A.$('#sf-gioca'); if (g) g.onclick = () => gioca(daFare);
  const riv = A.$('#sf-rivincita');
  if (riv) riv.onclick = async () => { riv.disabled = true; try { const x = await A.postJSON('/api/sfide', { lampo: true }); location.hash = '#/sfida/' + x.codice; } catch (e) { if (!(e instanceof A.NonAutorizzato)) alert(e.message); riv.disabled = false; } };
  if (io || d.creatore) attivaCondividi(d.link, d.titolo);
  const cb = A.$('#sf-corr');
  if (cb) cb.onclick = () => { const box = A.$('#sf-corr-box'); box.hidden = !box.hidden; if (!box.hidden) box.innerHTML = htmlCorrezioni(corr); };
  const sv = A.$('#sf-salva');
  if (sv) sv.onclick = async () => {
    try { await A.postJSON(`/api/sfide/${c}/partecipa`, { nome: A.$('#sf-nome2').value, classifica: A.$('#sf-in-classifica2').checked }); A.$('#sf-msg2').textContent = 'Salvato ✓'; setTimeout(() => apriSfida(c), 600); }
    catch (e) { if (!(e instanceof A.NonAutorizzato)) A.$('#sf-msg2').textContent = e.message; }
  };
  const la = A.$('#sf-lascia');
  if (la) la.onclick = async () => {
    if (!confirm('Lasciare la sfida? Esci dalla classifica; le risposte restano nelle tue statistiche come gli altri casi.')) return;
    try { await A.postJSON(`/api/sfide/${c}/lascia`, {}); scriviLocale('rq-sfida-corr-' + c, null); location.hash = '#/sfide'; } catch (e) { if (!(e instanceof A.NonAutorizzato)) A.$('#sf-msg2').textContent = e.message; }
  };
  const ch = A.$('#sf-chiudi');
  if (ch) ch.onclick = async () => { if (!confirm('Chiudere la sfida? Nessuno potrà più accettarla.')) return; try { await A.postJSON(`/api/sfide/${c}/chiudi`, {}); apriSfida(c); } catch (e) { if (!(e instanceof A.NonAutorizzato)) alert(e.message); } };
  if (leggiLocale('rq-sfida-nuova') === c) { scriviLocale('rq-sfida-nuova', null); const inv = A.$('#sf-testo'); if (inv) { inv.closest('.sf-scheda').classList.add('sf-evidenza'); inv.closest('.sf-scheda').scrollIntoView({ block: 'start', behavior: 'smooth' }); A.avvisoBreve('Sfida creata: ora invita gli amici.'); } }
  if (leggiLocale('rq-sfida-fine') === c) { scriviLocale('rq-sfida-fine', null); A.avvisoBreve(io?.finito ? '🏁 Sfida completata: guarda la classifica e le correzioni.' : 'Risposte salvate: puoi continuare quando vuoi.'); }
}
// ---------------------------------------------------------------- esame preparato dal docente
function paginaEsame(c, d) {
  const io = d.io, n = d.casi.length, min = d.esame.minuti, corr = leggiLocale('rq-sfida-corr-' + c);
  const finePr = io ? Math.min(daOra16(io.dal) + min * 60e3, daOra16(d.fine)) : 0, resta = io ? finePr - Date.now() : 0;
  const daFare = io ? d.casi.filter((x) => io.casi[x.id] == null) : d.casi, prima = d.apre && ora16() < d.apre;
  const stato = prima ? `Apre ${dataOra(d.apre)}` : !d.aperta ? 'Esame chiuso' : io?.finito ? 'Hai consegnato tutti i casi' : io && resta <= 0 ? 'Il tempo della tua prova è finito' : io ? `Prova in corso: svolti ${io.fatti} su ${n}` : '';
  const csv = () => {
    const q = (x) => `"${String(x ?? '').replace(/"/g, '""')}"`;
    const righe = [['Nome', 'Inizio (UTC)', 'Casi svolti', 'Punteggio medio %', ...d.casi.map((x) => x.titolo)], ...d.risultati.map((p) => [p.nome, p.dal, p.fatti, p.media, ...d.casi.map((x) => p.casi[x.id] ?? '')])];
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob(['﻿' + righe.map((r) => r.map(q).join(';')).join('\n')], { type: 'text/csv' })); a.download = `esame-${c}.csv`; a.click();
  };
  corpo().innerHTML = `<section class="sf-testa"><span class="sf-ico" aria-hidden="true">👩‍🏫</span><div>
      <p class="sf-sopra">Esame preparato dal docente${d.creatore ? ' · l\'hai preparato tu' : ''}</p><h1>${A.esc(d.titolo)}</h1>
      <p class="muted"><span>${n} casi</span> · <span>${min} minuti per la prova</span> · ${prima ? `<span>apre ${dataOra(d.apre)}</span> · ` : ''}<span>${d.aperta || prima ? `chiude ${dataOra(d.fine)}` : 'chiuso'}</span> · <span>${d.partecipanti} ${d.partecipanti === 1 ? 'specializzando' : 'specializzandi'}</span></p>
      ${stato ? `<p class="sf-stato"><span>${A.esc(stato)}</span>${io ? ` · <span>punteggio medio</span> <b>${io.media}%</b>` : ''}</p>` : ''}</div></section>
    ${!io && d.aperta && !d.creatore ? `<section class="sf-scheda sf-accetta"><h2>Pronto a iniziare?</h2>
      <p>Hai <b>${min} minuti</b> da quando premi «Inizia»: il tempo non si ferma, anche se chiudi la pagina. Conta la prima risposta che dai a ogni caso; le correzioni le vedi alla fine.</p>
      <p class="muted small">Il docente che ha preparato l'esame vede il tuo nome, i casi svolti e il punteggio di ogni caso. Gli altri specializzandi non vedono i tuoi risultati.</p>
      <div class="sf-azioni"><button type="button" class="primary" id="es-inizia">▶ Inizia l'esame</button></div><p class="stato" id="sf-msg"></p></section>` : ''}
    ${io && d.aperta && resta > 0 && daFare.length ? `<div class="sf-azioni"><button type="button" class="primary" id="es-continua">▶ Continua l'esame</button> <span class="muted">${daFare.length} ${daFare.length === 1 ? 'caso' : 'casi'} · ⏱ ${mmss(resta / 1000)}</span></div>` : ''}
    <section class="sf-scheda"><h2>Casi</h2><ol class="sf-casi">${d.casi.map((x) => { const p = io?.casi[x.id];
      return `<li><b>${A.esc(x.titolo)}</b> <span class="muted small">${A.esc([x.modalita, x.distretto].filter(Boolean).join(' · '))}</span>${p != null ? `<span class="sf-punti ${p >= 75 ? 'ok' : p >= 50 ? 'medio' : 'ko'}">${p}%</span>` : ''}</li>`; }).join('')}</ol>
      ${io && (io.finito || resta <= 0) && corr ? '<p><button type="button" class="ghost" id="sf-corr">Mostra le correzioni</button></p>' : ''}<div id="sf-corr-box" hidden></div></section>
    ${d.creatore ? `<section class="sf-scheda"><h2>Risultati degli specializzandi</h2>
      ${d.risultati.length ? `<div class="tab-scorre"><table class="sf-classifica"><thead><tr><th>Nome</th><th>Inizio</th><th>Casi</th><th>Punteggio medio</th>${d.casi.map((x, i) => `<th title="${A.esc(x.titolo)}">${i + 1}</th>`).join('')}</tr></thead><tbody>
        ${d.risultati.map((p) => `<tr><td>${A.esc(p.nome)}</td><td>${A.esc(dataOra(p.dal))}</td><td>${p.fatti}/${n}</td><td><b>${p.media}%</b></td>${d.casi.map((x) => `<td>${p.casi[x.id] ?? '—'}</td>`).join('')}</tr>`).join('')}</tbody></table></div>
        <p class="muted small">Punteggio medio sui ${n} casi (i non svolti valgono 0). Contano le risposte date entro ${min} minuti dall'inizio di ognuno. Le colonne numerate sono i casi, nell'ordine dell'elenco.</p>
        <p><button type="button" class="ghost" id="es-csv">⬇ Scarica i risultati (CSV)</button></p>` : '<p class="muted">Nessuno ha ancora iniziato.</p>'}</section>
      <section class="sf-scheda"><h2>Link per gli specializzandi</h2><p>Chi ti ha come docente di riferimento trova l'esame nella pagina «Esame»; agli altri manda questo link.</p>
        <p><input id="es-link" readonly value="${A.esc(d.link)}" style="width:100%"> <button type="button" class="ghost" id="es-copia">Copia il link</button></p></section>
      ${d.aperta || prima ? '<p><button type="button" class="ghost" id="sf-chiudi">Chiudi l\'esame</button> <span class="muted small">Nessuno potrà più iniziarlo; i risultati restano.</span></p>' : ''}` : ''}
    <p><a href="#/esame">← Esame</a></p>`;
  const gioca = (casi, fine) => {
    const ora = Date.now();
    A.scriviSessione('quiz-casuale', null);
    A.scriviSessione('quiz-giro', { tipo: 'esame', livello: 'sfida', esameDoc: true, sfida: c, id: 'sfida-' + c, titolo: d.titolo, casi: casi.map((x) => x.id), visti: [], inizio: ora,
      scadenza: fine, minuti: min, ambito: `esame «${d.titolo}»`, risultati: {}, totale: n, giaFatti: io?.fatti || 0 });
    location.hash = '#/caso/' + encodeURIComponent(casi[0].id);
  };
  const b = A.$('#es-inizia');
  if (b) b.onclick = async () => {
    b.disabled = true;
    try { const r = await A.postJSON(`/api/sfide/${c}/partecipa`, {}); gioca(d.casi, Math.min(daOra16(r.dal) + min * 60e3, daOra16(d.fine))); }
    catch (e) { if (!(e instanceof A.NonAutorizzato)) A.$('#sf-msg').textContent = e.message; b.disabled = false; }
  };
  const k = A.$('#es-continua'); if (k) k.onclick = () => gioca(daFare, finePr);
  const cb = A.$('#sf-corr'); if (cb) cb.onclick = () => { const box = A.$('#sf-corr-box'); box.hidden = !box.hidden; if (!box.hidden) box.innerHTML = htmlCorrezioni(corr); };
  const cs = A.$('#es-csv'); if (cs) cs.onclick = csv;
  const cp = A.$('#es-copia'); if (cp) cp.onclick = () => { navigator.clipboard?.writeText(d.link).then(() => A.avvisoBreve('Link copiato.'), () => A.$('#es-link').select()); };
  const ch = A.$('#sf-chiudi');
  if (ch) ch.onclick = async () => { if (!confirm('Chiudere l\'esame? Nessuno potrà più iniziarlo.')) return; try { await A.postJSON(`/api/sfide/${c}/chiudi`, {}); apriSfida(c); } catch (e) { if (!(e instanceof A.NonAutorizzato)) alert(e.message); } };
  if (leggiLocale('rq-sfida-fine') === c) { scriviLocale('rq-sfida-fine', null); A.avvisoBreve(io?.finito ? 'Esame consegnato: guarda le correzioni.' : 'Risposte salvate.'); }
  if (leggiLocale('rq-sfida-nuova') === c) { scriviLocale('rq-sfida-nuova', null); A.avvisoBreve('Esame creato: gli specializzandi che ti hanno come docente lo trovano nella pagina «Esame».'); }
}
function htmlCorrezioni(corr) {
  const nomi = { corretta: '✓', errata: '✗', mancata: '!' };
  return (corr?.casi || []).map((x) => `<div class="sf-corr"><h3>${A.esc(x.titolo)} <span class="sf-punti ${x.punteggio >= 75 ? 'ok' : x.punteggio >= 50 ? 'medio' : 'ko'}">${x.punteggio}%</span></h3>
    ${x.opzioni?.length ? `<ul class="corr-opz">${x.opzioni.map((o) => `<li class="${A.esc(o.s)}">${nomi[o.s] || ''} ${A.esc(o.t)}${o.s === 'mancata' ? ' <small>(era corretta, non scelta)</small>' : o.s === 'errata' ? ' <small>(scelta, ma non corretta)</small>' : ''}</li>`).join('')}</ul>` : ''}
    ${x.spiegazione ? `<div class="spiegazione">${A.esc(x.spiegazione)}</div>` : ''}<p><a href="#/caso/${encodeURIComponent(x.id)}">Riapri il caso con le immagini</a></p></div>`).join('') || '<p class="muted">Nessuna correzione salvata su questo dispositivo.</p>';
}
// fine del giro della sfida (app.js, chiudiEsame): correzioni salvate su questo dispositivo, poi la pagina della sfida
export function fineGiro(g, titoli) {
  const prima = leggiLocale('rq-sfida-corr-' + g.sfida)?.casi || [];
  const nuovi = g.casi.filter((id) => g.risultati[id]).map((id) => ({ id, titolo: titoli[id]?.titolo || id, ...g.risultati[id] }));
  const tutti = [...prima.filter((x) => !nuovi.some((y) => y.id === x.id)), ...nuovi];
  scriviLocale('rq-sfida-corr-' + g.sfida, { casi: tutti });
  scriviLocale('rq-sfida-fine', g.sfida);
  location.hash = '#/sfida/' + g.sfida;
}

// ---------------------------------------------------------------- le mie sfide e nuova sfida
export async function apriElencoSfide() {
  corpo().innerHTML = '<p class="muted">Carico le tue sfide…</p>';
  const l = await A.getJSON('/api/sfide');
  corpo().innerHTML = `<section class="sf-testa"><span class="sf-ico" aria-hidden="true">🏁</span><div><h1>Sfide</h1>
      <p>Scegli da ${MIN} a ${MAX} casi, condividi il link sui social o in chat e vedi chi legge meglio. Le correzioni arrivano alla fine; in classifica solo chi lo sceglie.</p></div></section>
    <div class="sf-azioni"><button type="button" class="primary" id="sf-lampo-nuova">⚡ Sfida lampo: 5 casi, un tocco ciascuno</button><a class="btn ghost" href="#/sfide/nuova">＋ Crea una sfida</a></div><p class="stato" id="sf-lampo-msg"></p>
    <section class="sf-scheda"><h2>Le mie sfide</h2>${l.length ? `<ul class="sf-elenco">${l.map((s) => `<li><a href="#/sfida/${A.esc(s.codice)}"><b>${A.esc(s.titolo)}</b></a>
      <span class="muted small">${s.n} casi · ${s.partecipanti} ${s.partecipanti === 1 ? 'partecipante' : 'partecipanti'} · ${s.aperta ? traQuanto(s.fine) : 'chiusa'}${s.esame ? ' · 👩‍🏫 esame' : ''}${s.creatore ? (s.esame ? ' · preparato da te' : ' · creata da te') : ''}</span>
      ${s.mio ? `<span class="sf-punti ${s.mio.finito ? 'ok' : 'medio'}">${s.mio.finito ? 'completata' : `${s.mio.fatti}/${s.n}`} · ${s.mio.media}%</span>` : ''}</li>`).join('')}</ul>`
      : '<p class="muted">Non hai ancora sfide: creane una o apri il link che ti hanno mandato.</p>'}</section>`;
  const b = A.$('#sf-lampo-nuova');
  if (b) b.onclick = async () => { b.disabled = true; try { const x = await A.postJSON('/api/sfide', { lampo: true }); location.hash = '#/sfida/' + x.codice; } catch (e) { if (!(e instanceof A.NonAutorizzato)) A.$('#sf-lampo-msg').textContent = e.message; b.disabled = false; } };
}
export async function apriNuova(esame = false) {
  if (!A.ELENCO.length) await A.caricaElencoDati();
  if (esame && !['docente', 'referente'].includes(A.UTENTE?.ruolo)) { corpo().innerHTML = '<section class="sf-testa"><h1>👩‍🏫 Prepara un esame</h1><p class="stato errore">Solo i docenti preparano gli esami.</p><p><a href="#/esame">← Esame</a></p></section>'; return; }
  const MIN = esame ? ES_MIN : 3, MAX = esame ? ES_MAX : 10;
  const prog = esame ? await (await fetch('programma.json', { cache: 'no-store' })).json().catch(() => null) : null;
  const perAnno = {}; for (const a of prog?.aree || []) for (const t of a.temi || []) for (const id of t.casi || []) (perAnno[t.anno] ||= new Set()).add(id);
  const casi = A.ELENCO.filter((x) => x.titolo && x.visibile !== false);
  const metodiche = [...new Set(casi.map((x) => x.modalita).filter(Boolean))].sort((a, b) => a.localeCompare(b, 'it'));
  const scelti = new Set();
  const oggi = new Date().toLocaleDateString('sv-SE', { timeZone: 'Europe/Rome' }), traGiorni = (g) => new Date(Date.parse(oggi + 'T12:00:00Z') + g * 864e5).toISOString().slice(0, 10);
  const campiEsame = `<div class="sf-durata"><label>Apre il <input id="es-apre" type="date" min="${oggi}" value="${oggi}"></label>
      <label>Chiude il <input id="es-chiude" type="date" min="${oggi}" max="${traGiorni(90)}" value="${traGiorni(7)}"></label>
      <label>Tempo per la prova <select id="es-minuti">${[20, 30, 45, 60, 90, 120].map((m) => `<option value="${m}" ${m === 60 ? 'selected' : ''}>${m} minuti</option>`).join('')}</select></label>
      <p class="muted small">L'esame si può iniziare dal giorno di apertura (dalla mezzanotte) fino alla fine del giorno di chiusura; il tempo parte quando lo specializzando preme «Inizia».</p></div>`;
  if (esame) corpo().innerHTML = `<section class="sf-testa"><span class="sf-ico" aria-hidden="true">👩‍🏫</span><div><h1>Prepara un esame</h1>
      <p>Scegli da ${MIN} a ${MAX} casi, le date e il tempo della prova. Lo trovano nella pagina «Esame» gli specializzandi che ti hanno come docente di riferimento; agli altri mandi il link. Vedi nome e risultati di ognuno.</p></div></section>
    <section class="sf-scheda sf-nuova">
      <label>Titolo <input id="sf-titolo" maxlength="80" placeholder="Es. Prova di fine semestre, 2° anno" value=""></label>
      ${campiEsame}
      <div class="sf-filtri"><input id="sf-cerca" type="search" placeholder="Cerca tra i casi" aria-label="Cerca tra i casi">
        <select id="sf-metodica" aria-label="Metodica"><option value="">Tutte le metodiche</option>${metodiche.map((m) => `<option value="${A.esc(m)}">${A.esc(m)}</option>`).join('')}</select>
        <select id="sf-anno" aria-label="Anno del programma"><option value="">Tutto il programma</option>${[1, 2, 3, 4].map((a) => `<option value="${a}">Argomenti del ${a}° anno</option>`).join('')}</select>
        <button type="button" class="ghost" id="sf-caso">🎲 20 a caso</button></div>
      <p><b id="sf-conta">0 casi scelti</b> <span class="muted small">(da ${MIN} a ${MAX})</span></p>
      <div id="sf-lista" class="sf-lista"></div>
      <div class="sf-azioni"><button type="button" class="primary" id="sf-crea" disabled>Crea l'esame</button></div><p class="stato" id="sf-msg"></p>
    </section>`;
  else corpo().innerHTML = `<section class="sf-testa"><span class="sf-ico" aria-hidden="true">🏁</span><div><h1>Crea una sfida</h1>
      <p>Scegli da ${MIN} a ${MAX} casi, dai un titolo e decidi quanto dura (in ore o in giorni). Poi inviti gli amici taggandoli nel post. Chi apre il link vede titolo ed esami, non le diagnosi.</p></div></section>
    <section class="sf-scheda sf-nuova">
      <label>Titolo <input id="sf-titolo" maxlength="80" placeholder="Es. Sfida torace del lunedì" value=""></label>
      <fieldset class="sf-durata"><legend>Durata</legend>
        <div class="sf-chip">${[[1, 'ore', '1 ora'], [3, 'ore', '3 ore'], [24, 'ore', '24 ore'], [3, 'giorni', '3 giorni'], [7, 'giorni', '1 settimana'], [30, 'giorni', '1 mese']]
          .map(([v, u, t]) => `<button type="button" class="ghost${v === 3 && u === 'giorni' ? ' on' : ''}" data-d="${v}" data-u="${u}">${t}</button>`).join('')}</div>
        <div class="sf-durata-libera"><input id="sf-durata" type="number" min="1" max="90" value="3" aria-label="Durata"><select id="sf-unita" aria-label="Unità"><option value="ore">ore</option><option value="giorni" selected>giorni</option></select>
          <span class="muted small" id="sf-chiude"></span></div>
        <p class="muted small">Da 1 ora a 90 giorni: allo scadere nessuno può più accettare né rispondere per la classifica.</p></fieldset>
      <div class="sf-filtri"><input id="sf-cerca" type="search" placeholder="Cerca tra i casi" aria-label="Cerca tra i casi">
        <select id="sf-metodica" aria-label="Metodica"><option value="">Tutte le metodiche</option>${metodiche.map((m) => `<option value="${A.esc(m)}">${A.esc(m)}</option>`).join('')}</select>
        <button type="button" class="ghost" id="sf-caso">🎲 5 a caso</button></div>
      <p><b id="sf-conta">0 casi scelti</b> <span class="muted small">(da ${MIN} a ${MAX})</span></p>
      <div id="sf-lista" class="sf-lista"></div>
      <div class="sf-azioni"><button type="button" class="primary" id="sf-crea" disabled>Crea la sfida</button></div><p class="stato" id="sf-msg"></p>
    </section>`;
  const filtrati = () => { const q = A.normal(A.$('#sf-cerca').value), m = A.$('#sf-metodica').value, an = A.$('#sf-anno')?.value; return casi.filter((x) => (!m || x.modalita === m) && (!an || perAnno[an]?.has(x.id)) && (!q || A.normal(`${x.titolo} ${x.modalita} ${x.distretto}`).includes(q))); };
  const conta = () => { A.$('#sf-conta').textContent = `${scelti.size} ${scelti.size === 1 ? 'caso scelto' : 'casi scelti'}`; A.$('#sf-crea').disabled = scelti.size < MIN || scelti.size > MAX; };
  const disegna = () => {
    const l = filtrati();
    A.$('#sf-lista').innerHTML = l.slice(0, 300).map((x) => `<label class="sf-voce"><input type="checkbox" value="${A.esc(x.id)}" ${scelti.has(x.id) ? 'checked' : ''}>
      <span><b>${A.esc(x.titolo)}</b> <span class="muted small">${A.esc([x.modalita, x.distretto, x.difficolta].filter(Boolean).join(' · '))}</span></span></label>`).join('') || '<p class="muted">Nessun caso trovato.</p>';
    A.$('#sf-lista').querySelectorAll('input').forEach((i) => i.onchange = () => {
      if (i.checked && scelti.size >= MAX) { i.checked = false; A.avvisoBreve(`Al massimo ${MAX} casi.`); return; }
      if (i.checked) scelti.add(i.value); else scelti.delete(i.value); conta(); });
  };
  A.$('#sf-cerca').oninput = disegna; A.$('#sf-metodica').onchange = disegna; if (A.$('#sf-anno')) A.$('#sf-anno').onchange = disegna;
  if (esame) {
    A.$('#sf-caso').onclick = () => { const l = filtrati().map((x) => x.id).sort(() => Math.random() - 0.5); scelti.clear(); l.slice(0, 20).forEach((x) => scelti.add(x)); disegna(); conta(); };
    A.$('#sf-crea').onclick = async () => {
      const b = A.$('#sf-crea'); b.disabled = true; A.$('#sf-msg').textContent = '';
      try {
        const apre = A.$('#es-apre').value, chiude = A.$('#es-chiude').value;
        if (!apre || !chiude || chiude < apre) throw new Error('La data di chiusura va dopo quella di apertura.');
        const r = await A.postJSON('/api/sfide', { esame: true, titolo: A.$('#sf-titolo').value, casi: [...scelti], minuti: +A.$('#es-minuti').value, apre, scadenza: chiude });
        scriviLocale('rq-sfida-nuova', r.codice);
        location.hash = '#/sfida/' + r.codice;
      } catch (e) { if (!(e instanceof A.NonAutorizzato)) A.$('#sf-msg').textContent = e.message; b.disabled = false; }
    };
    disegna(); conta(); A.$('#sf-titolo').focus();
    return;
  }
  const chiude = () => { const n = +A.$('#sf-durata').value, u = A.$('#sf-unita').value, ok = Number.isInteger(n) && n >= 1 && n * (u === 'ore' ? 1 : 24) <= 90 * 24;
    A.$('#sf-durata').max = u === 'ore' ? 2160 : 90;
    A.$('#sf-chiude').textContent = ok ? 'chiude ' + new Date(Date.now() + n * (u === 'ore' ? 36e5 : 864e5)).toLocaleString((document.documentElement.lang === 'en' ? 'en-GB' : 'it-IT'), { weekday: 'short', day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' }) : 'da 1 ora a 90 giorni';
    A.$('#sf-durata').classList.toggle('errore', !ok); return ok; };
  A.$('#sf-durata').oninput = () => { A.$('.sf-chip').querySelectorAll('button').forEach((b) => b.classList.remove('on')); chiude(); };
  A.$('#sf-unita').onchange = A.$('#sf-durata').oninput;
  A.$('.sf-chip').querySelectorAll('button').forEach((b) => b.onclick = () => { A.$('#sf-durata').value = b.dataset.d; A.$('#sf-unita').value = b.dataset.u; chiude(); A.$('.sf-chip').querySelectorAll('button').forEach((x) => x.classList.toggle('on', x === b)); });
  chiude();
  A.$('#sf-caso').onclick = () => { const l = filtrati().map((x) => x.id).sort(() => Math.random() - 0.5); scelti.clear(); l.slice(0, 5).forEach((x) => scelti.add(x)); disegna(); conta(); };
  A.$('#sf-crea').onclick = async () => {
    const b = A.$('#sf-crea'); b.disabled = true; A.$('#sf-msg').textContent = '';
    try {
      if (!chiude()) throw new Error('La durata va da 1 ora a 90 giorni.');
      const r = await A.postJSON('/api/sfide', { titolo: A.$('#sf-titolo').value, casi: [...scelti], durata: +A.$('#sf-durata').value, unita: A.$('#sf-unita').value });
      scriviLocale('rq-sfida-nuova', r.codice);
      location.hash = '#/sfida/' + r.codice;
    } catch (e) { if (!(e instanceof A.NonAutorizzato)) A.$('#sf-msg').textContent = e.message; b.disabled = false; }
  };
  disegna(); conta(); A.$('#sf-titolo').focus();
}
