# revisione_screening.py (6/12/2026): correzioni dopo la rilettura delle immagini da parte di Claude («correggi i casi di screening»).
# Per i reperti ben visibili: vista della correzione con il segno (coordinate lette sui riquadri di _viste/screening/rev,
# convertite in pixel dell'immagine), sede, difficoltà e una frase descrittiva; per gli altri solo la difficoltà e la nota.
import os,json
H=os.path.expanduser('~/mnt/Volumes--Caloggero'); CF=H+'/piattaforma-quiz/casi-free/'; RV=H+'/_viste/screening/rev/'
# caso: (pannello 0=CC 1=MLO, x0,y0,x1,y1 in coordinate dei riquadri di revisione), sede, difficoltà, descrizione IT, descrizione EN
R={
 '009':(0,(0,415,175,515),'mammella sinistra, regione centrale, terzo posteriore','Intermedio',
   'Lettura delle immagini: microcalcificazioni fini, numerose, a distribuzione regionale-segmentaria nel terzo posteriore della regione centrale, visibili in CC e in MLO (in MLO all\'altezza del capezzolo, in profondità), in una mammella densa.',
   'Image reading: numerous fine microcalcifications with regional-segmental distribution in the posterior third of the central region, visible on CC and MLO (on MLO at nipple level, deep), in a dense breast.'),
 '021':(0,(115,550,215,695),'mammella destra, quadrante infero-interno, vicino al capezzolo','Base',
   'Lettura delle immagini: microcalcificazioni pleomorfe raggruppate, a distribuzione lineare-segmentaria, dal capezzolo verso il quadrante infero-interno; si ritrovano in CC e in MLO.',
   'Image reading: grouped pleomorphic microcalcifications with linear-segmental distribution, from the nipple towards the lower inner quadrant; seen on CC and MLO.'),
 '022':(0,(155,365,255,515),'mammella sinistra, unione dei quadranti superiori (ore 12), terzo medio','Base',
   'Lettura delle immagini: massa irregolare ad alta densità con margini spiculati, di circa 2-3 cm, nel terzo medio; in CC è all\'altezza del capezzolo, in MLO sopra il capezzolo: unione dei quadranti superiori.',
   'Image reading: irregular high-density mass with spiculated margins, about 2-3 cm, in the middle third; on CC it is at nipple level, on MLO above the nipple: junction of the upper quadrants.'),
 '024':(0,(115,235,265,525),'mammella destra, prevalente nel quadrante supero-esterno, area estesa','Intermedio',
   'Lettura delle immagini: microcalcificazioni fini pleomorfe estese su un\'ampia area, prevalente nel quadrante supero-esterno, visibili in CC e in MLO. In CC il grande ovale denso vicino al capezzolo è il marcatore del capezzolo, non una massa.',
   'Image reading: fine pleomorphic microcalcifications spread over a wide area, mainly in the upper outer quadrant, seen on CC and MLO. On CC the large dense oval near the nipple is the nipple marker, not a mass.'),
 '025':(1,(455,580,580,690),'mammella sinistra, quadrante supero-esterno, con linfonodi ascellari','Base',
   'Lettura delle immagini: più masse ad alta densità nel quadrante supero-esterno (in CC nella metà laterale) e, in MLO, linfonodi ascellari ingranditi, rotondeggianti e densi, senza ilo adiposo: reperto da richiamare subito.',
   'Image reading: several high-density masses in the upper outer quadrant (on CC in the lateral half) and, on MLO, enlarged, round, dense axillary lymph nodes without a fatty hilum: a finding to recall at once.'),
 '026':(1,(365,375,485,585),'mammella destra, quadrante supero-interno, terzo anteriore-medio','Intermedio',
   'Lettura delle immagini: area densa irregolare con distorsione del tessuto circostante, dietro il capezzolo verso il quadrante supero-interno (in CC sotto la riga del capezzolo, in MLO sopra), visibile nelle due proiezioni.',
   'Image reading: irregular dense area with distortion of the surrounding tissue, behind the nipple towards the upper inner quadrant (on CC below the nipple line, on MLO above it), visible in both views.'),
 '001':(1,(390,230,515,360),'mammella sinistra, quadranti superiori (sede in CC non certa)','Intermedio',
   'Lettura delle immagini: in MLO massa ovale, in parte circoscritta, nei quadranti superiori; in CC il corrispondente non è sicuro in una mammella eterogeneamente densa.',
   'Image reading: on MLO an oval, partly circumscribed mass in the upper quadrants; on CC the counterpart is not certain in a heterogeneously dense breast.'),
}
# lesioni non viste con sicurezza da Claude: difficoltà Avanzato e nota (il caso resta valido: esito dalla biopsia)
AVANZ=['002','004','005','008','016','028','029','012']
NOTA_AV=('Lettura delle immagini (Claude, 6/12): la lesione non si riconosce con sicurezza a questa risoluzione (mammella densa o reperto sottile); '
         'difficoltà «Avanzato». Il docente può confermarla e aggiungere la vista con il segno.')
TR={}
for n,(pan,(x0,y0,x1,y1),sede,diff,it,en) in R.items():
    cid=f'caso-scr-{n}'; c=json.load(open(CF+cid+'/caso.json')); cr=json.load(open(RV+cid+'.crop.json'))
    r0,c0,h,w=cr[pan]; s=h/900; px0=0 if pan==0 else round(cr[0][3]*900/cr[0][2])+10
    a={'x':round(c0+(x0-px0)*s,1),'y':round(r0+(y0-30)*s,1)}; b={'x':round(c0+(x1-px0)*s,1),'y':round(r0+(y1-30)*s,1)}
    c['vista']={'serie':pan,'idx':0,'zoom':1,'panX':0,'panY':0,'segno':{'a':a,'b':b},'nota':f'Reperto ({sede}): lettura di Claude, da confermare dal docente'}
    c['difficolta']=diff
    for l in c['screening']['lesioni']: l['sede']=sede[0].upper()+sede[1:]
    if it not in c['spiegazione']: c['spiegazione']=c['spiegazione'].replace('\nLa collezione indica lato e tipo della lesione, non la sede precisa.','')+'\n'+it
    if '[revisione Claude 6/12]' not in c['nota_docente']: c['nota_docente']+=f' [revisione Claude 6/12] Reperto visto sulle immagini: {sede}; segno della vista e sede sono lettura di Claude, da confermare.'
    json.dump(c,open(CF+cid+'/caso.json','w'),ensure_ascii=False,indent=1)
    TR[cid]={it:en,c['vista']['nota']:f'Finding ({sede}): read by Claude, to be confirmed by the teacher'}
    print(cid,pan,a,b)
for n in AVANZ:
    cid=f'caso-scr-{n}'; c=json.load(open(CF+cid+'/caso.json')); c['difficolta']='Avanzato'
    if NOTA_AV not in c['nota_docente']: c['nota_docente']+=' '+NOTA_AV
    json.dump(c,open(CF+cid+'/caso.json','w'),ensure_ascii=False,indent=1)
json.dump(TR,open(H+'/strumenti_claude/screening/revisione_en.json','w'),ensure_ascii=False,indent=1)
