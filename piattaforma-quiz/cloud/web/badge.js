// Badge da condividere sui social (16/12/2026). Bacheca «I miei badge» (#/badge): ottenuti e da sbloccare, per famiglia,
// con l'avanzamento. Ogni badge ottenuto si condivide con un link verificato (radio-quiz.it/b/<codice>, anteprima per
// LinkedIn, Facebook, WhatsApp e Telegram) o come immagine da scaricare (storia 1080×1920 e quadrata 1080×1080, creata
// qui nel browser: niente viene inviato al server) per Instagram e TikTok, che non accettano link nei post.
// Dopo una risposta un avviso segnala i badge nuovi (quelli già visti sono ricordati in questo browser).
let A = null;
export function collega(ponte) { A = ponte; }
const EN = () => document.documentElement.lang === 'en';
const titolo = (b) => (EN() && b.en ? b.en : b.titolo);
const MESI = ['gennaio', 'febbraio', 'marzo', 'aprile', 'maggio', 'giugno', 'luglio', 'agosto', 'settembre', 'ottobre', 'novembre', 'dicembre'];
const mese = (d) => (/^\d{4}-\d{2}/.test(d || '') ? `${MESI[Number(d.slice(5, 7)) - 1]} ${d.slice(0, 4)}` : '');
const FAM_ORDINE = ['traguardi', 'distretti', 'percorsi', 'community'];
let DATI = null;

export async function apri() {
  const box = A.$('#badge-corpo'); if (!box) return;
  box.innerHTML = '<p class="muted">Carico i badge…</p>';
  try { DATI = await A.getJSON('/api/io/badge'); } catch (e) { box.innerHTML = e instanceof A.NonAutorizzato ? '' : `<p class="ko">${A.esc(e.message)}</p>`; return; }
  if (!DATI.personale) { box.innerHTML = '<h2>🏅 I miei badge</h2><p class="muted">I badge si ottengono con un account personale.</p>'; return; }
  ricorda(DATI.badge);
  const ott = DATI.badge.filter((b) => b.ottenuto);
  const card = (b) => {
    const pc = b.soglia ? Math.round(Math.min(b.val, b.soglia) / b.soglia * 100) : 0;
    return `<div class="bd-card${b.ottenuto ? ' ok' : ''}" data-bd="${A.esc(b.id)}">
      <div class="bd-medaglia" aria-hidden="true">${A.esc(b.icona)}</div>
      <div class="bd-testo"><b>${A.esc(titolo(b))}</b><small>${A.esc(b.descr)}</small>
      ${b.ottenuto ? `<small class="bd-data">✓ ${mese(b.data) ? 'Ottenuto: ' + A.esc(mese(b.data)) : 'Ottenuto'}</small>`
        : `<span class="gioco-barra" title="${b.val}/${b.soglia}"><span style="width:${pc}%"></span></span><small>${b.val}/${b.soglia}${b.media != null ? ` · media ${b.media}%` : ''}</small>`}</div>
      ${b.ottenuto ? '<button type="button" class="primary piccolo" data-cond>📤 Condividi</button>' : ''}</div>`;
  };
  box.innerHTML = `<h2>🏅 I miei badge</h2>
    <p class="muted">Si ottengono leggendo i casi e si calcolano dai risultati registrati. Ogni badge ottenuto si condivide con un link verificato (LinkedIn, Facebook, WhatsApp, Telegram) o come immagine per le storie di Instagram e TikTok.</p>
    <p class="bd-conto"><b>${ott.length}</b> ottenuti su ${DATI.badge.length}</p>
    ${FAM_ORDINE.map((f) => { const l = DATI.badge.filter((b) => b.famiglia === f); if (!l.length) return '';
      const fam = DATI.famiglie?.[f] || { nome: f };
      l.sort((a, b) => Number(b.ottenuto) - Number(a.ottenuto) || (b.val / b.soglia) - (a.val / a.soglia));
      return `<section class="bd-famiglia"><h3>${A.esc(EN() && fam.en ? fam.en : fam.nome)} <small class="muted">${l.filter((b) => b.ottenuto).length}/${l.length}</small></h3>
        <div class="bd-griglia">${l.map(card).join('')}</div></section>`; }).join('')}
    <p class="muted small">Il nome sulla pagina del badge e sull'immagine lo scegli tu al momento di condividere. Scopo formativo: i badge non sono titoli ECM né certificazioni professionali.${DATI.badge.some((b) => b.id.startsWith('esr-')) ? ' I badge ESR sono mappati sull\'European Training Curriculum, non approvati né riconosciuti dall\'ESR.' : ''}</p>`;
  if (A.sostieni?.()) box.insertAdjacentHTML('beforeend', '<p class="muted small sostieni-riga">Ti è stato utile? <a href="/grazie.html" target="_blank" rel="noopener">❤ Sostieni i server</a> con una donazione volontaria.</p>');   // 19/12/2026
  box.querySelectorAll('[data-cond]').forEach((bt) => { bt.onclick = () => condividi(DATI.badge.find((b) => b.id === bt.closest('[data-bd]').dataset.bd)); });
}

