# avatar_profilo.py (18/12/2026): foto o avatar del profilo (richiesta dell'utente: «metti i dati della persona e la
# possibilità di inserire un avatar o una foto profilo»). L'avatar a emoji sta nell'account; la foto (ridotta nel browser a
# 256×256 JPEG) in una voce a parte «AVATAR/<id>», così l'elenco degli account non si appesantisce.
Q = '/Volumes/Caloggero/piattaforma-quiz/'
def sost(f, a, b):
    s = open(Q + f).read(); assert s.count(a) == 1, (f, a[:70], s.count(a)); open(Q + f, 'w').write(s.replace(a, b))
# --- magazzini
sost('cloud/api/lambda.mjs', "  leggiConcorso: (c) => leggiVoce('CONCORSO', c),",
 "  leggiConcorso: (c) => leggiVoce('CONCORSO', c),\n  // 18/12/2026: foto del profilo, una voce per account (fuori dall'account per non appesantire gli elenchi)\n  leggiAvatar: (id) => leggiVoce('AVATAR', id).then((x) => x?.v || ''),\n  scriviAvatar: (id, v) => db.send(new PutItemCommand({ TableName: TABELLA, Item: { pk: { S: 'AVATAR' }, sk: { S: id }, dati: { S: JSON.stringify({ v: v || '' }) } } })),")
sost('cloud/test/simulatore.mjs', "  leggiConcorso: async (c) => leggiV('CONCORSO', c),",
 "  leggiAvatar: async (id) => leggiV('AVATAR', id)?.v || '', scriviAvatar: async (id, v) => scriviV('AVATAR', id, { v: v || '' }),   // 18/12 foto del profilo\n  leggiConcorso: async (c) => leggiV('CONCORSO', c),")
sost('onprem/magazzino-pg.mjs', "    elencoConcorsi: () => lista('CONCORSO'),",
 "    leggiAvatar: async (id) => (await leggi('AVATAR', id))?.v || '', scriviAvatar: (id, v) => scrivi('AVATAR', id, { v: v || '' }),   // 18/12 foto del profilo\n    elencoConcorsi: () => lista('CONCORSO'),")
# --- logica: /api/io con avatar e data di iscrizione; POST /api/io/avatar
sost('cloud/api/logica.mjs', "    seguaci: a.ruolo === 'docente' ? tutti.filter((x) => (x.docenti || []).includes(a.id) && x.attivo !== false).length : 0 };",
 "    seguaci: a.ruolo === 'docente' ? tutti.filter((x) => (x.docenti || []).includes(a.id) && x.attivo !== false).length : 0,\n    creato: a.creato || '', avatar: a.avatarFoto && M.leggiAvatar ? await M.leggiAvatar(a.id).catch(() => '') : (a.avatar || '') };   // 18/12: foto o avatar del profilo")
sost('cloud/api/logica.mjs', "  if (parti[1] === 'io' && metodo === 'POST' && (parti[2] === 'profilo' || parti[2] === 'email')) {",
"""  // 18/12/2026: foto del profilo (data URL JPEG/WebP/PNG, al più ~90 kB, ridotta nel browser) o avatar a emoji su un colore
  if (parti[1] === 'io' && metodo === 'POST' && parti[2] === 'avatar') {
    if (admin || !io?.id || io.id === 'admin') return json(400, { errore: 'non disponibile per l\\'amministratore' });
    const v = typeof dati.avatar === 'string' ? dati.avatar : '';
    const foto = /^data:image\\/(jpeg|webp|png);base64,[A-Za-z0-9+/=]+$/.test(v) && v.length <= 120000;
    const emoji = /^emoji:[^|<>"']{1,16}\\|#[0-9a-fA-F]{6}$/u.test(v);
    if (v && !foto && !emoji) return json(400, { errore: 'Immagine non valida o troppo grande: scegli una foto JPEG o PNG.' });
    if (!M.scriviAvatar && foto) return json(501, { errore: 'non disponibile' });
    if (M.scriviAvatar && (foto || io.avatarFoto)) await M.scriviAvatar(io.id, foto ? v : '');
    const nuovo = { ...io, avatar: emoji ? v : '', avatarFoto: foto };
    await M.scriviAccount(nuovo);
    return json(200, { ok: true, avatar: v });
  }
  if (parti[1] === 'io' && metodo === 'POST' && (parti[2] === 'profilo' || parti[2] === 'email')) {""")
print('ok')
