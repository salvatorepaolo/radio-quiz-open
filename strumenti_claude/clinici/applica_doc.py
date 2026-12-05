#!/usr/bin/env python3
"""Guida (aiuto.json, italiano e inglese) e licenze per gli strumenti clinici del 5/12/2026.
Uso: python3 applica_doc.py <cartella web>"""
import json, os, sys
WEB = sys.argv[1]
IT = [
    "Costole srotolate (menù «Altre misure», TC del torace con strato sottile): in un secondo riquadro compaiono tutte le costole in un'unica immagine, come se la gabbia toracica fosse aperta e stesa: in alto la testa, al centro la colonna, ai lati lo sterno; il lato destro del paziente è a sinistra. È una MIP in uno strato che segue la superficie delle costole (8-20 mm, a scelta), così la scapola resta fuori. Un clic su un punto porta l'assiale del primo riquadro alla stessa costola (punto collegato). Serve a cercare le fratture costali nel trauma: vanno sempre confermate sulle immagini assiali.",
    "Perfusione TC (menù «Altre misure», TC di perfusione dell'encefalo): mappe di CBF, CBV, MTT e Tmax e una mappa di sintesi con il core (rosso) e la penombra (verde), con i volumi, il volume e il rapporto di mismatch e il confronto con i criteri di tipo DEFUSE 3. La curva arteriosa (AIF) e quella venosa (VOF) sono scelte da sole e si possono vedere; la deconvoluzione è insensibile al ritardo. Soglie: ipoperfusione Tmax > 6 s; core rCBF < 30% del tessuto sano, oppure CBV < 2 mL/100 g dove Tmax > 6 s. I valori assoluti sono indicativi: contano il confronto tra gli emisferi e i volumi. Strumento didattico.",
    "Curve nel tempo e giudizio: sotto la tabella delle ROI attraverso le fasi, «📈 Curve nel tempo e giudizio» apre il grafico grande (con i secondi veri se le immagini hanno l'ora di acquisizione, oppure dedotti dai nomi delle serie). In TC il giudizio del surrene (basale ≤ 10 HU; wash-out assoluto ≥ 60% o relativo ≥ 40% con la tardiva a 15 minuti) e il confronto di una lesione con il parenchima epatico fase per fase (iperenhancement arterioso e wash-out, come nei criteri maggiori LI-RADS). In RM la dinamica: enhancement iniziale (lento, medio, rapido), tipo di curva I, II o III, tempo al picco e pendenza; si usano solo le serie della dinamica.",
    "Anca e arti (menù «Altre misure»): si clicca la serie di punti indicata nel pannello. Indice acetabolare (linea di Hilgenreiner tra le cartilagini triradiate e tetto acetabolare, con il valore indicativo per l'età in mesi); angolo centro-margine di Wiberg; Graf nell'ecografia dell'anca del lattante (angoli α e β, tipo da Ia a III/IV con l'età in settimane); lunghezza degli arti inferiori (femore, tibia, totale e differenza) e asse meccanico (varo o valgo) sulla radiografia sotto carico. ⌫ toglie l'ultimo punto, «Copia nel referto» scrive il risultato.",
    "Età ossea (menù «Altre misure»): atlante di confronto con radiografie del polso senza fratture di bambini e ragazzi da 1 a 17 anni, maschi e femmine (GRAZPEDWRI-DX, CC BY 4.0). Si scorre l'atlante finché l'immagine somiglia a quella del paziente (nuclei di ossificazione del carpo, epifisi di radio e ulna), si preme «È la più simile» e, con l'età anagrafica, si ottiene la differenza. Non è l'atlante di Greulich e Pyle (mano intera): serve per allenare l'occhio.",
    "Endoscopia virtuale (nell'MPR, dentro lo strumento CPR): si cliccano i punti lungo il lume dall'inizio alla fine (o «↧ Trachea» per il percorso automatico della trachea fino alla carena), poi «🔭 Endoscopia»: il riquadro grande mostra il lume dall'interno, con l'aria trasparente e la parete in rilievo. Il percorso viene centrato nel lume da solo; «▶ Vola» percorre il tratto, ◀ e ▶| spostano di 1 cm, il cursore porta in qualunque punto e i piani dell'MPR seguono la posizione.",
]
EN = [
    "Unfolded ribs (\"More measurements\" menu, thin-slice chest CT): a second panel shows all ribs in a single image, as if the rib cage were opened and laid flat: head at the top, spine in the middle, sternum at the sides; the patient's right side is on the left. It is a MIP in a slab that follows the rib surface (8-20 mm, selectable), so the scapula is left out. A click on a point takes the axial image in the first panel to the same rib (linked point). Use it to look for rib fractures in trauma: always confirm them on the axial images.",
    "CT perfusion (\"More measurements\" menu, brain perfusion CT): CBF, CBV, MTT and Tmax maps and a summary map with the core (red) and the penumbra (green), with volumes, mismatch volume and ratio and a comparison with DEFUSE 3-type criteria. The arterial (AIF) and venous (VOF) curves are chosen automatically and can be shown; the deconvolution is delay-insensitive. Thresholds: hypoperfusion Tmax > 6 s; core rCBF < 30% of healthy tissue, or CBV < 2 mL/100 g where Tmax > 6 s. Absolute values are indicative: what matters is the comparison between hemispheres and the volumes. Teaching tool.",
    "Time curves and assessment: below the table of ROIs across phases, \"📈 Time curves and assessment\" opens the large chart (with real seconds if the images carry the acquisition time, otherwise inferred from the series names). On CT, the adrenal assessment (unenhanced ≤ 10 HU; absolute washout ≥ 60% or relative ≥ 40% with the 15-minute delayed phase) and the comparison of a lesion with liver parenchyma phase by phase (arterial phase hyperenhancement and washout, as in the LI-RADS major features). On MRI, the dynamic study: initial enhancement (slow, medium, rapid), curve type I, II or III, time to peak and slope; only the dynamic series are used.",
    "Hip and limbs (\"More measurements\" menu): click the sequence of points listed in the panel. Acetabular index (Hilgenreiner line between the triradiate cartilages and acetabular roof, with the indicative value for age in months); Wiberg centre-edge angle; Graf in infant hip ultrasound (α and β angles, type Ia to III/IV with age in weeks); lower-limb length (femur, tibia, total and difference) and mechanical axis (varus or valgus) on the standing radiograph. ⌫ removes the last point, \"Copy to report\" writes the result.",
    "Bone age (\"More measurements\" menu): comparison atlas of wrist radiographs without fractures of children and adolescents aged 1 to 17 years, boys and girls (GRAZPEDWRI-DX, CC BY 4.0). Scroll the atlas until the image resembles the patient's (carpal ossification centres, radial and ulnar epiphyses), press \"This is the closest\" and, with the chronological age, you get the difference. It is not the Greulich and Pyle atlas (whole hand): it is meant to train the eye.",
    "Virtual endoscopy (in the MPR, inside the CPR tool): click points along the lumen from start to end (or \"↧ Trachea\" for the automatic path of the trachea down to the carina), then \"🔭 Endoscopy\": the large panel shows the lumen from inside, with transparent air and the wall in relief. The path is centred in the lumen automatically; \"▶ Fly\" travels along it, ◀ and ▶| move by 1 cm, the slider goes to any point and the MPR planes follow the position.",
]


