# rev_245_247.py (11/12/2026): revisione critica dei casi 245-247 (ISLES 2018) dopo la rilettura «da radiologo esperto».
# Correzioni principali: 247 non ha un'ipodensità netta alla TC basale (prima versione sbagliata); la serie «TC» di ISLES è
# la basale della perfusione (identica ai primi istanti), non una TC diagnostica; tempi degli scenari coerenti con i criteri
# citati; sede del nucleo del 245; rapporti CBF/CBV misurati; EXTEND per il 245 e Oppenheim 2000 per l'edema del 247.
# Aggiorna caso.json, serie.json e il file delle traduzioni (chiavi italiane cambiate → traduzioni spostate).
import json, sys
Q = sys.argv[1]   # cartella piattaforma-quiz
def apri(cid):
    return json.load(open(f'{Q}/casi-free/{cid}/caso.json')), json.load(open(f'{Q}/cloud/web/lingua/casi/{cid}.json'))
def salva(cid, c, en):
    json.dump(c, open(f'{Q}/casi-free/{cid}/caso.json', 'w'), ensure_ascii=False, indent=1)
    json.dump(en, open(f'{Q}/cloud/web/lingua/casi/{cid}.json', 'w'), ensure_ascii=False)
def cambia(en, vecchio, nuovo, nuovo_en):
    en.pop(vecchio, None); en[nuovo] = nuovo_en; return nuovo
def opz(c, inizio):
    o = [x for x in c['opzioni'] if x['testo'].startswith(inizio)]; assert len(o) == 1, inizio; return o[0]
TC_IT = 'TC basale della perfusione (prima del contrasto, bassa dose; stessi strati)'
EXTEND = {'tipo': 'l', 'testo': 'Ma H. et al. Thrombolysis guided by perfusion imaging up to 9 hours after onset of stroke (EXTEND). N Engl J Med 2019;380:1795-1803.', 'doi': '10.1056/NEJMoa1813046'}
OPP = {'tipo': 'l', 'testo': 'Oppenheim C. et al. Prediction of malignant middle cerebral artery infarction by diffusion-weighted imaging. Stroke 2000;31:2175-2181.', 'doi': '10.1161/01.STR.31.9.2175'}
NOTA_REV = (" REVISIONE CRITICA (11/12, Claude, non medico): serie «TC» di ISLES = basale della perfusione (identica ai primi istanti), "
            "rinominata; densità, CBF e CBV del nucleo misurati contro il lato speculare.")
NOTA_REV_EN = (" CRITICAL REVIEW (11/12, Claude, not a physician): the ISLES «CT» series = perfusion baseline (identical to the first time points), "
               "renamed; core density, CBF and CBV measured against the mirror side.")
