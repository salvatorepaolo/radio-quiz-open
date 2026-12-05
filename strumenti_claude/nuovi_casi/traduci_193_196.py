# traduci_193_196.py (5/12/2026): testi inglesi dei casi 193-196 (lingua/casi/<id>.json) e dei titoli (_titoli.json).
import json, sys
BASE = sys.argv[1] if len(sys.argv) > 1 else '/Volumes/Caloggero/piattaforma-quiz/casi-free'
L = '/Volumes/Caloggero/piattaforma-quiz/cloud/web/lingua/casi'
SEZ = {'Reperti': 'Findings', 'Che cosa vedi?': 'What do you see?', 'Conclusioni': 'Conclusions', 'Qual è la conclusione più adatta?': 'Which conclusion fits best?',
       'Qual è la diagnosi più probabile?': 'What is the most likely diagnosis?', 'Che cosa vedi nella vescica?': 'What do you see in the bladder?'}
TR = {}
TR['caso-tcia-193'] = dict(
 titolo='Speech disturbance and right hand weakness on waking',
 titolo_interno='Acute multifocal cortical-subcortical ischaemic infarction in the left middle cerebral artery territory (temporal and insular), DWI positive with low ADC and FLAIR already positive (ISLES 2022 sub-strokecase0033) — TO BE CONFIRMED',
 quesito='acute neurological deficit with unknown onset: ischaemic stroke? time since onset?',
 anamnesi="Woman, 40 years old. Teaching scenario: on waking she struggles to find words and her right hand is weak; she was well the evening before, the time of onset is unknown. Unenhanced CT already done: no haemorrhage. Brain MRI with diffusion and FLAIR is performed.",
 domanda='Look at diffusion, the ADC map and FLAIR together: where is the lesion, what is it, and how old is it?',
 spiegazione="Sudden neurological deficit: first unenhanced CT to rule out haemorrhage; then the vessels (CT angiography) to look for a treatable occlusion. Diffusion MRI is the most sensitive test for acute ischaemia: the infarct is bright on DWI and dark on the ADC map (reduced diffusion from cytotoxic oedema) within minutes of onset. "
   "FLAIR becomes positive later: the «DWI-FLAIR mismatch» (positive DWI, normal FLAIR) indicates onset probably within 4.5 hours and is used in wake-up strokes to decide on thrombolysis (WAKE-UP trial). "
   "In the report: site and vascular territory, extent (ASPECTS on diffusion), signs of haemorrhagic transformation, state of the vessels. Several cortical foci in one territory suggest embolism (heart, carotid). "
   "Note: these images come from a public research collection, already skull-stripped and converted to DICOM; the clinical history is a teaching scenario (only the patient's age and sex are known).",
 regola='Stroke: bright DWI + dark ADC = acute ischaemia; FLAIR still normal = onset probably within 4.5 hours. Alert the stroke team at once.',
 vnota='Bright area on diffusion in the left temporal lobe and insula',
 motivo='An acute ischaemic stroke needs immediate assessment by the stroke team for thrombolysis or thrombectomy.',
 opzioni=[
  ('Areas bright on diffusion (DWI) in the cortex and subcortical tissue of the left temporal lobe and the insula, with small cortical foci in the left frontal and parietal lobes', 'DWI images ~30-55: the lesion follows the cortex in the left middle cerebral artery territory; several separate foci suggest an embolic origin.'),
  ('In the same areas the ADC map is dark (low values): diffusion is truly reduced', 'Measure ADC with an ROI: in acute infarction it is lower than in healthy tissue (about 400-600 versus 700-900 × 10⁻⁶ mm²/s). Bright DWI with normal or high ADC is «T2 shine-through», not restriction.'),
  ('FLAIR already shows increased signal in the same area', 'FLAIR images ~38-45: the signal is increased, though less evident than on diffusion. FLAIR becomes positive after a few hours: if DWI is positive and FLAIR still normal (DWI-FLAIR mismatch) onset is probably within 4.5 hours.'),
  ('Lesion with high ADC and surrounding oedema, as in a tumour or an abscess', 'Here ADC is low and the lesion follows an arterial territory; the vasogenic oedema of a tumour has high ADC. (In an abscess the pus has low ADC, but in the centre of a ring lesion.)'),
  ('Lesion in the right posterior cerebral artery territory (right occipital lobe)', 'The lesion is on the left (on the right of the image, by radiological convention) and in the middle cerebral artery territory, not the posterior one.'),
  ('Acute ischaemic infarction in the left middle cerebral artery territory; FLAIR already positive suggests onset beyond 4.5 hours: alert the neurologist at once and assess the vessels (CT or MR angiography) for possible thrombectomy', 'Wake-up stroke: MRI helps estimate the time. With FLAIR already positive, MRI-guided intravenous thrombolysis (WAKE-UP trial) is usually not indicated; a large-vessel occlusion can be treated with thrombectomy even beyond 6 hours if there is still a lot of tissue to save (DAWN, DEFUSE 3).'),
  ('Herpes simplex encephalitis of the temporal lobe', 'Encephalitis can also be bright on diffusion in the temporal lobe, but it involves the limbic structures (hippocampus, insula, cingulate gyrus), often on both sides, with fever and confusion. Here the pattern is an arterial territory, with sudden onset and a focal deficit.'),
  ('Low-grade glioma of the left temporal lobe', 'A glioma does not have such reduced diffusion and does not follow an arterial territory with scattered cortical foci.'),
  ('Infarction weeks old: no urgency', 'After about 1-2 weeks ADC returns to normal and then rises (pseudonormalisation); here ADC is still low, so the infarct is acute or recent subacute.'),
 ])
