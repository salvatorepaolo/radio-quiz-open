# isles2caso.py (11/12/2026): casi del quiz da ISLES 2018 (Ischemic Stroke Lesion Segmentation 2018, perfusione TC).
# Dati: Zenodo 10.5281/zenodo.17736412 (ripubblicazione degli organizzatori, CC BY 4.0); ogni cartella SMIR porta la
# Open Database License 1.0 (contenuti: Database Contents License 1.0). Coorte: Cereda et al. 2016; Hakim et al. 2021.
# DICOM NUOVI scritti da zero dai NIfTI: solo pixel e geometria, UID nuovi, nessun dato del paziente (i NIfTI non ne hanno).
# Tempo = indice del volume × 1 s (risoluzione dichiarata dalla collezione, circa 1 s), da AcquisitionTime 00:00:00.
# ATTENZIONE: l'affine dei NIfTI è l'identità, quindi il lato destro/sinistro NON è documentato. I DICOM sono scritti come se
# l'indice x crescesse verso la sinistra del paziente (come le righe DICOM); i casi lo dicono e non chiedono il lato.
# Uso: python isles2caso.py <cartella TRAINING> <cartella casi-free> <cartella lingua/casi>
import sys, os, glob, json, numpy as np, nibabel as nib, pydicom
from pydicom.dataset import FileDataset, FileMetaDataset
from pydicom.uid import generate_uid, ExplicitVRLittleEndian
from scipy.ndimage import binary_dilation
R, CASI, LING = sys.argv[1:4]
DT = 1.0
CIT = ("Hakim A. et al. Predicting infarct core from computed tomography perfusion in acute ischemia with machine learning: lessons from the "
       "ISLES challenge. Stroke 2021;52:2328-2337. Cereda C.W. et al. A benchmarking tool to evaluate computer tomography perfusion infarct "
       "core predictions against a DWI standard. J Cereb Blood Flow Metab 2016;36:1780-1789. Dati: Zenodo, doi:10.5281/zenodo.17736412 "
       "(CC BY 4.0; Open Database License 1.0). Immagini riscritte in nuovi DICOM per il visualizzatore, senza dati del paziente.")
def nii(c, mod): return nib.load(glob.glob(f'{R}/{c}/SMIR.Brain.XX.O.{mod}.*/*.nii')[0])
def scrivi(C, cart, nome, pix, slope, inter, descr, numero, serie_uid, n, k, sec, derivata, wc, ww, sp, dz, studio, fr, H, W, caso, sorg):
    os.makedirs(f'{C}/serie/{cart}', exist_ok=True)
    fm = FileMetaDataset(); fm.MediaStorageSOPClassUID = '1.2.840.10008.5.1.4.1.1.2'; fm.MediaStorageSOPInstanceUID = generate_uid(); fm.TransferSyntaxUID = ExplicitVRLittleEndian
    ds = FileDataset(None, {}, file_meta=fm, preamble=b'\0' * 128)
    ds.SOPClassUID = fm.MediaStorageSOPClassUID; ds.SOPInstanceUID = fm.MediaStorageSOPInstanceUID
    ds.StudyInstanceUID = studio; ds.SeriesInstanceUID = serie_uid; ds.FrameOfReferenceUID = fr
    ds.Modality = 'CT'; ds.PatientName = 'ANONIMO'; ds.PatientID = caso; ds.PatientIdentityRemoved = 'YES'; ds.StudyDescription = 'TC encefalo'; ds.SeriesDescription = descr[:64]
    ds.SeriesNumber = numero; ds.InstanceNumber = n
    ds.ImageType = ['DERIVED', 'SECONDARY', 'AXIAL'] if derivata else ['DERIVED', 'PRIMARY', 'AXIAL']
    ds.DerivationDescription = f'ISLES 2018 {sorg} (Zenodo 10.5281/zenodo.17736412, CC BY 4.0 / ODbL 1.0): pixel riscritti da radio-quiz.it; lato destro/sinistro non documentato'
    # x dell'immagine → sinistra del paziente (+x LPS), righe dall'anteriore al posteriore (+y LPS), strati dal basso in alto
    ds.ImagePositionPatient = [-(W / 2) * sp[0], -(H / 2) * sp[1], float(k * dz)]; ds.ImageOrientationPatient = [1, 0, 0, 0, 1, 0]
    ds.PixelSpacing = [float(sp[1]), float(sp[0])]; ds.SliceThickness = float(dz); ds.SliceLocation = float(k * dz)
    if sec is not None:
        h, r = divmod(sec, 3600); m, s = divmod(r, 60); ds.AcquisitionTime = ds.ContentTime = f'{int(h):02d}{int(m):02d}{s:09.6f}'; ds.TemporalPositionIndex = int(sec / DT) + 1
    ds.Rows, ds.Columns = pix.shape; ds.SamplesPerPixel = 1; ds.PhotometricInterpretation = 'MONOCHROME2'
    ds.BitsAllocated = 16; ds.BitsStored = 16; ds.HighBit = 15; ds.PixelRepresentation = 0
    ds.RescaleSlope = slope; ds.RescaleIntercept = inter; ds.WindowCenter = wc; ds.WindowWidth = ww
    ds.PixelData = pix.astype(np.uint16).tobytes(); ds.is_little_endian = True; ds.is_implicit_VR = False
    ds.save_as(f'{C}/serie/{cart}/{nome}', enforce_file_format=True); return f'serie/{cart}/{nome}'
