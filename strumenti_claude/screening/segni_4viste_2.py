# segni_4viste_2.py (6/12/2026 sera): segno del reperto nei 14 tumori CMMD aggiunti (caso-scr-029…062), letto da Claude
# sulle immagini già allineate (griglie in _viste/screening/segni/griglia_*.png): coordinate in pixel dell'immagine.
import os,json
CF=os.path.expanduser('~/mnt/Volumes--Caloggero/piattaforma-quiz/casi-free/'); V={'RCC':0,'LCC':1,'RMLO':2,'LMLO':3}
S={ # caso: vista, (x0,y0,x1,y1), sede IT, sede EN
 '029':('LMLO',(279,1167,586,1495),'quadranti esterni, più masse; linfonodi ascellari ingranditi','outer quadrants, several masses; enlarged axillary lymph nodes'),
 '032':('RCC',(553,758,799,901),'quadranti esterni, più masse; linfonodi ascellari ingranditi in MLO','outer quadrants, several masses; enlarged axillary lymph nodes on MLO'),
 '033':('RMLO',(192,834,449,1197),'regione centrale, retroareolare','central region, retroareolar'),
 '034':('RMLO',(583,978,796,1191),'quadrante supero-esterno, verso il prolungamento ascellare','upper outer quadrant, towards the axillary tail'),
 '037':('RCC',(720,389,993,662),'quadrante esterno, terzo posteriore; linfonodi ascellari ingranditi in MLO','outer quadrant, posterior third; enlarged axillary lymph nodes on MLO'),
 '039':('LCC',(33,558,201,892),'quadrante esterno, terzo posteriore (microcalcificazioni a gruppo)','outer quadrant, posterior third (grouped microcalcifications)'),
 '040':('RMLO',(236,1324,573,1781),'quadrante supero-esterno; linfonodi ascellari ingranditi','upper outer quadrant; enlarged axillary lymph nodes'),
 '041':('LCC',(418,1580,604,1812),'quadranti interni, all\'altezza del capezzolo','inner quadrants, at nipple level'),
 '043':('RCC',(291,761,649,1208),'quadrante supero-esterno; linfonodo ascellare ingrandito in MLO','upper outer quadrant; enlarged axillary lymph node on MLO'),
 '049':('RCC',(294,1157,459,1323),'regione retroareolare (microcalcificazioni)','retroareolar region (microcalcifications)'),
 '050':('LMLO',(0,610,190,820),'quadranti superiori, terzo posteriore vicino al muscolo pettorale (sede in CC non certa)','upper quadrants, posterior third near the pectoral muscle (location on CC not certain)'),
 '053':('LCC',(375,1097,695,1554),'regione centrale dei quadranti superiori, terzo medio','central part of the upper quadrants, middle third'),
 '056':('RCC',(413,1555,571,1712),'quadrante supero-interno, terzo medio','upper inner quadrant, middle third'),
 '061':('RMLO',(498,479,793,819),'prolungamento ascellare (sede in CC non certa)','axillary tail (location on CC not certain)'),
}
TR={}
for n,(v,(x0,y0,x1,y1),it,en) in S.items():
    cid='caso-scr-'+n; c=json.load(open(CF+cid+'/caso.json')); k=V[v]
    lato=c['screening']['lesioni'][0]['sede'].split(',')[0]
    c['vista']={'serie':k,'idx':0,'zoom':1,'panX':0,'panY':0,'segno':{'a':{'x':x0,'y':y0},'b':{'x':x1,'y':y1}},'nota':f'{lato}: {it} (lettura di Claude, da confermare)'}
    c['screening']['lesioni'][0]['sede']=f'{lato}, {it}'
    frase=f'Lettura delle immagini (Claude): il reperto è nella {lato.lower()}, {it}; il segno giallo nella {v} lo indica.'
    if 'Lettura delle immagini (Claude)' not in c['spiegazione']: c['spiegazione']+='\n'+frase
    if '[segno Claude 6/12]' not in c['nota_docente']: c['nota_docente']+=f' [segno Claude 6/12] Reperto segnato nella {v}; sede: {it}. Da confermare.'
    json.dump(c,open(CF+cid+'/caso.json','w'),ensure_ascii=False,indent=1)
    ne='right' if 'destra' in lato else 'left'
    TR[cid]={frase:f'Image reading (Claude): the finding is in the {ne} breast, {en}; the yellow mark on the {v} shows it.', c['vista']['nota']:f'{ne.capitalize()} breast: {en} (read by Claude, to be confirmed)'}
json.dump(TR,open(os.path.dirname(os.path.abspath(__file__))+'/segni_en_2.json','w'),ensure_ascii=False,indent=1)
print(len(S))
