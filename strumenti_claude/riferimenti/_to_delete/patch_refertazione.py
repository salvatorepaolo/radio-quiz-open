# aggiunge a genera_riferimenti.py ed en.py il gruppo «refertazione» (6/12/2026)
import os, re
QUI = '/Volumes/Caloggero/strumenti_claude/riferimenti'
G = open(os.path.join(QUI, 'genera_riferimenti.py')).read()
assert "('refertazione'" not in G

ESR11 = "R('European Society of Radiology (ESR). Good practice for radiological reporting. Guidelines from the European Society of Radiology. Insights Imaging 2011;2(2):93-96.', '10.1007/s13244-011-0066-7')"
ESR18 = "R('European Society of Radiology (ESR). ESR paper on structured reporting in radiology. Insights Imaging 2018;9(1):1-7.', '10.1007/s13244-017-0588-8')"
ESR23 = "R('European Society of Radiology (ESR). ESR paper on structured reporting in radiology: update 2023. Insights Imaging 2023;14:199.', '10.1186/s13244-023-01560-0')"
ACR20 = "R('American College of Radiology. ACR Practice Parameter for Communication of Diagnostic Imaging Findings (revisione 2020, Resolution 37).', url='https://gravitas.acr.org/PPTS/GetDocumentView?docId=74')"
KAHN = "R('Kahn C.E. Jr, Langlotz C.P., Burnside E.S. et al. Toward best practices in radiology reporting. Radiology 2009;252(3):852-856.', '10.1148/radiol.2523081992')"
RADREP = "R('RSNA. RadReport: modelli di referto strutturato (RSNA ed ESR, standard IHE MRRT).', url='https://radreport.org')"
URG = "R('European Society of Radiology (ESR). ESR guidelines for the communication of urgent and unexpected findings. Insights Imaging 2012;3(1):1-3.', '10.1007/s13244-011-0135-y')"
SIRMAIOM = "R('Granata V. et al. Request and reporting models for computed tomography in the multidisciplinary management of cancer patients: consensus between the Italian Society of Medical and Interventional Radiology (SIRM) and the Italian Society of Medical Oncology (AIOM). Radiol Med 2026;131:1643-1663. Pubblicato anche nel Sistema Nazionale Linee Guida dell\\'ISS.', '10.1007/s11547-026-02255-4')"
SIRMATTO = "R('SIRM. Atto medico radiologico. Documento societario approvato dal Consiglio direttivo il 16 dicembre 2024.', url='https://sirm.org/wp-content/uploads/2024/12/Atto-Medico-Radiologico-def-def-5-12-2024.pdf')"
DLGS = "R('Decreto Legislativo 31 luglio 2020, n. 101 (attuazione della direttiva 2013/59/Euratom), art. 161, commi 5-6: informazione relativa all\\'esposizione nel referto.', url='https://www.normattiva.it/uri-res/N2Ls?urn:nir:stato:decreto.legislativo:2020-07-31;101')"
DOSEDOC = "R('AIFM, AIMN, AINR, SIRM. Raccomandazioni intersocietarie per la comunicazione della classe di dose (D.Lgs. 101/2020, art. 161 c. 5-6), 2020.', url='https://sirm.org/wp-content/uploads/2021/04/324-Documento-intersocietario-AIFM-AIMN-AINR-SIRM-2020-raccomandazioni-comunicazione-classe-di-dose.pdf')"
ACCORDO = "R('Conferenza Stato-Regioni. Linee guida per la diagnostica per immagini, accordo del 28 ottobre 2004 (atto rep. n. 2113), G.U. n. 100 del 2 maggio 2005, S.O.')"
FLEIS = "R('MacMahon H. et al. Guidelines for management of incidental pulmonary nodules detected on CT images: from the Fleischner Society 2017. Radiology 2017;284(1):228-243.', '10.1148/radiol.2017161659')"
LUNGRADS = "R('Christensen J. et al. ACR Lung-RADS v2022: assessment categories and management recommendations. J Am Coll Radiol 2024;21(3):473-488.', '10.1016/j.jacr.2023.09.009')"
GLOSS = "R('Hansell D.M. et al. Fleischner Society: glossary of terms for thoracic imaging. Radiology 2008;246(3):697-722.', '10.1148/radiol.2462070712')"
SIRMPOLM = "R('Granata V. et al. Structured reporting of lung cancer staging: a consensus proposal (SIRM). Diagnostics 2021;11(9):1569.', '10.3390/diagnostics11091569')"
RECISTR = "R('Eisenhauer E.A. et al. New response evaluation criteria in solid tumours: revised RECIST guideline (version 1.1). Eur J Cancer 2009;45(2):228-247.', '10.1016/j.ejca.2008.10.026')"
LIRADS = "R('Chernyak V. et al. Liver Imaging Reporting and Data System (LI-RADS) version 2018: imaging of hepatocellular carcinoma in at-risk patients. Radiology 2018;289(3):816-830.', '10.1148/radiol.2018181494')"
BOSN = "R('Silverman S.G. et al. Bosniak classification of cystic renal masses, version 2019: an update proposal and needs assessment. Radiology 2019;292(2):475-488.', '10.1148/radiol.2019182646')"
SURR = "R('Mayo-Smith W.W. et al. Management of incidental adrenal masses: a white paper of the ACR Incidental Findings Committee. J Am Coll Radiol 2017;14(8):1038-1044.', '10.1016/j.jacr.2017.05.001')"
RENEINC = "R('Herts B.R. et al. Management of the incidental renal mass on CT: a white paper of the ACR Incidental Findings Committee. J Am Coll Radiol 2018;15(2):264-273.', '10.1016/j.jacr.2017.04.028')"
ASPECTS = "R('Barber P.A. et al. Validity and reliability of a quantitative computed tomography score in predicting outcome of hyperacute stroke before thrombolytic therapy (ASPECTS). Lancet 2000;355(9216):1670-1674.', '10.1016/S0140-6736(00)02237-6')"
MAGNIMS = "R('Wattjes M.P. et al. 2021 MAGNIMS-CMSC-NAIMS consensus recommendations on the use of MRI in patients with multiple sclerosis. Lancet Neurol 2021;20(8):653-670.', '10.1016/S1474-4422(21)00095-8')"
FAZ = "R('Fazekas F. et al. MR signal abnormalities at 1.5 T in Alzheimer\\'s dementia and normal aging. AJR Am J Roentgenol 1987;149(2):351-356.', '10.2214/ajr.149.2.351')"
PIRADS = "R('Turkbey B. et al. Prostate Imaging Reporting and Data System version 2.1: 2019 update of Prostate Imaging Reporting and Data System version 2. Eur Urol 2019;76(3):340-351.', '10.1016/j.eururo.2019.02.033')"
FIGO = "R('Bhatla N. et al. Revised FIGO staging for carcinoma of the cervix uteri. Int J Gynaecol Obstet 2019;145(1):129-135.', '10.1002/ijgo.12749')"
ESUR = "R('Manganaro L. et al. Staging, recurrence and follow-up of uterine cervical cancer using MRI: updated guidelines of the European Society of Urogenital Radiology after revised FIGO staging 2018. Eur Radiol 2021;31(10):7802-7816.', '10.1007/s00330-020-07632-9')"
ORADS = "R('Thomassin-Naggara I. et al. Ovarian-Adnexal Reporting Data System Magnetic Resonance Imaging (O-RADS MRI) score for risk stratification of sonographically indeterminate adnexal masses. JAMA Netw Open 2020;3(1):e1919896.', '10.1001/jamanetworkopen.2019.19896')"
BIRADS = "R('D\\'Orsi C.J., Sickles E.A., Mendelson E.B., Morris E.A. et al. ACR BI-RADS® Atlas, Breast Imaging Reporting and Data System. 5ª ed. Reston (VA): American College of Radiology, 2013.', url='https://www.acr.org/Clinical-Resources/Clinical-Tools-and-Reference/Reporting-and-Data-Systems/BI-RADS')"
SIRMMX = "R('Neri E. et al. Structured reporting of x-ray mammography in the first diagnosis of breast cancer: a Delphi consensus proposal (SIRM). Radiol Med 2022;127(5):471-483.', '10.1007/s11547-022-01478-5')"
EUSOBI = "R('Mann R.M. et al. Breast MRI: guidelines from the European Society of Breast Imaging. Eur Radiol 2008;18(7):1307-1318.', '10.1007/s00330-008-0863-7')"
EANM = "R('Boellaard R. et al. FDG PET/CT: EANM procedure guidelines for tumour imaging: version 2.0. Eur J Nucl Med Mol Imaging 2015;42(2):328-354.', '10.1007/s00259-014-2961-x')"
LUGANO = "R('Cheson B.D. et al. Recommendations for initial evaluation, staging, and response assessment of Hodgkin and non-Hodgkin lymphoma: the Lugano classification. J Clin Oncol 2014;32(27):3059-3068.', '10.1200/JCO.2013.54.8800')"
PERCIST = "R('Wahl R.L. et al. From RECIST to PERCIST: evolving considerations for PET response criteria in solid tumors. J Nucl Med 2009;50(Suppl 1):122S-150S.', '10.2967/jnumed.108.057307')"
USLIRADS = "R('American College of Radiology. Ultrasound LI-RADS® v2017 Core.', url='https://www.acr.org/Clinical-Resources/Clinical-Tools-and-Reference/Reporting-and-Data-Systems/LI-RADS')"
AOOTA = "R('Meinberg E.G. et al. Fracture and dislocation classification compendium-2018. J Orthop Trauma 2018;32(Suppl 1):S1-S170.', '10.1097/BOT.0000000000001063')"
FARDON = "R('Fardon D.F. et al. Lumbar disc nomenclature: version 2.0. Recommendations of the combined task forces of the North American Spine Society, the American Society of Spine Radiology and the American Society of Neuroradiology. Spine J 2014;14(11):2525-2545.', '10.1016/j.spinee.2014.04.022')"
POLITR = "R('Granata V. et al. Structured reporting of computed tomography in the polytrauma patient assessment: a Delphi consensus proposal (SIRM). Radiol Med 2023;128(2):222-233.', '10.1007/s11547-023-01596-8')"
SCMR = "R('Hundley W.G. et al. Society for Cardiovascular Magnetic Resonance (SCMR) guidelines for reporting cardiovascular magnetic resonance examinations. J Cardiovasc Magn Reson 2022;24(1):29.', '10.1186/s12968-021-00827-z')"
CERQ = "R('Cerqueira M.D. et al. Standardized myocardial segmentation and nomenclature for tomographic imaging of the heart. Circulation 2002;105(4):539-542.', '10.1161/hc0402.102975')"
LLC = "R('Ferreira V.M. et al. Cardiovascular magnetic resonance in nonischemic myocardial inflammation: expert recommendations (Lake Louise 2018). J Am Coll Cardiol 2018;72(24):3158-3176.', '10.1016/j.jacc.2018.09.072')"
TIRADS = "R('Tessler F.N. et al. ACR Thyroid Imaging, Reporting and Data System (TI-RADS): white paper of the ACR TI-RADS Committee. J Am Coll Radiol 2017;14(5):587-595.', '10.1016/j.jacr.2017.01.046')"
EUTIRADS = "R('Russ G. et al. European Thyroid Association guidelines for ultrasound malignancy risk stratification of thyroid nodules in adults: the EU-TIRADS. Eur Thyroid J 2017;6(5):225-237.', '10.1159/000478927')"
LANG = "R('Lang R.M. et al. Recommendations for cardiac chamber quantification by echocardiography in adults: an update from the ASE and the EACVI. J Am Soc Echocardiogr 2015;28(1):1-39.e14.', '10.1016/j.echo.2014.10.003')"
NAGUEH = "R('Nagueh S.F. et al. Recommendations for the evaluation of left ventricular diastolic function by echocardiography: an update from the ASE and the EACVI. J Am Soc Echocardiogr 2016;29(4):277-314.', '10.1016/j.echo.2016.01.011')"
ICCR = "R('International Collaboration on Cancer Reporting (ICCR). Datasets per il referto anatomopatologico dei tumori.', url='https://www.iccr-cancer.org/datasets/')"

