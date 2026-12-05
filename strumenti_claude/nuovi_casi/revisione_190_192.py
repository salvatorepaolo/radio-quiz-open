# revisione_190_192.py (5/12/2026): revisione immagine per immagine dei casi 190-192 (fogli assiali in finestra addome e polmone,
# ricostruzioni coronali) e pubblicazione su richiesta dell'utente («verifica dettagliatamente i casi e poi pubblica»).
# Correzioni: numeri delle immagini; 191 la colecisti non è distesa e c'è una splenomegalia; 192 il colon contiene ancora gas e
# feci fino al retto (subocclusione o ileo, non occlusione completa) e la prima immagine era vuota (tolta dalla serie).
import json, os
B = os.path.expanduser('~/mnt/Volumes--Caloggero/piattaforma-quiz/casi-free')
o = lambda t, c, tipo, sez, nota: {'testo': t, 'corretta': c, 'tipo': tipo, 'sezione': sez, 'nota': nota}
L = lambda cid: json.load(open(f'{B}/{cid}/caso.json'))
def S(cid, c): json.dump(c, open(f'{B}/{cid}/caso.json', 'w'), ensure_ascii=False, indent=1)
RIV = " RIVISTO DA CLAUDE il 5/12/2026 immagine per immagine (finestre addome e polmone, ricostruzioni coronali) e reso visibile su richiesta dell'utente; resta da confermare dal revisore medico."

# --- 190 pancreatite ---
c = L('caso-tcia-190')
c['visibile'] = True
c['titolo_interno'] = 'Pancreas aumentato di volume e disomogeneo con raccolte e liquido peripancreatico: pancreatite acuta (TotalSegmentator s0059)'
op = c['opzioni']
op[1]['nota'] = "Immagini ~91-130: tessuto e liquido davanti e intorno al pancreas, fino a una raccolta con parete sottile che si impregna, davanti alla ghiandola. Nel referto: sede, dimensioni, se hanno parete o contengono parti non liquide (necrosi), se c'è aria (infezione)."
op[2]['nota'] = "Immagini ~20-100: lo stomaco pieno di liquido spiega il vomito; può essere compresso o paralizzato dall'infiammazione vicina."
op[3]['nota'] = "Non c'è aria fuori dalle anse, nemmeno in finestra da polmone. Aria nelle raccolte farebbe pensare a infezione o fistola."
c['nota_docente'] = c['nota_docente'].split(' NON RIVISTO DAL MEDICO')[0] + RIV + " Visti: pancreas grosso e disomogeneo (img 75-114), raccolte e imbibizione peripancreatiche fino a una raccolta a parete sottile anteriore (img 91-130), stomaco disteso da liquido con un punto molto denso nel lume (img ~51-75, forse l'estremità di un sondino naso-gastrico), nessuna aria libera in finestra da polmone. Da confermare: la diagnosi (contro tumore o altra flogosi), zone di necrosi, natura delle raccolte, stato delle vie biliari e della colecisti, piccoli versamenti pleurici alle basi (img 1-9?) e parete del colon destro. Lo scenario clinico è inventato."
S('caso-tcia-190', c)

# --- 191 colecisti ---
c = L('caso-tcia-191')
c['visibile'] = True
c['titolo_interno'] = "Calcoli calcifici nell'infundibolo della colecisti, senza segni TC di colecistite; splenomegalia (TotalSegmentator s0904)"
op = c['opzioni']
op[0]['nota'] = "Immagini ~84-96: un grappolo di focolai molto densi (circa 300 HU), alcuni a strati, all'estremità della colecisti verso l'ilo del fegato. In TC si vedono solo i calcoli calcifici: quelli di colesterolo possono avere la densità della bile ed essere invisibili."
op[1] = o("Parete della colecisti sottile, senza imbibizione del grasso né liquido intorno", True, 'secondario', 0, "Immagini ~77-97: la colecisti ha dimensioni normali e parete sottile. Parete oltre 3 mm, grasso imbibito e liquido pericolecistico sarebbero i segni TC di colecistite; l'ecografia resta più sensibile.")
op.insert(2, o("Milza molto aumentata di volume (splenomegalia)", True, 'secondario', 0, "Nelle immagini assiali e nelle ricostruzioni coronali la milza arriva sotto il polo inferiore del rene sinistro. Non spiega il dolore a destra ma va riferita: la causa va cercata (malattie del fegato con ipertensione portale, malattie del sangue)."))
i = next(k for k, x in enumerate(op) if x['tipo'] == 'principale')
op[i] = o("Calcolosi della colecisti con calcoli nell'infundibolo, senza segni TC di colecistite; l'ecografia completa la valutazione (parete, Murphy ecografico)", True, 'principale', 1, "La TC vede i calcoli calcifici ma è meno sensibile dell'ecografia per calcoli e colecistite. Un calcolo nel collo può dare coliche biliari; con febbre, leucocitosi e parete ispessita si parlerebbe di colecistite acuta.")
c['nota_docente'] = c['nota_docente'].split(' NON RIVISTO DAL MEDICO')[0] + RIV + " Visti: grappolo di calcoli calcifici (alcuni a strati) nell'infundibolo (img 84-96), colecisti di dimensioni normali a parete sottile senza imbibizione (img 77-97), vie biliari non dilatate, milza molto grande (fino sotto il polo inferiore del rene sinistro). La prima versione diceva «colecisti distesa»: corretto. Da confermare: che i focolai siano calcoli (contro calcificazioni del dotto cistico) e la splenomegalia tra le risposte giuste. Lo scenario clinico è inventato."
S('caso-tcia-191', c)

