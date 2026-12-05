# traduci_190_192.py: testi inglesi dei casi 190-192 (lingua/casi/caso-tcia-<id>.json: testo italiano → inglese)
import json, os
B = os.path.expanduser('~/mnt/Volumes--Caloggero/piattaforma-quiz')
COMUNI = {'Reperti': 'Findings', 'Conclusioni': 'Conclusions', 'Qual è la conclusione più adatta?': 'Which conclusion fits best?'}
CONV = " The real clinical history is not provided by the collection (only age, sex, type of exam and the label «inflammation»). The images were converted from another format (NIfTI) to DICOM: HU density and measurements are preserved."
EN = {
'caso-tcia-190': dict(
 titolo='Band-like epigastric pain and vomiting',
 titolo_interno='Enlarged, heterogeneous pancreas with peripancreatic collections and fluid: acute pancreatitis pattern (TotalSegmentator s0059) — TO BE CONFIRMED',
 quesito='epigastric pain, raised lipase: pancreatitis? complications?',
 anamnesi='Woman, 48 years old. Teaching scenario: severe epigastric pain radiating to the back for three days, vomiting, markedly raised lipase. Contrast-enhanced CT of the abdomen in the portal venous phase is performed to assess complications.' + CONV,
 domanda='Assess the pancreas and the surrounding spaces, look for complications and conclude.',
 dom_sez='What do you see in and around the pancreas?',
 spiegazione='Acute pancreatitis: diagnosis requires two of typical pain, lipase or amylase above three times normal and compatible imaging. Contrast-enhanced CT is not needed for diagnosis when clinical picture and enzymes are clear: it is done after 72-96 hours, or earlier if the diagnosis is doubtful or the patient worsens, to assess complications. Revised Atlanta classification: interstitial oedematous or necrotising pancreatitis; acute peripancreatic fluid collections and pseudocysts (oedematous), acute necrotic collections and walled-off necrosis (necrotising); before and after 4 weeks. In the report: size and enhancement of the gland (percentage of necrosis), collections (location, size, content, gas), vessels (splenic or portal vein thrombosis, pseudoaneurysms), cause (gallstones, dilated bile duct). Ultrasound looks for gallstones.',
 regola='Acute pancreatitis: CT is for complications, not for diagnosis; describe necrosis, collections (Atlanta), vessels and the cause.',
 nota_vista='Enlarged, heterogeneous pancreas with surrounding fluid',
 motivo='The findings confirm pancreatitis and describe its complications: the referring physician uses them for management. It becomes urgent with gas in the collections, bleeding or a pseudoaneurysm.',
 opz=[
  ('Enlarged pancreas with blurred margins and heterogeneous texture', 'Images ~74-113: the gland is bulky and poorly separated from the surrounding fat. Less-enhancing areas must be described: on early CT they may be oedema, after 72 hours they suggest necrosis.'),
  ('Fluid collections and stranding of the fat around the pancreas, towards the stomach and the anterior pararenal space', 'Images ~91-106: tissue and fluid in front of and around the pancreas. In the report: location, size, whether they have a wall or contain non-liquid parts (necrosis), whether there is gas (infection).'),
  ('Stomach markedly distended by fluid', 'Images ~66-91: the fluid-filled stomach explains the vomiting; it may be compressed or paralysed by the nearby inflammation.'),
  ('Free air in the abdomen (pneumoperitoneum)', 'There is no air outside the bowel. Gas in the collections would suggest infection or a fistula.'),
  ('Solid pancreatic mass dilating the main pancreatic duct', 'The pancreas is diffusely enlarged, with fluid around it, without a defined mass or an upstream dilated duct. A mass should still be looked for at follow-up, once the inflammation has settled, especially if no cause is found.'),
  ('Acute pancreatitis with peripancreatic collections: look for the cause (gallstones, alcohol) and follow the evolution of collections and necrosis with a follow-up scan', 'Pancreatitis is diagnosed with clinical findings and enzymes; CT is mainly for complications and is ideally done after 72-96 hours. Describe necrosis (percentage of the gland), collections (Atlanta classification), venous thrombosis, pseudoaneurysms.'),
  ('Findings consistent with pancreatic cancer: an immediate biopsy is needed', 'Diffuse enlargement with surrounding fluid is the picture of acute pancreatitis; biopsy is not indicated in the acute phase.'),
  ('Normal CT: the pain is not pancreatic', 'The pancreas is not normal: it is bulky, heterogeneous and surrounded by fluid.'),
  ('Urgent surgery to drain the collections', 'Collections in the first weeks usually resolve or become walled off; drainage is considered later, mainly if infected or symptomatic, preferring minimally invasive techniques.'),
 ]),
'caso-tcia-191': dict(
 titolo='Right upper quadrant pain in an elderly man',
 titolo_interno='Dense stones in the gallbladder infundibulum (TotalSegmentator s0904) — TO BE CONFIRMED',
 quesito='right upper quadrant pain: gallbladder? bile ducts?',
 anamnesi='Man, 82 years old. Teaching scenario: right upper quadrant pain after meals, nausea, no fever. Ultrasound is not available urgently and contrast-enhanced CT of the abdomen is performed.' + CONV,
 domanda='Assess the gallbladder and the bile ducts and conclude.',
 dom_sez='What do you see in the gallbladder?',
 spiegazione='Right upper quadrant pain: the first exam is ultrasound, which shows almost all stones (including non-calcified ones) and the signs of cholecystitis (thickened wall, pericholecystic fluid, sonographic Murphy sign). CT shows only calcified or gas-containing stones; it is used when the diagnosis is uncertain or complications are feared (perforation, abscess, emphysematous cholecystitis, pancreatitis). In the report: stones (location, size), wall, surrounding fat and fluid, bile duct dilatation, common bile duct stones.',
 regola='Gallbladder: on CT non-calcified stones can be invisible; describe wall, surrounding fat and fluid and the bile ducts, and recommend ultrasound.',
 nota_vista='Stones in the gallbladder infundibulum',
 motivo='Without signs of complications the report follows the routine pathway.',
 opz=[
  ('Dense (calcified) stones clustered in the infundibulum, the neck of the gallbladder', 'Images ~85-97: very dense foci (about 300 HU) at the end of the gallbladder towards the liver hilum. CT shows only calcified stones: cholesterol stones may have the density of bile and be invisible.'),
  ('Distended, fluid-filled gallbladder', 'Images ~76-99: the gallbladder is full of bile. Assess the wall (thickness over 3 mm), the surrounding fat (stranded?) and pericholecystic fluid: these are the signs of cholecystitis.'),
  ('Air in the gallbladder wall (emphysematous cholecystitis)', 'There is no air in the gallbladder or its wall; the foci are dense, not black.'),
  ('The dense foci are contrast excreted into the bile', 'Intravenous iodinated contrast is excreted into bile only minimally; such dense foci in the gallbladder neck are stones.'),
  ('Markedly dilated intra- and extrahepatic bile ducts', 'No dilated bile ducts are seen. If there were, a common bile duct stone should be looked for.'),
  ('Gallstones in the infundibulum; signs of cholecystitis to be assessed with ultrasound (wall, fluid, Murphy sign)', 'CT shows calcified stones but is less sensitive than ultrasound for stones and cholecystitis. With fever, leucocytosis and a thickened wall it is acute cholecystitis; a stone impacted in the neck is the most frequent cause.'),
  ('Perforated acute cholecystitis with abscess: emergency surgery', 'There are no collections or gas around the gallbladder.'),
  ('Normal gallbladder: the pain is not biliary', 'The stones in the gallbladder neck are there and can explain post-prandial pain (biliary colic).'),
  ('An urgent MR cholangiography is needed before anything else', 'MR cholangiography is for suspected common bile duct stones (jaundice, dilated ducts, high cholestatic enzymes); here the first step is ultrasound.'),
 ]),
'caso-tcia-192': dict(
 titolo='Distended abdomen, vomiting, no bowel movements',
 titolo_interno='Distended small bowel loops with air-fluid levels: small bowel obstruction or subocclusion (TotalSegmentator s0078) — TO BE CONFIRMED',
 quesito='distended abdomen and vomiting: obstruction? level? complications?',
 anamnesi='Man, 75 years old. Teaching scenario: distended, tender abdomen, vomiting, no passage of stool or flatus for two days. Contrast-enhanced CT of the abdomen and pelvis is performed.' + CONV,
 domanda='Assess the bowel loops, look for the transition point and signs of ischaemia, and conclude.',
 dom_sez='What do you see in the bowel?',
 spiegazione='Small bowel obstruction: contrast-enhanced CT in the portal venous phase. Questions for the report: is there an obstruction (small bowel over 2.5-3 cm, collapsed colon downstream)? where is the transition point? what is the cause (adhesions in most cases, hernias, tumours, intussusception, gallstone)? are there signs of strangulation or ischaemia (non-enhancing or thickened wall, mesenteric oedema and fluid, closed loop, whirl of the vessels, pneumatosis, portal venous gas)? The small bowel faeces sign helps to find the transition point. Distinguish from paralytic ileus: small bowel and colon distended together, no transition point.',
 regola='Obstruction: find the transition point, state the cause and look for signs of strangulation; with those, the surgeon must be told at once.',
 nota_vista='Distended loops with air-fluid levels',
 motivo='Small bowel obstruction requires same-day surgical assessment; with signs of strangulation communication is immediate.',
 opz=[
  ('Small bowel loops distended by fluid and gas, with air-fluid levels, over 3 cm in diameter', 'Images ~60-140: fluid-filled loops with air on top. The small bowel is considered dilated over 2.5-3 cm. Follow them to where they return to normal calibre: that is the transition point.'),
  ('Pneumoperitoneum', 'The air is inside the loops (air-fluid levels), not free under the abdominal wall or diaphragm: check with a lung window.'),
  ('Air in the bowel wall and in the mesenteric veins (pneumatosis)', 'No air is seen in the wall or in the mesenteric vessels: these are signs of advanced ischaemia that must always be looked for.'),
  ('Colon distended down to the rectum with no transition point (colonic paralytic ileus)', 'The distension mainly involves the small bowel. In paralytic ileus small bowel and colon are distended together down to the rectum, with no transition point.'),
  ('Small bowel obstruction or subocclusion: look for the transition point and the cause (adhesions, hernias) and for signs of ischaemia; inform the surgeon', 'In the report: location of the transition point, cause (adhesions in operated patients, abdominal wall hernias, tumours), signs of strangulation (non-enhancing or thickened wall, mesenteric fluid, closed loop, whirl of the vessels).'),
  ('Gastroenteritis: fluid-filled loops of no significance', 'Loops over 3 cm with air-fluid levels and no bowel movements are not gastroenteritis.'),
  ('An abdominal MRI is needed before deciding', 'Contrast-enhanced CT is the reference exam for obstruction: it gives level, cause and complications.'),
 ]),
}
for cid, e in EN.items():
    c = json.load(open(f'{B}/casi-free/{cid}/caso.json'))
    M = dict(COMUNI)
    for k in ('titolo', 'titolo_interno', 'quesito', 'anamnesi', 'domanda', 'spiegazione', 'regola'): M[c[k]] = e[k]
    M[c['sezioni'][0]['domanda']] = e['dom_sez']; M[c['vista']['nota']] = e['nota_vista']; M[c['comunicazione']['motivo']] = e['motivo']
    assert len(c['opzioni']) == len(e['opz']), cid
    for o, (t, n) in zip(c['opzioni'], e['opz']): M[o['testo']] = t; M[o['nota']] = n
    json.dump(M, open(f'{B}/cloud/web/lingua/casi/{cid}.json', 'w'), ensure_ascii=False, separators=(',', ':'))
    print(cid, len(M))
