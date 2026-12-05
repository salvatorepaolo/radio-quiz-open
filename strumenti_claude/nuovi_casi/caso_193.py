# caso_193.py (5/12/2026): bozza per la lacuna «Deficit neurologico improvviso» (2° anno), dal dataset ISLES 2022
# (Zenodo 10.5281/zenodo.7153326, CC BY 4.0), sub-strokecase0033: donna di 40 anni (JSON della collezione), RM 3 T.
# DWI, ADC (valori veri in 10^-6 mm²/s) e FLAIR convertite da NIfTI con nifti2dcm.py; stesso studio e frame of reference.
# Le immagini della collezione sono già senza teca cranica (skull stripping). NON rivisto dal medico: visibile False.
import json, os, sys
C = sys.argv[1]   # cartella del caso (con serie/ già pronta)
o = lambda t, c, tipo, sez, nota: {'testo': t, 'corretta': c, 'tipo': tipo, 'sezione': sez, 'nota': nota}
serie = []
for n, (cart, descr) in enumerate([('0001_DWI', 'RM encefalo - diffusione DWI b1000 (convertita da NIfTI)'), ('0002_ADC', 'RM encefalo - mappa ADC in 10^-6 mm²/s (convertita da NIfTI)'),
                                   ('0003_FLAIR', 'RM encefalo - FLAIR 3D, ricostruzione assiale 2,8 mm (convertita da NIfTI)')], 1):
    files = json.load(open(f'{C}/serie/{cart}/_files.json')); os.remove(f'{C}/serie/{cart}/_files.json')
    serie.append({'descrizione': descr, 'numero': n, 'eta': 40, 'files': files})
