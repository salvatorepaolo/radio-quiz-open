import re
IT=dict(lang='it',file='radiografie-in-serie.html',alt='radiografie-in-serie.en.html',tit='Radiografie in serie: frattura sì o no?',desc='Allenamento rapido sulle fratture del polso dei bambini: 20 radiografie vere con correzione immediata, e «Prima tu, poi l’IA» per misurare quanto l’intelligenza artificiale aiuta o inganna.',home='/',nav='Radiografie in serie',
 sub='Polsi di bambini e ragazzi dopo un trauma. Radiografie vere e anonime, con la correzione subito dopo ogni risposta.',
 a='Serie rapida',at='20 radiografie. Tocca il punto della frattura, oppure «Nessuna frattura». Alla fine vedi quante fratture trovi e quante radiografie normali riconosci.',ab='Comincia: 20 radiografie',
 b='Prima tu, poi l’IA',bt='12 radiografie. Rispondi tu, poi compare l’IA e puoi cambiare idea. Alla fine vedi quante volte ti ha aiutato e quante ti ha ingannato.',bw='Le risposte dell’IA sono vere, ma ho scelto apposta molti suoi errori.',bb='Comincia: 12 radiografie',
 piu='Ingrandisci',meno='Riduci',inv='Inverti',esci='Esci',lastra='Radiografia: tocca per segnare la frattura',
 note='''<b>Che cosa sapere.</b> Circa metà delle radiografie ha una frattura: molto più che in un pronto soccorso, quindi i risultati non dicono come andresti nella pratica. Si vede una sola proiezione, mentre un esame vero ne ha almeno due. Le immagini sono ridotte a 900 pixel.<br><b>Chi ha deciso la risposta giusta.</b> I riquadri verdi e i codici delle fratture sono dei radiologi pediatrici di Graz che hanno preparato la raccolta. Le frasi di spiegazione sono preparate con l’intelligenza artificiale e <b>non ancora verificate da un medico</b>. Se trovi un errore scrivi a <a href="mailto:info@radio-quiz.it">info@radio-quiz.it</a>.<br><b>L’IA.</b> È la nostra rete «fratture-v1», alla soglia alta; queste immagini non sono servite per addestrarla. Sul suo gruppo di prova trova una frattura nel 97,5% delle radiografie che ne hanno una e lascia pulite l’84,5% di quelle normali: qui gli errori sono molti di più perché sono stati scelti.<br><b>Privacy.</b> Senza accesso i risultati restano in questo browser e non vengono inviati. Se sei nel tuo account si salvano lì: data, radiografie viste ed esito di ogni risposta. Li vedi solo tu, non i docenti, e puoi cancellarli da questa pagina.<br><b>Immagini.</b> <a href="https://doi.org/10.1038/s41597-022-01328-z">GRAZPEDWRI-DX</a> (Nagy E. et al., Scientific Data 2022), <a href="https://creativecommons.org/licenses/by/4.0/deed.it">CC BY 4.0</a>, ridotte e convertite a 8 bit.''',
 foot='Strumento didattico, non è un dispositivo medico.',altn='English',lic='Licenze e crediti',car='Carico…')
EN=dict(lang='en',file='radiografie-in-serie.en.html',alt='radiografie-in-serie.html',tit='Radiographs in series: fracture or not?',desc='Quick practice on children’s wrist fractures: 20 real radiographs with immediate feedback, and “You first, then the AI” to measure how much artificial intelligence helps or misleads you.',home='/en/',nav='Radiographs in series',
 sub='Wrists of children and teenagers after an injury. Real, anonymous radiographs, with the answer right after each one.',
 a='Quick series',at='20 radiographs. Tap the fracture, or “No fracture”. At the end you see how many fractures you find and how many normal radiographs you recognise.',ab='Start: 20 radiographs',
 b='You first, then the AI',bt='12 radiographs. You answer, then the AI appears and you can change your mind. At the end you see how often it helped and how often it misled you.',bw='The AI answers are real, but many of its errors were chosen on purpose.',bb='Start: 12 radiographs',
 piu='Zoom in',meno='Zoom out',inv='Invert',esci='Exit',lastra='Radiograph: tap to mark the fracture',
 note='''<b>What to know.</b> About half of the radiographs have a fracture: far more than in an emergency department, so the results do not tell you how you would do in practice. Only one view is shown, while a real exam has at least two. Images are reduced to 900 pixels.<br><b>Who decided the right answer.</b> The green boxes and fracture codes come from the pediatric radiologists in Graz who prepared the dataset. The explanations were prepared with artificial intelligence and are <b>not yet verified by a physician</b>. If you find an error, write to <a href="mailto:info@radio-quiz.it">info@radio-quiz.it</a>.<br><b>The AI.</b> It is our “fratture-v1” network, at the high threshold; these images were not used to train it. On its test set it flags 97.5% of radiographs with a fracture and leaves 84.5% of normal ones clean: here errors are far more frequent because they were selected.<br><b>Privacy.</b> Without signing in, results stay in this browser and are not sent. If you are signed in, they are saved in your account: date, radiographs seen and outcome of each answer. Only you see them, not your teachers, and you can delete them from this page.<br><b>Images.</b> <a href="https://doi.org/10.1038/s41597-022-01328-z">GRAZPEDWRI-DX</a> (Nagy E. et al., Scientific Data 2022), <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>, reduced and converted to 8 bits.''',
 foot='Educational tool, not a medical device.',altn='Italiano',lic='Licences and credits',car='Loading…')
T='''<!doctype html>
<html lang="{lang}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{tit} — Quiz Radiologia</title>
<meta name="description" content="{desc}">
<link rel="canonical" href="https://radio-quiz.it/{file}">
<link rel="alternate" hreflang="it" href="https://radio-quiz.it/radiografie-in-serie.html">
<link rel="alternate" hreflang="en" href="https://radio-quiz.it/radiografie-in-serie.en.html">
<link rel="icon" href="/logo.svg">
<link rel="stylesheet" href="/serie-rx/serie.css">
</head>
<body><main>
<nav class="briciole"><a href="{home}">Quiz Radiologia</a> › {nav}</nav>
<section id="inizio"><h1>{tit}</h1><p class="dim">{sub}</p>
<div class="scelte"><div class="scelta"><h2>{a}</h2><p>{at}</p><button class="si" id="via-a" disabled>{ab}</button></div>
<div class="scelta"><h2>{b}</h2><p>{bt}</p><p class="dim">{bw}</p><button class="si" id="via-b" disabled>{bb}</button></div></div>
<div id="storico"></div></section>
<section id="lettura" hidden><p style="margin:0"><b id="conta"></b> <span class="dim" id="chi"></span></p><div class="barra"><i id="avanza"></i></div>
<div class="lettura"><div><div class="lastra" id="lastra" role="img" aria-label="{lastra}"><div class="piano" id="piano"></div></div>
<div class="strum"><button id="meno" aria-label="{meno}">−</button><button id="piu" aria-label="{piu}">+</button><button id="inverti" aria-pressed="false">{inv}</button><button id="esci">{esci}</button></div></div>
<div class="lato"><div class="scatola" id="pannello"></div></div></div></section>
<section id="fine" hidden></section>
<div class="note"><p>{note}</p><p>{foot} <a href="/{alt}">{altn}</a> · <a href="/licenze.html">{lic}</a></p></div>
</main>
<script type="module" src="/serie-rx/serie.js"></script>
</body>
</html>
'''
for d in(IT,EN): open(d['file'],'w').write(T.format(**d).replace('ho scelto apposta molti suoi errori','molti suoi errori sono stati scelti apposta'))
