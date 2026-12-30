// Campanella delle notifiche (5/12/2026): ogni utente collegato vede le notifiche che gli mandano l'amministratore
// e i suoi docenti; docenti e amministratore le scrivono da qui (scheda «Scrivi») e vedono quelle inviate, con quante
// persone le hanno lette. Si carica dopo l'accesso (app.js, caricaNotifiche); il contatore si aggiorna ogni 3 minuti
// con la pagina in primo piano e quando si torna sulla pagina. API: /api/notifiche (logica.mjs).
let A = null;
export const collega = (p) => { A = p; };
export const NOMI_APP = ["getJSON","postJSON","ADMIN","DOCENTE","UTENTE","avvisoBreve"];

const OGNI = 3 * 60 * 1000;
let attivo = false, timer = null, dati = { elenco: [], nonLette: 0 }, scheda = 'ricevute', classi = null, persone = null, aperto = false, proposte = null, bozza = null;
const $ = (s, r = document) => r.querySelector(s);
const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const quando = (d) => {   // «oggi 14:05», «ieri 09:10», «3 dic 18:20»: il server scrive l'ora UTC, qui diventa quella locale
  const t = new Date(String(d || '').replace(' ', 'T') + 'Z'); if (isNaN(t)) return '';
  const g = (x) => `${x.getFullYear()}-${x.getMonth()}-${x.getDate()}`, ora = t.toTimeString().slice(0, 5);
  if (g(t) === g(new Date())) return `oggi ${ora}`; if (g(t) === g(new Date(Date.now() - 86400000))) return `ieri ${ora}`;
  return `${t.getDate()} ${['gen', 'feb', 'mar', 'apr', 'mag', 'giu', 'lug', 'ago', 'set', 'ott', 'nov', 'dic'][t.getMonth()]} ${ora}`;
};
const DEST = { tutti: 'tutti gli utenti', docenti: 'i docenti', iscritti: 'gli iscritti (non docenti)' };

export function attiva() {
  const box = $('#campanella'); if (!box) return;
  box.hidden = false;
  if (!attivo) {
    attivo = true;
    $('#btn-campanella').addEventListener('click', (e) => { e.stopPropagation(); aperto ? chiudi() : apri(); });
    document.addEventListener('click', (e) => { if (aperto && !e.target.closest('#campanella')) chiudi(); });
    document.addEventListener('keydown', (e) => { if (aperto && e.key === 'Escape') { chiudi(); $('#btn-campanella').focus(); } });
    document.addEventListener('visibilitychange', () => { if (attivo && !document.hidden) aggiorna(); });
    addEventListener('hashchange', daIndirizzo);
    navigator.serviceWorker?.addEventListener('message', messaggioSW);
  }
  scheda = 'ricevute'; classi = persone = proposte = bozza = null;
  clearInterval(timer); timer = setInterval(() => { if (!document.hidden) aggiorna(); }, OGNI);
  aggiorna().then(() => { daIndirizzo(); daNotificaSistema(); });
  riprendiPush().then(invitoApp).catch(() => {});
  if (A.DOCENTE) caricaProposte();
}
export function spegni() {
  fermaPush(); togliInvito(); proposte = bozza = null;
  clearInterval(timer); timer = null; chiudi(); dati = { elenco: [], nonLette: 0 }; classi = persone = null;
  const box = $('#campanella'); if (box) box.hidden = true; contatore();
}
// il link delle email porta a «#/notifiche»: apre la campanella sopra l'elenco dei casi
function daIndirizzo() { if (location.hash === '#/notifiche' && !$('#campanella')?.hidden) { history.replaceState(null, '', '#/'); dispatchEvent(new HashChangeEvent('hashchange')); apri(); } }

