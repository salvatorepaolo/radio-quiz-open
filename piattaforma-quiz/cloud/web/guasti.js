// guasti.js (30/12/2026): gioco «Il turno», guasti che si sentono davvero: mentre si legge un caso le immagini vanno a scatti, il monitor si
// spegne quasi del tutto, il mouse impazzisce o parte un aggiornamento. Durano al massimo mezzo minuto, sono solo un velo sopra il
// visualizzatore (immagini, misure e risposte non cambiano) e una scritta dice che è il gioco. Solo dati e disegno: i tempi li decide turno.js.
import { suona, suonaRisposta } from './suoni.js';
const T = (a, b) => (document.documentElement.lang === 'en' ? b : a);
export const GUASTI = {
  lente: { ico: '🐌', s: 30, n: ['Immagini a scatti', 'Images stuttering'], d: ['La rete arranca: le immagini arrivano quando vogliono loro.', 'The network is struggling: images arrive when they feel like it.'] },
  buio: { ico: '🌑', s: 28, n: ['Il monitor si è scurito', 'The monitor has gone dark'], d: ['La luminosità è scesa da sola. I grigi scuri sono spariti.', 'The brightness dropped by itself. The dark greys are gone.'] },
  mouse: { ico: '🐭', s: 26, n: ['Il mouse è impazzito', 'The mouse has gone mad'], d: ['La freccia trema e la rotella va al contrario.', 'The pointer shakes and the wheel runs backwards.'] },
  // 31/12: guasti del monitor. Disegni fermi, senza lampeggi. La scelta giusta è cambiare postazione (AAPM Report 270)
  righe: { mon: 1, ico: '🖥', s: 30, n: ['Righe sul monitor', 'Lines on the monitor'], d: ['Sullo schermo sono comparse delle righe. Sulle immagini non ci sono: è il monitor.', 'Lines have appeared on the screen. They are not in the images: it is the monitor.'] },
  pixel: { mon: 1, ico: '🖥', s: 30, n: ['Pixel bloccati', 'Stuck pixels'], d: ['Alcuni punti restano accesi e altri spenti, anche se scorri le immagini. Uno sembra proprio un nodulo.', 'Some dots stay on and others off, even when you scroll. One looks just like a nodule.'] },
  tinta: { mon: 1, ico: '🖥', s: 30, n: ['Il monitor è diventato verde', 'The monitor has turned green'], d: ['I grigi non sono più grigi. Il paziente sta bene, il monitor no.', 'The greys are no longer grey. The patient is fine, the monitor is not.'] },
  chiaro: { mon: 1, ico: '🖥', s: 30, n: ['Luminosità sbagliata', 'Wrong brightness'], d: ['Lo schermo è troppo chiaro: i grigi vicini sembrano tutti uguali.', 'The screen is too bright: neighbouring greys all look the same.'] },
  spento: { mon: 1, ico: '🖥', s: 30, n: ['Uno dei due monitor si è spento', 'One of the two monitors is off'], d: ['Metà delle immagini è sparita. L\'altra metà ti guarda.', 'Half of the images are gone. The other half is looking at you.'] },
  aggiorna: { ico: '🔄', s: 16, n: ['Aggiornamento in corso', 'Update in progress'], d: ['Non spegnere il computer. Passo 3 di 417.', 'Do not turn off your computer. Step 3 of 417.'] },
};
let G = null;
export const guastoAttivo = () => !!G;
export const guastoAdatto = (tipo) => (tipo === 'mouse' && !matchMedia('(pointer:fine)').matches ? 'buio' : GUASTI[tipo] ? tipo : 'lente');   // col dito il mouse non c'è
// riquadro delle immagini: tutti i disegni grandi visibili nel visualizzatore
function riquadro() {
  const l = [...document.querySelectorAll('.viewer canvas')].map((c) => c.getBoundingClientRect()).filter((r) => r.width > 150 && r.height > 120); if (!l.length) return null;
  const x = Math.max(0, Math.min(...l.map((r) => r.left))), y = Math.max(0, Math.min(...l.map((r) => r.top))), w = Math.min(innerWidth, Math.max(...l.map((r) => r.right))) - x, h = Math.min(innerHeight, Math.max(...l.map((r) => r.bottom))) - y; return w > 150 && h > 90 ? { x, y, w, h } : null;
}
export const guastoVisibile = () => !!riquadro();   // immagini fuori dallo schermo: il guasto aspetta, non va perso
export function fermaGuasto() {
  const g = G; G = null; if (!g) return; clearInterval(g.crono); for (const [ev, f] of g.ascolti) removeEventListener(ev, f, true);
  document.body.classList.remove('guasto-mouse'); g.freccia?.remove(); g.el.remove(); g.fine?.();
}
// disegno fisso sopra le immagini per i guasti del monitor: posizioni in percentuale, sempre le stesse durante il guasto
function difetto(tipo) {
  const c = (n, f) => Array.from({ length: n }, (_, i) => f(i)).join(''), r = (a, b) => (a + Math.random() * (b - a)).toFixed(1);
  if (tipo === 'righe') return `<svg width="100%" height="100%">${c(7, (i) => `<rect x="${r(4, 94)}%" y="0" width="${i % 3 ? 2 : 5}" height="100%" fill="${['#39e07a', '#e0409a', '#e8f1ff', '#111'][i % 4]}" opacity=".8"/>`)}<rect x="0" y="${r(25, 70)}%" width="100%" height="4" fill="#e8f1ff" opacity=".75"/></svg>`;
  if (tipo === 'pixel') return `<svg width="100%" height="100%">${c(26, (i) => `<rect x="${r(6, 94)}%" y="${r(8, 92)}%" width="3" height="3" fill="${['#fff', '#f33', '#3f6', '#000', '#36f'][i % 5]}"/>`)}<circle cx="${r(32, 68)}%" cy="${r(45, 68)}%" r="6" fill="#f4f6f8"/></svg>`;
  return '';
}
export function avviaGuasto(tipo, fine, { tsrm = false, scelta = null } = {}) {
  const q = riquadro(); if (G || !q) return false;
  tipo = guastoAdatto(tipo); const x = GUASTI[tipo], k = T(0, 1), el = document.createElement('div'), calmo = matchMedia('(prefers-reduced-motion:reduce)').matches; el.className = `guasto no-tr${x.mon ? ' g-mon' : ''} g-${tipo}`;
  el.innerHTML = `<div class="g-velo" aria-hidden="true">${difetto(tipo)}<span class="g-carico"></span></div><section class="g-carta" role="status"><b>${x.ico} ${x.n[k]}</b> <span class="g-tempo"></span><p>${x.d[k]}</p><div>${x.mon ? `<button type="button" data-cambio>🖥 ${T('Cambio postazione e chiamo l\'assistenza', 'I switch workstation and call support')}</button><button type="button" data-avanti>${tsrm ? T('Controllo le immagini lo stesso', 'I check the images anyway') : T('Referto lo stesso', 'I report anyway')}</button></div><div hidden>` : ''}<button type="button" data-colpo>👊 ${T('Un colpetto al monitor', 'Tap the monitor')}</button><button type="button" data-ass>📞 ${T('Chiama l\'assistenza', 'Call support')}</button></div><small>${T('È il gioco: il tuo computer sta bene.', 'It is the game: your computer is fine.')}</small></section>`;
  const g = G = { el, fino: Date.now() + x.s * 1e3, da: Date.now(), ascolti: [], fine }, dir = (t) => { el.querySelector('p').textContent = t; };
  const batti = () => {
    if (G !== g) return; const ora = Date.now(), r = riquadro(); if (!r || ora >= g.fino || !location.hash.startsWith('#/caso/')) { if (r && ora >= g.fino) suona('giusto'); fermaGuasto(); return; }
    Object.assign(el.style, { left: `${r.x}px`, top: `${r.y}px`, width: `${r.w}px`, height: `${r.h}px` }); el.querySelector('.g-tempo').textContent = `${Math.ceil((g.fino - ora) / 1e3)} s`;
    if (tipo === 'lente') { const f = (ora - g.da) % 4200, su = f < 2600; el.classList.toggle('chiuso', su); if (su) el.querySelector('.g-carico').textContent = `${T('Carico le immagini…', 'Loading images…')} ${Math.min(99, Math.round(f / 26))}%`; }
    if (tipo === 'aggiorna') el.querySelector('.g-carico').textContent = `${Math.min(99, Math.round((ora - g.da) / (g.fino - g.da) * 100))}%`;
  };
  const ascolta = (ev, f) => { addEventListener(ev, f, { capture: true, passive: false }); g.ascolti.push([ev, f]); };
  if (tipo === 'mouse') {
    const rifatti = new WeakSet(), dentro = (e) => e.target?.closest?.('.viewer') && e.target.tagName === 'CANVAS';
    ascolta('wheel', (e) => { if (rifatti.has(e) || !dentro(e)) return; e.preventDefault(); e.stopImmediatePropagation(); const n = new WheelEvent('wheel', { bubbles: true, cancelable: true, clientX: e.clientX, clientY: e.clientY, deltaY: -e.deltaY, deltaMode: e.deltaMode, ctrlKey: e.ctrlKey }); rifatti.add(n); e.target.dispatchEvent(n); });
    if (!calmo) {
      const f = g.freccia = document.createElement('div'); f.className = 'g-freccia'; f.setAttribute('aria-hidden', 'true'); f.innerHTML = '<svg viewBox="0 0 24 24" width="26" height="26"><path d="M4 2l15 12-7 1 4 7-3 1-4-7-5 5z" fill="#fff" stroke="#111" stroke-width="1.4"/></svg>'; document.body.append(f); document.body.classList.add('guasto-mouse');
      ascolta('pointermove', (e) => { f.hidden = !dentro(e); const t = Date.now() / 90; f.style.transform = `translate(${e.clientX + Math.sin(t) * 24}px,${e.clientY + Math.cos(t * 1.3) * 20}px)`; });
    }
  }
  // monitor: una scelta sola, con il perché e la fonte; chi va avanti si tiene il difetto fino alla fine
  if (x.mon) {
    const FONTE = 'Bevins NB, et al. AAPM Report 270. Med Phys 2020;47:e920-e928. doi:10.1002/mp.14227', scegli = (v, t) => { el.querySelectorAll('[data-cambio],[data-avanti]').forEach((b) => { b.disabled = true; }); suonaRisposta(v); dir(t); const s = document.createElement('small'); s.textContent = FONTE; el.querySelector('.g-carta p').after(s); if (v) { el.classList.add('g-risolto'); g.fino = Date.now() + 7e3; } else g.fino = Math.max(g.fino, Date.now() + 9e3); scelta?.(v); };
    el.querySelector('[data-cambio]').onclick = () => scegli(1, tsrm ? T('✓ Giusto: su un monitor così un\'immagine mossa può sembrare buona. Cartello «fuori uso» e controllo di qualità.', '✓ Right: on a monitor like this a blurred image can look fine. "Out of use" sign and a quality check.') : T('✓ Giusto: su un monitor così non si referta. Cartello «fuori uso» e controllo di qualità prima di riusarlo.', '✓ Right: you do not report on a monitor like this. "Out of use" sign and a quality check before using it again.'));
    el.querySelector('[data-avanti]').onclick = () => scegli(0, tsrm ? T('✗ Meglio di no: rischi di tenere un\'immagine da rifare, o di rifarne una buona. Si cambia postazione.', '✗ Better not: you may keep an image that needs repeating, or repeat a good one. Switch workstation.') : T('✗ Meglio di no: un difetto dello schermo può nascondere una lesione, o inventarne una. Si cambia postazione.', '✗ Better not: a screen defect can hide a lesion, or invent one. Switch workstation.'));
  }
  el.querySelector('[data-colpo]').onclick = (e) => { e.currentTarget.disabled = true; suona('entra'); if (Math.random() < 0.35) { suonaRisposta(1); g.fino = Date.now() + 900; dir(T('Incredibile: ha funzionato. Non dirlo a nessuno.', 'Incredible: it worked. Do not tell anyone.')); } else { g.fino += 5e3; dir(T('Adesso è peggio di prima. Si sente anche un ronzio.', 'Now it is worse than before. There is also a hum.')); } };
  el.querySelector('[data-ass]').onclick = (e) => { e.currentTarget.disabled = true; suona('rispondi'); g.fino = Math.min(g.fino, Date.now() + 8e3); dir(T('«Ha provato a spegnere e riaccendere?» Arrivano tra otto secondi.', '"Have you tried turning it off and on again?" They will be there in eight seconds.')); };
  document.body.append(el); g.crono = setInterval(batti, 120); batti(); suona('lento'); return true;
}