TR['caso-tcia-194'] = dict(
 titolo='Progressive right hearing loss and unsteadiness',
 titolo_interno='Large right vestibular schwannoma, with intracanalicular and cystic components, compressing the brainstem (TCIA Vestibular-Schwannoma-SEG VS-SEG-010) — TO BE CONFIRMED',
 quesito='asymmetric right sensorineural hearing loss: cerebellopontine angle lesion?',
 anamnesi="Man, 70 years old. Teaching scenario: for some years he has been hearing less and less in the right ear, with constant ringing; for a few months he has been unsteady when walking. Audiometry shows right sensorineural hearing loss. Brain MRI with contrast and high-resolution sequences for the internal auditory canals is performed.",
 domanda='Look at the cerebellopontine angle and the internal auditory canals on both sequences: what do you see and what is the diagnosis?',
 spiegazione="Asymmetric sensorineural hearing loss: MRI with gadolinium (or high-resolution 3D T2 sequences for screening) looks for a cerebellopontine angle lesion. Vestibular schwannoma is the most common mass of the angle (about 3 in 4); meningioma and epidermoid follow. "
   "Typical signs: a component in the internal auditory canal that widens it, an «ice-cream cone» shape when it grows into the cistern, intense enhancement, often heterogeneous with cysts in large lesions. "
   "In the report: side, size (largest diameter in the cistern and in the canal), contact with or compression of the brainstem and the fourth ventricle (hydrocephalus?), relation to the fundus of the canal (CSF in the fundus helps surgery), the other side (bilateral in neurofibromatosis type 2). "
   "Note: the images come from a public collection of patients treated with radiosurgery; the clinical history is a teaching scenario.",
 regola='Cerebellopontine angle: mass entering the internal auditory canal = schwannoma; broad dural base with tail = meningioma; non-enhancing and bright on diffusion = epidermoid.',
 vnota='Mass in the right cerebellopontine angle',
 motivo='Without hydrocephalus or acute symptoms the report follows the routine pathway, with referral to the neurosurgeon.',
 opzioni=[
  ('Extra-axial mass in the right cerebellopontine angle, enhancing heterogeneously after gadolinium, with cystic parts', 'T1 images ~25-40: mass of about 2.5-3 cm, non-uniform enhancement with non-enhancing areas (cysts or necrosis), common in large schwannomas.'),
  ('The mass enters the right internal auditory canal and widens it', 'On high-resolution T2 (images ~24-28) the part in the canal is continuous with the part in the angle: the «ice-cream cone» appearance of vestibular schwannoma.'),
  ('The mass compresses the right side of the pons and the middle cerebellar peduncle', 'Size and contact with the brainstem matter for the choice of treatment (Koos classification: grade III with contact, IV with brainstem displacement).'),
  ('Mass with a broad dural base and a «dural tail», not entering the auditory canal', 'This is the typical appearance of a cerebellopontine angle meningioma; here the mass enters the internal auditory canal.'),
  ('Non-enhancing lesion with signal similar to CSF, insinuating between nerves and vessels', 'This is an epidermoid cyst (very bright on diffusion). Here the mass enhances.'),
  ('Large right vestibular schwannoma (acoustic neuroma) compressing the brainstem: neurosurgical and radiosurgical assessment', 'The options are observation with serial MRI (small lesions), radiosurgery (Gamma Knife, for lesions up to about 3 cm) and surgery (large lesions compressing the brainstem).'),
  ('Cerebellopontine angle meningioma', 'A meningioma has a broad dural base, a dural tail and usually does not enter the auditory canal.'),
  ('Posterior fossa metastasis', 'An extra-axial mass with a component in the auditory canal, in a patient with symptoms for years, is a schwannoma until proven otherwise.'),
  ('Epidermoid cyst', 'An epidermoid does not enhance and is very bright on diffusion.'),
 ])
