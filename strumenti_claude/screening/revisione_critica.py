# revisione_critica.py (6/12/2026 sera, «verifica con occhio critico da radiologo e metti on line»): correzioni di Claude
# dopo la rilettura a piena risoluzione (_viste/screening/revisione). Frasi aggiunte in fondo alla spiegazione, con la
# traduzione in revisione_en.json (rilette da traduci_screening.py).
import os,json
CF=os.path.expanduser('~/mnt/Volumes--Caloggero/piattaforma-quiz/casi-free/'); QUI=os.path.dirname(os.path.abspath(__file__))
TR={}
def nota(cid,it,en):
    c=json.load(open(CF+cid+'/caso.json'))
    if it not in c['spiegazione']: c['spiegazione']+='\n'+it
    if '[revisione Claude 6/12 sera]' not in c['nota_docente']: c['nota_docente']+=' [revisione Claude 6/12 sera] '+it
    json.dump(c,open(CF+cid+'/caso.json','w'),ensure_ascii=False,indent=1); TR.setdefault(cid,{})[it]=en
def reperto(cid,nuovo):
    c=json.load(open(CF+cid+'/caso.json'))
    for o in c['opzioni']:
        if o['sezione']==2: o['corretta']=o['testo']==nuovo; o['tipo']='secondario' if o['corretta'] else 'distrattore'
    c['screening']['lesioni'][0]['tipo']=nuovo
    json.dump(c,open(CF+cid+'/caso.json','w'),ensure_ascii=False,indent=1)
def campo(cid,**kv):
    c=json.load(open(CF+cid+'/caso.json')); c.update(kv); json.dump(c,open(CF+cid+'/caso.json','w'),ensure_ascii=False,indent=1)
# tumori
campo('caso-scr-023',visibile=False)
nota('caso-scr-023',"Lettura delle immagini (Claude, revisione): il tumore della tabella clinica non si riconosce con sicurezza in nessuna proiezione; il caso resta nascosto finché il docente non lo rivede.",
     "Image reading (Claude, review): the cancer in the clinical table cannot be recognised with confidence in any view; the case stays hidden until the teacher reviews it.")
reperto('caso-scr-033','Massa o asimmetria')
nota('caso-scr-033',"Lettura delle immagini (Claude, revisione): la tabella clinica riporta una massa con microcalcificazioni, ma sulle immagini di screening si vede una massa irregolare senza calcificazioni riconoscibili; la risposta attesa per il tipo di reperto è «massa o asimmetria».",
     "Image reading (Claude, review): the clinical table reports a mass with microcalcifications, but the screening images show an irregular mass without recognisable calcifications; the expected answer for the type of finding is “mass or asymmetry”.")
reperto('caso-scr-039','Microcalcificazioni')
nota('caso-scr-039',"Lettura delle immagini (Claude, revisione): sulle immagini prevalgono microcalcificazioni a gruppo, senza una massa netta; la risposta attesa per il tipo di reperto è «microcalcificazioni» (la tabella clinica riporta massa con microcalcificazioni).",
     "Image reading (Claude, review): grouped microcalcifications prevail on the images, without a clear mass; the expected answer for the type of finding is “microcalcifications” (the clinical table reports a mass with microcalcifications).")
campo('caso-scr-050',difficolta='Avanzato')
nota('caso-scr-050',"Lettura delle immagini (Claude, revisione): la massa ovale, a margini netti, si vede solo nella MLO, in alto vicino al muscolo pettorale; nella CC non si ritrova. Una massa nuova in una sola proiezione va comunque richiamata.",
     "Image reading (Claude, review): the oval, well-defined mass is seen only on the MLO, high up near the pectoral muscle; it is not found on the CC. A new mass in one view must still be recalled.")
# normali: reperti benigni da non richiamare
for n in ('015','031','042','051'):
    nota(f'caso-scr-{n}',"Lettura delle immagini (Claude, revisione): i piccoli anelli radiopachi sono marcatori cutanei (nei o cicatrici segnalati dal tecnico), non reperti della mammella.",
         "Image reading (Claude, review): the small radiopaque rings are skin markers (moles or scars marked by the radiographer), not breast findings.")
nota('caso-scr-062',"Lettura delle immagini (Claude, revisione): nella mammella sinistra c'è una calcificazione grossolana «a popcorn», tipica di un fibroadenoma involuto: è benigna e non si richiama.",
     "Image reading (Claude, review): in the left breast there is a coarse “popcorn” calcification, typical of an involuted fibroadenoma: it is benign and is not recalled.")
nota('caso-scr-060',"Lettura delle immagini (Claude, revisione): le calcificazioni puntiformi sparse in entrambe le mammelle, diffuse e simmetriche, sono benigne e non si richiamano.",
     "Image reading (Claude, review): the scattered punctate calcifications in both breasts, diffuse and symmetrical, are benign and are not recalled.")
nota('caso-scr-054',"Lettura delle immagini (Claude, revisione): grandi opacità ovali in entrambe le mammelle (protesi o grosse lesioni benigne?); senza referto della fonte il caso resta nascosto.",
     "Image reading (Claude, review): large oval opacities in both breasts (implants or large benign lesions?); without the source report the case stays hidden.")
json.dump(TR,open(QUI+'/revisione_en.json','w'),ensure_ascii=False,indent=1)
print(len(TR))