def v(id_, tit, cosa, refs):
    q = lambda x: x.replace("'", "\\'")
    return f"  ('{id_}', '{q(tit)}', '{q(cosa)}',\n   [{', '.join(refs)}]),\n"
GR = ("('refertazione', 'Refertazione: struttura del referto e modelli', 'I modelli di referto (📋 Modello di referto, 📝 Referto) seguono le linee guida internazionali e della SIRM: "
      "quesito, tecnica, mezzo di contrasto, classe di dose per gli esami con radiazioni ionizzanti, confronto, reperti, conclusioni che rispondono al quesito, raccomandazioni e comunicazioni. "
      "Le categorie (RADS, stadi, punteggi) usano il lessico delle linee guida citate.', [\n")
GR += v('referto-struttura', 'Struttura del referto e referto strutturato', 'Contenuto e ordine del referto, linguaggio chiaro e standardizzato, conclusioni che rispondono al quesito; modelli strutturati internazionali.', [ESR11, ESR18, ESR23, ACR20, KAHN, RADREP])
GR += v('referto-sirm', 'SIRM: atto medico radiologico e modelli strutturati', "Il referto come parte dell'atto medico radiologico; modelli strutturati condivisi dalla SIRM con metodo Delphi (TC oncologica SIRM-AIOM, mammografia, stadiazione del tumore del polmone, politrauma).", [SIRMATTO, SIRMAIOM, SIRMMX, SIRMPOLM, POLITR])
GR += v('referto-dose', 'Classe di dose nel referto', "Negli esami con radiazioni ionizzanti il referto riporta la classe di dose (da I a IV) dell'esame, ad esempio «Classe di dose secondo l'art. 161 del D.Lgs. 101/2020: II»; in medicina nucleare anche radiofarmaco e attività somministrata (MBq).", [DLGS, DOSEDOC, ACCORDO])
GR += v('referto-urgenti', 'Reperti urgenti e inattesi', 'Comunicazione diretta e documentata dei reperti critici o inattesi al medico richiedente (sezione «Raccomandazioni e comunicazioni»).', [URG, ACR20])
MOD = [
 ('tc-torace', 'TC torace', 'Lessico, noduli (Fleischner 2017 per i noduli incidentali, Lung-RADS nello screening), stadiazione strutturata del tumore del polmone, risposta RECIST.', [GLOSS, FLEIS, LUNGRADS, SIRMPOLM, RECISTR]),
 ('tc-addome', 'TC addome e pelvi', 'LI-RADS nei pazienti a rischio di HCC, Bosniak per le cisti renali, reperti incidentali surrenalici e renali, risposta RECIST.', [LIRADS, BOSN, SURR, RENEINC, RECISTR]),
 ('tc-oncologica', 'TC oncologica (SIRM-AIOM)', "Modello SIRM-AIOM per stadiazione, valutazione della terapia e follow-up: tumore primitivo, linfonodi, metastasi per organo, peritoneo (PCI), complicanze, reperti incidentali, conclusioni; misure confrontate con l'esame precedente (RECIST 1.1).", [SIRMAIOM, RECISTR]),
 ('tc-encefalo', 'TC encefalo', "ASPECTS nell'ischemia acuta del circolo anteriore.", [ASPECTS, ESR11]),
 ('rm-encefalo', 'RM encefalo', 'Lesioni della sostanza bianca (Fazekas) e protocollo e referto nella sclerosi multipla (MAGNIMS-CMSC-NAIMS 2021).', [FAZ, MAGNIMS]),
 ('rm-prostata', 'RM prostata', 'PI-RADS v2.1: qualità, settori, categorie per lesione.', [PIRADS]),
 ('rm-pelvi', 'RM pelvi femminile', 'Stadiazione FIGO 2018 del carcinoma della cervice e linee guida ESUR; O-RADS MRI per le masse annessiali.', [FIGO, ESUR, ORADS]),
 ('mammografia', 'Mammografia', 'Lessico, composizione e categorie BI-RADS con la gestione; modello strutturato SIRM della mammografia.', [BIRADS, SIRMMX]),
 ('rx-torace', 'RX torace', 'Lessico della radiologia toracica.', [GLOSS, ESR11]),
 ('pet-fdg', 'PET-TC FDG', 'Procedura e referto (EANM), Deauville e Lugano nei linfomi, PERCIST nei tumori solidi.', [EANM, LUGANO, PERCIST]),
 ('eco-addome', 'Ecografia addome', "US LI-RADS nella sorveglianza dell'HCC.", [USLIRADS, ESR11]),
 ('rx-msk', 'RX muscolo-scheletrico', 'Classificazione AO/OTA delle fratture.', [AOOTA]),
 ('rm-msk', 'RM muscolo-scheletrica', 'Struttura generale del referto.', [ESR11, RADREP]),
 ('tc-rachide', 'TC rachide', 'Nomenclatura dei dischi (NASS-ASSR-ASNR 2.0); rachide nel politrauma (modello SIRM).', [FARDON, POLITR]),
 ('rm-addome', 'RM addome', 'LI-RADS, Bosniak, reperti incidentali surrenalici.', [LIRADS, BOSN, SURR]),
 ('rm-mammella', 'RM mammella', 'BI-RADS RM (tessuto fibroghiandolare, enhancement di fondo, cinetica) e linee guida EUSOBI.', [BIRADS, EUSOBI]),
 ('rm-cuore', 'RM cardiaca', 'Linee guida SCMR per il referto, modello a 17 segmenti, criteri di Lake Louise 2018.', [SCMR, CERQ, LLC]),
 ('eco-collo', 'Ecografia del collo', 'ACR TI-RADS ed EU-TIRADS: punteggio dei noduli e soglie per agoaspirato.', [TIRADS, EUTIRADS]),
 ('ecocardio', 'Ecocardiogramma', 'Quantificazione delle camere e funzione diastolica (ASE/EACVI).', [LANG, NAGUEH]),
 ('anatomia-patologica', 'Anatomia patologica', 'Dataset ICCR: elementi obbligatori e raccomandati del referto anatomopatologico.', [ICCR]),
 ('rm-generica', 'Schema generico', 'Struttura generale del referto (ESR, ACR).', [ESR11, ACR20]),
]
for mid, tit, cosa, refs in MOD:
    GR += v('modello-' + mid, 'Modello: ' + tit, cosa, refs)
