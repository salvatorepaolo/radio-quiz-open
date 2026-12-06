# traduci_197.py (5/12/2026): testi inglesi del caso 210 (lingua/casi/<id>.json) e del titolo (_titoli.json).
import json, sys
BASE = sys.argv[1] if len(sys.argv) > 1 else '/Volumes/Caloggero/piattaforma-quiz/casi-free'
L = '/Volumes/Caloggero/piattaforma-quiz/cloud/web/lingua/casi'
SEZ = {'Reperti': 'Findings', 'Che cosa vedi?': 'What do you see?', 'Conclusioni': 'Conclusions', 'Qual è la conclusione più adatta?': 'Which conclusion fits best?'}
t = dict(
 titolo='Multiple sclerosis: yearly follow-up',
 titolo_interno='Relapsing-remitting multiple sclerosis: new white-matter FLAIR lesions at the 380-day follow-up (radiological activity) (Ljubljana long-MR-MS patient05) — TO BE CONFIRMED',
 quesito='relapsing-remitting multiple sclerosis on treatment: yearly follow-up, disease activity?',
 anamnesi="Woman, 35 years old, with relapsing-remitting multiple sclerosis. Teaching scenario: on treatment, no obvious clinical relapse in the last year. The follow-up MRI is performed and compared with the one from about a year earlier (380 days).",
 domanda='Compare the current FLAIR with the previous one: are there new or enlarged lesions? What does it mean for treatment?',
 spiegazione="In multiple sclerosis follow-up the radiologist's main task is the comparison with the previous exam: counting new or enlarged T2/FLAIR lesions and, if contrast is given, enhancing lesions. "
   "This needs comparable exams (same protocol, 3D FLAIR if possible) and side-by-side reading or subtraction tools after alignment. New lesions indicate disease activity even without symptoms and may lead to a change of treatment. "
   "In the report: number and site of new or enlarged lesions, enhancing lesions, any atrophy; signs of drug complications (PML). This exam has no post-contrast T1: it cannot tell which lesions are active right now, and a large new lesion deserves correlation with the clinical picture and, if needed, contrast. "
   "Note: these images come from a public research collection, converted to DICOM; the clinical history is a teaching scenario (the patient's age, sex, disease course and interval between exams are known).",
 regola='MS follow-up: always compare with the previous exam. New T2/FLAIR lesions = active disease, even without symptoms: inform the neurologist.',
 motivo='Disease activity may lead to a change of treatment: it must be reported clearly to the neurologist, but it is not an emergency.',
 opzioni=[
  ("Several FLAIR-bright lesions in the white matter, already present on the previous exam (known lesion load)", "MS lesions are ovoid, in periventricular, juxtacortical and infratentorial white matter; many were already present a year earlier."),
  ("Some lesions are new or enlarged compared with the previous exam; the most evident, about 1.5 cm, is in the right centrum semiovale", "Images 11-17 of the current exam: ovoid lesion of about 1.5 cm in the axial plane (about 2 cm in height) in the right supraventricular white matter (on the left of the image). A year earlier there were at most small foci there: it is new or much enlarged. The two exams do not have their slices in the same position: compare them after alignment («Compare with previous»). The «New lesions» tool finds it first, but also flags false areas in the orbital fat and the scalp, which must be discarded."),
  ("Some lesions are smaller or less evident than a year ago", "This is common: active lesions shrink in the following months. A smaller lesion does not change the judgement if new ones appear."),
  ("New wedge-shaped cortical lesions, like infarcts", "The new lesions are ovoid and in the white matter, not triangular with a cortical base like infarcts in an arterial territory."),
  ("No difference from the previous exam", "Comparing the two FLAIR series slice by slice (or with the «New lesions» tool) shows some lesions that were not there a year earlier."),
  ("Radiological disease activity: new T2/FLAIR lesions compared with 380 days earlier. Report them with number and site and inform the neurologist, because it may mean the treatment is not effective enough", "In treated MS, new or enlarged T2/FLAIR lesions are the main sign of activity (together with enhancing lesions). Even without clinical relapses the neurologist may decide to change treatment (the NEDA concept, «no evidence of disease activity»)."),
  ("Stable picture: no change", "There are new lesions: the picture is not stable."),
  ("Progression to secondary progressive disease", "The progressive form is defined clinically (worsening disability without relapses), not by imaging: here the new lesions indicate inflammatory activity."),
  ("Drug-related progressive multifocal leukoencephalopathy (PML)", "PML (a risk with some drugs, e.g. natalizumab) gives large, often juxtacortical and confluent lesions that grow quickly; here the new lesions are ovoid and similar to the known ones. In a patient at risk it must still be considered."),
 ])
cid = 'caso-tcia-210'; c = json.load(open(f'{BASE}/{cid}/caso.json'))
EN = {c['titolo']: t['titolo'], c['titolo_interno']: t['titolo_interno'], c['quesito']: t['quesito'], c['anamnesi']: t['anamnesi'], c['domanda']: t['domanda'],
      c['spiegazione']: t['spiegazione'], c['regola']: t['regola'], c['comunicazione']['motivo']: t['motivo']}
if 'vista' in c: EN[c['vista']['nota']] = 'New or enlarged lesion in the right centrum semiovale'
for s in c['sezioni']:
    for k in ('nome', 'domanda'): EN[s[k]] = SEZ[s[k]]
assert len(c['opzioni']) == len(t['opzioni'])
for o, (tt, nn) in zip(c['opzioni'], t['opzioni']): EN[o['testo']] = tt; EN[o['nota']] = nn
json.dump(EN, open(f'{L}/{cid}.json', 'w'), ensure_ascii=False)
ti_p = f'{L}/_titoli.json'; ti = json.load(open(ti_p)); ti[c['titolo']] = t['titolo']; json.dump(ti, open(ti_p, 'w'), ensure_ascii=False)
print(cid, len(EN))
