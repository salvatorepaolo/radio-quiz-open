# traduci_188.py: testi inglesi del caso 188 (lingua/casi/caso-tcia-188.json: testo italiano → inglese). Rivisto il 5/12/2026.
import json
c = json.load(open('/Volumes/Caloggero/piattaforma-quiz/casi-free/caso-tcia-188/caso.json'))
EN = {
 c['titolo']: 'Aortic CT angiography: abdominal aorta found dilated on ultrasound',
 c['titolo_interno']: 'Uncomplicated infrarenal abdominal aortic aneurysm of about 7-7.5 cm with extensive mural thrombus (AortaSeg-60 Anev_02)',
 c['quesito']: 'abdominal aorta dilated on ultrasound: measurement and planning',
 c['anamnesi']: 'Teaching scenario: ultrasound showed a dilated abdominal aorta; CT angiography of the thoracoabdominal aorta in arterial phase is performed to measure it and plan treatment. Age, sex and clinical history are not provided by the collection. The images were converted from another format (NIfTI) to DICOM: HU density and measurements are preserved.',
 c['domanda']: 'Describe the abdominal aorta (position relative to the renal arteries, maximum outer diameter, thrombus, extension to the iliac arteries, signs of rupture) and decide the management.',
 c['spiegazione']: 'Abdominal aortic aneurysm (AAA): diameter of at least 3 cm. The diameter is measured outer wall to outer wall, thrombus included, on the short axis or on reconstructions perpendicular to the vessel axis: measuring only the opacified lumen underestimates, sometimes by centimetres. The report needs: position relative to the renal arteries (infrarenal, juxtarenal, suprarenal), length, calibre and shape of the neck, maximum outer diameter, mural thrombus, extension and calibre of the iliac arteries, signs of rupture or instability (retroperitoneal haematoma, hyperdense crescent sign in the thrombus, discontinuity of the wall calcification). Management: ultrasound surveillance below the threshold (shorter intervals the larger it is), assessment for elective repair (endograft or open surgery) from 5.5 cm in men and 5.0 cm in women or with rapid growth; with symptoms or rupture, urgent surgery.',
 c['regola']: 'Abdominal aorta: maximum diameter outer wall to outer wall, thrombus included, on the short axis; position relative to the renal arteries and the neck decide the type of treatment.',
 c['vista']['nota']: 'Infrarenal abdominal aortic aneurysm with mural thrombus, at its maximum diameter',
 c['comunicazione']['motivo']: 'Uncomplicated aneurysm but of about 7 cm, with a high risk of rupture: the referring physician must be informed straight away to arrange the vascular surgery assessment soon.',
 'Reperti': 'Findings', "Che cosa vedi nell'aorta e intorno?": 'What do you see in and around the aorta?', 'Conclusioni': 'Conclusions', 'Qual è la conclusione più adatta?': 'Which conclusion fits best?',
}
T = [
 ('Aneurysmal dilatation of the abdominal aorta below the renal arteries, with a non-dilated segment (neck) of about 2 cm between the renal arteries and the aneurysm', 'Renal arteries at about images 56-61; neck at images ~62-69 (lumen 21-28 mm); aneurysm from image ~70 to the bifurcation (~91-92). Length, calibre and shape of the neck decide whether it can be treated with an endograft.'),
 ('Maximum outer diameter of about 7-7.5 cm, measured outer wall to outer wall and including the thrombus', 'Images ~79-85: about 73 mm transverse and 75-80 mm anteroposterior. The wall calcifications lie on the outer edge of the hypodense tissue: the wall is there, not around the lumen.'),
 ('Extensive eccentric mural thrombus, anterior and right-sided, up to about 1.5-2 cm thick', 'Non-enhancing hypodense tissue between the lumen and the calcified wall. Where the wall is not calcified it must not be confused with the inferior vena cava or nearby bowel loops: follow it on the adjacent images.'),
 ('Maximum diameter of about 5.5 cm, measured on the opacified lumen', 'Common error: the lumen measures about 5.5 cm, but the aneurysm diameter is measured on the outer wall, thrombus included. Measuring the lumen underestimates the aneurysm by almost 2 cm.'),
 ('No significant aneurysm of the common iliac arteries; the right one reaches about 2 cm', 'Bifurcation displaced to the left at image ~92; oblique right common iliac artery with a short axis of about 17-21 mm at images ~104-114 (ectatic, borderline), left about 15-17 mm. Iliac calibre guides the choice of endograft and access.'),
 ('No signs of rupture: no retroperitoneal haematoma or contrast extravasation', 'Clean periaortic fat and no collections; the thrombus is homogeneous, without the hyperdense crescent that indicates recent bleeding into the thrombus.'),
 ('Right hip prosthesis with metal artefacts in the pelvis', 'Incidental finding (images ~141-167): the artefacts limit the assessment of the right pelvis.'),
 ('The aneurysm involves the origin of the renal arteries (juxta- or suprarenal aneurysm)', 'The renal arteries arise from normal-calibre aorta, above the neck.'),
 ('Intimal flap with two lumens: dissection of the abdominal aorta', 'There is a single lumen; the hypodense tissue around it is thrombus, without a second enhancing lumen.'),
 ('Uncomplicated infrarenal abdominal aortic aneurysm of about 7-7.5 cm with extensive mural thrombus: well beyond the threshold for elective repair, prompt vascular surgery assessment', 'European guidelines (ESVS) recommend elective repair from 5.5 cm in men and from 5.0 cm in women, or if it grows more than 1 cm per year. The risk of rupture grows with diameter: above 7 cm it is high, so the assessment must be arranged soon.'),
 ('Aortic ectasia (below 3 cm): no follow-up', 'The outer diameter is more than twice the 3 cm threshold that defines an aneurysm.'),
 ('Small aneurysm: ultrasound follow-up in one year', 'At this diameter surveillance is no longer indicated: surgical assessment is needed.'),
 ('Ruptured aneurysm: emergency surgery', 'There are no signs of rupture: management is planned, though prompt. With abdominal or back pain, hypotension or haematoma it would become an emergency.'),
]
assert len(T) == len(c['opzioni'])
for o, (t, n) in zip(c['opzioni'], T): EN[o['testo']] = t; EN[o['nota']] = n
json.dump(EN, open('/Volumes/Caloggero/piattaforma-quiz/cloud/web/lingua/casi/caso-tcia-188.json', 'w'), ensure_ascii=False)
print(len(EN))