// ---------------- condivisione: link verificato e immagine
export function condividi(b) {
  if (!b?.ottenuto) return;
  document.querySelector('#dlg-bd')?.remove();
  const d = document.createElement('dialog'); d.id = 'dlg-bd'; d.className = 'dlg-att dlg-bd';
  const nome0 = A.GIOCO?.nome || A.UTENTE?.nome || '';
  d.innerHTML = `<form method="dialog" class="att-cond"><h3>${A.esc(b.icona)} Condividi il badge «${A.esc(titolo(b))}»</h3>
    <label class="campo">Nome da mostrare <input id="bd-nome" maxlength="80" value="${A.esc(nome0)}" autocomplete="name"></label>
    <div class="bd-sez"><b>🖼 Immagine</b> <span class="muted small">per storie e post di Instagram, TikTok, Facebook e WhatsApp: si crea qui, nel browser</span>
      <p class="riga"><button type="button" class="primary" id="bd-ig" hidden>📤 Instagram · TikTok · Facebook · WhatsApp</button> <button type="button" class="ghost" data-img="storia">⬇ Storia 1080×1920</button> <button type="button" class="ghost" data-img="quadrata">⬇ Quadrata 1080×1080</button></p>
      <p class="muted small" id="bd-ig-nota" hidden>Si apre il menu del telefono con l'immagine già allegata: scegli Instagram (storia o post), TikTok (post con foto), Facebook (storia o post) o WhatsApp (chat o stato). Se hai creato il link qui sotto, è già copiato: nelle storie di Instagram e Facebook aggiungilo con lo sticker «Link».</p></div>
    <div class="bd-sez"><b>🔗 Link verificato</b> <span class="muted small">pagina con il nome qui sopra, il badge e il mese; nessuna email né altri dati</span>
      <label class="check"><input type="checkbox" id="bd-ok"> Ho capito: la pagina del badge la vede chiunque abbia il link</label>
      <p class="riga"><button type="button" class="primary" id="bd-crea">Crea il link</button></p>
      <div id="bd-pronto" hidden><p class="att-frase"></p>
        <p class="riga bd-social"><a class="btn li" data-s="linkedin" target="_blank" rel="noopener">LinkedIn</a> <a class="btn ghost" data-s="facebook" target="_blank" rel="noopener">Facebook</a>
        <a class="btn ghost" data-s="whatsapp" target="_blank" rel="noopener">WhatsApp</a> <a class="btn ghost" data-s="telegram" target="_blank" rel="noopener">Telegram</a>
        <button type="button" class="ghost" id="bd-copia">🔗 Copia il link</button>${navigator.share ? ' <button type="button" class="ghost" id="bd-altro">📤 Altro…</button>' : ''}</p>
        <p class="muted small">Su LinkedIn e Facebook il testo suggerito è già copiato: incollalo nel post e aggiungi due righe tue.</p></div></div>
    <p class="stato small" id="bd-msg"></p>
    <p class="riga"><button value="chiudi" class="ghost">Chiudi</button></p></form>`;
  document.body.append(d); d.addEventListener('close', () => d.remove()); d.showModal();
  const msg = (t) => { d.querySelector('#bd-msg').textContent = t; };
  const nome = () => d.querySelector('#bd-nome').value.replace(/\s+/g, ' ').trim().slice(0, 80);
  const copia = async (t) => { try { await navigator.clipboard.writeText(t); return true; } catch { return false; } };
  d.querySelectorAll('[data-img]').forEach((bt) => { bt.onclick = async () => {
    if (nome().length < 2) { msg('Scrivi il nome da mostrare.'); return; }
    msg('Preparo l\'immagine…'); await scaricaImmagine(b, nome(), bt.dataset.img); msg('Immagine scaricata ✓');
  }; });
  // 16/12: sul telefono l'immagine va direttamente nel menu di condivisione (Web Share API con file). L'immagine si prepara
  // prima del tocco: Safari accetta navigator.share solo subito dopo il gesto dell'utente.
  let fileIg = null, linkBd = '', prepIg = 0;
  const preparaIg = () => { const n = nome(), k = ++prepIg; fileIg = null; if (n.length < 2) return;
    disegna(b, n, 'storia').toBlob((bl) => { if (k === prepIg && bl) fileIg = new File([bl], `badge-${b.id}.png`, { type: 'image/png' }); }, 'image/png'); };
  try {
    const prova = new File([new Blob(['x'], { type: 'image/png' })], 'x.png', { type: 'image/png' });
    if (navigator.canShare?.({ files: [prova] }) && matchMedia('(pointer: coarse)').matches) {
      d.querySelector('#bd-ig').hidden = d.querySelector('#bd-ig-nota').hidden = false;
      (document.fonts?.load('800 40px Inter') || Promise.resolve()).catch(() => {}).then(preparaIg);
      let t = 0; d.querySelector('#bd-nome').addEventListener('input', () => { clearTimeout(t); t = setTimeout(preparaIg, 300); });
      d.querySelector('#bd-ig').onclick = () => {
        if (nome().length < 2) { msg('Scrivi il nome da mostrare.'); return; }
        if (!fileIg) { msg('Preparo l\'immagine… riprova tra un attimo.'); preparaIg(); return; }
        if (linkBd) copia(linkBd);
        navigator.share({ files: [fileIg], title: titolo(b), text: `${titolo(b)} · radio-quiz.it` })
          .then(() => msg(linkBd ? 'Condiviso ✓ Il link è negli appunti per lo sticker «Link».' : 'Condiviso ✓')).catch((e) => { if (e?.name !== 'AbortError') msg('Condivisione non riuscita: usa «Storia 1080×1920».'); });
      };
    }
  } catch {}
  d.querySelector('#bd-crea').onclick = async () => {
    if (!d.querySelector('#bd-ok').checked) { msg('Spunta la casella per creare il link.'); return; }
    msg('Controllo i risultati…');
    let r; try { r = await A.postJSON('/api/io/badge', { id: b.id, nome: nome() }); }
    catch (e) { if (!(e instanceof A.NonAutorizzato)) msg('Non riuscito: ' + e.message); return; }
    msg(''); linkBd = r.link; d.querySelector('#bd-crea').hidden = true; d.querySelector('#bd-pronto').hidden = false;
    d.querySelector('.att-frase').textContent = '✓ ' + r.frase;
    const testo = `${r.frase}: ${r.descr}. Formazione gratuita e open source in radiologia con casi reali. #radiologia #formazionemedica`;
    const u = encodeURIComponent(r.link), t = encodeURIComponent(testo);
    const link = { linkedin: `https://www.linkedin.com/sharing/share-offsite/?url=${u}`, facebook: `https://www.facebook.com/sharer/sharer.php?u=${u}`,
      whatsapp: `https://wa.me/?text=${encodeURIComponent(testo + ' ' + r.link)}`, telegram: `https://t.me/share/url?url=${u}&text=${t}` };
    d.querySelectorAll('[data-s]').forEach((a) => { a.href = link[a.dataset.s]; if (a.dataset.s === 'linkedin' || a.dataset.s === 'facebook') a.onclick = () => { copia(`${testo} ${r.link}`); }; });
    d.querySelector('#bd-copia').onclick = async () => msg(await copia(r.link) ? 'Link copiato.' : r.link);
    const al = d.querySelector('#bd-altro'); if (al) al.onclick = () => navigator.share({ title: 'Quiz Radiologia', text: testo, url: r.link }).catch(() => {});
  };
}

