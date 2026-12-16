# 16/12/2026: pulsante «Condividi su Instagram» (menu di condivisione del telefono con l'immagine allegata)
import pathlib, json
p = pathlib.Path('badge.js'); s = p.read_text()
def una(v, n, k):
    global s
    if k in s: return
    assert s.count(v) == 1, v[:60]; s = s.replace(v, n)
una("""      <p class="riga"><button type="button" class="ghost" data-img="storia">⬇ Storia 1080×1920</button> <button type="button" class="ghost" data-img="quadrata">⬇ Quadrata 1080×1080</button></p></div>""",
"""      <p class="riga"><button type="button" class="primary" id="bd-ig" hidden>📤 Condividi su Instagram</button> <button type="button" class="ghost" data-img="storia">⬇ Storia 1080×1920</button> <button type="button" class="ghost" data-img="quadrata">⬇ Quadrata 1080×1080</button></p>
      <p class="muted small" id="bd-ig-nota" hidden>Si apre il menu del telefono con l'immagine già allegata: scegli Instagram (storia, post o messaggio), TikTok o WhatsApp. Se hai creato il link qui sotto, è già copiato: nella storia aggiungilo con lo sticker «Link».</p></div>""", 'id="bd-ig"')
una("""  d.querySelector('#bd-crea').onclick = async () => {""",
"""  // 16/12: sul telefono l'immagine va direttamente nel menu di condivisione (Web Share API con file). L'immagine si prepara
  // prima del tocco: Safari accetta navigator.share solo subito dopo il gesto dell'utente.
  let fileIg = null, linkBd = '', prepIg = 0;
  const preparaIg = () => { const n = nome(), k = ++prepIg; fileIg = null; if (n.length < 2) return;
    disegna(b, n, 'storia').toBlob((bl) => { if (k === prepIg && bl) fileIg = new File([bl], `badge-${b.id}.png`, { type: 'image/png' }); }, 'image/png'); };
  try {
    const prova = new File([new Blob(['x'], { type: 'image/png' })], 'x.png', { type: 'image/png' });
    if (navigator.canShare?.({ files: [prova] }) && matchMedia('(pointer: coarse)').matches) {
      d.querySelector('#bd-ig').hidden = d.querySelector('#bd-ig-nota').hidden = false;
      (document.fonts?.load('800 40px Inter') || Promise.resolve()).catch(() => {}).then(preparaIg);
      let t = 0; d.querySelector('#bd-nome').addEventListener('input', () => { clearTimeout(t); t = setTimeout(preparaIg, 300); });
      d.querySelector('#bd-ig').onclick = () => {
        if (nome().length < 2) { msg('Scrivi il nome da mostrare.'); return; }
        if (!fileIg) { msg('Preparo l\\'immagine… riprova tra un attimo.'); preparaIg(); return; }
        if (linkBd) copia(linkBd);
        navigator.share({ files: [fileIg], title: titolo(b), text: `${titolo(b)} · radio-quiz.it` })
          .then(() => msg(linkBd ? 'Condiviso ✓ Il link è negli appunti per lo sticker «Link».' : 'Condiviso ✓')).catch((e) => { if (e?.name !== 'AbortError') msg('Condivisione non riuscita: usa «Storia 1080×1920».'); });
      };
    }
  } catch {}
  d.querySelector('#bd-crea').onclick = async () => {""", 'fileIg = null, linkBd')
una("""    msg(''); d.querySelector('#bd-crea').hidden = true; d.querySelector('#bd-pronto').hidden = false;""",
"""    msg(''); linkBd = r.link; d.querySelector('#bd-crea').hidden = true; d.querySelector('#bd-pronto').hidden = false;""", 'linkBd = r.link;')
p.write_text(s)
p = pathlib.Path('lingua/en.json'); d = json.loads(p.read_text())
for k, v in {'📤 Condividi su Instagram': '📤 Share on Instagram',
  "Si apre il menu del telefono con l'immagine già allegata: scegli Instagram (storia, post o messaggio), TikTok o WhatsApp. Se hai creato il link qui sotto, è già copiato: nella storia aggiungilo con lo sticker «Link».":
  "Your phone's share menu opens with the image attached: choose Instagram (story, post or message), TikTok or WhatsApp. If you created the link below, it is already copied: add it to your story with the “Link” sticker.",
  "Preparo l'immagine… riprova tra un attimo.": 'Preparing the image… try again in a moment.',
  'Condiviso ✓ Il link è negli appunti per lo sticker «Link».': 'Shared ✓ The link is in your clipboard for the “Link” sticker.', 'Condiviso ✓': 'Shared ✓',
  'Condivisione non riuscita: usa «Storia 1080×1920».': 'Sharing failed: use “Story 1080×1920”.'}.items(): d.setdefault(k, v)
