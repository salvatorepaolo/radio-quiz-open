# traduci_tvp_223_225.py (10/12/2026): traduzioni inglesi dei casi ThrombUS+ 223-225 (lingua/casi/<id>.json, _titoli.json)
import json
Q = '/Volumes/Caloggero/piattaforma-quiz/'; W = Q + 'cloud/web/'
COMUNI = {
 'Che cosa vedi nei quattro punti di compressione?': 'What do you see at the four compression points?',
 'Reperti': 'Findings', 'Conclusioni': 'Conclusions', 'Qual è la conclusione più adatta?': 'What is the most appropriate conclusion?',
}
SERIE = {"Vena femorale comune, all'inguine": 'Common femoral vein, at the groin', 'Giunzione safeno-femorale': 'Saphenofemoral junction',
         'Vena femorale, a metà coscia': 'Femoral vein, mid-thigh', 'Vena poplitea, dietro il ginocchio': 'Popliteal vein, behind the knee'}
LATO = {'destra': 'right', 'sinistra': 'left'}
def nota_en(sogg, t):
    return f"To be checked by the teacher: case created by Claude on 10/12/2026 for the topic “Swollen, painful leg” (ESR chapters B-I-2 and B-I-4), which had no cases. ThrombUS+ collection (CC BY 4.0), {sogg}. {t} For each clip the collection gives compressibility (2 full, 1 partial, 0 none) and thrombosis according to the expert who performed the scan; calf veins, Doppler (except one clip) and clinical history beyond age, sex, weight and height are missing."
