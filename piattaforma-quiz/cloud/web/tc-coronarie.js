// TC delle coronarie (25/12/2026), #/tc-coronarie: i casi di angio-TC coronarica, come si legge l'esame con gli strumenti del
// visualizzatore e che cosa gli strumenti non fanno. Le coronarografie sono in fondo, per confronto. Niente import './app.js'.
import { EN } from './i18n.js';
const L = (it, en) => (EN ? en : it);
export const eTcCoronarie = (c) => c?.distretto === 'Cuore' && c.modalita === 'TC';
const eCoronarografia = (c) => c?.distretto === 'Cuore' && c.modalita === 'Angiografia';
const STILE = `.tcc{display:flex;flex-direction:column;gap:18px}.tcc h1,.tcc h2,.tcc p,.tcc ol,.tcc ul{margin:0}.tcc>p{max-width:80ch}.tcc h2{font-size:1.2rem}
.tcc-passi{list-style:none;padding:0;display:grid;grid-template-columns:repeat(auto-fit,minmax(260px,1fr));gap:12px;counter-reset:p}.tcc-passi li{counter-increment:p;border:1px solid var(--bord,#d7dde6);border-radius:14px;padding:12px 14px;background:var(--pan,#fff);display:flex;flex-direction:column;gap:5px}
.tcc-passi b::before{content:counter(p) ". "}.tcc-passi small{color:var(--muto,#5b6472);font-size:.86rem}.tcc-limiti{border-left:3px solid #d99b1b;padding:4px 14px}.tcc-limiti ul{padding-left:1.1em;display:flex;flex-direction:column;gap:4px}`;
const PASSI = () => [
  [L('Controlla la qualità', 'Check the quality'), L('Il contrasto nelle coronarie deve essere ben chiaro e i vasi nitidi. Se un tratto è mosso o troppo piccolo, scrivi «non valutabile».', 'Contrast in the coronary arteries must be bright and the vessels sharp. If a segment is blurred or too small, write "not assessable".'), L('Scorri le immagini, misura la densità con una ROI', 'Scroll the images, measure density with an ROI')],
  [L('Trova le origini', 'Find the origins'), L('Un ostio dal seno sinistro, uno dal destro. Poi guarda dove passano i vasi.', 'One ostium from the left sinus, one from the right. Then look at where the vessels run.'), L('Immagini assiali, MPR + 3D', 'Axial images, MPR + 3D')],
  [L('Decidi la dominanza', 'Decide dominance'), L('Quale vaso dà il ramo che corre sotto il cuore, tra i due ventricoli?', 'Which vessel gives the branch running under the heart, between the two ventricles?'), L('Immagini assiali basse', 'Lower axial images')],
  [L('Distendi un vaso alla volta', 'Straighten one vessel at a time'), L('Clicca alcuni punti lungo il vaso: il visualizzatore lo raddrizza.', 'Click a few points along the vessel: the viewer straightens it.'), L('MPR + 3D, pulsante CPR', 'MPR + 3D, CPR button')],
  [L('Cerca placche e restringimenti', 'Look for plaques and narrowing'), L('Allarga la finestra se c’è calcio: sembra sempre più grande di quello che è. Misura nella sezione perpendicolare.', 'Widen the window if there is calcium: it always looks larger than it is. Measure in the perpendicular section.'), L('CPR, «Analisi del vaso»', 'CPR, "Vessel analysis"')],
  [L('Scrivi il referto', 'Write the report'), L('Vaso per vaso, poi la categoria CAD-RADS e ciò che non hai potuto valutare.', 'Vessel by vessel, then the CAD-RADS category and what you could not assess.'), L('Modello «TC coronarica (CAD-RADS 2.0)»', '"Coronary CT (CAD-RADS 2.0)" template')],
];
export function apri(corpo, A) {
  if (!document.getElementById('stile-tcc')) document.head.append(Object.assign(document.createElement('style'), { id: 'stile-tcc', textContent: STILE }));
  const vede = (c) => c.visibile !== false || A.AUTORE, tc = A.ELENCO.filter((c) => eTcCoronarie(c) && vede(c)), co = A.ELENCO.filter((c) => eCoronarografia(c) && vede(c));
  const ordine = ['Base', 'Intermedio', 'Avanzato']; tc.sort((a, b) => ordine.indexOf(a.difficolta) - ordine.indexOf(b.difficolta) || a.id.localeCompare(b.id));
  const bozze = tc.filter((c) => c.visibile === false).length, lista = (l) => `<div class="lista">${l.map(A.cardCaso).join('')}</div>`;
  corpo.innerHTML = `<div class="tcc"><h1>${L('TC delle coronarie', 'Coronary CT')}</h1>
    <p>${L('Impara a leggere un’angio-TC coronarica su esami veri: scorri le immagini, distendi i vasi e scrivi il referto.', 'Learn to read a coronary CT angiogram on real exams: scroll the images, straighten the vessels and write the report.')}</p>
    ${bozze ? `<p class="tcc-limiti">${L(`${bozze} casi sono bozze: li vedono solo gli autori. Prima di pubblicarli li deve leggere un radiologo.`, `${bozze} cases are drafts: only authors see them. A radiologist must read them before publication.`)}</p>` : ''}
    ${tc.length > 1 ? `<p class="tcc-limiti">${L('I reperti dei casi «TC delle coronarie» sono stati letti con l’intelligenza artificiale e non ancora verificati da un radiologo. L’archivio non riporta la diagnosi: per questo non trovi una percentuale di stenosi. Se vedi un errore, segnalalo.', 'The findings of the "Coronary CT" cases were read with artificial intelligence and have not yet been verified by a radiologist. The archive does not report the diagnosis: that is why no stenosis percentage is given. If you see an error, please report it.')}</p>` : ''}
    <h2>${L('Casi', 'Cases')}</h2>${tc.length ? lista(tc) : `<p class="muted">${L('Nessun caso disponibile.', 'No cases available.')}</p>`}
    <h2>${L('Come si legge, in sei passi', 'How to read it, in six steps')}</h2>
    <ol class="tcc-passi">${PASSI().map(([t, x, s]) => `<li><b>${t}</b><span>${x}</span><small>${s}</small></li>`).join('')}</ol>
    <div class="tcc-limiti"><b>${L('Che cosa sapere degli strumenti', 'What to know about the tools')}</b><ul>
      <li>${L('Servono per esercitarsi, non per refertare pazienti: non sono un dispositivo medico.', 'They are for practice, not for reporting patients: they are not a medical device.')}</li>
      <li>${L('Stenosi e placca sono misure automatiche: controlla sempre il contorno del vaso. Le placche lunghe possono risultare più piccole del vero.', 'Stenosis and plaque are automatic measurements: always check the vessel contour. Long plaques may appear smaller than they are.')}</li>
      <li>${L('L’albero coronarico disegnato dall’IA può saltare rami o prendere vene: si corregge con pennello e gomma.', 'The coronary tree drawn by AI may miss branches or include veins: correct it with brush and eraser.')}</li>
      <li>${L('Il punteggio del calcio richiede una serie senza contrasto, che in questi casi non c’è.', 'The calcium score needs a series without contrast, which these cases do not have.')}</li></ul></div>
    ${co.length ? `<h2>${L('Per confronto: la coronarografia', 'For comparison: invasive coronary angiography')}</h2>${lista(co)}` : ''}</div>`;
  corpo.querySelectorAll('.card').forEach((x) => { x.onclick = (e) => { if (e.target.closest('a.no-apri')) return; A.scriviSessione('quiz-casuale', null); A.scriviSessione('quiz-giro', null); location.hash = `#/caso/${x.dataset.id}`; }; });
}
