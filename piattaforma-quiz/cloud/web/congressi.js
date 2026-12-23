// Congressi e lezioni in aula (6/12/2026): il relatore sottopone i casi a una platea che risponde dal telefono.
// Pagine: #/congressi (le mie sessioni, nuova sessione), #/congressi/<codice> (regia, anche dal telefono),
// #/congresso/<codice> (platea, senza accesso), #/congresso/<codice>/schermo (proiettore), #/congresso (inserisci il codice).
// Le immagini del caso si mostrano sul proiettore con il visualizzatore del relatore: la platea risponde alle domande.
// Regole sul server: api/congressi.mjs. Si carica solo quando serve (app.js, caricaCongressi). Niente import './app.js'.
let A = null;
export const collega = (p) => { A = p; };
const corpo = () => A.$('#congresso-corpo');
const e = (s) => A.esc(s);
const LETTERE = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
const urlSessione = (c) => `${location.origin}/#/congresso/${c}`;
let giro = null;   // interrogazione periodica in corso: { chiave, timer }
function ferma() { if (giro?.timer) clearTimeout(giro.timer); giro = null; }
// ripete fn ogni ms finché la pagina resta quella (hash invariato); più lento se la scheda è nascosta
function ripeti(fn, ms) {
  ferma(); const chiave = location.hash, g = { chiave }; giro = g;
  const passo = async () => {
    if (giro !== g || location.hash !== chiave) return;
    try { await fn(); g.errori = 0; } catch { g.errori = (g.errori || 0) + 1; }
    if (giro !== g || location.hash !== chiave) return;
    g.timer = setTimeout(passo, document.hidden ? ms * 4 : ms * Math.min(4, 1 + (g.errori || 0)));
  };
  passo();
}
async function pubblico(url, corpo_) {
  const r = await fetch(url, corpo_ ? { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(corpo_), cache: 'no-store' } : { cache: 'no-store' });
  let j = null; try { j = await r.json(); } catch {}
  if (!r.ok) { const x = new Error(j?.errore || `errore ${r.status}`); x.stato = r.status; throw x; }
  return j;
}
// identificativo casuale del browser: nessun dato personale, serve solo a contare una risposta per persona
function mioPid() {
  try { let p = localStorage.getItem('rq-cg-pid'); if (!/^[a-z0-9]{12,40}$/.test(p || '')) { p = [...crypto.getRandomValues(new Uint8Array(16))].map((b) => (b % 36).toString(36)).join(''); localStorage.setItem('rq-cg-pid', p); } return p; }
  catch { return (mioPid.m ||= [...crypto.getRandomValues(new Uint8Array(16))].map((b) => (b % 36).toString(36)).join('')); }
}
const leggi = (k, d = '') => { try { return localStorage.getItem(k) ?? d; } catch { return d; } };
const scrivi = (k, v) => { try { localStorage.setItem(k, v); } catch {} };
async function qrSvg(testo, cella = 6) {
  const { default: qrcode } = await import('./lib/qrcode.mjs');
  const q = qrcode(0, 'M'); q.addData(testo); q.make();
  return q.createSvgTag({ cellSize: cella, margin: 2, scalable: true });
}
function stile() {
  if (document.getElementById('cg-stile')) return;
  const s = document.createElement('style'); s.id = 'cg-stile';
  s.textContent = `
.cg{max-width:760px;margin:0 auto;padding:12px}
.cg h2{margin:.2em 0 .4em}
.cg .cg-card{background:var(--pan);border:1px solid var(--bord);border-radius:14px;padding:14px;margin:10px 0}
.cg .cg-codice{font:700 2.1rem/1 ui-monospace,Menlo,monospace;letter-spacing:.18em}
.cg .cg-riga{display:flex;gap:8px;flex-wrap:wrap;align-items:center}
.cg .cg-spazio{flex:1}
.cg .cg-big{font-size:1.05rem;padding:.75em 1.1em;border-radius:12px;min-height:48px}
.cg .cg-opz{display:flex;gap:10px;align-items:flex-start;width:100%;text-align:left;padding:12px;border:2px solid var(--bord);border-radius:12px;background:var(--pan2);color:var(--txt);margin:7px 0;font-size:1rem;line-height:1.35;cursor:pointer;min-height:52px}
.cg .cg-opz .cg-l{flex:0 0 auto;width:28px;height:28px;border-radius:50%;display:grid;place-items:center;background:var(--bord);font-weight:700}
.cg .cg-opz.cg-sel{border-color:var(--acc);background:color-mix(in srgb,var(--acc) 16%,var(--pan2))}
.cg .cg-opz.cg-sel .cg-l{background:var(--acc);color:#fff}
.cg .cg-opz.giusta{border-color:var(--ok)} .cg .cg-opz.giusta .cg-l{background:var(--ok);color:#fff}
.cg .cg-opz.sbagliata{border-color:var(--ko)} .cg .cg-opz.sbagliata .cg-l{background:var(--ko);color:#fff}
.cg .cg-opz:disabled{cursor:default;opacity:1}
.cg .cg-barra{height:8px;border-radius:5px;background:var(--bord);margin-top:6px;overflow:hidden}
.cg .cg-barra>i{display:block;height:100%;background:var(--acc)}
.cg .cg-opz.giusta .cg-barra>i{background:var(--ok)}
.cg .cg-pct{font-weight:700;margin-left:auto;padding-left:8px;white-space:nowrap}
.cg .cg-sez{margin:14px 0 2px;font-weight:700;color:var(--mut);font-size:.9rem;text-transform:uppercase;letter-spacing:.04em}
.cg .cg-fondo{position:sticky;bottom:0;padding:10px 0;background:linear-gradient(transparent,var(--bg) 30%)}
.cg .cg-fondo button{width:100%}
.cg .cg-qr svg{width:100%;height:auto;background:#fff;border-radius:10px}
.cg .cg-qr{max-width:220px}
.cg table.cg-cl{width:100%;border-collapse:collapse}.cg table.cg-cl td{padding:6px 4px;border-bottom:1px solid var(--bord)}
.cg .cg-lista label{display:flex;gap:8px;align-items:flex-start;padding:7px 4px;border-bottom:1px solid var(--bord)}
.cg .cg-lista{max-height:50vh;overflow:auto}
.cg-schermo{max-width:none;padding:2vw;font-size:clamp(16px,1.6vw,30px)}
.cg-schermo .cg-griglia{display:grid;grid-template-columns:minmax(220px,24vw) 1fr;gap:3vw;align-items:start}
.cg-schermo .cg-qr{max-width:none}
.cg-schermo .cg-codice{font-size:3.4em}
.cg-schermo .cg-opz{font-size:1em;padding:.6em .8em}
.cg-schermo .cg-opz .cg-l{width:1.6em;height:1.6em}
@media (max-width:700px){.cg-schermo .cg-griglia{grid-template-columns:1fr}.cg .cg-codice{font-size:1.7rem}}
`;
  document.head.appendChild(s);
}

