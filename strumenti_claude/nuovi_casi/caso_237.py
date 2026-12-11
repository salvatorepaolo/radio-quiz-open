# caso_237.py (11/12/2026): secondo caso dell'argomento «Addome disteso e vomito: occlusione» (ESR B-I-4, B-I-5).
# AMOS-MM (MICCAI 2024, Università di Hong Kong; CC BY-ND 4.0: volume convertito per intero da NIfTI in DICOM, senza tagli
# né modifiche, perché la licenza non ammette opere derivate). amos_6569, centro B, SOMATOM Force, 197 strati da 2 mm.
# Trovato cercando «obstruction» nei 1687 referti della collezione; il referto originale (usato solo per cercare, non
# riprodotto) descrive occlusione del tenue con punto di passaggio nel bacino a livello di S1 e poco liquido peritoneale.
# NB: gli identificativi AMOS-MM NON corrispondono agli stessi numeri di AMOS22 su Zenodo (amos_6569 di Zenodo è un altro esame).
import json
Q = '/Volumes/Caloggero/piattaforma-quiz/'; W = Q + 'cloud/web/'; CID = 'caso-tcia-237'
o = lambda t, c, tipo, sez, nota: {'testo': t, 'corretta': c, 'tipo': tipo, 'sezione': sez, 'nota': nota}
R = lambda t, x, doi='', url='': {'tipo': t, 'testo': x, **({'doi': doi} if doi else {'url': url})}
c = {'id': CID, 'visibile': True,
 'titolo': 'Addome disteso, vomito e alvo chiuso', 'distretto': 'Addome', 'modalita': 'TC', 'difficolta': 'Base',
 'titolo_interno': "Occlusione del tenue: anse del tenue distese da liquido fino a circa 5 cm, colon non disteso (AMOS-MM amos_6569)",
 'quesito': 'addome disteso e vomito: occlusione intestinale?',
 'anamnesi': "Donna adulta. Scenario didattico: dolore addominale a crampi, addome disteso, vomito e alvo chiuso a feci e gas da due giorni. TC dell'addome e della pelvi con mezzo di contrasto in fase venosa. La collezione non riporta età né sintomi; il referto originale conferma un'occlusione del tenue. Le immagini sono state convertite da un altro formato (NIfTI) in DICOM: densità HU e misure sono conservate.",
 'domanda': "Che cosa vedi nelle anse intestinali, e che cosa concludi?",
 'sezioni': [{'nome': 'Reperti', 'domanda': 'Che cosa vedi?'}, {'nome': 'Conclusioni', 'domanda': 'Qual è la conclusione più adatta?', 'singola': True}],
 'opzioni': [
  o("Molte anse del tenue distese e piene di liquido, fino a circa 4-5 cm, con le pliche conniventi visibili", True, 'secondario', 0, "Immagini 80-145: anse a centro addome e nei fianchi, scese fino al bacino. Le pliche conniventi, sottili e trasversali a tutta l'ansa, dicono che è tenue; oltre 2,5-3 cm il tenue è disteso."),
  o("Il colon non è disteso: il trasverso contiene poco gas, il discendente ha calibro normale e contiene feci", True, 'secondario', 0, "Immagini 55-100. La differenza tra tenue disteso e colon non disteso è il segno chiave dell'ostacolo meccanico sul tenue; nell'ileo paralitico sono distesi tenue e colon."),
  o("Il colon è disteso fino al retto, come il tenue", False, 'distrattore', 0, "Il colon non è disteso: è questa discrepanza a far pensare a un ostacolo meccanico."),
  o("Aria libera sotto il diaframma e davanti al fegato (pneumoperitoneo)", False, 'distrattore', 0, "Non c'è aria fuori dalle anse. Va sempre cercata con la finestra per il polmone, perché la perforazione cambia l'urgenza."),
  o("Occlusione del colon da tumore del sigma", False, 'distrattore', 0, "Il colon non è disteso a monte del sigma; il quadro è sul tenue."),
  o("Occlusione meccanica del tenue: vanno cercati il punto di passaggio tra anse distese e anse vuote, la causa (aderenze, ernie, tumori) e i segni di sofferenza dell'ansa; servono sondino, liquidi e valutazione chirurgica", True, 'principale', 1, "Le linee guida di Bologna (WSES) mettono la TC al centro: conferma l'occlusione, ne trova la sede e la causa e cerca i segni di strangolamento (parete che prende poco contrasto o è ispessita, liquido, edema del mesentere, ansa chiusa), che indicano l'intervento."),
  o("Ileo paralitico: solo osservazione, senza valutazione chirurgica", False, 'distrattore', 1, "Nell'ileo sono distesi tenue e colon, senza un punto di passaggio; qui il colon non è disteso."),
  o("Gastroenterite: anse piene di liquido ma di calibro normale, nessuna urgenza", False, 'distrattore', 1, "Le anse non sono di calibro normale: arrivano a 4-5 cm."),
 ],
 'spiegazione': "Davanti a un addome disteso con vomito la TC con mezzo di contrasto risponde a quattro domande: c'è un'occlusione? dov'è (tenue o colon)? perché? c'è sofferenza dell'ansa? "
   "1) Occlusione del tenue: anse del tenue oltre 2,5-3 cm, riconoscibili dalle pliche conniventi, con colon non disteso o vuoto. Se sono distesi tenue e colon, senza un punto di passaggio, si pensa all'ileo paralitico. "
   "2) Sede: si cerca il punto di passaggio, dove le anse distese diventano vuote, seguendo le anse immagine per immagine dal duodeno verso il basso, o a ritroso dal cieco. In questo esame il referto originale lo colloca nel bacino, all'altezza di S1. "
   "3) Causa: la più frequente sono le aderenze dopo un intervento (punto di passaggio senza massa); poi ernie della parete, tumori, malattie infiammatorie. "
   "4) Sofferenza dell'ansa (strangolamento): parete che prende poco contrasto o è ispessita, liquido tra le anse, edema del mesentere, ansa chiusa (due punti di passaggio vicini), aria nella parete o nella vena porta. Questi segni indicano l'intervento; senza di essi molte occlusioni da aderenze si trattano prima con sondino e liquidi. "
   "Nota: immagini dalla collezione pubblica AMOS-MM (CC BY-ND 4.0), mostrate per intero senza modifiche; il referto originale riporta anche poco liquido peritoneale.",
 'regola': "Tenue disteso oltre 3 cm con colon non disteso significa occlusione meccanica del tenue: cerca il punto di passaggio, la causa e i segni di sofferenza dell'ansa.",
 'esito_clinico': {'tipo': 'altro', 'testo': "Referto originale della collezione AMOS-MM: occlusione del tenue con punto di passaggio nel bacino (livello di S1) e poco liquido peritoneale."},
 'serie_iniziale': 0, 'riquadri': 1, 'localizza': True,
 'vista': {'serie': 0, 'idx': 99, 'wc': 40, 'ww': 400, 'zoom': 1.2, 'panX': 0, 'panY': 0, 'segno': {'a': {'x': 70, 'y': 210}, 'b': {'x': 170, 'y': 325}}, 'nota': "Ansa del tenue distesa da liquido, con le pliche conniventi"},
 'riferimenti': [
   R('i', "ten Broek RPG, et al. Bologna guidelines for diagnosis and management of adhesive small bowel obstruction (ASBO): 2017 update of the WSES. World J Emerg Surg 2018;13:24.", '10.1186/s13017-018-0185-2'),
   R('i', "American College of Radiology. ACR Appropriateness Criteria.", url='https://www.acr.org/Clinical-Resources/Clinical-Tools-and-Reference/Appropriateness-Criteria'),
   R('l', "Ji Y, et al. AMOS: a large-scale abdominal multi-organ benchmark for versatile medical image segmentation. NeurIPS 2022 (Datasets and Benchmarks).", url='https://arxiv.org/abs/2206.08023')],
 'fonte': {'archivio': 'AMOS-MM (Università di Hong Kong, MICCAI 2024)', 'collezione': 'AMOS-MM: Abdominal Multimodal Analysis Challenge', 'soggetto': 'amos_6569 (immagini convertite da NIfTI in DICOM: non sono DICOM originali)',
   'licenza': 'CC BY-ND 4.0', 'licenza_url': 'https://creativecommons.org/licenses/by-nd/4.0/', 'url': 'https://era-ai-biomed.github.io/amos/dataset.html',
   'citazione': 'Ji Y., Bai H., Yang J., et al. AMOS: A Large-Scale Abdominal Multi-Organ Benchmark for Versatile Medical Image Segmentation. NeurIPS 2022. Dataset AMOS-MM (MICCAI 2024), CC BY-ND 4.0. Volume convertito per intero dal formato NIfTI in DICOM per il visualizzatore, senza altre modifiche.'},
 'nota_docente': "Caso creato da Claude l'11/12/2026 per rinforzare l'argomento «Addome disteso e vomito: occlusione» (prima solo il 192, subocclusione o ileo). AMOS-MM amos_6569 (CC BY-ND 4.0), trovato cercando «obstruction» nei referti della collezione; volume intero convertito con nifti2dcm.py (197 immagini da 2 mm), senza tagli. Revisione severa di Claude: tenue disteso da liquido con pliche conniventi fino a circa 4-5 cm (immagini 80-145), colon trasverso e discendente non distesi; nessuna aria libera vista. Da confermare: il punto di passaggio nel bacino a livello di S1 indicato dal referto originale (non individuato con certezza da Claude, per questo non è tra le risposte), la causa e i segni di sofferenza dell'ansa. Lo scenario clinico è didattico. Pubblicato agli studenti su richiesta dell'utente senza la revisione di Solazzo/Aricò.",
}
json.dump(c, open(f'{Q}casi-free/{CID}/caso.json', 'w'), ensure_ascii=False, indent=1)
EN = {
 c['titolo']: "Distended abdomen, vomiting and no bowel movements",
 c['titolo_interno']: "Small bowel obstruction: fluid-filled small bowel loops up to about 5 cm, colon not distended (AMOS-MM amos_6569)",
 c['quesito']: "distended abdomen and vomiting: bowel obstruction?",
 c['anamnesi']: "Adult woman. Teaching scenario: cramping abdominal pain, distended abdomen, vomiting and no passage of stool or flatus for two days. Contrast-enhanced CT of the abdomen and pelvis in the venous phase. The collection does not report age or symptoms; the original report confirms small bowel obstruction. Images were converted from another format (NIfTI) into DICOM: HU values and measurements are preserved.",
 c['domanda']: "What do you see in the bowel loops, and what do you conclude?",
 'Reperti': 'Findings', 'Che cosa vedi?': 'What do you see?', 'Conclusioni': 'Conclusions', 'Qual è la conclusione più adatta?': 'What is the most appropriate conclusion?',
 c['spiegazione']: "In a distended abdomen with vomiting, contrast-enhanced CT answers four questions: is there an obstruction? where is it (small bowel or colon)? why? is the bowel compromised? "
   "1) Small bowel obstruction: small bowel loops over 2.5-3 cm, recognisable by their valvulae conniventes, with a non-distended or empty colon. If both small bowel and colon are distended, without a transition point, think of paralytic ileus. "
   "2) Site: look for the transition point, where distended loops become collapsed, following the loops image by image from the duodenum downwards, or backwards from the caecum. In this exam the original report places it in the pelvis, at the level of S1. "
   "3) Cause: the most frequent is adhesions after surgery (transition point without a mass); then abdominal wall hernias, tumours, inflammatory diseases. "
   "4) Bowel compromise (strangulation): reduced or thickened wall enhancement, fluid between loops, mesenteric oedema, closed loop (two transition points close together), gas in the wall or in the portal vein. These signs indicate surgery; without them many adhesive obstructions are first treated with a tube and fluids. "
   "Note: images from the public AMOS-MM collection (CC BY-ND 4.0), shown in full without modification; the original report also notes a small amount of peritoneal fluid.",
 c['regola']: "Small bowel distended over 3 cm with a non-distended colon means mechanical small bowel obstruction: look for the transition point, the cause and signs of bowel compromise.",
 c['esito_clinico']['testo']: "Original report of the AMOS-MM collection: small bowel obstruction with the transition point in the pelvis (level of S1) and a small amount of peritoneal fluid.",
 c['vista']['nota']: "Fluid-filled distended small bowel loop, with valvulae conniventes",
 c['nota_docente']: "Case created by Claude on 11/12/2026 to reinforce the topic “Distended abdomen and vomiting: obstruction” (previously only case 192, partial obstruction or ileus). AMOS-MM amos_6569 (CC BY-ND 4.0), found by searching “obstruction” in the collection's reports; whole volume converted with nifti2dcm.py (197 images of 2 mm), not cropped. Strict review by Claude: fluid-filled small bowel with valvulae conniventes up to about 4-5 cm (images 80-145), transverse and descending colon not distended; no free air seen. To be confirmed: the transition point in the pelvis at the level of S1 given by the original report (not identified with certainty by Claude, so it is not among the answers), the cause and signs of bowel compromise. The clinical scenario is a teaching one. Published to students at the user's request without the Solazzo/Aricò review.",
}
OP = [
 ("Many small bowel loops distended and fluid-filled, up to about 4-5 cm, with visible valvulae conniventes", "Images 80-145: loops in the central abdomen and flanks, reaching down into the pelvis. Valvulae conniventes, thin and crossing the whole loop, show it is small bowel; above 2.5-3 cm the small bowel is distended."),
 ("The colon is not distended: the transverse colon contains little gas, the descending colon is of normal calibre and contains stool", "Images 55-100. The difference between distended small bowel and non-distended colon is the key sign of a mechanical small bowel obstruction; in paralytic ileus both small bowel and colon are distended."),
 ("The colon is distended down to the rectum, like the small bowel", "The colon is not distended: it is this discrepancy that suggests a mechanical obstruction."),
 ("Free air under the diaphragm and in front of the liver (pneumoperitoneum)", "There is no air outside the loops. Always look for it with a lung window, because perforation changes the urgency."),
 ("Colonic obstruction from a sigmoid tumour", "The colon is not distended upstream of the sigmoid; the picture is in the small bowel."),
 ("Mechanical small bowel obstruction: look for the transition point between distended and collapsed loops, the cause (adhesions, hernias, tumours) and signs of bowel compromise; nasogastric tube, fluids and surgical assessment are needed", "The Bologna (WSES) guidelines put CT at the centre: it confirms the obstruction, finds its site and cause and looks for signs of strangulation (poorly enhancing or thickened wall, fluid, mesenteric oedema, closed loop), which indicate surgery."),
 ("Paralytic ileus: observation only, without surgical assessment", "In ileus both small bowel and colon are distended, without a transition point; here the colon is not distended."),
 ("Gastroenteritis: fluid-filled loops of normal calibre, no urgency", "The loops are not of normal calibre: they reach 4-5 cm."),
]
for op_, (t, n) in zip(c['opzioni'], OP): EN[op_['testo']] = t; EN[op_['nota']] = n
json.dump(EN, open(f'{W}lingua/casi/{CID}.json', 'w'), ensure_ascii=False, separators=(',', ':'))
tit = json.load(open(W + 'lingua/casi/_titoli.json')); tit[c['titolo']] = EN[c['titolo']]
json.dump(tit, open(W + 'lingua/casi/_titoli.json', 'w'), ensure_ascii=False)
en = open(W + 'lingua/en.json').read(); a = '"RX polso AP": "Wrist X-ray AP", '
TR = {'TC addome-pelvi con contrasto, fase venosa (2 mm)': 'Contrast-enhanced abdomen-pelvis CT, venous phase (2 mm)'}
for k, v in TR.items():
    if json.dumps(k, ensure_ascii=False) not in en: en = en.replace(a, a + json.dumps(k, ensure_ascii=False) + ': ' + json.dumps(v, ensure_ascii=False) + ', ')
