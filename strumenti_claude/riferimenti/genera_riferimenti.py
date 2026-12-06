# genera riferimenti.html: riferimenti scientifici dei calcoli e delle funzioni della piattaforma (5/12/2026)
import html
D = lambda d: d  # doi
def R(testo, doi=None, url=None):
    return (testo, doi, url)
GRUPPI = [
 ('scale', 'Scale e classificazioni (Σ Scale)', 'Le scale si compilano dal visualizzatore (Σ Scale) e il risultato va nel referto. Ogni scala riporta la sua fonte anche nel pannello.', [
  ('scala-renal', 'R.E.N.A.L. (nefrometria)', 'Punteggio di complessità delle masse renali da raggio, componente esofitica, distanza dal sistema collettore, faccia e sede rispetto alle linee polari.',
   [R('Kutikov A., Uzzo R.G. The R.E.N.A.L. nephrometry score: a comprehensive standardized system for quantitating renal tumor size, location and depth. J Urol 2009;182(3):844-853.', '10.1016/j.juro.2009.05.035')]),
  ('scala-padua', 'PADUA', 'Classificazione anatomica dei tumori renali candidati a chirurgia conservativa.',
   [R('Ficarra V. et al. Preoperative aspects and dimensions used for an anatomical (PADUA) classification of renal tumours in patients who are candidates for nephron-sparing surgery. Eur Urol 2009;56(5):786-793.', '10.1016/j.eururo.2009.07.040')]),
  ('scala-bosniak', 'Bosniak 2019', 'Classificazione delle masse cistiche renali in TC e RM.',
   [R('Silverman S.G. et al. Bosniak classification of cystic renal masses, version 2019: an update proposal and needs assessment. Radiology 2019;292(2):475-488.', '10.1148/radiol.2019182646')]),
  ('scala-tirads', 'ACR TI-RADS', 'Punteggio dei noduli tiroidei (composizione, ecogenicità, forma, margini, spot iperecogeni) e soglie per agoaspirato e controllo.',
   [R('Tessler F.N. et al. ACR Thyroid Imaging, Reporting and Data System (TI-RADS): white paper of the ACR TI-RADS Committee. J Am Coll Radiol 2017;14(5):587-595.', '10.1016/j.jacr.2017.01.046')]),
  ('scala-pirads', 'PI-RADS v2.1', 'Categoria delle lesioni prostatiche (DWI/ADC, T2, DCE), mappa dei settori, volume della prostata (ellissoide: L × T × AP × π/6) e densità del PSA.',
   [R('Turkbey B. et al. Prostate Imaging Reporting and Data System version 2.1: 2019 update of Prostate Imaging Reporting and Data System version 2. Eur Urol 2019;76(3):340-351.', '10.1016/j.eururo.2019.02.033')]),
  ('scala-mammella', 'BI-RADS (mammella)', 'Categorie BI-RADS v2025 (la 0 divisa in «servono altri esami» e «servono i precedenti»; la 6 con terapia locale definitiva), composizione della mammella A-D, sede ad orologio, distanza dal capezzolo.',
   [R('American College of Radiology. ACR BI-RADS® v2025 Manual, Breast Imaging Reporting and Data System. Reston (VA): American College of Radiology, 2025 (estensione della 5ª edizione del 2013).', url='https://www.acr.org/Clinical-Resources/Clinical-Tools-and-Reference/Reporting-and-Data-Systems/BI-RADS'), R('Minichetti P., Cereser L., Versienti E. et al. BI-RADS v2025: key updates and implications for breast imaging practice. AJR Am J Roentgenol 2026 (online).', '10.2214/AJR.26.35051')]),
  ('scala-segmenti', 'Segmenti epatici', 'Segmenti di Couinaud e terminologia delle resezioni.',
   [R('Couinaud C. Le foie: études anatomiques et chirurgicales. Paris: Masson, 1957.'),
    R('Strasberg S.M. et al. (Terminology Committee of the IHPBA). The Brisbane 2000 terminology of liver anatomy and resections. HPB 2000;2(3):333-339.')]),
  ('scala-cinetica', 'Cinetica segmentaria del ventricolo sinistro', 'Modello a 17 segmenti (bull\'s eye) e quantificazione delle camere.',
   [R('Cerqueira M.D. et al. Standardized myocardial segmentation and nomenclature for tomographic imaging of the heart: a statement for healthcare professionals from the Cardiac Imaging Committee of the Council on Clinical Cardiology of the American Heart Association. Circulation 2002;105(4):539-542.', '10.1161/hc0402.102975'),
    R('Lang R.M. et al. Recommendations for cardiac chamber quantification by echocardiography in adults: an update from the American Society of Echocardiography and the European Association of Cardiovascular Imaging. J Am Soc Echocardiogr 2015;28(1):1-39.e14.', '10.1016/j.echo.2014.10.003')]),
  ('scala-lirads', 'LI-RADS v2018 (TC e RM)', 'Categorie LR-1…LR-5, LR-M e LR-TIV dai criteri maggiori (APHE, wash-out, capsula, crescita) e ancillari.',
   [R('Chernyak V. et al. Liver Imaging Reporting and Data System (LI-RADS) version 2018: imaging of hepatocellular carcinoma in at-risk patients. Radiology 2018;289(3):816-830.', '10.1148/radiol.2018181494'),
    R('American College of Radiology. CT/MRI LI-RADS® v2018 Core.', url='https://www.acr.org/Clinical-Resources/Clinical-Tools-and-Reference/Reporting-and-Data-Systems/LI-RADS')]),
  ('scala-lrtr', 'LI-RADS Treatment Response v2018', 'Risposta dopo trattamento locoregionale (non vitale, equivoco, vitale).',
   [R('American College of Radiology. CT/MRI LI-RADS® v2018 Core, sezione Treatment Response.', url='https://www.acr.org/Clinical-Resources/Clinical-Tools-and-Reference/Reporting-and-Data-Systems/LI-RADS')]),
  ('scala-uslirads', 'US LI-RADS v2017', 'Categorie della sorveglianza ecografica (US-1…US-3) e punteggio di visualizzazione.',
   [R('American College of Radiology. Ultrasound LI-RADS® v2017 Core.', url='https://www.acr.org/Clinical-Resources/Clinical-Tools-and-Reference/Reporting-and-Data-Systems/LI-RADS')]),
  ('scala-steatosi', 'Steatosi epatica in TC', 'Densità del fegato senza mdc e differenza fegato-milza.',
   [R('Kodama Y. et al. Comparison of CT methods for determining the fat content of the liver. AJR 2007;188(5):1307-1312.', '10.2214/AJR.06.0992'),
    R('Boyce C.J. et al. Hepatic steatosis (fatty liver disease) in asymptomatic adults identified by unenhanced low-dose CT. AJR 2010;194(3):623-628.', '10.2214/AJR.09.2590')]),
  ('scala-lungrads', 'Lung-RADS v2022', 'Categorie dei noduli nello screening del tumore del polmone, crescita e gestione.',
   [R('Christensen J. et al. ACR Lung-RADS v2022: assessment categories and management recommendations. J Am Coll Radiol 2024;21(3):473-488.', '10.1016/j.jacr.2023.09.009')]),
  ('scala-orads', 'O-RADS US v2022', 'Rischio delle lesioni annessiali in ecografia.',
   [R('Strachowski L.M. et al. O-RADS US v2022: an update from the American College of Radiology\'s Ovarian-Adnexal Reporting and Data System US Committee. Radiology 2023;308(3):e230685.', '10.1148/radiol.230685')]),
  ('scala-aast', 'AAST: lesioni di milza, fegato e rene', 'Gradi di lesione traumatica (revisione 2018).',
   [R('Kozar R.A. et al. Organ injury scaling 2018 update: spleen, liver, and kidney. J Trauma Acute Care Surg 2018;85(6):1119-1122.', '10.1097/TA.0000000000002058')]),
  ('scala-genant', 'Genant (fratture vertebrali)', 'Grado semiquantitativo delle fratture vertebrali da riduzione dell\'altezza.',
   [R('Genant H.K. et al. Vertebral fracture assessment using a semiquantitative technique. J Bone Miner Res 1993;8(9):1137-1148.', '10.1002/jbmr.5650080915')]),
  ('scala-fazekas', 'Fazekas (sostanza bianca)', 'Grado delle iperintensità della sostanza bianca periventricolare e profonda.',
   [R('Fazekas F. et al. MR signal abnormalities at 1.5 T in Alzheimer\'s dementia and normal aging. AJR 1987;149(2):351-356.', '10.2214/ajr.149.2.351')]),
  ('scala-mcdonald', 'McDonald 2017 e MAGNIMS (sclerosi multipla)', 'Disseminazione nello spazio e nel tempo; protocollo e lettura della RM.',
   [R('Thompson A.J. et al. Diagnosis of multiple sclerosis: 2017 revisions of the McDonald criteria. Lancet Neurol 2018;17(2):162-173.', '10.1016/S1474-4422(17)30470-2'),
    R('Wattjes M.P. et al. 2021 MAGNIMS-CMSC-NAIMS consensus recommendations on the use of MRI in patients with multiple sclerosis. Lancet Neurol 2021;20(8):653-670.', '10.1016/S1474-4422(21)00095-8')]),
  ('scala-recist', 'RECIST 1.1', 'Somma dei diametri delle lesioni bersaglio e categorie di risposta (anche nel «Segui la lesione»).',
   [R('Eisenhauer E.A. et al. New response evaluation criteria in solid tumours: revised RECIST guideline (version 1.1). Eur J Cancer 2009;45(2):228-247.', '10.1016/j.ejca.2008.10.026')]),
  ('scala-fleischner', 'Fleischner 2017 (noduli incidentali)', 'Gestione dei noduli polmonari incidentali; diametro medio come media di asse lungo e corto.',
   [R('MacMahon H. et al. Guidelines for management of incidental pulmonary nodules detected on CT images: from the Fleischner Society 2017. Radiology 2017;284(1):228-243.', '10.1148/radiol.2017161659'),
    R('Bankier A.A. et al. Recommendations for measuring pulmonary nodules at CT: a statement from the Fleischner Society. Radiology 2017;285(2):584-600.', '10.1148/radiol.2017162894')]),
  ('scala-deauville', 'Deauville e Lugano (linfomi, PET)', 'Punteggio a 5 punti rispetto a mediastino e fegato e risposta secondo Lugano.',
   [R('Meignan M., Gallamini A., Haioun C. Report on the First International Workshop on interim-PET scan in lymphoma. Leuk Lymphoma 2009;50(8):1257-1260.', '10.1080/10428190903040048'),
    R('Barrington S.F. et al. Role of imaging in the staging and response assessment of lymphoma: consensus of the International Conference on Malignant Lymphomas Imaging Working Group. J Clin Oncol 2014;32(27):3048-3058.', '10.1200/JCO.2013.53.5229'),
    R('Cheson B.D. et al. Recommendations for initial evaluation, staging, and response assessment of Hodgkin and non-Hodgkin lymphoma: the Lugano classification. J Clin Oncol 2014;32(27):3059-3067.', '10.1200/JCO.2013.54.8800')]),
  ('aspects', 'ASPECTS', 'Punteggio dei 10 territori dell\'arteria cerebrale media nella TC senza mdc dell\'ictus.',
   [R('Barber P.A. et al. Validity and reliability of a quantitative computed tomography score in predicting outcome of hyperacute stroke before thrombolytic therapy. Lancet 2000;355(9216):1670-1674.', '10.1016/S0140-6736(00)02237-6')]),
 ]),
 ('misure', 'Misure e calcoli del visualizzatore', 'Misure fatte sulle immagini: distanze e aree usano la dimensione del pixel e lo spessore dello strato dell\'intestazione DICOM.', [
  ('volume-ellissoide', 'Volume con tre diametri (ellissoide) e ABC/2', 'Volume ≈ π/6 × D1 × D2 × D3 (ellissoide). Per l\'ematoma cerebrale ABC/2, l\'approssimazione dello stesso calcolo (π/6 ≈ 1/2).',
   [R('Kothari R.U. et al. The ABCs of measuring intracerebral hemorrhage volumes. Stroke 1996;27(8):1304-1305.', '10.1161/01.STR.27.8.1304')]),
  ('tempo-raddoppio', 'Tempo di raddoppio del volume', 'VDT = Δt × ln 2 / ln(V2/V1), con Δt il tempo tra i due esami e V1, V2 i volumi.',
   [R('Schwartz M. A biomathematical approach to clinical tumor growth. Cancer 1961;14(6):1272-1294.', '10.1002/1097-0142(196111/12)14:6<1272::AID-CNCR2820140618>3.0.CO;2-H'),
    R('Bankier A.A. et al. Recommendations for measuring pulmonary nodules at CT: a statement from the Fleischner Society. Radiology 2017;285(2):584-600.', '10.1148/radiol.2017162894')]),
  ('cobb', 'Angolo di Cobb', 'Angolo tra le linee tangenti al piatto superiore della vertebra limite craniale e al piatto inferiore della vertebra limite caudale.',
   [R('Cobb J.R. Outline for the study of scoliosis. Instructional Course Lectures, American Academy of Orthopaedic Surgeons 1948;5:261-275.')]),
  ('ict', 'Indice cardio-toracico', 'Diametro trasverso massimo del cuore / diametro interno massimo del torace (radiografia PA).',
   [R('Danzer C.S. The cardiothoracic ratio: an index of cardiac enlargement. Am J Med Sci 1919;157:513-521.')]),
  ('evans', 'Indice di Evans', 'Larghezza massima dei corni frontali / diametro interno massimo del cranio sullo stesso piano (analisi dei ventricoli).',
   [R('Evans W.A. An encephalographic ratio for estimating ventricular enlargement and cerebral atrophy. Arch Neurol Psychiatry 1942;47(6):931-937.', '10.1001/archneurpsyc.1942.02290060069004')]),
  ('stenosi', 'Analisi del vaso e stenosi', 'Linea centrale, ricostruzione curva (CPR), profilo dei diametri; restringimento come riduzione del diametro rispetto al diametro atteso del tratto sano (principio del metodo NASCET).',
   [R('Kanitsar A. et al. CPR — curved planar reformation. Proceedings of IEEE Visualization 2002:37-44.', '10.1109/VISUAL.2002.1183754'),
    R('North American Symptomatic Carotid Endarterectomy Trial Collaborators. Beneficial effect of carotid endarterectomy in symptomatic patients with high-grade carotid stenosis. N Engl J Med 1991;325(7):445-453.', '10.1056/NEJM199108153250701')]),
  ('nodulo-diametro', 'Diametro medio e volume dei noduli', 'Diametro medio = (asse lungo + asse corto)/2 sullo stesso piano; volume semiautomatico per crescita di regione.',
   [R('Bankier A.A. et al. Recommendations for measuring pulmonary nodules at CT: a statement from the Fleischner Society. Radiology 2017;285(2):584-600.', '10.1148/radiol.2017162894')]),
  ('suv', 'PET: SUV, SUVpeak e volume metabolico', 'SUV normalizzato sul peso corporeo (attività nel voxel × peso / attività iniettata corretta per il decadimento); SUVpeak come media in un cerchio di 1 cm² attorno al massimo (versione su un solo strato del SUVpeak di PERCIST, che usa una sfera di 1 cm³); volume metabolico (MTV) con soglia al 41% del SUVmax.',
   [R('Boellaard R. et al. FDG PET/CT: EANM procedure guidelines for tumour imaging: version 2.0. Eur J Nucl Med Mol Imaging 2015;42(2):328-354.', '10.1007/s00259-014-2961-x'),
    R('Wahl R.L. et al. From RECIST to PERCIST: evolving considerations for PET response criteria in solid tumors. J Nucl Med 2009;50(Suppl 1):122S-150S.', '10.2967/jnumed.108.057307')]),
  ('adc', 'ADC (diffusione)', 'Coefficiente di diffusione apparente dal decadimento del segnale con il valore di b: S(b) = S0 · e^(−b·ADC).',
   [R('Le Bihan D. et al. MR imaging of intravoxel incoherent motions: application to diffusion and perfusion in neurologic disorders. Radiology 1986;161(2):401-407.', '10.1148/radiology.161.2.3763909')]),
  ('agatston', 'Calcio coronarico (Agatston, CAC-DRS)', 'Calcificazioni ≥ 130 HU e ≥ 1 mm²; area × fattore di densità (1: 130-199, 2: 200-299, 3: 300-399, 4: ≥ 400 HU), riportato a strati di 3 mm; volume del calcio; categorie CAC-DRS.',
   [R('Agatston A.S. et al. Quantification of coronary artery calcium using ultrafast computed tomography. J Am Coll Cardiol 1990;15(4):827-832.', '10.1016/0735-1097(90)90282-T'),
    R('Hecht H.S. et al. CAC-DRS: Coronary Artery Calcium Data and Reporting System. An expert consensus document of the Society of Cardiovascular Computed Tomography (SCCT). J Cardiovasc Comput Tomogr 2018;12(3):185-191.', '10.1016/j.jcct.2018.03.008')]),
  ('densita-mammaria', 'Densità mammaria stimata', 'Mammella separata dallo sfondo e tessuto denso con la soglia di Otsu; percentuale di tessuto denso → categoria ACR come nei quartili della 4ª edizione BI-RADS. Stima didattica.',
   [R('Otsu N. A threshold selection method from gray-level histograms. IEEE Trans Syst Man Cybern 1979;9(1):62-66.', '10.1109/TSMC.1979.4310076'),
    R('American College of Radiology. ACR BI-RADS® Atlas, 4ª ed. Reston (VA): ACR, 2003 (composizione per quartili).')]),
  ('radiomica', 'Radiomica didattica', 'Caratteristiche di forma, intensità e tessitura della lesione, con le definizioni standardizzate dell\'IBSI.',
   [R('Zwanenburg A. et al. The Image Biomarker Standardization Initiative: standardized quantitative radiomics for high-throughput image-based phenotyping. Radiology 2020;295(2):328-338.', '10.1148/radiol.2020191145')]),
 ]),
 ('clinici', 'Strumenti clinici', 'Strumenti didattici: i risultati aiutano a imparare il metodo, non servono per decisioni cliniche.', [
  ('perfusione', 'Perfusione TC dell\'encefalo', 'Modello indicatore-diluizione: c(t) = CBF · (AIF ⊗ R)(t). Deconvoluzione con regolarizzazione di Tikhonov; CBF = max R, CBV = ∫c / ∫AIF, MTT = CBV/CBF, Tmax = tempo del massimo di R; correzione dell\'ematocrito kH = (1 − 0,45)/(1 − 0,25), densità 1,04 g/mL. Core: CBF relativo < 30%; ipoperfusione: Tmax > 6 s; mismatch come negli studi DEFUSE 3 ed EXTEND. In alternativa (pulsante «🤖 Rete neurale»): rete U-Net addestrata da radio-quiz sulle mappe di riferimento del dataset UniToBrain, con il tempo come canali (metodo di Gava et al.), senza scegliere AIF e VOF; le sue mappe di ritardo sono «delay time», con le soglie di Lin et al.: penombra = delay ≥ 3 s, core = CBF relativo ≤ 30% dentro la penombra.',
   [R('Østergaard L. et al. High resolution measurement of cerebral blood flow using intravascular tracer bolus passages. Part I: Mathematical approach and statistical analysis. Magn Reson Med 1996;36(5):715-725.', '10.1002/mrm.1910360510'),
    R('Calamante F., Gadian D.G., Connelly A. Quantification of bolus-tracking MRI: improved characterization of the tissue residue function using Tikhonov regularization. Magn Reson Med 2003;50(6):1237-1247.', '10.1002/mrm.10643'),
    R('Rempp K.A. et al. Quantification of regional cerebral blood flow and volume with dynamic susceptibility contrast-enhanced MR imaging. Radiology 1994;193(3):637-641.', '10.1148/radiology.193.3.7972800'),
    R('Campbell B.C.V. et al. Cerebral blood flow is the optimal CT perfusion parameter for assessing infarct core. Stroke 2011;42(12):3435-3440.', '10.1161/STROKEAHA.111.618355'),
    R('Albers G.W. et al. Thrombectomy for stroke at 6 to 16 hours with selection by perfusion imaging (DEFUSE 3). N Engl J Med 2018;378(8):708-718.', '10.1056/NEJMoa1713973'),
    R('Gava U.A. et al. Neural network-derived perfusion maps: a model-free approach to computed tomography perfusion in patients with acute ischemic stroke. Front Neuroinform 2023;17:852105.', '10.3389/fninf.2023.852105'),
    R('Perlo D. et al. UniToBrain dataset: a brain perfusion dataset. arXiv:2208.00650, 2022 (dati CC BY 4.0, doi:10.5281/zenodo.5109415).', '10.48550/arXiv.2208.00650'),
    R('Lin L. et al. Whole-brain CT perfusion to quantify acute ischemic penumbra and core. Radiology 2016;279(3):876-887.', '10.1148/radiol.2015150319')]),
  ('surrene', 'Wash-out del surrene', 'Basale ≤ 10 HU: adenoma ricco di lipidi. Wash-out assoluto = (portale − tardiva)/(portale − basale) ≥ 60%; relativo = (portale − tardiva)/portale ≥ 40%.',
   [R('Boland G.W. et al. Characterization of adrenal masses using unenhanced CT: an analysis of the CT literature. AJR 1998;171(1):201-204.', '10.2214/ajr.171.1.9648789'),
    R('Caoili E.M. et al. Adrenal masses: characterization with combined unenhanced and delayed enhanced CT. Radiology 2002;222(3):629-633.', '10.1148/radiol.2223010766')]),
  ('curve-fegato', 'Curve nel tempo del fegato', 'Lesione contro parenchima fase per fase: iperenhancement arterioso (APHE) e wash-out come nei criteri LI-RADS.',
   [R('Chernyak V. et al. Liver Imaging Reporting and Data System (LI-RADS) version 2018: imaging of hepatocellular carcinoma in at-risk patients. Radiology 2018;289(3):816-830.', '10.1148/radiol.2018181494')]),
  ('curve-dce', 'Curve della RM dinamica (DCE)', 'Enhancement iniziale = (S a circa 2 min − S0)/S0 (lento < 50%, medio 50-100%, rapido > 100%); curva tardiva di tipo I (persistente), II (plateau) o III (wash-out); tempo al picco e pendenza.',
   [R('Kuhl C.K. et al. Dynamic breast MR imaging: are signal intensity time course data useful for differential diagnosis of enhancing lesions? Radiology 1999;211(1):101-110.', '10.1148/radiology.211.1.r99ap38101'),
    R('American College of Radiology. ACR BI-RADS® v2025 Manual, sezione RM (cinetica dell\'enhancement: fase precoce e tardiva). Reston (VA): ACR, 2025.')]),
  ('anca', 'Anca: indice acetabolare, angolo CE, Graf', 'Indice acetabolare tra la linea di Hilgenreiner e il tetto acetabolare, con valori indicativi per l\'età (Tönnis); angolo centro-margine di Wiberg; Graf: angoli α e β e tipo, con l\'età in settimane.',
   [R('Tönnis D. Normal values of the hip joint for the evaluation of X-rays in children and adults. Clin Orthop Relat Res 1976;(119):39-47.'),
    R('Wiberg G. Studies on dysplastic acetabula and congenital subluxation of the hip joint, with special reference to the complication of osteo-arthritis. Acta Chir Scand 1939;83(Suppl 58):1-135.'),
    R('Graf R. The diagnosis of congenital hip-joint dislocation by the ultrasonic compound treatment. Arch Orthop Trauma Surg 1980;97(2):117-133.', '10.1007/BF00450934')]),
  ('arti', 'Dismetria e asse meccanico degli arti', 'Lunghezza degli arti dai centri articolari; deviazione dell\'asse meccanico come distanza del ginocchio dalla linea anca-caviglia (varo o valgo).',
   [R('Paley D. et al. Deformity planning for frontal and sagittal plane corrective osteotomies. Orthop Clin North Am 1994;25(3):425-465.', '10.1016/S0030-5898(20)31927-1')]),
  ('eta-ossea', 'Età ossea', 'Confronto visivo con un atlante di radiografie del polso di bambini senza fratture (GRAZPEDWRI-DX), che non è l\'atlante di Greulich e Pyle della mano intera; stima = riferimento scelto o media di due vicini, differenza con l\'età anagrafica (oltre circa 2 DS, DS di circa 1 anno). Stima automatica: rete EfficientNet-B0 con il sesso come ingresso (metodo di Deeplasia), riaddestrata sul dataset RSNA Pediatric Bone Age (età ossee di Greulich e Pyle), errore medio 7,3 mesi su 1425 radiografie di verifica; solo mano intera PA.',
   [R('Greulich W.W., Pyle S.I. Radiographic atlas of skeletal development of the hand and wrist. 2ª ed. Stanford University Press, 1959.'),
    R('Nagy E. et al. A pediatric wrist trauma X-ray dataset (GRAZPEDWRI-DX) for machine learning. Sci Data 2022;9(1):222.', '10.1038/s41597-022-01328-z'),
    R('Martin D.D. et al. The use of bone age in clinical practice – part 1. Horm Res Paediatr 2011;76(1):1-9.', '10.1159/000329372'),
    R('Zhang S.Y. et al. Automated determination of bone age in a modern Chinese population. ISRN Radiol 2013;2013:874570.', '10.5402/2013/874570'),
    R('Rassmann S. et al. Deeplasia: deep learning for bone age assessment validated on skeletal dysplasias. Pediatr Radiol 2024;54(1):82-95.', '10.1007/s00247-023-05789-1'),
    R('Halabi S.S. et al. The RSNA Pediatric Bone Age Machine Learning Challenge. Radiology 2019;290(2):498-503.', '10.1148/radiol.2018180736'),
    R('Tan M., Le Q.V. EfficientNet: rethinking model scaling for convolutional neural networks. ICML 2019 (arXiv:1905.11946).', '10.48550/arXiv.1905.11946')]),
  ('costole', 'Costole srotolate', 'Superficie che passa per le costole e proiezione di massima intensità in uno strato sottile attorno ad essa, in un\'unica immagine.',
   [R('Ringl H. et al. The ribs unfolded — a CT visualization algorithm for fast detection of rib fractures: effect on sensitivity and specificity in trauma patients. Eur Radiol 2015;25(7):1865-1874.', '10.1007/s00330-015-3598-2')]),
  ('endoscopia', 'Endoscopia virtuale', 'Vista prospettica dall\'interno del lume lungo la linea centrale (per esempio della trachea).',
   [R('Vining D.J. et al. Virtual bronchoscopy: relationships of virtual reality endobronchial simulations to actual bronchoscopic findings. Chest 1996;109(2):549-553.', '10.1378/chest.109.2.549')]),
 ]),
 ('cuore', 'Cuore: RM cardiaca, T2* ed ecocardiografia', '', [
  ('rm-cardiaca', 'RM cardiaca: volumi, massa, flusso', 'Volumi con il metodo dei dischi (somma delle aree × distanza tra le fette, Simpson); frazione di eiezione; superficie corporea di Mosteller = √(altezza × peso / 3600); volume atriale biplano area-lunghezza; flusso dal contrasto di fase.',
   [R('Schulz-Menger J. et al. Standardized image interpretation and post-processing in cardiovascular magnetic resonance — 2020 update. J Cardiovasc Magn Reson 2020;22(1):19.', '10.1186/s12968-020-00610-6'),
    R('Mosteller R.D. Simplified calculation of body-surface area. N Engl J Med 1987;317(17):1098.', '10.1056/NEJM198710223171717'),
    R('Nayak K.S. et al. Cardiovascular magnetic resonance phase contrast imaging. J Cardiovasc Magn Reson 2015;17:71.', '10.1186/s12968-015-0172-7'),
    R('Lang R.M. et al. Recommendations for cardiac chamber quantification by echocardiography in adults. J Am Soc Echocardiogr 2015;28(1):1-39.e14.', '10.1016/j.echo.2014.10.003')]),
  ('ecv', 'Volume extracellulare (ECV) ed enhancement tardivo', 'ECV = (1 − ematocrito) × ΔR1 miocardio / ΔR1 sangue; cicatrice nell\'enhancement tardivo con soglia rispetto al miocardio remoto (media + n deviazioni standard).',
   [R('Messroghli D.R. et al. Clinical recommendations for cardiovascular magnetic resonance mapping of T1, T2, T2* and extracellular volume: a consensus statement by the SCMR endorsed by the EACVI. J Cardiovasc Magn Reson 2017;19(1):75.', '10.1186/s12968-017-0389-8'),
    R('Haaf P. et al. Cardiac T1 mapping and extracellular volume (ECV) in clinical practice: a comprehensive review. J Cardiovasc Magn Reson 2016;18(1):89.', '10.1186/s12968-016-0308-4'),
    R('Flett A.S. et al. Evaluation of techniques for the quantification of myocardial scar of differing etiology using cardiac magnetic resonance. JACC Cardiovasc Imaging 2011;4(2):150-156.', '10.1016/j.jcmg.2010.11.015')]),
  ('t2star', 'T2* e ferro (cuore e fegato)', 'Adattamento esponenziale S = S0 · e^(−TE/T2*) (con un termine costante per il rumore degli echi tardivi); R2* = 1000/T2*; cuore a 1,5 T: < 20 ms sovraccarico, < 10 ms grave; ferro epatico LIC = 0,029 × R2*^1,014 (mg/g di peso secco).',
   [R('Anderson L.J. et al. Cardiovascular T2-star (T2*) magnetic resonance for the early diagnosis of myocardial iron overload. Eur Heart J 2001;22(23):2171-2179.', '10.1053/euhj.2001.2822'),
    R('Kirk P. et al. Cardiac T2* magnetic resonance for prediction of cardiac complications in thalassemia major. Circulation 2009;120(20):1961-1968.', '10.1161/CIRCULATIONAHA.109.874487'),
    R('Garbowski M.W. et al. Biopsy-based calibration of T2* magnetic resonance for estimation of liver iron concentration and comparison with R2 Ferriscan. J Cardiovasc Magn Reson 2014;16(1):40.', '10.1186/1532-429X-16-40')]),
  ('eco', 'Ecocardiografia: frazione di eiezione', 'Contorno del ventricolo sinistro semiautomatico nei fotogrammi; fine diastole e fine sistole dall\'area; volumi e frazione di eiezione con il metodo dei dischi; area del ventricolo destro.',
   [R('Lang R.M. et al. Recommendations for cardiac chamber quantification by echocardiography in adults: an update from the ASE and the EACVI. J Am Soc Echocardiogr 2015;28(1):1-39.e14.', '10.1016/j.echo.2014.10.003')]),
 ]),
 ('immagini', 'Elaborazione delle immagini', '', [
  ('mip', 'Strato spesso: MIP, MinIP, media', 'Proiezione del valore massimo, minimo o medio lungo lo spessore scelto.',
   [R('Napel S. et al. CT angiography with spiral CT and maximum intensity projection. Radiology 1992;185(2):607-610.', '10.1148/radiology.185.2.1410382')]),
  ('volume-rendering', 'Rendering di volume (3D)', 'Ogni raggio somma colore e opacità dei voxel attraversati secondo una funzione di trasferimento.',
   [R('Drebin R.A., Carpenter L., Hanrahan P. Volume rendering. ACM SIGGRAPH Computer Graphics 1988;22(4):65-74.', '10.1145/378456.378484')]),
  ('clahe', 'Contrasto locale (radiografie)', 'Equalizzazione adattiva dell\'istogramma con limite del contrasto (CLAHE); le misure restano sui valori originali.',
   [R('Pizer S.M. et al. Adaptive histogram equalization and its variations. Comput Vis Graph Image Process 1987;39(3):355-368.', '10.1016/S0734-189X(87)80186-X')]),
 ]),
 ('ia', 'Modelli di intelligenza artificiale', 'Modelli open source eseguiti nel browser; licenze e modifiche in <a href="licenze.html">Licenze e crediti</a>.', [
  ('totalsegmentator', 'TotalSegmentator (organi, «Che struttura è?», analisi aggiuntive)', 'Segmentazione delle strutture anatomiche in TC con nnU-Net.',
   [R('Wasserthal J. et al. TotalSegmentator: robust segmentation of 104 anatomic structures in CT images. Radiol Artif Intell 2023;5(5):e230024.', '10.1148/ryai.230024'),
    R('Isensee F. et al. nnU-Net: a self-configuring method for deep learning-based biomedical image segmentation. Nat Methods 2021;18(2):203-211.', '10.1038/s41592-020-01008-z')]),
  ('synthseg', 'SynthSeg (atlante dell\'encefalo)', 'Segmentazione dell\'encefalo in RM di qualsiasi contrasto e risoluzione.',
   [R('Billot B. et al. SynthSeg: segmentation of brain MRI scans of any contrast and resolution without retraining. Med Image Anal 2023;86:102789.', '10.1016/j.media.2023.102789')]),
  ('noduli-ia', 'Seconda lettura dei noduli polmonari', 'Rete di rilevazione RetinaNet (modello MONAI) addestrata sui dati LUNA16.',
   [R('Lin T.Y. et al. Focal loss for dense object detection. Proceedings of IEEE ICCV 2017:2999-3007.', '10.1109/ICCV.2017.324'),
    R('Setio A.A.A. et al. Validation, comparison, and combination of algorithms for automatic detection of pulmonary nodules in computed tomography images: the LUNA16 challenge. Med Image Anal 2017;42:1-13.', '10.1016/j.media.2017.06.015')]),
 ]),
('refertazione', 'Refertazione: struttura del referto e modelli', 'I modelli di referto (📋 Modello di referto, 📝 Referto) seguono le linee guida internazionali e della SIRM: quesito, tecnica, mezzo di contrasto, classe di dose per gli esami con radiazioni ionizzanti, confronto, reperti, conclusioni che rispondono al quesito, raccomandazioni e comunicazioni. Le categorie (RADS, stadi, punteggi) usano il lessico delle linee guida citate.', [
  ('referto-struttura', 'Struttura del referto e referto strutturato', 'Contenuto e ordine del referto, linguaggio chiaro e standardizzato, conclusioni che rispondono al quesito; modelli strutturati internazionali.',
   [R('European Society of Radiology (ESR). Good practice for radiological reporting. Guidelines from the European Society of Radiology. Insights Imaging 2011;2(2):93-96.', '10.1007/s13244-011-0066-7'), R('European Society of Radiology (ESR). ESR paper on structured reporting in radiology. Insights Imaging 2018;9(1):1-7.', '10.1007/s13244-017-0588-8'), R('European Society of Radiology (ESR). ESR paper on structured reporting in radiology: update 2023. Insights Imaging 2023;14:199.', '10.1186/s13244-023-01560-0'), R('American College of Radiology. ACR Practice Parameter for Communication of Diagnostic Imaging Findings (revisione 2020, Resolution 37).', url='https://gravitas.acr.org/PPTS/GetDocumentView?docId=74'), R('Kahn C.E. Jr, Langlotz C.P., Burnside E.S. et al. Toward best practices in radiology reporting. Radiology 2009;252(3):852-856.', '10.1148/radiol.2523081992'), R('RSNA. RadReport: modelli di referto strutturato (RSNA ed ESR, standard IHE MRRT).', url='https://radreport.org')]),
  ('referto-sirm', 'SIRM: atto medico radiologico e modelli strutturati', 'Il referto come parte dell\'atto medico radiologico; modelli strutturati condivisi dalla SIRM con metodo Delphi (TC oncologica SIRM-AIOM, mammografia, stadiazione del tumore del polmone, politrauma).',
   [R('SIRM. Atto medico radiologico. Documento societario approvato dal Consiglio direttivo il 16 dicembre 2024.', url='https://sirm.org/wp-content/uploads/2024/12/Atto-Medico-Radiologico-def-def-5-12-2024.pdf'), R('Granata V. et al. Request and reporting models for computed tomography in the multidisciplinary management of cancer patients: consensus between the Italian Society of Medical and Interventional Radiology (SIRM) and the Italian Society of Medical Oncology (AIOM). Radiol Med 2026;131:1643-1663. Pubblicato anche nel Sistema Nazionale Linee Guida dell\'ISS.', '10.1007/s11547-026-02255-4'), R('Neri E. et al. Structured reporting of x-ray mammography in the first diagnosis of breast cancer: a Delphi consensus proposal (SIRM). Radiol Med 2022;127(5):471-483.', '10.1007/s11547-022-01478-5'), R('Granata V. et al. Structured reporting of lung cancer staging: a consensus proposal (SIRM). Diagnostics 2021;11(9):1569.', '10.3390/diagnostics11091569'), R('Granata V. et al. Structured reporting of computed tomography in the polytrauma patient assessment: a Delphi consensus proposal (SIRM). Radiol Med 2023;128(2):222-233.', '10.1007/s11547-023-01596-8')]),
  ('referto-dose', 'Classe di dose nel referto', 'Negli esami con radiazioni ionizzanti il referto riporta la classe di dose (da I a IV) dell\'esame, ad esempio «Classe di dose secondo l\'art. 161 del D.Lgs. 101/2020: II»; in medicina nucleare anche radiofarmaco e attività somministrata (MBq).',
   [R('Decreto Legislativo 31 luglio 2020, n. 101 (attuazione della direttiva 2013/59/Euratom), art. 161, commi 5-6: informazione relativa all\'esposizione nel referto.', url='https://www.normattiva.it/uri-res/N2Ls?urn:nir:stato:decreto.legislativo:2020-07-31;101'), R('AIFM, AIMN, AINR, SIRM. Raccomandazioni intersocietarie per la comunicazione della classe di dose (D.Lgs. 101/2020, art. 161 c. 5-6), 2020.', url='https://sirm.org/wp-content/uploads/2021/04/324-Documento-intersocietario-AIFM-AIMN-AINR-SIRM-2020-raccomandazioni-comunicazione-classe-di-dose.pdf'), R('Conferenza Stato-Regioni. Linee guida per la diagnostica per immagini, accordo del 28 ottobre 2004 (atto rep. n. 2113), G.U. n. 100 del 2 maggio 2005, S.O.')]),
  ('referto-urgenti', 'Reperti urgenti e inattesi', 'Comunicazione diretta e documentata dei reperti critici o inattesi al medico richiedente (sezione «Raccomandazioni e comunicazioni»).',
   [R('European Society of Radiology (ESR). ESR guidelines for the communication of urgent and unexpected findings. Insights Imaging 2012;3(1):1-3.', '10.1007/s13244-011-0135-y'), R('American College of Radiology. ACR Practice Parameter for Communication of Diagnostic Imaging Findings (revisione 2020, Resolution 37).', url='https://gravitas.acr.org/PPTS/GetDocumentView?docId=74')]),
  ('appropriatezza', 'Quale esame chiedere: appropriatezza', 'Per i medici che richiedono gli esami (percorsi per medici non radiologi e studenti): l\'esame giusto per il quesito clinico, con la dose più bassa che risponde alla domanda.',
   [R('European Society of Radiology. ESR iGuide: clinical decision support per la richiesta degli esami di imaging.', url='https://www.myesr.org/esriguide/'), R('American College of Radiology. ACR Appropriateness Criteria®.', url='https://www.acr.org/Clinical-Resources/Clinical-Tools-and-Reference/Appropriateness-Criteria'), R('Conferenza Stato-Regioni. Linee guida per la diagnostica per immagini, accordo del 28 ottobre 2004 (atto rep. n. 2113), G.U. n. 100 del 2 maggio 2005, S.O.')]),
  ('modello-tc-torace', 'Modello: TC torace', 'Lessico, noduli (Fleischner 2017 per i noduli incidentali, Lung-RADS nello screening), stadiazione strutturata del tumore del polmone, risposta RECIST.',
   [R('Hansell D.M. et al. Fleischner Society: glossary of terms for thoracic imaging. Radiology 2008;246(3):697-722.', '10.1148/radiol.2462070712'), R('MacMahon H. et al. Guidelines for management of incidental pulmonary nodules detected on CT images: from the Fleischner Society 2017. Radiology 2017;284(1):228-243.', '10.1148/radiol.2017161659'), R('Christensen J. et al. ACR Lung-RADS v2022: assessment categories and management recommendations. J Am Coll Radiol 2024;21(3):473-488.', '10.1016/j.jacr.2023.09.009'), R('Granata V. et al. Structured reporting of lung cancer staging: a consensus proposal (SIRM). Diagnostics 2021;11(9):1569.', '10.3390/diagnostics11091569'), R('Eisenhauer E.A. et al. New response evaluation criteria in solid tumours: revised RECIST guideline (version 1.1). Eur J Cancer 2009;45(2):228-247.', '10.1016/j.ejca.2008.10.026')]),
  ('modello-tc-addome', 'Modello: TC addome e pelvi', 'LI-RADS nei pazienti a rischio di HCC, Bosniak per le cisti renali, reperti incidentali surrenalici e renali, risposta RECIST.',
   [R('Chernyak V. et al. Liver Imaging Reporting and Data System (LI-RADS) version 2018: imaging of hepatocellular carcinoma in at-risk patients. Radiology 2018;289(3):816-830.', '10.1148/radiol.2018181494'), R('Silverman S.G. et al. Bosniak classification of cystic renal masses, version 2019: an update proposal and needs assessment. Radiology 2019;292(2):475-488.', '10.1148/radiol.2019182646'), R('Mayo-Smith W.W. et al. Management of incidental adrenal masses: a white paper of the ACR Incidental Findings Committee. J Am Coll Radiol 2017;14(8):1038-1044.', '10.1016/j.jacr.2017.05.001'), R('Herts B.R. et al. Management of the incidental renal mass on CT: a white paper of the ACR Incidental Findings Committee. J Am Coll Radiol 2018;15(2):264-273.', '10.1016/j.jacr.2017.04.028'), R('Eisenhauer E.A. et al. New response evaluation criteria in solid tumours: revised RECIST guideline (version 1.1). Eur J Cancer 2009;45(2):228-247.', '10.1016/j.ejca.2008.10.026')]),
  ('modello-tc-oncologica', 'Modello: TC oncologica (SIRM-AIOM)', 'Modello SIRM-AIOM per stadiazione, valutazione della terapia e follow-up: tumore primitivo, linfonodi, metastasi per organo, peritoneo (PCI), complicanze, reperti incidentali, conclusioni; misure confrontate con l\'esame precedente (RECIST 1.1).',
   [R('Granata V. et al. Request and reporting models for computed tomography in the multidisciplinary management of cancer patients: consensus between the Italian Society of Medical and Interventional Radiology (SIRM) and the Italian Society of Medical Oncology (AIOM). Radiol Med 2026;131:1643-1663. Pubblicato anche nel Sistema Nazionale Linee Guida dell\'ISS.', '10.1007/s11547-026-02255-4'), R('Eisenhauer E.A. et al. New response evaluation criteria in solid tumours: revised RECIST guideline (version 1.1). Eur J Cancer 2009;45(2):228-247.', '10.1016/j.ejca.2008.10.026')]),
  ('modello-tc-encefalo', 'Modello: TC encefalo', 'ASPECTS nell\'ischemia acuta del circolo anteriore.',
   [R('Barber P.A. et al. Validity and reliability of a quantitative computed tomography score in predicting outcome of hyperacute stroke before thrombolytic therapy (ASPECTS). Lancet 2000;355(9216):1670-1674.', '10.1016/S0140-6736(00)02237-6'), R('European Society of Radiology (ESR). Good practice for radiological reporting. Guidelines from the European Society of Radiology. Insights Imaging 2011;2(2):93-96.', '10.1007/s13244-011-0066-7')]),
  ('modello-rm-encefalo', 'Modello: RM encefalo', 'Lesioni della sostanza bianca (Fazekas) e protocollo e referto nella sclerosi multipla (MAGNIMS-CMSC-NAIMS 2021).',
   [R('Fazekas F. et al. MR signal abnormalities at 1.5 T in Alzheimer\'s dementia and normal aging. AJR Am J Roentgenol 1987;149(2):351-356.', '10.2214/ajr.149.2.351'), R('Wattjes M.P. et al. 2021 MAGNIMS-CMSC-NAIMS consensus recommendations on the use of MRI in patients with multiple sclerosis. Lancet Neurol 2021;20(8):653-670.', '10.1016/S1474-4422(21)00095-8')]),
  ('modello-rm-prostata', 'Modello: RM prostata', 'PI-RADS v2.1: qualità, settori, categorie per lesione.',
   [R('Turkbey B. et al. Prostate Imaging Reporting and Data System version 2.1: 2019 update of Prostate Imaging Reporting and Data System version 2. Eur Urol 2019;76(3):340-351.', '10.1016/j.eururo.2019.02.033')]),
  ('modello-rm-pelvi', 'Modello: RM pelvi femminile', 'Stadiazione FIGO 2018 del carcinoma della cervice e linee guida ESUR; O-RADS MRI per le masse annessiali.',
   [R('Bhatla N. et al. Revised FIGO staging for carcinoma of the cervix uteri. Int J Gynaecol Obstet 2019;145(1):129-135.', '10.1002/ijgo.12749'), R('Manganaro L. et al. Staging, recurrence and follow-up of uterine cervical cancer using MRI: updated guidelines of the European Society of Urogenital Radiology after revised FIGO staging 2018. Eur Radiol 2021;31(10):7802-7816.', '10.1007/s00330-020-07632-9'), R('Thomassin-Naggara I. et al. Ovarian-Adnexal Reporting Data System Magnetic Resonance Imaging (O-RADS MRI) score for risk stratification of sonographically indeterminate adnexal masses. JAMA Netw Open 2020;3(1):e1919896.', '10.1001/jamanetworkopen.2019.19896')]),
  ('modello-mammografia', 'Modello: Mammografia', 'Lessico, composizione e categorie BI-RADS con la gestione; modello strutturato SIRM della mammografia.',
   [R('American College of Radiology. ACR BI-RADS® v2025 Manual, Breast Imaging Reporting and Data System. Reston (VA): American College of Radiology, 2025 (estensione della 5ª edizione del 2013).', url='https://www.acr.org/Clinical-Resources/Clinical-Tools-and-Reference/Reporting-and-Data-Systems/BI-RADS'), R('Minichetti P., Cereser L., Versienti E. et al. BI-RADS v2025: key updates and implications for breast imaging practice. AJR Am J Roentgenol 2026 (online).', '10.2214/AJR.26.35051'), R('Neri E. et al. Structured reporting of x-ray mammography in the first diagnosis of breast cancer: a Delphi consensus proposal (SIRM). Radiol Med 2022;127(5):471-483.', '10.1007/s11547-022-01478-5')]),
  ('modello-rx-torace', 'Modello: RX torace', 'Lessico della radiologia toracica.',
   [R('Hansell D.M. et al. Fleischner Society: glossary of terms for thoracic imaging. Radiology 2008;246(3):697-722.', '10.1148/radiol.2462070712'), R('European Society of Radiology (ESR). Good practice for radiological reporting. Guidelines from the European Society of Radiology. Insights Imaging 2011;2(2):93-96.', '10.1007/s13244-011-0066-7')]),
  ('modello-pet-fdg', 'Modello: PET-TC FDG', 'Procedura e referto (EANM), Deauville e Lugano nei linfomi, PERCIST nei tumori solidi.',
   [R('Boellaard R. et al. FDG PET/CT: EANM procedure guidelines for tumour imaging: version 2.0. Eur J Nucl Med Mol Imaging 2015;42(2):328-354.', '10.1007/s00259-014-2961-x'), R('Cheson B.D. et al. Recommendations for initial evaluation, staging, and response assessment of Hodgkin and non-Hodgkin lymphoma: the Lugano classification. J Clin Oncol 2014;32(27):3059-3068.', '10.1200/JCO.2013.54.8800'), R('Wahl R.L. et al. From RECIST to PERCIST: evolving considerations for PET response criteria in solid tumors. J Nucl Med 2009;50(Suppl 1):122S-150S.', '10.2967/jnumed.108.057307')]),
  ('modello-eco-addome', 'Modello: Ecografia addome', 'US LI-RADS nella sorveglianza dell\'HCC.',
   [R('American College of Radiology. Ultrasound LI-RADS® v2017 Core.', url='https://www.acr.org/Clinical-Resources/Clinical-Tools-and-Reference/Reporting-and-Data-Systems/LI-RADS'), R('European Society of Radiology (ESR). Good practice for radiological reporting. Guidelines from the European Society of Radiology. Insights Imaging 2011;2(2):93-96.', '10.1007/s13244-011-0066-7')]),
  ('modello-rx-msk', 'Modello: RX muscolo-scheletrico', 'Classificazione AO/OTA delle fratture.',
   [R('Meinberg E.G. et al. Fracture and dislocation classification compendium-2018. J Orthop Trauma 2018;32(Suppl 1):S1-S170.', '10.1097/BOT.0000000000001063')]),
  ('modello-rm-msk', 'Modello: RM muscolo-scheletrica', 'Struttura generale del referto.',
   [R('European Society of Radiology (ESR). Good practice for radiological reporting. Guidelines from the European Society of Radiology. Insights Imaging 2011;2(2):93-96.', '10.1007/s13244-011-0066-7'), R('RSNA. RadReport: modelli di referto strutturato (RSNA ed ESR, standard IHE MRRT).', url='https://radreport.org')]),
  ('modello-tc-rachide', 'Modello: TC rachide', 'Nomenclatura dei dischi (NASS-ASSR-ASNR 2.0); rachide nel politrauma (modello SIRM).',
   [R('Fardon D.F. et al. Lumbar disc nomenclature: version 2.0. Recommendations of the combined task forces of the North American Spine Society, the American Society of Spine Radiology and the American Society of Neuroradiology. Spine J 2014;14(11):2525-2545.', '10.1016/j.spinee.2014.04.022'), R('Granata V. et al. Structured reporting of computed tomography in the polytrauma patient assessment: a Delphi consensus proposal (SIRM). Radiol Med 2023;128(2):222-233.', '10.1007/s11547-023-01596-8')]),
  ('modello-rm-addome', 'Modello: RM addome', 'LI-RADS, Bosniak, reperti incidentali surrenalici.',
   [R('Chernyak V. et al. Liver Imaging Reporting and Data System (LI-RADS) version 2018: imaging of hepatocellular carcinoma in at-risk patients. Radiology 2018;289(3):816-830.', '10.1148/radiol.2018181494'), R('Silverman S.G. et al. Bosniak classification of cystic renal masses, version 2019: an update proposal and needs assessment. Radiology 2019;292(2):475-488.', '10.1148/radiol.2019182646'), R('Mayo-Smith W.W. et al. Management of incidental adrenal masses: a white paper of the ACR Incidental Findings Committee. J Am Coll Radiol 2017;14(8):1038-1044.', '10.1016/j.jacr.2017.05.001')]),
  ('modello-rm-mammella', 'Modello: RM mammella', 'BI-RADS v2025 RM (tessuto fibroghiandolare, enhancement di fondo, segnale T2, DWI, cinetica dell\'enhancement, categorie 4A-4C) e linee guida EUSOBI.',
   [R('American College of Radiology. ACR BI-RADS® v2025 Manual, Breast Imaging Reporting and Data System. Reston (VA): American College of Radiology, 2025 (estensione della 5ª edizione del 2013).', url='https://www.acr.org/Clinical-Resources/Clinical-Tools-and-Reference/Reporting-and-Data-Systems/BI-RADS'), R('Minichetti P., Cereser L., Versienti E. et al. BI-RADS v2025: key updates and implications for breast imaging practice. AJR Am J Roentgenol 2026 (online).', '10.2214/AJR.26.35051'), R('Mann R.M. et al. Breast MRI: guidelines from the European Society of Breast Imaging. Eur Radiol 2008;18(7):1307-1318.', '10.1007/s00330-008-0863-7')]),
  ('modello-rm-cuore', 'Modello: RM cardiaca', 'Linee guida SCMR per il referto, modello a 17 segmenti, criteri di Lake Louise 2018.',
   [R('Hundley W.G. et al. Society for Cardiovascular Magnetic Resonance (SCMR) guidelines for reporting cardiovascular magnetic resonance examinations. J Cardiovasc Magn Reson 2022;24(1):29.', '10.1186/s12968-021-00827-z'), R('Cerqueira M.D. et al. Standardized myocardial segmentation and nomenclature for tomographic imaging of the heart. Circulation 2002;105(4):539-542.', '10.1161/hc0402.102975'), R('Ferreira V.M. et al. Cardiovascular magnetic resonance in nonischemic myocardial inflammation: expert recommendations (Lake Louise 2018). J Am Coll Cardiol 2018;72(24):3158-3176.', '10.1016/j.jacc.2018.09.072')]),
  ('modello-eco-collo', 'Modello: Ecografia del collo', 'ACR TI-RADS ed EU-TIRADS: punteggio dei noduli e soglie per agoaspirato.',
   [R('Tessler F.N. et al. ACR Thyroid Imaging, Reporting and Data System (TI-RADS): white paper of the ACR TI-RADS Committee. J Am Coll Radiol 2017;14(5):587-595.', '10.1016/j.jacr.2017.01.046'), R('Russ G. et al. European Thyroid Association guidelines for ultrasound malignancy risk stratification of thyroid nodules in adults: the EU-TIRADS. Eur Thyroid J 2017;6(5):225-237.', '10.1159/000478927')]),
  ('modello-ecocardio', 'Modello: Ecocardiogramma', 'Quantificazione delle camere e funzione diastolica (ASE/EACVI).',
   [R('Lang R.M. et al. Recommendations for cardiac chamber quantification by echocardiography in adults: an update from the ASE and the EACVI. J Am Soc Echocardiogr 2015;28(1):1-39.e14.', '10.1016/j.echo.2014.10.003'), R('Nagueh S.F. et al. Recommendations for the evaluation of left ventricular diastolic function by echocardiography: an update from the ASE and the EACVI. J Am Soc Echocardiogr 2016;29(4):277-314.', '10.1016/j.echo.2016.01.011')]),
  ('modello-anatomia-patologica', 'Modello: Anatomia patologica', 'Dataset ICCR: elementi obbligatori e raccomandati del referto anatomopatologico.',
   [R('International Collaboration on Cancer Reporting (ICCR). Datasets per il referto anatomopatologico dei tumori.', url='https://www.iccr-cancer.org/datasets/')]),
  ('modello-rm-generica', 'Modello: Schema generico', 'Struttura generale del referto (ESR, ACR).',
   [R('European Society of Radiology (ESR). Good practice for radiological reporting. Guidelines from the European Society of Radiology. Insights Imaging 2011;2(2):93-96.', '10.1007/s13244-011-0066-7'), R('American College of Radiology. ACR Practice Parameter for Communication of Diagnostic Imaging Findings (revisione 2020, Resolution 37).', url='https://gravitas.acr.org/PPTS/GetDocumentView?docId=74')]),
 ]),
]
e = html.escape
def voce(t, d, u):
    s = e(t)
    if d: s += f' <a href="https://doi.org/{e(d, quote=True)}" target="_blank" rel="noopener">doi:{e(d)}</a>'
    elif u: s += f' <a href="{e(u, quote=True)}" target="_blank" rel="noopener">sito</a>'
    return f'<li>{s}</li>'