async function aggiorna() {
  if (!A || $('#campanella')?.hidden) return;
  try { dati = await A.getJSON('/api/notifiche', { cache: 'no-store' }); } catch { return; }
  contatore(); if (aperto) disegna();
}
function contatore() {
  const b = $('#btn-campanella'), n = dati.nonLette || 0, pronte = (A?.DOCENTE && proposte?.length) || 0, badge = $('#campanella .nt-badge'); if (!b || !badge) return;
  badge.hidden = !n && !pronte; badge.textContent = n > 9 ? '9+' : n ? String(n) : '✉'; badge.classList.toggle('nt-pronte', !n && !!pronte);
  const t = n ? `Notifiche: ${n} da leggere` : pronte ? 'Notifiche: ci sono avvisi pronti da mandare' : 'Notifiche';
  b.title = t; b.setAttribute('aria-label', t);
}
function apri() {
  aperto = true; $('#btn-campanella').setAttribute('aria-expanded', 'true');
  $('#pannello-notifiche').hidden = false; togliInvito(); disegna(); aggiorna(); if (A.DOCENTE) caricaProposte();
}
function chiudi() {
  aperto = false; const p = $('#pannello-notifiche'); if (p) p.hidden = true; $('#btn-campanella')?.setAttribute('aria-expanded', 'false');
}
async function segna(ids, tutte = false) {
  try { const r = await A.postJSON('/api/notifiche/letto', tutte ? { tutte: true } : { ids }); dati.nonLette = r.nonLette;
    for (const n of dati.elenco) if (tutte || ids.includes(n.id)) n.letta = true; contatore(); if (aperto) disegna(); } catch {}
}

