# traduci_screening.py (6/12/2026): traduzioni inglesi dei casi caso-scr-NNN (4 proiezioni), stessi modelli di screening_4viste.py
import os,json,glob
H='/Volumes/Caloggero'; CF=H+'/piattaforma-quiz/casi-free/'; L=H+'/piattaforma-quiz/cloud/web/lingua/casi/'
sel={x['pz']:x for x in json.load(open(H+'/_tcia_grezzi/screening_4viste.json'))}
F={"Mammella destra: quadranti esterni, terzo medio-posteriore (lettura di Claude, da confermare)":"Right breast: outer quadrants, middle-posterior third (Claude's reading, to be confirmed)","Mammella destra: quadranti esterni, terzo medio-posteriore":"Right breast: outer quadrants, middle-posterior third","Positivo: richiamo per approfondimento di secondo livello":"Positive: recall for second-level assessment",
 "Negativo: nessun reperto da approfondire, nuovo invito al prossimo round (2 anni)":"Negative: no finding needing work-up, new invitation at the next round (2 years)",
 "Incerto: reperto dubbio da discutere (terzo lettore o consenso)":"Uncertain: doubtful finding to be discussed (third reader or consensus)",
 "Mammella destra":"Right breast","Mammella sinistra":"Left breast","Entrambe le mammelle":"Both breasts","Nessuna mammella (esame negativo)":"No breast (negative examination)",
 "Nessun reperto da segnalare (esame negativo)":"No finding to report (negative examination)","Massa o asimmetria":"Mass or asymmetry","Microcalcificazioni":"Microcalcifications","Massa con microcalcificazioni":"Mass with microcalcifications","Distorsione architetturale":"Architectural distortion",
 "Esito":"Outcome","Esito della lettura di primo livello":"Outcome of the first-level reading","Mammella":"Breast","Reperto":"Finding",
 "Se positivo o incerto: in quale mammella? Se l'esame è negativo scegli «Nessuna».":"If positive or uncertain: which breast? If the examination is negative choose “No breast”.",
 "Se positivo o incerto: che reperto hai visto? Se l'esame è negativo scegli «Nessun reperto».":"If positive or uncertain: what finding did you see? If the examination is negative choose “No finding”.",
 "Lettura di primo livello: positivo, negativo o incerto? Se non è negativo, indica la mammella e il tipo di reperto.":"First-level reading: positive, negative or uncertain? If it is not negative, state the breast and the type of finding.",
 "Al primo livello si decide solo negativo o positivo (richiamo): confronta le due mammelle e richiama ciò che si ritrova nelle due proiezioni e non è chiaramente benigno.":"At the first level you only decide negative or positive (recall): compare the two breasts and recall what is seen in both views and is not clearly benign.",
 "Reperto da approfondire al secondo livello.":"Finding to be assessed at the second level.",
 "Esame senza reperti da approfondire: il richiamo sarebbe un falso positivo (ansia, esami in più, costi).":"Examination without findings needing work-up: a recall would be a false positive (anxiety, extra tests, costs).",
 "Nessun reperto richiedeva approfondimenti: è la risposta giusta per la grande maggioranza delle donne esaminate.":"No finding needed work-up: this is the right answer for the vast majority of women screened.",
 "Era un tumore: un esito negativo è un falso negativo, l'errore più grave del primo livello.":"It was a cancer: a negative outcome is a false negative, the most serious error at the first level.",
 "«Incerto» rimanda la decisione: in un programma l'esame va in discussione (terzo lettore o consenso) e spesso diventa un richiamo. Nelle statistiche della sessione conta come richiamo. Qui il reperto andava richiamato con decisione: la risposta attesa era «positivo».":"“Uncertain” postpones the decision: in a programme the examination goes to discussion (third reader or consensus) and often becomes a recall. In the session statistics it counts as a recall. Here the finding had to be recalled decisively: the expected answer was “positive”.",
 "«Incerto» rimanda la decisione: in un programma l'esame va in discussione (terzo lettore o consenso) e spesso diventa un richiamo. Nelle statistiche della sessione conta come richiamo. Qui non c'era niente da approfondire: la risposta attesa era «negativo».":"“Uncertain” postpones the decision: in a programme the examination goes to discussion (third reader or consensus) and often becomes a recall. In the session statistics it counts as a recall. Here there was nothing to assess: the expected answer was “negative”.",
 "Nessun tumore nei 12 mesi successivi (EA1141); tomosintesi di screening BI-RADS 1-2. Mammelle dense.":"No cancer in the following 12 months (EA1141); screening tomosynthesis BI-RADS 1-2. Dense breasts.",
 ("Esame negativo: nello studio EA1141 la tomosintesi di screening di questa donna è stata classificata BI-RADS 1 o 2 e nei 12 mesi successivi non è stato diagnosticato alcun tumore. Al primo livello la risposta giusta è «negativo».\n"
  "Le mammelle sono dense (criterio di ingresso dello studio): il tessuto fibroghiandolare abbondante e disomogeneo non è di per sé un reperto. Un'«opacità» vista in una sola proiezione, che si confonde con il tessuto intorno e ha un corrispondente simile nell'altra mammella, è quasi sempre tessuto normale.\n"
  "Ogni richiamo inutile è un falso positivo: la specificità del lettore pesa quanto la sensibilità."):
 ("Negative examination: in the EA1141 study this woman's screening tomosynthesis was classified BI-RADS 1 or 2 and no cancer was diagnosed in the following 12 months. At the first level the right answer is “negative”.\n"
  "The breasts are dense (an entry criterion of the study): abundant, heterogeneous fibroglandular tissue is not a finding in itself. An “opacity” seen in one view only, blending with the surrounding tissue and with a similar counterpart in the other breast, is almost always normal tissue.\n"
  "Every unnecessary recall is a false positive: the reader's specificity matters as much as sensitivity."),
}
NOME={'R':'right','L':'left'}; TL={'mass':'mass or asymmetry','calcification':'microcalcifications','both':'mass with microcalcifications'}
T={'mass':"A mass, or an asymmetry seen in both views with no counterpart in the other breast, must be recalled unless it has the typical appearance of a benign finding: spiculated, indistinct or microlobulated margins increase suspicion.",
   'calcification':"Microcalcifications are searched for with zoom and the magnifier: a group of fine calcifications of varying shape and size (pleomorphic), or arranged along a duct, must be recalled.",
   'both':"A mass with microcalcifications within or around it is a finding to recall: calcifications associated with a mass increase suspicion."}
