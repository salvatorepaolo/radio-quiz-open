"""Revisione severa delle bozze (11/12/2026, «comportati da severo radiologo con 40 anni di esperienza») e pubblicazione.
Da rilanciare se si rigenerano i casi con i loro script. 189, scr-023, scr-054 restano nascosti (vedi nota del progetto).
"""
import json
C = '/Volumes/Caloggero/piattaforma-quiz/casi-free/'; L = '/Volumes/Caloggero/piattaforma-quiz/cloud/web/lingua/casi/'
PUBBLICA = ['199', '210', '211', '216', '217', '218', '219', '220', '221', '222', '223', '224', '225', '226', '227']
AGG_IT = " Revisione severa di Claude (11/12/2026, criterio di un radiologo con lunga esperienza): {x} Pubblicato agli studenti su richiesta dell'utente senza la revisione di Solazzo/Aricò."
AGG_EN = " Strict review by Claude (11/12/2026, standard of a long-experienced radiologist): {x} Published to students at the user's request without the Solazzo/Aricò review."
NOTE = {
 '199': ("angio-TC (MIP spesse): M1 sinistra interrotta dopo circa 1,5 cm, nessun ramo M2 nella scissura silviana sinistra, destra regolare; TC senza contrasto al livello dei gangli della base: lenticolare e nastro insulare simmetrici, nessuna cerebrale media iperdensa: ASPECTS 9-10 confermato.",
         "CTA (thick MIPs): left M1 interrupted after about 1.5 cm, no M2 branches in the left Sylvian fissure, right side normal; non-contrast CT at basal ganglia level: lentiform nucleus and insular ribbon symmetric, no hyperdense MCA: ASPECTS 9-10 confirmed."),
 '210': ("confronto allo stesso livello anatomico (il secondo esame è spostato di circa 2 immagini): lesione di circa 1,5 cm con satelliti nel centro semiovale destro (immagini 13-15) dove un anno prima c'erano focolai di 6-8 mm; lesione nuova ad anello all'immagine 11. Tolta come risposta giusta «alcune lesioni sono più piccole»: con fette non coincidenti non si può affermare.",
         "comparison at the same anatomical level (the second exam is shifted by about 2 images): lesion of about 1.5 cm with satellites in the right centrum semiovale (images 13-15) where a year earlier there were 6-8 mm foci; new ring-like lesion at image 11. Removed as a correct answer “some lesions are smaller”: with non-matching slices it cannot be stated."),
 '211': ("accettata la correzione del 6/12 (CBV conservato, tessuto a rischio), basata sul confronto numerico dei due lati.", "the 6/12 correction (preserved CBV, tissue at risk), based on the numerical comparison of the two sides, is accepted."),
 '222': ("iperdensità nei solchi frontoparietali destri (immagini 16-20) e parasagittali alti dei due lati (22), cisterne libere: confermato. Un solo reperto principale.", "hyperdensities in the right frontoparietal sulci (images 16-20) and high parasagittal sulci on both sides (22), cisterns clear: confirmed. A single main finding."),
 '223': ("femorale comune, femorale e poplitea non si chiudono e contengono materiale ecogeno: confermato. La giunzione safeno-femorale nel filmato si appiattisce ma non scompare e ha materiale ecogeno al centro: la risposta «alla giunzione le vene si comprimono» (etichetta della collezione) è stata tolta perché l'immagine non la dimostra.",
         "common femoral, femoral and popliteal veins do not close and contain echogenic material: confirmed. In the clip the saphenofemoral junction flattens but does not disappear and has echogenic material in the centre: the answer “at the junction the veins compress” (collection label) was removed because the image does not show it."),
 '224': ("femorale e poplitea non comprimibili: confermato. Nel riquadro del colore della femorale il rosso è l'arteria e il blu un vaso con flusso accanto; la vena trombizzata è la struttura ipoecogena più profonda senza colore: spiegato nella risposta. La femorale comune si riduce con la compressione senza contenuto ecogeno, coerente con l'etichetta dell'esperto.",
         "femoral and popliteal veins non-compressible: confirmed. In the colour box of the femoral clip red is the artery and blue a vessel with flow next to it; the thrombosed vein is the deeper hypoechoic structure without colour: explained in the answer. The common femoral vein shrinks with compression without echogenic content, consistent with the expert's label."),
 '225': ("in tutti e quattro i punti la vena anecogena scompare sotto la sonda e resta aperta solo l'arteria: confermato.", "at all four points the anechoic vein disappears under the probe and only the artery stays open: confirmed."),
 '226': ("livello idroaereo del seno mascellare destro con liquido posteriore e aria anteriore, coerente con il decubito supino; caso simulato e dichiarato tale.", "air-fluid level of the right maxillary sinus with posterior fluid and anterior air, consistent with the supine position; simulated case, labelled as such."),
 '227': ("ematoma della coscia destra (vero) con stravaso di contrasto ben distinto dalle arterie; caso simulato e dichiarato tale.", "right thigh haematoma (real) with contrast extravasation clearly distinct from the arteries; simulated case, labelled as such."),
}
for cid in PUBBLICA:
    f = f'{C}caso-tcia-{cid}/caso.json'; c = json.load(open(f)); EN = json.load(open(f'{L}caso-tcia-{cid}.json'))
    def cambia(vecchio, nuovo_it, nuovo_en):
        EN[nuovo_it] = nuovo_en; return nuovo_it
    # un solo reperto principale: il primo resta, gli altri diventano secondari
    visto = False
    for o in c['opzioni']:
        if o.get('tipo') == 'principale':
            if visto: o['tipo'] = 'secondario'
            visto = True
    if cid == '210':
        c['opzioni'] = [o for o in c['opzioni'] if 'più piccole o meno evidenti' not in o['testo']]
    if cid == '223':
        c['opzioni'] = [o for o in c['opzioni'] if not o['testo'].startswith('Alla giunzione safeno-femorale le vene si comprimono')]
        for o in c['opzioni']:
            if o['testo'].startswith('Trombosi venosa superficiale della grande safena'):
                o['nota'] = cambia(o['nota'], "Le vene che non si comprimono sono quelle profonde (femorale comune, femorale e poplitea), non la grande safena.", "The veins that do not compress are the deep ones (common femoral, femoral and popliteal), not the great saphenous vein.")
        c['titolo_interno'] = cambia(c['titolo_interno'], "Trombosi venosa profonda prossimale estesa della gamba destra: femorale comune, femorale e poplitea non comprimibili (ThrombUS+ GR1-0004)", "Extensive proximal deep vein thrombosis of the right leg: common femoral, femoral and popliteal veins non-compressible (ThrombUS+ GR1-0004)")
    if cid == '224':
        for o in c['opzioni']:
            if o['testo'].startswith('La vena femorale a metà coscia e la vena poplitea non si comprimono'):
                o['nota'] = cambia(o['nota'], "Qui la vena resta aperta sotto la sonda: trombosi. Attenzione al riquadro del colore della femorale: il rosso è l'arteria e il blu un vaso con flusso accanto; la vena trombizzata è la struttura ipoecogena più profonda, senza colore.", "Here the vein stays open under the probe: thrombosis. Beware of the colour box of the femoral clip: red is the artery and blue a vessel with flow next to it; the thrombosed vein is the deeper hypoechoic structure, without colour.")
    ti = c.get('titolo_interno', '')
    if ' — DA CONFERMARE' in ti:
        old_en = EN.get(ti, ''); new = ti.replace(' — DA CONFERMARE', '')
        c['titolo_interno'] = cambia(ti, new, old_en.replace(' — TO BE CONFIRMED', '').replace(' - TO BE CONFIRMED', ''))
    if cid in NOTE and 'Revisione severa di Claude' not in c.get('nota_docente', ''):
        old = c.get('nota_docente', ''); old_en = EN.get(old, '')
        c['nota_docente'] = cambia(old, old + AGG_IT.format(x=NOTE[cid][0]), old_en + AGG_EN.format(x=NOTE[cid][1]))
    c['visibile'] = True
    json.dump(c, open(f, 'w'), ensure_ascii=False, indent=1)
    json.dump(EN, open(f'{L}caso-tcia-{cid}.json', 'w'), ensure_ascii=False, separators=(',', ':'))
    print(cid, 'ok', sum(o.get('tipo') == 'principale' for o in c['opzioni']), 'principali,', len(c['opzioni']), 'opzioni')

