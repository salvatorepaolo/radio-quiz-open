// TC delle coronarie (25/12/2026), #/tc-coronarie: i casi di angio-TC coronarica, come si legge l'esame con gli strumenti del
// visualizzatore e che cosa gli strumenti non fanno. Le coronarografie sono in fondo, per confronto. Niente import './app.js'.
import { EN } from './i18n.js';
import { cuore, passi, coronarografia } from './tc-coronarie-disegni.js';
const L = (it, en) => (EN ? en : it);
export const eTcCoronarie = (c) => c?.distretto === 'Cuore' && c.modalita === 'TC';
const eCoronarografia = (c) => c?.distretto === 'Cuore' && c.modalita === 'Angiografia';
const STILE = `.tcc{display:flex;flex-direction:column;gap:18px}.tcc h1,.tcc h2,.tcc p,.tcc ol,.tcc ul{margin:0}.tcc>p{max-width:80ch}.tcc h2{font-size:1.2rem}
.tcc-passi{list-style:none;padding:0;display:grid;grid-template-columns:repeat(auto-fit,minmax(260px,1fr));gap:12px;counter-reset:p}.tcc-passi li{counter-increment:p;border:1px solid var(--bord,#d7dde6);border-radius:14px;padding:12px 14px;background:var(--pan,#fff);display:flex;flex-direction:column;gap:5px}
.tcc-passi b::before{content:counter(p) ". "}.tcc-passi li{overflow:hidden;padding:0 0 14px}.tcc-passi li>:not(svg){margin:0 14px}.tcc-passi svg{width:100%;height:auto;display:block;margin-bottom:6px}
.tcc-testa{display:grid;grid-template-columns:minmax(0,1fr) minmax(300px,440px);gap:8px 32px;align-items:center;border-radius:22px;padding:22px 28px;color:#f2f7fa;background:radial-gradient(circle at 78% 45%,#23485a,#10283a 55%,#0b1c29)}.tcc-testa h1{font-size:clamp(1.7rem,3.4vw,2.6rem);line-height:1.15;color:#fff}.tcc-testa>div{display:flex;flex-direction:column;gap:16px}.tcc-testa p{font-size:1.08rem;line-height:1.5}.tcc-testa svg{width:100%;height:auto;display:block}.tcc-testa small{color:#c3d3dd}
.tcc-testa .tcc-via{align-self:flex-start;display:inline-flex;align-items:center;min-height:48px;padding:0 22px;border-radius:999px;background:#ffc66b;color:#2a1a00;font-weight:700;text-decoration:none}.tcc-testa .tcc-via:hover{background:#ffd48e}
.tcc-flusso path{stroke-dasharray:7 93;animation:tcc-f 2.8s linear infinite}@keyframes tcc-f{from{stroke-dashoffset:100}to{stroke-dashoffset:0}}@media(prefers-reduced-motion:reduce){.tcc-flusso{display:none}}
.tcc .lista{grid-template-columns:repeat(auto-fill,minmax(min(100%,220px),1fr))}.tcc .card{overflow:hidden}.tcc-foto{display:block;margin:-16px -16px 12px;aspect-ratio:5/3;background:#0b0e14}.tcc-foto img,.tcc-foto svg{width:100%;height:100%;object-fit:cover;display:block}.tcc .badge.tcia{background:none;border:1px solid var(--bord,#d7dde6);color:inherit;font-weight:500;margin-left:6px}
@media(max-width:760px){.tcc-testa{grid-template-columns:1fr;padding:20px 18px}.tcc-testa svg{max-width:400px;margin:0 auto}}
.tcc-passi small{color:var(--muto,#5b6472);font-size:.86rem}.tcc-limiti{border-left:3px solid #d99b1b;padding:4px 14px}.tcc-limiti ul{padding-left:1.1em;display:flex;flex-direction:column;gap:4px}`;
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
  const vede = (c) => c.visibile !== false || A.AUTORE, tutti = A.ELENCO.filter((c) => eTcCoronarie(c) && vede(c)), co = A.ELENCO.filter((c) => eCoronarografia(c) && vede(c));
  const ordine = ['Base', 'Intermedio', 'Avanzato']; tutti.sort((a, b) => ordine.indexOf(a.difficolta) - ordine.indexOf(b.difficolta) || a.id.localeCompare(b.id));
  // 25/12: i casi di coronarie lo dicono nel titolo (italiano e inglese); gli altri sono cardiopatie congenite, con la diagnosi dell'archivio
  const tc = tutti.filter((c) => /coronar/i.test(c.titolo)), cong = tutti.filter((c) => !tc.includes(c));
  const bozze = tutti.filter((c) => c.visibile === false).length, lista = (l) => `<div class="lista">${l.map(A.cardCaso).join('')}</div>`;
  const primo = tc.find((c) => c.visibile !== false) || tc[0], dis = passi(L);
  corpo.innerHTML = `<div class="tcc"><section class="tcc-testa"><div><h1>${L('TC delle coronarie', 'Coronary CT')}</h1>
    <p>${L('Impara a leggere un’angio-TC coronarica su esami veri: scorri le immagini, distendi i vasi e scrivi il referto.', 'Learn to read a coronary CT angiogram on real exams: scroll the images, straighten the vessels and write the report.')}</p>
    ${primo ? `<a class="tcc-via" href="#/caso/${encodeURIComponent(primo.id)}">${L('Comincia dal primo caso', 'Start with the first case')}</a>` : ''}
    <small>${L('Disegno schematico, visto da davanti: la destra del paziente è a sinistra.', 'Schematic drawing seen from the front: the patient’s right is on the left.')}</small></div>${cuore(L)}</section>
    ${bozze ? `<p class="tcc-limiti">${L(`Bozze: ${bozze}. Le vedono solo gli autori, finché i dubbi sulle immagini non sono risolti.`, `Drafts: ${bozze}. Only authors see them, until the doubts about the images are resolved.`)}</p>` : ''}
    ${tc.length > 1 ? `<p class="tcc-limiti">${L('I reperti dei casi «TC delle coronarie» sono stati letti con l’intelligenza artificiale e non ancora verificati da un radiologo. L’archivio non riporta la diagnosi: per questo non trovi una percentuale di stenosi. Se vedi un errore, segnalalo.', 'The findings of the "Coronary CT" cases were read with artificial intelligence and have not yet been verified by a radiologist. The archive does not report the diagnosis: that is why no stenosis percentage is given. If you see an error, please report it.')}</p>` : ''}
    <h2>${L('Casi', 'Cases')}</h2>${tc.length ? lista(tc) + `<p class="muted small">${L('Nelle miniature: immagini vere degli esami, dall’archivio ImageCAS e da altri archivi pubblici con licenza non commerciale. La fonte completa è nella correzione del caso.', 'Thumbnails: real images of the exams, from ImageCAS and other public archives under a non-commercial licence. The full source is in the case correction.')}</p>` : `<p class="muted">${L('Nessun caso disponibile.', 'No cases available.')}</p>`}
    ${cong.length ? `<h2>${L('Cuore e grossi vasi: cardiopatie congenite', 'Heart and great vessels: congenital heart disease')}</h2>${lista(cong)}<p class="muted small">${L('La diagnosi viene dall’archivio ImageCHD (licenza non commerciale). I reperti sono stati letti con l’intelligenza artificiale e non ancora verificati da un radiologo.', 'The diagnosis comes from the ImageCHD archive (non-commercial licence). The findings were read with artificial intelligence and have not yet been verified by a radiologist.')}</p>` : ''}
    <h2>${L('Come si legge, in sei passi', 'How to read it, in six steps')}</h2>
    <ol class="tcc-passi">${PASSI().map(([t, x, s], n) => `<li>${dis[n]}<b>${t}</b><span>${x}</span><small>${s}</small></li>`).join('')}</ol>
    <div class="tcc-limiti"><b>${L('Che cosa sapere degli strumenti', 'What to know about the tools')}</b><ul>
      <li>${L('Servono per esercitarsi, non per refertare pazienti: non sono un dispositivo medico.', 'They are for practice, not for reporting patients: they are not a medical device.')}</li>
      <li>${L('La stenosi è una misura automatica: controllala sempre nella CPR. Nei vasi sani lo strumento può leggere fino a circa il 35%. Il computer riconosce solo la placca calcifica: quella non calcifica devi cercarla tu.', 'Stenosis is an automatic measurement: always check it on the CPR. In healthy vessels the tool can read up to about 35%. The computer recognises only calcified plaque: you must look for non-calcified plaque yourself.')}</li>
      <li>${L('L’albero coronarico disegnato dall’IA può saltare rami o prendere vene: si corregge con pennello e gomma.', 'The coronary tree drawn by AI may miss branches or include veins: correct it with brush and eraser.')}</li>
      <li>${L('Il punteggio del calcio richiede una serie senza contrasto, che in questi casi non c’è.', 'The calcium score needs a series without contrast, which these cases do not have.')}</li></ul></div>
    ${co.length ? `<h2>${L('Per confronto: la coronarografia', 'For comparison: invasive coronary angiography')}</h2>${lista(co)}` : ''}</div>`;
  // miniature: esami veri (img/coronarie, solo sul sito: casi non commerciali), a un livello lontano dal reperto; dove mancano, niente riquadro
  corpo.querySelectorAll('.card').forEach((x) => { const f = Object.assign(document.createElement('span'), { className: 'tcc-foto' });
    if (co.some((c) => c.id === x.dataset.id)) f.innerHTML = coronarografia(L);
    else { const i = Object.assign(new Image(), { alt: '', width: 720, height: 432, onerror: () => f.remove() }); i.src = `img/coronarie/${x.dataset.id}.webp`; f.append(i); }
    x.prepend(f); });
  corpo.querySelector('.tcc-via')?.addEventListener('click', () => { A.scriviSessione('quiz-casuale', null); A.scriviSessione('quiz-giro', null); });
  corpo.querySelectorAll('.card').forEach((x) => { x.onclick = (e) => { if (e.target.closest('a.no-apri')) return; A.scriviSessione('quiz-casuale', null); A.scriviSessione('quiz-giro', null); location.hash = `#/caso/${x.dataset.id}`; }; });
}
