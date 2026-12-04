# traduci_189.py: testi inglesi del caso 189 (lingua/casi/caso-tcia-189.json: testo italiano → inglese)
import json
c = json.load(open('/Volumes/Caloggero/piattaforma-quiz/casi-free/caso-tcia-189/caso.json'))
EN = {
 c['titolo']: 'Unenhanced CT: right flank pain',
 c['titolo_interno']: 'Stone of about 9 mm in the right renal pelvis and small left renal stone, without obstruction (TotalSegmentator s0179)',
 c['quesito']: 'right renal colic: stones? obstruction?',
 c['anamnesi']: 'Woman, 39 years old. Teaching scenario: colicky right flank pain for a few hours, radiating downwards; no fever. Low-dose CT of the abdomen and pelvis without contrast is performed. The real clinical history is not provided by the collection (only age, sex and type of exam). The images were converted from another format (NIfTI) to DICOM: HU density and measurements are preserved.',
 c['domanda']: 'Look for stones in the kidneys and along the ureters down to the bladder, assess whether there is obstruction and conclude.',
 c['spiegazione']: 'Renal colic: the reference exam in adults is low-dose unenhanced CT (in pregnancy and in young patients ultrasound comes first). Almost all stones are dense (uric acid stones too, at lower density); contrast is not needed and would hide them. In the report: number, location (calyx, pelvis, pelviureteric junction, proximal, mid or distal ureter, vesicoureteric junction), largest diameter, density in HU, signs of obstruction (hydronephrosis, perirenal oedema and fluid, enlarged kidney), complications (collections, gas). A ureteric stone up to about 5 mm often passes spontaneously; above 10 mm rarely. Urgent: obstruction with fever or sepsis, single kidney, renal failure.',
 c['regola']: 'Renal colic: low-dose unenhanced CT; stone (location, mm, HU) and signs of obstruction, in both kidneys and along the whole ureter.',
 c['vista']['nota']: 'Stone in the right renal pelvis',
 c['comunicazione']['motivo']: 'Stones without obstruction or signs of infection: no urgent communication, the report is enough.',
 'Reperti': 'Findings', 'Che cosa vedi nelle vie urinarie?': 'What do you see in the urinary tract?', 'Conclusioni': 'Conclusions', 'Qual è la conclusione più adatta?': 'Which conclusion fits best?',
}
T = [
 ('Stone of about 9 mm in the right renal pelvis, very dense (about 1400 HU)', 'Images ~51-55: very dense focus in the right renal sinus, about 7-9 mm in the three planes. In the report: location, largest diameter and density (they guide treatment).'),
 ('Small stone (about 5 mm) in the left renal collecting system', 'Image ~55: left calyceal stone of about 4-7 mm. Stones are often multiple: look in both kidneys.'),
 ('Collecting systems not dilated and clean perirenal fat: no signs of ongoing obstruction', 'Pelvis and calyces are not dilated and there is no perirenal fat stranding: the indirect signs of obstruction (hydronephrosis, perirenal oedema, enlarged kidney) must always be sought, even when the stone is visible.'),
 ('Stone in the distal right ureter with upstream hydroureteronephrosis', 'No stones are seen along the right ureter down to the bladder and the right pelvis is not dilated. Beware of pelvic phleboliths: round, often with a lucent centre, outside the course of the ureter.'),
 ('Free air in the abdomen (pneumoperitoneum)', 'There is no air outside the bowel loops.'),
 ('Bilateral renal stones, the largest in the right pelvis (about 9 mm), without obstruction: pain relief and scheduled urological assessment', 'A pelvic stone of about 1 cm rarely passes on its own: the urologist assesses treatment (extracorporeal lithotripsy, flexible ureteroscopy). Without obstruction or infection there is no emergency.'),
 ('Obstructing ureteric stone: urgent urinary diversion (nephrostomy or stent)', 'Urgent diversion is needed with obstruction plus infection (fever, sepsis) or with renal failure: here there is no obstruction.'),
 ('Negative exam: the pain is musculoskeletal', 'The stones are there, in both kidneys.'),
 ('A contrast-enhanced CT is needed straight away to see the stones better', 'Stones are seen better without contrast, which would actually hide them in the opacified collecting system. Contrast is for other doubts (for example a mass or a complicated infection).'),
]
for o, (t, n) in zip(c['opzioni'], T): EN[o['testo']] = t; EN[o['nota']] = n
json.dump(EN, open('/Volumes/Caloggero/piattaforma-quiz/cloud/web/lingua/casi/caso-tcia-189.json', 'w'), ensure_ascii=False)
print(len(EN))
