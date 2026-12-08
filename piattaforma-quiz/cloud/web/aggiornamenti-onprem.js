// aggiornamenti-onprem.js (8/12/2026): solo nella versione on premise e solo per l'amministratore. Il server controlla ogni
// giorno i rilasci pubblici (onprem/server.mjs, GET /aggiornamenti); se c'è una versione più nuova qui compare un avviso
// con il comando per aggiornare sul server. «✕» lo nasconde fino alla versione successiva.
const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const CHIAVE = 'rq-aggiornamento-nascosto';
export async function controlla() {
  try {
    const ist = await (await fetch('/api/istanza', { credentials: 'same-origin' })).json();
    if (!ist?.onprem || document.getElementById('avviso-aggiornamento')) return;
    const r = await fetch('/aggiornamenti', { credentials: 'same-origin', cache: 'no-store' });
    if (!r.ok) return;
    const a = await r.json(), v = a?.ultima?.versione;
    if (!a.disponibile || !/^\d+\.\d+$/.test(v || '')) return;
    try { if (localStorage.getItem(CHIAVE) === v) return; } catch {}
    const url = /^https:\/\/github\.com\//.test(a.ultima.url || '') ? a.ultima.url : 'https://github.com/salvatorepaolo/radio-quiz-open/releases';
    const d = document.createElement('div');
    d.id = 'avviso-aggiornamento'; d.className = 'avviso-aggiornamento'; d.setAttribute('role', 'status');
    d.innerHTML = `<span>⬆️ <b>È disponibile la versione ${esc(v)}</b> <span>(in uso: ${esc(a.versione)})</span></span>
      <span>Per aggiornare, sul server, nella cartella dell'installazione:</span> <code>./aggiorna.sh ${esc(v)}</code>
      <a href="${esc(url)}" target="_blank" rel="noopener">Novità</a>
      <button type="button" class="piccolo" aria-label="Chiudi">✕</button>`;
    d.querySelector('button').addEventListener('click', () => { try { localStorage.setItem(CHIAVE, v); } catch {} d.remove(); });
    document.body.prepend(d);
  } catch {}   // server senza Internet, versione cloud o client: niente avviso
}