TIT=json.load(open(L+'_titoli.json'))
import re
NOTE=[]
NOTA_FISSE=[("Caso creato da Claude il 6/12/2026 per la sezione «Screening mammografico».","Case created by Claude on 6/12/2026 for the «Breast screening» section."),
 ("Messo online su richiesta dell'utente (6/12/2026) dopo la rilettura delle immagini da parte di Claude; non è la revisione del docente, che resta da fare.","Put online at the user's request (6/12/2026) after Claude re-read the images; this is not the teacher's review, which is still to be done."),
 ("Lesione vista sulle immagini da Claude (sottile).","Lesion seen on the images by Claude (subtle)."),("Lesione vista sulle immagini da Claude.","Lesion seen on the images by Claude."),
 ("EA1141: tomosintesi di screening BI-RADS 1-2, RM abbreviata BI-RADS 1-2, nessun tumore a 12 mesi. ","EA1141: screening tomosynthesis BI-RADS 1-2, abbreviated MRI BI-RADS 1-2, no cancer at 12 months."),
 ("Le due fonti hanno apparecchi diversi (CMMD: tumori; EA1141: normali, mammelle dense): l'aspetto delle immagini può suggerire l'esito; armonizzati pixel, contrasto e area fuori dalla mammella.","The two sources have different equipment (CMMD: cancers; EA1141: normals, dense breasts): the look of the images may suggest the outcome; pixel size, contrast and the area outside the breast were harmonised."),
 ("[6/12 Claude] Lasciato nascosto: nelle 4 proiezioni ci sono grandi opacità ovali in entrambe le mammelle che sembrano protesi; da guardare prima di pubblicarlo.","[6/12 Claude] Left hidden: the 4 views show large oval opacities in both breasts that look like implants; to be checked before publishing."),
 ("(bozza, DA CONTROLLARE)","(draft, TO BE CHECKED)")]
QUI=os.path.dirname(os.path.abspath(__file__)); SEGNI={}
for f_ in ('segni_en.json','segni_en_2.json','revisione_en.json'):
    if os.path.exists(os.path.join(QUI,f_)):
        for k_,v_ in json.load(open(os.path.join(QUI,f_))).items(): SEGNI.setdefault(k_,{}).update(v_)
SEDI={}
for v_ in SEGNI.values():
    for k_,e_ in v_.items():
        if k_.endswith(' (lettura di Claude, da confermare)'): SEDI[k_[:-len(' (lettura di Claude, da confermare)')].split(': ',1)[1]]=e_[:-len(' (read by Claude, to be confirmed)')].split(': ',1)[1]
