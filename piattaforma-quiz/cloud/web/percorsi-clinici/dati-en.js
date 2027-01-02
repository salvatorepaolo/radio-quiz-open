// Clinical pathways (2/1/2027): English texts, same structure as dati-it.js; not yet checked by a physician
export default {
 "mammella": {
  "tit": "Breast",
  "che": "A firm area felt by the patient, all the way to the slide",
  "chi": {
   "fam": "Family doctor",
   "rad": "Senior radiologist, your guide",
   "tec": "Radiographer",
   "chi": "Breast surgeon",
   "pat": "Pathologist"
  },
  "serie": [
   0,
   [
    "CC right and left",
    "MLO right and left",
    "CC left",
    "MLO left"
   ],
   [
    "CC right and left",
    "MLO right and left",
    "CC left",
    "MLO left"
   ],
   [
    "Left breast, side view",
    "View from above",
    "Right and left, side view"
   ],
   [
    "Left breast, side view",
    "View from above",
    "Right and left, side view"
   ],
   [
    "Whole slide",
    "Closer",
    "Cells"
   ],
   [
    "Whole slide",
    "Closer",
    "Cells"
   ]
  ],
  "tappe": [
   {
    "n": "Request",
    "chi": "fam",
    "d": "I have a 50-year-old patient. For a few weeks she has felt a firmer area in her left breast. What should I order?",
    "q": "What do you recommend?",
    "o": [
     [
      "Mammography of both breasts, then targeted ultrasound",
      1,
      "From age 40, a palpable lump is first studied with mammography. Ultrasound then looks exactly at the area the patient points to."
     ],
     [
      "Wait for the next screening invitation",
      0,
      "Screening is for people without symptoms. Here there is a sign to clarify now."
     ],
     [
      "Chest CT",
      0,
      "It is not the exam for a breast lump."
     ],
     [
      "Biopsy right away, without imaging",
      0,
      "Imaging comes first: it shows where to sample, and a biopsy can change how the area looks."
     ]
    ]
   },
   {
    "n": "Mammogram",
    "chi": "tec",
    "d": "Mammogram done, two views per side. The patient pointed to the outer part on the left. There is a lot of dense tissue: is this enough?",
    "q": "How do you read it?",
    "o": [
     [
      "I see no clear mass: it is negative, she can go",
      0,
      "With a palpable lump, a mammogram without a clear mass does not close the question: dense tissue can hide a tumour."
     ],
     [
      "On the left there is dense tissue without clear margins in the area she pointed to: more is needed",
      1,
      "Compare the two sides in the same view. Mammography alone does not show where normal tissue ends and disease begins."
     ],
     [
      "This is enough: repeat in a year",
      0,
      "An unexplained palpable lump should not be postponed."
     ]
    ]
   },
   {
    "n": "Advice",
    "chi": "rad",
    "d": "The doctor is waiting for our advice. Targeted ultrasound will be done anyway, but this patient's ultrasound images are not public.",
    "q": "What do you add to ultrasound?",
    "o": [
     [
      "Ultrasound-guided biopsy right away, MRI later if needed",
      1,
      "This is the usual route: a suspicious finding is confirmed with image-guided sampling. In this pathway we look at MRI first."
     ],
     [
      "Contrast-enhanced MRI, then biopsy",
      1,
      "A possible choice when suspicion is high and the tissue is dense: MRI shows how far the disease extends. It is not a mandatory step and must not delay the biopsy."
     ],
     [
      "Contrast-enhanced chest CT",
      0,
      "It may be useful later, to look for distant disease. It does not show how extensive the tumour is in the breast."
     ],
     [
      "Nothing: follow-up in 6 months",
      0,
      "An unexplained palpable lump should not be postponed."
     ]
    ]
   },
   {
    "n": "MRI",
    "chi": "rad",
    "d": "Scroll through the whole left breast, then look at the other two views.",
    "q": "What does MRI show on the left?",
    "nota": "Subtraction: what took up the contrast agent stays bright, vessels included. In the view from above, the left breast is on the right of the screen. After your answer, the circle shows the area, not the exact outline.",
    "o": [
     [
      "Nothing suspicious",
      0,
      "Keep scrolling: there is an irregular area that enhances strongly and continues over many slices."
     ],
     [
      "Extensive disease, over 5 cm",
      1,
      "The clinical data confirm it: stage T3, which means over 5 cm, in several quadrants of the left breast."
     ],
     [
      "A single nodule, under 2 cm",
      0,
      "Keep scrolling: the bright area continues over many slices."
     ]
    ]
   },
   {
    "n": "Biopsy",
    "chi": "chi",
    "d": "It is very extensive. Shall I schedule surgery right away?",
    "q": "What do you answer?",
    "o": [
     [
      "Yes, with images like these a biopsy is pointless",
      0,
      "Confirmation is always needed. Tumour type and receptors may mean starting with drugs instead of surgery."
     ],
     [
      "Needle biopsy first, with receptors, and a study of the axilla",
      1,
      "Needle biopsy gives the diagnosis without surgery. Ultrasound of the axilla looks for suspicious lymph nodes. This patient, too, was diagnosed with a needle biopsy."
     ],
     [
      "Better a follow-up in 6 months",
      0,
      "With images this suspicious, waiting delays treatment."
     ]
    ]
   },
   {
    "n": "Slide",
    "chi": "pat",
    "d": "This is the tissue. Look at the whole slide first, then up close: where are the purple cells, and what are they doing to their surroundings?",
    "q": "What do you see?",
    "nota": "Slide of the same patient's tumour, stained with haematoxylin and eosin. It comes from the removed tumour, not from the needle biopsy, which is not public.",
    "o": [
     [
      "Invasive carcinoma: nests and cords of cells entering fibrous tissue and fat",
      1,
      "The cells do not stay inside the ducts: they slip between the pink fibres and between the fat cells, which here are the white circles."
     ],
     [
      "Fibroadenoma: a benign nodule with sharp margins",
      0,
      "A fibroadenoma has a regular border and pushes the nearby tissue. Here the cells invade it."
     ],
     [
      "Normal breast tissue",
      0,
      "Normal tissue has few, orderly ducts and lobules. Here almost the whole slide is filled with tumour cells."
     ]
    ]
   },
   {
    "n": "Confirmation",
    "chi": "pat",
    "d": "The report is ready. Let us compare it with your images.",
    "q": "Does the result explain what you saw?",
    "o": [
     [
      "Yes, it is concordant: treatment is decided in the multidisciplinary team",
      1,
      "An irregular area with strong enhancement and a tumour invading the surrounding tissue fit together. This comparison should follow every biopsy."
     ],
     [
      "No, it is discordant: repeat the biopsy",
      0,
      "A benign result with images this suspicious would be discordant."
     ],
     [
      "Yes, and the slide is enough to measure the whole tumour",
      0,
      "This slide is about 3 cm wide: it shows only a part. Extent comes from the whole surgical specimen and from imaging."
     ]
    ]
   }
  ],
  "ref": "<p>Left breast: infiltrating ductal carcinoma. Oestrogen and progesterone receptors positive, HER2 negative. pT3, one positive lymph node out of 14 (pN1a).</p><p class=\"mut\">Type, receptors and stage come from the public clinical data. The slide description was written with artificial intelligence: a pathologist must confirm it.</p>",
  "esito": "It was an infiltrating ductal carcinoma of the left breast, over 5 cm, with one positive lymph node.",
  "sez": [
   [
    "What is real",
    "Mammogram, MRI, slide and outcome belong to the same patient, aged 50. Mammogram and MRI are from the same day."
   ],
   [
    "What is simulated",
    "The dialogues, the lump felt by the patient and the place of the biopsy in the pathway. In reality, when these exams were done, the diagnosis was already known from a biopsy: in the data they are classified BI-RADS 6."
   ],
   [
    "What is not known",
    "How the tumour was discovered. On that day an ultrasound-guided biopsy was also done in the right breast: we do not know why or with what result. That is why we ask no questions about the right breast."
   ],
   [
    "Further reading",
    "American College of Radiology, criteria for palpable breast masses, <a href=\"https://doi.org/10.1016/j.jacr.2023.02.013\">2022</a>.<br>Bick et al., EUSOBI recommendations on biopsy and concordance, <a href=\"https://doi.org/10.1186/s13244-019-0803-x\">2020</a>.<br>Cozzi et al., preoperative MRI, MIPA study, <a href=\"https://doi.org/10.1007/s00330-023-09600-5\">2023</a>."
   ]
  ],
  "foot": "Images and slide: TCGA-BRCA collection, patient TCGA-AO-A0JB, from Imaging Data Commons, <a href=\"https://doi.org/10.7937/k9/tcia.2016.ab2nazrp\">doi:10.7937/k9/tcia.2016.ab2nazrp</a>, slide <a href=\"https://doi.org/10.5281/zenodo.12689962\">doi:10.5281/zenodo.12689962</a>, licence <a href=\"https://creativecommons.org/licenses/by/3.0/\">CC BY 3.0</a>; converted and cropped."
 },
 "rene": {
  "tit": "Kidney",
  "che": "Abdominal pain and a CT that shows something else",
  "chi": {
   "fam": "Emergency physician",
   "rad": "Senior radiologist, your guide",
   "tec": "Radiographer",
   "chi": "Urologist",
   "pat": "Pathologist"
  },
  "serie": [
   0,
   [
    "Unenhanced CT"
   ],
   [
    "Arterial",
    "Portal venous",
    "Delayed"
   ],
   [
    "Arterial",
    "Portal venous",
    "Delayed"
   ],
   [
    "Hepatobiliary, 20 minutes",
    "Arterial",
    "T2"
   ],
   [
    "Arterial",
    "Portal venous",
    "Delayed"
   ],
   [
    "Whole slide",
    "Closer",
    "Cells"
   ],
   [
    "Whole slide",
    "Closer",
    "Cells"
   ]
  ],
  "tappe": [
   {
    "n": "Request",
    "chi": "fam",
    "d": "I have a woman with abdominal pain. I suspect a kidney stone. Which exam should she have?",
    "q": "What do you recommend as the first exam?",
    "o": [
     [
      "Ultrasound",
      1,
      "A good first choice: it uses no radiation and is often enough. This patient had a CT, and we continue from there."
     ],
     [
      "Low-dose unenhanced CT",
      1,
      "It is the most accurate exam for stones. When CT is needed, a reduced dose is used. Many patients can start with ultrasound. Before CT, a woman of childbearing age is asked about a possible pregnancy."
     ],
     [
      "Abdominal MRI",
      0,
      "It shows stones poorly and takes longer. It is not the first exam for suspected colic."
     ],
     [
      "Abdominal radiograph",
      0,
      "It misses many stones and does not show other causes of pain."
     ]
    ]
   },
   {
    "n": "CT",
    "chi": "tec",
    "d": "The unenhanced CT is ready and the patient is still here. Can she go, or is something else needed?",
    "q": "What do you answer?",
    "nota": "Unenhanced CT, 5 mm slices. Scroll with the slider, the wheel or the arrow keys.",
    "o": [
     [
      "She can go: nothing else to do",
      0,
      "Compare the two kidneys: the outline of the right kidney is not normal."
     ],
     [
      "She can go: it is a simple cyst of the right kidney",
      0,
      "A simple cyst has a density close to water, up to 20 HU. Here we measured about 26: without contrast the lesion remains indeterminate."
     ],
     [
      "A multiphase contrast-enhanced CT is needed: there is a mass in the right kidney",
      1,
      "The mass bulges towards the spine. Without contrast you cannot tell whether it is solid: you need the phases before and after. In reality the second CT was done on the same day."
     ]
    ]
   },
   {
    "n": "Contrast",
    "chi": "rad",
    "d": "Here is the contrast-enhanced CT. Follow the mass in the right kidney through the three phases.",
    "q": "How do you describe the mass?",
    "nota": "Start at the dome of the liver and go below the kidneys. In the part that enhances most, the density of the mass rises from about 26 HU to about 118 HU in the arterial phase.",
    "o": [
     [
      "Simple cyst",
      0,
      "A simple cyst does not enhance. This mass does."
     ],
     [
      "Solid enhancing mass: suspicious for tumour",
      1,
      "An increase of at least 15 HU shows that the mass enhances: here it is much more. Histology will confirm the tumour."
     ],
     [
      "Kidney stone",
      0,
      "A stone is very dense even without contrast. Here there is tissue that enhances."
     ]
    ]
   },
   {
    "n": "Advice",
    "chi": "chi",
    "d": "The kidney mass is clear. But there are areas in the liver I cannot interpret. Which exam should we use to study them?",
    "q": "What do you recommend?",
    "o": [
     [
      "MRI with a liver-specific contrast agent",
      1,
      "Liver cells take up this contrast agent. After 20 minutes you can see whether those areas contain working liver cells. In reality the MRI was done the next day."
     ],
     [
      "Biopsy of the liver areas right away",
      0,
      "It is invasive. A non-invasive exam, which often points to the diagnosis, should come first."
     ],
     [
      "No other exam: they are metastases, move on to drugs",
      0,
      "Benign enhancing lesions are common in the liver. Assuming metastases without proof would change the treatment."
     ],
     [
      "Leave them unstudied and operate on the kidney",
      0,
      "If they were metastases, treatment would be different. They must be studied first."
     ]
    ]
   },
   {
    "n": "MRI",
    "chi": "rad",
    "d": "Here is the MRI. In the 20-minute phase the liver has turned bright. Do you know why?",
    "q": "What does this phase show?",
    "nota": "In this patient's liver some areas behave differently from one another. What they were is not stated in the data, so we do not ask for a diagnosis here.",
    "o": [
     [
      "Where working liver cells are",
      1,
      "These cells take up the liver-specific contrast agent. It is extra information, to be read with the other sequences: alone it does not give a certain diagnosis."
     ],
     [
      "Where there are certainly metastases",
      0,
      "A dark area can have many causes. Certainty needs something else: follow-up over time or sampling."
     ],
     [
      "The type of kidney tumour",
      0,
      "This contrast agent is made for liver cells. Histology tells the type of tumour."
     ]
    ]
   },
   {
    "n": "Biopsy",
    "chi": "chi",
    "d": "We will discuss the liver areas in the multidisciplinary team. If we decide to operate on the kidney, do I need a biopsy of the mass first?",
    "q": "What do you answer?",
    "o": [
     [
      "It is not necessary if surgery is already decided and the result would not change it",
      1,
      "This is the European recommendation. Biopsy is needed before treating the mass with heat or cold, before drug treatment, and in some patients under surveillance. A mass like this also calls for a chest CT. In this case the data do not report a biopsy."
     ],
     [
      "Yes, always, before any kidney surgery",
      0,
      "The kidney is not like the breast: with clear images and surgery already decided, you can operate without it."
     ],
     [
      "No, a kidney biopsy is never done",
      0,
      "It is safe and reliable in experienced centres, and sometimes essential, for example before drug treatment."
     ]
    ]
   },
   {
    "n": "Slide",
    "chi": "pat",
    "d": "The tumour has been removed and this is its slide. Look at it from a distance first, then up close.",
    "q": "What does the slide add to the images?",
    "nota": "Slide of the same patient's tumour, stained with haematoxylin and eosin. It is not known which part of the mass it was taken from.",
    "o": [
     [
      "Confirmation that the mass is a renal cell carcinoma",
      1,
      "This is the diagnosis recorded in the data. The subtype is not specified, so we do not ask for it here."
     ],
     [
      "The size of the whole tumour",
      0,
      "The slide is a thin section of one part. The diameter, 6.5 cm, is measured on the surgical specimen."
     ],
     [
      "The nature of the liver areas",
      0,
      "This slide comes from the kidney. It says nothing about the liver."
     ]
    ]
   },
   {
    "n": "Confirmation",
    "chi": "pat",
    "d": "Now the report is complete. Before closing, let us compare it with your images.",
    "q": "Does the result fit the images?",
    "o": [
     [
      "Yes: a solid enhancing mass, and renal cell carcinoma",
      1,
      "Imaging and histology agree. This comparison should always be made before closing the case."
     ],
     [
      "Yes, and it also proves that the liver is healthy",
      0,
      "Histology concerns only the kidney. The liver areas still need follow-up."
     ],
     [
      "No: a simple cyst was expected",
      0,
      "A simple cyst does not enhance. This mass did."
     ]
    ]
   }
  ],
  "ref": "<p>Removed kidney tumour: renal cell carcinoma, grade 3, 6.5 cm in diameter, pT1b, clear margins.</p><p class=\"mut\">All of this comes from the public clinical data. The subtype is recorded as “not otherwise specified”, in a collection devoted to clear cell carcinomas.</p>",
  "esito": "It was a 6.5 cm renal cell carcinoma, removed with clear margins. At the last follow-up, after about four years, the patient was free of disease.",
  "sez": [
   [
    "What is real",
    "CT, MRI, slide and outcome belong to the same patient. The order is real too: in the images the first CT is labelled “pain”, the second, from the same day, “liver”; the MRI is from the next day. The two CTs are 12 days before the diagnosis."
   ],
   [
    "What is simulated",
    "The dialogues, the suspected stone and the doctors' decisions."
   ],
   [
    "What is not known",
    "What the liver areas were, the tumour subtype and whether a biopsy was done. Age differs between the sources (47 in the images, 57 in the clinical data), so it is not mentioned in the story."
   ],
   [
    "Further reading",
    "<a href=\"https://uroweb.org/guidelines/renal-cell-carcinoma/chapter/diagnostic-evaluation\">EAU guidelines on renal cell carcinoma</a>, 2026 edition: CT, MRI and biopsy.<br>Moore et al., imaging in suspected renal colic, <a href=\"https://doi.org/10.1016/j.annemergmed.2019.04.021\">2019</a>.<br>Marconi et al., accuracy of renal tumour biopsy, <a href=\"https://doi.org/10.1016/j.eururo.2015.07.072\">2016</a>."
   ]
  ],
  "foot": "Images and slide: CPTAC-CCRCC collection, patient C3L-00610, The Cancer Imaging Archive, <a href=\"https://doi.org/10.7937/k9/tcia.2018.oblamn27\">doi:10.7937/k9/tcia.2018.oblamn27</a>, licence <a href=\"https://creativecommons.org/licenses/by/4.0/\">CC BY 4.0</a>; converted and cropped."
 }
};