def img(a): return a[:, ::-1].T   # (x, y) RAS dei voxel → (righe dall'anteriore, colonne)
def converti(c, C, caso):
    p = nii(c, 'CT_4DPWI'); a = np.asarray(p.dataobj, np.float32); z = p.header.get_zooms(); X, Y, Z, T = a.shape
    f0 = a[..., 0]; utili = [k for k in range(Z) if ((f0[:, :, k] >= 10) & (f0[:, :, k] <= 70)).sum() > 2000]
    ks = list(range(utili[0], utili[-1] + 1)); studio, fr = generate_uid(), generate_uid(); sp, dz = (float(z[0]), float(z[1])), float(z[2])
    meta = {}; serie = []; su = generate_uid(); files = []; n = 0
    for t in range(T):
        for j, k in enumerate(reversed(ks)):   # come 211: per istante, strati dall'alto in basso
            n += 1; v = img(a[:, :, k, t])
            rel = scrivi(C, '0001_perfusione', f'img_{n:05d}.dcm', np.clip(np.round(v) + 1024, 0, 65535), 1, -1024, 'Perfusione TC sorgente (strati per ogni istante)', 1, su, n, k - ks[0], t * DT, False, 40, 80, sp, dz, studio, fr, Y, X, caso, c)
            files.append(rel); meta[rel] = ['CT', fr, 'assiale', (k - ks[0]) * dz]
    serie.append({'descrizione': f'Perfusione TC: immagini sorgente ({len(ks)} strati × {T} istanti, 1 al secondo)', 'numero': 1, 'files': files})
    mappe = [('CT', 1, -1024, 'TC senza contrasto (stessi strati della perfusione)', 40, 80, 1024),
             ('CT_CBF', 1, 0, 'Mappa CBF della collezione (unità del software, non dichiarate)', 300, 600, 0),
             ('CT_CBV', 1, 0, 'Mappa CBV della collezione (unità del software, non dichiarate)', 50, 100, 0),
             ('CT_MTT', 0.01, 0, 'Mappa MTT della collezione (s)', 10, 20, 0),
             ('CT_Tmax', 0.01, 0, 'Mappa Tmax della collezione (s)', 6, 12, 0)]
    for i, (m, sl, inter, nome, wc, ww, off) in enumerate(mappe, 2):
        b = np.asarray(nii(c, m).dataobj, np.float32); su = generate_uid(); files = []
        for n, k in enumerate(ks, 1):
            v = img(b[:, :, k]); v = np.round(v) + off if off else np.round(np.maximum(v, 0) / sl)
            rel = scrivi(C, f'{i:04d}_{m[3:] if m != "CT" else "TC"}', f'img_{n:05d}.dcm', np.clip(v, 0, 65535), sl, inter, nome, i, su, n, k - ks[0], None, m != 'CT', wc, ww, sp, dz, studio, fr, Y, X, caso, c)
            files.append(rel); meta[rel] = ['CT', fr, 'assiale', (k - ks[0]) * dz]
        serie.append({'descrizione': nome, 'numero': i, 'files': files})
    json.dump(serie, open(f'{C}/serie.json', 'w'), ensure_ascii=False, indent=1)
    json.dump({'v': 1, 'f': meta, 'ia': []}, open(f'{C}/serie-meta.json', 'w'))
    # numeri per le note: core dalla diffusione (OT), Tmax > 6 s e rCBF < 30% delle mappe della collezione, nel tessuto
    tes = np.zeros(f0.shape, bool)
    for k in range(Z): s = f0[:, :, k]; tes[:, :, k] = (s >= 10) & (s <= 70) & ~binary_dilation((s > 150) | (s < -20), np.ones((5, 5), bool))
    ot = np.asarray(nii(c, 'OT').dataobj) > 0; tm = np.asarray(nii(c, 'CT_Tmax').dataobj, np.float32); cbf = np.asarray(nii(c, 'CT_CBF').dataobj, np.float32)
    vox = z[0] * z[1] * z[2] / 1000; sano = np.median(cbf[tes & (tm < 4)])
    num = dict(strati=len(ks), mm=dz, istanti=T, core_dwi=ot.sum() * vox, tmax6=(tes & (tm > 6)).sum() * vox, tmax10=(tes & (tm > 10)).sum() * vox, rcbf30=(tes & (cbf < 0.3 * sano)).sum() * vox)
    return num