def aggiungi(f, voci):
    p = os.path.join(WEB, f); d = json.load(open(p, encoding='utf-8'))
    s = [x for x in d['sezioni'] if x['id'] == 'visualizzatore'][0]
    lista = s['blocchi'][2]
    if not isinstance(lista, list) or not any('T2' in t for t in lista):
        raise SystemExit(f'{f}: elenco degli strumenti non trovato')
    if any(t.startswith(voci[0][:20]) for t in lista):
        raise SystemExit(f'{f}: voci già presenti')
    lista.extend(voci)
    json.dump(d, open(p + '.tmp', 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    os.replace(p + '.tmp', p)


# formato del file originale (rientro): lo stesso di prima
for f, voci in (('aiuto.json', IT), ('lingua/en/aiuto.json', EN)):
    testo = open(os.path.join(WEB, f), encoding='utf-8').read()
    rientro = 1 if testo.startswith('{\n "') else (2 if testo.startswith('{\n  "') else None)
    aggiungi(f, voci)
    if rientro is None:   # file compatto: si riscrive compatto
        d = json.load(open(os.path.join(WEB, f), encoding='utf-8'))
        open(os.path.join(WEB, f), 'w', encoding='utf-8').write(json.dumps(d, ensure_ascii=False))
    elif rientro == 2:
        d = json.load(open(os.path.join(WEB, f), encoding='utf-8'))
        open(os.path.join(WEB, f), 'w', encoding='utf-8').write(json.dumps(d, ensure_ascii=False, indent=2) + ('\n' if testo.endswith('\n') else ''))

# licenze: l'atlante dell'età ossea
p = os.path.join(WEB, 'licenze.html'); h = open(p, encoding='utf-8').read()
vecchio = 'Immagini PNG convertite in DICOM da radio-quiz.it (non sono DICOM originali).</td>'
if h.count(vecchio) != 1:
    raise SystemExit('licenze.html: riga di GRAZPEDWRI-DX non trovata')
h = h.replace(vecchio, 'Immagini PNG convertite in DICOM da radio-quiz.it (non sono DICOM originali). Dalla stessa raccolta, 38 radiografie del polso senza fratture formano l\'atlante di confronto per l\'età ossea (/atlante-eta-ossea/, portate a 8 bit e ridotte).</td>')
open(p, 'w', encoding='utf-8').write(h)
print('guida e licenze aggiornate')
