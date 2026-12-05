// Campanella delle notifiche (5/12/2026): ogni utente collegato vede le notifiche che gli mandano l'amministratore
// e i suoi docenti; docenti e amministratore le scrivono da qui (scheda «Scrivi») e vedono quelle inviate, con quante
// persone le hanno lette. Si carica dopo l'accesso (app.js, caricaNotifiche); il contatore si aggiorna ogni 3 minuti
// con la pagina in primo piano e quando si torna sulla pagina. API: /api/notifiche (logica.mjs).
let A = null;
export const collega = (p) => { A = p; };
export const NOMI_APP = ["getJSON","postJSON","ADMIN","DOCENTE","UTENTE","avvisoBreve"];

const OGNI = 3 * 60 * 1000;
let attivo = false, timer = null, dati = { elenco: [], nonLette: 0 }, scheda = 'ricevute', classi = null, persone = null, aperto = false;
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
  scheda = 'ricevute'; classi = persone = null;
  clearInterval(timer); timer = setInterval(() => { if (!document.hidden) aggiorna(); }, OGNI);
  aggiorna().then(() => { daIndirizzo(); daNotificaSistema(); });
  riprendiPush().catch(() => {});
}
export function spegni() {
  fermaPush();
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
  const b = $('#btn-campanella'), n = dati.nonLette || 0, badge = $('#campanella .nt-badge'); if (!b || !badge) return;
  badge.hidden = !n; badge.textContent = n > 9 ? '9+' : String(n);
  const t = n ? `Notifiche: ${n} da leggere` : 'Notifiche';
  b.title = t; b.setAttribute('aria-label', t);
}
function apri() {
  aperto = true; $('#btn-campanella').setAttribute('aria-expanded', 'true');
  $('#pannello-notifiche').hidden = false; disegna(); aggiorna();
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
  const schede = doc ? `<div class="nt-schede" role="tablist">${[['ricevute', 'Ricevute'], ['scrivi', '✉ Scrivi'], ['inviate', 'Inviate']].map(([k, t]) =>
    `<button type="button" role="tab" data-scheda="${k}" aria-selected="${scheda === k}" class="${scheda === k ? 'on' : ''}">${t}</button>`).join('')}</div>` : '';
  let corpo = '';
  if (scheda === 'ricevute' || !doc) corpo = ricevute() + bloccoPush();
  else if (scheda === 'scrivi') corpo = modulo();
  else corpo = inviate();
  p.innerHTML = `<div class="nt-testa"><h2>🔔 Notifiche</h2>${(scheda === 'ricevute' || !doc) && dati.nonLette ? '<button type="button" class="link nt-tutte">Segna tutte come lette</button>' : ''}</div>${schede}<div class="nt-corpo">${corpo}</div>`;
  p.querySelectorAll('[data-scheda]').forEach((b) => b.onclick = (e) => { e.stopPropagation(); scheda = b.dataset.scheda; disegna(); if (scheda === 'scrivi') preparaModulo(); });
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
  if (scheda === 'scrivi' && doc) legaModulo();
}
function ricevute() {
  if (!dati.elenco.length) return `<p class="nt-vuoto">Nessuna notifica. Qui arrivano gli avvisi ${A.ADMIN ? 'per gli utenti' : 'dei tuoi docenti e della piattaforma'}.</p>`;
  return `<ul class="nt-lista">${dati.elenco.map((n) => `<li class="nt-v${n.letta ? '' : ' nuova'}" data-id="${esc(n.id)}" tabindex="0">
    <div class="nt-riga"><b>${esc(n.titolo)}</b>${n.letta ? '' : '<span class="nt-pallino" aria-label="da leggere"></span>'}</div>
    ${n.testo ? `<p class="nt-testo">${esc(n.testo)}</p>` : ''}
    <div class="nt-piede"><span>${esc(n.da)} · ${esc(quando(n.data))}</span>${n.link ? `<a class="nt-apri" href="${esc(n.link)}">Apri →</a>` : ''}</div></li>`).join('')}</ul>`;
}
function inviate() {
  const l = dati.inviate || [];
  if (!l.length) return '<p class="nt-vuoto">Non hai ancora mandato notifiche. Usa la scheda «✉ Scrivi».</p>';
  return `<ul class="nt-lista">${l.map((n) => `<li class="nt-v letta"><div class="nt-riga"><b>${esc(n.titolo)}</b></div>
    ${n.testo ? `<p class="nt-testo">${esc(n.testo)}</p>` : ''}
    <div class="nt-piede"><span>${A.ADMIN && n.da !== 'Amministratore' ? esc(n.da) + ' · ' : ''}${esc(quando(n.data))} · a ${esc(n.classe ? 'classe «' + n.classe + '»' : DEST[n.a] || 'persone scelte')}
      · letta da ${n.lette} su ${n.destinatari}${n.email ? ` · ✉ ${n.email} email` : ''}</span>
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
      <option value="#/">Elenco dei casi</option><option value="#/allenamento">Allenamento</option><option value="#/programma">Programma</option><option value="#/progressi">I miei progressi</option><option value="#/sfide">Sfide</option><option value="#/vetrini">Vetrini</option></select></label>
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
  f.a.onchange = mostra; mostra(); riempiModulo();
  f.querySelector('.nt-cerca').oninput = (e) => { const q = e.target.value.trim().toLowerCase(); f.querySelectorAll('.nt-elenco-persone label').forEach((l) => { l.hidden = q && !l.dataset.nome.includes(q); }); };
  f.onsubmit = async (e) => {
    e.preventDefault(); const msg = f.querySelector('.nt-msg'), btn = f.querySelector('button[type="submit"]');
    const corpo = { a: f.a.value, titolo: f.titolo.value.trim(), testo: f.testo.value, link: f.link.value, email: f.email.checked };
    if (corpo.titolo.length < 2) { msg.textContent = 'Scrivi il titolo della notifica.'; f.titolo.focus(); return; }
    if (corpo.a === 'classe') corpo.classe = f.classe.value;
    if (corpo.a === 'persone') { corpo.persone = [...f.querySelectorAll('.nt-elenco-persone input:checked')].map((x) => x.value); if (!corpo.persone.length) { msg.textContent = 'Scegli almeno una persona.'; return; } }
    if (['tutti', 'iscritti'].includes(corpo.a) && !confirm(`La notifica arriverà a ${DEST[corpo.a]}. Inviare?`)) return;
    btn.disabled = true; msg.textContent = 'Invio…';
    try { const r = await A.postJSON('/api/notifiche', corpo); A.avvisoBreve?.(r.email ? `Notifica inviata (e ${r.email} email).` : 'Notifica inviata.'); scheda = 'inviate'; await aggiorna(); disegna(); }
    catch (err) { msg.textContent = err.message; btn.disabled = false; }
  };
}