SEZ = [{'nome': 'Reperti', 'domanda': 'Che cosa vedi?'}, {'nome': 'Conclusioni', 'domanda': 'Qual è la conclusione più adatta?', 'singola': True}]
SEZ_EN = {'Reperti': 'Findings', 'Che cosa vedi?': 'What do you see?', 'Conclusioni': 'Conclusions', 'Qual è la conclusione più adatta?': 'What is the most appropriate conclusion?'}
DOMANDA = ("Usa lo strumento «Perfusione TC» (Pf) sulla serie sorgente e confronta con le mappe della collezione (CBF, CBV, Tmax): quanto è esteso il "
           "nucleo infartuale e quanto tessuto è ancora a rischio? Che cosa proponi?")
DOMANDA_EN = ("Use the «CT perfusion» tool (Pf) on the source series and compare with the collection maps (CBF, CBV, Tmax): how large is the infarct "
              "core and how much tissue is still at risk? What do you propose?")
LATO = ("La collezione non documenta l'orientamento destra/sinistra delle immagini: valuta l'emisfero colpito senza dare per certo il lato.")
LATO_EN = "The collection does not document the right/left orientation of the images: assess the affected hemisphere without taking the side for granted."
def ANAM(ora, num):
    return (f"Scenario didattico (la collezione non fornisce età, sesso, tempi né storia clinica; dice solo che si tratta di ictus ischemici acuti del "
            f"circolo anteriore): deficit neurologico acuto, {ora}. TC senza mezzo di contrasto senza emorragia. Perfusione TC: {num['strati']} strati "
            f"da {num['mm']:.0f} mm, un'immagine al secondo per {num['istanti']} secondi, già corretta per il movimento dalla collezione. " + LATO)
def ANAM_EN(ora, num):
    return (f"Teaching scenario (the collection gives no age, sex, timing or clinical history; it only states that these are acute anterior-circulation "
            f"ischaemic strokes): acute neurological deficit, {ora}. Non-contrast CT without haemorrhage. CT perfusion: {num['strati']} slices of "
            f"{num['mm']:.0f} mm, one image per second for {num['istanti']} seconds, already motion-corrected by the collection. " + LATO_EN)
COMUNICAZIONE = {'livello': 'immediata', 'accettabili': ['urgente'], 'destinatari': ['richiedente', 'neurologo'], 'parole': ['ischemia', 'perfusione', 'nucleo'],
                 'motivo': "Un'ischemia acuta richiede la valutazione immediata dello stroke team per decidere la terapia di riperfusione."}
MOTIVO_EN = 'Acute ischaemia requires immediate assessment by the stroke team to decide on reperfusion therapy.'
RIF = [{'tipo': 'l', 'testo': 'Albers G.W. et al. Thrombectomy for stroke at 6 to 16 hours with selection by perfusion imaging (DEFUSE 3). N Engl J Med 2018;378:708-718.', 'doi': '10.1056/NEJMoa1713973'},
       {'tipo': 'l', 'testo': 'Powers W.J. et al. Guidelines for the early management of patients with acute ischemic stroke: 2019 update. Stroke 2019;50:e344-e418.', 'doi': '10.1161/STR.0000000000000211'},
       {'tipo': 'l', 'testo': 'Lin L. et al. Whole-brain CT perfusion to quantify acute ischemic penumbra and core. Radiology 2016;279:876-887.', 'doi': '10.1148/radiol.2015150319'},
       {'tipo': 'l', 'testo': 'Cereda C.W. et al. A benchmarking tool to evaluate computer tomography perfusion infarct core predictions against a DWI standard. J Cereb Blood Flow Metab 2016;36:1780-1789.', 'doi': '10.1177/0271678X15610586'},
       {'tipo': 'l', 'testo': 'Hakim A. et al. Predicting infarct core from computed tomography perfusion in acute ischemia with machine learning: lessons from the ISLES challenge. Stroke 2021;52:2328-2337.', 'doi': '10.1161/STROKEAHA.120.030696'}]
RIF_GRANDI = [{'tipo': 'l', 'testo': 'Sarraj A. et al. Trial of endovascular thrombectomy for large ischemic strokes (SELECT2). N Engl J Med 2023;388:1259-1271.', 'doi': '10.1056/NEJMoa2214403'},
              {'tipo': 'l', 'testo': 'Huo X. et al. Trial of endovascular therapy for acute ischemic stroke with large infarct (ANGEL-ASPECT). N Engl J Med 2023;388:1272-1283.', 'doi': '10.1056/NEJMoa2213379'}]