json.dump(serie, open(f'{C}/serie.json', 'w'), ensure_ascii=False, indent=1)
caso = {
 'id': os.path.basename(C), 'visibile': False,
 'titolo': 'Disturbo del linguaggio e debolezza della mano destra al risveglio',
 'titolo_interno': "Infarto ischemico acuto multifocale corticale-sottocorticale nel territorio dell'arteria cerebrale media sinistra (temporale e insulare), DWI positiva con ADC ridotto e FLAIR già positiva (ISLES 2022 sub-strokecase0033) — DA CONFERMARE",
 'distretto': 'Encefalo', 'modalita': 'RM', 'difficolta': 'Intermedio',
 'quesito': 'deficit neurologico acuto con esordio non noto: ictus ischemico? tempo dall\'esordio?',
 'anamnesi': "Donna di 40 anni. Scenario didattico: al risveglio fatica a trovare le parole e ha la mano destra debole; la sera prima stava bene, l'ora di inizio non è nota. TC senza mezzo di contrasto già eseguita: niente emorragia. Si esegue una RM dell'encefalo con diffusione e FLAIR.",
 'domanda': "Guarda diffusione, mappa ADC e FLAIR insieme: dove è la lesione, che cosa è, e da quanto tempo?",
 'sezioni': [{'nome': 'Reperti', 'domanda': 'Che cosa vedi?'}, {'nome': 'Conclusioni', 'domanda': 'Qual è la conclusione più adatta?', 'singola': True}],
 'opzioni': [
  o("Aree iperintense in diffusione (DWI) nella corteccia e sotto la corteccia del lobo temporale sinistro e dell'insula, con piccoli focolai corticali frontali e parietali a sinistra", True, 'secondario', 0,
    "Immagini DWI ~30-55: la lesione segue la corteccia nel territorio dell'arteria cerebrale media sinistra; più focolai separati fanno pensare a un'origine embolica."),
  o("Nelle stesse aree la mappa ADC è scura (valori bassi): la diffusione è davvero ridotta", True, 'secondario', 0,
    "Misura l'ADC con una ROI: nell'infarto acuto è più basso del tessuto sano (circa 400-600 contro 700-900 × 10⁻⁶ mm²/s). Una DWI chiara con ADC normale o alto è «effetto T2» (T2 shine-through), non restrizione."),
  o("La FLAIR mostra già un segnale aumentato nella stessa area", True, 'secondario', 0,
    "Immagini FLAIR ~38-45: il segnale è aumentato, anche se meno evidente che in diffusione. La FLAIR diventa positiva dopo alcune ore: se la DWI è positiva e la FLAIR ancora normale (mismatch DWI-FLAIR) l'esordio è probabilmente entro 4,5 ore."),
  o("Lesione con ADC alto ed edema intorno, come in un tumore o in un ascesso", False, 'distrattore', 0,
    "Qui l'ADC è basso e la lesione segue il territorio di un'arteria; l'edema vasogenico di un tumore ha ADC alto. (Nell'ascesso il pus ha ADC basso, ma al centro di una lesione ad anello.)"),
  o("Lesione nel territorio dell'arteria cerebrale posteriore destra (lobo occipitale destro)", False, 'distrattore', 0,
    "La lesione è a sinistra (a destra nell'immagine, per la convenzione radiologica) e nel territorio dell'arteria cerebrale media, non della posteriore."),
  o("Infarto ischemico acuto nel territorio dell'arteria cerebrale media sinistra; la FLAIR già positiva fa pensare a un esordio oltre 4,5 ore: avvisa subito il neurologo e valuta i vasi (angio-TC o angio-RM) per un'eventuale trombectomia", True, 'principale', 1,
    "Ictus al risveglio: la RM aiuta a stimare l'ora. Con la FLAIR già positiva la trombolisi endovenosa guidata dalla RM (studio WAKE-UP) di solito non è indicata; un'occlusione di un grosso vaso può essere trattata con la trombectomia anche oltre le 6 ore, se il tessuto da salvare è ancora molto (DAWN, DEFUSE 3)."),
  o("Encefalite erpetica del lobo temporale", False, 'distrattore', 1,
    "Anche l'encefalite può essere chiara in diffusione nel lobo temporale, ma interessa le strutture limbiche (ippocampo, insula, giro del cingolo), spesso dei due lati, con febbre e confusione. Qui il quadro è un territorio arterioso, con esordio improvviso e deficit focale."),
  o("Glioma di basso grado del lobo temporale sinistro", False, 'distrattore', 1, "Un glioma non ha una diffusione così ridotta e non segue un territorio arterioso con focolai corticali sparsi."),
  o("Infarto vecchio di settimane: nessuna urgenza", False, 'distrattore', 1,
    "Dopo circa 1-2 settimane l'ADC torna normale e poi aumenta (pseudo-normalizzazione); qui l'ADC è ancora basso, quindi l'infarto è acuto o subacuto recente."),
 ],
 'spiegazione': "Deficit neurologico improvviso: prima la TC senza mezzo di contrasto per escludere l'emorragia; poi i vasi (angio-TC) per cercare un'occlusione da trattare. La RM con diffusione è l'esame più sensibile per l'ischemia acuta: l'infarto è chiaro in DWI e scuro nella mappa ADC (diffusione ridotta per l'edema citotossico) già pochi minuti dopo l'esordio. "
   "La FLAIR diventa positiva più tardi: il «mismatch DWI-FLAIR» (DWI positiva, FLAIR normale) indica un esordio probabilmente entro 4,5 ore ed è usato negli ictus al risveglio per decidere la trombolisi (studio WAKE-UP). "
   "Nel referto: sede e territorio vascolare, estensione (ASPECTS sulla diffusione), segni di trasformazione emorragica, stato dei vasi. Più focolai corticali in un territorio fanno pensare a un'embolia (cuore, carotide). "
   "Nota: queste immagini vengono da una collezione pubblica di ricerca, già senza la teca cranica e convertite in DICOM; la storia clinica è uno scenario didattico (della paziente sono noti solo età e sesso).",
 'regola': "Ictus: DWI chiara + ADC scuro = ischemia acuta; FLAIR ancora normale = esordio probabilmente entro 4,5 ore. Avvisa subito lo stroke team.",
 'serie_iniziale': 0, 'riquadri': 3, 'disposizione': [0, 1, 2],
 'vista': {'serie': 0, 'idx': 38, 'zoom': 1.4, 'panX': 0, 'panY': 0, 'segno': {'a': {'x': 64, 'y': 41}, 'b': {'x': 89, 'y': 92}}, 'nota': "Area chiara in diffusione nel lobo temporale sinistro e nell'insula"},
 'comunicazione': {'livello': 'immediata', 'accettabili': ['urgente'], 'destinatari': ['richiedente', 'neurologo'], 'parole': ['ischemia', 'infarto', 'cerebrale media'],
   'motivo': "Un ictus ischemico acuto richiede la valutazione immediata dello stroke team per la trombolisi o la trombectomia."},
 'fonte': {'archivio': 'Zenodo', 'collezione': 'ISLES 2022 (Ischemic Stroke Lesion Segmentation Challenge 2022)', 'soggetto': 'sub-strokecase0033 (immagini convertite da NIfTI in DICOM: non sono DICOM originali)',
   'doi': '10.5281/zenodo.7153326', 'licenza': 'CC BY 4.0', 'licenza_url': 'https://creativecommons.org/licenses/by/4.0/', 'url': 'https://doi.org/10.5281/zenodo.7153326',
   'citazione': 'Hernandez Petzsche M.R., de la Rosa E., Hanning U. et al. (2022). ISLES 2022: A multi-center magnetic resonance imaging stroke lesion segmentation dataset. Scientific Data 9:762. doi:10.1038/s41597-022-01875-5. Dati: Zenodo, doi:10.5281/zenodo.7153326. Immagini convertite dal formato NIfTI in DICOM per il visualizzatore.'},
 'nota_docente': "Da controllare dal docente: caso creato da Claude il 5/12/2026 per la lacuna del Programma «Deficit neurologico improvviso», dal dataset ISLES 2022 (CC BY 4.0 sulla pagina Zenodo; l'articolo indica CC BY-SA 4.0: in ogni caso licenza aperta), soggetto sub-strokecase0033 (donna di 40 anni, Philips Achieva 3 T secondo il JSON della collezione). "
   "Lesione segmentata dalla collezione: circa 45 cm³, corticale-sottocorticale temporale e insulare sinistra con focolai frontali e parietali (immagini DWI 28-56). Da confermare: territorio (ACM sinistra), aspetto embolico, entità della positività FLAIR (lieve) e quindi la conclusione «oltre 4,5 ore»; ADC nella lesione da misurare. "
   "La storia clinica è inventata (scenario didattico): la collezione non la fornisce. Immagini già senza teca cranica.",
}
json.dump(caso, open(f'{C}/caso.json', 'w'), ensure_ascii=False, indent=1)
print('ok', caso['id'], [len(s['files']) for s in serie])
