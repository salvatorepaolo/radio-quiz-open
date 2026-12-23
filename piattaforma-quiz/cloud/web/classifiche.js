// Classifiche per paese e per università (11/12/2026, richiesta dell'utente: «la competizione tra atenei o nazioni spinge gli
// studenti a condividere il link nei gruppi del proprio corso»). Chi vuole sceglie il proprio paese europeo e la propria
// università (anche alla fine di un esame) e acconsente a contare per la sede. La classifica mostra solo numeri aggregati
// di sedi con almeno 3 persone: mai nomi, mai risposte. Pagina pubblica (#/classifiche), anche senza accesso.
let A = null;
export function collega(ponte) { A = ponte; }
// paesi europei (codici ISO 3166-1; XK = Kosovo, codice provvisorio usato dall'UE): i nomi li dà il browser nella lingua scelta
export const PAESI = ['AL', 'AT', 'BA', 'BE', 'BG', 'CH', 'CY', 'CZ', 'DE', 'DK', 'EE', 'ES', 'FI', 'FR', 'GB', 'GR', 'HR', 'HU', 'IE', 'IS', 'IT', 'LI', 'LT', 'LU', 'LV',
  'MD', 'ME', 'MK', 'MT', 'NL', 'NO', 'PL', 'PT', 'RO', 'RS', 'SE', 'SI', 'SK', 'UA', 'XK'];
// università italiane con il corso di laurea in Medicina e chirurgia (per non avere dieci grafie dello stesso ateneo);
// per le altre, e per gli atenei europei, si scrive il nome
export const ATENEI_IT = ['Humanitas University', 'LUM Giuseppe Degennaro', 'Sapienza Università di Roma', 'UniCamillus', 'Università Campus Bio-Medico di Roma',
  'Università Cattolica del Sacro Cuore', 'Università degli Studi del Molise', 'Università degli Studi del Piemonte Orientale', 'Università degli Studi della Campania Luigi Vanvitelli',
  "Università degli Studi dell'Aquila", "Università degli Studi dell'Insubria", 'Università degli Studi di Bari Aldo Moro', 'Università degli Studi di Bergamo', 'Università degli Studi di Brescia',
  'Università degli Studi di Cagliari', 'Università degli Studi di Catania', 'Università degli Studi di Enna Kore', 'Università degli Studi di Ferrara', 'Università degli Studi di Firenze',
  'Università degli Studi di Foggia', 'Università degli Studi di Genova', 'Università degli Studi di Messina', 'Università degli Studi di Milano', 'Università degli Studi di Milano-Bicocca',
  'Università degli Studi di Modena e Reggio Emilia', 'Università degli Studi di Napoli Federico II', 'Università degli Studi di Padova', 'Università degli Studi di Palermo',
  'Università degli Studi di Parma', 'Università degli Studi di Pavia', 'Università degli Studi di Perugia', 'Università degli Studi di Roma Tor Vergata', 'Università degli Studi di Salerno',
  'Università degli Studi di Sassari', 'Università degli Studi di Siena', 'Università degli Studi di Torino', 'Università degli Studi di Trento', 'Università degli Studi di Trieste',
  'Università degli Studi di Udine', 'Università degli Studi di Verona', "Università degli Studi G. d'Annunzio Chieti-Pescara", 'Università della Calabria', 'Università di Bologna',
  'Università di Pisa', 'Università Magna Græcia di Catanzaro', 'Università Politecnica delle Marche', 'Università Vita-Salute San Raffaele'];
const lingua = () => (document.documentElement.lang === 'en' ? 'en' : 'it');
let NOMI = null;
export function nomePaese(c) {
  if (c === 'XK') return 'Kosovo';
  try { NOMI ||= new Intl.DisplayNames([lingua()], { type: 'region' }); return NOMI.of(c) || c; } catch { return c; }
}
const bandiera = (c) => (/^[A-Z]{2}$/.test(c) && c !== 'XK' ? String.fromCodePoint(...[...c].map((x) => 0x1f1a5 + x.charCodeAt(0))) : '🏳️');
const chiave = (s) => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();