p.write_text(json.dumps(d, ensure_ascii=False, separators=(',', ':')))
print('ok')
# 16/12 10:01: «anche tiktok», «e facebook»: lo stesso menu del telefono, pulsante con i tre nomi
p = pathlib.Path('badge.js'); s = p.read_text()
s = s.replace('>📤 Condividi su Instagram</button>', '>📤 Instagram · TikTok · Facebook</button>')
s = s.replace("Si apre il menu del telefono con l'immagine già allegata: scegli Instagram (storia, post o messaggio), TikTok o WhatsApp. Se hai creato il link qui sotto, è già copiato: nella storia aggiungilo con lo sticker «Link».",
  "Si apre il menu del telefono con l'immagine già allegata: scegli Instagram (storia o post), TikTok (post con foto) o Facebook (storia o post), oppure WhatsApp. Se hai creato il link qui sotto, è già copiato: nelle storie di Instagram e Facebook aggiungilo con lo sticker «Link».")
p.write_text(s)
p = pathlib.Path('lingua/en.json'); d = json.loads(p.read_text())
d.setdefault('📤 Instagram · TikTok · Facebook', '📤 Instagram · TikTok · Facebook')
d.setdefault("Si apre il menu del telefono con l'immagine già allegata: scegli Instagram (storia o post), TikTok (post con foto) o Facebook (storia o post), oppure WhatsApp. Se hai creato il link qui sotto, è già copiato: nelle storie di Instagram e Facebook aggiungilo con lo sticker «Link».",
  "Your phone's share menu opens with the image attached: choose Instagram (story or post), TikTok (photo post) or Facebook (story or post), or WhatsApp. If you created the link below, it is already copied: add it to Instagram and Facebook stories with the “Link” sticker.")
d.pop('📤 Instagram · TikTok · Facebook', None)   # uguale in inglese: nessuna voce (il test vuole traduzioni diverse dall'originale? no: aggiungi() le ignora)
p.write_text(json.dumps(d, ensure_ascii=False, separators=(',', ':')))
print('ok2')
# 16/12 10:01: «whatsapp»: anche nel nome del pulsante (l'immagine va anche nello stato di WhatsApp)
p = pathlib.Path('badge.js'); s = p.read_text()
s = s.replace('>📤 Instagram · TikTok · Facebook</button>', '>📤 Instagram · TikTok · Facebook · WhatsApp</button>')
s = s.replace("o Facebook (storia o post), oppure WhatsApp. Se hai creato", "Facebook (storia o post) o WhatsApp (chat o stato). Se hai creato")
p.write_text(s)
p = pathlib.Path('lingua/en.json'); d = json.loads(p.read_text())
d.setdefault("Si apre il menu del telefono con l'immagine già allegata: scegli Instagram (storia o post), TikTok (post con foto), Facebook (storia o post) o WhatsApp (chat o stato). Se hai creato il link qui sotto, è già copiato: nelle storie di Instagram e Facebook aggiungilo con lo sticker «Link».",
  "Your phone's share menu opens with the image attached: choose Instagram (story or post), TikTok (photo post), Facebook (story or post) or WhatsApp (chat or status). If you created the link below, it is already copied: add it to Instagram and Facebook stories with the “Link” sticker.")
p.write_text(json.dumps(d, ensure_ascii=False, separators=(',', ':')))
print('ok3')
# virgola e sottotitolo con tutti i social
p = pathlib.Path('badge.js'); s = p.read_text()
s = s.replace("TikTok (post con foto) Facebook (storia o post)", "TikTok (post con foto), Facebook (storia o post)")
s = s.replace("per le storie e i post di Instagram e TikTok: si crea qui, nel browser", "per storie e post di Instagram, TikTok, Facebook e WhatsApp: si crea qui, nel browser")
p.write_text(s)
p = pathlib.Path('lingua/en.json'); d = json.loads(p.read_text())
for k in [k for k in d if k.startswith("Si apre il menu del telefono con l'immagine già allegata") or k == 'per le storie e i post di Instagram e TikTok: si crea qui, nel browser']: del d[k]
d["Si apre il menu del telefono con l'immagine già allegata: scegli Instagram (storia o post), TikTok (post con foto), Facebook (storia o post) o WhatsApp (chat o stato). Se hai creato il link qui sotto, è già copiato: nelle storie di Instagram e Facebook aggiungilo con lo sticker «Link»."] = "Your phone's share menu opens with the image attached: choose Instagram (story or post), TikTok (photo post), Facebook (story or post) or WhatsApp (chat or status). If you created the link below, it is already copied: add it to Instagram and Facebook stories with the “Link” sticker."
d['per storie e post di Instagram, TikTok, Facebook e WhatsApp: si crea qui, nel browser'] = 'for Instagram, TikTok, Facebook and WhatsApp stories and posts: created here, in your browser'
p.write_text(json.dumps(d, ensure_ascii=False, separators=(',', ':')))
print('ok4')
p = pathlib.Path('lingua/en.json'); d = json.loads(p.read_text())
if d.pop('📤 Condividi su Instagram', None): p.write_text(json.dumps(d, ensure_ascii=False, separators=(',', ':')))