// ---------------------------------------------------------------- relatore: elenco e nuova sessione
export async function apriElenco() {
  ferma(); stile();
  const el = corpo(); el.innerHTML = '<div class="cg"><p class="muted">Carico…</p></div>';
  let mie = []; try { mie = await A.getJSON('/api/congressi'); } catch (x) { if (x instanceof A.NonAutorizzato) return; }
  if (!A.ELENCO.length) await A.caricaElencoDati().catch(() => {});
  const casi = A.ELENCO.filter((c) => !c.schedaVetrino);
  const scelti = [];
  el.innerHTML = `<div class="cg">
    <h2>🎤 Congressi e lezioni in aula</h2>
    <p class="muted">Proietti i casi con il visualizzatore; la platea risponde dal telefono inquadrando il QR, senza iscriversi. Tu guidi dalla regia, anche dal telefono: mostri la risposta con la distribuzione delle scelte e passi al caso successivo.</p>
    <div class="cg-card"><h3 style="margin-top:0">Nuova sessione</h3>
      <label>Titolo <input id="cg-titolo" maxlength="120" placeholder="es. Congresso regionale di radiologia · Urgenze addominali" style="width:100%"></label>
      <p class="small muted" style="margin:.6em 0 .3em">Casi (da 1 a 40, nell'ordine in cui li scegli): <b id="cg-n">0</b> scelti</p>
      <input id="cg-cerca" type="search" placeholder="Cerca per titolo, distretto, metodica…" style="width:100%">
      <div class="cg-lista" id="cg-lista"></div>
      <div class="cg-riga" style="margin-top:10px"><button class="primary cg-big" id="cg-crea" type="button">Crea la sessione</button><span id="cg-msg" class="small"></span></div>
    </div>
    <h3>Le mie sessioni</h3>
    ${mie.length ? mie.map((s) => `<div class="cg-card cg-riga"><div><b>${e(s.titolo)}</b><div class="small muted">codice <b>${e(s.codice)}</b> · ${s.n} ${s.n === 1 ? 'caso' : 'casi'} · ${e(String(s.creata).slice(0, 10))} · ${s.fase === 'fine' ? 'conclusa' : s.fase === 'attesa' ? 'non ancora avviata' : `caso ${s.idx + 1}`}</div></div><span class="cg-spazio"></span>
      <a class="btn" href="#/congressi/${e(s.codice)}">🎛 Regia</a><a class="btn ghost" href="#/congresso/${e(s.codice)}/schermo" target="_blank" rel="noopener">📺 Schermo</a></div>`).join('') : '<p class="muted">Nessuna sessione per ora.</p>'}
  </div>`;
  const disegna = () => {
    const f = A.normal(A.$('#cg-cerca').value);
    const l = casi.filter((c) => !f || A.normal(`${c.id} ${c.titolo} ${c.distretto} ${c.modalita} ${c.quesito || ''}`).includes(f)).slice(0, 300);
    A.$('#cg-lista').innerHTML = l.map((c) => `<label><input type="checkbox" data-id="${e(c.id)}" ${scelti.includes(c.id) ? 'checked' : ''}>
      <span>${scelti.includes(c.id) ? `<b>${scelti.indexOf(c.id) + 1}.</b> ` : ''}${e(c.titolo)} <span class="small muted">· <span>${e(c.modalita || '')}</span> <span>${e(c.distretto || '')}</span>${c.visibile === false ? ' · <span>bozza</span>' : ''}</span></span></label>`).join('') || '<p class="muted small">Nessun caso.</p>';
    A.$('#cg-n').textContent = scelti.length;
    A.$('#cg-lista').querySelectorAll('input').forEach((x) => { x.onchange = () => { const id = x.dataset.id, i = scelti.indexOf(id); if (x.checked && i < 0) scelti.push(id); if (!x.checked && i >= 0) scelti.splice(i, 1); disegna(); }; });
  };
  A.$('#cg-cerca').oninput = disegna; disegna();
  A.$('#cg-crea').onclick = async () => {
    const msg = A.$('#cg-msg'); msg.textContent = '';
    try { const r = await A.postJSON('/api/congressi', { titolo: A.$('#cg-titolo').value, casi: scelti }); location.hash = '#/congressi/' + r.codice; }
    catch (x) { if (!(x instanceof A.NonAutorizzato)) { msg.className = 'small ko'; msg.textContent = x.message; } }
  };
}