// ---- modulo «la tua sede»: paese, università e consenso. Si usa nella pagina e alla fine di un esame o di un percorso.
export function htmlSede(io, id = 'sd') {
  const paesi = PAESI.map((c) => [c, nomePaese(c)]).sort((a, b) => a[1].localeCompare(b[1], lingua()));
  return `<div class="sede-form" id="${id}">
    <div class="riga"><label class="campo">Paese <select data-sd="paese"><option value="">—</option>${paesi.map(([c, n]) => `<option value="${c}"${io?.paese === c ? ' selected' : ''}>${bandiera(c)} ${A.esc(n)}</option>`).join('')}</select></label>
    <label class="campo">Università <input data-sd="ateneo" list="${id}-atenei" maxlength="100" value="${A.esc(io?.ateneo || '')}" placeholder="Scrivi o scegli la tua università"></label></div>
    <datalist id="${id}-atenei">${ATENEI_IT.map((x) => `<option value="${A.esc(x)}">`).join('')}</datalist>
    <label class="check"><input type="checkbox" data-sd="ok"${io?.classificaSedi ? ' checked' : ''}> I miei casi contano per il paese e l'università nelle classifiche (solo numeri di gruppo, mai il mio nome)</label>
    <p class="riga"><button type="button" class="primary" data-sd="salva">Salva</button> <span class="stato small" data-sd="msg"></span></p></div>`;
}
export function attivaSede(box, dopo) {
  const q = (k) => box.querySelector(`[data-sd="${k}"]`);
  q('salva').onclick = async () => {
    const paese = q('paese').value, ateneo = q('ateneo').value.trim(), ok = q('ok').checked;
    if (ok && !paese && !ateneo) { q('msg').textContent = 'Scegli almeno il paese o l\'università.'; return; }
    try {
      await A.postJSON('/api/io/profilo', { paese, ateneo, classificaSedi: ok });
      Object.assign(A.UTENTE || {}, { paese, ateneo, classificaSedi: ok });
      q('msg').textContent = ok ? 'Salvato ✓ Ogni caso che risolvi conta per la tua sede.' : 'Salvato ✓ Non conti per nessuna sede.';
      dopo?.();
    } catch (e) { if (!(e instanceof A.NonAutorizzato)) q('msg').textContent = 'Non riuscito: ' + e.message; }
  };
}
// invito dopo un test (esame, percorso, sfida): solo a chi è entrato, non ha ancora scelto e non l'ha chiuso
export function invito(el) {
  const io = A.UTENTE;
  if (!el || !io || A.ADMIN || io.classificaSedi || io.paese || io.ateneo) return;
  try { if (localStorage.getItem('rq-sede-no')) return; } catch {}
  const d = document.createElement('section'); d.className = 'sede-invito';
  d.innerHTML = `<h3>🏆 Gareggia per la tua università</h3><p>Scegli paese e università: i casi che risolvi fanno salire la tua sede nella classifica tra atenei e nazioni. Poi condividi il link nel gruppo del tuo corso.</p>
    ${htmlSede(io, 'sd-inv')}<p class="small"><a href="#/classifiche">Guarda le classifiche</a> · <button type="button" class="link" data-no>Non ora</button></p>`;
  el.append(d);
  attivaSede(d, () => setTimeout(() => { location.hash = '#/classifiche'; }, 900));
  d.querySelector('[data-no]').onclick = () => { try { localStorage.setItem('rq-sede-no', '1'); } catch {} d.remove(); };
}

