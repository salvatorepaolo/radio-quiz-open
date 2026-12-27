// SPDX-License-Identifier: EUPL-1.2
// «Dove sei?» (26/12/2026): ritrova nell'esame l'immagine da cui viene il ritaglio. Esami, punti, calendario e conto dei punti.
// totale: immagini della serie · passo: mm tra un'immagine e l'altra · verso: 1 se l'immagine 1 è verso la testa, -1 se è verso i piedi
// serie: posizione delle serie valide nell'elenco del visualizzatore (due quando sono lo stesso volume a dose diversa)
// punti: [immagine da 1, struttura it, spiegazione it, struttura en, spiegazione en]; ritaglio in <numero del caso>-<immagine>.webp
export const SECONDI = 60, AL_GIORNO = 5, INIZIO = '2026-12-26';
export const ESAMI = [
  { caso: 'caso-tcia-090', totale: 154, passo: 3, verso: 1, serie: [0, 1], it: 'TC dell\'addome e del bacino', en: 'CT of the abdomen and pelvis', punti: [
    [127, 'Testa del femore sinistro nell\'acetabolo.', 'Un osso rotondo dentro una coppa: è l\'anca. La sinistra del paziente sta alla tua destra.', 'Left femoral head in the acetabulum.', 'A round bone inside a cup: it is the hip. The patient\'s left is on your right.'],
    [134, 'Sinfisi pubica.', 'Le due ossa pubiche quasi si toccano davanti, sulla linea mediana.', 'Pubic symphysis.', 'The two pubic bones almost touch in front, on the midline.'],
    [101, 'Sacro con le due articolazioni sacro-iliache.', 'Il sacro sta come un cuneo tra le due ossa iliache.', 'Sacrum with both sacroiliac joints.', 'The sacrum sits like a wedge between the two iliac bones.'],
    [21, 'Cupola del diaframma destro, con la vena cava.', 'La parte più alta del fegato spunta tonda in mezzo al polmone; accanto c\'è la cava, luminosa.', 'Dome of the right diaphragm, with the vena cava.', 'The top of the liver appears as a disc within the lung; the bright vena cava lies next to it.'],
    [61, 'Ilo del rene destro.', 'Il rene ha la forma di una C aperta verso la colonna: lì entrano ed escono i vasi.', 'Right renal hilum.', 'The kidney looks like a C open towards the spine: vessels enter and leave there.']] },
  { caso: 'caso-tcia-091', totale: 351, passo: 1, verso: 1, serie: [0, 1], it: 'TC del torace', en: 'CT of the chest', punti: [
    [77, 'Arco dell\'aorta.', 'Una banda obliqua che passa a sinistra della trachea, dal davanti al dietro.', 'Aortic arch.', 'An oblique band passing to the left of the trachea, from front to back.'],
    [103, 'Biforcazione della trachea (carena).', 'La trachea si allarga e si divide nei due bronchi principali.', 'Tracheal bifurcation (carina).', 'The trachea widens and splits into the two main bronchi.'],
    [31, 'Spalla destra: testa dell\'omero e glenoide.', 'La testa dell\'omero, rotonda, guarda la glenoide della scapola.', 'Right shoulder: humeral head and glenoid.', 'The round humeral head faces the glenoid of the scapula.'],
    [47, 'Estremità interne delle clavicole.', 'Le due clavicole si avvicinano allo sterno, davanti alla trachea.', 'Medial ends of the clavicles.', 'The two clavicles approach the sternum, in front of the trachea.'],
    [333, 'Ilo del rene sinistro, senza contrasto.', 'Anche una TC del torace arriva ai reni: senza contrasto il rene è grigio come i muscoli.', 'Left renal hilum, without contrast.', 'A chest CT can reach the kidneys: without contrast the kidney is as grey as muscle.']] },
  { caso: 'caso-tcia-062', totale: 146, passo: 1, verso: 1, serie: [1], it: 'RM dell\'encefalo, T1 dopo contrasto', en: 'MRI of the brain, post-contrast T1', punti: [
    [70, 'Corpi dei ventricoli laterali.', 'Due fessure scure ai lati della linea mediana: il liquor è nero in T1.', 'Bodies of the lateral ventricles.', 'Two dark clefts on either side of the midline: CSF is black on T1.'],
    [122, 'Quarto ventricolo, tra ponte e cervelletto.', 'Una piccola cavità scura sulla linea mediana, dietro al tronco encefalico.', 'Fourth ventricle, between pons and cerebellum.', 'A small dark cavity on the midline, behind the brainstem.'],
    [84, 'Bulbo oculare destro.', 'Il vitreo è scuro in T1; dietro si vede il grasso dell\'orbita, chiaro.', 'Right eyeball.', 'The vitreous is dark on T1; behind it lies the bright orbital fat.'],
    [108, 'Sella turcica, tra i due seni cavernosi.', 'Il seno sfenoidale, pieno d\'aria, è nero; dietro ci sono i seni cavernosi, che prendono contrasto.', 'Sella turcica, between the two cavernous sinuses.', 'The air-filled sphenoid sinus is black; behind it are the enhancing cavernous sinuses.'],
    [142, 'Bulbo e parte bassa del cervelletto.', 'Il tronco è diventato piccolo; davanti ci sono le due arterie vertebrali.', 'Medulla and lower cerebellum.', 'The brainstem has become small; the two vertebral arteries lie in front.']] },
  { caso: 'caso-tcia-028', totale: 85, passo: 5, verso: 1, serie: [0], it: 'TC dell\'addome', en: 'CT of the abdomen', punti: [
    [74, 'Testa del femore destro nell\'acetabolo.', 'La destra del paziente sta alla tua sinistra.', 'Right femoral head in the acetabulum.', 'The patient\'s right is on your left.'],
    [80, 'Sinfisi pubica.', 'Le due ossa pubiche formano una V rovesciata davanti alla vescica e all\'uretra.', 'Pubic symphysis.', 'The two pubic bones form an upside-down V in front of the bladder and urethra.'],
    [19, 'Corpo e coda del pancreas.', 'Una banda obliqua dietro allo stomaco e davanti ai grandi vasi.', 'Body and tail of the pancreas.', 'An oblique band behind the stomach and in front of the great vessels.'],
    [41, 'Ombelico.', 'La pelle rientra fino alla parete muscolare. Di solito è vicino al livello della biforcazione dell\'aorta.', 'Umbilicus.', 'The skin dips down to the muscular wall. It is usually near the level of the aortic bifurcation.'],
    [30, 'Ilo del rene sinistro, con la vena renale.', 'Il rene si vede in molte immagini: è la vena che esce verso la cava a dirti quella giusta.', 'Left renal hilum, with the renal vein.', 'The kidney is visible on many images: the vein heading to the vena cava tells you which one is right.']] },
  { caso: 'caso-tcia-118', totale: 260, passo: 2, verso: 1, serie: [0], it: 'Angio-TC dal torace al bacino', en: 'CT angiography from chest to pelvis', punti: [
    [250, 'Testa del femore sinistro nell\'acetabolo.', 'La finestra per l\'osso fa vedere la corticale come una linea sottile.', 'Left femoral head in the acetabulum.', 'The bone window shows the cortex as a thin line.'],
    [38, 'Biforcazione della trachea (carena).', 'L\'aria della trachea si è appena divisa in due: sono i bronchi principali.', 'Tracheal bifurcation (carina).', 'The air of the trachea has just split in two: these are the main bronchi.'],
    [215, 'Articolazione sacro-iliaca destra.', 'L\'ala iliaca sottile incontra il sacro; davanti c\'è il colon.', 'Right sacroiliac joint.', 'The thin iliac wing meets the sacrum, with the colon in front.'],
    [80, 'Atrio e ventricolo sinistro.', 'Il ventricolo sinistro ha la parete più spessa; l\'atrio sta dietro, vicino alla colonna.', 'Left atrium and left ventricle.', 'The left ventricle has the thicker wall; the atrium lies behind, near the spine.'],
    [159, 'Ilo del rene destro.', 'Al centro del rene c\'è un punto molto chiaro: è contrasto già eliminato nelle vie urinarie.', 'Right renal hilum.', 'The very bright spot in the middle of the kidney is contrast already excreted into the urinary tract.']] },
  { caso: 'caso-tcia-048', totale: 197, passo: 1, verso: -1, serie: [0], finestra: true, it: 'Angio-TC del torace', en: 'CT angiography of the chest', punti: [
    [160, 'Arco dell\'aorta.', 'Un ovale allungato e luminoso accanto alla trachea.', 'Aortic arch.', 'A long bright oval next to the trachea.'],
    [182, 'Manubrio dello sterno.', 'L\'osso largo davanti ai grandi vasi che salgono verso il collo e le braccia.', 'Manubrium of the sternum.', 'The wide bone in front of the great vessels going up to the neck and arms.'],
    [10, 'Stomaco pieno d\'aria.', 'Il paziente è supino: l\'aria sale davanti e il liquido resta dietro.', 'Air-filled stomach.', 'The patient lies supine: air rises to the front and fluid stays behind.'],
    [84, 'Cuore, con il setto tra i due ventricoli.', 'Il contrasto è ancora soprattutto nelle cavità destre: è un esame per le arterie polmonari.', 'Heart, with the septum between the two ventricles.', 'Contrast is still mostly in the right chambers: this scan targets the pulmonary arteries.'],
    [97, 'Cupola del diaframma destro.', 'Il disco grigio in mezzo al polmone è la cima del fegato.', 'Dome of the right diaphragm.', 'The grey disc within the lung is the top of the liver.']] },
  { caso: 'caso-tcia-060', totale: 145, passo: 1, verso: 1, serie: [1], it: 'RM dell\'encefalo, T2', en: 'MRI of the brain, T2', punti: [
    [68, 'Corpi dei ventricoli laterali.', 'In T2 il liquor è bianco: i due ventricoli formano una X allungata.', 'Bodies of the lateral ventricles.', 'On T2, CSF is white: the two ventricles form a stretched X.'],
    [124, 'Quarto ventricolo, tra ponte e cervelletto.', 'La cavità bianca sulla linea mediana, dietro al tronco encefalico.', 'Fourth ventricle, between pons and cerebellum.', 'The white cavity on the midline, behind the brainstem.'],
    [105, 'Bulbo oculare sinistro.', 'Il vitreo è chiaro in T2, come il liquor.', 'Left eyeball.', 'The vitreous is bright on T2, like CSF.'],
    [101, 'Mesencefalo, circondato dalle cisterne.', 'Il liquor delle cisterne disegna il contorno dei peduncoli cerebrali.', 'Midbrain, surrounded by the cisterns.', 'CSF in the cisterns outlines the cerebral peduncles.'],
    [84, 'Nuclei della base e talami.', 'Stanno tra i corni frontali, davanti, e i trigoni dei ventricoli laterali, dietro.', 'Basal ganglia and thalami.', 'They lie between the frontal horns, in front, and the atria of the lateral ventricles, behind.']] },
  { caso: 'caso-tcia-103', totale: 389, passo: 1.25, verso: 1, serie: [0], it: 'TC dell\'addome e del bacino (caso simulato: aria aggiunta al computer)', en: 'CT of the abdomen and pelvis (simulated case: air added by computer)', punti: [
    [119, 'Origine dell\'arteria mesenterica superiore dall\'aorta.', 'L\'arteria esce in avanti dall\'aorta e passa dietro alla vena splenica.', 'Origin of the superior mesenteric artery from the aorta.', 'The artery leaves the aorta forwards and passes behind the splenic vein.'],
    [355, 'Sinfisi pubica.', 'Le due ossa pubiche, una di fronte all\'altra, con la cartilagine in mezzo.', 'Pubic symphysis.', 'The two pubic bones face each other, with cartilage in between.'],
    [254, 'Sacro con le due articolazioni sacro-iliache.', 'Ai lati del sacro si vedono le due rime articolari, sottili e oblique.', 'Sacrum with both sacroiliac joints.', 'On either side of the sacrum you see the two thin, oblique joint spaces.'],
    [203, 'Ombelico.', 'La pelle rientra sulla linea mediana, davanti ai muscoli retti.', 'Umbilicus.', 'The skin dips on the midline, in front of the rectus muscles.'],
    [372, 'Ramo ischio-pubico destro.', 'L\'osso obliquo che unisce ischio e pubis, sotto la sinfisi.', 'Right ischiopubic ramus.', 'The oblique bone joining ischium and pubis, below the symphysis.']] },
];
// una prova: l'esame e il suo punto k
export function prova(e, k) { const x = ESAMI[e], [n, a, b, c, d] = x.punti[k]; return { ...x, id: `${x.caso}/${n}`, n, img: `${x.caso.slice(-3)}-${n}.webp`, it: { zona: x.it, che: a, perche: b }, en: { zona: x.en, che: c, perche: d } }; }
export const oggi = (d = new Date()) => d.toLocaleDateString('sv-SE', { timeZone: 'Europe/Rome' });
export const numeroGiorno = (g) => Math.round((Date.parse(g + 'T12:00:00Z') - Date.parse(INIZIO + 'T12:00:00Z')) / 864e5);
// Prova del giorno, uguale per tutti: 5 esami diversi. In 8 giorni escono tutti i 40 punti una volta sola; poi si ricomincia
// con abbinamenti diversi, e un punto non torna prima di 5 giorni. Le strutture simili (anca, sinfisi, reni…) hanno lo stesso
// posto k in esami diversi: così non capitano mai nella stessa prova.
const SALTI = [0, 1, 2, 3, 5];
export function delGiorno(g) {
  const d = numeroGiorno(g), E = ESAMI.length, c = Math.floor(d / E), t = ((d % E) + E) % E, m = (a, b) => ((a % b) + b) % b;
  const l = SALTI.map((_, k) => prova(m(t + SALTI[m(k + c, SALTI.length)], E), k)), giro = m(d, l.length); return [...l.slice(giro), ...l.slice(0, giro)];
}
// allenamento: 5 esami a caso, senza i punti della prova di oggi
export function allenamento(g, caso = Math.random) {
  const no = new Set(delGiorno(g).map((p) => p.id)), e = ESAMI.map((_, i) => i); for (let i = e.length - 1; i > 0; i--) { const j = Math.floor(caso() * (i + 1)); [e[i], e[j]] = [e[j], e[i]]; }
  return e.slice(0, AL_GIORNO).map((i) => { const l = ESAMI[i].punti.map((_, k) => prova(i, k)).filter((p) => !no.has(p.id)); return l[Math.floor(caso() * l.length)]; });
}
// giorni di fila giocati, fino a oggi (o a ieri, se oggi non si è ancora giocato)
export function diFila(giorni, g) { const c = new Set(giorni.map(numeroGiorno)); let d = numeroGiorno(g), n = 0; if (!c.has(d)) d--; while (c.has(d)) { n++; d--; } return n; }
// distanza in mm lungo il corpo (negativa: verso la testa); null se nel riquadro attivo c'è un'altra serie o un altro piano
export function distanza(p, r) { return !r || r.totale !== p.totale || !(r.n >= 1 && r.n <= p.totale) || (r.serie != null && !p.serie.includes(r.serie)) ? null : (r.n - p.n) * p.passo * p.verso || 0; }
// 100 punti entro un'immagine o 3 mm, poi scendono: più l'esame è lungo, più il margine è largo
export function punti(p, mm) { if (mm === null) return 0; const fuori = Math.max(0, Math.abs(mm) - Math.max(3, p.passo)); return Math.round(100 * Math.exp(-fuori / (p.totale * p.passo * 0.08))); }
export const colore = (x) => (x >= 90 ? '🟩' : x >= 50 ? '🟨' : x > 5 ? '🟧' : '🟥');