function disegna() {
  const p = $('#pannello-notifiche'); if (!p) return;
  const doc = A.DOCENTE;
  const schede = doc ? `<div class="nt-schede" role="tablist">${[['ricevute', 'Ricevute'], ['proposte', proposte?.length ? `Da mandare (${proposte.length})` : 'Da mandare'], ['scrivi', '✉ Scrivi'], ['inviate', 'Inviate']].map(([k, t]) =>
    `<button type="button" role="tab" data-scheda="${k}" aria-selected="${scheda === k}" class="${scheda === k ? 'on' : ''}">${t}</button>`).join('')}</div>` : '';
  let corpo = '';
  if (scheda === 'ricevute' || !doc) corpo = ricevute() + bloccoPush();
  else if (scheda === 'proposte') corpo = daMandare();
  else if (scheda === 'scrivi') corpo = modulo();
  else corpo = inviate();
  p.innerHTML = `<div class="nt-testa"><h2>🔔 Notifiche</h2>${(scheda === 'ricevute' || !doc) && dati.nonLette ? '<button type="button" class="link nt-tutte">Segna tutte come lette</button>' : ''}</div>${schede}<div class="nt-corpo">${corpo}</div>`;
  p.querySelectorAll('[data-scheda]').forEach((b) => b.onclick = (e) => { e.stopPropagation(); scheda = b.dataset.scheda; bozza = null; disegna(); if (scheda === 'scrivi') preparaModulo(); });
  p.querySelectorAll('[data-prepara]').forEach((b) => b.onclick = (e) => { e.stopPropagation(); bozza = proposte.find((x) => x.chiave === b.dataset.prepara) || null; scheda = 'scrivi'; disegna(); preparaModulo(); });
  p.querySelectorAll('[data-scarta]').forEach((b) => b.onclick = async (e) => { e.stopPropagation(); b.disabled = true;
    try { await A.postJSON('/api/notifiche/scarta', { chiave: b.dataset.scarta }); proposte = proposte.filter((x) => x.chiave !== b.dataset.scarta); contatore(); disegna(); } catch (x) { b.disabled = false; alert(x.message); } });
  p.querySelector('.nt-tutte')?.addEventListener('click', () => segna([], true));
  p.querySelectorAll('.nt-v[data-id]').forEach((li) => li.addEventListener('click', (e) => {
    const n = dati.elenco.find((x) => x.id === li.dataset.id); if (!n) return;
    if (!n.letta) segna([n.id]);
    if (e.target.closest('a.nt-apri')) chiudi();
  }));
  p.querySelectorAll('[data-elimina]').forEach((b) => b.onclick = async () => {
    if (!confirm('Eliminare questa notifica? Sparisce anche per chi l\'ha ricevuta.')) return;
    try { await A.postJSON(`/api/notifiche/${b.dataset.elimina}/elimina`); await aggiorna(); } catch (e) { alert(e.message); }
  });
  p.querySelector('.nt-push-si')?.addEventListener('click', (e) => { e.stopPropagation(); attivaPush(); });
  p.querySelector('.nt-push-no')?.addEventListener('click', (e) => { e.stopPropagation(); disattivaPush(); });
  p.querySelectorAll('.nt-tipi input').forEach((c) => c.addEventListener('change', async () => {
    const spenti = [...p.querySelectorAll('.nt-tipi input:not(:checked)')].map((x) => x.dataset.tipo);
    try { push.spenti = (await A.postJSON('/api/notifiche/push/tipi', { spenti })).spenti; A.avvisoBreve?.('Scelta salvata.'); } catch (e) { c.checked = !c.checked; alert(e.message); }
  }));
  if (scheda === 'scrivi' && doc) legaModulo();
}
function ricevute() {
  if (!dati.elenco.length) return `<p class="nt-vuoto">Nessuna notifica. Qui arrivano gli avvisi ${A.ADMIN ? 'per gli utenti' : 'dei tuoi docenti e della piattaforma'}.</p>`;
  return `<ul class="nt-lista">${dati.elenco.map((n) => `<li class="nt-v${n.letta ? '' : ' nuova'}" data-id="${esc(n.id)}" tabindex="0">
    <div class="nt-riga"><b class="no-tr">${esc(n.titolo)}</b>${n.letta ? '' : '<span class="nt-pallino" aria-label="da leggere"></span>'}</div>
    ${n.testo ? `<p class="nt-testo no-tr">${esc(n.testo)}</p>` : ''}
    <div class="nt-piede"><span>${esc(n.da)} · ${esc(quando(n.data))}</span>${n.link ? `<a class="nt-apri" href="${esc(n.link)}">Apri →</a>` : ''}</div></li>`).join('')}</ul>`;
}
// 30/12: avvisi già scritti (sfida, lezione, esame, novità). Non partono da soli: chi scrive li apre, li corregge e li manda, o li scarta
const TIPI = { sfida: '🏆 Sfida', lezione: '🎓 Lezione', esame: '⏱ Esame', novita: '✨ Novità' };
async function caricaProposte() {
  try {
    const r = await A.getJSON('/api/notifiche/proposte', { cache: 'no-store' }), l = [...r.proposte];
    if (r.novita) { const n = await propostaNovita(r.novitaGestite).catch(() => null); if (n) l.push(n); }
    proposte = l;
  } catch { return; }
  contatore(); if (aperto && scheda !== 'scrivi') disegna();
}
// novità del sito degli ultimi 7 giorni, dopo l'ultima già mandata o scartata: una notifica sola. Le righe generiche sui casi restano fuori
async function propostaNovita(gestite) {
  const j = await (await fetch('/novita.json', { cache: 'no-cache' })).json();
  const ultima = Math.max(0, ...gestite.map((k) => Number(k.split(':')[1]) || 0)), limite = new Date(Date.now() - 7 * 86400000).toISOString().slice(0, 10);
  const p = (j.pubblicazioni || []).filter((x) => x.numero > ultima && String(x.data) >= limite), voci = [...new Set(p.flatMap((x) => x.voci || []).map((v) => v.it))].filter((v) => !/^Casi clinici nuovi/.test(v));
  if (!voci.length) return null;
  return { chiave: `novita:${Math.max(...p.map((x) => x.numero))}`, tipo: 'novita', data: String(p[0].data).slice(0, 10), a: 'tutti', link: '/novita.html', titolo: 'Novità su Quiz Radiologia',
    testo: voci.slice(0, 3).map((v) => `• ${v.length > 160 ? v.slice(0, 157) + '…' : v}`).join('\n') };
}
function daMandare() {
  const nota = '<p class="nt-vuoto">Avvisi già scritti per te: non parte nulla finché non lo mandi tu.</p>';
  if (!proposte?.length) return nota + '<p class="nt-vuoto">Niente da mandare per ora.</p>';
  return nota + `<ul class="nt-lista">${proposte.map((x) => `<li class="nt-v"><div class="nt-riga"><b class="no-tr">${esc(x.titolo)}</b><small class="nt-tipo">${TIPI[x.tipo] || ''}</small></div>
    <p class="nt-testo no-tr">${esc(x.testo)}</p><div class="nt-piede"><button type="button" class="link" data-scarta="${esc(x.chiave)}">Scarta</button>
      <button type="button" class="primary" data-prepara="${esc(x.chiave)}">Rivedi e manda</button></div></li>`).join('')}</ul>`;
}
function inviate() {
  const l = dati.inviate || [];
  if (!l.length) return '<p class="nt-vuoto">Non hai ancora mandato notifiche. Usa la scheda «✉ Scrivi».</p>';
  return `<ul class="nt-lista">${l.map((n) => `<li class="nt-v letta"><div class="nt-riga"><b class="no-tr">${esc(n.titolo)}</b></div>
    ${n.testo ? `<p class="nt-testo no-tr">${esc(n.testo)}</p>` : ''}
    <div class="nt-piede"><span>${A.ADMIN && n.da !== 'Amministratore' ? esc(n.da) + ' · ' : ''}${esc(quando(n.data))} · a ${esc(n.classe ? 'classe «' + n.classe + '»' : DEST[n.a] || 'persone scelte')}
      · letta da ${n.lette} su ${n.destinatari}${n.email ? ` · ✉ ${n.email} email` : ''}${n.push ? ` · 📲 ${n.push}` : ''}</span>
      <button type="button" class="link nt-elimina" data-elimina="${esc(n.id)}">Elimina</button></div></li>`).join('')}</ul>`;
}
function modulo() {
  const adm = A.ADMIN;
  const opz = adm ? [['tutti', 'Tutti gli utenti'], ['docenti', 'Solo i docenti'], ['iscritti', 'Solo gli iscritti (non docenti)'], ['classe', 'Una classe'], ['persone', 'Persone scelte']]
    : [['miei', 'Tutti quelli che mi hanno scelto come docente'], ['classe', 'Una mia classe'], ['persone', 'Persone scelte']];
  return `<form class="nt-modulo" novalidate>
    <label class="nt-campo">A chi<select name="a">${opz.map(([v, t]) => `<option value="${v}">${t}</option>`).join('')}</select></label>
    <label class="nt-campo nt-classe" hidden>Classe<select name="classe"><option value="">Carico le classi…</option></select></label>
    <fieldset class="nt-persone" hidden><legend>Persone</legend><input type="search" class="nt-cerca" placeholder="Cerca per nome" aria-label="Cerca per nome"><div class="nt-elenco-persone">Carico l'elenco…</div></fieldset>
    <label class="nt-campo">Titolo<input name="titolo" maxlength="120" required placeholder="Es. Lezione spostata a giovedì"></label>
    <label class="nt-campo">Testo <small>(facoltativo)</small><textarea name="testo" rows="4" maxlength="2000"></textarea></label>
    <label class="nt-campo">Collegamento <small>(facoltativo: una pagina del sito)</small><select name="link"><option value="">Nessuno</option>
      <option value="#/">Elenco dei casi</option><option value="#/allenamento">Allenamento</option><option value="#/programma">Programma</option><option value="#/progressi">I miei progressi</option><option value="#/sfide">Sfide</option><option value="#/stagione">La sfida a stagioni</option><option value="#/commentati">Casi commentati</option><option value="#/vetrini">Vetrini</option></select></label>
    <label class="nt-spunta"><input type="checkbox" name="email"> Manda anche per email (a chi accetta gli avvisi, al più 300 persone)</label>
    <p class="nt-msg" role="status"></p>
    <div class="nt-azioni"><button type="submit" class="primary">Invia la notifica</button></div></form>`;
}
async function preparaModulo() {
  try { if (!classi) classi = (await A.getJSON('/api/classi')).filter((c) => c.gestita); } catch { classi = []; }
  try { if (!persone) persone = await A.getJSON('/api/specializzandi'); } catch { persone = []; }
  if (aperto && scheda === 'scrivi') riempiModulo();
}
function riempiModulo() {
  const f = $('#pannello-notifiche .nt-modulo'); if (!f) return;
  const sc = f.querySelector('select[name="classe"]');
  if (classi) sc.innerHTML = classi.length ? classi.map((c) => `<option value="${esc(c.id)}">${esc(c.nome)} (${(c.membri || []).length})</option>`).join('') : '<option value="">Nessuna classe: creale nella pagina iniziale</option>';
  const ep = f.querySelector('.nt-elenco-persone');
  if (persone) ep.innerHTML = persone.length ? persone.map((x) => `<label data-nome="${esc(String(x.nome).toLowerCase())}"><input type="checkbox" value="${esc(x.id)}"> ${esc(x.nome)}${x.categoria ? ` <small>${esc(x.categoria)}</small>` : ''}</label>`).join('')
    : `<p class="muted">${A.ADMIN ? 'Nessun iscritto.' : 'Nessuno ti ha ancora scelto come docente.'}</p>`;
}
function legaModulo() {
  const f = $('#pannello-notifiche .nt-modulo'); if (!f) return;
  const mostra = () => { const a = f.a.value; f.querySelector('.nt-classe').hidden = a !== 'classe'; f.querySelector('.nt-persone').hidden = a !== 'persone'; };
  if (bozza) {   // avviso preparato: tutto si può cambiare prima di mandarlo
    f.a.value = bozza.a; f.titolo.value = bozza.titolo; f.testo.value = bozza.testo;
    if (![...f.link.options].some((o) => o.value === bozza.link)) f.link.add(new Option('La pagina di questo avviso', bozza.link));
    f.link.value = bozza.link;
  }
  f.a.onchange = mostra; mostra(); riempiModulo();
  f.querySelector('.nt-cerca').oninput = (e) => { const q = e.target.value.trim().toLowerCase(); f.querySelectorAll('.nt-elenco-persone label').forEach((l) => { l.hidden = q && !l.dataset.nome.includes(q); }); };
  f.onsubmit = async (e) => {
    e.preventDefault(); const msg = f.querySelector('.nt-msg'), btn = f.querySelector('button[type="submit"]');
    const corpo = { a: f.a.value, titolo: f.titolo.value.trim(), testo: f.testo.value, link: f.link.value, email: f.email.checked, ...(bozza ? { chiave: bozza.chiave } : {}) };
    if (corpo.titolo.length < 2) { msg.textContent = 'Scrivi il titolo della notifica.'; f.titolo.focus(); return; }
    if (corpo.a === 'classe') corpo.classe = f.classe.value;
    if (corpo.a === 'persone') { corpo.persone = [...f.querySelectorAll('.nt-elenco-persone input:checked')].map((x) => x.value); if (!corpo.persone.length) { msg.textContent = 'Scegli almeno una persona.'; return; } }
    if (['tutti', 'iscritti'].includes(corpo.a) && !confirm(`La notifica arriverà a ${DEST[corpo.a]}. Inviare?`)) return;
    btn.disabled = true; msg.textContent = 'Invio…';
    try { const r = await A.postJSON('/api/notifiche', corpo); A.avvisoBreve?.(r.email ? `Notifica inviata (e ${r.email} email).` : 'Notifica inviata.'); if (bozza) proposte = (proposte || []).filter((x) => x.chiave !== bozza.chiave); bozza = null; scheda = 'inviate'; await aggiorna(); disegna(); }
    catch (err) { msg.textContent = err.message; btn.disabled = false; }
  };
}

