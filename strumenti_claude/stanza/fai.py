W='/Volumes/Caloggero/piattaforma-quiz/cloud/web/'
F='''<a href="https://doi.org/10.6084/m9.figshare.c.4107803">FUMPE</a> (Masoudi et al., 2018), <a href="https://doi.org/10.6084/m9.figshare.22363012">FracAtlas</a> (Abedeen et al., 2023), <a href="https://doi.org/10.7937/3RAG-D070">ReMIND</a> (Juvekar et al., 2023), <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>; <a href="https://doi.org/10.7937/TCIA.2019.IX49E8NX">C4KC-KiTS</a> (Heller et al., 2019), <a href="https://creativecommons.org/licenses/by/3.0/">CC BY 3.0</a>.'''
IT=dict(lang='it',file='stanza-chiusa.html',alt='stanza-chiusa.en.html',altn='English',home='/',tit='Stanza chiusa: si esce solo con il visualizzatore',h1='Sei chiuso in sala di refertazione',desc='Un’escape room di radiologia da giocare in un visualizzatore DICOM vero, con esami veri. Cinque enigmi, circa 10 minuti, senza account.',
 guida='Quattro esami veri, un visualizzatore DICOM vero. Ogni enigma si risolve con uno dei suoi strumenti e ti dà una cifra. Con tutte e quattro si apre la porta.',
 li=['<b>Densità</b>ROI con la media in HU','<b>Finestra e zoom</b>su una radiografia','<b>Serie sincronizzate</b>FLAIR e T1 a confronto','<b>Coronale ricostruita</b>e righello'],
 entra='Entra nella stanza',tempo='Circa 10 minuti, da soli o in reparto. Senza account. Meglio al computer; funziona anche dal telefono.',poster='Poster con QR da appendere in reparto (PDF)',pdf='stanza-chiusa-poster.pdf',visore='Visualizzatore DICOM con l’esame dell’enigma',cifre='Cifre trovate',esci='← Esci dalla stanza',
 fh='La porta è aperta',wa='Sfida un collega su WhatsApp',casi='Leggi altri casi',vis='Apri i tuoi esami nel visualizzatore',ancora='Ricomincia',
 note='''<b>Che cosa sapere.</b> È un gioco per imparare a usare il visualizzatore, non un esame. Le misure hanno margini larghi, perché due persone non misurano mai allo stesso modo. Le soluzioni rivelano la risposta di quattro casi di prova del sito.<br><b>Da dove vengono le risposte.</b> Trombi, frattura e lesioni sono indicati dalle raccolte; per encefalo e rene c’è l’istologia. Le misure e i testi sono preparati con l’intelligenza artificiale e <b>non ancora verificati da un medico</b>. Se trovi un errore scrivi a <a href="mailto:info@radio-quiz.it">info@radio-quiz.it</a>.<br><b>Privacy.</b> I progressi restano in questo browser e non vengono inviati. I casi si aprono come gli altri casi di prova: il sito conta solo quante volte.<br><b>Immagini.</b> '''+F,foot='Strumento didattico, non è un dispositivo medico.',lic='Licenze e crediti',
 pt='La sala di refertazione è chiusa a chiave',ps='Escape room di radiologia, in un visualizzatore DICOM vero',pi=['4 esami veri, 5 enigmi','Circa 10 minuti, da soli o in squadra','Senza account, dal computer o dal telefono'],pq='Inquadra ed entra',pp='Progetto didattico indipendente e gratuito. Non è un dispositivo medico.')
EN=dict(lang='en',file='stanza-chiusa.en.html',alt='stanza-chiusa.html',altn='Italiano',home='/en/',tit='Locked room: the viewer is the only way out',h1='You are locked in the reading room',desc='A radiology escape room to play in a real DICOM viewer, with real exams. Five puzzles, about 10 minutes, no account.',
 guida='Four real exams, one real DICOM viewer. Each puzzle is solved with one of its tools and gives you a digit. All four open the door.',
 li=['<b>Density</b>ROI with mean HU','<b>Window and zoom</b>on a radiograph','<b>Linked series</b>FLAIR next to T1','<b>Reconstructed coronal</b>and ruler'],
 entra='Enter the room',tempo='About 10 minutes, alone or with your department. No account. Best on a computer; it works on a phone too.',poster='Poster with QR code for your department (PDF)',pdf='stanza-chiusa-poster.en.pdf',visore='DICOM viewer with the puzzle exam',cifre='Digits found',esci='← Leave the room',
 fh='The door is open',wa='Challenge a colleague on WhatsApp',casi='Read more cases',vis='Open your own exams in the viewer',ancora='Start again',
 note='''<b>What to know.</b> It is a game to learn how to use the viewer, not a test. Measurements have wide margins, because no two people measure the same way. The solutions give away the answer to four trial cases on this site.<br><b>Where the answers come from.</b> Clots, fracture and lesions are marked by the datasets; brain and kidney have histology. Measurements and texts were prepared with artificial intelligence and are <b>not yet verified by a physician</b>. If you find an error, write to <a href="mailto:info@radio-quiz.it">info@radio-quiz.it</a>.<br><b>Privacy.</b> Your progress stays in this browser and is not sent. Cases open like the other trial cases: the site only counts how many times.<br><b>Images.</b> '''+F,foot='Educational tool, not a medical device.',lic='Licences and credits',
 pt='The reading room is locked',ps='A radiology escape room in a real DICOM viewer',pi=['4 real exams, 5 puzzles','About 10 minutes, alone or as a team','No account, on computer or phone'],pq='Scan and enter',pp='Independent, free educational project. Not a medical device.')
