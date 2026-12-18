# 18/12/2026: «Imposta la vista del reperto» non più sotto il quiz (la pagina del caso resta l'anteprima dell'esame):
# si imposta dall'editor della domanda, che apre il caso in modalità «imposta vista» con il ritorno all'editor.
W = '/Volumes/Caloggero/piattaforma-quiz/cloud/web/'
def sost(f, a, b):
    s = open(W + f).read(); assert s.count(a) == 1, (f, a[:60], s.count(a)); open(W + f, 'w').write(s.replace(a, b))
# editor: stato della vista e pulsante
sost('index.html', '''  <label class="small">Come risponde lo studente: <select id="ed-localizza-modo">''',
 '''  <div class="ed-vista"><span><b>Vista del reperto</b> — serie, immagine, finestra e segno (ROI) del reperto; serve al pulsante «Mostra il reperto» e alla domanda sulla figura. <span id="ed-vista-stato" class="muted"></span></span>
    <button type="button" id="ed-vista-imposta" class="ghost">📍 Imposta sul visualizzatore</button></div>
  <label class="small">Come risponde lo studente: <select id="ed-localizza-modo">''')
sost('index.html', 'si confronta con il segno della «vista del reperto» (salvala dalla pagina del caso disegnando una ROI sul reperto)',
 'si confronta con il segno della «vista del reperto» (impostala qui sotto disegnando una ROI sul reperto)')
# pagina del caso: barra «imposta vista» con ritorno all'editor
sost('index.html', '''      <span id="vista-stato" class="muted small"></span>
    </div>''', '''      <span id="vista-stato" class="muted small"></span>
      <a id="vista-torna" class="small" href="#/editor">← Torna all'editor della domanda</a>
    </div>''')
sost('app.js', "  $('#q-docente-vista').hidden = !AUTORE; $('#vista-stato').textContent = AUTORE ? (V.caso.vista ? 'Vista del reperto già impostata' : 'Nessuna vista del reperto') : '';",
 "  // 18/12: la pagina del caso è l'anteprima dell'esame; la vista del reperto si imposta solo arrivando dall'editor della domanda\n"
 "  { const imp = AUTORE && leggiSessione('quiz-imposta-vista', null) === V.caso.id; $('#q-docente-vista').hidden = !imp;\n"
 "    $('#vista-stato').textContent = imp ? (V.caso.vista ? 'Vista del reperto già impostata: scegli serie, immagine e finestra, disegna una ROI sul reperto e salva di nuovo per cambiarla' : 'Scegli serie, immagine e finestra, disegna una ROI sul reperto e salva') : '';\n"
 "    $('#vista-torna').href = '#/editor/' + encodeURIComponent(V.caso.id); }")
sost('app.js', "$('#btn-salva-vista').addEventListener('click', async () => {",
 "$('#vista-torna').addEventListener('click', () => scriviSessione('quiz-imposta-vista', null));\n"
 "$('#ed-vista-imposta').addEventListener('click', () => { if (!edCaso) return; scriviSessione('quiz-imposta-vista', edCaso.id); location.hash = '#/caso/' + encodeURIComponent(edCaso.id); });\n"
 "$('#btn-salva-vista').addEventListener('click', async () => {")
sost('app.js', "  $('#ed-localizza').checked = !!edCaso.localizza;",
 "  { const vs = edCaso.vista; $('#ed-vista-stato').textContent = vs ? `(impostata: immagine ${vs.idx + 1}${vs.segno ? ', con il segno' : ', senza segno'}${vs.misura ? ', con la misura di riferimento' : ''}${vs.nota ? ' — ' + vs.nota : ''})` : '(non impostata)'; }\n"
 "  $('#ed-localizza').checked = !!edCaso.localizza;")
sost('app.js', "disegna una ROI sul reperto e usa «Imposta la vista del reperto»).'", "disegna una ROI sul reperto: «Modifica» → «Imposta sul visualizzatore»).'")
s = open(W + 'style.css').read()
if '.ed-vista{' not in s:
    s += "\n/* 18/12: vista del reperto nell'editor della domanda */\n.ed-vista{display:flex;gap:.8rem;align-items:center;flex-wrap:wrap;margin:.4rem 0 .6rem}.ed-vista>span{flex:1 1 20rem}\n#q-docente-vista #vista-torna{display:block;margin-top:.4rem}\n"
    open(W + 'style.css', 'w').write(s)
print('ok')