for f in sorted([CF+'caso-scr-023/caso.json',CF+'caso-scr-054/caso.json']):
    c=json.load(open(f)); x=sel[c['fonte']['soggetto']]; d=dict(F); eta=x['eta']
    d[c['titolo']]=f"Screening: {eta}-year-old woman"; TIT[c['titolo']]=d[c['titolo']]
    d[c['anamnesi']]=f"{eta}-year-old woman invited to the breast screening programme. Bilateral mammography in 4 views (RCC, LCC, RMLO, LMLO). No previous examination for comparison."
    if x['classe']=='cancro':
        ne=NOME[x['lato']]; tl=TL[x['abn']]
        d[c['titolo_interno']]=f"Screening: carcinoma of the {ne} breast, {tl} (CMMD {x['pz']}{', ' + x['sub'] if x.get('sub') else ''})"
        d[c['spiegazione']]=(f"In the {ne} breast there is a carcinoma confirmed by biopsy ({tl}); in the other breast the collection reports no lesions. At the first level the right answer is “positive”: the nature of the finding is clarified at the second level.\n{T[x['abn']]}\n"
            "Comparing the two breasts in the same view (RCC with LCC, RMLO with LMLO) is the quickest way to notice a mass or an asymmetry." + (f"\nMolecular subtype: {x['sub']}." if x.get('sub') else ''))
        d[c['esito_clinico']['testo']]=f"Carcinoma of the {ne} breast confirmed by biopsy ({tl}; CMMD clinical data); no lesion reported in the other breast."
    else:
        d[c['titolo_interno']]=f"Screening: negative examination, dense breasts (EA1141 {x['pz']}: BI-RADS {x.get('br','1-2')} on tomosynthesis, no cancer at 12 months)"
    # segni del reperto letti da Claude (segni_4viste.py, segni_4viste_2.py): frase in fondo alla spiegazione e nota della vista
    # e revisione critica (revisione_critica.py): righe in fondo alla spiegazione, nell'ordine in cui compaiono
    sp=c['spiegazione']; agg=sorted((k_ for k_ in SEGNI.get(c['id'],{}) if k_.startswith('Lettura delle immagini') and '\n'+k_ in sp), key=sp.index)
    base=sp
    for k_ in agg: base=base.replace('\n'+k_,'')
    if agg: d[sp]=(d.get(sp) if sp in d and sp!=base else d[base])+''.join('\n'+SEGNI[c['id']][k_] for k_ in agg)
    for k_,v_ in SEGNI.get(c['id'],{}).items():
        if not k_.startswith('Lettura delle immagini'): d[k_]=v_
        # sede del reperto (esito della sessione): dalla nota della vista «Mammella x: sede (lettura di Claude, da confermare)»
        if k_.endswith(' (lettura di Claude, da confermare)'):
            li,si=k_[:-len(' (lettura di Claude, da confermare)')].split(': ',1); le,se=v_[:-len(' (read by Claude, to be confirmed)')].split(': ',1)
            d[f'{li}, {si}']=f'{le}, {se}'
    sedi=[l['sede'] for l in c.get('screening',{}).get('lesioni',[]) if l.get('sede') and l['sede'] in d]
    # nota per il docente (6/12 sera, «potrebbe essere straniero il docente»): si legge in inglese nella revisione delle
    # bozze e sotto il campo dell'editor (il campo resta in italiano: è il testo che si salva)
    nd=c.get('nota_docente','')
    if nd:
        en=nd
        for it_,en_ in NOTA_FISSE: en=en.replace(it_,en_)
        en=re.sub(r"Tabella clinica CMMD: tumore ([LR]), (\w+)(, [^;]+)?; nessuna lesione nell'altra mammella\.",lambda m:f"CMMD clinical table: cancer {m[1]}, {m[2]}{m[3] or ''}; no lesion in the other breast.",en)
        en=re.sub(r"Fonte (CMMD|EA1141) ",r"Source \1 ",en)
        def segno(m):
            v,sd=m[1],m[2]; return f"[Claude mark 6/12] Finding marked on the {v}; location: {SEDI.get(sd,sd)}. To be confirmed."
        en=re.sub(r"\[segno Claude 6/12\] Reperto segnato nella (\w+); sede: (.+?)\. Da confermare\.",segno,en)
        for k_,v_ in SEGNI.get(c['id'],{}).items():
            if k_.startswith('Lettura delle immagini (Claude, revisione)'): en=en.replace(k_,v_)
        en=en.replace('[revisione Claude 6/12 sera]','[Claude review 6/12 evening]')
        d[nd]=en; NOTE.append((c['id'],en))
    testi=[c['titolo'],c['titolo_interno'],c['anamnesi'],c['domanda'],c['spiegazione'],c['regola'],c['esito_clinico']['testo']]+([c['vista']['nota']] if c.get('vista',{}).get('nota') else [])+sedi+([nd] if nd else [])+[z[k] for z in c['sezioni'] for k in ('nome','domanda')]+[o['testo'] for o in c['opzioni']]+[o['nota'] for o in c['opzioni'] if o['nota']]
    manca=[t for t in testi if t not in d]; assert not manca,(f,manca)
    json.dump({k:d[k] for k in dict.fromkeys(testi)},open(L+c['id']+'.json','w'),ensure_ascii=False)
s=json.dumps(TIT,ensure_ascii=False); open(L+'_titoli.json','w').write(s)
json.dump(NOTE,open(QUI+'/note_en_controllo.json','w'),ensure_ascii=False,indent=1)
print('ok')
# 6/12: frasi dei segni (segni_4viste.py): da riapplicare dopo una rigenerazione con lo snippet in LEGGIMI.md
