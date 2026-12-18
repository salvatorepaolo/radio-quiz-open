# scheda_profilo.py (18/12/2026): scheda in cima al profilo con foto o avatar e i dati della persona; avatar anche
# nel tondo in alto a destra. La foto si riduce nel browser (256×256, JPEG) prima di inviarla.
Q = '/Volumes/Caloggero/piattaforma-quiz/cloud/web/'
def sost(f, a, b):
    s = open(Q + f).read(); assert s.count(a) == 1, (f, a[:70], s.count(a)); open(Q + f, 'w').write(s.replace(a, b))
sost('index.html', '  <h1>Il mio profilo</h1>\n  <form id="form-profilo" class="profilo-form">',
'''  <h1>Il mio profilo</h1>
  <section id="pr-scheda" class="pr-scheda" aria-label="La mia scheda">
    <div class="pr-avatar-box"><div id="pr-avatar" class="pr-avatar"></div>
      <div class="pr-avatar-az"><label class="btn ghost piccolo pr-foto-btn">📷 Carica una foto<input type="file" id="pr-foto" accept="image/*"></label>
        <button type="button" id="pr-avatar-scegli" class="ghost piccolo">🙂 Scegli un avatar</button>
        <button type="button" id="pr-avatar-togli" class="ghost piccolo" hidden>✕ Togli</button></div></div>
    <div class="pr-dati"><h2 id="pr-s-nome"></h2><p id="pr-s-ruolo" class="muted"></p><dl id="pr-s-lista" class="pr-s-lista"></dl></div>
    <div id="pr-avatar-scelta" class="pr-avatar-scelta" hidden></div>
    <p id="pr-avatar-msg" class="muted small pr-avatar-msg"></p>
  </section>
  <form id="form-profilo" class="profilo-form">''')
