// aggiornamenti-onprem.js (8/12/2026): solo nella versione on premise e solo per l'amministratore. Il server controlla ogni
// giorno i rilasci pubblici (onprem/server.mjs, GET /aggiornamenti); se c'è una versione più nuova qui compare un avviso
// con il comando per aggiornare sul server. «✕» lo nasconde fino alla versione successiva.
const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const CHIAVE = 'rq-aggiornamento-nascosto';
export async function controlla() {
  try {
    const ist = await (await fetch('/api/istanza', { credentials: 'same-origin' })).json();
    if (!ist?.onprem) return;
    sicurezza().catch(() => {});   // 9/12: vulnerabilità note dei componenti
    if (document.getElementById('avviso-aggiornamento')) return;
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

// ---- 9/12/2026 sicurezza dei componenti: vulnerabilità note (database pubblico OSV) delle librerie del server, del browser e
// dei pacchetti del sistema dell'immagine (onprem/vulnerabilita.mjs, GET /vulnerabilita). Voce «Sicurezza dei componenti» nel
// menu Gestione; avviso in alto solo per le critiche o gravi con una correzione disponibile (✕ lo nasconde fino a un elenco diverso).
const CHIAVE_V = 'rq-vulnerabilita-nascoste';
const COLORE = { critica: '#b3261e', alta: '#d9480f', media: '#b08900', bassa: '#5c7c5c', 'non indicata': '#777' };
const data = (t) => { try { return new Date(t).toLocaleString(document.documentElement.lang === 'en' ? 'en-GB' : 'it-IT'); } catch { return t || ''; } };
async function leggi(ora = false) { const r = await fetch('/vulnerabilita' + (ora ? '?ora=1' : ''), { credentials: 'same-origin', cache: 'no-store' }); return r.ok ? r.json() : null; }
async function sicurezza() {
  const g = [...document.querySelectorAll('#menu-gestione .mg-gruppo')].find((x) => /Piattaforma|Platform/.test(x.querySelector('.mg-tit')?.textContent || ''));
  if (g && !document.getElementById('mg-sicurezza')) {
    const a = document.createElement('a'); a.id = 'mg-sicurezza'; a.href = '#';
    a.innerHTML = '<span class="mg-ic" style="--c:#2f7d4f">🛡</span><span class="mg-t"><b>Sicurezza dei componenti</b><small>vulnerabilità note e versioni che le correggono</small></span>';
    a.addEventListener('click', (e) => { e.preventDefault(); document.getElementById('menu-gestione')?.removeAttribute('open'); apriSicurezza(); });
    g.appendChild(a);
  }
  const v = await leggi(); const r = v?.rapporto; if (!r) return;
  // avviso solo per le critiche e gravi con una correzione già pubblicata (quelle senza restano nell'elenco)
  const gravi = r.vulnerabilita.filter((x) => (x.gravita === 'critica' || x.gravita === 'alta') && x.corretta?.length);
  const firma = gravi.map((x) => x.pacchetto + '|' + x.id).sort().join(',');
  if (!gravi.length || document.getElementById('avviso-vulnerabilita')) return;
  try { if (localStorage.getItem(CHIAVE_V) === firma) return; } catch {}
  const d = document.createElement('div'); d.id = 'avviso-vulnerabilita'; d.className = 'avviso-aggiornamento'; d.setAttribute('role', 'status');
  d.innerHTML = `<span>🛡 <b>${gravi.length} ${gravi.length === 1 ? 'vulnerabilità grave con correzione disponibile' : 'vulnerabilità gravi con correzione disponibile'}</b> (${esc(r.riassunto)})</span> <span>Si correggono con un aggiornamento della piattaforma.</span>
    <a href="#" class="dett">Dettagli</a> <button type="button" class="piccolo" aria-label="Chiudi">✕</button>`;
  d.querySelector('.dett').addEventListener('click', (e) => { e.preventDefault(); apriSicurezza(); });
  d.querySelector('button').addEventListener('click', () => { try { localStorage.setItem(CHIAVE_V, firma); } catch {} d.remove(); });
  document.body.prepend(d);
}
export async function apriSicurezza() {
  let dlg = document.getElementById('dlg-sicurezza');
  if (!dlg) { dlg = document.createElement('dialog'); dlg.id = 'dlg-sicurezza'; dlg.className = 'dlg-esporta dlg-sicurezza'; document.body.appendChild(dlg); }
  const mostra = (v, msg = '') => {
    const r = v?.rapporto;
    const righe = (r?.pacchetti || []).map((e) => `<tr><td><b style="color:${COLORE[e.gravita] || '#777'}">${esc(e.gravita)}</b></td><td>${esc(e.pacchetto)}</td><td>${esc(e.versione)}</td>
      <td>${e.corretta ? `<b>${esc(e.corretta)}</b>` : 'non ancora disponibile'}</td><td class="small">${esc(e.dove)}</td>
      <td class="small">${e.ids.slice(0, 4).map((i) => `<a href="https://osv.dev/vulnerability/${encodeURIComponent(i)}" target="_blank" rel="noopener">${esc(i)}</a>`).join(' ')}${e.ids.length > 4 ? ' …' : ''}</td></tr>`).join('');
    dlg.innerHTML = `<h3>🛡 Sicurezza dei componenti</h3>
      <p class="small muted">Vulnerabilità note delle librerie del server e del browser e dei pacchetti del sistema di questa installazione (versione ${esc(v?.versione || '?')}), dal database pubblico <a href="https://osv.dev" target="_blank" rel="noopener">OSV</a>. A OSV vanno solo nomi e versioni dei componenti, nessun dato. Controllo automatico una volta al giorno.</p>
      ${!v ? '<p>Controllo non disponibile.</p>' : !v.attivo ? '<p>Controllo spento (VULNERABILITA=0 o server senza Internet).</p>' : v.errore ? `<p class="errore">Ultimo controllo non riuscito: ${esc(v.errore)}</p>` : !r ? '<p>Primo controllo in corso…</p>'
        : `<p><b>${esc(r.riassunto)}</b> · ${esc(data(r.controllato))}</p>${righe ? `<div class="tab-scorre"><table class="pers-tab"><tr><th>Gravità</th><th>Pacchetto</th><th>In uso</th><th>Corretta in</th><th>Dove</th><th>Identificativi</th></tr>${righe}</table></div>
          <p class="small muted">Le librerie non si aggiornano una per una sull\'installazione: si correggono con una nuova versione della piattaforma, che aggiorna le librerie dopo averle provate, poi <code>./aggiorna.sh</code> sul server. Gravità dal punteggio CVSS v3 o dal bollettino.</p>` : ''}`}
      <p class="stato">${esc(msg)}</p>
      <p><button type="button" class="primary" id="sic-ora">Ricontrolla ora</button> <button type="button" class="ghost" id="sic-chiudi">Chiudi</button></p>`;
    dlg.querySelector('#sic-chiudi').onclick = () => dlg.close();
    dlg.querySelector('#sic-ora').onclick = async (e) => { e.target.disabled = true; mostra(await leggi(true).catch(() => null), ''); };
  };
  mostra(null, 'Leggo…'); if (!dlg.open) dlg.showModal();
  mostra(await leggi().catch(() => null));
}