# riferimenti in comune con le regole del sito (test riferimenti-casi): voci pertinenti, scritte esattamente come in api/logica.mjs
ESR_REF = {'tipo': 'i', 'testo': 'European Society of Radiology. Good practice for radiological reporting: guidelines from the European Society of Radiology (ESR). Insights Imaging 2011;2:93-96.', 'doi': '10.1007/s13244-011-0066-7'}
ACR_REF = {'tipo': 'i', 'testo': 'American College of Radiology. ACR Appropriateness Criteria.', 'url': 'https://www.acr.org/Clinical-Resources/Clinical-Tools-and-Reference/Appropriateness-Criteria'}
for cid, r in [('216', ACR_REF), ('219', ACR_REF), ('223', ESR_REF), ('224', ESR_REF), ('225', ESR_REF), ('226', ESR_REF), ('227', ESR_REF)]:
    f = f'{C}caso-tcia-{cid}/caso.json'; c = json.load(open(f))
    if not any(x.get('testo') == r['testo'] for x in c['riferimenti']): c['riferimenti'].append(dict(r))
    json.dump(c, open(f, 'w'), ensure_ascii=False, indent=1)

# 217: la sezione finale si chiama «Conclusioni» (verifica_casi.mjs)
f = f'{C}caso-tcia-217/caso.json'; c = json.load(open(f)); EN = json.load(open(f'{L}caso-tcia-217.json'))
for z in c['sezioni']:
    if z['nome'] == 'Risposta': z['nome'] = 'Conclusioni'
EN['Conclusioni'] = 'Conclusions'
json.dump(c, open(f, 'w'), ensure_ascii=False, indent=1); json.dump(EN, open(f'{L}caso-tcia-217.json', 'w'), ensure_ascii=False, separators=(',', ':'))