RIF_EDEMA = [{'tipo': 'l', 'testo': 'Vahedi K. et al. Early decompressive surgery in malignant infarction of the middle cerebral artery: a pooled analysis of three randomised controlled trials. Lancet Neurol 2007;6:215-222.', 'doi': '10.1016/S1474-4422(07)70036-4'}]
SPIEG = ("La perfusione TC stima il nucleo infartuale (flusso molto ridotto: per esempio CBF < 30% del tessuto sano) e il tessuto ipoperfuso a rischio "
         "(Tmax > 6 s). Nei criteri DEFUSE 3 (6-16 ore) la trombectomia è indicata con nucleo < 70 mL, rapporto ipoperfuso/nucleo ≥ 1,8 e "
         "differenza ≥ 15 mL; gli studi del 2023 sui grandi infarti (SELECT2, ANGEL-ASPECT) hanno mostrato un beneficio anche con nuclei più "
         "estesi in pazienti selezionati. I valori assoluti delle mappe dipendono dal software: confronta i due emisferi e usa le soglie relative. "
         "In questo caso il riferimento del nucleo è la diffusione RM fatta entro 3 ore dalla TC (dato della collezione ISLES 2018).")
SPIEG_EN = ("CT perfusion estimates the infarct core (severely reduced flow: e.g. CBF < 30% of healthy tissue) and the hypoperfused tissue at risk "
            "(Tmax > 6 s). Under the DEFUSE 3 criteria (6-16 hours) thrombectomy is indicated with core < 70 mL, hypoperfused/core ratio ≥ 1.8 and "
            "difference ≥ 15 mL; the 2023 large-infarct trials (SELECT2, ANGEL-ASPECT) showed benefit with larger cores in selected patients. "
            "Absolute map values depend on the software: compare the two hemispheres and use relative thresholds. In this case the core reference "
            "is diffusion MRI performed within 3 hours of the CT (data from the ISLES 2018 collection).")
REGOLA = "Perfusione TC: nucleo = CBF < 30% del sano; tessuto a rischio = Tmax > 6 s. Nucleo < 70 mL con rapporto ≥ 1,8 = target mismatch (DEFUSE 3)."
REGOLA_EN = "CT perfusion: core = CBF < 30% of healthy tissue; tissue at risk = Tmax > 6 s. Core < 70 mL with ratio ≥ 1.8 = target mismatch (DEFUSE 3)."
def O(t, ok, tipo, sez, nota, te, ne): return ({'testo': t, 'corretta': ok, 'tipo': tipo, 'sezione': sez, 'nota': nota}, (te, ne))

