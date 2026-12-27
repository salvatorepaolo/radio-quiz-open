// SPDX-License-Identifier: EUPL-1.2
// Guida al visualizzatore per le TC del cuore (27/12/2026): una striscia sopra le immagini, un passo alla volta, con «Mostrami» che
// indica il comando vero. Parla solo di come si usa il visualizzatore, mai del reperto: si vede anche prima della risposta.
// Si apre da sola alla prima TC del cuore; dopo «✕» resta il pulsante «❔ Guida cuore». Niente import './app.js'.
import { EN } from './i18n.js';
const L = (it, en) => (EN ? en : it), VISTA = 'rq-guida-cardio', $ = (s) => document.querySelector(s);
const STILE = `#gcar{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:4px 14px;align-items:center;margin:6px 0;padding:8px 12px;border-radius:12px;background:#10283a;color:#f2f7fa;border:1px solid #2d5870;font-size:.95rem;line-height:1.4}
#gcar[hidden]{display:none}#gcar b{color:#ffc66b}#gcar p{margin:0;max-width:110ch}#gcar .gc-tasti{display:flex;gap:6px;align-items:center;flex-wrap:wrap;justify-content:flex-end}#gcar button{min-height:36px}#gcar .gc-esito{grid-column:1/-1;color:#c3d3dd;font-size:.88rem}#gcar .gc-esito:empty{display:none}
.gc-qui{outline:3px solid #ffc66b!important;outline-offset:3px;border-radius:6px;scroll-margin:80px 8px;animation:gc-qui 1s ease-in-out 5}@keyframes gc-qui{50%{outline-color:transparent}}@media(prefers-reduced-motion:reduce){.gc-qui{animation:none}}
#gcar.gc-invito [data-gc="prima"],#gcar.gc-invito [data-gc="dopo"]{display:none}
@media(max-width:700px){.barra-unica #btn-guida-cardio{order:-2;flex:none}#gcar.gc-invito{grid-template-columns:minmax(0,1fr) auto}#gcar{font-size:.9rem;grid-template-columns:1fr}#gcar .gc-tasti{justify-content:flex-start}#gcar button{min-height:44px}}`;
// checkVisibility: il contenuto di un menu chiuso ha comunque un rettangolo
const vede = (e) => !!e && (e.checkVisibility ? e.checkVisibility({ visibilityProperty: true }) : true) && e.getClientRects().length > 0 && !e.closest('details:not([open])>:not(summary)');
const attesa = (ms) => new Promise((ok) => setTimeout(ok, ms));
const tocco = () => matchMedia('(pointer: coarse)').matches;
// passo: titolo, testo, comando da indicare; vista «2d» o «mpr» = dove sta il comando; manca = che cosa dire se il comando non c'è ancora
function passi(coro, fasi) {
  const p = [
    { t: L('Scorri le immagini', 'Scroll the images'), x: tocco() ? L('Un dito su e giù per scorrere, due dita che si allargano per ingrandire. Parti dall’alto e segui aorta, atri e ventricoli fino all’apice.', 'One finger up and down to scroll, two fingers spreading to zoom. Start at the top and follow aorta, atria and ventricles down to the apex.') : L('Rotellina, o tasto sinistro trascinato, per scorrere. Doppio clic: ingrandisce il riquadro. Parti dall’alto e segui aorta, atri e ventricoli fino in basso.', 'Wheel, or left button drag, to scroll. Double click enlarges the pane. Start at the top and follow aorta, atria and ventricles all the way down.'), v: '2d', d: '#stage' },
    { t: L('Regola la finestra', 'Set the window'), x: L('Il contrasto è molto denso: serve una finestra larga, altrimenti cavità e calcio sembrano la stessa macchia bianca. Scegli «Angio con calcificazioni / stent», poi ritocca ', 'Contrast is very dense: you need a wide window, otherwise chambers and calcium look like the same white blob. Pick the angio preset for calcifications / stents, then adjust ') + (tocco() ? L('con due dita trascinate insieme.', 'by dragging two fingers together.') : L('con il tasto destro trascinato.', 'by dragging with the right button.')), v: '2d', d: '#preset' },
    { t: L('Guarda il cuore nei tre piani', 'See the heart in three planes'), x: L('«MPR + 3D» ricostruisce i piani sagittale e coronale. Trascina le linee per spostarti e le maniglie per inclinare i piani: così ottieni l’asse lungo e l’asse corto del cuore.', '"MPR + 3D" rebuilds the sagittal and coronal planes. Drag the lines to move and the handles to tilt the planes: this gives you the long and short axis of the heart.'), v: '', d: '#modo-mpr' },
  ];
  p.push(coro
    ? { t: L('Accendi il 3D', 'Turn on 3D'), x: L('Dal menu del 3D scegli «Cuore e coronarie». Trascina per girarlo: serve a orientarsi e a vedere origine e decorso dei vasi, non a misurare una stenosi.', 'From the 3D menu choose "Heart and coronaries". Drag to rotate it: it is for orientation and to see the origin and course of the vessels, not to measure a stenosis.'), v: 'mpr', d: '#mpr-preset' }
    : { t: L('Accendi il 3D', 'Turn on 3D'), x: L('Dal menu del 3D scegli un preset per il cuore o per i vasi del torace. Trascina per girarlo: ti aiuta a capire come cavità e grossi vasi si collegano.', 'From the 3D menu choose a preset for the heart or the chest vessels. Drag to rotate it: it helps you understand how chambers and great vessels connect.'), v: 'mpr', d: '#mpr-preset' });
  if (coro) p.push(
    { t: L('Distendi un vaso (CPR)', 'Straighten a vessel (CPR)'), x: L('Nel menu «⚙ Avanzate» premi CPR, clicca l’inizio del vaso, qualche punto lungo il percorso e la fine; poi «Crea CPR». Il vaso tortuoso diventa una striscia dritta. Un vaso alla volta.', 'In the "⚙ Advanced" menu press CPR, click the start of the vessel, a few points along its course and the end; then "Create CPR". The winding vessel becomes a straight strip. One vessel at a time.'), v: 'mpr', d: '#btn-cpr' },
    { t: L('Leggi il vaso disteso', 'Read the straightened vessel'), x: L('Gira la CPR con ↻: una placca può vedersi da un lato solo. «Analisi vaso» dà diametri e sezione perpendicolare. È una misura automatica: anche un vaso sano può dare fino a circa il 35%, e la placca non calcifica devi cercarla tu.', 'Turn the CPR with ↻: a plaque may be visible from one side only. "Vessel analysis" gives diameters and the perpendicular section. It is an automatic measurement: even a healthy vessel can read up to about 35%, and you must look for non-calcified plaque yourself.'), v: 'mpr', d: '#cpr-pannello', altro: '#cpr-guida', manca: L('Il vaso disteso compare qui dopo «Crea CPR»: torna al passo prima.', 'The straightened vessel appears here after "Create CPR": go back to the previous step.') });
  if (fasi) p.push({ t: L('Guarda il cuore che batte', 'Watch the heart beat'), x: L('L’esame ha più fasi del ciclo cardiaco. Con lo strumento FE clicchi centro del ventricolo sinistro, apice e valvola mitrale: ottieni volumi e frazione di eiezione.', 'The exam has several phases of the cardiac cycle. With the EF tool you click the centre of the left ventricle, the apex and the mitral valve: you get volumes and ejection fraction.'), v: '2d', d: '[data-tool="ftc"]' });
  p.push({ t: L('Misura', 'Measure'), x: L('Righello per i diametri, ROI per la densità del contrasto. Se un tratto è mosso o senza contrasto, non forzare la misura: scrivi «non valutabile».', 'Ruler for diameters, ROI for contrast density. If a segment is blurred or has no contrast, do not force the measurement: write "not assessable".'), v: '2d', d: '[data-tool="misura"]' });
  return p;
}
let S = null, giro = 0;
function togliSegno() { document.querySelectorAll('.gc-qui').forEach((e) => e.classList.remove('gc-qui')); }
function disegna() {
  if (S.menu) { S.menu.open = false; S.menu = null; }   // il menu aperto da «Mostrami» coprirebbe la guida
  S.box.classList.toggle('gc-invito', S.invito);
  // sul telefono, la prima volta, solo una riga: la guida intera toglie spazio alle immagini
  if (S.invito) { S.box.querySelector('p').textContent = L('Prima TC del cuore? Ecco come si usa il visualizzatore.', 'First cardiac CT? Here is how the viewer works.'); S.box.querySelector('[data-gc="dove"]').textContent = L('Apri', 'Open'); return; }
  S.box.querySelector('[data-gc="dove"]').textContent = L('👉 Mostrami', '👉 Show me');
  const p = S.passi[S.n], u = S.n === S.passi.length - 1, q = (s) => S.box.querySelector(s);
  q('p').textContent = ''; q('p').append(Object.assign(document.createElement('b'), { textContent: `${S.n + 1}/${S.passi.length} · ${p.t}. ` }), p.x);
  q('[data-gc="prima"]').disabled = !S.n; q('[data-gc="dopo"]').textContent = u ? L('Fine', 'Done') : L('Avanti ›', 'Next ›'); q('.gc-esito').textContent = ''; togliSegno();
}
async function mostrami() {
  const io = ++giro, s = S, p = s.passi[s.n], vivo = () => io === giro && S === s, dico = (t) => { if (vivo()) s.box.querySelector('.gc-esito').textContent = t; }; togliSegno(); dico('');
  await attesa(30);   // il clic su «Mostrami» finisce prima: chiude i menu aperti
  // sul telefono il foglio delle domande copre metà schermo: si riduce, le risposte date restano
  for (let i = 0; i < 2 && document.body.classList.contains('foglio-attivo') && !document.body.classList.contains('foglio-ridotto'); i++) { $('.q-maniglia .qm-giu')?.click(); await attesa(60); }
  const inMpr = () => vede($('#mpr'));
  if (p.v === 'mpr' && !inMpr()) {
    if (!vede($('#modo-mpr'))) { dico(L('Su questo esame le ricostruzioni non sono disponibili.', 'Reconstructions are not available for this exam.')); return; }
    dico(L('Apro «MPR + 3D»: ci vuole qualche secondo…', 'Opening "MPR + 3D": this takes a few seconds…')); $('#modo-mpr').click();
    for (let i = 0; i < 480 && vivo() && !(inMpr() && $('#mpr-stato').hidden); i++) await attesa(250);
    await attesa(400);
  } else if (p.v === '2d' && inMpr()) { $('#modo-2d').click(); await attesa(500); }
  if (!vivo()) return;
  let e = $(p.d);
  if (!vede(e)) { const m = e?.closest('details'); if (m) { m.open = true; s.menu = m; await attesa(80); } }
  if (!vede(e) && p.manca) { dico(p.manca); e = $(p.altro); }
  if (!vede(e) && p.v === '2d' && $('#btn-barra-tutti')?.getAttribute('aria-pressed') === 'false') { $('#btn-barra-tutti').click(); await attesa(80); e = $(p.d); }
  if (!vede(e)) { if (!p.manca) dico(L('Questo comando non c’è in questa vista.', 'This control is not available in this view.')); return; }
  if (!p.manca || e === $(p.d)) dico(p.d === '#stage' ? L('Prova qui, sulle immagini.', 'Try it here, on the images.') : L('È qui, con il bordo giallo.', 'Here it is, with the yellow border.'));
  e.classList.add('gc-qui'); if (p.d !== '#stage') e.scrollIntoView({ block: 'nearest', inline: 'center' });   // il margine nello stile la tiene sotto la testata fissa
  setTimeout(() => e.classList.remove('gc-qui'), 6000);
}
export function togli() { giro++; togliSegno(); S?.box.remove(); S?.btn.remove(); S = null; }
addEventListener('hashchange', () => { if (S && location.hash !== S.hash) togli(); });
/** Mostra la guida se l'esame aperto è una TC del cuore; altrimenti toglie quella rimasta. serie = serie dell'esame, client = visualizzatore scaricabile. */
export function mostra({ caso, serie }, tc, client) {
  togli();
  const testo = [caso.titolo, caso.distretto, ...serie.map((s) => s.descrizione)].join(' ');
  if (!tc || !(caso.distretto === 'Cuore' || (client && /coronar|cardia|cardio|cuore|heart|\bccta\b/i.test(testo))) || !serie.some((s) => s.files.length >= 20)) return;
  if (!$('#stile-gcar')) document.head.append(Object.assign(document.createElement('style'), { id: 'stile-gcar', textContent: STILE }));
  const fasi = serie.filter((s) => /\d{1,3} ?%/.test(s.descrizione || '')).length > 1;
  const box = Object.assign(document.createElement('section'), { id: 'gcar', hidden: true }); box.setAttribute('aria-label', L('Come si usa il visualizzatore nelle TC del cuore', 'How to use the viewer for cardiac CT'));
  box.innerHTML = '<p aria-live="polite"></p><div class="gc-tasti"><button type="button" class="primary" data-gc="dove"></button><button type="button" data-gc="prima"></button><button type="button" data-gc="dopo"></button><button type="button" data-gc="chiudi">✕</button></div><div class="gc-esito" role="status"></div>';
  const btn = Object.assign(document.createElement('button'), { type: 'button', id: 'btn-guida-cardio', className: 'ghost', textContent: L('❔ Guida cuore', '❔ Heart guide'), title: L('Come si usa il visualizzatore nelle TC del cuore, un passo alla volta', 'How to use the viewer for cardiac CT, one step at a time') });
  const b = (k) => box.querySelector(`[data-gc="${k}"]`); b('prima').textContent = L('‹ Indietro', '‹ Back');
  b('chiudi').title = L('Chiudi la guida: si riapre con «❔ Guida cuore»', 'Close the guide: reopen it with "❔ Heart guide"'); b('chiudi').setAttribute('aria-label', L('Chiudi la guida', 'Close the guide'));
  S = { box, btn, n: 0, invito: false, hash: location.hash, passi: passi(/coronar|\bccta\b/i.test(testo), fasi) };
  const apri = (sì) => { box.hidden = !sì; btn.setAttribute('aria-expanded', String(sì)); if (!sì) { giro++; togliSegno(); } dispatchEvent(new Event('resize')); };
  const chiudi = () => { apri(false); S.invito = false; disegna(); try { localStorage.setItem(VISTA, '1'); } catch {} };
  b('dove').onclick = () => { if (S.invito) { S.invito = false; disegna(); dispatchEvent(new Event('resize')); } else mostrami(); }; b('chiudi').onclick = chiudi;
  b('prima').onclick = () => { giro++; S.n = Math.max(0, S.n - 1); disegna(); };
  b('dopo').onclick = () => { giro++; if (S.n === S.passi.length - 1) { S.n = 0; disegna(); chiudi(); } else { S.n++; disegna(); } };
  btn.onclick = () => { if (S.invito) { S.invito = false; disegna(); apri(true); } else apri(box.hidden); };
  const barra = $('.viewer .barra-unica'); barra.querySelector('.modi').after(btn); barra.after(box);
  let vista = null; try { vista = localStorage.getItem(VISTA); } catch {}
  S.invito = !vista && matchMedia('(max-width: 700px)').matches; disegna();
  apri(!vista);
}