TR['caso-tcia-195'] = dict(
 titolo='Blood in the urine in a 66-year-old man',
 titolo_interno='Irregular enhancing bladder wall thickening, in the anterior and lateral wall: urothelial carcinoma of the bladder (GDC: high grade, pT3a N0) (TCIA TCGA-BLCA TCGA-FD-A3B7) — TO BE CONFIRMED',
 quesito='painless macroscopic haematuria: cause? (kidneys, upper tracts, bladder)',
 anamnesi="Man, 66 years old. Teaching scenario: red urine without pain for a few weeks, former smoker. A three-phase CT urography is performed: unenhanced, venous and delayed excretory.",
 domanda='Assess the kidneys, upper tracts and bladder in the three phases: where is the cause of the bleeding?',
 spiegazione="Painless macroscopic haematuria in an adult over 40, especially a smoker: a urinary tract tumour must be looked for. The tests are cystoscopy (bladder) and CT urography (kidneys and upper tracts). "
   "CT urography has three phases: unenhanced (stones, blood), nephrographic or venous (renal masses, bladder wall) and delayed excretory (filling defects of calyces, pelvis, ureters and bladder). "
   "Urothelial carcinoma of the bladder appears as focal thickening or a mass of the wall that enhances. In the report: site, size, signs of infiltration of the perivesical fat, ureteric obstruction (hydronephrosis), lymph nodes, other lesions in the upper tracts. "
   "Note: images from a public collection (TCGA-BLCA); the collection gives the histological diagnosis and stage, not the clinical history (teaching scenario).",
 regola='Painless haematuria in an adult: cystoscopy for the bladder, CT urography for kidneys and upper tracts; focal wall thickening = tumour until proven otherwise.',
 vnota='Thickened and irregular bladder wall',
 motivo='A suspected bladder tumour must be reported to the referring physician and sent to the urologist for cystoscopy promptly.',
 esito='High-grade urothelial carcinoma (transitional cell carcinoma) of the lateral bladder wall, pT3a N0 (stage III), from NCI Genomic Data Commons data.',
 opzioni=[
  ('Irregular, localised thickening of the bladder wall, enhancing in the venous phase', 'Venous phase, images ~55-70: the anterior and lateral wall is thick and irregular, with enhancement. Uniformly thickened wall suggests instead a trabeculated bladder (prostatic obstruction) or cystitis.'),
  ('In the delayed phase, when contrast reaches the bladder, the lesion remains as a filling defect', 'In the excretory phase the opacified urine collects dependently (the patient is supine): filling defects of the posterior wall are seen better, anterior ones less. That is why all phases are reviewed.'),
  ('Bladder stone', 'On the unenhanced phase there is no stone in the area of the thickening: a stone would be very dense even before contrast and would move with position.'),
  ('Normal bladder, with thin and regular walls', 'The anterior and lateral wall is neither thin nor regular.'),
  ('Bladder neoplasm (urothelial carcinoma) with wall thickening: cystoscopy with biopsy (TURBT) is needed; assess the surrounding fat, lymph nodes and upper tracts', 'CT does not distinguish the layers of the wall well: local stage is defined by transurethral resection and MRI (VI-RADS). CT urography looks for other urothelial tumours in the upper tracts (renal pelvis, ureters) and stages.'),
  ('Cystitis: antibiotic therapy is enough', 'Painless haematuria in a 66-year-old former smoker with focal wall thickening: a neoplasm must be ruled out with cystoscopy.'),
  ('Prostatic hypertrophy with trabeculated bladder', 'A trabeculated bladder has diffusely thickened wall, with trabeculae and diverticula; here the thickening is focal and irregular.'),
  ('Kidney tumour: the haematuria comes from the kidney', 'CT urography also looks at the kidneys, but the evident lesion in this exam is in the bladder.'),
 ])