// ---- pagina delle classifiche
let PERIODO = '30';
export async function apri() {
  const box = A.$('#classifiche-corpo'); box.innerHTML = '<p class="muted">Carico le classifiche…</p>';
  let d; try { d = await A.getJSON('/api/classifiche?periodo=' + PERIODO); } catch (e) { box.innerHTML = `<p class="avviso">Classifiche non disponibili: ${A.esc(e.message)}</p>`; return; }
  const io = A.UTENTE && !A.ADMIN ? A.UTENTE : null;
  const mioAt = io?.classificaSedi && io.ateneo ? d.atenei.find((x) => chiave(x.ateneo) === chiave(io.ateneo) && (x.paese || '') === (io.paese || '')) : null;
  const mioPa = io?.classificaSedi && io.paese ? d.paesi.find((x) => x.paese === io.paese) : null;
  const riga = (x, nome, mio) => `<tr class="${mio ? 'io' : ''}"><td>${x.pos}${x.pos === 1 ? ' 🥇' : x.pos === 2 ? ' 🥈' : x.pos === 3 ? ' 🥉' : ''}</td><td>${nome}</td><td class="n">${x.partecipanti}</td><td class="n">${x.casi}</td><td class="n">${x.media}%</td><td class="n"><b>${x.punti}</b></td></tr>`;
  const tab = (l, nome, mio, vuoto) => (l.length ? `<div class="tab-scorre"><table class="tab-classifica"><thead><tr><th>#</th><th>${nome}</th><th class="n">Persone</th><th class="n">Casi</th><th class="n">Media</th><th class="n">Punti</th></tr></thead><tbody>
    ${l.map((x) => riga(x, ...mio(x))).join('')}</tbody></table></div>` : `<p class="muted">${vuoto}</p>`);
  const testoCond = () => {
    const sede = mioAt ? mioAt.ateneo : mioPa ? nomePaese(mioPa.paese) : io?.ateneo || (io?.paese ? nomePaese(io.paese) : '');
    const pos = mioAt?.pos || mioPa?.pos;
    return pos ? `${sede} è ${pos}ª nella classifica di Quiz Radiologia: casi reali di diagnostica per immagini, gratis. Ogni caso che risolvi fa salire la nostra sede: aiutaci!`
      : `Facciamo entrare ${sede || 'la nostra università'} nella classifica di Quiz Radiologia: casi reali di diagnostica per immagini, gratis. Bastano 3 persone e ogni caso conta!`;
  };
  const link = `${location.origin}/?da=classifica#/classifiche`;
  box.innerHTML = `<p class="cl-stagione"><a href="#/stagione">❄️ Guarda la classifica della sfida a stagioni, con i nickname →</a></p><section class="sf-scheda"><h2>🏆 Classifiche tra università e paesi</h2>
      <p>Ogni caso risolto per la prima volta vale il suo punteggio (100% = 1 punto). Contano solo le persone che l'hanno scelto, e una sede compare con almeno ${d.minimo} persone: solo numeri di gruppo, mai nomi né risposte.</p>
      <p class="riga periodo"><button type="button" class="${PERIODO === '30' ? 'primary' : 'ghost'}" data-per="30">Ultimi 30 giorni</button> <button type="button" class="${PERIODO === 'tutto' ? 'primary' : 'ghost'}" data-per="tutto">Da sempre</button></p></section>
    <section class="sf-scheda"><h2>La tua sede</h2>
      ${io ? `${io.classificaSedi && (io.paese || io.ateneo) ? `<p>${io.ateneo ? `<b>${A.esc(io.ateneo)}</b>${mioAt ? `: ${mioAt.pos}ª su ${d.atenei.length}` : `: non ancora in classifica (servono ${d.minimo} persone)`}` : ''}${io.ateneo && io.paese ? '<br>' : ''}${io.paese ? `${bandiera(io.paese)} <b>${A.esc(nomePaese(io.paese))}</b>${mioPa ? `: ${mioPa.pos}° su ${d.paesi.length}` : `: non ancora in classifica (servono ${d.minimo} persone)`}` : ''}</p>
        <div class="sf-condividi"><p><b>Porta il tuo corso in classifica</b>: manda il link nel gruppo dei colleghi.</p><p class="riga">
          <a class="btn wa" data-cl="wa" target="_blank" rel="noopener">💬 WhatsApp</a> <a class="btn ghost" data-cl="tg" target="_blank" rel="noopener">Telegram</a> <a class="btn li" data-cl="li" target="_blank" rel="noopener">LinkedIn</a>
          <button type="button" class="ghost" data-cl="copia">🔗 Copia testo e link</button>${navigator.share ? ' <button type="button" class="ghost" data-cl="altro">📤 Altro…</button>' : ''}</p><p class="stato small" data-cl="msg"></p></div>` : '<p>Scegli il tuo paese e la tua università per far contare i tuoi casi.</p>'}
        <details${io.classificaSedi && (io.paese || io.ateneo) ? '' : ' open'}><summary>Cambia paese o università</summary>${htmlSede(io, 'sd-pag')}</details>`
      : `<p>Entra o iscriviti (gratis) e scegli la tua università: ogni caso che risolvi la fa salire.</p><p><a class="btn primary" href="#/iscriviti">Iscriviti gratis</a> <a class="btn ghost" href="/c/caso?da=classifica">Prova un caso senza iscriverti</a></p>`}</section>
    <section class="sf-scheda"><h2>🎓 Università</h2>${tab(d.atenei, 'Università', (x) => [`${x.paese ? bandiera(x.paese) + ' ' : ''}${A.esc(x.ateneo)}`, x === mioAt], 'Nessuna università con almeno ' + d.minimo + ' persone per ora: porta i tuoi colleghi!')}</section>
    <section class="sf-scheda"><h2>🌍 Paesi</h2>${tab(d.paesi, 'Paese', (x) => [`${bandiera(x.paese)} ${A.esc(nomePaese(x.paese))}`, x === mioPa], 'Nessun paese con almeno ' + d.minimo + ' persone per ora.')}</section>`;
  box.querySelectorAll('[data-per]').forEach((b) => b.onclick = () => { PERIODO = b.dataset.per; apri(); });
  const f = box.querySelector('#sd-pag'); if (f) attivaSede(f, () => apri());
  if (box.querySelector('[data-cl="wa"]')) {
    const t = testoCond(), u = encodeURIComponent(link), tt = encodeURIComponent(t);
    box.querySelector('[data-cl="wa"]').href = `https://wa.me/?text=${encodeURIComponent(`${t} ${link}`)}`;
    box.querySelector('[data-cl="tg"]').href = `https://t.me/share/url?url=${u}&text=${tt}`;
    const li = box.querySelector('[data-cl="li"]'); li.href = `https://www.linkedin.com/sharing/share-offsite/?url=${u}`;
    const copia = async () => { try { await navigator.clipboard.writeText(`${t} ${link}`); return true; } catch { return false; } };
    li.onclick = () => { copia(); };
    box.querySelector('[data-cl="copia"]').onclick = async () => { box.querySelector('[data-cl="msg"]').textContent = (await copia()) ? 'Testo e link copiati: incollali nel gruppo.' : link; };
    const al = box.querySelector('[data-cl="altro"]'); if (al) al.onclick = () => navigator.share({ title: 'Quiz Radiologia', text: t, url: link }).catch(() => {});
  }
}
