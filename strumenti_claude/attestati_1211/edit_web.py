# edit_web.py (11/12/2026): «Condividi su LinkedIn» per attestati di percorso ed esami superati (link verificabile /a/<codice>).
# Uso: python edit_web.py <tipo: app|esami|css|en> <file>
import sys, json
tipo, p = sys.argv[1], sys.argv[2]; s = open(p, encoding='utf-8').read()
def rep(a, b):
    global s
    assert s.count(a) == 1, (p, a[:90]); s = s.replace(a, b)

if tipo == 'app':
    if 'function condividiAttestato' in s: print('già'); sys.exit(0)
    FUN = r'''// 11/12/2026: condividere l'attestato su LinkedIn (richiesta dell'utente: passaparola dai percorsi completati e dagli esami
// superati). Il server firma un link radio-quiz.it/a/<codice> solo se i risultati salvati confermano il percorso completato
// o l'esame superato; la pagina lo ricontrolla a ogni apertura e dà a LinkedIn l'anteprima (titolo, punteggio medio, immagine).
// Chi condivide sceglie il nome da mostrare e conferma che la pagina è pubblica; il sito non pubblica nulla da solo.
function linkProfiloLinkedIn(nome, data, link, codice) {
  const d = /^\d{4}-\d{2}/.test(String(data || '')) ? String(data) : new Date().toISOString();
  return 'https://www.linkedin.com/profile/add?' + new URLSearchParams({ startTask: 'CERTIFICATION_NAME', name: nome, organizationId: '147020022', issueYear: d.slice(0, 4),
    issueMonth: String(Number(d.slice(5, 7))), certUrl: link, certId: codice }).toString();
}
function condividiAttestato(tipo, id) {
  if (!CLOUD || ADMIN || !UTENTE) return;
  qs1('#dlg-att')?.remove();
  const d = document.createElement('dialog'); d.id = 'dlg-att'; d.className = 'dlg-att';
  const nome0 = GIOCO?.nome || $('#chi').textContent.split(' · ')[0] || '';
  d.innerHTML = `<form method="dialog" class="att-cond"><h3>Condividi l'attestato su LinkedIn</h3>
    <p>Creo un link alla pagina di verifica dell'attestato: mostra il nome qui sotto, il titolo, il numero di casi, il punteggio medio e il mese. Nessuna email e nessun altro dato. Chi apre il link può provare un caso gratis.</p>
    <label class="campo">Nome da mostrare <input id="att-nome" maxlength="80" value="${esc(nome0)}" autocomplete="name"></label>
    <label class="check"><input type="checkbox" id="att-ok"> Ho capito: la pagina dell'attestato la vede chiunque abbia il link</label>
    <p class="riga"><button type="button" class="primary" id="att-crea">Crea il link</button> <button value="chiudi" class="ghost">Chiudi</button></p>
    <p class="stato small" id="att-msg"></p>
    <div id="att-pronto" hidden><p class="att-frase"></p>
      <p class="riga"><a class="btn li" id="att-li" target="_blank" rel="noopener">Pubblica un post su LinkedIn</a> <a class="btn ghost" id="att-prof" target="_blank" rel="noopener">Aggiungi al profilo LinkedIn</a>
        <button type="button" class="ghost" id="att-copia">🔗 Copia il link</button>${navigator.share ? ' <button type="button" class="ghost" id="att-altro">📤 Altro…</button>' : ''}</p>
      <p class="muted small">Il post si apre su LinkedIn con l'anteprima dell'attestato; il testo suggerito è già copiato: incollalo e aggiungi due righe tue. «Aggiungi al profilo» lo mette tra le licenze e certificazioni, con il link di verifica.</p></div></form>`;
  document.body.append(d); d.addEventListener('close', () => d.remove()); d.showModal();
  const msg = (t) => { d.querySelector('#att-msg').textContent = t; };
  let r = null, testo = '';
  const copia = async (t) => { try { await navigator.clipboard.writeText(t); return true; } catch { return false; } };
  d.querySelector('#att-crea').onclick = async () => {
    if (!d.querySelector('#att-ok').checked) { msg('Spunta la casella per continuare.'); return; }
    msg('Controllo i risultati…');
    try { r = await postJSON('/api/io/attestato', { tipo, id, nome: d.querySelector('#att-nome').value }); }
    catch (e) { if (!(e instanceof NonAutorizzato)) msg('Non riuscito: ' + e.message); return; }
    msg('');
    testo = `${r.frase}: ${r.n} casi clinici reali di diagnostica per immagini, punteggio medio ${r.media}%. Formazione gratuita e open source in radiologia. #radiologia #formazionemedica`;
    d.querySelector('#att-pronto').hidden = false; d.querySelector('#att-crea').hidden = true;
    d.querySelector('.att-frase').textContent = '✓ ' + r.frase;
    const li = d.querySelector('#att-li'); li.href = `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(r.link)}`;
    li.onclick = () => { copia(`${testo} ${r.link}`); };
    const titLi = r.tipo === 'percorso' ? `Percorso «${r.titolo}» – Quiz Radiologia` : `${r.titolo.charAt(0).toUpperCase()}${r.titolo.slice(1)} – Quiz Radiologia`;
    d.querySelector('#att-prof').href = linkProfiloLinkedIn(titLi, r.data, r.link, r.codice.split('.').pop().slice(0, 12).toUpperCase());
    d.querySelector('#att-copia').onclick = async () => msg(await copia(r.link) ? 'Link copiato.' : r.link);
    const al = d.querySelector('#att-altro'); if (al) al.onclick = () => navigator.share({ title: 'Quiz Radiologia', text: testo, url: r.link }).catch(() => {});
  };
}
// 27/11: percorso appena finito: attestato e LinkedIn in evidenza in testa alla home
function attestatoPronto() {'''
    rep("// 27/11: percorso appena finito: attestato e LinkedIn in evidenza in testa alla home\nfunction attestatoPronto() {", FUN)
    rep("<button type=\"button\" class=\"primary\" data-att>🎓 Apri l'attestato</button> ",
        "<button type=\"button\" class=\"primary\" data-att>🎓 Apri l'attestato</button> <button type=\"button\" class=\"btn li\" data-li>Condividi su LinkedIn</button> ")
    rep("  box.querySelector('[data-chiudi]').onclick = () => { scriviSessione('quiz-attestato', null); box.remove(); };",
        "  box.querySelector('[data-chiudi]').onclick = () => { scriviSessione('quiz-attestato', null); box.remove(); };\n  box.querySelector('[data-li]').onclick = () => condividiAttestato('percorso', p.id);")
    rep("""'<button class="ghost attestato" title="Attestato di completamento da stampare o salvare in PDF">Attestato</button> '""",
        """'<button class="ghost attestato" title="Attestato di completamento da stampare o salvare in PDF">Attestato</button> ' + (CLOUD && !ADMIN && UTENTE ? '<button class="ghost att-li" title="Condividi l\\'attestato su LinkedIn con un link di verifica">Condividi</button> ' : '')""")
    rep("  box.querySelectorAll('.percorso[data-id] button.attestato').forEach((b) => b.onclick = () => apriAttestato(PERCORSI.find((x) => x.id === b.closest('.percorso').dataset.id)));",
        "  box.querySelectorAll('.percorso[data-id] button.attestato').forEach((b) => b.onclick = () => apriAttestato(PERCORSI.find((x) => x.id === b.closest('.percorso').dataset.id)));\n  box.querySelectorAll('.percorso[data-id] button.att-li').forEach((b) => b.onclick = () => condividiAttestato('percorso', b.closest('.percorso').dataset.id));")
    rep("const PONTE_ES = { ", "const PONTE_ES = { condividiAttestato, ")