// barre delle scelte: per il relatore e lo schermo (con le giuste segnate quando servono)
function opzioniConBarre(caso, perOpzione, giuste, mostraGiuste) {
  let sez = -1;
  return (caso.opzioni || []).map((o, i) => {
    const z = Number.isInteger(o.sezione) ? o.sezione : -1, testa = z !== sez && caso.sezioni?.[z] ? `<div class="cg-sez">${e(caso.sezioni[z].nome)}</div>` : ''; sez = z;
    const p = perOpzione?.[i] ?? 0, ok = mostraGiuste && giuste?.includes(i);
    return `${testa}<div class="cg-opz${ok ? ' giusta' : ''}"><span class="cg-l">${LETTERE[i] || i + 1}</span><span style="flex:1">${e(o.testo)}${perOpzione ? `<div class="cg-barra"><i style="width:${p}%"></i></div>` : ''}</span>${perOpzione ? `<span class="cg-pct">${p}%</span>` : ''}</div>`;
  }).join('');
}

// ---------------------------------------------------------------- relatore: regia (anche dal telefono)
export async function apriRegia(c) {
  ferma(); stile(); c = String(c).toUpperCase();
  const el = corpo(); el.innerHTML = '<div class="cg"><p class="muted">Carico la regia…</p></div>';
  let ultimo = '';
  const comando = async (azione, extra = {}) => { try { await A.postJSON(`/api/congressi/${c}/comando`, { azione, ...extra }); ultimo = ''; await aggiorna(); } catch (x) { if (!(x instanceof A.NonAutorizzato)) A.avvisoBreve(x.message); } };
  const qr = await qrSvg(urlSessione(c)).catch(() => '');
  async function aggiorna() {
    const r = await A.getJSON(`/api/congressi/${c}/regia`);
    const chiave = JSON.stringify([r.idx, r.fase, r.partecipanti, r.dal_vivo, r.classifica?.length, r.classifica?.[0]]);
    if (chiave === ultimo) return; ultimo = chiave;
    const caso = r.caso, n = r.casi.length, ultimoCaso = r.idx >= n - 1;
    const pulsanti = r.fase === 'attesa' ? '<button class="primary cg-big" data-a="avvia">▶ Avvia il primo caso</button>'
      : r.fase === 'domanda' ? '<button class="primary cg-big" data-a="rivela">✔ Mostra la risposta</button>'
        : r.fase === 'risposta' ? `<button class="primary cg-big" data-a="avanti">${ultimoCaso ? '🏁 Concludi e mostra la classifica' : '→ Caso successivo'}</button>`
          : '<button class="cg-big" data-a="riapri">↺ Riapri la sessione</button>';
    el.innerHTML = `<div class="cg">
      <div class="cg-riga"><a href="#/congressi" class="small">← Le mie sessioni</a><span class="cg-spazio"></span><span class="small muted">${r.partecipanti} ${r.partecipanti === 1 ? 'partecipante' : 'partecipanti'}</span></div>
      <h2>${e(r.titolo)}</h2>
      <div class="cg-card cg-riga"><div><div class="small muted">Per partecipare: inquadra il QR o apri</div><div><b>${e(location.host)}/#/congresso/${e(c)}</b></div><div class="cg-codice">${e(c)}</div></div><span class="cg-spazio"></span><div class="cg-qr" style="width:120px">${qr}</div></div>
      <div class="cg-riga">
        <a class="btn" href="#/congresso/${e(c)}/schermo" target="rq-schermo">📺 Schermo per il proiettore</a>
        ${caso ? `<a class="btn" href="#/caso/${encodeURIComponent(caso.id)}" target="rq-immagini">🖼 Immagini del caso</a>` : ''}
      </div>
      <div class="cg-card">
        <div class="cg-riga"><b>${r.fase === 'fine' ? 'Sessione conclusa' : r.fase === 'attesa' ? 'Pronta: la platea vede «in attesa»' : `Caso ${r.idx + 1} di ${n}`}</b><span class="cg-spazio"></span>
          ${r.fase === 'domanda' ? `<span class="badge">${r.dal_vivo.risposte} ${r.dal_vivo.risposte === 1 ? 'risposta' : 'risposte'}</span>` : ''}</div>
        ${caso && r.fase !== 'fine' ? `<p style="margin:.4em 0"><b>${e(caso.titolo)}</b>${r.casiInfo?.[r.idx]?.titolo_interno ? `<br><span class="small muted">${e(r.casiInfo[r.idx].titolo_interno)}</span>` : ''}</p>
          ${caso.domanda ? `<p class="small">${e(caso.domanda)}</p>` : ''}
          ${opzioniConBarre(caso, r.dal_vivo.perOpzione, caso.corrette, true)}
          <p class="small muted">In verde le risposte giuste (le vedi solo tu finché non le mostri).</p>` : ''}
        <div class="cg-riga" style="margin-top:10px">${pulsanti}<span class="cg-spazio"></span>
          ${r.fase !== 'attesa' && r.idx > 0 && r.fase !== 'fine' ? '<button class="ghost" data-a="indietro" title="Torna al caso precedente">◀</button>' : ''}
          ${r.fase !== 'fine' && r.fase !== 'attesa' ? '<button class="ghost" data-a="fine">■ Termina</button>' : ''}</div>
      </div>
      ${r.classifica?.length ? `<div class="cg-card"><h3 style="margin-top:0">Classifica (casi già mostrati)</h3><table class="cg-cl">${r.classifica.slice(0, 10).map((p) => `<tr><td>${p.posto}.</td><td>${e(p.nome)}</td><td style="text-align:right"><b>${p.punti}</b> <span class="small muted">· ${p.perfette} perfette</span></td></tr>`).join('')}</table></div>` : ''}
      <details class="cg-card"><summary>Vai a un caso</summary>${r.casiInfo.map((x, i) => `<div class="cg-riga" style="padding:5px 0;border-bottom:1px solid var(--bord)"><span>${i + 1}. ${e(x.titolo)}</span><span class="cg-spazio"></span><button class="ghost piccolo" data-vai="${i}">vai</button></div>`).join('')}</details>
    </div>`;
    el.querySelectorAll('[data-a]').forEach((b) => { b.onclick = () => { b.disabled = true; comando(b.dataset.a); }; });
    el.querySelectorAll('[data-vai]').forEach((b) => { b.onclick = () => comando('vai', { idx: Number(b.dataset.vai) }); });
  }
  try { await aggiorna(); } catch (x) { if (x instanceof A.NonAutorizzato) return; el.innerHTML = `<div class="cg"><p class="ko">${e(x.message)}</p><p><a href="#/congressi">← Le mie sessioni</a></p></div>`; return; }
  ripeti(aggiorna, 1500);
}

