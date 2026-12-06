# segni_4viste.py (6/12/2026): reperto segnato da Claude nei tumori CMMD (coordinate lette sui mosaici di _viste/screening/casi,
# convertite in pixel dell'immagine); sede dove le due proiezioni la rendono sicura. Lettura di Claude, da confermare dal docente.
import os,json,pydicom
H=os.path.expanduser('~/mnt/Volumes--Caloggero'); CF=H+'/piattaforma-quiz/casi-free/'
V={'RCC':0,'LCC':1,'RMLO':2,'LMLO':3}
S={ # caso: (vista, x0,y0,x1,y1 nel mosaico, sede IT, sede EN)
 '002':('LCC',(645,185,735,275),'quadrante supero-esterno','upper outer quadrant'),
 '004':('LMLO',(675,1100,745,1175),'all\'altezza del capezzolo (sede in CC non certa)','at nipple level (location on CC not certain)'),
 '008':('LCC',(595,230,695,350),'quadrante supero-esterno, terzo posteriore','upper outer quadrant, posterior third'),
 '019':('RCC',(515,470,575,535),'quadrante supero-interno, terzo posteriore','upper inner quadrant, posterior third'),
 '020':('LCC',(625,335,765,445),'regione centrale, terzo medio-posteriore','central region, middle-posterior third'),
 '022':('RCC',(520,615,560,670),'quadranti interni, terzo posteriore (sede in MLO non certa)','inner quadrants, posterior third (location on MLO not certain)'),
 '024':('LCC',(655,450,720,530),'quadrante supero-interno','upper inner quadrant'),
 '027':('RMLO',(485,1035,535,1100),'quadranti superiori, terzo posteriore (sede in CC non certa)','upper quadrants, posterior third (location on CC not certain)'),
 '001':('LMLO',(610,1060,720,1220),'asimmetria globale della mammella sinistra, più evidente nella regione centrale','global asymmetry of the left breast, most evident in the central region'),
}
TR={}
for n,(v,(x0,y0,x1,y1),it,en) in S.items():
    cid='caso-scr-'+n; c=json.load(open(CF+cid+'/caso.json')); se=json.load(open(CF+cid+'/serie.json'))
    dim=[pydicom.dcmread(CF+cid+'/'+s['files'][0],stop_before_pixels=True) for s in se]
    w=[round(d.Columns*700/d.Rows) for d in dim]
    k=V[v]; px0={0:0,1:w[0]+10,2:0,3:w[2]+10}[k]; py0=20 if k<2 else 730; s=dim[k].Rows/700
    a={'x':round((x0-px0)*s,1),'y':round((y0-py0)*s,1)}; b={'x':round((x1-px0)*s,1),'y':round((y1-py0)*s,1)}
    lato=c['screening']['lesioni'][0]['sede']
    c['vista']={'serie':k,'idx':0,'zoom':1,'panX':0,'panY':0,'segno':{'a':a,'b':b},'nota':f'{lato}: {it} (lettura di Claude, da confermare)'}
    c['screening']['lesioni'][0]['sede']=f'{lato}, {it}'
    frase=f'Lettura delle immagini (Claude): il reperto è nella {lato.lower()}, {it}; il segno giallo nella {v} lo indica.'
    if 'Lettura delle immagini (Claude)' not in c['spiegazione']: c['spiegazione']+='\n'+frase
    if '[segno Claude 6/12]' not in c['nota_docente']: c['nota_docente']+=f' [segno Claude 6/12] Reperto segnato nella {v}; sede: {it}. Da confermare.'
    json.dump(c,open(CF+cid+'/caso.json','w'),ensure_ascii=False,indent=1)
    ne='right' if 'destra' in lato else 'left'
    TR[cid]={frase:f'Image reading (Claude): the finding is in the {ne} breast, {en}; the yellow mark on the {v} shows it.', c['vista']['nota']:f'{ne.capitalize()} breast: {en} (read by Claude, to be confirmed)'}
    print(cid,v,a,b)
json.dump(TR,open(H+'/strumenti_claude/screening/segni_en.json','w'),ensure_ascii=False,indent=1)