if tipo == 'esami':
    if 'es-condividi' in s: print('già'); sys.exit(0)
    rep("""' <button id="es-attestato" class="ghost">Attestato</button>' : ''}""",
        """' <button id="es-attestato" class="ghost">Attestato</button>' + (A.CLOUD ? ' <button id="es-condividi" class="btn li">Condividi su LinkedIn</button>' : '') : ''}""")
    rep("  if (A.$('#es-storico')) setTimeout(",
        """  // 11/12: condivisione con il link di verifica: serve l'esame salvato sul server (l'ultimo dello stesso livello)
  A.$('#es-condividi')?.addEventListener('click', () => { const s = (A.ESAMI_MIEI || []).filter((x) => x.livello === e.livello).pop();
    if (s?.data) A.condividiAttestato('esame', s.data); else A.avvisoBreve('L\\'esame non è ancora salvato sul server: riprova tra qualche secondo.'); });
  if (A.$('#es-storico')) setTimeout(""")

if tipo == 'css':
    if '.dlg-att' in s: print('già'); sys.exit(0)
    s += """
/* 11/12/2026: condivisione dell'attestato su LinkedIn */
.btn.li, button.btn.li { background: #0a66c2; color: #fff; border-color: #0a66c2; }
.btn.li:hover { background: #004182; color: #fff; }
.dlg-att { max-width: 560px; width: calc(100% - 32px); border: 1px solid var(--bordo, #d9e0ea); border-radius: 12px; padding: 20px 22px; }
.dlg-att h3 { margin-top: 0; }
.dlg-att .campo { display: block; margin: 12px 0 8px; }
.dlg-att .campo input { display: block; width: 100%; margin-top: 4px; }
.dlg-att .att-frase { font-weight: 600; color: var(--ok, #1e6b34); }
.dlg-att .riga { display: flex; flex-wrap: wrap; gap: 8px; align-items: center; }
.dlg-att .stato:empty { display: none; }
"""