// ---- notifiche push sul dispositivo (5/12): anche a sito chiuso, con il service worker /sw.js e la chiave VAPID del sito.
// Si attivano per account e per dispositivo, solo con un clic dell'utente; il permesso del browser resta suo.
// All'uscita il dispositivo smette di riceverle; rientrando con lo stesso account si riattivano da sole.
let push = { chiave: '', stato: 'controllo', spenti: [] };   // stato: assenti | ios | bloccate | attive | spente | controllo
const pushChiave = () => `rq-push-${A?.UTENTE?.id || ''}`;
const pushVoluto = () => { try { return localStorage.getItem(pushChiave()) === '1'; } catch { return false; } };
const pushSegna = (on) => { try { on ? localStorage.setItem(pushChiave(), '1') : localStorage.removeItem(pushChiave()); } catch {} };
const supportaPush = () => 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
const iPhoneNonInstallato = () => /iPhone|iPad|iPod/.test(navigator.userAgent) && !(navigator.standalone || matchMedia('(display-mode: standalone)').matches);
const chiaveBin = (s) => { const b = atob(s.replace(/-/g, '+').replace(/_/g, '/') + '='.repeat((4 - s.length % 4) % 4)); return Uint8Array.from(b, (c) => c.charCodeAt(0)); };
async function registrazione() { return navigator.serviceWorker.getRegistration('/') .then((r) => r || navigator.serviceWorker.register('/sw.js', { scope: '/' })); }
async function statoPush() {
  if (!A?.UTENTE?.id || A.ADMIN) return (push.stato = 'assenti');
  if (!push.chiave) { try { const r = await A.getJSON('/api/notifiche/push'); push.chiave = r.chiave || ''; push.spenti = r.spenti || []; } catch { push.chiave = ''; } }
  if (!push.chiave) return (push.stato = 'assenti');
  if (!supportaPush()) return (push.stato = iPhoneNonInstallato() ? 'ios' : 'assenti');
  if (Notification.permission === 'denied') return (push.stato = 'bloccate');
  const r = await navigator.serviceWorker.getRegistration('/').catch(() => null), s = await r?.pushManager.getSubscription().catch(() => null);
  return (push.stato = s && Notification.permission === 'granted' && pushVoluto() ? 'attive' : 'spente');
}
async function iscrivi() {
  const r = await registrazione(); await navigator.serviceWorker.ready;
  const s = (await r.pushManager.getSubscription()) || await r.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: chiaveBin(push.chiave) });
  await A.postJSON('/api/notifiche/push', { iscrizione: s.toJSON() });
}
async function attivaPush() {
  // il permesso va chiesto subito, dentro il clic (Safari non lo concede dopo un'attesa)
  const permesso = Notification.permission === 'granted' ? 'granted' : await Notification.requestPermission();
  if (permesso !== 'granted') { push.stato = permesso === 'denied' ? 'bloccate' : 'spente'; rimandaInvito(); return disegna(); }
  try { await iscrivi(); pushSegna(true); push.stato = 'attive'; A.avvisoBreve?.('Notifiche attive su questo dispositivo.'); }
  catch (e) { push.stato = 'spente'; alert('Non riesco ad attivare le notifiche: ' + (e?.message || e)); }
  disegna();
}
async function disattivaPush(silenzioso = false) {
  pushSegna(false); rimandaInvito();
  try { const r = await navigator.serviceWorker.getRegistration('/'), s = await r?.pushManager.getSubscription();
    if (s) { if (!silenzioso) await A.postJSON('/api/notifiche/push/togli', { endpoint: s.endpoint }).catch(() => {}); await s.unsubscribe(); } } catch {}
  push.stato = 'spente'; if (!silenzioso) disegna();
}
// all'accesso: se l'account aveva attivato le notifiche su questo dispositivo, si riattivano senza chiedere di nuovo
async function riprendiPush() {
  await statoPush();
  if (push.stato === 'spente' && pushVoluto() && Notification.permission === 'granted') { try { await iscrivi(); push.stato = 'attive'; } catch {} }
  else if (push.stato === 'attive') iscrivi().catch(() => {});   // il server potrebbe non averla più (dispositivo tolto altrove)
  if (aperto) disegna();
}
// all'uscita: il dispositivo non riceve più le notifiche di questo account (un altro potrebbe entrare dallo stesso browser)
function fermaPush() {
  if (!supportaPush()) return;
  navigator.serviceWorker.getRegistration('/').then((r) => r?.pushManager.getSubscription()).then((s) => s?.unsubscribe()).catch(() => {});
  push = { chiave: '', stato: 'controllo', spenti: [] };
}
// ---- 30/12: app installata (schermata Home, Dock, desktop): alla prima apertura propone di attivare le notifiche, senza cercarle nella
// campanella. Il permesso si chiede solo dopo il clic. «Non ora» lo rimanda di 30 giorni; mai sopra un caso aperto
const daApp = () => navigator.standalone === true || matchMedia('(display-mode: standalone)').matches;
const chiaveInvito = () => `rq-push-invito-${A?.UTENTE?.id || ''}`;
const rimandaInvito = () => { try { localStorage.setItem(chiaveInvito(), String(Date.now())); } catch {} };
const rimandato = () => { try { return Date.now() - Number(localStorage.getItem(chiaveInvito()) || 0) < 30 * 86400000; } catch { return true; } };
function togliInvito() { $('#nt-invito')?.remove(); removeEventListener('hashchange', invitoApp); }
function invitoApp() {
  togliInvito();
  if (!daApp() || push.stato !== 'spente' || rimandato()) return;
  addEventListener('hashchange', invitoApp);
  if (/^#\/(caso|concorso|esame)/.test(location.hash)) return;
  const d = document.createElement('div'); d.id = 'nt-invito'; d.setAttribute('role', 'region'); d.setAttribute('aria-label', 'Notifiche');
  d.innerHTML = '<p><b>🔔 Vuoi ricevere gli avvisi?</b><span>Sfide, novità, nuove lezioni e messaggi dei tuoi docenti, anche ad app chiusa.</span></p><div><button type="button" class="ghost nt-inv-no">Non ora</button><button type="button" class="primary nt-inv-si">Attiva le notifiche</button></div>';
  d.querySelector('.nt-inv-no').onclick = () => { rimandaInvito(); togliInvito(); };
  d.querySelector('.nt-inv-si').onclick = () => { attivaPush(); togliInvito(); };
  document.body.appendChild(d);
}
const TIPI_PUSH = [['sfida', 'Nuovi casi della sfida'], ['lezione', 'Nuove lezioni'], ['novita', 'Novità del sito'], ['docente', 'Avvisi, lezioni ed esami dei tuoi docenti']];
function bloccoPush() {
  const t = {
    attive: '<span>📲 Notifiche attive su questo dispositivo, anche a sito chiuso.</span><button type="button" class="link nt-push-no">Disattiva</button>',
    spente: '<span>📲 Vuoi riceverle anche a sito chiuso, come un messaggio?</span><button type="button" class="nt-push-si">Attiva su questo dispositivo</button>',
    bloccate: '<span>📲 Le notifiche di questo sito sono bloccate nelle impostazioni del browser: sbloccale da lì per riceverle a sito chiuso.</span>',
    ios: '<span>📲 Su iPhone e iPad le notifiche arrivano dopo aver aggiunto il sito alla schermata Home (Condividi → «Aggiungi alla schermata Home»): aprilo da lì e attivale.</span>',
  }[push.stato];
  // 30/12: che cosa ricevere sul telefono. Vale per l'account, su tutti i suoi dispositivi; nella campanella resta tutto
  const scelte = push.stato === 'attive' ? `<fieldset class="nt-tipi"><legend>Che cosa ricevere</legend>${TIPI_PUSH.map(([k, v]) => `<label><input type="checkbox" data-tipo="${k}" ${push.spenti.includes(k) ? '' : 'checked'}> <span>${v}</span></label>`).join('')}
    <small>Le altre restano nella campanella. Le comunicazioni della piattaforma arrivano sempre.</small></fieldset>` : '';
  return t ? `<div class="nt-push">${t}${scelte}</div>` : '';
}
// clic su una notifica del sistema: la scheda già aperta riceve il messaggio dal service worker
function messaggioSW(e) {
  const d = e.data || {}; if (d.tipo !== 'notifica') return;
  if (d.id) segna([d.id]);
  if (d.link && d.link !== '#/notifiche') location.hash = d.link; else apri();
}
// scheda aperta dal clic su una notifica del sistema: ?nt=<id> nell'indirizzo
function daNotificaSistema() {
  const q = new URLSearchParams(location.search), id = q.get('nt'); if (!id) return;
  q.delete('nt'); history.replaceState(null, '', location.pathname + (q.toString() ? '?' + q : '') + location.hash);
  segna([id]);
}
