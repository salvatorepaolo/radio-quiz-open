// condividi-gioco.js (30/12/2026): tasto «Condividi» dei giochi senza account («Il turno», «Imprevisti!» e le versioni per i TSRM), nella
// pagina di inizio e nel risultato. WhatsApp ha un tasto suo, sempre in vista; «Altro» apre le app del telefono o, sul computer, gli altri social. Il sito non
// pubblica nulla da solo. Sul sito pubblico il link è /c/<gioco> (logica.mjs: anteprima con immagine); altrove l'indirizzo della pagina.
const T = (a, b) => (document.documentElement.lang === 'en' ? b : a);
const TESTI = {
  turno: ['Dieci referti in 60 minuti, con casi veri. Ma ci sono gli imprevisti: il chirurgo di corsa, il ladro di merendine, il gatto dal soffitto… Si gioca subito, senza iscriversi.', 'Ten reports in 60 minutes, with real cases. But expect the unexpected: the surgeon in a hurry, the snack thief, the cat from the ceiling… Play right away, no sign-up.'],
  'turno-tsrm': ['Il turno del TSRM: otto esami veri da controllare in 45 minuti, mentre in sala succede di tutto. Si gioca subito, senza iscriversi.', 'The radiographer\'s shift: eight real exams to check in 45 minutes, while everything happens around you. Play right away, no sign-up.'],
  imprevisti: ['Otto imprevisti in ospedale, 45 secondi l\'uno: tu che cosa faresti? Si gioca subito, senza iscriversi.', 'Eight unexpected events in a hospital, 45 seconds each: what would you do? Play right away, no sign-up.'],
  tsrm: ['Imprevisti! TSRM: oggi il tecnico di radiologia sei tu. Otto imprevisti, 45 secondi l\'uno. Si gioca subito, senza iscriversi.', 'Unexpected! Radiographers: today you are the radiographer. Eight events, 45 seconds each. Play right away, no sign-up.'],
};
const VIE = [['linkedin', 'LinkedIn'], ['facebook', 'Facebook'], ['telegram', 'Telegram'], ['x', 'X'], ['email', 'Email']];
export function linkGioco(gioco, da, sfida = '') {
  if (!/^(www\.)?radio-quiz\.it$|^localhost$/.test(location.hostname)) return `${location.origin}/#/giochi/${gioco}${sfida ? `/${sfida}` : ''}`;
  return `${location.origin}/c/${gioco}?da=${da}${sfida ? `&s=${encodeURIComponent(sfida)}` : ''}${T('', '&lang=en')}`;
}
// aggiunge il tasto dentro «dove»; con sfida (e il suo testo) il link ripete la stessa partita
export function tastoCondividi(dove, gioco, { sfida = '', testo = '' } = {}) {
  if (!dove || !TESTI[gioco]) return; dove.querySelector(':scope>.condividi-gioco')?.remove();
  const frase = (testo || TESTI[gioco][T(0, 1)]).trim(), link = (da) => linkGioco(gioco, da, sfida), u = (da) => encodeURIComponent(link(da)), t = encodeURIComponent(frase), d = document.createElement('div'); d.className = 'condividi-gioco no-tr';
  const vie = { whatsapp: `https://wa.me/?text=${encodeURIComponent(`${frase} ${link('whatsapp')}`)}`, linkedin: `https://www.linkedin.com/sharing/share-offsite/?url=${u('linkedin')}`, facebook: `https://www.facebook.com/sharer/sharer.php?u=${u('facebook')}`, telegram: `https://t.me/share/url?url=${u('telegram')}&text=${t}`, x: `https://x.com/intent/post?text=${t}&url=${u('x')}`, email: `mailto:?subject=${encodeURIComponent('Quiz Radiologia')}&body=${encodeURIComponent(`${frase}\n\n${link('email')}`)}` };
  d.innerHTML = `<p class="cg-tit"><b>${sfida ? T('Fallo provare a un collega', 'Let a colleague try it') : T('Conosci qualcuno che deve provarlo?', 'Know someone who should try it?')}</b></p><div class="cg-riga"><a class="btn cg-wa" data-v="whatsapp" target="_blank" rel="noopener"><svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path fill="currentColor" d="M12 2a10 10 0 0 0-8.6 15L2 22l5.200-1.300A10 10 0 1 0 12 2z"/><path fill="#0b6b3a" d="M8.700 6.800c-.6 0-1.700.9-1.700 2.500 0 3.300 4.300 7.800 7.700 7.800 1.700 0 2.500-1.200 2.500-1.900 0-.4-2.300-1.600-2.700-1.600-.5 0-.9 1.300-1.400 1.300-.8 0-3.300-2.300-3.300-3.100 0-.4 1.100-.9 1.100-1.500 0-.4-1-3.500-2.200-3.500z"/></svg> ${T('Condividi su WhatsApp', 'Share on WhatsApp')}</a><button type="button" class="ghost cg-apri" aria-expanded="false">📤 ${T('Altro', 'More')}</button></div><div class="cg-vie" hidden>${VIE.map(([k, n]) => `<a class="btn ghost" data-v="${k}"${k === 'email' ? '' : ' target="_blank" rel="noopener"'}>${n}</a>`).join('')}<button type="button" class="ghost" data-copia>🔗 ${T('Copia il link', 'Copy link')}</button></div><p class="cg-msg muted small" role="status"></p>`;
  const msg = d.querySelector('.cg-msg'), copia = async (x, m) => { try { await navigator.clipboard.writeText(x); msg.textContent = m; } catch { msg.textContent = x; } }, apri = d.querySelector('.cg-apri'), pan = d.querySelector('.cg-vie');
  d.querySelectorAll('[data-v]').forEach((a) => { const k = a.dataset.v; a.href = vie[k]; if (k === 'linkedin' || k === 'facebook') a.addEventListener('click', () => { copia(frase, T('Testo copiato: incollalo nel post.', 'Text copied: paste it into the post.')); }); });
  d.querySelector('[data-copia]').onclick = () => copia(link('copia'), T('Link copiato ✓', 'Link copied ✓'));
  const mostra = (si) => { pan.hidden = !si; apri.setAttribute('aria-expanded', String(si)); };
  apri.onclick = async () => {
    if (pan.hidden && navigator.share && matchMedia('(pointer:coarse)').matches) { try { await navigator.share({ title: 'Quiz Radiologia', text: frase, url: link('app') }); return; } catch (e) { if (e?.name === 'AbortError') return; } }
    mostra(pan.hidden);
  };
  dove.append(d);
}