GR += " ]),\n"
i = G.index("]\ne = html.escape")
G = G[:i] + GR + G[i:]
open(os.path.join(QUI, 'genera_riferimenti.py'), 'w').write(G)

E = open(os.path.join(QUI, 'en.py')).read()
assert "'refertazione'" not in E
add_g = " 'refertazione': ('Reporting: report structure and templates', 'The report templates (📋 Report template, 📝 Report) follow international and SIRM guidelines: clinical question, technique, contrast agent, dose class for exams with ionising radiation, comparison, findings, conclusions that answer the clinical question, recommendations and communication. Categories (RADS, stages, scores) use the lexicon of the cited guidelines.'),\n"
E = E.replace("GRUPPI_EN = {\n", "GRUPPI_EN = {\n" + add_g, 1)
TIT_EN = {
 'tc-torace': ('Chest CT', 'Lexicon, nodules (Fleischner 2017 for incidental nodules, Lung-RADS in screening), structured lung cancer staging, RECIST response.'),
 'tc-addome': ('Abdomen and pelvis CT', 'LI-RADS in patients at risk of HCC, Bosniak for renal cysts, incidental adrenal and renal findings, RECIST response.'),
 'tc-oncologica': ('Oncologic CT (SIRM-AIOM)', 'SIRM-AIOM template for staging, treatment evaluation and follow-up: primary tumour, nodes, metastases by organ, peritoneum (PCI), complications, incidental findings, conclusions; measurements compared with the previous exam (RECIST 1.1).'),
 'tc-encefalo': ('Head CT', 'ASPECTS in acute anterior circulation ischaemia.'),
 'rm-encefalo': ('Brain MRI', 'White matter lesions (Fazekas) and MRI protocol and reporting in multiple sclerosis (MAGNIMS-CMSC-NAIMS 2021).'),
 'rm-prostata': ('Prostate MRI', 'PI-RADS v2.1: quality, sectors, per-lesion categories.'),
 'rm-pelvi': ('Female pelvis MRI', 'FIGO 2018 staging of cervical cancer and ESUR guidelines; O-RADS MRI for adnexal masses.'),
 'mammografia': ('Mammography', 'BI-RADS lexicon, composition and categories with management; SIRM structured mammography template.'),
 'rx-torace': ('Chest X-ray', 'Lexicon of thoracic imaging.'),
 'pet-fdg': ('FDG PET-CT', 'Procedure and reporting (EANM), Deauville and Lugano in lymphoma, PERCIST in solid tumours.'),
 'eco-addome': ('Abdominal ultrasound', 'US LI-RADS for HCC surveillance.'),
 'rx-msk': ('MSK X-ray', 'AO/OTA fracture classification.'),
 'rm-msk': ('MSK MRI', 'General report structure.'),
 'tc-rachide': ('Spine CT', 'Disc nomenclature (NASS-ASSR-ASNR 2.0); spine in polytrauma (SIRM template).'),
 'rm-addome': ('Abdominal MRI', 'LI-RADS, Bosniak, incidental adrenal findings.'),
 'rm-mammella': ('Breast MRI', 'BI-RADS MRI (fibroglandular tissue, background enhancement, kinetics) and EUSOBI guidelines.'),
 'rm-cuore': ('Cardiac MRI', 'SCMR reporting guidelines, 17-segment model, Lake Louise 2018 criteria.'),
 'eco-collo': ('Neck ultrasound', 'ACR TI-RADS and EU-TIRADS: nodule scoring and FNA thresholds.'),
 'ecocardio': ('Echocardiogram', 'Chamber quantification and diastolic function (ASE/EACVI).'),
 'anatomia-patologica': ('Pathology', 'ICCR datasets: required and recommended elements of the pathology report.'),
 'rm-generica': ('Generic template', 'General report structure (ESR, ACR).'),
}
add_v = (" 'referto-struttura': ('Report structure and structured reporting', 'Content and order of the report, clear and standardised language, conclusions that answer the clinical question; international structured templates.'),\n"
         " 'referto-sirm': ('SIRM: the radiological medical act and structured templates', 'The report as part of the radiological medical act; structured templates shared by SIRM through Delphi consensus (SIRM-AIOM oncologic CT, mammography, lung cancer staging, polytrauma).'),\n"
         " 'referto-dose': ('Dose class in the report (Italy)', 'For exams with ionising radiation the Italian report states the dose class (I to IV) of the exam, e.g. «Dose class according to art. 161 of Legislative Decree 101/2020: II»; in nuclear medicine also the radiopharmaceutical and administered activity (MBq).'),\n"
         " 'referto-urgenti': ('Urgent and unexpected findings', 'Direct, documented communication of critical or unexpected findings to the referring physician (the «Recommendations and communication» section).'),\n")