if tipo == 'en':
    d = json.loads(s)
    nuove = {
        "Condividi l'attestato su LinkedIn": "Share the certificate on LinkedIn",
        "Creo un link alla pagina di verifica dell'attestato: mostra il nome qui sotto, il titolo, il numero di casi, il punteggio medio e il mese. Nessuna email e nessun altro dato. Chi apre il link può provare un caso gratis.":
            "I will create a link to the certificate's verification page: it shows the name below, the title, the number of cases, the average score and the month. No email and no other data. Whoever opens the link can try a case for free.",
        "Nome da mostrare": "Name to show",
        "Ho capito: la pagina dell'attestato la vede chiunque abbia il link": "I understand: anyone with the link can see the certificate page",
        "Crea il link": "Create the link",
        "Pubblica un post su LinkedIn": "Publish a post on LinkedIn",
        "Aggiungi al profilo LinkedIn": "Add to LinkedIn profile",
        "🔗 Copia il link": "🔗 Copy the link",
        "📤 Altro…": "📤 More…",
        "Il post si apre su LinkedIn con l'anteprima dell'attestato; il testo suggerito è già copiato: incollalo e aggiungi due righe tue. «Aggiungi al profilo» lo mette tra le licenze e certificazioni, con il link di verifica.":
            "The post opens on LinkedIn with a preview of the certificate; the suggested text is already copied: paste it and add a couple of lines of your own. «Add to profile» puts it among licences and certifications, with the verification link.",
        "Spunta la casella per continuare.": "Tick the box to continue.",
        "Controllo i risultati…": "Checking the results…",
        "Link copiato.": "Link copied.",
        "Condividi su LinkedIn": "Share on LinkedIn",
        "Condividi": "Share",
        "Condividi l'attestato su LinkedIn con un link di verifica": "Share the certificate on LinkedIn with a verification link",
        "L'esame non è ancora salvato sul server: riprova tra qualche secondo.": "The exam is not saved on the server yet: try again in a few seconds.",
        "Non riuscito: {x}": "Failed: {x}",
        "✓ {x} ha completato il percorso «{x}» su Quiz Radiologia": "✓ {x} completed the «{x}» pathway on Quiz Radiologia",
        "✓ {x} ha superato l'{x} su Quiz Radiologia": "✓ {x} passed the {x} on Quiz Radiologia",
    }
    for k, v in nuove.items(): d.setdefault(k, v)
    ind = 1 if s.startswith('{\n ') and not s.startswith('{\n  ') else (2 if s.startswith('{\n  ') else None)
    s = json.dumps(d, ensure_ascii=False, indent=ind) + ('\n' if s.endswith('\n') else '')
open(p, 'w', encoding='utf-8').write(s); print('ok', tipo)
