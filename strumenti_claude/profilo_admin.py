# profilo_admin.py (18/12/2026): anche l'amministratore (che entra con il codice, senza account) ha la scheda del profilo:
# nome, foto o avatar, salvati nelle impostazioni (adminProfilo), come le sue passkey.
Q = '/Volumes/Caloggero/piattaforma-quiz/cloud/'
def sost(f, a, b):
    s = open(Q + f).read(); assert s.count(a) == 1, (f, a[:70], s.count(a)); open(Q + f, 'w').write(s.replace(a, b))
sost('api/logica.mjs', "  if (a.id === 'admin' && M.leggiImpostazioni) a = { ...a, passkey: ((await M.leggiImpostazioni().catch(() => null)) || {}).passkeyAdmin || [] };   // 17/12: passkey dell'amministratore",
 "  if (a.id === 'admin' && M.leggiImpostazioni) { const imp = (await M.leggiImpostazioni().catch(() => null)) || {}, pa = imp.adminProfilo || {};\n    a = { ...a, passkey: imp.passkeyAdmin || [], ...(pa.nome ? { nome: pa.nome } : {}), avatar: pa.avatar || '' }; }   // 17/12: passkey; 18/12: nome e foto dell'amministratore")
sost('api/logica.mjs', "    creato: a.creato || '', avatar: a.avatarFoto && M.leggiAvatar ?",
 "    creato: a.creato || '', avatar: a.id === 'admin' ? a.avatar || '' : a.avatarFoto && M.leggiAvatar ?")
sost('api/logica.mjs', "    if (admin || !io?.id || io.id === 'admin') return json(400, { errore: 'non disponibile per l\\'amministratore' });\n    const v = typeof dati.avatar === 'string' ? dati.avatar : '';",
 "    if (!io?.id) return json(400, { errore: 'non disponibile' });\n    const v = typeof dati.avatar === 'string' ? dati.avatar : '';")
sost('api/logica.mjs', "    if (!M.scriviAvatar && foto) return json(501, { errore: 'non disponibile' });",
 """    if (io.id === 'admin') {   // 18/12: l'amministratore non ha un account: nome e foto nelle impostazioni
      if (!M.scriviImpostazioni) return json(501, { errore: 'non disponibile' });
      const imp = (await M.leggiImpostazioni().catch(() => null)) || {};
      await M.scriviImpostazioni({ ...imp, adminProfilo: { ...(imp.adminProfilo || {}), avatar: v } });
      return json(200, { ok: true, avatar: v });
    }
    if (!M.scriviAvatar && foto) return json(501, { errore: 'non disponibile' });""")
sost('api/logica.mjs', "    if (admin) return json(400, { errore: 'non disponibile per l\\'amministratore' });\n    const p = datiProfilo(dati, io);",
 """    if (admin) {   // 18/12: dell'amministratore si cambia solo il nome (nelle impostazioni)
      const nome = typeof dati.nome === 'string' ? pulisciTesto(dati.nome, 80) : '';
      if (nome.length < 2 || !M.scriviImpostazioni) return json(400, { errore: 'Scrivi il nome.' });
      const imp = (await M.leggiImpostazioni().catch(() => null)) || {};
      await M.scriviImpostazioni({ ...imp, adminProfilo: { ...(imp.adminProfilo || {}), nome } });
      return json(200, await profiloDi({ id: 'admin', nome: 'Amministratore', ruolo: 'admin' }, M));
    }
    const p = datiProfilo(dati, io);""")
sost('web/style.css', ".profilo-admin #pr-scheda{display:none}", ".profilo-admin #pr-scheda{display:grid}")
sost('web/style.css', "#vista-profilo.profilo-admin > :not(#pr-sez-passkey):not(#pr-nota-admin):not(h1){display:none !important}",
 "#vista-profilo.profilo-admin > :not(#pr-sez-passkey):not(#pr-nota-admin):not(h1):not(#pr-scheda){display:none !important}")
sost('web/app.js', "  if (sezAdmin) { UTENTE = { ...UTENTE, ...io }; mostraPasskey(io.passkey || []);",
 "  if (sezAdmin) { UTENTE = { ...UTENTE, ...io }; schedaProfilo({ ...io, ruolo: 'admin' }); aggiornaAvatarTesta(); mostraPasskey(io.passkey || []);")
sost('web/app.js', "  const c = $('#chi'); if (!c || !UTENTE || ADMIN) return;", "  const c = $('#chi'); if (!c || !UTENTE) return;")
sost('web/app.js', "  $('#pr-s-ruolo').textContent = [CATEGORIE[io.categoria] || (io.ruolo === 'docente' ? 'Docente' : 'Iscritto'),",
 "  { const b = $('#pr-s-nome-cambia'); if (b) b.hidden = io.ruolo !== 'admin'; }\n  $('#pr-s-ruolo').textContent = io.ruolo === 'admin' ? 'Amministratore della piattaforma' : [CATEGORIE[io.categoria] || (io.ruolo === 'docente' ? 'Docente' : 'Iscritto'),")
sost('web/app.js', "  const accessi = [io.conPassword ? 'email e password' : 'codice',", "  const accessi = [io.ruolo === 'admin' ? 'codice di amministratore' : io.conPassword ? 'email e password' : 'codice',")
sost('web/app.js', "$('#pr-avatar-togli')?.addEventListener('click', () => salvaAvatar(''));",
 """$('#pr-avatar-togli')?.addEventListener('click', () => salvaAvatar(''));
$('#pr-s-nome-cambia')?.addEventListener('click', async () => {   // 18/12: nome dell'amministratore
  const n = prompt('Il tuo nome (lo vedi nel profilo):', UTENTE?.nome && UTENTE.nome !== 'Amministratore' ? UTENTE.nome : ''); if (!n || n.trim().length < 2) return;
  try { const io = await postJSON('/api/io/profilo', { nome: n.trim() }); UTENTE = { ...UTENTE, nome: io.nome }; schedaProfilo({ ...UTENTE, ...io, ruolo: 'admin' }); $('#pr-avatar-msg').textContent = '✓ Nome salvato'; }
  catch (e) { if (!(e instanceof NonAutorizzato)) $('#pr-avatar-msg').textContent = 'Errore: ' + e.message; }
});""")
sost('web/index.html', '<div class="pr-dati"><h2 id="pr-s-nome"></h2>', '<div class="pr-dati"><h2><span id="pr-s-nome"></span> <button type="button" id="pr-s-nome-cambia" class="ghost piccolo" hidden title="Cambia il nome">✏️</button></h2>')
print('ok')