sost('app.js', "function disegnaDocenti() {", r"""// 18/12/2026: foto o avatar del profilo e scheda con i dati della persona
const AVATAR_EMOJI = ['🩺', '🩻', '🧑‍⚕️', '👩‍⚕️', '👨‍⚕️', '🧠', '🫁', '🦴', '❤️', '🔬', '📚', '🎓'];
const AVATAR_COLORI = ['#0f766e', '#2563eb', '#7c3aed', '#db2777', '#ea580c', '#ca8a04', '#16a34a', '#475569'];
function iniziali(nome) { return String(nome || '?').split(/\s+/).filter(Boolean).slice(0, 2).map((x) => x[0]).join('').toUpperCase(); }
function htmlAvatar(av, nome) {
  if (/^data:image\//.test(av || '')) return `<img src="${esc(av)}" alt="">`;
  const m = /^emoji:(.+)\|(#[0-9a-fA-F]{6})$/u.exec(av || '');
  if (m) return `<span class="pr-av-emoji" style="background:${m[2]}">${esc(m[1])}</span>`;
  return `<span class="pr-av-ini">${esc(iniziali(nome))}</span>`;
}
function aggiornaAvatarTesta() {
  const c = $('#chi'); if (!c || !UTENTE || ADMIN) return;
  const av = UTENTE.avatar || '', m = /^emoji:(.+)\|(#[0-9a-fA-F]{6})$/u.exec(av), foto = /^data:image\//.test(av);
  c.classList.toggle('con-foto', foto); c.classList.toggle('con-emoji', !!m);
  if (foto) c.style.setProperty('--foto', `url("${av}")`); else c.style.removeProperty('--foto');
  if (m) { c.dataset.ini = m[1]; c.style.setProperty('--ava-col', m[2]); } else { c.style.removeProperty('--ava-col'); if (!foto) c.dataset.ini = iniziali(UTENTE.nome); }
}
function schedaProfilo(io) {
  $('#pr-avatar').innerHTML = htmlAvatar(io.avatar, io.nome); $('#pr-avatar-togli').hidden = !io.avatar;
  $('#pr-s-nome').textContent = io.nome || '';
  $('#pr-s-ruolo').textContent = [CATEGORIE[io.categoria] || (io.ruolo === 'docente' ? 'Docente' : 'Iscritto'), io.anno ? `${io.anno}° anno` : '', io.ruolo === 'docente' ? 'docente' : ''].filter(Boolean).join(' · ');
  const data = (d) => (/^\d{4}-\d{2}-\d{2}/.test(d || '') ? d.slice(0, 10).split('-').reverse().join('/') : '');
  const accessi = [io.conPassword ? 'email e password' : 'codice', io.conGoogle ? 'Google' : '', io.conLinkedin ? 'LinkedIn' : '', io.conMicrosoft ? 'Microsoft' : '', io.passkey?.length ? `${io.passkey.length} passkey` : ''].filter(Boolean).join(', ');
  const fatti = GIOCO ? Object.keys(GIOCO.casi || {}).length : null;
  const voci = [['Email', io.email], ['Sede', io.sede], ['Università', io.ateneo], ['Iscritto dal', data(io.creato)], ['Entri con', accessi],
    ['Casi risolti', fatti != null ? String(fatti) : ''], ['Docenti di riferimento', (io.docenti || []).map((d) => d.nome).join(', ')]].filter(([, v]) => v);
  $('#pr-s-lista').innerHTML = voci.map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join('');
}
async function salvaAvatar(v) {
  const msg = $('#pr-avatar-msg'); msg.textContent = 'Salvo…';
  try { await postJSON('/api/io/avatar', { avatar: v }); UTENTE = { ...UTENTE, avatar: v }; schedaProfilo(UTENTE); aggiornaAvatarTesta(); msg.textContent = v ? '✓ Salvato' : '✓ Tolto'; $('#pr-avatar-scelta').hidden = true; }
  catch (e) { if (!(e instanceof NonAutorizzato)) msg.textContent = 'Errore: ' + e.message; }
}
async function fotoRidotta(file) {
  const b = await createImageBitmap(file); const lato = Math.min(b.width, b.height), N = 256;
  const c = document.createElement('canvas'); c.width = c.height = N;
  c.getContext('2d').drawImage(b, (b.width - lato) / 2, (b.height - lato) / 2, lato, lato, 0, 0, N, N);
  for (const q of [0.85, 0.7, 0.55]) { const u = c.toDataURL('image/jpeg', q); if (u.length <= 115000) return u; }
  throw new Error('foto troppo grande');
}
$('#pr-foto')?.addEventListener('change', async (e) => {
  const f = e.target.files?.[0]; e.target.value = ''; if (!f) return;
  if (!/^image\//.test(f.type)) { $('#pr-avatar-msg').textContent = 'Scegli un\'immagine (JPEG, PNG o HEIC dal telefono).'; return; }
  try { await salvaAvatar(await fotoRidotta(f)); } catch (x) { $('#pr-avatar-msg').textContent = 'Non riesco a leggere questa immagine: prova con una foto JPEG o PNG.'; }
});
$('#pr-avatar-scegli')?.addEventListener('click', () => {
  const box = $('#pr-avatar-scelta'); if (!box.hidden) { box.hidden = true; return; }
  box.innerHTML = AVATAR_EMOJI.map((e, i) => { const col = AVATAR_COLORI[i % AVATAR_COLORI.length]; return `<button type="button" class="pr-av-opz" data-av="emoji:${e}|${col}" style="background:${col}" aria-label="Avatar ${i + 1}">${e}</button>`; }).join('');
  box.hidden = false; box.querySelectorAll('[data-av]').forEach((b) => { b.onclick = () => salvaAvatar(b.dataset.av); });
});
$('#pr-avatar-togli')?.addEventListener('click', () => salvaAvatar(''));
function disegnaDocenti() {""")
sost('app.js', "  UTENTE = io; DOCENTI = docenti.filter((d) => d.id !== io.id);", "  UTENTE = io; schedaProfilo(io); aggiornaAvatarTesta(); DOCENTI = docenti.filter((d) => d.id !== io.id);")
sost('app.js', "  $('#btn-profilo').hidden = false;   // 18/12:", "  setTimeout(aggiornaAvatarTesta, 0);   // 18/12: foto o avatar nel tondo in alto\n  $('#btn-profilo').hidden = false;   // 18/12:")
open(Q + 'style.css', 'a').write("""
/* 18/12: scheda del profilo con foto o avatar */
.pr-scheda{display:grid;grid-template-columns:auto 1fr;gap:16px 20px;align-items:start;padding:16px;border:1px solid var(--bord);border-radius:16px;background:var(--pan);margin:0 0 16px}
.pr-avatar-box{display:flex;flex-direction:column;align-items:center;gap:8px}
.pr-avatar{width:112px;height:112px;border-radius:50%;overflow:hidden;display:grid;place-items:center;background:linear-gradient(135deg,var(--acc),#7a5cff);box-shadow:0 2px 10px rgba(0,0,0,.15)}
.pr-avatar img{width:100%;height:100%;object-fit:cover}.pr-av-ini{color:#fff;font-weight:800;font-size:2.4rem}
.pr-av-emoji{width:100%;height:100%;display:grid;place-items:center;font-size:3.2rem}
.pr-avatar-az{display:flex;flex-wrap:wrap;gap:4px;justify-content:center;max-width:180px}.pr-avatar-az .piccolo{font-size:.78rem}
.pr-foto-btn{cursor:pointer;position:relative}.pr-foto-btn input{position:absolute;inset:0;opacity:0;cursor:pointer;width:100%}
.pr-dati h2{margin:4px 0 2px;font-size:1.4rem}.pr-dati>p{margin:0 0 8px}
.pr-s-lista{display:grid;grid-template-columns:repeat(auto-fill,minmax(200px,1fr));gap:6px 14px;margin:0}
.pr-s-lista div{min-width:0}.pr-s-lista dt{font-size:.72rem;color:var(--mut);text-transform:uppercase;letter-spacing:.03em}.pr-s-lista dd{margin:0;font-weight:600;overflow-wrap:anywhere}
.pr-avatar-scelta{grid-column:1/-1;display:flex;flex-wrap:wrap;gap:8px}
.pr-av-opz{width:52px;height:52px;border-radius:50%;border:2px solid transparent;font-size:1.6rem;display:grid;place-items:center;cursor:pointer;padding:0}.pr-av-opz:hover{border-color:var(--txt,#000)}
.pr-avatar-msg{grid-column:1/-1;margin:0}
header.top .chi.con-foto::before{content:'';background:var(--foto) center/cover}
header.top .chi.con-emoji::before{background:var(--ava-col);font-size:.95rem}
.profilo-admin #pr-scheda{display:none}
@media (max-width:600px){.pr-scheda{grid-template-columns:1fr;text-align:center}.pr-s-lista{grid-template-columns:1fr 1fr;text-align:left}.pr-avatar-az{max-width:none}}
""")
import json
e = open(Q + 'lingua/en.json').read(); anc = '"RX polso AP":"Wrist X-ray AP",'
for k, v in {"📷 Carica una foto": "📷 Upload a photo", "🙂 Scegli un avatar": "🙂 Choose an avatar", "✕ Togli": "✕ Remove"}.items():
    if json.dumps(k, ensure_ascii=False) + ':' not in e: e = e.replace(anc, anc + json.dumps(k, ensure_ascii=False) + ':' + json.dumps(v, ensure_ascii=False) + ',', 1)
json.loads(e); open(Q + 'lingua/en.json', 'w').write(e)
print('ok')
