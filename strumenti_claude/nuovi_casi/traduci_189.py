# traduci_189.py: testi inglesi del caso 189 (lingua/casi/caso-tcia-189.json: testo italiano → inglese)
import json
c = json.load(open('/Volumes/Caloggero/piattaforma-quiz/casi-free/caso-tcia-189/caso.json'))
EN = {
 c['titolo']: 'Unenhanced CT: left flank pain',
 c['titolo_interno']: 'Proximal left ureteric stone (about 9 mm) and bilateral non-obstructing renal stones (TotalSegmentator s0179)',
 c['quesito']: 'left renal colic: stones? obstruction?',
 c['anamnesi']: 'Woman, 39 years old. Teaching scenario: colicky left flank pain for a few hours, radiating to the groin; no fever, normal renal function. Low-dose CT of the abdomen and pelvis without contrast is performed. The real clinical history is not provided by the collection (only age, sex and type of exam). The images were converted from another format (NIfTI) to DICOM: HU density and measurements are preserved.',
 c['domanda']: 'Look for stones in the kidneys and along the ureters down to the bladder, say which one can explain the pain and conclude.',
 c['spiegazione']: 'Renal colic: the reference exam in adults is low-dose unenhanced CT (in pregnancy and in young patients ultrasound comes first). Almost all stones are dense; contrast is not needed and would hide them. Look in both kidneys and along the whole ureter, following it image by image down to the bladder: the ureteric stone is the one that explains the colic and the easiest to miss (it is mistaken for bone, calcified vessels, phleboliths). In the report: location (calyx, pelvis, pelviureteric junction, proximal, mid or distal ureter, vesicoureteric junction), largest diameter, density in HU, signs of obstruction (hydronephrosis, perirenal oedema and fluid, enlarged kidney), complications. With noisy low-dose images the indirect signs can be subtle. Urgent: obstruction with fever or sepsis, single kidney, renal failure.',
 c['regola']: 'Renal colic: low-dose unenhanced CT; follow the ureter from kidney to bladder on both sides and report the obstructing stone (location, mm, HU) and the signs of obstruction.',
 c['vista']['nota']: 'Stone in the proximal left ureter',
 c['comunicazione']['motivo']: 'Ureteric stone of about 9 mm, unlikely to pass on its own: the referring physician must be informed to arrange the urological assessment; without fever or renal failure it is not an emergency.',
 'Reperti': 'Findings', 'Che cosa vedi nelle vie urinarie?': 'What do you see in the urinary tract?', 'Conclusioni': 'Conclusions', 'Qual è la conclusione più adatta?': 'Which conclusion fits best?',
}
T = [
 ('Stone in the proximal left ureter, at the level of L3, of about 9 × 6 mm (12 mm craniocaudal), very dense (up to about 2000 HU)', 'Images ~68-75: round focus in front of the medial edge of the left psoas, medial to the lower pole of the kidney, separate from the transverse process. Follow it on the adjacent images and on coronal reconstructions: it lies on the course of the ureter.'),
 ('Stones in the right kidney too: one in the renal sinus (about 8 mm, images ~51-55) and a larger one in the lower pole (about 1 cm, images ~64-70)', 'They are in the collecting system and do not dilate the right urinary tract: they do not explain left-sided pain, but must be reported (number, location, diameter).'),
 ('Small stone (about 5 mm) in the left renal collecting system', 'Image ~55: left calyceal stone. Stones are often multiple: look in both kidneys and along the whole ureter.'),
 ('The dense focus along the left psoas is a pelvic phlebolith', 'Phleboliths lie in the pelvic veins, below the upper edge of the sacrum, and often have a lucent centre. Here the focus is at the level of L3, on the course of the ureter.'),
 ('Free air in the abdomen (pneumoperitoneum)', 'There is no air outside the bowel loops.'),
 ('Left renal colic due to a proximal ureteric stone of about 9 mm, with bilateral renal stones: at this size spontaneous passage is unlikely, urological assessment is needed (ureteroscopy or lithotripsy)', 'Ureteric stones up to about 5 mm often pass on their own, above 10 mm rarely; a proximal location also lowers the chance. Without fever and with normal renal function management is prompt but not an emergency; with fever or sepsis, single kidney or renal failure urgent decompression is needed (stent or nephrostomy).'),
 ('Renal stones with no stones in the urinary tract: the pain is not urinary', 'The stone in the left ureter is there: it is easy to mistake it for bone or to miss it if the ureter is not followed down to the bladder.'),
 ('Emergency left nephrostomy', 'Urgent decompression is needed with obstruction and infection (fever, sepsis), single kidney, renal failure or uncontrollable pain: none of these signs is present here.'),
 ('A contrast-enhanced CT is needed straight away to see the stones better', 'Stones are seen better without contrast, which would actually hide them in the opacified collecting system. A delayed (urographic) phase is added only for specific doubts, for example whether a focus is inside or outside the ureter.'),
]
for o, (t, n) in zip(c['opzioni'], T): EN[o['testo']] = t; EN[o['nota']] = n
json.dump(EN, open('/Volumes/Caloggero/piattaforma-quiz/cloud/web/lingua/casi/caso-tcia-189.json', 'w'), ensure_ascii=False)
print(len(EN))
