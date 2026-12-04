# traduci_188.py: testi inglesi del caso 188 (lingua/casi/caso-tcia-188.json: testo italiano → inglese)
import json
c = json.load(open('/Volumes/Caloggero/piattaforma-quiz/casi-free/caso-tcia-188/caso.json'))
EN = {
 c['titolo']: 'Aortic CT angiography: abdominal aorta found dilated on ultrasound',
 c['titolo_interno']: 'Uncomplicated infrarenal abdominal aortic aneurysm of about 5.5 cm (AortaSeg-60 Anev_02)',
 c['quesito']: 'abdominal aorta dilated on ultrasound: measurement and planning',
 c['anamnesi']: 'Teaching scenario: ultrasound showed a dilated abdominal aorta; CT angiography of the thoracoabdominal aorta in arterial phase is performed to measure it and plan treatment. Age, sex and clinical history are not provided by the collection. The images were converted from another format (NIfTI) to DICOM: HU density and measurements are preserved.',
 c['domanda']: 'Describe the abdominal aorta (position relative to the renal arteries, maximum diameter, extension to the iliac arteries, signs of rupture) and decide the management.',
 c['spiegazione']: 'Abdominal aortic aneurysm (AAA): diameter of at least 3 cm. The report needs: position relative to the renal arteries (infrarenal, juxtarenal, suprarenal), length and shape of the neck, maximum outer diameter (short axis, perpendicular to the vessel axis), extension to the iliac arteries, mural thrombus, signs of rupture or instability (retroperitoneal haematoma, hyperdense crescent sign in the thrombus, discontinuity of the wall calcification). Management: ultrasound surveillance below the threshold (shorter intervals the larger it is), assessment for elective repair (endograft or open surgery) from 5.5 cm in men and 5.0 cm in women or with rapid growth; with symptoms or rupture, urgent surgery.',
 c['regola']: 'Abdominal aorta: maximum diameter on the short axis, outer wall to outer wall; position relative to the renal arteries and the neck decide the type of treatment.',
 c['vista']['nota']: 'Infrarenal abdominal aortic aneurysm at its maximum diameter',
 c['comunicazione']['motivo']: 'Uncomplicated aneurysm but at the treatment threshold: the referring physician must be informed so that the vascular surgery assessment is arranged soon.',
 'Reperti': 'Findings', "Che cosa vedi nell'aorta e intorno?": 'What do you see in and around the aorta?', 'Conclusioni': 'Conclusions', 'Qual è la conclusione più adatta?': 'Which conclusion fits best?',
}
T = [
 ('Dilatation of the abdominal aorta below the renal arteries, with a short segment of normal aorta (neck) between the renal arteries and the aneurysm', 'Renal arteries at about images 57-65, aneurysm from image ~71 to the bifurcation (~91). The neck (about 1-1.5 cm) decides whether it can be treated with an endograft.'),
 ('Maximum diameter of about 5.5 cm, measured outer wall to outer wall perpendicular to the vessel axis', 'Images ~79-83: the opacified lumen measures about 5 cm on the short axis, plus the wall and a thin thrombus. In tortuous aortas the long axis of the ellipse overestimates: measure the short axis or on reconstructions perpendicular to the axis.'),
 ('The common iliac arteries are not aneurysmal', 'Below the bifurcation (images ~93-99) the common iliac arteries measure about 1.5-2 cm.'),
 ('No signs of rupture: no retroperitoneal haematoma or contrast extravasation', 'Clean periaortic fat and no collections.'),
 ('Right hip prosthesis with metal artefacts in the pelvis', 'Incidental finding (images ~140-160): the artefacts limit the assessment of the right pelvis.'),
 ('The aneurysm involves the origin of the renal arteries (juxta- or suprarenal aneurysm)', 'The renal arteries arise from normal-calibre aorta, above the neck.'),
 ('Intimal flap with two lumens: dissection of the abdominal aorta', 'There is a single lumen; no flap.'),
 ('Left retroperitoneal haematoma: contained rupture', 'There are no collections or stranding of the fat around the aorta.'),
 ('Uncomplicated infrarenal abdominal aortic aneurysm of about 5.5 cm: the threshold for considering elective repair is reached, prompt referral to the vascular surgeon', 'European guidelines (ESVS) recommend elective repair from 5.5 cm in men and from 5.0 cm in women, or if it grows more than 1 cm per year; below the threshold, ultrasound surveillance.'),
 ('Aortic ectasia (below 3 cm): no follow-up', 'The diameter is almost twice the 3 cm threshold that defines an aneurysm.'),
 ('Small aneurysm: ultrasound follow-up in one year', 'At this diameter annual surveillance is not enough: surgical assessment is needed.'),
 ('Ruptured aneurysm: emergency surgery', 'There are no signs of rupture: management is elective, though prompt.'),
]
for o, (t, n) in zip(c['opzioni'], T): EN[o['testo']] = t; EN[o['nota']] = n
json.dump(EN, open('/Volumes/Caloggero/piattaforma-quiz/cloud/web/lingua/casi/caso-tcia-188.json', 'w'), ensure_ascii=False)
print(len(EN))