def casi(n):
    """Testi dei tre casi; n = numeri calcolati per ognuno (dict per sorgente)."""
    a, b, c = n['case_88'], n['case_84'], n['case_93']
    return [
    dict(id='caso-tcia-245', src='case_88', paz='Train_57',
         titolo='Ictus acuto: perfusione TC (1)', titolo_en='Acute stroke: CT perfusion (1)',
         interno=f"Nucleo piccolo in sede profonda (circa {a['core_dwi']:.0f} mL in diffusione) con ampia area a Tmax > 6 s (circa {a['tmax6']:.0f} mL): target mismatch (ISLES 2018 Train_57)",
         interno_en=f"Small deep core (about {a['core_dwi']:.0f} mL on diffusion) with a large Tmax > 6 s area (about {a['tmax6']:.0f} mL): target mismatch (ISLES 2018 Train_57)",
         ora="al risveglio: ultima volta visto bene 9 ore fa", ora_en="on waking: last seen well 9 hours ago",
         quesito='ictus al risveglio: quanto tessuto è perso e quanto si può salvare?', quesito_en='wake-up stroke: how much tissue is lost and how much can be saved?',
         rif=RIF, opzioni=[
        O("Ampia area con Tmax allungato (> 6 s) nella parte laterale di un emisfero, nel territorio della cerebrale media", True, 'secondario', 0,
          f"Nelle mappe Tmax della collezione l'area > 6 s occupa gran parte del territorio della cerebrale media in più strati: circa {a['tmax6']:.0f} mL nel tessuto (circa {a['tmax10']:.0f} mL > 10 s).",
          "Large area of prolonged Tmax (> 6 s) in the lateral part of one hemisphere, in the middle cerebral artery territory",
          f"On the collection Tmax maps the > 6 s area covers most of the middle cerebral artery territory on several slices: about {a['tmax6']:.0f} mL of tissue (about {a['tmax10']:.0f} mL > 10 s)."),
        O("Nucleo con flusso molto ridotto piccolo e profondo (nuclei della base, insula)", True, 'secondario', 0,
          f"Il CBF sotto il 30% del lato sano riguarda un'area piccola in sede profonda: circa {a['rcbf30']:.0f} mL nelle mappe della collezione. Nella diffusione RM della collezione il nucleo è di circa {a['core_dwi']:.0f} mL.",
          "Small deep core with severely reduced flow (basal ganglia, insula)",
          f"CBF below 30% of the healthy side involves a small deep area: about {a['rcbf30']:.0f} mL on the collection maps. On the collection's diffusion MRI the core is about {a['core_dwi']:.0f} mL."),
        O("L'area ipoperfusa e il nucleo coincidono: non c'è tessuto a rischio", False, 'distrattore', 0,
          "L'area a Tmax > 6 s è molte volte più grande del nucleo: la differenza è tessuto ipoperfuso ancora vitale.",
          "The hypoperfused area and the core coincide: there is no tissue at risk",
          "The Tmax > 6 s area is many times larger than the core: the difference is hypoperfused but still viable tissue."),
        O("Perfusione normale e simmetrica", False, 'distrattore', 0, "Confronta i due emisferi nelle mappe Tmax e CBF dello stesso strato.",
          "Normal, symmetrical perfusion", "Compare the two hemispheres on the Tmax and CBF maps of the same slice."),
        O(f"Nucleo piccolo con ampio tessuto a rischio (rapporto ben oltre 1,8): profilo da «target mismatch» come nei criteri DEFUSE 3. Avvisa subito lo stroke team: candidato alla trombectomia se l'angio-TC conferma un'occlusione prossimale", True, 'principale', 1,
          f"Nucleo circa {a['core_dwi']:.0f}-{a['rcbf30']:.0f} mL (diffusione e mappe), Tmax > 6 s circa {a['tmax6']:.0f} mL: nucleo < 70 mL, rapporto > 1,8, differenza > 15 mL. Nello studio DEFUSE 3 questi pazienti, trattati tra 6 e 16 ore, hanno avuto un esito migliore con la trombectomia. La decisione richiede angio-TC, clinica e tempi.",
          "Small core with a large amount of tissue at risk (ratio well above 1.8): a «target mismatch» profile as in the DEFUSE 3 criteria. Alert the stroke team immediately: candidate for thrombectomy if CT angiography confirms a proximal occlusion",
          f"Core about {a['core_dwi']:.0f}-{a['rcbf30']:.0f} mL (diffusion and maps), Tmax > 6 s about {a['tmax6']:.0f} mL: core < 70 mL, ratio > 1.8, difference > 15 mL. In DEFUSE 3 these patients, treated between 6 and 16 hours, had better outcomes with thrombectomy. The decision requires CT angiography, clinical status and timing."),
        O("Oltre le 6 ore la trombectomia è esclusa in ogni caso", False, 'distrattore', 1,
          "Con la selezione per perfusione (DEFUSE 3, e DAWN con criteri clinici) la trombectomia è indicata fino a 16-24 ore nei pazienti adatti.",
          "Beyond 6 hours thrombectomy is excluded in all cases", "With perfusion-based selection (DEFUSE 3, and DAWN with clinical criteria) thrombectomy is indicated up to 16-24 hours in suitable patients."),
        O("Infarto esteso già completo: non c'è più tessuto da salvare", False, 'distrattore', 1, "Il nucleo è piccolo rispetto all'area ipoperfusa.",
          "Extensive infarct already complete: no tissue left to save", "The core is small compared with the hypoperfused area."),
        O("Esame non valutabile: ripetere la perfusione", False, 'distrattore', 1, "Curve e mappe sono coerenti in più strati; ripetere ritarderebbe la terapia.",
          "Non-diagnostic examination: repeat the perfusion", "Curves and maps are consistent on several slices; repeating would delay treatment."),
        ]),
    dict(id='caso-tcia-246', src='case_84', paz='Train_53',
         titolo='Ictus acuto: perfusione TC (2)', titolo_en='Acute stroke: CT perfusion (2)',
         interno=f"Nucleo esteso (circa {b['core_dwi']:.0f} mL in diffusione) con tessuto a rischio ancora ampio (Tmax > 6 s circa {b['tmax6']:.0f} mL): oltre i criteri DEFUSE 3, nell'ambito degli studi sui grandi infarti (ISLES 2018 Train_53)",
         interno_en=f"Large core (about {b['core_dwi']:.0f} mL on diffusion) with still extensive tissue at risk (Tmax > 6 s about {b['tmax6']:.0f} mL): beyond DEFUSE 3 criteria, within the scope of large-infarct trials (ISLES 2018 Train_53)",
         ora="esordio 5 ore fa", ora_en="onset 5 hours ago",
         quesito="ictus acuto: il nucleo è troppo esteso per la trombectomia?", quesito_en='acute stroke: is the core too large for thrombectomy?',
         rif=RIF + RIF_GRANDI, opzioni=[
        O("Area estesa con flusso molto ridotto (CBF < 30% del lato sano) nella parte anteriore e laterale di un emisfero", True, 'secondario', 0,
          f"Circa {b['rcbf30']:.0f} mL nelle mappe della collezione; nella diffusione RM della collezione il nucleo è di circa {b['core_dwi']:.0f} mL.",
          "Large area of severely reduced flow (CBF < 30% of the healthy side) in the anterior and lateral part of one hemisphere",
          f"About {b['rcbf30']:.0f} mL on the collection maps; on the collection's diffusion MRI the core is about {b['core_dwi']:.0f} mL."),
        O("Tmax > 6 s in un'area molto più grande del nucleo, quasi tutto l'emisfero", True, 'secondario', 0,
          f"Circa {b['tmax6']:.0f} mL nel tessuto: rapporto ipoperfuso/nucleo circa {b['tmax6'] / b['core_dwi']:.1f}.",
          "Tmax > 6 s in an area much larger than the core, almost the whole hemisphere", f"About {b['tmax6']:.0f} mL of tissue: hypoperfused/core ratio about {b['tmax6'] / b['core_dwi']:.1f}."),
        O("Nucleo piccolo, sotto i 30 mL", False, 'distrattore', 0, "Il nucleo è circa tre volte più grande: misura l'area con CBF < 30% in tutti gli strati.",
          "Small core, below 30 mL", "The core is about three times larger: measure the CBF < 30% area on all slices."),
        O("Perfusione normale e simmetrica", False, 'distrattore', 0, "Confronta i due emisferi nelle mappe Tmax e CBF dello stesso strato.",
          "Normal, symmetrical perfusion", "Compare the two hemispheres on the Tmax and CBF maps of the same slice."),
        O("Nucleo esteso (oltre 70 mL, fuori dai criteri DEFUSE 3) ma con ancora molto tessuto a rischio. Avvisa subito lo stroke team: gli studi sui grandi infarti (SELECT2, ANGEL-ASPECT) mostrano un beneficio della trombectomia anche con nuclei estesi in pazienti selezionati; servono angio-TC, clinica e tempi", True, 'principale', 1,
          "Il nucleo supera i 70 mL di DEFUSE 3, ma SELECT2 (nucleo ≥ 50 mL o ASPECTS 3-5) e ANGEL-ASPECT (ASPECTS 3-5 o nucleo 70-100 mL) hanno mostrato esiti funzionali migliori con la trombectomia, con più emorragie sintomatiche. La scelta è dello stroke team.",
          "Large core (over 70 mL, outside DEFUSE 3 criteria) but with still a lot of tissue at risk. Alert the stroke team immediately: the large-infarct trials (SELECT2, ANGEL-ASPECT) show benefit from thrombectomy even with large cores in selected patients; CT angiography, clinical status and timing are needed",
          "The core exceeds the 70 mL of DEFUSE 3, but SELECT2 (core ≥ 50 mL or ASPECTS 3-5) and ANGEL-ASPECT (ASPECTS 3-5 or core 70-100 mL) showed better functional outcomes with thrombectomy, with more symptomatic haemorrhages. The choice belongs to the stroke team."),
        O("Con un nucleo oltre 70 mL la trombectomia è sempre controindicata: solo terapia medica", False, 'distrattore', 1,
          "Era il limite di DEFUSE 3, ma gli studi del 2023 sui grandi infarti lo hanno superato nei pazienti selezionati.",
          "With a core over 70 mL thrombectomy is always contraindicated: medical therapy only", "This was the DEFUSE 3 limit, but the 2023 large-infarct trials went beyond it in selected patients."),
        O("Target mismatch classico con nucleo piccolo: stesso quadro del DEFUSE 3", False, 'distrattore', 1, "Il nucleo è oltre i 70 mL.",
          "Classic target mismatch with a small core: same picture as DEFUSE 3", "The core is over 70 mL."),
        O("Emorragia cerebrale", False, 'distrattore', 1, "L'emorragia si esclude con la TC senza contrasto (già fatta).",
          "Cerebral haemorrhage", "Haemorrhage is ruled out by non-contrast CT (already done)."),
        ]),
    dict(id='caso-tcia-247', src='case_93', paz='Train_62',
         titolo='Ictus acuto: perfusione TC (3)', titolo_en='Acute stroke: CT perfusion (3)',
         interno=f"Infarto esteso già costituito: ipodensità alla TC basale, nucleo molto grande (circa {c['core_dwi']:.0f} mL in diffusione) e poco tessuto a rischio in più (ISLES 2018 Train_62)",
         interno_en=f"Extensive established infarct: hypodensity on baseline CT, very large core (about {c['core_dwi']:.0f} mL on diffusion) and little additional tissue at risk (ISLES 2018 Train_62)",
         ora="esordio non noto: ultima volta visto bene 14 ore fa", ora_en="unknown onset: last seen well 14 hours ago",
         quesito='ictus acuto a esordio non noto: c’è ancora tessuto da salvare?', quesito_en='acute stroke of unknown onset: is there still tissue to save?',
         rif=RIF + RIF_GRANDI + RIF_EDEMA, opzioni=[
        O("Ipodensità estesa già visibile alla TC senza contrasto nel territorio della cerebrale media, con perdita della differenziazione tra sostanza grigia e bianca", True, 'secondario', 0,
          "Nella serie «TC senza contrasto» l'ipodensità è evidente negli strati alti: segno di infarto già costituito.",
          "Extensive hypodensity already visible on non-contrast CT in the middle cerebral artery territory, with loss of grey-white differentiation",
          "On the «non-contrast CT» series the hypodensity is evident on the upper slices: a sign of an established infarct."),
        O("CBF e CBV molto ridotti nella stessa area", True, 'secondario', 0,
          f"Nelle mappe della collezione CBF < 30% del sano per circa {c['rcbf30']:.0f} mL; nella diffusione RM della collezione il nucleo è di circa {c['core_dwi']:.0f} mL nella parte coperta dall'esame.",
          "Severely reduced CBF and CBV in the same area", f"On the collection maps CBF < 30% of healthy tissue for about {c['rcbf30']:.0f} mL; on the collection's diffusion MRI the core is about {c['core_dwi']:.0f} mL in the covered part."),
        O("Area a Tmax > 6 s molto più grande del nucleo", False, 'distrattore', 0,
          f"Tmax > 6 s circa {c['tmax6']:.0f} mL: simile al nucleo, quindi poco tessuto a rischio in più.",
          "Tmax > 6 s area much larger than the core", f"Tmax > 6 s about {c['tmax6']:.0f} mL: similar to the core, so little additional tissue at risk."),
        O("Perfusione normale e simmetrica", False, 'distrattore', 0, "Confronta i due emisferi nelle mappe e nella TC senza contrasto.",
          "Normal, symmetrical perfusion", "Compare the two hemispheres on the maps and on non-contrast CT."),
        O("Infarto esteso già costituito, senza un mismatch significativo: il beneficio della riperfusione è improbabile e il rischio di emorragia alto. Avvisa lo stroke team; sorveglianza dell'edema maligno, con valutazione neurochirurgica per la craniectomia decompressiva nei pazienti adatti", True, 'principale', 1,
          "Nucleo molto grande, ipodensità già visibile e poco tessuto a rischio in più. Nei grandi infarti della cerebrale media l'edema può dare erniazione nei primi giorni; la craniectomia decompressiva precoce riduce la mortalità nei pazienti selezionati (analisi di Vahedi 2007).",
          "Extensive established infarct without significant mismatch: benefit from reperfusion is unlikely and the haemorrhage risk high. Alert the stroke team; monitor for malignant oedema, with neurosurgical assessment for decompressive craniectomy in suitable patients",
          "Very large core, hypodensity already visible and little additional tissue at risk. In large middle cerebral artery infarcts oedema can cause herniation in the first days; early decompressive craniectomy reduces mortality in selected patients (Vahedi 2007 pooled analysis)."),
        O("Target mismatch: nucleo piccolo e ampia penombra, trombectomia indicata come nel DEFUSE 3", False, 'distrattore', 1, "Il nucleo è molto grande e l'area a rischio in più è piccola.",
          "Target mismatch: small core and large penumbra, thrombectomy indicated as in DEFUSE 3", "The core is very large and the additional area at risk is small."),
        O("Esame non valutabile: ripetere la perfusione", False, 'distrattore', 1, "Le mappe sono coerenti tra loro e con la TC senza contrasto.",
          "Non-diagnostic examination: repeat the perfusion", "The maps are consistent with each other and with non-contrast CT."),
        ]),
    ]