for cid in ('caso-tcia-245', 'caso-tcia-246', 'caso-tcia-247'):
    c, en = apri(cid)
    s = json.load(open(f'{Q}/casi-free/{cid}/serie.json')); s[1]['descrizione'] = TC_IT
    json.dump(s, open(f'{Q}/casi-free/{cid}/serie.json', 'w'), ensure_ascii=False, indent=1)
    v = c['nota_docente']; c['nota_docente'] = cambia(en, v, v + NOTA_REV, en[v] + NOTA_REV_EN)
    if cid == 'caso-tcia-245':
        o = opz(c, 'Nucleo con flusso molto ridotto')
        o['testo'] = cambia(en, o['testo'], 'Nucleo piccolo in sede profonda (regione dei nuclei della base e della corona radiata), con CBF e CBV molto ridotti',
                            'Small deep core (basal ganglia and corona radiata region), with severely reduced CBF and CBV')
        o['nota'] = cambia(en, o['nota'], o['nota'] + ' Nel nucleo, rispetto al lato speculare: CBF circa 32%, CBV circa 36%; alla TC basale densità appena più bassa (circa 6-7 HU in due strati).',
                           en[o['nota']] + ' In the core, compared with the mirror side: CBF about 32%, CBV about 36%; on baseline CT density only slightly lower (about 6-7 HU on two slices).')
        o = [x for x in c['opzioni'] if x['tipo'] == 'principale'][0]
        o['nota'] = cambia(en, o['nota'], o['nota'] + " Con l'ictus al risveglio e questo mismatch, dove è previsto si può valutare anche la trombolisi guidata dalla perfusione (studio EXTEND, fino a 9 ore dal punto medio del sonno), se non ci sono controindicazioni.",
                           en[o['nota']] + ' With a wake-up stroke and this mismatch, where available, perfusion-guided thrombolysis can also be considered (EXTEND trial, up to 9 hours from the midpoint of sleep), if there are no contraindications.')
        c['riferimenti'].append(EXTEND)
    if cid == 'caso-tcia-246':
        a = c['anamnesi']; c['anamnesi'] = cambia(en, a, a.replace('esordio 5 ore fa', 'ultima volta visto bene 8 ore fa'), en[a].replace('onset 5 hours ago', 'last seen well 8 hours ago'))
        o = opz(c, 'Area estesa con flusso molto ridotto')
        o['nota'] = cambia(en, o['nota'], o['nota'] + ' Nel nucleo, rispetto al lato speculare: CBF circa 36%, CBV circa 45%.', en[o['nota']] + ' In the core, compared with the mirror side: CBF about 36%, CBV about 45%.')
    if cid == 'caso-tcia-247':
        a = c['anamnesi']; c['anamnesi'] = cambia(en, a, a.replace('esordio non noto: ultima volta visto bene 14 ore fa', 'esordio 5 ore fa'), en[a].replace('unknown onset: last seen well 14 hours ago', 'onset 5 hours ago'))
        q = c['quesito']; c['quesito'] = cambia(en, q, 'ictus acuto: c’è ancora tessuto da salvare?', 'acute stroke: is there still tissue to save?')
        t = c['titolo_interno']
        c['titolo_interno'] = cambia(en, t, t.replace('Infarto esteso già costituito: ipodensità alla TC basale, nucleo molto grande', 'Nucleo molto esteso senza ipodensità netta alla TC basale'),
                                     en[t].replace('Extensive established infarct: hypodensity on baseline CT, very large core', 'Very large core without clear hypodensity on baseline CT'))
        o = opz(c, 'Ipodensità estesa già visibile')
        o['corretta'] = False; o['tipo'] = 'distrattore'
        o['testo'] = cambia(en, o['testo'], 'Ipodensità estesa già netta alla TC basale nel territorio della cerebrale media', 'Extensive hypodensity already clear on baseline CT in the middle cerebral artery territory')
        o['nota'] = cambia(en, o['nota'], ("Nella TC basale della perfusione la densità nella zona del nucleo è quasi uguale a quella del lato sano (differenza mediana entro 3 HU, "
                                           "6 HU nello strato più basso): nelle prime ore perfusione e diffusione mostrano il nucleo prima che la TC lo renda visibile. "
                                           "Le immagini basali della perfusione sono a bassa dose: l'ASPECTS si valuta sulla TC diagnostica."),
                           ("On the perfusion baseline CT the density in the core area is almost the same as on the healthy side (median difference within 3 HU, "
                            "6 HU on the lowest slice): in the first hours perfusion and diffusion show the core before CT makes it visible. "
                            "Perfusion baseline images are low-dose: ASPECTS is assessed on diagnostic CT."))
        nuova = {'testo': 'Nucleo molto esteso: gran parte del territorio della cerebrale media negli strati coperti', 'corretta': True, 'tipo': 'secondario', 'sezione': 0,
                 'nota': 'Nella diffusione RM della collezione il nucleo è di circa 260 mL nella parte coperta dall\'esame: oltre i 145 mL che nella diffusione predicono l\'infarto maligno della cerebrale media (Oppenheim 2000).'}
        en[nuova['testo']] = 'Very large core: most of the middle cerebral artery territory on the covered slices'
        en[nuova['nota']] = 'On the collection\'s diffusion MRI the core is about 260 mL in the covered part: above the 145 mL that on diffusion predict malignant middle cerebral artery infarction (Oppenheim 2000).'
        i = c['opzioni'].index(o); c['opzioni'].insert(i, nuova)
        o = opz(c, 'CBF e CBV molto ridotti')
        o['nota'] = cambia(en, o['nota'], o['nota'] + ' Nel nucleo, rispetto al lato speculare: CBF circa 43%, CBV circa 39%.', en[o['nota']] + ' In the core, compared with the mirror side: CBF about 43%, CBV about 39%.')
        o = [x for x in c['opzioni'] if x['tipo'] == 'principale'][0]
        o['testo'] = cambia(en, o['testo'],
            ("Nucleo molto esteso con poco tessuto a rischio in più (rapporto vicino a 1): il beneficio atteso della riperfusione è piccolo e il rischio di emorragia e di edema alto. "
             "Avvisa subito lo stroke team, che decide con angio-TC, ASPECTS sulla TC diagnostica e clinica; sorveglianza dell'edema maligno, con valutazione neurochirurgica "
             "per la craniectomia decompressiva nei pazienti adatti"),
            ("Very large core with little additional tissue at risk (ratio close to 1): the expected benefit of reperfusion is small and the risk of haemorrhage and oedema high. "
             "Alert the stroke team immediately, who decide with CT angiography, ASPECTS on diagnostic CT and clinical status; monitor for malignant oedema, with neurosurgical "
             "assessment for decompressive craniectomy in suitable patients"))
        vecchia = o['nota']; resto = vecchia[vecchia.index(' Gli strumenti della piattaforma'):]; resto_en = en[vecchia][en[vecchia].index(' The platform tools'):]
        o['nota'] = cambia(en, vecchia,
            ("Nucleo circa 260 mL in diffusione e Tmax > 6 s circa 270 mL: quasi nulla da salvare. Gli studi sui grandi infarti (SELECT2, ANGEL-ASPECT) hanno incluso "
             "soprattutto nuclei da 50 a 100-150 mL o ASPECTS 3-5: per nuclei così estesi le prove di beneficio sono scarse. Con un nucleo oltre 145 mL in diffusione "
             "l'edema maligno è probabile nei primi giorni; la craniectomia decompressiva precoce riduce la mortalità nei pazienti selezionati (Vahedi 2007)." + resto),
            ("Core about 260 mL on diffusion and Tmax > 6 s about 270 mL: almost nothing to save. The large-infarct trials (SELECT2, ANGEL-ASPECT) mainly included "
             "cores of 50 to 100-150 mL or ASPECTS 3-5: for cores this large evidence of benefit is scarce. With a core over 145 mL on diffusion malignant oedema is "
             "likely in the first days; early decompressive craniectomy reduces mortality in selected patients (Vahedi 2007)." + resto_en))
        o = opz(c, 'Esame non valutabile')
        o['nota'] = cambia(en, o['nota'], 'Le mappe sono coerenti tra loro in più strati e con la diffusione della collezione.', 'The maps are consistent with each other on several slices and with the collection\'s diffusion.')
        c['riferimenti'].append(OPP)
    # nessuna chiave italiana senza traduzione
    tutte = [c['titolo'], c['titolo_interno'], c['quesito'], c['anamnesi'], c['domanda'], c['spiegazione'], c['regola'], c['nota_docente']] + [x for o in c['opzioni'] for x in (o['testo'], o['nota'])]
    manca = [t[:50] for t in tutte if t not in en]; assert not manca, (cid, manca)
    salva(cid, c, en); print(cid, 'ok', len(c['opzioni']), 'risposte')
