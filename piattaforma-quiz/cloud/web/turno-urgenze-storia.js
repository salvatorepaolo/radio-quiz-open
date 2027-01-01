// turno-urgenze-storia.js (31/12/2026, richiesta dell'utente): i dodici imprevisti del medico in ordine, come una storia, e il seguito di ogni scelta.
// Un turno solo, dalle 16 a mezzanotte del 31 dicembre. Ogni capitolo si apre con un ponte che, dove serve, dipende da com'è andato un capitolo prima;
// di norma qualche minuto dopo squilla il telefono e si sa com'è finita, anche se la scelta era giusta. Testi da far rivedere a un radiologo.
// ponte: un testo solo, oppure { da: capitolo, si, no } secondo la risposta data in quel capitolo
export const STORIA = [
  { id: 'acciughe', ora: '16:00', ponte: ['Comincia il turno del 31 dicembre. Ieri sera hai dettato gli ultimi referti con la pizza in arrivo.', 'The 31 December shift begins. Last night you dictated the last reports while the pizza was on its way.'] },
  { id: 'ieri', ora: '16:40', ponte: { da: 'acciughe', si: ['Dopo la storia della pizza hai fatto riaprire i referti di ieri. Lo studente ti ha preso in parola.', 'After the pizza business you had yesterday\'s reports reopened. The student took you at your word.'], no: ['Gli altri referti di ieri non li hai riletti. Lo studente sì.', 'You did not reread yesterday\'s other reports. The student did.'] } },
  { id: 'precedente', ora: '17:20', ponte: ['Chi cerca trova: dall\'archivio, insieme agli esami di ieri, è saltata fuori anche una TC di due anni fa.', 'Seek and you shall find: along with yesterday\'s exams, the archive has also turned up a CT from two years ago.'] },
  { id: 'cognome', ora: '18:00', ponte: ['L\'archivio oggi non dà tregua: prima una TC in ritardo, adesso due pazienti con lo stesso cognome.', 'The archive gives no peace today: first a late CT, now two patients with the same surname.'] },
  { id: 'sindromerara', ora: '18:40', ponte: ['Esci un momento in corridoio, solo per un caffè. Qualcuno ti aspettava.', 'You step into the corridor for a moment, just for a coffee. Someone was waiting for you.'] },
  { id: 'dueesami', ora: '19:20', ponte: { da: 'sindromerara', si: ['Hai appena spiegato a un parente come si sceglie un esame. Fuori dalla porta ci sono due medici che lo stanno facendo a voce alta.', 'You have just explained to a relative how an exam is chosen. Outside the door two doctors are doing it out loud.'], no: ['Dopo il chatbot, due medici in carne e ossa. Nemmeno loro sono d\'accordo.', 'After the chatbot, two flesh-and-blood doctors. They do not agree either.'] } },
  { id: 'negativo', ora: '20:00', ponte: ['Ora di cena. Al Pronto soccorso vogliono svuotare i corridoi prima di mezzanotte.', 'Dinner time. The emergency department wants its corridors empty before midnight.'] },
  { id: 'dimesso', ora: '20:40', ponte: { da: 'negativo', si: ['Con il Pronto soccorso vi siete capiti: prima si guarda, poi si dimette. In reparto non l\'hanno saputo.', 'You and the emergency department have an understanding: look first, discharge later. The ward has not heard.'], no: ['Stasera dimettono tutti in fretta. Apri la TC di una colica, e questa volta la guardi bene.', 'Tonight everyone is being discharged in a hurry. You open the CT of a renal colic, and this time you look properly.'] } },
  { id: 'diagnosisbagliata', ora: '21:20', ponte: ['Un referto giusto può arrivare sbagliato, se qualcuno lo racconta al posto tuo.', 'A correct report can arrive wrong, if someone else tells it for you.'] },
  { id: 'agitato', ora: '22:10', ponte: { da: 'dimesso', si: ['Il signore dell\'aneurisma è in sala operatoria, vivo. Il chirurgo ti chiede le misure al telefono.', 'The man with the aneurysm is in theatre, alive. The surgeon is asking you for the measurements by phone.'], no: ['Il signore dell\'autobus è in sala operatoria, e lo stanno riprendendo per i capelli. Il chirurgo ti chiede le misure al telefono.', 'The man from the bus stop is in theatre, hanging by a thread. The surgeon is asking you for the measurements by phone.'] } },
  { id: 'cambiobloccato', ora: '23:20', ponte: ['Quaranta minuti a mezzanotte. Hai già il cappotto in mano.', 'Forty minutes to midnight. You already have your coat in your hand.'] },
  { id: 'capodanno', ora: '00:00', ponte: { da: 'cambiobloccato', si: ['Il tuo cambio sale a piedi, piano per piano. Tu sei ancora qui, per fortuna.', 'Your relief is coming up on foot, floor by floor. You are still here, luckily.'], no: ['Stavi andando via. Ti hanno raggiunto nel parcheggio.', 'You were leaving. They caught up with you in the car park.'] } },
];
const S = (si, no = null) => ({ si, no });
// com'è finita: si = scelta giusta, no = scelta sbagliata (o accettabile). Se la scelta sbagliata porta a una conseguenza da gestire, è quella a finire qui
export const FINALI = {
  acciughe: S(['Ortopedia: «Referto corretto arrivato. Peccato, qui avevamo già scelto la pizzeria».', 'Orthopaedics: "Corrected report received. Pity, we had already picked the pizzeria".'], ['Ortopedia: «Il paziente ha letto il referto. Chiede se il menisco lo deve operare o ordinare».', 'Orthopaedics: "The patient has read the report. He asks whether to have the meniscus operated on or delivered".']),
  ieri: S(['Reparto: «Ha cominciato l\'anticoagulante e respira meglio. Dice di salutare lo studente».', 'Ward: "He has started the blood thinner and is breathing better. He says hello to the student".'], ['Reparto: «Il paziente è curato, grazie. Ma chi mi dà il cambio ha aperto il referto: c\'è scritto negativo. Chi dei due ha ragione, lei o lei?»', 'Ward: "The patient is being treated, thanks. But my relief opened the report: it says negative. Which of you is right, you or you?"']),
  precedente: S(['La collega del nodulo: «Stesse misure da due anni: PET annullata. Il paziente ha offerto i cannoli, due li tengo per te».', 'The nodule colleague: "Same measurements for two years: PET cancelled. The patient has brought cannoli, I am saving you two".']),
  cognome: S(['TSRM: «Erano scambiati. Adesso ogni Ferrari ha la sua anca, e la segnalazione è partita».', 'Radiographer: "They were swapped. Now each Ferrari has the right hip, and the report has been filed".']),
  sindromerara: S(['La figlia di prima: «Il medico di mamma l\'ha visitata: era una medicina presa due volte. Il chatbot si è scusato».', 'The daughter from before: "Mum\'s doctor examined her: she was taking the same medicine twice. The chatbot has apologised".'], ['La figlia di prima: «Dal medico non ci siamo andati, tanto lei aveva già detto la sua. Mamma però sta peggio».', 'The daughter from before: "We did not go to the doctor, you had already had your say. Mum is worse, though".']),
  dueesami: S(['Il chirurgo di prima: «La TC ha risposto a me e a lui. L\'internista dice che era una sua idea».', 'The surgeon from before: "The CT answered both him and me. The internist says it was his idea".'], ['Medicina: «Il paziente ha saltato la cena per un esame che non serviva. Adesso l\'agitato è lui».', 'Internal medicine: "The patient missed dinner for an exam he did not need. Now he is the angry one".']),
  negativo: S(['Il collega del Pronto soccorso: «Aria libera, l\'hai vista in tempo. La signora è dal chirurgo, le scarpe le tengo io».', 'The emergency colleague: "Free air, and you saw it in time. The lady is with the surgeon, I am looking after her shoes".']),
  dimesso: S(['Chirurgia vascolare: «L\'abbiamo fermato mentre saliva sull\'autobus. È in sala adesso, con la pressione buona».', 'Vascular surgery: "We stopped him as he was getting on the bus. He is in theatre now, with a good blood pressure".']),
  diagnosisbagliata: S(['Reparto: «Hanno capito, e hanno abbracciato lo specializzando. Lui ha ripreso colore».', 'Ward: "They understood, and hugged the resident. The colour is back in his face".'], ['Reparto: «I figli vogliono portarlo via, non si fidano più. E l\'ascesso va drenato stanotte».', 'Ward: "The children want to take him away, they no longer trust us. And the abscess needs draining tonight".']),
  agitato: S(['TSRM: «Adrenalina fatta, respira. Il chirurgo ha richiamato: le misure le aspetta senza fretta».', 'Radiographer: "Adrenaline given, he is breathing. The surgeon called back: no rush for the measurements".']),
  cambiobloccato: S(['Il collega dell\'ascensore: «Mi hanno tirato fuori! Il signore canta ancora, ha un concerto a Pasqua. Arrivo».', 'The colleague from the lift: "They got me out! The man is still singing, he has a concert at Easter. On my way".'], ['Centralino: «Il Pronto soccorso vi cerca da dieci minuti. In radiologia non risponde nessuno, e dall\'ascensore si sente solo cantare».', 'Switchboard: "The emergency department has been looking for you for ten minutes. Nobody answers in radiology, and all we get from the lift is singing".']),
  capodanno: S(['Pronto soccorso: «Tutti e tre curati, il più grave per primo. Vi abbiamo lasciato le lenticchie. Buon anno».', 'Emergency department: "All three treated, the worst one first. We saved you some lentils. Happy New Year".'], ['Pronto soccorso: «Il terzo è in rianimazione. Era il più grave, e nessuno l\'aveva chiesto».', 'Emergency department: "The third one is in intensive care. He was the worst, and nobody had asked".']),
  // le conseguenze da gestire finiscono così
  'c-precedente': S(['La collega del nodulo: «Le misure sono uguali, gliel\'ho mostrato sullo schermo. Se n\'è andato tranquillo».', 'The nodule colleague: "The measurements are the same, I showed him on the screen. He left reassured".'], ['La collega del nodulo: «Il paziente è andato a farsi leggere le due TC in un altro ospedale».', 'The nodule colleague: "The patient has gone to another hospital to have the two CTs read".']),
  'c-scambio': S(['Reparto: «Corretto e avvisati tutti. L\'altro paziente non ha fatto cure sbagliate, per fortuna».', 'Ward: "Corrected, and everyone has been told. Luckily the other patient had no wrong treatment".'], ['Reparto: «Sono arrivati due referti per lo stesso paziente, e nessuno per l\'altro. Quale vale?»', 'Ward: "Two reports have arrived for the same patient, and none for the other. Which one counts?"']),
  'c-ieri': S(['Pronto soccorso: «Trattato subito, si è stabilizzato. Gli abbiamo spiegato tutto. Vuole parlare anche con te».', 'Emergency department: "Treated at once, he is stable. We explained everything. He would like to talk to you too".'], ['Pronto soccorso: «È in rianimazione. Mezz\'ora per capire quello che si vedeva già ieri».', 'Emergency department: "He is in intensive care. Half an hour to work out what was already visible yesterday".']),
  'c-dimesso': S(['Chirurgia vascolare: «Era rotto, ma la sala era pronta. È vivo per quattro minuti».', 'Vascular surgery: "It had ruptured, but the theatre was ready. He is alive by four minutes".'], ['Rianimazione: «L\'abbiamo operato con venti minuti di ritardo. È vivo, per adesso».', 'Intensive care: "We operated twenty minutes late. He is alive, for now".']),
  'c-agitato': S(['Infermiere: «Due dosi di adrenalina e parla di nuovo. Prima parola: «Mai più». Lo osserviamo stanotte».', 'Nurse: "Two doses of adrenaline and he is talking again. First words: "Never again". We are watching him tonight".'], ['Rianimazione: «L\'adrenalina gliel\'abbiamo fatta noi, dopo. È intubato, ma il cuore ha ripreso bene».', 'Intensive care: "We were the ones who gave the adrenaline, later. He is intubated, but his heart has recovered".']),
  'c-negativo': S(['Il collega del Pronto soccorso: «È tornata in taxi. È già dal chirurgo, e il referto adesso dice la verità».', 'The emergency colleague: "She came back by taxi. She is already with the surgeon, and the report now tells the truth".'], ['Il collega del Pronto soccorso: «È tornata da sola, con la febbre e la pancia dura. Le scarpe non le voleva più nessuno».', 'The emergency colleague: "She came back on her own, with a fever and a rigid belly. Nobody was thinking about shoes any more".']),
};
// le telefonate delle urgenze: com'è andata dopo che hai avvisato (si) o se non hai avvisato, o l'hai detto male (no)
export const FINALI_URGENZE = {
};
const PRE = 'st-';   // chiave dei richiami, per non confonderli con le telefonate da decidere
export const chiaveStoria = (id) => PRE + id;
export const capitolo = (id) => STORIA.findIndex((x) => x.id === id);
const voto = (g, id) => (g?.imprevisti || []).find((y) => y.id === id)?.v;
// riga sopra l'imprevisto: capitolo, ora della storia e ponte con ciò che è successo prima
export function filo(g, id, k) {
  const i = capitolo(id); if (i < 0) return null; const x = STORIA[i], p = Array.isArray(x.ponte) ? x.ponte : voto(g, x.ponte.da) === 1 ? x.ponte.si : x.ponte.no;
  return { testa: k ? `Chapter ${i + 1} of ${STORIA.length} · ${x.ora}` : `Capitolo ${i + 1} di ${STORIA.length} · ${x.ora}`, ponte: p[k] };
}
// i capitoli si distribuiscono su tutto il turno, in ordine; tra l'uno e l'altro restano gli imprevisti a sorpresa
export function intreccia(prog, altri, durata) {
  const min = 60e3, passo = (durata - 10) * min / (STORIA.length - 1), usciti = []; let c = 0, a = 0;
  const tempi = prog.map((p) => ({ ...p })), quando = (i) => 40e3 + i * passo;
  for (const p of tempi) {
    while (c < STORIA.length && quando(c) <= p.t) { usciti.push({ ...p, id: STORIA[c].id, t: Math.round(quando(c)) }); c++; }
    if (c < STORIA.length && quando(c) - p.t < 75e3) continue;   // un capitolo sta per cominciare: la sorpresa salta
    if (usciti.length && p.t - usciti.at(-1).t < 40e3) continue;
    if (a < altri.length) usciti.push({ ...p, id: altri[a++] });
  }
  for (; c < STORIA.length; c++) usciti.push({ id: STORIA[c].id, t: Math.round(quando(c)), m: c % 2 });
  return usciti;
}
// finale da raccontare al telefono dopo questa scelta: 1, 0 oppure null (c'è già una conseguenza, o non c'è niente da dire)
const SOLO_MEZZA = 'ieri';   // la risposta sbagliata porta a c-ieri, quella accettabile finisce al telefono
export const esitoStoria = (id, v) => (!FINALI[id] ? null : v === 1 ? 1 : FINALI[id].no && !(id === SOLO_MEZZA && v === 0) ? 0 : null);
// pagella: la storia capitolo per capitolo, con le conseguenze gestite e il finale
export function racconto(e, k, titolo) {
  const im = e.imprevisti || [], da = e.turno?.da || {}, fine = (id, v) => { const s = esitoStoria(id, v); return s == null ? '' : FINALI[id][s ? 'si' : 'no'][k]; };
  return STORIA.map((x, i) => { const y = im.find((z) => z.id === x.id && z.v != null), c = im.find((z) => da[z.id] === x.id && z.v != null); return { n: i + 1, ora: x.ora, t: titolo(x.id), v: y ? y.v : null, f: !y ? '' : c ? fine(c.id, c.v) : fine(x.id, y.v), c: c ? titolo(c.id) : '' }; });
}