EN = {
'caso-tcia-223': {
 'titolo': 'Leg vein ultrasound: swollen calf',
 'titolo_interno': 'Extensive proximal deep vein thrombosis of the right leg: common femoral, femoral and popliteal veins non-compressible; saphenofemoral junction compressible (ThrombUS+ GR1-0004) — TO BE CONFIRMED',
 'quesito': 'suspected deep vein thrombosis of the right leg',
 'anamnesi': "55-year-old man with a swollen, painful right leg: suspected deep vein thrombosis. Compression venous ultrasound of the right leg at four points, from the groin to the knee. Teaching scenario for the symptoms: the collection only gives the clinical suspicion, age and sex.",
 'domanda': 'Do the veins compress? Where is the thrombosis and what do you write in the conclusion?',
 'opzioni': [
  ("The common femoral vein at the groin does not close with compression and contains echogenic material", "In the common femoral vein clip the vein stays open and round even when the probe presses: this is the sign of thrombosis (loss of compressibility). The thrombus may be echogenic or almost anechoic: compression decides, not the appearance."),
  ("The femoral vein at mid-thigh and the popliteal vein do not compress either", "The thrombosis extends along the deep venous axis down to the knee: the extent must be written in the report, because it guides the duration and type of treatment."),
  ("At the saphenofemoral junction the veins compress", "According to the collection's expert this point is compressible: the junction with the great saphenous vein is free."),
  ("All veins compress completely", "Three points out of four do not compress: the scan is not negative."),
  ("Ruptured Baker cyst in the popliteal fossa", "The clips show no collection in the popliteal fossa behind the condyles: the structure that does not close is the vein."),
  ("Proximal deep vein thrombosis (common femoral, femoral and popliteal) of the right leg: same-day communication to the referring physician for anticoagulation; assess for symptoms of pulmonary embolism", "Proximal deep vein thrombosis is treated: according to the ESVS 2021 guidelines anticoagulation is started at once. If the patient has dyspnoea, chest pain or tachycardia, pulmonary embolism must be looked for."),
  ("Superficial thrombosis of the great saphenous vein: compression stockings only", "The great saphenous vein at the junction compresses; the non-compressible veins are the deep ones."),
  ("Negative scan: thrombosis can be ruled out", "The common femoral, femoral and popliteal veins do not compress.")],
 'spiegazione': "Compression ultrasound is the first-line test when deep vein thrombosis is suspected. The main criterion is a single one: a normal vein, pressed with the probe in transverse section, closes completely; if the walls do not touch, there is a thrombus in the lumen. Colour and Doppler help but do not replace compression. "
   "At least the common femoral vein at the groin and the popliteal vein are examined (“two-point” scan, to be repeated after one week if negative and clinical probability remains high), better the whole axis from groin to ankle, including the calf veins (Society of Radiologists in Ultrasound recommendations, 2018). "
   "Here the common femoral, femoral and popliteal veins do not compress: extensive proximal deep vein thrombosis. In the report: veins involved, proximal extent (if it reaches the groin, assess the iliac veins), occlusive thrombus or not, contralateral leg if indicated; same-day communication to the physician. "
   "Note: images from the public ThrombUS+ collection (CC BY 4.0); the collection gives no full clinical history and has no calf veins.",
 'regola': "A vein that does not close under the probe = thrombosis, even if the thrombus is not visible. Write which veins and how far it extends.",
 'vista': 'Right common femoral vein: does not compress',
 'motivo': 'Proximal deep vein thrombosis: anticoagulation must be started at once, so the physician must be told on the same day.',
 'nota': ('subject GR1-0004, right leg (man, 55 years)', "Collection expert: common femoral, femoral and popliteal compressibility 0, thrombosis yes; saphenofemoral junction compressibility 2, no thrombosis. To be confirmed on the images: thrombus appearance, whether it is occlusive, proximal extent.")},
'caso-tcia-224': {
 'titolo': 'Leg vein ultrasound: swollen left leg',
 'titolo_interno': 'Femoropopliteal deep vein thrombosis of the left leg with compressible common femoral vein and saphenofemoral junction (ThrombUS+ GR1-0162) — TO BE CONFIRMED',
 'quesito': 'suspected deep vein thrombosis of the left leg',
 'anamnesi': "77-year-old man with a swollen left leg: suspected deep vein thrombosis. Compression venous ultrasound of the left leg at four points, from the groin to the knee. Teaching scenario for the symptoms: the collection only gives the clinical suspicion, age and sex.",
 'domanda': 'Which veins compress and which do not? What do you conclude?',
 'opzioni': [
  ("The common femoral vein at the groin and the saphenofemoral junction compress", "At the groin the veins close: the most proximal part of the axis is free."),
  ("The femoral vein at mid-thigh and the popliteal vein do not compress", "Here the vein stays open under the probe: thrombosis. The femoral clip also shows the colour box."),
  ("All veins compress completely", "The femoral and popliteal veins do not close."),
  ("The common femoral vein does not compress", "At the groin compression is complete, according to the collection's expert."),
  ("Proximal femoropopliteal deep vein thrombosis of the left leg, with a free common femoral vein: same-day communication for anticoagulation", "Thrombosis of the femoral and popliteal veins is proximal (above the calf veins): it is treated like more extensive thrombosis. A two-point scan (groin and popliteal) would have found it thanks to the popliteal vein; scanning the whole axis shows its extent."),
  ("Negative scan because the common femoral vein at the groin compresses", "This is the error of looking only at the groin: thrombosis may start lower down. The popliteal vein must always be examined."),
  ("Isolated distal thrombosis of the calf veins: follow-up at one week", "The femoral and popliteal veins are proximal veins, not calf veins.")],
 'spiegazione': "Deep vein thrombosis does not always start at the groin: it often starts in the calf veins and extends upwards. That is why the minimum scan includes two points, the common femoral vein and the popliteal vein; the full scan follows the whole axis down to the ankle (Society of Radiologists in Ultrasound, 2018). "
   "Here the groin is free, but the femoral vein at mid-thigh and the popliteal vein do not compress: proximal femoropopliteal thrombosis. Stopping at the common femoral vein would have given a false negative. "
   "In the report: compressible and non-compressible veins, proximal end of the thrombus (here below the groin), calf veins if examined; same-day communication to the physician. In the elderly it is also worth recalling secondary causes (immobility, cancer). "
   "Note: images from the public ThrombUS+ collection (CC BY 4.0); the collection has no calf veins.",
 'regola': "A compressible groin does not mean no thrombosis: always look at the popliteal vein too (and, if you can, the whole axis).",
 'vista': 'Left popliteal vein: does not compress',
 'motivo': 'Proximal deep vein thrombosis: it must be treated at once, the physician must be told on the same day.',
 'nota': ('subject GR1-0162, left leg (man, 77 years)', "Collection expert: femoral and popliteal compressibility 0, thrombosis yes; common femoral and saphenofemoral junction compressibility 2, no thrombosis. The femoral clip has the colour box. To be confirmed on the images.")},
'caso-tcia-225': {
 'titolo': 'Leg vein ultrasound: calf pain',
 'titolo_interno': 'Negative compression venous ultrasound of the right leg: common femoral, saphenofemoral junction, femoral and popliteal compressible (ThrombUS+ GR1-0001) — TO BE CONFIRMED',
 'quesito': 'suspected deep vein thrombosis of the right leg',
 'anamnesi': "46-year-old woman with pain and swelling of the right leg: suspected deep vein thrombosis. Compression venous ultrasound of the right leg at four points, from the groin to the knee. Teaching scenario for the symptoms: the collection only gives the clinical suspicion, age and sex.",
 'domanda': 'Do the veins compress? What do you conclude and what do you recommend?',
 'opzioni': [
  ("At all four points the vein closes completely with compression", "In the clips the vein walls touch when the probe presses, while the artery next to it stays round: complete compression."),
  ("The popliteal vein does not compress", "According to the collection's expert the popliteal vein compresses completely."),
  ("Echogenic material in the common femoral vein", "The lumen disappears with compression: there is no thrombus."),
  ("No proximal deep vein thrombosis in the right leg; the calf veins were not examined: if clinical probability remains high or D-dimer is positive, repeat the scan after about one week (or scan the whole axis) and look for other causes of pain", "This is the correct conclusion for a scan limited to the proximal segments: it rules out proximal thrombosis, not calf thrombosis. The 2018 SRU recommendations call for repeating a negative two-point scan at 5-7 days when the suspicion remains."),
  ("Deep vein thrombosis ruled out in the whole leg, no further tests", "The calf veins were not examined: only proximal thrombosis can be ruled out."),
  ("Proximal deep vein thrombosis: anticoagulation", "All the examined veins compress.")],
 'spiegazione': "A negative scan is a useful answer if it states clearly what it rules out. Here the common femoral vein, the saphenofemoral junction, the femoral and the popliteal veins close completely: no proximal deep vein thrombosis. "
   "With a two- or four-point scan only the proximal veins are ruled out: the calf veins were not seen. In a patient with low clinical probability (Wells score) and negative D-dimer thrombosis is excluded; if probability is high or D-dimer is positive, the scan is repeated after 5-7 days or a whole-axis scan is done at once (SRU 2018, ESVS 2021). "
   "In the report: veins examined and compressible, veins not examined, any other causes (Baker cyst, muscle haematoma, lymph nodes, subcutaneous oedema). "
   "Note: images from the public ThrombUS+ collection (CC BY 4.0); the collection has no calf veins.",
 'regola': "Negative scan: write what you have ruled out (the proximal veins) and what you have not (the calf), and when to repeat.",
 'vista': 'Right common femoral vein: compresses',
 'motivo': 'Scan negative for proximal thrombosis: the report is enough, with the indication to repeat if the suspicion remains.',
 'nota': ('subject GR1-0001, right leg (woman, 46 years)', "Collection expert: all four points compressibility 2, no thrombosis. To be confirmed on the images.")},
}
NOTA_IT = lambda sogg, t: f"Da controllare dal docente: caso creato da Claude il 10/12/2026 per l'argomento «Gamba gonfia e dolente» (capitoli ESR B-I-2 e B-I-4), che era senza casi. Collezione ThrombUS+ (CC BY 4.0), {sogg}. {t} La collezione dà, per ogni filmato, la comprimibilità (2 completa, 1 parziale, 0 nessuna) e la trombosi secondo l'esperto che ha eseguito l'esame; mancano le vene del polpaccio, il Doppler (tranne un filmato) e la storia clinica oltre a età, sesso, peso e altezza."
tit = json.load(open(W + 'lingua/casi/_titoli.json'))
for cid, e in EN.items():
    c = json.load(open(f'{Q}casi-free/{cid}/caso.json')); s = json.load(open(f'{Q}casi-free/{cid}/serie.json'))
    t = {**COMUNI, c['titolo']: e['titolo'], c['titolo_interno']: e['titolo_interno'], c['quesito']: e['quesito'], c['anamnesi']: e['anamnesi'], c['domanda']: e['domanda'],
         c['spiegazione']: e['spiegazione'], c['regola']: e['regola'], c['vista']['nota']: e['vista'], c['comunicazione']['motivo']: e['motivo'], c['nota_docente']: nota_en(*e['nota'])}
    assert len(c['opzioni']) == len(e['opzioni']), cid
    for op, (a, b) in zip(c['opzioni'], e['opzioni']): t[op['testo']] = a; t[op['nota']] = b
    for x in s:
        nome, resto = x['descrizione'].split(' (', 1); lato = resto.split(')')[0]
        t[x['descrizione']] = f"{SERIE[nome]} ({LATO[lato]}): probe compression"
    json.dump(t, open(f'{W}lingua/casi/{cid}.json', 'w'), ensure_ascii=False, separators=(',', ':'))
    tit[c['titolo']] = e['titolo']; print(cid, len(t))
json.dump(tit, open(W + 'lingua/casi/_titoli.json', 'w'), ensure_ascii=False)