TR['caso-tcia-196'] = dict(
 titolo='Child with high fever and cough',
 titolo_interno='Bacterial pneumonia in a preschool child: parenchymal opacity in the right mid-lower zone, against the right heart border (Kermany 2018, person174_bacteria_832) — TO BE CONFIRMED',
 quesito='fever and cough in a preschool child: pneumonia? site? effusion?',
 anamnesi="Preschool child (the collection includes children aged 1 to 5). Teaching scenario: high fever for three days, cough, fast breathing; crackles on the right on auscultation. An anteroposterior chest X-ray is performed.",
 domanda='Look at the lung fields and the borders of the heart and diaphragm: where is the problem and what is it?',
 spiegazione="Pneumonia in children: the diagnosis is mainly clinical (fever, cough, fast breathing, crackles). Chest X-ray is used in severe or doubtful cases, if there is no improvement after 48-72 hours of treatment, or to look for complications (effusion, empyema, abscess). "
   "Radiological signs: lobar or segmental consolidation (more often bacterial, e.g. pneumococcus), with air bronchogram; bilateral interstitial and peribronchial infiltrates (more often viral). The silhouette sign localises the opacity: right heart border = middle lobe; hemidiaphragm = lower lobe. "
   "In young children a «round» pneumonia can look like a mass. In the report: site, extent, effusion, hilar nodes, comparison with previous X-rays. "
   "Note: image from a public collection converted to DICOM (not an original DICOM): pixel spacing is unknown, so measurements in millimetres are not reliable. The clinical history is a teaching scenario.",
 regola='X-ray of a child with fever and cough: look for consolidation and use the silhouette sign to name the lobe; then look for effusion.',
 vnota='Opacity in the right mid-lower zone',
 motivo='Uncomplicated pneumonia is already managed by the paediatrician who requested the exam: the report follows the routine pathway.',
 opzioni=[
  ('Parenchymal opacity in the right mid-lower zone', 'The area is whiter than the left lung at the same level: the air in the alveoli is replaced by exudate (consolidation).'),
  ('The right heart border is less sharp next to the opacity (silhouette sign)', 'When an opacity touches the heart, the border is lost: on the right this suggests the middle lobe; if the diaphragm outline is lost, the lower lobe.'),
  ('Large pleural effusion with mediastinal shift to the left', 'The costophrenic angles and the mediastinum show no large effusion or shift; a small effusion should still be looked for (with ultrasound if needed).'),
  ('Right pneumothorax', 'Lung markings reach the chest wall; there is no pleural line with air without vessels outside it.'),
  ('Radiopaque foreign body in the bronchi', 'No radiopaque material is seen in the airways; a non-radiopaque foreign body more often causes unilateral hyperinflation (better seen on expiration).'),
  ('Pneumonia (probably bacterial) of the right lung, mid-lower zone: antibiotic therapy according to guidelines; follow-up X-ray only if the course is not good', 'In children X-ray is not needed to confirm every pneumonia: it is done in severe, doubtful or non-improving cases. A post-recovery check is not needed if the course is regular.'),
  ('Bronchiolitis: no opacity, only hyperinflation', 'Bronchiolitis (under 2 years) gives hyperinflation and peribronchial thickening without consolidation; here there is a focal opacity.'),
  ('Normal thymus mistaken for an opacity', 'In young children the thymus widens the upper mediastinum (the «sail» sign), it does not give a mid-lower zone opacity that erases the heart border.'),
  ('Mediastinal mass: urgent CT is needed', 'The opacity is in the lung, not the mediastinum, and the clinical picture (fever, cough, crackles) is that of an infection.'),
 ])
ti_p = f'{L}/_titoli.json'; ti = json.load(open(ti_p))
for cid, t in TR.items():
    c = json.load(open(f'{BASE}/{cid}/caso.json'))
    EN = {c['titolo']: t['titolo'], c['titolo_interno']: t['titolo_interno'], c['quesito']: t['quesito'], c['anamnesi']: t['anamnesi'], c['domanda']: t['domanda'],
          c['spiegazione']: t['spiegazione'], c['regola']: t['regola'], c['vista']['nota']: t['vnota'], c['comunicazione']['motivo']: t['motivo']}
    if 'esito' in t: EN[c['esito_clinico']['testo']] = t['esito']
    for s in c['sezioni']:
        for k in ('nome', 'domanda'): EN[s[k]] = SEZ[s[k]]
    assert len(c['opzioni']) == len(t['opzioni']), cid
    for o, (tt, nn) in zip(c['opzioni'], t['opzioni']): EN[o['testo']] = tt; EN[o['nota']] = nn
    json.dump(EN, open(f'{L}/{cid}.json', 'w'), ensure_ascii=False)
    ti[c['titolo']] = t['titolo']; print(cid, len(EN))
json.dump(ti, open(ti_p, 'w'), ensure_ascii=False)
