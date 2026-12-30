# pagine_giochi_whatsapp.py (30/12/2026): anteprima in chat (Open Graph) e tasto WhatsApp nelle tre pagine dei giochi con pagina propria. uso: python pagine_giochi_whatsapp.py <web>
import sys
W=sys.argv[1]; B='https://radio-quiz.it'
# anteprima e WhatsApp nelle tre pagine dei giochi già esistenti
import re, urllib.parse
ST={'dove-sei':(('Guarda il ritaglio e ritrova quel punto in un esame vero, in 60 secondi. Oggi la prova è uguale per tutti:','Manda il gioco su WhatsApp'),('Look at the clipping and find that spot in a real scan, in 60 seconds. Today\'s challenge is the same for everyone:','Send the game on WhatsApp')),
'referto-perduto':(('Un referto bloccato da un codice, quattro enigmi in un visualizzatore vero. Riesci ad aprirlo?','Manda il gioco su WhatsApp'),('A report locked by a code, four puzzles in a real viewer. Can you open it?','Send the game on WhatsApp')),
'radiografie-in-serie':(('Frattura sì o no? Rispondi sulla radiografia, poi guarda che cosa ha detto l\'IA. Può sbagliare anche lei:','Manda il gioco su WhatsApp'),('Fracture or not? Answer on the X-ray, then see what the AI said. It can be wrong too:','Send the game on WhatsApp'))}
for g,ll in ST.items():
    for k in (0,1):
        s='.en' if k else ''; f=f'{W}/{g}{s}.html'; h=open(f).read(); u=f'{B}/{g}{s}.html'
        if 'og:image' in h: continue
        t=re.search(r'<title>(.*?)</title>',h).group(1); d=re.search(r'name="description" content="(.*?)"',h).group(1)
        h=h.replace('<link rel="icon"',f'<meta property="og:type" content="website"><meta property="og:site_name" content="Quiz Radiologia"><meta property="og:title" content="{t}"><meta property="og:description" content="{d}"><meta property="og:url" content="{u}"><meta property="og:image" content="{B}/img/gioco-{g}{'-en' if k else ''}.jpg"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta name="twitter:card" content="summary_large_image">\n<link rel="icon"',1)
        i=h.index('</section>',h.index('id="inizio"')); w='https://wa.me/?text='+urllib.parse.quote(ll[k][0]+' '+u,safe='')
        h=h[:i]+f'<p><a class="btn" target="_blank" rel="noopener" href="{w}">{ll[k][1]}</a></p>'+h[i:]
        open(f,'w').write(h); print(f)