T='''<!doctype html>
<html lang="{lang}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{tit} — Quiz Radiologia</title>
<meta name="description" content="{desc}">
<link rel="canonical" href="https://radio-quiz.it/{file}">
<link rel="alternate" hreflang="it" href="https://radio-quiz.it/stanza-chiusa.html">
<link rel="alternate" hreflang="en" href="https://radio-quiz.it/stanza-chiusa.en.html">
<link rel="icon" href="/logo.svg">
<link rel="stylesheet" href="/stanza/stanza.css">
</head>
<body><main>
<nav class="briciole"><a href="{home}">Quiz Radiologia</a></nav>
<section id="inizio"><h1>{h1}</h1><p class="guida">{guida}</p>
<ul class="strumenti">{lis}</ul>
<div class="riga"><button class="si" id="entra" disabled>{entra}</button><a class="btn" href="/{pdf}">{poster}</a></div><p>{tempo}</p></section>
<section id="gioco" hidden><iframe id="visore" title="{visore}" allow="fullscreen"></iframe>
<div class="lato"><div id="cifre" role="group" aria-label="{cifre}"></div><div id="enigma"></div><a class="btn" id="esci" href="/{file}">{esci}</a></div></section>
<section id="fine" hidden><h1>{fh}</h1><p class="guida" id="fine-testo"></p><div class="riga"><a class="btn si" id="wa" target="_blank" rel="noopener">{wa}</a><a class="btn" href="{app}">{casi}</a><a class="btn" href="/client/index.html">{vis}</a><button id="ancora">{ancora}</button></div></section>
<div class="note"><p>{note}</p><p>{foot} <a href="/{alt}">{altn}</a> · <a href="/licenze.html">{lic}</a></p></div>
</main>
<script type="module" src="/stanza/stanza.js"></script>
</body>
</html>
'''
P='''<!doctype html><html lang="{lang}"><meta charset="utf-8"><style>@page{{size:A4;margin:0}}*{{box-sizing:border-box}}body{{margin:0;width:210mm;height:297mm;padding:20mm 18mm;background:#0b0e14;color:#eef2fa;font:17pt/1.4 system-ui,sans-serif;display:flex;flex-direction:column;-webkit-print-color-adjust:exact}}h1{{font-size:50pt;line-height:1.02;margin:0 0 7mm}}.s{{color:#7db4ff;font-size:20pt;margin:0 0 9mm}}img{{width:100%;height:92mm;object-fit:cover;object-position:50% 0;border-radius:4mm}}.g{{display:flex;gap:10mm;align-items:center;margin-top:10mm}}.q{{background:#fff;padding:4mm;border-radius:4mm;flex:none}}.q svg{{display:block;width:48mm;height:48mm}}ul{{margin:0;padding-left:6mm}}li{{margin-bottom:2mm}}.u{{color:#ffd166;font-weight:700;margin:4mm 0 0}}.u span{{white-space:nowrap;font-size:15pt}}.p{{margin:auto 0 0;font-size:10pt;color:#a9b4c8}}</style><h1>{pt}</h1><p class="s">{ps}</p><img src="data:image/png;base64,{im}"><div class="g"><div class="q">{qr}</div><div><ul>{pl}</ul><p class="u">{pq}<br><span>radio-quiz.it/{file}</span></p></div></div><p class="p">radio-quiz.it · {pp}</p></html>'''
import base64,os
for d in(IT,EN):
    d['lis']=''.join('<li>'+x+'</li>' for x in d['li']); d['app']='/?lang=en#/prova' if d['lang']=='en' else '/#/prova'; open(W+d['file'],'w').write(T.format(**d))
    s='poster_%s.png'%d['lang']
    if os.path.exists(s): open('poster_%s.html'%d['lang'],'w').write(P.format(**d,im=base64.b64encode(open(s,'rb').read()).decode(),qr=open('qr-%s.svg'%d['lang']).read(),pl=''.join('<li>'+x+'</li>' for x in d['pi'])))
