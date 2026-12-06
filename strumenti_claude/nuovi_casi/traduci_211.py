# traduci_211.py (6/12/2026): testi inglesi del caso 211 (lingua/casi/<id>.json) e del titolo (_titoli.json).
import json, sys
BASE = sys.argv[1] if len(sys.argv) > 1 else '/Volumes/Caloggero/piattaforma-quiz/casi-free'
L = '/Volumes/Caloggero/piattaforma-quiz/cloud/web/lingua/casi'
SEZ = {'Reperti': 'Findings', 'Che cosa vedi?': 'What do you see?', 'Conclusioni': 'Conclusions', 'Qual è la conclusione più adatta?': 'Which conclusion fits best?'}
t = dict(
 titolo='Acute neurological deficit: CT perfusion',
 titolo_interno='Right posterior (parieto-occipital) hypoperfusion on CT perfusion: delayed contrast (prolonged MTT and TTP) and reduced CBF with preserved CBV, i.e. tissue at risk rather than infarct core (UniToBrain MOL-003) — TO BE CONFIRMED',
 quesito='acute neurological deficit: ischaemia? how much tissue is lost and how much can be saved?',
 anamnesi="Patient, 47 years old. Teaching scenario (the collection gives neither the clinical history nor the sex): acute neurological deficit, unenhanced CT without haemorrhage. CT perfusion is performed: 8 slices of 5 mm (4 cm, from the posterior fossa to the lateral ventricles, with the head tilted) acquired every half second for 44.5 seconds during contrast injection. The head moved slightly: the images have already been aligned (registered) by the collection.",
 domanda='Use the «CT perfusion» tool (Pf) on the source series and compare the maps with the reference ones: is there a hypoperfused area? Where? Is it mostly infarct core or salvageable tissue?',
 spiegazione="CT perfusion measures the passage of contrast through the brain slice by slice. From the time curves, deconvolved with the arterial input function (AIF), the maps are calculated: CBF (flow), CBV (volume), MTT (transit time) and Tmax/TTP (delay). "
   "In acute stroke the infarct core has very low CBF (e.g. < 30% of the healthy side) and low CBV; the penumbra has low CBF and long Tmax (> 6 s) with preserved CBV. The ratio between the two areas (mismatch) helps select patients for thrombectomy beyond 6 hours (DAWN and DEFUSE 3 trials). "
   "Before the maps: check motion, AIF and VOF. Absolute values depend on the software: compare mainly the two hemispheres. "
   "Note: images from a public research collection, rewritten as new DICOM files; the clinical history is a teaching scenario. The reference maps are those of the collection, calculated with another software.",
 regola='CT perfusion: first AIF and VOF, then CBF, CBV and Tmax comparing the two hemispheres. Low CBV = core; Tmax > 6 s with preserved CBV = penumbra.',
 motivo='Acute ischaemia needs immediate assessment by the stroke team to decide on reperfusion therapy.',
 opzioni=[
  ('Area with reduced flow (CBF) and delayed contrast (prolonged Tmax, MTT and TTP) in the posterior part of the right hemisphere', 'In the reference maps of the collection and in those calculated by the tool the abnormal area is posterior and on the right (on the left of the image, by radiological convention), more evident on the upper slices: MTT about 8 s versus 4-5 s on the healthy side, TTP about 2 s longer, CBF about a third lower.'),
  ('In the same area the blood volume (CBV) is preserved, similar to the healthy side', 'Compare the CBV map of the two sides on the slices where the delay is most evident: here CBV on the right is similar to (or slightly higher than) the left, while CBF is reduced and MTT almost doubled. Low CBF with preserved CBV = hypoperfused but viable tissue (penumbra or oligaemia); low CBV = infarct core.'),
  ('Markedly reduced CBV in the whole hypoperfused area: it is all infarct core already', 'CBV is not reduced: in the reference maps it stays similar to the healthy side. Absolute CBV values depend on the software (the platform tool uses the Wintermark threshold of 2 mL/100 g, which in white matter is close to normal values): what counts is the comparison between the two sides.'),
  ('The arterial (AIF) and venous (VOF) curves are recognisable: the artery peaks before the tissue, the vein after', 'Before reading the maps check the curves: an AIF taken on moving bone or on the wrong vessel makes all the maps wrong (open «Arterial and venous curves» in the panel).'),
  ('Normal, symmetric perfusion', 'Compare the two hemispheres on the same slice: the right posterior part has reduced flow and delayed contrast.'),
  ('Hypoperfusion of the whole left hemisphere', 'The left side of the image is the patient\'s right side; and the abnormality is limited to the posterior part.'),
  ('Acute right posterior hypoperfusion with preserved CBV: tissue at risk, without an extensive infarct core. Alert the stroke team at once and complete with CT angiography to look for the occlusion (right posterior cerebral artery or posterior branches of the middle cerebral artery)', 'Delay and reduced flow with preserved volume indicate tissue still salvageable if the vessel is reopened. The decision on reperfusion (thrombolysis, thrombectomy if the occlusion is proximal) depends on time, clinical picture and CT angiography; the 4 cm coverage does not show the whole brain, so the real volume may be larger.'),
  ('Complete infarct: the whole area is already core, there is no tissue left to save', 'CBV is preserved: the area is not an extensive infarct core.'),
  ('Cerebral haemorrhage', 'Haemorrhage is ruled out with unenhanced CT (already done); perfusion is for ischaemia.'),
  ('Motion artefact: the exam cannot be assessed', 'The head moved slightly during acquisition, but the images have been aligned (registered) and the abnormality is in the same area in all maps and on several slices. Motion is still the first thing to check: on unaligned images the bone edges give false curves.'),
 ])
cid = 'caso-tcia-211'; c = json.load(open(f'{BASE}/{cid}/caso.json'))
EN = {c['titolo']: t['titolo'], c['titolo_interno']: t['titolo_interno'], c['quesito']: t['quesito'], c['anamnesi']: t['anamnesi'], c['domanda']: t['domanda'],
      c['spiegazione']: t['spiegazione'], c['regola']: t['regola'], c['comunicazione']['motivo']: t['motivo']}
for s in c['sezioni']:
    for k in ('nome', 'domanda'): EN[s[k]] = SEZ[s[k]]
assert len(c['opzioni']) == len(t['opzioni'])
for o, (tt, nn) in zip(c['opzioni'], t['opzioni']): EN[o['testo']] = tt; EN[o['nota']] = nn
json.dump(EN, open(f'{L}/{cid}.json', 'w'), ensure_ascii=False)
ti_p = f'{L}/_titoli.json'; ti = json.load(open(ti_p)); ti[c['titolo']] = t['titolo']; json.dump(ti, open(ti_p, 'w'), ensure_ascii=False)
print(cid, len(EN))