corpo = []; indice = []; n = 0
for gid, gtit, gnota, voci in GRUPPI:
    indice.append(f'<li><a href="#{gid}">{e(gtit)}</a></li>')
    corpo.append(f'<h2 id="{gid}">{e(gtit)}</h2>' + (f'<p class="muto">{gnota}</p>' if gnota else ''))
    for vid, tit, cosa, refs in voci:
        n += len(refs)
        corpo.append(f'<section id="{vid}"><h3>{e(tit)}</h3><p>{e(cosa)}</p><ol>{"".join(voce(*r) for r in refs)}</ol></section>')
testa = open(__import__('os').path.join(__import__('os').path.dirname(__file__), 'testa.html')).read()
out = testa.replace('{{INDICE}}', '\n'.join(indice)).replace('{{CORPO}}', '\n'.join(corpo))
open(__import__('os').path.join(__import__('os').path.dirname(__file__), '../../piattaforma-quiz/cloud/web/riferimenti.html'), 'w').write(out)
print('voci', sum(len(g[3]) for g in GRUPPI), 'riferimenti', n)

# ---- versione inglese (riferimenti.en.html): stessi riferimenti, testi da en.py
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from en import GRUPPI_EN, VOCI_EN, RIF_EN
def voce_en(t, d, u):
    for a, b in RIF_EN: t = t.replace(a, b)
    s = e(t)
    if d: s += f' <a href="https://doi.org/{e(d, quote=True)}" target="_blank" rel="noopener">doi:{e(d)}</a>'
    elif u: s += f' <a href="{e(u, quote=True)}" target="_blank" rel="noopener">website</a>'
    return f'<li>{s}</li>'
corpo = []; indice = []
for gid, gtit, gnota, voci in GRUPPI:
    gt, gn = GRUPPI_EN[gid]
    indice.append(f'<li><a href="#{gid}">{e(gt)}</a></li>')
    corpo.append(f'<h2 id="{gid}">{e(gt)}</h2>' + (f'<p class="muto">{gn}</p>' if gn else ''))
    for vid, tit, cosa, refs in voci:
        t, c = VOCI_EN[vid]
        corpo.append(f'<section id="{vid}"><h3>{e(t)}</h3><p>{e(c)}</p><ol>{"".join(voce_en(*r) for r in refs)}</ol></section>')
qui = os.path.dirname(os.path.abspath(__file__))
testa = open(os.path.join(qui, 'testa.en.html')).read()
open(os.path.join(qui, '../../piattaforma-quiz/cloud/web/riferimenti.en.html'), 'w').write(testa.replace('{{INDICE}}', '\n'.join(indice)).replace('{{CORPO}}', '\n'.join(corpo)))
print('inglese: voci', len(VOCI_EN))
