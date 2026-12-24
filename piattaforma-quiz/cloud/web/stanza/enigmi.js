// SPDX-License-Identifier: EUPL-1.2
// «Il referto perduto» (24/12/2026): enigmi da risolvere nel visualizzatore vero, incorporato nella pagina. Casi di prova già aperti a tutti.
// Risposte accettate: intervalli larghi, misurati sulle immagini (strumenti_claude/stanza/misura2.py) e confrontati con i contorni o
// l'istologia delle raccolte. Ogni enigma fa usare uno strumento del visualizzatore.
export const ENIGMI = [
  { caso: 'caso-tcia-048', tipo: 'numero', min: 30, max: 230, unita: 'HU', cifra: 7,
    it: { riga: 'Embolia polmonare: difetto di riempimento nell’arteria polmonare destra.', zona: 'Torace', strumento: 'ROI ellittica: la densità', tit: 'Il vaso con l’ombra dentro',
      storia: 'Dispnea improvvisa. Nell’arteria polmonare destra il contrasto non passa ovunque: dentro c’è qualcosa.',
      fai: ['Scorri fino a circa l’immagine 120 su 197, dove si vede il tronco polmonare. Con due riquadri aperti usa quello di destra.', 'Cerca la macchia grigia dentro l’arteria polmonare destra, bianca di contrasto.', 'Scegli la ROI (l’ellisse, tasto E) e disegnala piccola, tutta dentro la macchia.'],
      chiede: 'Quanti HU misura in media?', aiuto: 'Apri la finestra (tasto W) finché il contrasto non è più tutto bianco: la macchia è vicino al bordo destro del vaso, a sinistra nell’immagine. Il contrasto attorno supera 500 HU: se leggi un numero così, sei nel vaso.',
      basso: 'Troppo basso: forse la ROI tocca il grasso o l’aria.', alto: 'Troppo alto: la ROI prende anche il contrasto. Falla più piccola.',
      perla: 'È un embolo: un difetto di riempimento circondato dal contrasto. Un coagulo misura molto meno del sangue opacizzato attorno. In questa raccolta i trombi sono stati segnati da due radiologi.' },
    en: { riga: 'Pulmonary embolism: filling defect in the right pulmonary artery.', zona: 'Chest', strumento: 'Elliptical ROI: density', tit: 'The vessel with a shadow inside',
      storia: 'Sudden shortness of breath. In the right pulmonary artery the contrast does not flow everywhere: something is in there.',
      fai: ['Scroll to about image 120 of 197, where you see the pulmonary trunk. With two panes open, use the one on the right.', 'Look for the grey patch inside the right pulmonary artery, white with contrast.', 'Choose the ROI (the ellipse, key E) and draw a small one, entirely inside the patch.'],
      chiede: 'What is the mean HU?', aiuto: 'Widen the window (key W) until the contrast is no longer plain white: the patch is near the right end of the vessel, on the left of the image. The contrast around it is above 500 HU: if you read that, you are in the vessel.',
      basso: 'Too low: the ROI may be touching fat or air.', alto: 'Too high: the ROI includes contrast. Make it smaller.',
      perla: 'It is an embolus: a filling defect surrounded by contrast. A clot measures far less than the opacified blood around it. In this dataset the clots were marked by two radiologists.' } },
  { caso: 'caso-tcia-098', tipo: 'scelta', giusta: 0, cifra: 9,
    it: { riga: 'Frattura scomposta del femore prossimale, a sinistra dell’immagine; lato del paziente da verificare.', zona: 'Bacino', strumento: 'Finestra e zoom', tit: 'La radiografia senza lettera',
      storia: 'Trauma, dolore all’anca, non riesce a caricare. Sulla lastra manca il marcatore: si può parlare solo di destra e sinistra dell’immagine.',
      fai: ['Trascina con la finestra (tasto W) per vedere bene il femore.', 'Ingrandisci (tasto Z) prima un’anca, poi l’altra.', 'Confronta i due colli del femore.'],
      chiede: 'Che cosa vedi?', opzioni: ['Femore prossimale fratturato, a sinistra dell’immagine', 'Femore prossimale fratturato, a destra dell’immagine', 'Testa del femore fuori dall’acetabolo, a sinistra dell’immagine', 'Nessuna lesione: le due anche sono uguali'],
      aiuto: 'Segui il profilo dal grande trocantere alla testa del femore: da una parte è continuo, dall’altra il femore è risalito.', no: 'Non è questa. Confronta ancora i due lati.',
      perla: 'Frattura scomposta del femore prossimale: la testa resta nell’acetabolo e il femore risale. Senza marcatore il lato del paziente non si scrive: si chiede.' },
    en: { riga: 'Displaced fracture of the proximal femur, on the left of the image; patient side to be confirmed.', zona: 'Pelvis', strumento: 'Window and zoom', tit: 'The radiograph with no letter',
      storia: 'Trauma, hip pain, unable to bear weight. The side marker is missing: you can only speak of the left and right of the image.',
      fai: ['Drag with the window tool (key W) to see the femur clearly.', 'Zoom in (key Z) on one hip, then the other.', 'Compare the two femoral necks.'],
      chiede: 'What do you see?', opzioni: ['Fractured proximal femur, on the left of the image', 'Fractured proximal femur, on the right of the image', 'Femoral head out of the acetabulum, on the left of the image', 'No injury: the two hips look the same'],
      aiuto: 'Follow the outline from the greater trochanter to the femoral head: on one side it is continuous, on the other the femur has moved up.', no: 'Not this one. Compare the two sides again.',
      perla: 'Displaced fracture of the proximal femur: the head stays in the acetabulum and the femur moves up. Without a marker you do not write the patient’s side: you ask.' } },
  { caso: 'caso-tcia-062', tipo: 'immagine', min: 80, max: 97, totale: 146, cifra: 4,
    it: { riga: 'Lesione singola che prende contrasto, con ampio edema: metastasi da carcinoma renale.', zona: 'Encefalo', strumento: 'Serie sincronizzate', tit: 'Due serie, un solo punto',
      storia: 'Carcinoma renale noto. A destra la FLAIR mostra tanto edema; a sinistra la T1 con contrasto nasconde chi lo provoca.',
      fai: ['Guarda dove si trova l’edema (chiaro) nella FLAIR.', 'Clicca il riquadro A, la T1 dopo contrasto, e scorri.', 'Fermati dove la lesione che prende contrasto si vede bene.'],
      chiede: 'Fermati sull’immagine giusta della T1, poi premi il pulsante.', aiuto: 'Dall’immagine di partenza vai verso i numeri più alti, di poco: la lesione è accanto al trigono del ventricolo, dal lato dell’edema.',
      basso: 'Non ancora: scorri verso i numeri più alti.', alto: 'L’hai superata: torna indietro.', altra: 'Clicca prima il riquadro A (T1 dopo contrasto): deve avere 146 immagini.',
      perla: 'Metastasi da carcinoma renale, confermata dall’istologia. La FLAIR trova l’edema, la T1 con contrasto trova la lesione: servono insieme.' },
    en: { riga: 'Single enhancing lesion with extensive edema: metastasis from renal carcinoma.', zona: 'Brain', strumento: 'Linked series', tit: 'Two series, one spot',
      storia: 'Known renal carcinoma. On the right, FLAIR shows a lot of edema; on the left, contrast-enhanced T1 hides the culprit.',
      fai: ['See where the edema (bright) is on FLAIR.', 'Click pane A, the post-contrast T1, and scroll.', 'Stop where the enhancing lesion is clearly visible.'],
      chiede: 'Stop on the right T1 image, then press the button.', aiuto: 'From the starting image go towards higher numbers, just a little: the lesion is next to the trigone of the ventricle, on the side of the edema.',
      basso: 'Not yet: scroll towards higher numbers.', alto: 'You went past it: go back.', altra: 'First click pane A (post-contrast T1): it must have 146 images.',
      perla: 'Metastasis from renal carcinoma, confirmed by histology. FLAIR finds the edema, contrast-enhanced T1 finds the lesion: you need both.' } },
  { caso: 'caso-tcia-028', tipo: 'numero', min: 50, max: 78, unita: 'mm', cifra: 2,
    it: { riga: 'Massa solida del rene destro, alta tra 6 e 7 cm.', zona: 'Addome', strumento: 'Coronale ricostruita e righello', tit: 'Quanto è alta?',
      storia: 'Massa del rene destro. Sulle immagini assiali se ne vede la larghezza, non l’altezza.',
      fai: ['Premi «Cor»: il visualizzatore ricostruisce la coronale dalle assiali.', 'Scorri fino a dove la massa rotonda è più grande, sotto il fegato.', 'Prendi il righello (tasto R) e misurala dall’alto in basso.'],
      chiede: 'Quanti millimetri è alta?', aiuto: 'Il rene destro è a sinistra nell’immagine. La massa è più scura della corticale che la abbraccia: misura solo la parte scura. La coronale giusta è circa a metà.',
      basso: 'Troppo poco: forse non sei nella coronale in cui è più grande.', alto: 'Troppo: forse hai compreso anche il rene.',
      perla: 'Tra 6 e 7 cm. All’esame istologico era un carcinoma renale cromofobo di 6,6 cm. Il parenchima che abbraccia la massa («segno dell’artiglio») dice che nasce dal rene.' },
    en: { riga: 'Solid mass of the right kidney, between 6 and 7 cm tall.', zona: 'Abdomen', strumento: 'Reconstructed coronal and ruler', tit: 'How tall is it?',
      storia: 'A mass in the right kidney. Axial images show how wide it is, not how tall.',
      fai: ['Press “Cor”: the viewer reconstructs the coronal plane from the axial images.', 'Scroll to where the round mass is largest, below the liver.', 'Take the ruler (key R) and measure it from top to bottom.'],
      chiede: 'How many millimetres tall is it?', aiuto: 'The right kidney is on the left of the image. The mass is darker than the cortex hugging it: measure only the dark part. The right coronal is about halfway.',
      basso: 'Too small: you may not be on the coronal where it is largest.', alto: 'Too large: you may have included the kidney.',
      perla: 'Between 6 and 7 cm. At histology it was a 6.6 cm chromophobe renal cell carcinoma. The parenchyma hugging the mass (“claw sign”) tells you it arises from the kidney.' } },
];
export const CODICE = '4729';   // dalla testa ai piedi: encefalo, torace, addome, bacino
export function numero(t) { const m = /-?\d+(?:[.,]\d+)?/.exec(String(t).trim()); return m ? +m[0].replace(',', '.') : NaN; }
// 'ok' oppure la chiave del messaggio da mostrare
export function controlla(e, r) {
  if (e.tipo === 'scelta') return r === e.giusta ? 'ok' : 'no';
  if (e.tipo === 'immagine') { if (r.totale !== e.totale) return 'altra'; r = r.n; } else { r = numero(r); if (e.unita === 'mm' && r >= 5 && r <= 7.8) r *= 10; }   // 6,1 cm vale 61 mm
  return Number.isNaN(r) ? 'vuoto' : r < e.min ? 'basso' : r > e.max ? 'alto' : 'ok';
}
