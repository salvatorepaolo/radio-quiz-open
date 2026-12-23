import sys,re,shutil,os
p=sys.argv[1]; s=open(p,encoding='utf-8').read()
if 'stagione.mjs' in s: print('già fatto'); sys.exit()
shutil.copy(p,p+'.bak_1220stagione')
def rep(a,b):
    global s
    assert s.count(a)==1,(s.count(a),a[:80]); s=s.replace(a,b)
rep("import { CASO_SPOT } from './spot.mjs';",
"import { CASO_SPOT } from './spot.mjs';\nimport { stagioneDi, inCorso, casiUsciti, prossimi, righeStagione, punteggiStagione, classificaPubblica, nickValido, nickVietato, chiaveNick } from './stagione.mjs';   // 20/12/2026: sfida a stagioni con classifica pubblica (nickname)")
# profilo
rep("classificaSettimana: a.classificaSettimana === true, revisore:",
"classificaSettimana: a.classificaSettimana === true, nickname: a.nickname || '', classificaSfida: a.classificaSfida === true, revisore:")
# dati del profilo
rep("  if (typeof d.classificaSettimana === 'boolean') out.classificaSettimana = d.classificaSettimana;   // 17/12: classifica della settimana\n  return out;",
"  if (typeof d.classificaSettimana === 'boolean') out.classificaSettimana = d.classificaSettimana;   // 17/12: classifica della settimana\n"
"  // 20/12/2026: nickname (all'iscrizione o dal profilo; vuoto = nessuno) e consenso alla classifica pubblica della sfida\n"
"  if (typeof d.nickname === 'string') out.nickname = d.nickname.trim() === '' ? '' : (nickValido(d.nickname) ?? false);\n"
"  if (typeof d.classificaSfida === 'boolean') out.classificaSfida = d.classificaSfida;\n  return out;")
# helper dopo datiProfilo: funzione che controlla il nickname
rep("// ---------------- sfide tra amici (22/11/2026)",
"""// 20/12/2026: controllo del nickname scelto (formato, parole vietate, già usato da un altro account): testo dell'errore o ''
export function erroreNick(nick, mioId, tutti) {
  if (nick === false) return 'Il nickname deve avere da 3 a 20 caratteri: lettere, numeri, punto, trattino o trattino basso, senza spazi.';
  if (!nick) return '';
  if (nickVietato(nick)) return 'Questo nickname non si può usare: scegline un altro.';
  const k = chiaveNick(nick);
  return tutti.some((a) => a.id !== mioId && a.nickname && chiaveNick(a.nickname) === k) ? 'Questo nickname è già usato: scegline un altro.' : '';
}
// ---------------- sfide tra amici (22/11/2026)""")
# iscrizione con email
rep("    if (dati.maggiorenne !== true) return json(400, { errore: 'Per iscriverti devi avere almeno 18 anni.' });\n    { const f = await frenoIscrizioni(); if (f) return f; }",
"    if (dati.maggiorenne !== true) return json(400, { errore: 'Per iscriverti devi avere almeno 18 anni.' });\n    if ('nickname' in p) { const e = erroreNick(p.nickname, '', (await M.elencoAccount()).filter((x) => x.email !== email)); if (e) return json(400, { errore: e }); }\n    { const f = await frenoIscrizioni(); if (f) return f; }")
# iscrizione con google/linkedin/microsoft
rep("      const tutti = await M.elencoAccount();\n      if (tutti.some((x) => x[prov] === nuovo.sub || x.email === nuovo.email))",
"      const tutti = await M.elencoAccount();\n      if ('nickname' in p) { const e = erroreNick(p.nickname, '', tutti); if (e) return json(400, { errore: e }); }\n      if (tutti.some((x) => x[prov] === nuovo.sub || x.email === nuovo.email))")
# modifica del profilo
rep("    const p = datiProfilo(dati, io);\n    if ('nome' in p && p.nome.length < 3) return json(400, { errore: 'Scrivi nome e cognome.' });\n    const nuovo = { ...io, ...p };",
"    const p = datiProfilo(dati, io);\n    if ('nome' in p && p.nome.length < 3) return json(400, { errore: 'Scrivi nome e cognome.' });\n"
"    if ('nickname' in p) { const e = erroreNick(p.nickname, io.id, await M.elencoAccount()); if (e) return json(400, { errore: e }); }\n"
"    const nuovo = { ...io, ...p };\n"
"    if (nuovo.classificaSfida === true && !nuovo.nickname) return json(400, { errore: 'Per comparire nella classifica scegli prima un nickname.' });")
# rotta pubblica
rep("  // ---------------- congressi (6/12): la platea e lo schermo del proiettore senza accesso (stato e risposte)",
"""  // ---------------- 20/12/2026: sfida a stagioni, pubblica (casi usciti, date dei prossimi, classifica con i nickname)
  if (parti[1] === 'stagione' && parti.length === 2 && metodo === 'GET') {
    const s = AZIENDA ? null : stagioneDi();
    if (!s) return json(200, { stagione: null });
    const [acc, righe, casi] = await Promise.all([M.elencoAccount(), M.risultati(), M.elencoCasi()]);
    const per = new Map(casi.map((c) => [c.id, c])), rs = righeStagione(s, righe), { partecipanti, classifica } = classificaPubblica(s, acc, righe);
    const usciti = casiUsciti(s).map((x) => { const c = per.get(x.id); return c && visibile(c) ? { id: x.id, da: x.da, titolo: c.titolo || x.id, modalita: c.modalita || '', distretto: c.distretto || '' } : null; }).filter(Boolean);
    return json(200, { stagione: { id: s.id, titolo: s.titolo, titolo_en: s.titolo_en, dal: s.dal, al: s.al, inCorso: inCorso(s), totale: s.casi.length },
      usciti, prossimi: prossimi(s), giocatori: new Set(rs.map((r) => r.account)).size, partecipanti, classifica,
      atenei: classificheSedi(acc, rs, 0).atenei.slice(0, 30) });
  }
  // ---------------- congressi (6/12): la platea e lo schermo del proiettore senza accesso (stato e risposte)""")
# rotta personale
rep("  if (parti[1] === 'io' && parti[2] === 'progressi') {",
"""  // 20/12/2026: la mia sfida a stagioni (casi fatti con il punteggio, punti, posizione)
  if (parti[1] === 'io' && parti[2] === 'stagione' && metodo === 'GET') {
    const s = AZIENDA ? null : stagioneDi();
    if (!s || ospite) return json(200, { stagione: null });
    const [acc, righe] = await Promise.all([M.elencoAccount(), M.risultati()]);
    const tutti = punteggiStagione(s, righe), i = tutti.findIndex((q) => q.account === io.id), q = tutti[i];
    const { posizioni } = classificaPubblica(s, acc, righe);
    return json(200, { stagione: s.id, nickname: io.nickname || '', classificaSfida: io.classificaSfida === true,
      fatti: q?.fatti || {}, casi: q?.casi || 0, punti: q?.punti || 0, posizione: posizioni.get(io.id) || 0, giocatori: tutti.length, rango: i + 1 });
  }
  if (parti[1] === 'io' && parti[2] === 'progressi') {""")
open(p,'w',encoding='utf-8').write(s); print('ok')
