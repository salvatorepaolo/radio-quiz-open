// 27/12/2026 domanda ponte: dopo la correzione, tre campi di vetrino alla stessa scala; si sceglie quello che corrisponde alla
// lesione vista in radiologia. Non cambia il punteggio e non si salva niente. Caricato da app.js solo quando il caso ce l'ha.
export function mostraPonte(p, { box, esc, coppie, mostra, finita }) {
  if (!box || !p?.opzioni?.length) return;
  const giri = p.opzioni.map((o, i) => ({ ...o, i })); for (let k = giri.length - 1; k > 0; k--) { const j = Math.floor(Math.random() * (k + 1)); [giri[k], giri[j]] = [giri[j], giri[k]]; }
  const el = document.createElement('section'); el.className = 'ponte'; el.id = 'q-ponte'; el.setAttribute('aria-labelledby', 'q-ponte-t');
  const foto = (o) => `<img src="/img/ponte/${esc(o.img)}.webp" width="960" height="540" alt="" decoding="async">`;
  el.innerHTML = `<h3 id="q-ponte-t">🔬 Dalla radiologia al vetrino</h3><p class="ponte-dom">${esc(p.domanda)}</p>
    <p class="muted small">Non cambia il punteggio. I tre campi hanno la stessa scala (0,5 mm).</p>
    <div class="ponte-campi">${giri.map((o, k) => `<button type="button" class="ponte-campo" data-k="${k}" aria-label="Scegli il campo ${'ABCD'[k]}">${foto(o)}<b aria-hidden="true">${'ABCD'[k]}</b></button>`).join('')}</div>
    <button type="button" class="ghost piccolo ponte-salta">Preferisco vedere subito la spiegazione</button>`;
  const fine = (scelta) => {
    const ok = scelta === p.giusta, voce = (o, k) => (o.i === p.giusta || o.i === scelta) ? `<li class="${o.i === p.giusta ? 'ok' : 'ko'}">${foto(o)}<p><b>${'ABCD'[k]} · <span>${o.i === p.giusta ? 'Il tessuto giusto' : 'La tua scelta'}</span></b><br><span>${esc(o.testo)}</span></p></li>` : '';
    const ord = giri.map((o, k) => [o, k]).sort((a, b) => (b[0].i === p.giusta) - (a[0].i === p.giusta));
    el.innerHTML = `<h3 id="q-ponte-t">🔬 Dalla radiologia al vetrino</h3>${scelta == null ? '' : `<p class="ponte-esito ${ok ? 'ok' : 'ko'}" role="status">${ok ? '✓ Giusto' : '✗ Non è questo'}</p>`}
      <ul class="ponte-lista">${ord.map(([o, k]) => voce(o, k)).join('')}</ul><p>${esc(p.perche)}</p>
      ${coppie.length ? '<button type="button" class="ponte-vai">◧ Vedi il vetrino accanto all\'esame</button>' : ''}
      <p class="muted small">Vetrini letti con l'intelligenza artificiale, non ancora confermati da un patologo.</p>`;
    el.querySelector('.ponte-vai')?.addEventListener('click', () => mostra(coppie[0]));
    finita(); el.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  };
  el.querySelectorAll('.ponte-campo').forEach((b) => { b.onclick = () => fine(giri[+b.dataset.k].i); });
  el.querySelector('.ponte-salta').onclick = () => fine(null);
  const disc = box.querySelector('.esito-discussione'), prima = disc?.previousElementSibling?.tagName === 'H3' ? disc.previousElementSibling : disc;
  if (prima) prima.before(el); else box.append(el);
}