// immagine del badge disegnata su canvas (stessi colori delle anteprime: blu notte, oro, azzurro)
function righe(ctx, testo, max) {
  const parole = String(testo).split(/\s+/), out = []; let r = '';
  for (const p of parole) { const prova = r ? r + ' ' + p : p; if (ctx.measureText(prova).width > max && r) { out.push(r); r = p; } else r = prova; }
  if (r) out.push(r); return out;
}
export function disegna(b, nome, formato = 'storia') {
  const W = 1080, H = formato === 'storia' ? 1920 : 1080, c = document.createElement('canvas'); c.width = W; c.height = H;
  const x = c.getContext('2d'), F = (p, s) => `${p} ${s}px Inter, system-ui, -apple-system, "Segoe UI", sans-serif`;
  x.fillStyle = '#0f172a'; x.fillRect(0, 0, W, H);
  const cy = formato === 'storia' ? 640 : 330, R = formato === 'storia' ? 230 : 160;
  x.strokeStyle = 'rgba(56,189,248,.07)'; x.lineWidth = 3;
  for (let r = R + 60; r < 1400; r += 90) { x.beginPath(); x.arc(W / 2, cy, r, 0, Math.PI * 2); x.stroke(); }
  // nastri
  for (const s of [-1, 1]) {
    x.fillStyle = s < 0 ? '#2563eb' : '#1d4ed8'; x.beginPath();
    x.moveTo(W / 2 + s * R * .2, cy + R * .4); x.lineTo(W / 2 + s * R * .62, cy + R * 1.5); x.lineTo(W / 2 + s * R * .4, cy + R * 1.38); x.lineTo(W / 2 + s * R * .28, cy + R * 1.65); x.lineTo(W / 2 - s * R * .1, cy + R * .55); x.fill();
  }
  const alone = x.createRadialGradient(W / 2, cy, R * .6, W / 2, cy, R * 1.5); alone.addColorStop(0, 'rgba(245,197,66,.35)'); alone.addColorStop(1, 'rgba(245,197,66,0)');
  x.fillStyle = alone; x.beginPath(); x.arc(W / 2, cy, R * 1.5, 0, Math.PI * 2); x.fill();
  x.fillStyle = '#c8901a'; x.beginPath();
  for (let i = 0; i < 64; i++) { const a = -Math.PI / 2 + i * Math.PI / 32, rr = i % 2 ? R * .93 : R; x[i ? 'lineTo' : 'moveTo'](W / 2 + rr * Math.cos(a), cy + rr * Math.sin(a)); }
  x.fill();
  const oro = x.createRadialGradient(W / 2 - R * .3, cy - R * .32, R * .05, W / 2, cy, R * .88); oro.addColorStop(0, '#fff6d5'); oro.addColorStop(.55, '#f5c542'); oro.addColorStop(1, '#c8901a');
  x.fillStyle = oro; x.beginPath(); x.arc(W / 2, cy, R * .87, 0, Math.PI * 2); x.fill();
  x.strokeStyle = '#fde68a'; x.lineWidth = 6; x.beginPath(); x.arc(W / 2, cy, R * .75, 0, Math.PI * 2); x.stroke();
  x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = `${Math.round(R * .78)}px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif`; x.fillText(b.icona, W / 2, cy + R * .04);
  // testi
  x.textBaseline = 'alphabetic';
  let y = formato === 'storia' ? 200 : 90;
  x.fillStyle = '#38bdf8'; x.font = F(700, 34); x.fillText('BADGE · QUIZ RADIOLOGIA', W / 2, y);
  y = cy + R * 1.65 + (formato === 'storia' ? 130 : 95);
  x.fillStyle = '#fbbf24'; x.font = F(800, formato === 'storia' ? 64 : 50);
  for (const r of righe(x, titolo(b), W - 140).slice(0, 3)) { x.fillText(r, W / 2, y); y += formato === 'storia' ? 76 : 60; }
  y += formato === 'storia' ? 30 : 6;
  x.fillStyle = '#ffffff'; x.font = F(700, formato === 'storia' ? 56 : 42); x.fillText(nome, W / 2, y, W - 120);
  { const st = formato === 'storia';
    y += st ? 80 : 56; x.fillStyle = '#cbd5e1'; x.font = F(400, st ? 38 : 30);
    for (const r of righe(x, b.descr.charAt(0).toUpperCase() + b.descr.slice(1) + (mese(b.data) ? ` · ${mese(b.data)}` : ''), W - 180).slice(0, st ? 4 : 2)) { x.fillText(r, W / 2, y); y += st ? 52 : 40; } }
  x.fillStyle = '#38bdf8'; x.font = F(800, formato === 'storia' ? 62 : 46); x.fillText('radio-quiz.it', W / 2, H - (formato === 'storia' ? 190 : 80));
  x.fillStyle = '#94a3b8'; x.font = F(400, formato === 'storia' ? 30 : 24);
  x.fillText('Formazione gratuita e open source in radiologia · scopo formativo', W / 2, H - (formato === 'storia' ? 130 : 40), W - 80);
  return c;
}
async function scaricaImmagine(b, nome, formato) {
  try { await document.fonts?.load('800 40px Inter'); } catch {}
  const c = disegna(b, nome, formato), url = c.toDataURL('image/png');
  const a = document.createElement('a'); a.href = url; a.download = `badge-${b.id}-${formato}.png`; document.body.append(a); a.click(); a.remove();
}