// ---- notifiche push sul dispositivo (5/12): anche a sito chiuso, con il service worker /sw.js e la chiave VAPID del sito.
// Si attivano per account e per dispositivo, solo con un clic dell'utente; il permesso del browser resta suo.
// All'uscita il dispositivo smette di riceverle; rientrando con lo stesso account si riattivano da sole.
let push = { chiave: '', stato: 'controllo' };   // stato: assenti | ios | bloccate | attive | spente | controllo
const pushChiave = () => `rq-push-${A?.UTENTE?.id || ''}`;
const pushVoluto = () => { try { return localStorage.getItem(pushChiave()) === '1'; } catch { return false; } };
const pushSegna = (on) => { try { on ? localStorage.setItem(pushChiave(), '1') : localStorage.removeItem(pushChiave()); } catch {} };
const supportaPush = () => 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
const iPhoneNonInstallato = () => /iPhone|iPad|iPod/.test(navigator.userAgent) && !(navigator.standalone || matchMedia('(display-mode: standalone)').matches);
const chiaveBin = (s) => { const b = atob(s.replace(/-/g, '+').replace(/_/g, '/') + '='.repeat((4 - s.length % 4) % 4)); return Uint8Array.from(b, (c) => c.charCodeAt(0)); };
async function registrazione() { return navigator.serviceWorker.getRegistration('/') .then((r) => r || navigator.serviceWorker.register('/sw.js', { scope: '/' })); }
async function statoPush() {
  if (!A?.UTENTE?.id || A.ADMIN) return (push.stato = 'assenti');
  if (!push.chiave) { try { push.chiave = (await A.getJSON('/api/notifiche/push')).chiave || ''; } catch { push.chiave = ''; } }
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
  if (permesso !== 'granted') { push.stato = permesso === 'denied' ? 'bloccate' : 'spente'; return disegna(); }
  try { await iscrivi(); pushSegna(true); push.stato = 'attive'; A.avvisoBreve?.('Notifiche attive su questo dispositivo.'); }
  catch (e) { push.stato = 'spente'; alert('Non riesco ad attivare le notifiche: ' + (e?.message || e)); }
  disegna();
}
async function disattivaPush(silenzioso = false) {
  pushSegna(false);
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
  push = { chiave: '', stato: 'controllo' };
}
function bloccoPush() {
  const t = {
    attive: '<span>📲 Notifiche attive su questo dispositivo, anche a sito chiuso.</span><button type="button" class="link nt-push-no">Disattiva</button>',
    spente: '<span>📲 Vuoi riceverle anche a sito chiuso, come un messaggio?</span><button type="button" class="nt-push-si">Attiva su questo dispositivo</button>',
    bloccate: '<span>📲 Le notifiche di questo sito sono bloccate nelle impostazioni del browser: sbloccale da lì per riceverle a sito chiuso.</span>',
    ios: '<span>📲 Su iPhone e iPad le notifiche arrivano dopo aver aggiunto il sito alla schermata Home (Condividi → «Aggiungi alla schermata Home»): aprilo da lì e attivale.</span>',
  }[push.stato];
  return t ? `<div class="nt-push">${t}</div>` : '';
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
