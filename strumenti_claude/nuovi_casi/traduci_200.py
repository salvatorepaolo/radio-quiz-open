# traduci_200.py (6/12/2026): testi inglesi del caso 200 (lingua/casi/caso-tcia-200.json e _titoli.json).
import json
B = '/Volumes/Caloggero/piattaforma-quiz/casi-free'; L = '/Volumes/Caloggero/piattaforma-quiz/cloud/web/lingua/casi'
c = json.load(open(f'{B}/caso-tcia-200/caso.json'))
T = dict(
 titolo='74-year-old man: dilated abdominal aorta found by chance',
 titolo_interno='Fusiform infrarenal abdominal aortic aneurysm of about 5.1-5.4 cm, with opacified lumen, without signs of rupture; normal-calibre suprarenal aorta (TotalSegmentator s0286) — TO BE CONFIRMED',
 quesito='non-specific abdominal pain: abdominal causes?',
 anamnesi="74-year-old man. Teaching scenario: former smoker, hypertensive; vague abdominal pain for a few weeks, no fever, with normal blood pressure and blood count. The family doctor requests a contrast-enhanced abdominal CT.",
 domanda='Look at the whole abdomen, and in particular at the aorta from the top down to the bifurcation: what do you find, how large is it and what do you advise?',
 spiegazione="Abdominal aortic aneurysm: diameter of 3 cm or more (or more than 1.5 times normal). It is more frequent in elderly men, smokers and hypertensives; it is often found by chance. "
   "The risk of rupture grows with the diameter: this is why the number to write in the report is the maximum outer diameter, measured perpendicular to the vessel axis (best on multiplanar reconstructions). "
   "Management in men: below 5.5 cm surveillance with ultrasound or CT, more frequent as the diameter grows; treatment (EVAR stent graft or open surgery) at 5.5 cm, if it grows more than 1 cm a year or if it causes symptoms. In women the threshold is lower (5.0 cm). "
   "A painful aneurysm or one with signs of rupture is an emergency. To choose treatment the neck (healthy segment below the renal arteries), the iliac arteries and the femoral access are also needed. "
   "Note: real images from a public collection (TotalSegmentator), converted from NIfTI to DICOM (densities and measurements preserved); the clinical history, beyond age and sex, is a teaching scenario.",
 regola='Abdominal aortic aneurysm: measure the maximum outer diameter perpendicular to the axis. Men: below 5.5 cm surveillance, from 5.5 cm (or rapid growth or symptoms) treatment.',
 vnota='Dilated infrarenal abdominal aorta',
 motivo="Unruptured aneurysm below the treatment threshold: it must be reported to the requesting physician, who arranges the vascular surgery visit and follow-up; it is not an emergency.",
 sez={'Reperti': 'Findings', 'Che cosa vedi?': 'What do you see?', 'Conclusioni': 'Conclusions', 'Qual è la conclusione più adatta?': 'Which conclusion fits best?'},
 opzioni=[
  ('Fusiform dilatation of the abdominal aorta below the renal arteries', 'Images ~100-135: the aorta widens below the kidneys and becomes thinner again before the bifurcation. Above the renal arteries the calibre is normal (about 2.5 cm).'),
  ('Maximum diameter of about 5-5.5 cm, measured outer wall to outer wall perpendicular to the vessel axis', 'Images ~115-120: about 51 × 54 mm. The outer diameter (including wall and thrombus) is measured on the plane perpendicular to the axis: on axial images a tortuous aorta looks wider than it is. This value decides treatment.'),
  ('No signs of rupture: no retroperitoneal haematoma or contrast extravasation', 'The fat around the aorta is clean. In an aneurysm with abdominal pain, signs of rupture (or impending rupture: hyperdense crescent in the thrombus, aorta «draped» over the spine) must be looked for first.'),
  ('Thoracic aortic aneurysm continuing into the abdomen (thoracoabdominal)', 'The aorta above the renal arteries has a normal calibre: the aneurysm is only infrarenal.'),
  ('Intimal flap with two lumens: aortic dissection', 'The lumen is single and homogeneous; there is no flap.'),
  ('Left retroperitoneal haematoma around the aorta', 'There is no blood around the aorta: the aneurysm is not ruptured.'),
  ('Infrarenal abdominal aortic aneurysm of about 5 cm, not ruptured and not clearly symptomatic: vascular surgery visit and close follow-up (ultrasound or CT every 3-6 months); treatment if it reaches 5.5 cm, grows more than 1 cm in a year or causes symptoms', 'In men the threshold for elective repair is 5.5 cm (5.0 cm in women, according to the 2024 ESVS European guidelines); below the threshold the aneurysm is monitored, more often as the diameter grows. Meanwhile risk factors are treated (smoking, blood pressure, statin). In the report: maximum diameter, neck (distance from the renal arteries), iliac arteries, thrombus.'),
  ('Ruptured aneurysm: emergency operating room', 'There are no signs of rupture: no haematoma or contrast extravasation.'),
  ('Ectasia of the aorta, no follow-up needed', 'Ectasia means below 3 cm; here the diameter is about 5 cm: it is an aneurysm, to be followed.'),
  ('Urgent surgery within 24-48 hours', 'An aneurysm of about 5 cm, not ruptured and not clearly symptomatic, is monitored; urgency concerns ruptured or painful (symptomatic) aneurysms.'),
 ])
EN = {c['titolo']: T['titolo'], c['titolo_interno']: T['titolo_interno'], c['quesito']: T['quesito'], c['anamnesi']: T['anamnesi'], c['domanda']: T['domanda'],
      c['spiegazione']: T['spiegazione'], c['regola']: T['regola'], c['vista']['nota']: T['vnota'], c['comunicazione']['motivo']: T['motivo']}
for s in c['sezioni']:
    for k in ('nome', 'domanda'): EN[s[k]] = T['sez'][s[k]]
assert len(c['opzioni']) == len(T['opzioni'])
for o, (t, n) in zip(c['opzioni'], T['opzioni']): EN[o['testo']] = t; EN[o['nota']] = n
json.dump(EN, open(f'{L}/caso-tcia-200.json', 'w'), ensure_ascii=False)
ti = json.load(open(f'{L}/_titoli.json')); ti[c['titolo']] = T['titolo']; json.dump(ti, open(f'{L}/_titoli.json', 'w'), ensure_ascii=False)
print('ok', len(EN))