// ---------------- badge nuovi: avviso dopo una risposta (quelli già visti sono ricordati in questo browser)
const chiaveVisti = () => `rq-badge-${A.UTENTE?.id || ''}`;
function visti() { try { return JSON.parse(localStorage.getItem(chiaveVisti()) || 'null'); } catch { return null; } }
function ricorda(l) { try { localStorage.setItem(chiaveVisti(), JSON.stringify(l.filter((b) => b.ottenuto).map((b) => b.id))); } catch {} }
export async function controllaNuovi() {
  if (!A.UTENTE?.id || A.ADMIN) return;
  let d; try { d = await A.getJSON('/api/io/badge'); } catch { return; }
  if (!d.personale) return;
  const prima = visti(), ott = d.badge.filter((b) => b.ottenuto);
  ricorda(d.badge);
  if (prima === null) { if (ott.length) avviso(`🏅 Hai già ${ott.length} ${ott.length === 1 ? 'badge' : 'badge'} da condividere.`, null); return; }
  const nuovi = ott.filter((b) => !prima.includes(b.id));
  if (nuovi.length) { DATI = d; avviso(nuovi.length === 1 ? `🏅 Nuovo badge: «${titolo(nuovi[0])}»` : `🏅 ${nuovi.length} nuovi badge: ${nuovi.slice(0, 3).map((b) => `«${titolo(b)}»`).join(', ')}${nuovi.length > 3 ? '…' : ''}`, nuovi.length === 1 ? nuovi[0] : null); }
}
function avviso(testo, b) {
  document.querySelector('#bd-avviso')?.remove();
  const el = document.createElement('div'); el.id = 'bd-avviso'; el.className = 'bd-avviso'; el.setAttribute('role', 'status');
  el.innerHTML = `<p>${A.esc(testo)}</p><p class="riga">${b ? '<button type="button" class="primary piccolo" data-c>📤 Condividi</button> ' : ''}<a class="btn ghost piccolo" href="#/badge">I miei badge</a> <button type="button" class="ghost piccolo" data-x aria-label="Chiudi">✕</button></p>`;
  document.body.append(el);
  el.querySelector('[data-x]').onclick = () => el.remove();
  el.querySelector('a').onclick = () => el.remove();
  const c = el.querySelector('[data-c]'); if (c) c.onclick = () => { el.remove(); condividi(b); };
  setTimeout(() => el.remove(), 15000);
}