# --- 192 tenue ---
c = L('caso-tcia-192')
c['visibile'] = True
c['titolo'] = 'Addome disteso e vomito'
c['titolo_interno'] = "Anse del tenue e stomaco distesi da liquido, colon ancora con gas e feci: subocclusione del tenue o ileo (TotalSegmentator s0078)"
c['difficolta'] = 'Intermedio'
c['quesito'] = 'addome disteso e vomito: occlusione o ileo?'
c['anamnesi'] = c['anamnesi'].replace("addome disteso e dolente, vomito, chiusura dell'alvo a feci e gas da due giorni", "addome disteso e dolente, nausea e vomito da due giorni, alvo rallentato")
c['domanda'] = "Valuta stomaco, tenue e colon, cerca un punto di passaggio e i segni di sofferenza, e concludi."
c['opzioni'] = [
 o("Anse del tenue distese da liquido, fino a circa 4 cm di diametro, con alcuni livelli idroaerei", True, 'secondario', 0, "Immagini ~70-200: anse piene di liquido, alcune con l'aria in alto. Il tenue si considera dilatato oltre 2,5-3 cm. Seguile fino a dove tornano di calibro normale: lì ci sarebbe il punto di passaggio."),
 o("Stomaco disteso da liquido", True, 'secondario', 0, "Immagini ~15-70: il contenuto non procede; spiega il vomito."),
 o("Colon collassato, senza gas né feci fino al retto", False, 'distrattore', 0, "Il colon contiene ancora gas e feci, anche nel sigma e nel retto (immagini ~180-225). Nell'occlusione completa e stabilita il colon a valle si svuota: qui il quadro è più vicino a una subocclusione o a un ileo."),
 o("Pneumoperitoneo", False, 'distrattore', 0, "L'aria è dentro le anse, non libera sotto la parete o il diaframma: controlla in finestra da polmone."),
 o("Aria nella parete delle anse e nelle vene del mesentere (pneumatosi)", False, 'distrattore', 0, "Non si vede aria nella parete né nei vasi del mesentere: sono segni di ischemia avanzata da cercare sempre."),
 o("Distensione del tenue e dello stomaco con gas e feci ancora nel colon: subocclusione del tenue o ileo; cerca un punto di passaggio (aderenze, ernie) e i segni di sofferenza, e segui il quadro con la clinica", True, 'principale', 1, "Il punto di passaggio distingue l'ostacolo meccanico dall'ileo, in cui tenue e colon sono distesi insieme. Nel referto: sede del punto di passaggio se c'è, causa, segni di strangolamento (parete che non si impregna o ispessita, liquido nel mesentere, ansa chiusa, vortice dei vasi)."),
 o("Occlusione completa del tenue con colon vuoto: intervento chirurgico immediato", False, 'distrattore', 1, "Il colon non è vuoto e non ci sono segni di strangolamento: la gestione iniziale è di solito conservativa (digiuno, sondino naso-gastrico, liquidi) con controllo clinico e radiologico."),
 o("Gastroenterite: anse con liquido senza significato", False, 'distrattore', 1, "Anse del tenue fino a 4 cm e stomaco pieno di liquido in un paziente che vomita non sono una gastroenterite banale."),
 o("Serve una risonanza dell'addome prima di decidere", False, 'distrattore', 1, "La TC con mezzo di contrasto è l'esame di riferimento: dà sede, causa e complicanze."),
]
c['spiegazione'] = c['spiegazione'] + " Gas e feci ancora nel colon fanno pensare a un'occlusione incompleta (subocclusione) o a un ileo; il quadro si rivaluta con la clinica e, se serve, con un controllo."
c['vista']['idx'] = 89
c['comunicazione'] = {'livello': 'urgente', 'accettabili': ['immediata', 'differita'], 'destinatari': ['richiedente'], 'parole': ['tenue', 'subocclusione'], 'motivo': "Il richiedente deve saperlo in giornata per impostare la terapia e coinvolgere il chirurgo; con segni di strangolamento la comunicazione è immediata."}
c['nota_docente'] = c['nota_docente'].split(' NON RIVISTO DAL MEDICO')[0] + RIV + " Visti: anse del tenue distese da liquido fino a circa 4 cm (img ~70-200), alcune con livelli idroaerei in alto a destra (img ~73-95), stomaco disteso da liquido (img ~15-70), colon con gas e feci fino al sigma e al retto (img ~180-225), nessuna aria libera in finestra da polmone, mezzo di contrasto già nelle cavità di entrambi i reni (fase tardiva, non idronefrosi come scritto nella prima versione), lesioni ipodense nel fegato (img ~45-60, cisti?). La prima immagine era vuota ed è stata tolta. La prima versione parlava di occlusione con alvo chiuso: corretta in subocclusione o ileo perché il colon non è vuoto. Da confermare: che le anse con livelli nella vista siano tenue e non colon trasverso, l'eventuale punto di passaggio e la causa. Lo scenario clinico è inventato."
S('caso-tcia-192', c)
s = json.load(open(f'{B}/caso-tcia-192/serie.json'))
if s[0]['files'][0].endswith('img_00001.dcm'): s[0]['files'] = s[0]['files'][1:]
json.dump(s, open(f'{B}/caso-tcia-192/serie.json', 'w'), ensure_ascii=False, indent=1)
print('ok', len(s[0]['files']))
