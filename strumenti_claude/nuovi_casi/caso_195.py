# caso_195.py (5/12/2026): bozza per la lacuna «Ematuria» (2° anno), da TCIA TCGA-BLCA (CC BY 3.0), paziente TCGA-FD-A3B7:
# uomo di 66 anni, uro-TC in tre fasi (senza mdc, venosa, tardiva escretoria); GDC: carcinoma uroteliale (transitional cell
# carcinoma) di alto grado, pT3a N0, parete laterale della vescica. DICOM originali anonimizzati con anonimizza.py.
# NON rivisto dal medico: visibile False.
import json, os, sys
C = sys.argv[1]
o = lambda t, c, tipo, sez, nota: {'testo': t, 'corretta': c, 'tipo': tipo, 'sezione': sez, 'nota': nota}
s = json.load(open(f'{C}/serie.json'))
for x, d in zip(s, ['Uro-TC - fase senza mezzo di contrasto', 'Uro-TC - fase venosa (addome e pelvi)', 'Uro-TC - fase tardiva escretoria']): x['descrizione'] = d
json.dump(s, open(f'{C}/serie.json', 'w'), ensure_ascii=False, indent=1)
caso = {
 'id': os.path.basename(C), 'visibile': False,
 'titolo': 'Sangue nelle urine in un uomo di 66 anni',
 'titolo_interno': "Ispessimento parietale vescicale irregolare con impregnazione, nella parete anteriore e laterale: carcinoma uroteliale della vescica (GDC: alto grado, pT3a N0) (TCIA TCGA-BLCA TCGA-FD-A3B7) — DA CONFERMARE",
 'distretto': 'Vescica', 'modalita': 'TC', 'difficolta': 'Intermedio',
 'quesito': 'macroematuria senza dolore: causa? (reni, vie escretrici, vescica)',
 'anamnesi': "Uomo di 66 anni. Scenario didattico: da qualche settimana urine rosse senza dolore, ex fumatore. Si esegue una uro-TC in tre fasi: senza mezzo di contrasto, venosa e tardiva escretoria.",
 'domanda': "Valuta reni, vie escretrici e vescica nelle tre fasi: dove è la causa del sanguinamento?",
 'sezioni': [{'nome': 'Reperti', 'domanda': 'Che cosa vedi nella vescica?'}, {'nome': 'Conclusioni', 'domanda': 'Qual è la conclusione più adatta?', 'singola': True}],
 'opzioni': [
  o("Ispessimento irregolare e localizzato della parete della vescica, che si impregna in fase venosa", True, 'secondario', 0,
    "Fase venosa, immagini ~55-70: la parete anteriore e laterale è spessa e irregolare, con impregnazione. Una parete ispessita in modo uniforme fa pensare invece a una vescica da sforzo (ostacolo prostatico) o a una cistite."),
  o("In fase tardiva, quando il mezzo di contrasto arriva in vescica, la lesione resta come un difetto di riempimento", True, 'secondario', 0,
    "Nella fase escretoria l'urina opacizzata si raccoglie in basso (il paziente è supino): i difetti di riempimento della parete posteriore si vedono meglio, quelli anteriori meno. Per questo si guardano tutte le fasi."),
  o("Calcolo nella vescica", False, 'distrattore', 0, "Nella fase senza mezzo di contrasto non c'è un calcolo nella zona dell'ispessimento: un calcolo sarebbe molto denso già prima del contrasto e si sposterebbe con il decubito."),
  o("Vescica normale, a pareti sottili e regolari", False, 'distrattore', 0, "La parete anteriore e laterale non è sottile né regolare."),
  o("Neoplasia della vescica (carcinoma uroteliale) con ispessimento parietale: serve la cistoscopia con biopsia (TURB); valuta il grasso intorno, i linfonodi e le alte vie escretrici", True, 'principale', 1,
    "La TC non distingue bene gli strati della parete: lo stadio locale si definisce con la resezione transuretrale e con la RM (VI-RADS). L'uro-TC serve a cercare altri tumori uroteliali nelle alte vie (pelvi renali, ureteri) e a stadiare."),
  o("Cistite: basta la terapia antibiotica", False, 'distrattore', 1, "Ematuria senza dolore in un ex fumatore di 66 anni con parete ispessita in modo focale: va esclusa una neoplasia con la cistoscopia."),
  o("Ipertrofia prostatica con vescica da sforzo", False, 'distrattore', 1, "La vescica da sforzo ha la parete ispessita in modo diffuso, con trabecole e diverticoli; qui l'ispessimento è focale e irregolare."),
  o("Tumore del rene: l'ematuria viene dal rene", False, 'distrattore', 1, "L'uro-TC guarda anche i reni, ma la lesione evidente in questo esame è nella vescica."),
 ],
 'spiegazione': "Ematuria macroscopica senza dolore in un adulto oltre i 40 anni, specie se fumatore: va cercato un tumore delle vie urinarie. Gli esami sono la cistoscopia (vescica) e l'uro-TC (reni e alte vie). "
   "L'uro-TC ha tre fasi: senza mezzo di contrasto (calcoli, sangue), nefrografica o venosa (masse renali, parete della vescica) e tardiva escretoria (difetti di riempimento di calici, pelvi, ureteri e vescica). "
   "Il carcinoma uroteliale della vescica appare come un ispessimento focale o una massa della parete che si impregna. Nel referto: sede, dimensioni, segni di infiltrazione del grasso perivescicale, ostruzione degli ureteri (idronefrosi), linfonodi, altre lesioni nelle alte vie. "
   "Nota: immagini da una collezione pubblica (TCGA-BLCA); dalla collezione sono noti la diagnosi istologica e lo stadio, non la storia clinica (scenario didattico).",
 'regola': "Ematuria senza dolore in un adulto: cistoscopia per la vescica, uro-TC per reni e alte vie; ispessimento focale della parete = tumore fino a prova contraria.",
 'serie_iniziale': 1, 'riquadri': 2, 'disposizione': [1, 2],
 'vista': {'serie': 1, 'idx': 62, 'wc': 40, 'ww': 350, 'zoom': 1.8, 'panX': 0, 'panY': 0, 'segno': {'a': {'x': 200, 'y': 165}, 'b': {'x': 310, 'y': 240}}, 'nota': 'Parete della vescica ispessita e irregolare'},
 'comunicazione': {'livello': 'differita', 'accettabili': ['urgente'], 'destinatari': ['richiedente', 'urologo'], 'parole': ['vescica', 'neoplasia'],
   'motivo': "Un sospetto tumore della vescica va comunicato al richiedente e avviato all'urologo per la cistoscopia in tempi brevi."},
 'esito_clinico': {'tipo': 'istologia', 'testo': 'Carcinoma uroteliale (transitional cell carcinoma) di alto grado della parete laterale della vescica, pT3a N0 (stadio III), dai dati del NCI Genomic Data Commons.'},
 'fonte': {'archivio': 'The Cancer Imaging Archive (TCIA)', 'collezione': 'TCGA-BLCA', 'soggetto': 'TCGA-FD-A3B7', 'doi': '10.7937/K9/TCIA.2016.8LNG8XDR',
   'licenza': 'CC BY 3.0', 'licenza_url': 'https://creativecommons.org/licenses/by/3.0/', 'url': 'https://doi.org/10.7937/K9/TCIA.2016.8LNG8XDR',
   'citazione': 'Kirk S., Lee Y., Lucchesi F. R. et al. (2016). Radiology Data from The Cancer Genome Atlas Urothelial Bladder Carcinoma [TCGA-BLCA] collection. The Cancer Imaging Archive. doi:10.7937/K9/TCIA.2016.8LNG8XDR. «The results here are in whole or part based upon data generated by the TCGA Research Network: http://cancergenome.nih.gov/.»'},
 'nota_docente': "Da controllare dal docente: caso creato da Claude il 5/12/2026 per la lacuna del Programma «Ematuria», da TCIA TCGA-BLCA (CC BY 3.0), paziente TCGA-FD-A3B7 (uomo di 66 anni; GDC: transitional cell carcinoma di alto grado, pT3a N0, parete laterale della vescica). "
   "Uro-TC in tre fasi (senza mdc 156 immagini, venosa 79, tardiva 156). Reperto visto da Claude: ispessimento irregolare con impregnazione della parete anteriore e anterolaterale della vescica (fase venosa, immagini ~55-70, z da -385 a -355). "
   "Da confermare: sede esatta (la collezione dice parete laterale), estensione al grasso perivescicale (pT3a), reni e alte vie (idronefrosi?), linfonodi; non si sa se la TC è stata fatta prima o dopo la resezione transuretrale. La storia clinica è inventata (scenario didattico).",
}
json.dump(caso, open(f'{C}/caso.json', 'w'), ensure_ascii=False, indent=1)
print('ok', caso['id'])