// ---------------------------------------------------------------- platea (telefono) e schermo del proiettore
export async function apriPubblico(c, sotto = '') {
  ferma(); stile();
  if (!c) return inserisciCodice();
  c = String(c).toUpperCase();
  if (sotto === 'schermo') return apriSchermo(c);
  const el = corpo(), pid = mioPid();
  let nome = leggi('rq-cg-nome'), dentro = leggi('rq-cg-dentro-' + c) === '1', chiave = '', scelte = new Set(), inviate = false, stato = null;
  const entra = () => {
    el.innerHTML = `<div class="cg"><div class="cg-card">
      <h2 style="margin-top:0">Partecipa alla sessione</h2><div class="cg-codice" style="margin:.2em 0 .5em">${e(c)}</div>
      <label>Soprannome per la classifica (facoltativo)<input id="cg-nome" maxlength="30" value="${e(nome)}" placeholder="es. Dr. Rossi o un nickname" autocomplete="nickname" style="width:100%;font-size:1.1rem;padding:.6em"></label>
      <p class="small muted">Non serve iscriversi. Il soprannome si vede in classifica: non scrivere dati di pazienti.</p>
      <button class="primary cg-big" id="cg-entra" type="button" style="width:100%">Entra</button></div></div>`;
    window.scrollTo(0, 0);
    A.$('#cg-entra').onclick = () => { nome = A.$('#cg-nome').value.trim().slice(0, 30); scrivi('rq-cg-nome', nome); scrivi('rq-cg-dentro-' + c, '1'); dentro = true; chiave = ''; ripeti(aggiorna, 2000); };
  };
  const invia = async () => {
    const b = A.$('#cg-invia'); if (!b) return; b.disabled = true; const m = A.$('#cg-esito');
    try { await pubblico(`/api/congressi/${c}/risposta`, { pid, nome, idx: stato.idx, scelte: [...scelte] }); inviate = true; m.className = 'small ok'; m.textContent = '✓ Risposta inviata: puoi cambiarla finché il relatore non mostra la soluzione.'; }
    catch (x) { m.className = 'small ko'; m.textContent = x.message; }
    b.disabled = false; b.textContent = inviate ? 'Aggiorna la risposta' : 'Invia la risposta';
  };
  const disegnaDomanda = (s) => {
    const caso = s.caso; let sez = -1;
    el.innerHTML = `<div class="cg">
      <div class="cg-riga small muted"><span>${e(s.titolo)}</span><span class="cg-spazio"></span><span>Caso ${s.idx + 1} di ${s.n}</span></div>
      <h2>${e(caso.titolo)}</h2>
      ${caso.quesito ? `<p class="small"><b>Quesito:</b> ${e(caso.quesito)}</p>` : ''}
      ${caso.anamnesi ? `<details class="small"><summary>Storia clinica</summary><p>${e(caso.anamnesi)}</p></details>` : ''}
      <p><b>${e(caso.domanda || 'Scegli le risposte corrette (anche più di una).')}</b></p>
      <p class="small muted">Le immagini sono sullo schermo della sala.</p>
      ${caso.opzioni.map((o, i) => { const z = Number.isInteger(o.sezione) ? o.sezione : -1, t = z !== sez && caso.sezioni?.[z] ? `<div class="cg-sez">${e(caso.sezioni[z].nome)}${caso.sezioni[z].singola ? ' · una sola' : ''}</div>` : ''; sez = z;
        return `${t}<button type="button" class="cg-opz${scelte.has(i) ? ' cg-sel' : ''}" data-i="${i}" data-z="${z}"><span class="cg-l">${LETTERE[i] || i + 1}</span><span>${e(o.testo)}</span></button>`; }).join('')}
      <div class="cg-fondo"><button class="primary cg-big" id="cg-invia" type="button">${inviate ? 'Aggiorna la risposta' : 'Invia la risposta'}</button><div id="cg-esito" class="small" aria-live="polite">${inviate ? '✓ Risposta inviata: puoi cambiarla finché il relatore non mostra la soluzione.' : ''}</div></div>
    </div>`;
    el.querySelectorAll('.cg-opz').forEach((b) => { b.onclick = () => {
      const i = Number(b.dataset.i), z = Number(b.dataset.z), singola = z >= 0 && caso.sezioni?.[z]?.singola;
      if (singola) { caso.opzioni.forEach((o, k) => { if ((Number.isInteger(o.sezione) ? o.sezione : -1) === z && k !== i) scelte.delete(k); }); }
      if (scelte.has(i)) scelte.delete(i); else scelte.add(i);
      el.querySelectorAll('.cg-opz').forEach((x) => x.classList.toggle('cg-sel', scelte.has(Number(x.dataset.i))));
    }; });
    A.$('#cg-invia').onclick = () => { if (!scelte.size) { A.$('#cg-esito').className = 'small ko'; A.$('#cg-esito').textContent = 'Scegli almeno una risposta.'; return; } invia(); };
  };
  const disegnaSoluzione = (s) => {
    const caso = s.caso, so = s.soluzione, mie = new Set(s.mia?.scelte || []); let sez = -1;
    el.innerHTML = `<div class="cg">
      <div class="cg-riga small muted"><span>${e(s.titolo)}</span><span class="cg-spazio"></span><span>Caso ${s.idx + 1} di ${s.n}</span></div>
      <h2>${e(caso.titolo)}</h2>
      ${so.mio ? `<div class="cg-card"><b>${so.mio.perfetta ? '🎯 Perfetta!' : `Il tuo punteggio: ${so.mio.punteggio}/100`}</b>${s.mioPosto ? ` <span class="small muted">· ${s.mioPosto.posto}° su ${s.mioPosto.di} finora</span>` : ''}</div>` : '<p class="small muted">Non hai risposto a questo caso.</p>'}
      <p class="small muted">${so.risposte} ${so.risposte === 1 ? 'risposta' : 'risposte'} in sala · in verde le giuste${mie.size ? ', il cerchio pieno sono le tue scelte' : ''}</p>
      ${caso.opzioni.map((o, i) => { const z = Number.isInteger(o.sezione) ? o.sezione : -1, t = z !== sez && caso.sezioni?.[z] ? `<div class="cg-sez">${e(caso.sezioni[z].nome)}</div>` : ''; sez = z;
        const ok = so.corrette.includes(i), mia = mie.has(i);
        return `${t}<div class="cg-opz${ok ? ' giusta' : mia ? ' sbagliata' : ''}"><span class="cg-l">${mia ? '●' : (LETTERE[i] || i + 1)}</span><span style="flex:1">${e(o.testo)}${so.note?.[i] ? `<div class="small muted">${e(so.note[i])}</div>` : ''}<div class="cg-barra"><i style="width:${so.perOpzione[i] || 0}%"></i></div></span><span class="cg-pct">${so.perOpzione[i] || 0}%</span></div>`; }).join('')}
      ${so.spiegazione ? `<details class="cg-card" open><summary><b>Spiegazione</b></summary><p class="small">${e(so.spiegazione)}</p>${so.regola ? `<p class="small"><b>Da ricordare:</b> ${e(so.regola)}</p>` : ''}</details>` : ''}
      <p class="small muted">Aspetta il caso successivo: la pagina si aggiorna da sola.</p>
    </div>`;
  };
  const disegnaFine = (s) => {
    el.innerHTML = `<div class="cg"><h2>🏁 ${e(s.titolo)}</h2>
      ${s.mioPosto ? `<div class="cg-card"><div class="cg-codice" style="font-size:2.2rem">${s.mioPosto.posto}°</div><p>su ${s.mioPosto.di} ${s.mioPosto.di === 1 ? 'partecipante' : 'partecipanti'} · <b>${s.mioPosto.punti}</b> punti · ${s.mioPosto.perfette} risposte perfette su ${s.mioPosto.casi}</p></div>` : ''}
      ${s.classifica?.length ? `<div class="cg-card"><h3 style="margin-top:0">Classifica</h3><table class="cg-cl">${s.classifica.map((p) => `<tr><td>${p.posto}.</td><td>${e(p.nome)}</td><td style="text-align:right"><b>${p.punti}</b></td></tr>`).join('')}</table></div>` : ''}
      <p>Grazie per aver partecipato. Altri casi: <a href="#/">${e(location.host)}</a></p></div>`;
  };
  async function aggiorna() {
    let s; try { s = await pubblico(`/api/congressi/${c}/stato?pid=${pid}`); }
    catch (x) { if (x.stato === 404) { ferma(); el.innerHTML = `<div class="cg"><p class="ko">${e(x.message)}</p><p><a href="#/congresso">Inserisci un altro codice</a></p></div>`; return; } throw x; }
    stato = s;
    const k = `${s.idx}|${s.fase}`;
    if (k === chiave) {   // stessa fase: solo i numeri (le scelte non si toccano)
      const p = el.querySelector('[data-attesa-n]'); if (p) p.textContent = s.partecipanti;
      return;
    }
    if (!k.startsWith(chiave.split('|')[0] + '|') || s.fase === 'domanda') { scelte = new Set(s.mia?.scelte || []); inviate = !!s.mia; }
    chiave = k;
    if (s.fase === 'attesa') el.innerHTML = `<div class="cg"><div class="cg-card"><h2 style="margin-top:0">${e(s.titolo)}</h2>${s.relatore ? `<p class="muted">${e(s.relatore)}</p>` : ''}<p>Sei dentro. Il primo caso comparirà qui appena il relatore comincia.</p></div></div>`;
    else if (s.fase === 'domanda' && s.caso) disegnaDomanda(s);
    else if (s.fase === 'risposta' && s.caso && s.soluzione) disegnaSoluzione(s);
    else disegnaFine(s);
    window.scrollTo(0, 0);
  }
  if (!dentro) { entra(); return; }
  ripeti(aggiorna, 2000);
}
function inserisciCodice() {
  const el = corpo();
  el.innerHTML = `<div class="cg"><div class="cg-card"><h2 style="margin-top:0">🎤 Partecipa a una sessione</h2>
    <label>Codice mostrato in sala<input id="cg-cod" maxlength="6" autocapitalize="characters" autocomplete="off" inputmode="text" style="width:100%;font:700 1.8rem ui-monospace,monospace;letter-spacing:.2em;text-transform:uppercase;padding:.3em"></label>
    <button class="primary cg-big" id="cg-vai" type="button" style="width:100%;margin-top:10px">Entra</button></div></div>`;
  const vai = () => { const v = A.$('#cg-cod').value.trim().toUpperCase(); if (/^[A-Z0-9]{6}$/.test(v)) location.hash = '#/congresso/' + v; };
  A.$('#cg-vai').onclick = vai; A.$('#cg-cod').onkeydown = (ev) => { if (ev.key === 'Enter') vai(); };
}
async function apriSchermo(c) {
  const el = corpo(); let chiave = '';
  const qr = await qrSvg(urlSessione(c), 8).catch(() => '');
  async function aggiorna() {
    const s = await pubblico(`/api/congressi/${c}/stato`);
    const k = JSON.stringify([s.idx, s.fase, s.partecipanti, s.risposteCaso, s.soluzione?.perOpzione, s.classifica?.length]);
    if (k === chiave) return; chiave = k;
    const caso = s.caso;
    const destra = s.fase === 'attesa' ? `<h1 style="margin-top:0">${e(s.titolo)}</h1>${s.relatore ? `<p class="muted">${e(s.relatore)}</p>` : ''}<p>Inquadra il QR con il telefono per partecipare.</p>`
      : (s.fase === 'domanda' || s.fase === 'risposta') && caso ? `<div class="cg-riga muted"><span>${e(s.titolo)}</span><span class="cg-spazio"></span><span>Caso ${s.idx + 1} di ${s.n}</span></div>
          <h1 style="margin:.2em 0">${e(caso.titolo)}</h1>${caso.domanda ? `<p><b>${e(caso.domanda)}</b></p>` : ''}
          ${opzioniConBarre(caso, s.fase === 'risposta' ? s.soluzione?.perOpzione : null, s.soluzione?.corrette, s.fase === 'risposta')}
          <p class="muted">${s.fase === 'domanda' ? `${s.risposteCaso} ${s.risposteCaso === 1 ? 'risposta' : 'risposte'} · rispondete dal telefono` : `${s.soluzione?.risposte || 0} risposte · in verde le giuste`}</p>`
        : `<h1 style="margin-top:0">🏁 ${e(s.titolo)}</h1>${s.classifica?.length ? `<table class="cg-cl">${s.classifica.map((p) => `<tr><td>${p.posto}.</td><td>${e(p.nome)}</td><td style="text-align:right"><b>${p.punti}</b> <span class="muted">· ${p.perfette} perfette</span></td></tr>`).join('')}</table>` : '<p>Grazie!</p>'}`;
    el.innerHTML = `<div class="cg cg-schermo"><div class="cg-griglia">
      <div><div class="cg-qr">${qr}</div><p style="margin:.4em 0 0">${e(location.host)}</p><div class="cg-codice">${e(c)}</div>${s.partecipanti ? `<p class="muted">${s.partecipanti} ${s.partecipanti === 1 ? 'ha risposto' : 'hanno risposto'}</p>` : ''}
        <button class="ghost piccolo" id="cg-pieno" type="button">⛶ Schermo intero</button></div>
      <div>${destra}</div></div></div>`;
    A.$('#cg-pieno').onclick = () => document.documentElement.requestFullscreen?.().catch(() => {});
  }
  try { await aggiorna(); } catch (x) { el.innerHTML = `<div class="cg"><p class="ko">${e(x.message)}</p></div>`; return; }
  ripeti(aggiorna, 1500);
}
export const fermaCongressi = ferma;