if __name__ == '__main__':
    import shutil
    num = {}
    ordine = [('case_88', 'caso-tcia-245'), ('case_84', 'caso-tcia-246'), ('case_93', 'caso-tcia-247')]
    for src, cid in ordine:
        C = f'{CASI}/{cid}'
        if os.path.exists(C): raise SystemExit(f'{cid} esiste già: scegli un altro numero')
    for src, cid in ordine:
        C = f'{CASI}/{cid}'; os.makedirs(C); num[src] = converti(src, C, cid); print(cid, src, {k: round(v, 1) for k, v in num[src].items()}, flush=True)
    ti_p = f'{LING}/_titoli.json'; ti = json.load(open(ti_p))
    for c in casi(num):
        nm = num[c['src']]
        caso = {'id': c['id'], 'visibile': False, 'titolo': c['titolo'], 'titolo_interno': c['interno'], 'distretto': 'Encefalo', 'modalita': 'TC', 'difficolta': 'Avanzato',
                'quesito': c['quesito'], 'anamnesi': ANAM(c['ora'], nm), 'domanda': DOMANDA, 'sezioni': SEZ, 'opzioni': [x[0] for x in c['opzioni']],
                'spiegazione': SPIEG, 'regola': REGOLA, 'serie_iniziale': 0, 'riquadri': 2, 'disposizione': [0, 5],
                'comunicazione': COMUNICAZIONE, 'riferimenti': c['rif'],
                'fonte': {'archivio': 'Zenodo', 'collezione': 'ISLES 2018 (perfusione TC, Ischemic Stroke Lesion Segmentation Challenge)',
                          'soggetto': f"{c['paz']}, {c['src']} del gruppo di addestramento (immagini riscritte in nuovi DICOM: non sono DICOM originali)",
                          'doi': '10.5281/zenodo.17736412', 'licenza': 'CC BY 4.0 (Zenodo); Open Database License 1.0 nelle cartelle SMIR',
                          'licenza_url': 'https://creativecommons.org/licenses/by/4.0/', 'url': 'https://doi.org/10.5281/zenodo.17736412', 'citazione': CIT},
                'nota_docente': (f"Da controllare dal docente: caso creato da Claude l'11/12/2026 da ISLES 2018 ({c['paz']}, {c['src']}). Storia clinica e tempi inventati "
                                 f"(scenario didattico). Il nucleo di riferimento è la maschera disegnata sulla diffusione RM fatta entro 3 ore dalla TC (collezione): "
                                 f"{nm['core_dwi']:.1f} mL. Mappe della collezione nel tessuto: Tmax > 6 s {nm['tmax6']:.1f} mL, > 10 s {nm['tmax10']:.1f} mL, "
                                 f"CBF < 30% del sano {nm['rcbf30']:.1f} mL. ATTENZIONE: l'affine dei NIfTI è l'identità, quindi il lato non è documentato; il caso "
                                 f"non chiede il lato. L'intervallo di 1 s tra gli istanti è quello dichiarato dalla collezione (non c'è l'ora per immagine). "
                                 f"Sedi (profonda, anteriore, territorio della cerebrale media) e ipodensità alla TC lette da Claude sulle immagini: da confermare.")}
        json.dump(caso, open(f'{CASI}/{c["id"]}/caso.json', 'w'), ensure_ascii=False, indent=1)
        EN = {c['titolo']: c['titolo_en'], c['interno']: c['interno_en'], c['quesito']: c['quesito_en'], caso['anamnesi']: ANAM_EN(c['ora_en'], nm), DOMANDA: DOMANDA_EN,
              SPIEG: SPIEG_EN, REGOLA: REGOLA_EN, COMUNICAZIONE['motivo']: MOTIVO_EN,
              caso['nota_docente']: (f"To be checked by the teacher: case created by Claude on 11/12/2026 from ISLES 2018 ({c['paz']}, {c['src']}). Clinical history and timing "
                                     f"invented (teaching scenario). The reference core is the mask drawn on diffusion MRI performed within 3 hours of the CT (collection): "
                                     f"{nm['core_dwi']:.1f} mL. Collection maps within tissue: Tmax > 6 s {nm['tmax6']:.1f} mL, > 10 s {nm['tmax10']:.1f} mL, "
                                     f"CBF < 30% of healthy {nm['rcbf30']:.1f} mL. WARNING: the NIfTI affine is the identity, so the side is not documented; the case does "
                                     f"not ask for the side. The 1 s interval between time points is the one stated by the collection (no per-image time). "
                                     f"Locations (deep, anterior, middle cerebral artery territory) and CT hypodensity read by Claude on the images: to be confirmed.")}
        for s in SEZ:
            for k in ('nome', 'domanda'): EN[s[k]] = SEZ_EN[s[k]]
        for opz, (te, ne) in c['opzioni']: EN[opz['testo']] = te; EN[opz['nota']] = ne
        json.dump(EN, open(f'{LING}/{c["id"]}.json', 'w'), ensure_ascii=False)
        ti[c['titolo']] = c['titolo_en']
    json.dump(ti, open(ti_p, 'w'), ensure_ascii=False)
    print('fatto')