json.loads(en); open(W + 'lingua/en.json', 'w').write(en)
p = json.load(open(W + 'programma.json'))
def giro(x):
    if isinstance(x, dict):
        if x.get('id') == 'occlusione' and CID not in x['casi']: x['casi'].append(CID)
        for v in x.values(): giro(v)
    elif isinstance(x, list):
        for v in x: giro(v)
giro(p); open(W + 'programma.json', 'w').write(json.dumps(p, ensure_ascii=False, indent=1) + '\n')
# licenze.html: riga AMOS-MM dopo AortaSeg-60 (sezione delle collezioni fuori da TCIA)
L = W + 'licenze.html'; h = open(L).read()
if 'AMOS-MM' not in h:
    riga = '      <tr><td>AMOS-MM</td><td>Ji Y., Bai H., Yang J., et al. (2022). AMOS: A Large-Scale Abdominal Multi-Organ Benchmark for Versatile Medical Image Segmentation. NeurIPS 2022. <a href="https://arxiv.org/abs/2206.08023">arXiv:2206.08023</a>. Dati AMOS-MM (MICCAI 2024, Università di Hong Kong): <a href="https://era-ai-biomed.github.io/amos/dataset.html">era-ai-biomed.github.io/amos</a>, non su TCIA. TC dell\'addome convertite da NIfTI in DICOM per intero, senza altre modifiche (la licenza non ammette opere derivate).</td><td class="lic"><a href="https://creativecommons.org/licenses/by-nd/4.0/">CC BY-ND 4.0</a></td></tr>\n'
    k = h.index('<tr><td>ThrombUS+</td>'); k = h.rindex('\n', 0, k) + 1; h = h[:k] + riga + h[k:]; open(L, 'w').write(h)
print(CID, 'ok')
