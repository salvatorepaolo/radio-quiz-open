# traduci_211.py (6/12/2026): testi inglesi del caso 211 (lingua/casi/<id>.json) e del titolo (_titoli.json).
import json, sys
BASE = sys.argv[1] if len(sys.argv) > 1 else '/Volumes/Caloggero/piattaforma-quiz/casi-free'
L = '/Volumes/Caloggero/piattaforma-quiz/cloud/web/lingua/casi'
SEZ = {'Reperti': 'Findings', 'Che cosa vedi?': 'What do you see?', 'Conclusioni': 'Conclusions', 'Qual è la conclusione più adatta?': 'Which conclusion fits best?'}
t = dict(
 titolo='Acute neurological deficit: CT perfusion',
 titolo_interno='Right posterior (parieto-occipital) hypoperfusion on CT perfusion, with reduced CBF and CBV and delayed contrast, core and hypoperfused area of similar size (little mismatch) (UniToBrain MOL-003) — TO BE CONFIRMED',
 quesito='acute neurological deficit: ischaemia? how much tissue is lost and how much can be saved?',
 anamnesi="Patient, 47 years old. Teaching scenario (the collection gives neither the clinical history nor the sex): acute neurological deficit, unenhanced CT without haemorrhage. CT perfusion is performed: 8 slices of 5 mm acquired every half second for 44.5 seconds during contrast injection.",
 domanda='Use the «CT perfusion» tool (Pf) on the source series and compare the maps with the reference ones: is there a hypoperfused area? Where? Is it mostly infarct core or salvageable tissue?',
 spiegazione="CT perfusion measures the passage of contrast through the brain slice by slice. From the time curves, deconvolved with the arterial input function (AIF), the maps are calculated: CBF (flow), CBV (volume), MTT (transit time) and Tmax/TTP (delay). "
   "In acute stroke the infarct core has very low CBF (e.g. < 30% of the healthy side) and low CBV; the penumbra has low CBF and long Tmax (> 6 s) with preserved CBV. The ratio between the two areas (mismatch) helps select patients for thrombectomy beyond 6 hours (DAWN and DEFUSE 3 trials). "
   "Before the maps: check motion, AIF and VOF. Absolute values depend on the software: compare mainly the two hemispheres. "
   "Note: images from a public research collection, rewritten as new DICOM files; the clinical history is a teaching scenario. The reference maps are those of the collection, calculated with another software.",
 regola='CT perfusion: first AIF and VOF, then CBF, CBV and Tmax comparing the two hemispheres. Low CBV = core; Tmax > 6 s with preserved CBV = penumbra.',
 motivo='Acute ischaemia needs immediate assessment by the stroke team to decide on reperfusion therapy.',
 opzioni=[
  ('Area with reduced flow (CBF) and delayed contrast (prolonged Tmax, MTT and TTP) in the posterior part of the right hemisphere', 'In the maps calculated by the tool and in the reference maps of the collection the abnormal area is posterior and on the right (on the left of the image, by radiological convention).'),
  ('In the same area the blood volume (CBV) is also reduced: much of the area is already infarct core', 'Low CBV with low CBF indicates tissue probably already lost; preserved CBV with low CBF and long Tmax indicates penumbra. Here the two areas have similar volumes (the tool estimates a few mL of difference).'),
  ('The arterial (AIF) and venous (VOF) curves are recognisable: the artery peaks before the tissue, the vein after', 'Before reading the maps check the curves: an AIF taken on moving bone or on the wrong vessel makes all the maps wrong (open «Arterial and venous curves» in the panel).'),
  ('Normal, symmetric perfusion', 'Compare the two hemispheres on the same slice: the right posterior part has reduced flow and delayed contrast.'),
  ('Hypoperfusion of the whole left hemisphere', 'The left side of the image is the patient\'s right side; and the abnormality is limited to the posterior part.'),
  ('Acute right posterior ischaemia with an infarct core already as large as the hypoperfused area (little tissue to save): alert the stroke team at once and assess the vessels with CT angiography', 'Perfusion estimates the core (very low CBF) and the penumbra (Tmax > 6 s). With little mismatch the benefit of reperfusion beyond the first hours is smaller; the decision remains clinical and requires vessel imaging (large vessel occlusion?).'),
  ('Large mismatch: much penumbra and small core, ideal profile for late thrombectomy', 'Here core and hypoperfused area have similar volumes: the mismatch is small.'),
  ('Cerebral haemorrhage', 'Haemorrhage is ruled out with unenhanced CT (already done); perfusion is for ischaemia.'),
  ('Motion artefact: the exam cannot be assessed', 'The head is rotated but still enough: the vessel curves are regular and the abnormality is present both in the calculated maps and in the reference ones.'),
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