for k, (t, c) in TIT_EN.items():
    add_v += f" 'modello-{k}': ({'Template: ' + t!r}, {c!r}),\n"
E = E.replace("VOCI_EN = {\n", "VOCI_EN = {\n" + add_v, 1)
open(os.path.join(QUI, 'en.py'), 'w').write(E)
print('ok')
E = open(os.path.join(QUI, 'en.py')).read()
nuove = [("(revisione 2020, Resolution 37)", "(revised 2020, Resolution 37)"),
 ("RadReport: modelli di referto strutturato (RSNA ed ESR, standard IHE MRRT).", "RadReport: structured report templates (RSNA and ESR, IHE MRRT standard)."),
 (" Pubblicato anche nel Sistema Nazionale Linee Guida dell'ISS.", " Also published in the Italian National Guidelines System (ISS)."),
 ("Atto medico radiologico. Documento societario approvato dal Consiglio direttivo il 16 dicembre 2024.", "Atto medico radiologico (the radiological medical act). Society document approved by the Board on 16 December 2024."),
 ("Decreto Legislativo 31 luglio 2020, n. 101 (attuazione della direttiva 2013/59/Euratom), art. 161, commi 5-6: informazione relativa all'esposizione nel referto.", "Italian Legislative Decree 31 July 2020, no. 101 (implementing Directive 2013/59/Euratom), art. 161, paragraphs 5-6: exposure information in the report."),
 ("Raccomandazioni intersocietarie per la comunicazione della classe di dose (D.Lgs. 101/2020, art. 161 c. 5-6), 2020.", "Inter-society recommendations on communicating the dose class (Legislative Decree 101/2020, art. 161 par. 5-6), 2020."),
 ("Conferenza Stato-Regioni. Linee guida per la diagnostica per immagini, accordo del 28 ottobre 2004 (atto rep. n. 2113), G.U. n. 100 del 2 maggio 2005, S.O.", "Italian State-Regions Conference. Guidelines for diagnostic imaging, agreement of 28 October 2004 (rep. no. 2113), Official Gazette no. 100 of 2 May 2005, suppl."),
 (" Datasets per il referto anatomopatologico dei tumori.", " Datasets for cancer pathology reporting.")]
i = E.index("RIF_EN = [") + len("RIF_EN = [")
E = E[:i] + ''.join(f"({a!r}, {b!r}), " for a, b in nuove) + E[i:]
open(os.path.join(QUI, 'en.py'), 'w').write(E)
print('en ok')
