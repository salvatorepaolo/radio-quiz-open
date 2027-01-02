/* ============================================================
   MPR e volume rendering per Quiz Radiologia.
   Basato su Cornerstone3D (MIT) e vtk.js (BSD), entrambi open source.

   Il volume viene costruito dalle fette già decodificate dal
   visualizzatore 2D (nessun altro caricatore DICOM): valori in HU,
   geometria da ImagePositionPatient / ImageOrientationPatient.
   ============================================================ */
import {
  init as initCore, RenderingEngine, Enums, volumeLoader, cache, setVolumesForViewports, utilities as csUtils, eventTarget, CONSTANTS,
} from '@cornerstonejs/core';
import {
  init as initTools, addTool, ToolGroupManager, Enums as TEnums,
  CrosshairsTool, WindowLevelTool, PanTool, ZoomTool, StackScrollTool, TrackballRotateTool,
  EllipticalROITool, LengthTool, AngleTool, ProbeTool, BidirectionalTool, annotation as annotazioni, cursors as cursori, utilities as tUtil,
} from '@cornerstonejs/tools';
import vtkLight from '@kitware/vtk.js/Rendering/Core/Light';
import vtkImageData from '@kitware/vtk.js/Common/DataModel/ImageData';
import vtkDataArray from '@kitware/vtk.js/Common/Core/DataArray';
import vtkVolume from '@kitware/vtk.js/Rendering/Core/Volume';
import vtkVolumeMapper from '@kitware/vtk.js/Rendering/Core/VolumeMapper';
import vtkColorTransferFunction from '@kitware/vtk.js/Rendering/Core/ColorTransferFunction';
import vtkPiecewiseFunction from '@kitware/vtk.js/Common/DataModel/PiecewiseFunction';
import vtkPlane from '@kitware/vtk.js/Common/DataModel/Plane';

import { ritaglia, frangi, aggancia as agganciaVaso, percorsoMinimo, bordoFWHM } from '../web/vaso.js';
import { sezionePlacca, analisiPlacca } from '../web/coronarie.js';   // 17/12: placca coronarica e CAD-RADS 2.0   // 7/12: linea centrale e bordo FWHM
import { affina as affinaLevelSet } from '../web/levelset.js';   // 7/12: contorno attivo geodetico sulle segmentazioni a regole
import { vasiGuidati, vasiConAorta, vasoDaSeme } from '../web/vasi-tc.js';   // 2/1/2027: vasi con le etichette degli organi, vaso seguito dal mirino
import { aortaSeguita } from '../web/aorta-tc.js';   // 2/1/2027: aorta seguita strato per strato davanti alla colonna
import { grasso as grassoTC, misuraGrasso, areeGrasso, HU_GRASSO } from '../web/grasso-tc.js';
import { trattoGriglia, pezzo, accesoVicino, conta as contaEtichette } from '../web/maschera-griglia.js';   // correzione a mano nelle viste MPR
const { ViewportType, OrientationAxis, BlendModes } = Enums;
const { MouseBindings, KeyboardBindings } = TEnums;
// tasti del mouse come nel 2D (scelta del docente): destro = finestra/livello, rotellina premuta = zoom, Maiusc + sinistro = sposta
const LEGAMI_FISSI = () => ({ [WindowLevelTool.toolName]: [{ mouseButton: MouseBindings.Secondary }], [ZoomTool.toolName]: [{ mouseButton: MouseBindings.Auxiliary }], [PanTool.toolName]: [{ mouseButton: MouseBindings.Primary, modifierKey: KeyboardBindings.Shift }], [StackScrollTool.toolName]: [{ mouseButton: MouseBindings.Wheel }] });
const ID_MOTORE = 'quiz-motore';
const ID_GRUPPO_MPR = 'quiz-gruppo-mpr';
const ID_GRUPPO_3D = 'quiz-gruppo-3d';
const VP = { assiale: 'vp-assiale', coronale: 'vp-coronale', sagittale: 'vp-sagittale', vr: 'vp-3d' };
let pronto = false;
let motore = null;
let idVolume = null;
let strumentoAttivo = StackScrollTool.toolName;   // all'apertura: «Scorri» (10/11, come nel 2D)
let VOL = null;          // dati del volume per le statistiche 3D delle ROI
let suMisura = null;     // richiamata quando lo specializzando completa una misura
const CLIC_CENTRO = [];  // ascoltatori del clic che sposta il centro delle linee di riferimento
const MISURE = () => [EllipticalROITool.toolName, LengthTool.toolName, AngleTool.toolName, ProbeTool.toolName, BidirectionalTool.toolName];

// 14/11: elenco ridotto (prima erano 25 voci, con doppioni poco chiari come «Osso» e «Osso (volume ritagliato)»).
// [id, nome, gruppo, solo neuro]. Gli id QR-… sono elaborazioni del volume (vista3d), gli altri preset di vtk.js.
export const PRESET_3D = [
  ['QR-vascular', 'Vascular: solo le arterie', 'TC'], ['QR-angiography', 'Angiography: MIP 3D dei vasi', 'TC'], ['QR-willis', 'Willis: arterie della testa', 'TC', true],
  ['QR-angio-ossa', 'Angio e ossa (vasi rossi, ossa avorio)', 'TC'], ['QR-angio-verde', 'Vasi bianchi, osso tolto in verde', 'TC'], ['CT-Bone', 'Ossa', 'TC'], ['QR-colonna', 'Solo colonna', 'TC'], ['CT-Soft-Tissue', 'Cute e tessuti molli', 'TC'],
  ['QR-coronarie', 'Coronarie in evidenza (IA)', 'TC'], ['QR-cuore', 'Cuore pieno, coronarie dorate (IA)', 'TC'], ['CT-Cardiac', 'Cuore e coronarie', 'TC'], ['CT-Chest-Vessels', 'Vasi del torace', 'TC'], ['CT-Pulmonary-Arteries', 'Arterie polmonari', 'TC'],
  ['CT-Lung', 'Polmone', 'TC'], ['QR-polmoni-vetro', 'Polmoni trasparenti con trachea', 'TC'], ['CT-Air', 'Vie aeree e colon (aria)', 'TC'], ['CT-Liver-Vasculature', 'Vasi epatici', 'TC'],
  ['MR-Default', 'RM standard', 'RM'], ['QR-vascular', 'Vascular: angio-RM', 'RM'], ['QR-willis', 'Willis: arterie della testa', 'RM', true],
  ['QR-angiography', 'Angiography: MIP 3D', 'RM'], ['MR-T2-Brain', 'Encefalo T2', 'RM'],
];

async function prepara(mobile = false) {
  if (pronto) return;
  // smartphone e tablet: un solo contesto WebGL e texture nel tipo nativo (meno memoria della GPU)
  await initCore(mobile ? { isMobile: true, rendering: { preferSizeOverAccuracy: true } } : undefined);
  initTools();
  for (const t of [CrosshairsTool, WindowLevelTool, PanTool, ZoomTool, StackScrollTool, TrackballRotateTool,
    EllipticalROITool, LengthTool, AngleTool, ProbeTool, BidirectionalTool]) addTool(t);
  eventTarget.addEventListener(TEnums.Events.ANNOTATION_COMPLETED, (e) => {
    const a = e.detail?.annotation, nome = a?.metadata?.toolName;
    if (MISURE().includes(nome) && !STORIA_MPR.interno) { STORIA_MPR.fatte.push({ tipo: 'agg', a: copiaAnn(a) }); STORIA_MPR.annullate = []; }
    if (suMisura && MISURE().includes(nome)) { try { suMisura(nome); } catch {} }
  });
  eventTarget.addEventListener(TEnums.Events.ANNOTATION_REMOVED, (e) => {
    const a = e.detail?.annotation;
    if (a && MISURE().includes(a.metadata?.toolName) && !STORIA_MPR.interno && !STORIA_MPR.tutte) { STORIA_MPR.fatte.push({ tipo: 'via', a: copiaAnn(a) }); STORIA_MPR.annullate = []; }
  });
  registraPresetQR();
  pronto = true;
}

// ---- annulla / ripeti delle misure nelle viste MPR (Ctrl+Z, Ctrl+Maiusc+Z)
const STORIA_MPR = { fatte: [], annullate: [], interno: false, tutte: false };
const copiaAnn = (a) => JSON.parse(JSON.stringify({ ...a, data: { ...a.data, cachedStats: {} } }));
function applicaOp(op, inverso) {
  STORIA_MPR.interno = true;
  try {
    const lista = op.tipo === 'gruppo' ? op.lista : [op.a];
    const aggiungi = op.tipo === 'agg' ? !inverso : inverso;          // «via» e «gruppo» (cancella tutto): annullare = rimettere
    for (const x of lista) {
      if (aggiungi) { const c = copiaAnn(x); c.invalidated = true; annotazioni.state.addAnnotation(c, c.metadata?.FrameOfReferenceUID); }
      else annotazioni.state.removeAnnotation(x.annotationUID);
    }
  } finally { STORIA_MPR.interno = false; }
  motore?.render();
}
export function annullaMPR() { const op = STORIA_MPR.fatte.pop(); if (!op) return false; applicaOp(op, true); STORIA_MPR.annullate.push(op); return true; }
export function ripetiMPR() { const op = STORIA_MPR.annullate.pop(); if (!op) return false; applicaOp(op, false); STORIA_MPR.fatte.push(op); return true; }
export const statoStoriaMPR = () => ({ annulla: STORIA_MPR.fatte.length, ripeti: STORIA_MPR.annullate.length });

export function supportato() {
  try {
    const c = document.createElement('canvas');
    return !!c.getContext('webgl2');
  } catch { return false; }
}

const croce = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const punto = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

/**
 * Controlla che le fette formino un volume regolare.
 * fette: [{ rows, cols, pix, slope, inter, ipp:[3], iop:[6], spRow, spCol }]
 * @returns { ok, motivo, ordinate, dz }
 */
export function verificaVolume(fette) {
  if (fette.length < 10) return { ok: false, motivo: 'servono almeno 10 immagini nella serie' };
  const f0 = fette[0];
  if (!f0.ipp || !f0.iop) return { ok: false, motivo: 'mancano le informazioni di posizione delle immagini' };
  for (const f of fette) {
    if (f.rows !== f0.rows || f.cols !== f0.cols) return { ok: false, motivo: 'le immagini hanno dimensioni diverse' };
    if (!f.iop || f.iop.some((v, i) => Math.abs(v - f0.iop[i]) > 1e-3)) return { ok: false, motivo: 'orientamento non uniforme (es. scanogramma o serie miste)' };
  }
  const n = croce(f0.iop.slice(0, 3), f0.iop.slice(3, 6));
  const ordinate = [...fette].map((f) => ({ f, d: punto(f.ipp, n) })).sort((a, b) => a.d - b.d);
  const passi = [];
  for (let i = 1; i < ordinate.length; i++) passi.push(ordinate[i].d - ordinate[i - 1].d);
  const dz = passi.slice().sort((a, b) => a - b)[Math.floor(passi.length / 2)];
  if (!(dz > 0.01)) return { ok: false, motivo: 'posizioni delle immagini ripetute o non valide' };
  // fette mancanti (salti di 2, 3… passi): si riempiono con la fetta più vicina, così il volume non si
  // accorcia in z (con una TC incompleta la PET della fusione risulterebbe spostata)
  const multiplo = (p) => { const k = Math.round(p / dz); return k >= 1 && k <= 25 && Math.abs(p - k * dz) <= dz * 0.25 ? k : 0; };
  const irregolari = passi.filter((p) => !multiplo(p)).length;
  if (irregolari > passi.length * 0.1) return { ok: false, motivo: 'distanza tra le immagini non regolare' };
  const piene = [ordinate[0].f]; let mancanti = 0;
  for (let i = 1; i < ordinate.length; i++) {
    const k = multiplo(passi[i - 1]);
    for (let t = 1; t < k; t++) { piene.push(t <= k / 2 ? ordinate[i - 1].f : ordinate[i].f); mancanti++; }
    piene.push(ordinate[i].f);
  }
  return { ok: true, ordinate: piene, dz, normale: n, mancanti };
}

/** Volume locale da dati già pronti, con la geometria indicata (per 3D elaborato e segmentazioni). */
function volumeDaDati(prefisso, dati, { dim, sp, origine, assi }, modalita = 'CT') {
  const id = `${prefisso}_${Date.now()}`;
  const [riga, col, normale] = assi, iop = [...riga, ...col];
  const volume = volumeLoader.createLocalVolume(id, {
    scalarData: dati, dimensions: dim, spacing: sp, origin: origine, direction: [...riga, ...col, ...normale],
    metadata: { BitsAllocated: 16, BitsStored: 16, SamplesPerPixel: 1, HighBit: 15, PhotometricInterpretation: 'MONOCHROME2', PixelRepresentation: 1,
      Modality: modalita, ImageOrientationPatient: iop, PixelSpacing: [sp[1], sp[0]], FrameOfReferenceUID: 'quiz-for', Columns: dim[0], Rows: dim[1],
      voiLut: [{ windowCenter: 40, windowWidth: 400 }], VOILUTFunction: 'LINEAR' },
  });
  volume.imageIds.forEach((iid, k) => {
    const pos = [0, 1, 2].map((i) => origine[i] + normale[i] * sp[2] * k);
    csUtils.genericMetadataProvider.add(iid, { type: 'imagePlaneModule', metadata: { frameOfReferenceUID: 'quiz-for', rows: dim[1], columns: dim[0],
      imageOrientationPatient: iop, rowCosines: riga, columnCosines: col, imagePositionPatient: pos, pixelSpacing: [sp[1], sp[0]], rowPixelSpacing: sp[1], columnPixelSpacing: sp[0], sliceThickness: sp[2] } });
    csUtils.genericMetadataProvider.add(iid, { type: 'generalSeriesModule', metadata: { modality: modalita } });
  });
  return volume;
}
/** Costruisce il volume (valori già in HU / unità reali). */
function creaVolume(fette, dz, normale, modalita, wc, ww, secondario = false) {
  const f0 = fette[0];
  const n = fette.length, area = f0.rows * f0.cols;
  // PET in fusione: valori ×1000 in interi a 16 bit (i volumi in virgola mobile come secondo
  // strato escono quasi neri nelle viste MPR); la scala colori usa la stessa unità
  // il moltiplicatore si adatta al valore massimo (PET in SUV, ma anche RM o TC sovrapposte dopo la coregistrazione)
  let massimo = 0;
  if (secondario) for (const f of fette) { const p = f.pix; for (let i = 0; i < p.length; i += 13) { const v = Math.abs(p[i] * f.slope + f.inter); if (v > massimo) massimo = v; } }
  const molt = secondario ? Math.min(1000, 30000 / Math.max(1e-6, massimo)) : 1;
  if (secondario) moltPet = molt;
  const interi = secondario || fette.every((f) => Number.isInteger(f.slope) && Number.isInteger(f.inter));
  const dati = interi ? new Int16Array(area * n) : new Float32Array(area * n);
  for (let k = 0; k < n; k++) {
    const f = fette[k], o = k * area, s = f.slope * molt, b = f.inter * molt, p = f.pix;
    // in TC i valori sotto -1024 sono il riempimento fuori dal campo di vista: nel 3D farebbero strisce
    const minimo = modalita === 'CT' ? -1024 : -32768;
    if (interi) for (let i = 0; i < area; i++) { const v = Math.round(p[i] * s + b); dati[o + i] = v < minimo ? minimo : v > 32767 ? 32767 : v; }
    else for (let i = 0; i < area; i++) { const v = p[i] * s + b; dati[o + i] = v < minimo ? minimo : v; }
  }
  const riga = f0.iop.slice(0, 3), col = f0.iop.slice(3, 6);
  const id = `${secondario ? 'quizPet' : 'quizVolume'}_${Date.now()}`;   // niente «:» nel nome: altrimenti Cornerstone cerca un caricatore di file
  if (!secondario) idVolume = id;
  const volume = volumeLoader.createLocalVolume(id, {
    scalarData: dati,
    dimensions: [f0.cols, f0.rows, n],
    spacing: [f0.spCol, f0.spRow, dz],
    origin: f0.ipp,
    direction: [...riga, ...col, ...normale],
    metadata: {
      BitsAllocated: interi ? 16 : 32, BitsStored: interi ? 16 : 32, SamplesPerPixel: 1, HighBit: interi ? 15 : 31,
      PhotometricInterpretation: 'MONOCHROME2', PixelRepresentation: 1, Modality: modalita || 'CT',
      ImageOrientationPatient: f0.iop, PixelSpacing: [f0.spRow, f0.spCol], FrameOfReferenceUID: 'quiz-for',
      Columns: f0.cols, Rows: f0.rows, voiLut: [{ windowCenter: wc, windowWidth: ww }], VOILUTFunction: 'LINEAR',
    },
  });
  // ogni fetta deve avere la sua posizione: createLocalVolume le mette tutte all'origine,
  // e la vista nel piano di acquisizione non troverebbe le immagini
  volume.imageIds.forEach((id, k) => {
    const pos = [0, 1, 2].map((i) => f0.ipp[i] + normale[i] * dz * k);
    csUtils.genericMetadataProvider.add(id, { type: 'imagePlaneModule', metadata: {
      frameOfReferenceUID: 'quiz-for', rows: f0.rows, columns: f0.cols,
      imageOrientationPatient: f0.iop, rowCosines: riga, columnCosines: col, imagePositionPatient: pos,
      pixelSpacing: [f0.spRow, f0.spCol], rowPixelSpacing: f0.spRow, columnPixelSpacing: f0.spCol, sliceThickness: dz,
    } });
    csUtils.genericMetadataProvider.add(id, { type: 'generalSeriesModule', metadata: { modality: modalita || 'CT' } });
  });
  if (!secondario) VOL = { dati, dim: [f0.cols, f0.rows, n], sp: [f0.spCol, f0.spRow, dz], origine: f0.ipp, assi: [riga, col, normale], unita: modalita === 'CT' ? 'HU' : '' };
  return volume;
}

// ---- ROI 3D: ellissoide costruito sulla ROI ellittica (terzo asse = media dei due disegnati)
const sotto = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const lung = (a) => Math.hypot(a[0], a[1], a[2]);
const cache3d = new Map();
function statistiche3D(punti) {
  if (!VOL || !punti || punti.length < 4) return null;
  const [basso, alto, sx, dx] = punti;
  const chiave = punti.flat().map((v) => v.toFixed(1)).join(',');
  if (cache3d.has(chiave)) return cache3d.get(chiave);
  const c = [0, 1, 2].map((i) => (alto[i] + basso[i]) / 2);
  const a1 = sotto(alto, c), a2 = sotto(dx, [0, 1, 2].map((i) => (sx[i] + dx[i]) / 2));
  const r1 = lung(a1), r2 = lung(a2);
  if (r1 < 0.5 || r2 < 0.5) return null;
  const e1 = a1.map((v) => v / r1), e2 = a2.map((v) => v / r2);
  let e3 = croce(e1, e2); const l3 = lung(e3); if (l3 < 1e-6) return null; e3 = e3.map((v) => v / l3);
  const r3 = (r1 + r2) / 2;
  const { dati, dim, sp, origine, assi } = VOL;
  // centro e semiampiezze in indici del volume
  const ci = assi.map((u, k) => punto(sotto(c, origine), u) / sp[k]);
  const semi = assi.map((u, k) => Math.sqrt((punto(e1, u) * r1) ** 2 + (punto(e2, u) * r2) ** 2 + (punto(e3, u) * r3) ** 2) / sp[k]);
  const lo = ci.map((v, k) => Math.max(0, Math.floor(v - semi[k]))), hi = ci.map((v, k) => Math.min(dim[k] - 1, Math.ceil(v + semi[k])));
  if ((hi[0] - lo[0] + 1) * (hi[1] - lo[1] + 1) * (hi[2] - lo[2] + 1) > 8e6) return null;   // troppo grande
  let n = 0, s = 0, s2 = 0, mi = Infinity, ma = -Infinity;
  for (let k = lo[2]; k <= hi[2]; k++) for (let j = lo[1]; j <= hi[1]; j++) for (let i = lo[0]; i <= hi[0]; i++) {
    const d = [0, 1, 2].map((q) => origine[q] + assi[0][q] * i * sp[0] + assi[1][q] * j * sp[1] + assi[2][q] * k * sp[2] - c[q]);
    const u = punto(d, e1) / r1, v = punto(d, e2) / r2, w = punto(d, e3) / r3;
    if (u * u + v * v + w * w > 1) continue;
    const x = dati[(k * dim[1] + j) * dim[0] + i];
    n++; s += x; s2 += x * x; if (x < mi) mi = x; if (x > ma) ma = x;
  }
  const media = n ? s / n : NaN;
  const r = n ? { n, media, ds: Math.sqrt(Math.max(0, s2 / n - media * media)), min: mi, max: ma,
    volume: (4 / 3) * Math.PI * r1 * r2 * r3 / 1000, diametri: [2 * r1, 2 * r2] } : null;
  if (cache3d.size > 200) cache3d.clear();
  cache3d.set(chiave, r);
  return r;
}
const arr = (v) => (Number.isFinite(v) ? Math.round(v) : '—');
// RECIST 1.1 anche sui piani MPR e obliqui: diametro massimo (lesioni, bersaglio ≥ 10 mm) e asse corto (linfonodi, bersaglio ≥ 15 mm)
function righeRecist(data, targetId) {
  const st = data.cachedStats?.[targetId] || {}, L = st.length, W = st.width;
  if (!Number.isFinite(L)) return [];
  const out = [`RECIST · diametro max ${L.toFixed(1)} mm ${L >= 10 ? '(bersaglio)' : '(< 10 mm)'}`];
  if (Number.isFinite(W)) out.push(`se linfonodo: asse corto ${W.toFixed(1)} mm ${W >= 15 ? '(bersaglio)' : W >= 10 ? '(non bersaglio)' : '(non patologico)'}`);
  return out;
}
function righeROI(data, targetId) {
  const st = data.cachedStats?.[targetId] || {};
  const u = VOL?.unita ? ' ' + VOL.unita : '';
  const out = [];
  if (Number.isFinite(st.mean)) out.push(`Media ${arr(st.mean)} ± ${arr(st.stdDev)}${u}`);
  if (Number.isFinite(st.min)) out.push(`Min ${arr(st.min)} · Max ${arr(st.max)}`);
  if (Number.isFinite(st.area) && !st.isEmptyArea) out.push(`Area ${(st.area / 100).toFixed(2)} cm²`);
  const v = statistiche3D(data.handles?.points);
  if (v) {
    out.push(`3D: ${v.diametri.map((d) => d.toFixed(0)).join(' × ')} mm · ${v.volume.toFixed(2)} cm³`);
    out.push(`3D: media ${arr(v.media)} ± ${arr(v.ds)}${u}`);
  }
  return out;
}

/**
 * Apre la vista 2×2: assiale, coronale, sagittale (MPR) + 3D.
 * elementi: { assiale, coronale, sagittale, vr } (div vuoti)
 */
export async function apri({ elementi, fette, wc = 40, ww = 400, modalita = 'CT', preset = 'CT-AAA', onMisura = null, mobile = false }) {
  await prepara(mobile);
  chiudi();
  suMisura = onMisura;
  const v = verificaVolume(fette);
  if (!v.ok) throw new Error(v.motivo);
  APERTO = { modalita, wc, ww };
  const volume = creaVolume(v.ordinate, v.dz, v.normale, modalita, wc, ww);
  motore = new RenderingEngine(ID_MOTORE);
  motore.setViewports([
    { viewportId: VP.assiale, type: ViewportType.ORTHOGRAPHIC, element: elementi.assiale, defaultOptions: { orientation: OrientationAxis.AXIAL, background: [0, 0, 0] } },
    { viewportId: VP.coronale, type: ViewportType.ORTHOGRAPHIC, element: elementi.coronale, defaultOptions: { orientation: OrientationAxis.CORONAL, background: [0, 0, 0] } },
    { viewportId: VP.sagittale, type: ViewportType.ORTHOGRAPHIC, element: elementi.sagittale, defaultOptions: { orientation: OrientationAxis.SAGITTAL, background: [0, 0, 0] } },
    { viewportId: VP.vr, type: ViewportType.VOLUME_3D, element: elementi.vr, defaultOptions: { orientation: OrientationAxis.CORONAL, background: [0.06, 0.07, 0.09] } },
  ]);
  const mpr = [VP.assiale, VP.coronale, VP.sagittale];
  await setVolumesForViewports(motore, [{ volumeId: volume.volumeId }], mpr);
  await setVolumesForViewports(motore, [{ volumeId: volume.volumeId }], [VP.vr]);
  for (const id of mpr) motore.getViewport(id).setProperties({ voiRange: { lower: wc - ww / 2, upper: wc + ww / 2 } });
  const vr = motore.getViewport(VP.vr);
  presetVR = preset;
  vr.setProperties({ preset });
  vr.render();

  const g = ToolGroupManager.createToolGroup(ID_GRUPPO_MPR);
  for (const id of mpr) g.addViewport(id, ID_MOTORE);
  g.addTool(CrosshairsTool.toolName, {
    getReferenceLineColor: (id) => ({ [VP.assiale]: 'rgb(255, 80, 80)', [VP.coronale]: 'rgb(80, 220, 120)', [VP.sagittale]: 'rgb(90, 160, 255)' }[id]),
    getReferenceLineControllable: () => true,
    getReferenceLineDraggableRotatable: () => true,
    getReferenceLineSlabThicknessControlsOn: () => true,
  });
  g.addTool(WindowLevelTool.toolName);
  g.addTool(EllipticalROITool.toolName, { getTextLines: righeROI });
  g.addTool(LengthTool.toolName);
  g.addTool(AngleTool.toolName);
  g.addTool(ProbeTool.toolName);
  g.addTool(BidirectionalTool.toolName, { getTextLines: righeRecist });
  for (const t of MISURE()) g.setToolPassive(t);   // le misure già fatte restano modificabili
  g.addTool(PanTool.toolName);
  g.addTool(ZoomTool.toolName, { invert: true });
  g.addTool(StackScrollTool.toolName);
  // «scorri»: il puntatore resta la freccia normale
  zoomCome2D(g);
  const cursoreDi = g._getCursor.bind(g);
  g._getCursor = (nome, strategia) => (nome === StackScrollTool.toolName ? cursori.MouseCursor.getDefinedCursor('default') : cursoreDi(nome, strategia));
  // linee di riferimento: un clic (senza trascinare) su un punto porta lì il centro, negli altri piani
  for (const id of mpr) {
    const el = motore.getViewport(id).element; let giu = null;
    const down = (e) => { giu = e.button === 0 && !e.shiftKey && !e.ctrlKey && !e.metaKey && !e.altKey ? [e.clientX, e.clientY] : null; };
    const up = (e) => {
      const g0 = giu; giu = null;
      if (!g0 || e.button !== 0 || cpr || strumentoAttivo !== CrosshairsTool.toolName || Math.hypot(e.clientX - g0[0], e.clientY - g0[1]) > 3) return;
      const vp = motore?.getViewport(id); if (!vp) return;
      const r = el.getBoundingClientRect(), w = vp.canvasToWorld([e.clientX - r.left, e.clientY - r.top]);
      if (w?.every(Number.isFinite)) vaiAlPunto([...w]);
    };
    el.addEventListener('mousedown', down); el.addEventListener('mouseup', up);
    CLIC_CENTRO.push([el, 'mousedown', down], [el, 'mouseup', up]);
  }
  g.setToolActive(StackScrollTool.toolName, { bindings: [{ mouseButton: MouseBindings.Wheel }] });
  strumento(strumentoAttivo);

  const g3 = ToolGroupManager.createToolGroup(ID_GRUPPO_3D);
  g3.addViewport(VP.vr, ID_MOTORE);
  g3.addTool(TrackballRotateTool.toolName);
  g3.addTool(ZoomTool.toolName, { invert: true });
  g3.addTool(PanTool.toolName);
  zoomCome2D(g3);
  strumento3d(strumentoAttivo);
  try { creaCentri(); } catch (e) { console.warn('centri', e); }
  // la prima immagine del piano di acquisizione può uscire vuota finché il volume non è
  // del tutto in memoria grafica: un secondo giro di impostazione della vista la sistema
  await new Promise((r) => requestAnimationFrame(() => setTimeout(r, 60)));
  ripristina();
  try { await csUtils.jumpToSlice(elementi.assiale, { imageIndex: Math.floor(v.ordinate.length / 2) }); } catch {}
  motore.render();
  return { fette: v.ordinate.length, mancanti: v.mancanti || 0, dz: v.dz, dimensioni: [fette[0].cols, fette[0].rows, v.ordinate.length] };
}

// ---- 10/12: volume a risoluzione crescente (esami grandi). app.js apre l'MPR con una immagine su quattro
// (anteprima: si guarda, si scorre, si ruota e si misura subito), legge le altre e poi chiama sostituisciVolume:
// il volume intero prende il posto dell'anteprima nelle stesse viste, con le stesse posizioni delle camere, finestre e
// spessori. Misure e linee restano (sono in coordinate del paziente). Le elaborazioni (segmentazioni, 3D elaborato,
// fusione, analisi del vaso, ritaglio, endoscopia) aspettano da sole il volume intero, così non lavorano su quello ridotto.
let APERTO = null, pieno = null;
export function segnaAnteprima() { if (!pieno) { let r; const p = new Promise((x) => { r = x; }); pieno = { p, r }; } }
export const inAnteprima = () => !!pieno;
function liberaAttese() { const x = pieno; pieno = null; x?.r(); }
async function attendiPieno() { if (pieno) await pieno.p; }
export async function sostituisciVolume(fette) {
  if (!motore || !VOL || !APERTO) { liberaAttese(); return { ok: false, motivo: 'MPR chiuso' }; }
  const v = verificaVolume(fette);
  if (!v.ok) { liberaAttese(); return { ok: false, motivo: v.motivo }; }
  const mpr = [VP.assiale, VP.coronale, VP.sagittale], vp = (id) => motore.getViewport(id);
  const prima = Object.fromEntries(mpr.map((id) => [id, { cam: vp(id).getCamera(), voi: vp(id).getProperties?.()?.voiRange, spessore: vp(id).getSlabThickness?.(), blend: vp(id).getBlendMode?.() }]));
  const cam3 = vp(VP.vr).getCamera(), vecchio = idVolume;
  creaVolume(v.ordinate, v.dz, v.normale, APERTO.modalita, APERTO.wc, APERTO.ww);   // nuovo idVolume e VOL
  fineCorrezione(); segE = null;
  cache3d.clear(); cacheCorpo = null; cacheCorpo3d = null; vasiR = null; cacheR = null; cacheL = null; cacheCalcio = null;
  await setVolumesForViewports(motore, [{ volumeId: idVolume }], mpr);
  if (!idVR && !(idPet && petMip3d)) await setVolumesForViewports(motore, volumiVR(), [VP.vr]);
  for (const id of mpr) {
    const x = prima[id], w = vp(id);
    if (x.voi) w.setProperties({ voiRange: x.voi });
    if (x.blend != null) w.setBlendMode(x.blend);
    if (x.spessore) w.setSlabThickness(x.spessore);
    w.setCamera(x.cam);
  }
  modo3d(); vp(VP.vr).setCamera(cam3);
  if (idPet && aspettoPet) aspettoFusione(aspettoPet);
  motore.render();
  try { if (vecchio && vecchio !== idVolume) cache.removeVolumeLoadObject(vecchio); } catch {}
  liberaAttese();
  return { ok: true, fette: v.ordinate.length, dz: v.dz };
}

// zoom trascinando: Cornerstone cambia la scala di 5 × spostamento / altezza della vista (nelle viste piccole a sinistra
// troppo veloce); qui come nel 2D: exp(−spostamento / 150 px)
function zoomCome2D(gr) {
  try {
    const z = gr.getToolInstance(ZoomTool.toolName), orig = z?._dragParallelProjection; if (!orig || z._come2d) return; z._come2d = true;
    z._dragParallelProjection = (evt, vp, cam, pinch = false) => {
      if (pinch) return orig(evt, vp, cam, pinch);
      const d = evt.detail, f = (d.element?.clientHeight || 400) / 750, dp = d.deltaPoints;
      return orig({ detail: { ...d, deltaPoints: { ...dp, canvas: [dp.canvas[0] * f, dp.canvas[1] * f] } } }, vp, cam, pinch);
    };
  } catch {}
}
// tasti del mouse nel 3D: sinistro ruota (o sposta / ingrandisce se è lo strumento scelto), destro e rotellina zoom,
// rotellina premuta zoom (su = ingrandisci), Maiusc + sinistro sposta
function strumento3d(t) {
  const g3 = ToolGroupManager.getToolGroup(ID_GRUPPO_3D); if (!g3) return;
  const sx = t === PanTool.toolName ? PanTool.toolName : t === ZoomTool.toolName ? ZoomTool.toolName : TrackballRotateTool.toolName;
  const base = { [TrackballRotateTool.toolName]: [], [ZoomTool.toolName]: [{ mouseButton: MouseBindings.Wheel }, { mouseButton: MouseBindings.Auxiliary }],
    [PanTool.toolName]: [{ mouseButton: MouseBindings.Primary, modifierKey: KeyboardBindings.Shift }] };
  for (const nome of Object.keys(base)) { try { g3.setToolPassive(nome, { removeAllBindings: true }); } catch {} }
  for (const [nome, b] of Object.entries(base)) { const l = nome === sx ? [{ mouseButton: MouseBindings.Primary }, ...b] : b; try { if (l.length) g3.setToolActive(nome, { bindings: l }); else g3.setToolPassive(nome); } catch {} }
}
/** Strumento sul tasto sinistro nelle tre viste MPR: 'crosshair' | 'wl' | 'pan' | 'zoom' */
export function strumento(nome) {
  const g = ToolGroupManager.getToolGroup(ID_GRUPPO_MPR);
  const mappa = { crosshair: CrosshairsTool.toolName, wl: WindowLevelTool.toolName, pan: PanTool.toolName, zoom: ZoomTool.toolName,
    roi: EllipticalROITool.toolName, misura: LengthTool.toolName, angolo: AngleTool.toolName, sonda: ProbeTool.toolName, recist: BidirectionalTool.toolName,
    scorri: StackScrollTool.toolName };   // scorri: tasto sinistro su/giù tra gli strati (la rotellina scorre sempre)
  const t = mappa[nome] || nome;
  strumentoAttivo = t;
  if (!g) return;
  const fissi = LEGAMI_FISSI();
  // Cornerstone somma i nuovi tasti a quelli che lo strumento aveva già: prima si tolgono tutti (altrimenti, dopo
  // «Scorri», il tasto sinistro resterebbe anche allo scorrimento e «Sposta», «Zoom»… non risponderebbero)
  for (const nome of new Set(Object.values(mappa))) { try { g.setToolPassive(nome, { removeAllBindings: true }); } catch {} }
  for (const altro of Object.values(mappa)) {
    if (altro === t) continue;
    if (fissi[altro]) g.setToolActive(altro, { bindings: fissi[altro] });
    else g.setToolPassive(altro);
  }
  g.setToolActive(t, { bindings: [{ mouseButton: MouseBindings.Primary }, ...(fissi[t] || [])] });
  strumento3d(t);
}

/** Finestra/livello sulle tre viste MPR */
export function finestra(wc, ww) {
  if (!motore) return;
  for (const id of [VP.assiale, VP.coronale, VP.sagittale]) {
    const vp = motore.getViewport(id);
    vp.setProperties({ voiRange: { lower: wc - ww / 2, upper: wc + ww / 2 } });
    vp.render();
  }
}

/** Spessore di strato (mm) e modalità: 'normale' | 'mip' | 'minip' | 'media' */
export function strato(mm, modo = 'mip') {
  if (!motore) return;
  const blend = { normale: BlendModes.COMPOSITE, mip: BlendModes.MAXIMUM_INTENSITY_BLEND, minip: BlendModes.MINIMUM_INTENSITY_BLEND, media: BlendModes.AVERAGE_INTENSITY_BLEND }[modo];
  for (const id of [VP.assiale, VP.coronale, VP.sagittale]) {
    const vp = motore.getViewport(id);
    if (!mm || modo === 'normale') { vp.setBlendMode(BlendModes.COMPOSITE); vp.setSlabThickness(0.1); }
    else { vp.setBlendMode(blend); vp.setSlabThickness(mm); }
    vp.render();
  }
  if (idPet && aspettoPet) aspettoFusione(aspettoPet);   // l'opacità della PET dipende dallo spessore
}

let presetVR = null;
export function preset3d(nome) {
  if (!motore) return;
  presetVR = nome; tfBase = null; tfStato = { sposta: 0, scala: 1 };
  if (idPet && petMip3d) return;   // nel 3D c'è la MIP della PET: il preset vale quando si toglie la fusione
  const vp = motore.getViewport(VP.vr);
  vp.setProperties({ preset: nome }, idVR || idVolume);
  applicaCinema(true); vp.render();
}

/** Riporta piani, zoom e rotazioni all'inizio */
export function ripristina() {
  if (!motore) return;
  for (const id of Object.values(VP)) {
    const vp = motore.getViewport(id);
    vp.resetCamera();
    if (id !== VP.vr) { vp.setBlendMode(BlendModes.COMPOSITE); vp.setSlabThickness(0.1); }
    vp.render();
  }
  const g = ToolGroupManager.getToolGroup(ID_GRUPPO_MPR);
  try { g?.getToolInstance(CrosshairsTool.toolName)?.computeToolCenter?.(); } catch {}
}

// ---- fusione PET/TC nelle tre viste MPR: la PET come secondo volume, in falsi colori
let idPet = null, aspettoPet = null, moltPet = 1000, petMip3d = false;
// 3D: due volumi sovrapposti nello stesso rendering si coprono a vicenda (vtk.js li disegna uno dopo
// l'altro): con la PET il 3D mostra solo la PET, a colori, con la mappa scelta
const volumiVR = () => (idPet && petMip3d ? [{ volumeId: idPet }] : [{ volumeId: idVR || idVolume }]);
function modo3d() {
  const vr = motore.getViewport(VP.vr);
  // (niente setBlendMode: nella vista 3D di Cornerstone svuota il rendering; la MIP si imposta sul mapper, blend3d)
  if (!(idPet && petMip3d)) vr.setProperties({ preset: presetVR || 'CT-AAA' }, idVR || idVolume);
  tfBase = null; tfStato = { sposta: 0, scala: 1 }; blend3d();
}
const CALDO = { nome: 'caldo', punti: [0, 0, 0, 0, 1 / 3, 1, 0, 0, 2 / 3, 1, 1, 0, 1, 1, 1, 1] };
// mappa colore scelta dall'utente: registrata una volta per nome
function registraLut(mappa = CALDO) {
  const nome = 'quiz-' + String(mappa.nome || 'caldo').replace(/[^a-z0-9-]/gi, '');
  if (!csUtils.colormap.getColormap(nome)) csUtils.colormap.registerColormap({ Name: nome, name: nome, ColorSpace: 'RGB', RGBPoints: mappa.punti || CALDO.punti });
  return nome;
}
/**
 * fette: immagini PET decodificate (o null per togliere la fusione);
 * max: valore in cima alla scala colori; opacita: 0..1
 */
export async function fusione({ fette = null, max = 1, opacita = 0.5, mappa = CALDO, mip3d = false, soglia = 0.15 } = {}) {
  await attendiPieno();
  if (!motore || !idVolume) return;
  const mpr = [VP.assiale, VP.coronale, VP.sagittale];
  const voi = Object.fromEntries(mpr.map((id) => [id, motore.getViewport(id).getProperties().voiRange]));
  const camere = Object.fromEntries(mpr.map((id) => [id, motore.getViewport(id).getCamera()]));
  const vecchio = idPet;
  if (fette) {
    const v = verificaVolume(fette);
    if (!v.ok) throw new Error('PET: ' + v.motivo);
    registraLut(mappa);
    const pet = creaVolume(v.ordinate, v.dz, v.normale, 'PT', max / 2, max, true);
    idPet = pet.volumeId; petMip3d = mip3d;
    await setVolumesForViewports(motore, [{ volumeId: idVolume }, { volumeId: idPet }, ...(idSeg ? [{ volumeId: idSeg }] : [])], mpr);
  } else {
    idPet = null;
    await setVolumesForViewports(motore, [{ volumeId: idVolume }, ...(idSeg ? [{ volumeId: idSeg }] : [])], mpr);
  }
  // 3D: con la PET la MIP a colori della PET, altrimenti (o con la RM) il 3D della TC
  try {
    const vr = motore.getViewport(VP.vr), cam = vr.getCamera();
    await setVolumesForViewports(motore, volumiVR(), [VP.vr]);
    modo3d(); vr.setCamera(cam); vr.render();
  } catch (e) { console.warn('PET nel 3D', e); }
  try { if (vecchio) cache.removeVolumeLoadObject(vecchio); } catch {}
  for (const id of mpr) {
    const vp = motore.getViewport(id);
    if (voi[id]) vp.setProperties({ voiRange: voi[id] }, idVolume);
    vp.setCamera(camere[id]);
  }
  if (idPet) aspettoFusione({ max, opacita, mappa, soglia }); else motore.render();
}
export function aspettoFusione({ max, opacita, mappa = aspettoPet?.mappa || CALDO, soglia = aspettoPet?.soglia ?? 0.15 }) {
  if (!motore || !idPet) return;
  aspettoPet = { max, opacita, mappa, soglia };
  const t = Math.max(0, Math.min(0.9, soglia)), t1 = Math.min(1, t + 0.2);
  const LUT_PET = registraLut(mappa);
  for (const id of [VP.assiale, VP.coronale, VP.sagittale]) {
    const vp = motore.getViewport(id);
    // sotto la soglia scelta (di base il 15% della scala) trasparente, poi sale in un 20% della scala:
    // il fondo (sangue, fegato, muscoli) non copre la TC e la captazione patologica resta piena
    const m = max * moltPet;   // il volume sovrapposto è moltiplicato per moltPet (vedi creaVolume)
    vp.setProperties({ colormap: { name: LUT_PET, opacity: opacita, opacityMapping: [
      { value: -32768, opacity: 0 }, { value: m * t, opacity: 0 }, { value: m * t1, opacity: 1 }, { value: 32767, opacity: 1 }] },
      voiRange: { lower: 0, upper: m } }, idPet);
    // strato MPR sottile: un solo campione per raggio, quindi l'opacità va applicata per intero
    // (altrimenti vtk la riduce in proporzione alla distanza tra i campioni e la PET quasi sparisce)
    const att = vp.getActors().find((a) => a.referencedId === idPet) || vp.getActors()[1];
    try { att?.actor.getProperty().setScalarOpacityUnitDistance(0, Math.max(0.01, vp.getSlabThickness?.() || 0.05)); } catch {}
    vp.render();
  }
  // 3D: la PET da sola, con la stessa mappa colore e la stessa scala delle viste MPR
  try {
    const vr = motore.getViewport(VP.vr), m = max * moltPet;
    if (petMip3d && vr.getActors().some((a) => a.referencedId === idPet)) {
      vr.setProperties({ colormap: { name: LUT_PET, opacityMapping: [{ value: -32768, opacity: 0 }, { value: m * Math.max(0.3, t1), opacity: 0 }, { value: m * 0.6, opacity: 0.02 }, { value: m, opacity: 0.7 }, { value: 32767, opacity: 0.7 }] },
        voiRange: { lower: 0, upper: m } }, idPet);
      // nel 3D voiRange non sempre arriva alla funzione colore: la scala si imposta direttamente
      const pr = vr.getActors().find((x) => x.referencedId === idPet).actor.getProperty();
      pr.getRGBTransferFunction(0).setMappingRange(0, m); pr.setUseGradientOpacity?.(0, false); pr.setShade?.(false);
      vr.render();
    }
  } catch (e) { console.warn('aspetto PET 3D', e); }
}

/** Cancella tutte le misure fatte nelle viste MPR */
export function cancellaMisure() {
  STORIA_MPR.tutte = true;
  try { const prima = annotazioni.state.getAllAnnotations().filter((x) => MISURE().includes(x.metadata?.toolName)).map(copiaAnn);
    if (prima.length) { STORIA_MPR.fatte.push({ tipo: 'gruppo', lista: prima }); STORIA_MPR.annullate = []; } } catch {}
  try { annotazioni.state.removeAllAnnotations(); } catch {}
  STORIA_MPR.tutte = false;
  cache3d.clear();
  try { motore?.render(); } catch {}
}

/** Cancella UNA misura: quella vicina al punto (coordinate dello schermo) nella vista MPR dell'elemento. true se cancellata */
export function cancellaMisuraVicina(el, clientX, clientY) {
  try {
    const r = el.getBoundingClientRect(), pt = [clientX - r.left, clientY - r.top];
    const a = tUtil.getAnnotationNearPoint(el, pt, 10);
    if (!a || !MISURE().includes(a.metadata?.toolName)) return false;
    annotazioni.state.removeAnnotation(a.annotationUID);    // ANNOTATION_REMOVED: si può annullare (Ctrl+Z)
    cache3d.clear(); motore?.render(); return true;
  } catch (e) { console.warn('cancella misura', e); return false; }
}
/** Cancella le misure selezionate (clic su una misura, poi Canc). Quante ne ha cancellate */
export function cancellaSelezionate() {
  let n = 0;
  try { for (const a of annotazioni.selection.getAnnotationsSelected() || []) if (MISURE().includes(a.metadata?.toolName)) { annotazioni.state.removeAnnotation(a.annotationUID); n++; } } catch {}
  if (n) { cache3d.clear(); try { motore?.render(); } catch {} }
  return n;
}
/** Orientamento della vista MPR (assiale, coronale, sagittale): normale al piano, verso «su» dello schermo e centro, in coordinate del paziente */
export function pianoVista(nome) {
  const vp = motore?.getViewport(VP[nome]); if (!vp) return null;
  const c = vp.getCamera(); if (!c?.viewPlaneNormal || !c?.viewUp) return null;
  return { normale: [...c.viewPlaneNormal], su: [...c.viewUp], centro: [...c.focalPoint] };
}
/** 14/11: piani orientati su un sistema della testa (es. piano orbito-meatale): X = sinistra, D = posteriore, S = superiore
 *  (ortonormali). Le tre viste ripartono da quelle standard e ruotano insieme; il centro delle linee va in «centro». */
export function orientaPiani({ X, D, S, centro }) {
  if (!motore) return false;
  ripristina();
  const rot = (v) => [0, 1, 2].map((c) => v[0] * X[c] + v[1] * D[c] + v[2] * S[c]);
  for (const nome of ['assiale', 'coronale', 'sagittale']) {
    try {
      const vp = motore.getViewport(VP[nome]), cam = vp.getCamera(), fp = cam.focalPoint, pos = cam.position;
      const d = pos.map((v, i) => v - fp[i]), dist = Math.hypot(...d) || 500, segno = d[0] * cam.viewPlaneNormal[0] + d[1] * cam.viewPlaneNormal[1] + d[2] * cam.viewPlaneNormal[2] >= 0 ? 1 : -1;
      const n = rot(cam.viewPlaneNormal), su = rot(cam.viewUp);
      vp.setCamera({ viewPlaneNormal: n, viewUp: su, focalPoint: [...centro], position: centro.map((v, i) => v + segno * dist * n[i]) });
      vp.render();
    } catch (e) { console.warn('orientaPiani', e); }
  }
  try { const c = ToolGroupManager.getToolGroup(ID_GRUPPO_MPR)?.getToolInstance(CrosshairsTool.toolName); if (c) { c.toolCenter = [...centro]; c.computeToolCenter?.(); } } catch {}
  try { motore.render(); } catch {}
  return true;
}
export function ridimensiona() { try { motore?.resize(true, true); } catch {} }

export function chiudi() {
  APERTO = null; liberaAttese();
  for (const [el, tipo, f] of CLIC_CENTRO.splice(0)) el.removeEventListener(tipo, f);
  try { for (const [el, f] of vertAscolto) el.removeEventListener(Enums.Events.IMAGE_RENDERED, f); } catch {} vertAscolto = []; vertebre = null;
  // prima si disattivano gli strumenti, così tolgono i loro ascoltatori dagli elementi
  try { const g = ToolGroupManager.getToolGroup(ID_GRUPPO_MPR); for (const t of Object.keys(g?.toolOptions || {})) g.setToolDisabled(t); } catch {}
  try { const g = ToolGroupManager.getToolGroup(ID_GRUPPO_3D); for (const t of Object.keys(g?.toolOptions || {})) g.setToolDisabled(t); } catch {}
  try { ToolGroupManager.destroyToolGroup(ID_GRUPPO_MPR); } catch {}
  try { ToolGroupManager.destroyToolGroup(ID_GRUPPO_3D); } catch {}
  try { motore?.destroy(); } catch {}
  motore = null;
  try { if (idVolume) cache.removeVolumeLoadObject(idVolume); } catch {}
  try { if (idPet) cache.removeVolumeLoadObject(idPet); } catch {}
  idPet = null;
  try { if (idVR) cache.removeVolumeLoadObject(idVR); } catch {}
  try { if (idSeg) cache.removeVolumeLoadObject(idSeg); } catch {}
  luceCinema = null; segueCamera = null; luciStandard = null;
  fineCorrezione(); segE = null;
  idVR = null; idSeg = null; segInfo = null; cacheCorpo = null; vasiR = null; cacheCorpo3d = null; baseVR = null; tagli = []; mipVR = false; tfBase = null; vistaCorrente = null; togliRiquadro();
  for (const c of CENTRI.splice(0)) { try { c.el.removeEventListener(Enums.Events.IMAGE_RENDERED, aggiornaCentri); c.dot.remove(); } catch {} }
  try { if (cpr) { for (const [el, tipo, f] of cpr.ascoltatori) el.removeEventListener(tipo, f); for (const c of cpr.tele) c.remove(); } } catch {}
  cpr = null; iaVaso = null; cacheR = null; cacheL = null;
  try { cache.purgeCache(); } catch {}
  try { csUtils.genericMetadataProvider.clear(); } catch {}
  idVolume = null;
  VOL = null; cache3d.clear();
  try { STORIA_MPR.tutte = true; annotazioni.state.removeAllAnnotations(); } catch {}
  STORIA_MPR.tutte = false; STORIA_MPR.fatte = []; STORIA_MPR.annullate = [];
}

// =============================================================================================
// ELABORAZIONI DEL VOLUME (solo TC): 3D senza lettino / senza osso, segmentazioni, CPR
// =============================================================================================
const IDX = (i, j, k) => (k * VOL.dim[1] + j) * VOL.dim[0] + i;
/** Corpo per strato: soglia −500 HU, componenti grandi; tutto ciò che non è raggiungibile dal bordo
 *  passando fuori dal corpo resta dentro (così i polmoni sono «dentro» e il lettino «fuori»). */
function mascheraCorpo(f = 1) {
  const [W0, H0, N] = VOL.dim, W = Math.ceil(W0 / f), H = Math.ceil(H0 / f), d = VOL.dati;
  const dentro = new Uint8Array(W * H * N), lab = new Int32Array(W * H), coda = new Int32Array(W * H);
  for (let k = 0; k < N; k++) {
    lab.fill(0);
    const T = new Uint8Array(W * H), o0 = k * W0 * H0;
    for (let j = 0; j < H; j++) { const r0 = o0 + Math.min(H0 - 1, j * f) * W0; for (let i = 0; i < W; i++) T[j * W + i] = d[r0 + Math.min(W0 - 1, i * f)] > -500 ? 1 : 0; }
    const tess = (i, j) => T[j * W + i] === 1;
    // componenti dei tessuti
    const aree = [0];
    for (let p = 0; p < W * H; p++) {
      if (lab[p] || !tess(p % W, (p / W) | 0)) continue;
      const L = aree.length; let qn = 0, qi = 0, a = 0; coda[qn++] = p; lab[p] = L;
      while (qi < qn) { const q = coda[qi++], x = q % W, y = (q / W) | 0; a++;
        if (x > 0 && !lab[q - 1] && tess(x - 1, y)) { lab[q - 1] = L; coda[qn++] = q - 1; }
        if (x < W - 1 && !lab[q + 1] && tess(x + 1, y)) { lab[q + 1] = L; coda[qn++] = q + 1; }
        if (y > 0 && !lab[q - W] && tess(x, y - 1)) { lab[q - W] = L; coda[qn++] = q - W; }
        if (y < H - 1 && !lab[q + W] && tess(x, y + 1)) { lab[q + W] = L; coda[qn++] = q + W; } }
      aree.push(a);
    }
    const max = aree.reduce((m, a) => (a > m ? a : m), 0), tieni = aree.map((a) => a >= max * 0.08 && a > 50 / f / f);
    // fuori: dal bordo, attraverso i pixel che non sono corpo
    const fuori = new Uint8Array(W * H); let qn = 0, qi = 0;
    const tieniU = Uint8Array.from(tieni, (x) => (x ? 1 : 0)), corpo = (q) => lab[q] !== 0 && tieniU[lab[q]] === 1;
    for (let x = 0; x < W; x++) for (const y of [0, H - 1]) { const q = y * W + x; if (!corpo(q) && !fuori[q]) { fuori[q] = 1; coda[qn++] = q; } }
    for (let y = 0; y < H; y++) for (const x of [0, W - 1]) { const q = y * W + x; if (!corpo(q) && !fuori[q]) { fuori[q] = 1; coda[qn++] = q; } }
    while (qi < qn) { const q = coda[qi++], x = q % W, y = (q / W) | 0;
      if (x > 0 && !fuori[q - 1] && !corpo(q - 1)) { fuori[q - 1] = 1; coda[qn++] = q - 1; }
      if (x < W - 1 && !fuori[q + 1] && !corpo(q + 1)) { fuori[q + 1] = 1; coda[qn++] = q + 1; }
      if (y > 0 && !fuori[q - W] && !corpo(q - W)) { fuori[q - W] = 1; coda[qn++] = q - W; }
      if (y < H - 1 && !fuori[q + W] && !corpo(q + W)) { fuori[q + W] = 1; coda[qn++] = q + W; } }
    const o = k * W * H; for (let q = 0; q < W * H; q++) dentro[o + q] = fuori[q] ? 0 : 1;
  }
  return { dentro, W, H, N, f };
}
/** Osso: semi nella corticale (≥ 450 HU), crescita nello spongioso (≥ 170 HU) per al massimo 6 voxel,
 *  poi un voxel di margine. I vasi con mdc (200-450 HU) che toccano l'osso restano quasi sempre. */
function mascheraOsso() {
  const [W, H, N] = VOL.dim, d = VOL.dati, n = W * H * N;
  const dist = new Uint8Array(n); let coda = [];
  for (let p = 0; p < n; p++) if (d[p] >= 450) { dist[p] = 1; coda.push(p); }
  for (let liv = 2; liv <= 7 && coda.length; liv++) {
    const nuova = [];
    for (const p of coda) { const i = p % W, j = ((p / W) | 0) % H, k = (p / (W * H)) | 0;
      for (const [q, ok] of [[p - 1, i > 0], [p + 1, i < W - 1], [p - W, j > 0], [p + W, j < H - 1], [p - W * H, k > 0], [p + W * H, k < N - 1]])
        if (ok && !dist[q] && d[q] >= 170) { dist[q] = liv; nuova.push(q); } }
    coda = nuova;
  }
  // margine di un voxel nel piano (effetto di volume parziale)
  const out = new Uint8Array(n);
  for (let p = 0; p < n; p++) if (dist[p]) { out[p] = 1; const i = p % W, j = ((p / W) | 0) % H;
    if (i > 0 && d[p - 1] > 90) out[p - 1] = 1; if (i < W - 1 && d[p + 1] > 90) out[p + 1] = 1; if (j > 0 && d[p - W] > 90) out[p - W] = 1; if (j < H - 1 && d[p + W] > 90) out[p + W] = 1; }
  return out;
}
/** Gabbia toracica: l'osso degli strati con i polmoni e dei 6 cm sotto (coste, sterno, clavicole, scapole) tranne la colonna:
 *  si tiene l'osso entro 4 cm dal centro della colonna, trovato strato per strato vicino alla linea mediana,
 *  nella metà posteriore del corpo. */
function mascheraGabbia() {
  const [W, H, N] = VOL.dim, WH = W * H, osso = mascheraOsso(), out = new Uint8Array(osso.length);
  const R = ridotta(), C = mascheraCorpo(2).dentro, pol = polmoni(R, C);
  const conPolmone = new Uint8Array(N); for (let p = 0; p < pol.length; p++) if (pol[p]) conPolmone[(p / (R.W * R.H)) | 0] = 1;
  // le ultime coste (fluttuanti) scendono sotto la base dei polmoni: si estende di 6 cm verso i piedi
  const su = VOL.assi[2][2] >= 0 ? 1 : -1, ext = Math.round(60 / VOL.sp[2]);
  const ks = [...conPolmone.keys()].filter((k) => conPolmone[k]);
  if (ks.length) { const kb = su > 0 ? Math.min(...ks) : Math.max(...ks); for (let t = 1; t <= ext; t++) { const k = kb - su * t; if (k >= 0 && k < N) conPolmone[k] = 1; } }
  const xm = lineaMediana(R, C), sx = VOL.sp[0], sy = VOL.sp[1];
  const colonnaX = (i) => VOL.origine[0] + VOL.assi[0][0] * i * sx;   // assiale: x del paziente dalla colonna dell'immagine
  for (let k = 0; k < N; k++) {
    if (!conPolmone[k]) continue;
    const o = k * WH;
    // metà posteriore del corpo in questo strato (in LPS la y cresce verso il dorso)
    let y0 = H, y1 = 0; for (let j = 0; j < H; j += 2) for (let i = 0; i < W; i += 4) if (C[(k * R.H + Math.min(R.H - 1, j >> 1)) * R.W + Math.min(R.W - 1, i >> 1)]) { if (j < y0) y0 = j; if (j > y1) y1 = j; }
    const dorso = VOL.assi[1][1] >= 0 ? (j) => j > (y0 + y1) / 2 : (j) => j < (y0 + y1) / 2;
    let ci = 0, cj = 0, cn = 0;
    for (let j = 0; j < H; j++) { if (!dorso(j)) continue; for (let i = 0; i < W; i++) if (osso[o + j * W + i] && Math.abs(colonnaX(i) - xm) < 25) { ci += i; cj += j; cn++; } }
    if (cn < 20) continue;
    ci /= cn; cj /= cn;
    for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { const p = o + j * W + i; if (osso[p] && Math.hypot((i - ci) * sx, (j - cj) * sy) > 40) out[p] = 1; }
  }
  return out;
}
let idVR = null, cacheCorpo = null;
/** 3D (volume rendering) senza lettino e/o senza osso; la vista MPR resta sul volume originale */
export async function volume3d({ lettino = false, osso = false, gabbia = false, preset } = {}) {
  await attendiPieno();
  if (vista3d) return vista3d({ tipo: preset || presetVR || 'CT-AAA', lettino: !lettino, osso, gabbia });
  if (!motore || !VOL) return { ok: false };
  if (VOL.unita !== 'HU') return { ok: false, motivo: 'solo per la TC' };
  const vr = motore.getViewport(VP.vr), cam = vr.getCamera();
  // prima si libera il 3D elaborato precedente: due copie del volume intero nella memoria grafica, oltre a quello
  // dell'MPR, su molti computer fanno perdere il contesto WebGL e il 3D resta nero («cancella tutto»)
  if (idVR) { const vecchio = idVR; idVR = null; await setVolumesForViewports(motore, volumiVR(), [VP.vr]); try { cache.removeVolumeLoadObject(vecchio); } catch {} }
  if (lettino || osso || gabbia) {
    try {
      const dati = new Int16Array(VOL.dati.length); dati.set(VOL.dati);
      // senza osso / gabbia si toglie sempre anche il lettino (denso come l'osso, resterebbe sospeso nel 3D)
      cacheCorpo ||= mascheraCorpo(1);
      { const m = cacheCorpo.dentro; for (let p = 0; p < dati.length; p++) if (!m[p]) dati[p] = -1024; }
      if (osso) { const m = mascheraOsso(); for (let p = 0; p < dati.length; p++) if (m[p]) dati[p] = 30; }
      else if (gabbia) { const m = mascheraGabbia(); for (let p = 0; p < dati.length; p++) if (m[p]) dati[p] = 30; }
      // volumi grandi: il 3D si fa a metà risoluzione nel piano (media 2×2), basta per la vista e occupa un quarto
      const g = VOL.dim[0] * VOL.dim[1] * VOL.dim[2] > 30e6 ? dimezzaVR(dati) : { dati, dim: VOL.dim, sp: VOL.sp, origine: VOL.origine };
      const v = volumeDaDati('quizVR', g.dati, { dim: g.dim, sp: g.sp, origine: g.origine, assi: VOL.assi });
      idVR = v.volumeId;
      await setVolumesForViewports(motore, volumiVR(), [VP.vr]);
    } catch (e) {
      console.error(e); idVR = null; await setVolumesForViewports(motore, volumiVR(), [VP.vr]);
      presetVR = preset || presetVR || 'CT-AAA'; modo3d(); vr.setCamera(cam); vr.render();
      return { ok: false, motivo: 'memoria insufficiente su questo dispositivo (' + e.message + ')' };
    }
  }
  presetVR = preset || presetVR || 'CT-AAA';
  modo3d(); vr.setCamera(cam); vr.render();
  if (idPet && aspettoPet) aspettoFusione(aspettoPet);
  return { ok: true };
}

// =============================================================================================
// 14/11: 3D rivisto. Preset curati (Vascular, Angiography, Willis, Angio e ossa con colori diversi), lettino tolto di
// base, rimozioni più fini (corpo come componente 3D, osso con le cavità riempite), torace «interno» per vasi e polmone,
// finestra (contrasto) sul volume rendering, Ritaglio a mano libera con annulla e reset, punto centrale delle linee.
// =============================================================================================
const PRESET_QR = [
  // solo vasi (volume con i soli vasi): rosso, calcificazioni e mdc densissimo giallo chiaro
  { name: 'QR-Vascular', gradientOpacity: '4 0 1 255 1', specularPower: '12', specular: '0.3', shade: '1', ambient: '0.15', diffuse: '0.85', interpolation: '1',
    scalarOpacity: '12 -3024 0 100 0 180 0.5 320 0.8 900 0.85 3071 0.85',
    colorTransfer: '24 -3024 0 0 0 100 0.45 0.03 0.03 200 0.78 0.1 0.08 380 0.95 0.22 0.18 800 1 0.92 0.7 3071 1 1 0.9' },
  // vasi e ossa con colori diversi: l'osso è codificato sotto l'aria (−1150…−1900), i vasi restano nei valori reali
  { name: 'QR-AngioOssa', gradientOpacity: '4 0 1 255 1', specularPower: '12', specular: '0.3', shade: '1', ambient: '0.15', diffuse: '0.85', interpolation: '1',
    scalarOpacity: '20 -3024 0.85 -1900 0.85 -1240 0.7 -1170 0 -1030 0 100 0 180 0.5 320 0.8 900 0.85 3071 0.85',
    colorTransfer: '36 -3024 0.95 0.93 0.84 -1900 0.95 0.93 0.84 -1240 0.9 0.85 0.72 -1170 0.9 0.85 0.72 -1030 0 0 0 100 0.45 0.03 0.03 200 0.78 0.1 0.08 380 0.95 0.22 0.18 3071 1 0.92 0.7' },
  // 28/12: controllo della sottrazione: vasi bianchi, in verde trasparente l'osso tolto (stessa codifica sotto l'aria di QR-AngioOssa)
  { name: 'QR-AngioVerde', gradientOpacity: '4 0 1 255 1', specularPower: '10', specular: '0.1', shade: '1', ambient: '0.35', diffuse: '0.75', interpolation: '1',
    scalarOpacity: '20 -3024 0.05 -1900 0.05 -1240 0.02 -1170 0 -1030 0 100 0 180 0.5 320 0.8 900 0.85 3071 0.85',
    colorTransfer: '32 -3024 0.1 0.85 0.6 -1170 0.1 0.85 0.6 -1030 0 0 0 100 0.6 0.6 0.6 200 0.85 0.85 0.85 380 1 1 1 900 1 1 1 3071 1 1 1' },
  // MIP dei vasi (Angiography): rampa lineare in grigi
  { name: 'QR-MIP', gradientOpacity: '4 0 1 255 1', specularPower: '1', specular: '0', shade: '0', ambient: '1', diffuse: '0', interpolation: '1',
    scalarOpacity: '8 -3024 0 90 0 160 1 3071 1', colorTransfer: '16 -3024 0 0 0 90 0 0 0 340 1 1 1 3071 1 1 1' },
  // ossa: solo dall'osso in su (prima «CT-Bone» mostrava anche cute e muscoli); avorio
  { name: 'QR-Ossa', gradientOpacity: '4 0 1 255 1', specularPower: '10', specular: '0.25', shade: '1', ambient: '0.15', diffuse: '0.85', interpolation: '1',
    scalarOpacity: '10 -3024 0 140 0 260 0.6 700 0.85 3071 0.9', colorTransfer: '16 -3024 0.62 0.5 0.35 140 0.62 0.5 0.35 400 0.93 0.88 0.76 3071 1 0.98 0.92' },
  // torace interno (cute e parete già tolte): vasi, cuore e mediastino; l'aria dei polmoni trasparente
  { name: 'QR-Torace', gradientOpacity: '4 0 1 255 1', specularPower: '10', specular: '0.2', shade: '1', ambient: '0.15', diffuse: '0.85', interpolation: '1',
    scalarOpacity: '12 -3024 0 -350 0 -120 0.25 60 0.6 300 0.85 3071 0.85', colorTransfer: '20 -3024 0 0 0 -350 0.55 0.25 0.15 40 0.85 0.35 0.3 250 1 0.55 0.5 3071 1 1 0.95' },
  // arterie polmonari: il sangue opacizzato (≥ 150 HU) rosso pieno, il resto del mediastino tenue
  { name: 'QR-AP', gradientOpacity: '4 0 1 255 1', specularPower: '10', specular: '0.25', shade: '1', ambient: '0.15', diffuse: '0.85', interpolation: '1',
    scalarOpacity: '12 -3024 0 -300 0 -100 0.06 100 0.08 200 0.75 3071 0.85', colorTransfer: '20 -3024 0 0 0 -300 0.4 0.3 0.3 100 0.6 0.45 0.45 200 0.9 0.15 0.12 3071 1 0.4 0.3' },
  // 26/12: polmoni e vie aeree «di vetro»: si vede solo il passaggio aria → tessuto (pleura, parete della trachea e dei
  // bronchi, vasi), quasi trasparente; l'interno e il resto del corpo non si vedono
  { name: 'QR-Vetro', gradientOpacity: '4 0 0 160 1', specularPower: '25', specular: '0.45', shade: '1', ambient: '0.3', diffuse: '0.8', interpolation: '1',
    scalarOpacity: '14 -3024 0 -900 0 -780 0.05 -560 0.16 -380 0.1 -200 0 3071 0',
    colorTransfer: '20 -3024 0.1 0.35 0.85 -800 0.15 0.5 0.95 -550 0.35 0.72 1 -300 0.75 0.93 1 3071 1 1 1' },
  // cute e tessuti molli (26/12): prima «CT-Soft-Tissue» di vtk.js, senza luce e con un gradino netto di opacità: la pelle usciva
  // grigia a venature concentriche. Ora luce, rampa dolce e un solo colore dove il raggio incontra la pelle (argilla neutra, non color carne); nei tagli (riquadro,
  // ritaglio) si distinguono grasso, muscolo e osso
  { name: 'QR-Cute', gradientOpacity: '4 0 1 255 1', specularPower: '12', specular: '0.12', shade: '1', ambient: '0.2', diffuse: '0.85', interpolation: '1',
    scalarOpacity: '12 -3024 0 -420 0 -250 0.12 -100 0.5 20 0.9 3071 0.95',
    colorTransfer: '24 -3024 0.8 0.76 0.7 30 0.8 0.76 0.7 75 0.72 0.42 0.38 180 0.78 0.42 0.37 320 0.95 0.9 0.8 3071 1 0.98 0.92' },
  { name: 'QR-MIP-RM', gradientOpacity: '4 0 1 255 1', specularPower: '1', specular: '0', shade: '0', ambient: '1', diffuse: '0', interpolation: '1',
    scalarOpacity: '6 0 0 300 0 3000 1', colorTransfer: '12 0 0 0 0 300 0 0 0 3000 1 1 1' },
];
function registraPresetQR() {
  try { for (const p of PRESET_QR) if (!CONSTANTS.VIEWPORT_PRESETS.some((x) => x.name === p.name)) CONSTANTS.VIEWPORT_PRESETS.push(p); } catch (e) { console.warn('preset', e); }
}
// corpo come componente 3D: maschera per strato (griglia ridotta di 2), erosa di 2 voxel nel piano (si staccano lettino,
// supporti e cuscini che toccano), componenti 3D: restano la più grande e quelle almeno al 30% (braccia staccate), poi
// ricostruite dentro la maschera di partenza. Il lettino resta fuori anche quando nel singolo strato è grande.
let cacheCorpo3d = null;
function corpo3dR() {
  if (cacheCorpo3d?.vol === VOL) return cacheCorpo3d.m;
  const C = mascheraCorpo(2), { W, H, N } = C, er = erodi(C.dentro, W, H, N, 2), { lab, comp } = componenti3d(er, W, H, N);
  const max = comp.reduce((a, c) => Math.max(a, c.n), 0), tieni = new Uint8Array(comp.length + 2);
  for (const c of comp) if (c.n >= max * 0.3) tieni[c.L] = 1;
  let m = new Uint8Array(er.length); for (let p = 0; p < m.length; p++) if (tieni[lab[p]]) m[p] = 1;
  m = dilataIn(m, C.dentro, W, H, N, 4);
  cacheCorpo3d = { vol: VOL, m: { m, W, H, N, f: 2 } };
  return cacheCorpo3d.m;
}
function corpoPieno() {   // a piena risoluzione: maschera per strato ∧ corpo 3D (allargato di un voxel ridotto)
  cacheCorpo ||= mascheraCorpo(1);
  const [W0, H0, N] = VOL.dim, c = corpo3dR(), out = new Uint8Array(W0 * H0 * N), d = cacheCorpo.dentro;
  for (let k = 0; k < N; k++) for (let j = 0; j < H0; j++) { const jj = Math.min(c.H - 1, j >> 1);
    for (let i = 0; i < W0; i++) { const ii = Math.min(c.W - 1, i >> 1), q = (k * c.H + jj) * c.W + ii, p = (k * H0 + j) * W0 + i;
      if (d[p] && (c.m[q] || (ii > 0 && c.m[q - 1]) || (ii < c.W - 1 && c.m[q + 1]) || (jj > 0 && c.m[q - c.W]) || (jj < c.H - 1 && c.m[q + c.W]))) out[p] = 1; } }
  return out;
}
// osso più completo: come mascheraOsso, con soglia dei semi sopra il sangue opacizzato (angio-TC) e le cavità chiuse
// strato per strato (spongiosa dei corpi vertebrali, canale midollare) se piccole (fino a 20 cm²: non il cranio)
function mascheraOssoFine() {
  const [W, H, N] = VOL.dim, d = VOL.dati, n = W * H * N, R = ridottaC(), dv = VOL.unita === 'HU' ? densitaVasi(R, corpo3dR().m) : null;
  const seme = dv ? semeOssoDa(R, dv, 1.35) : 450;
  const dist = new Uint8Array(n); let coda = [];
  const cal = calcioPerOsso(), calR = (p) => { if (!cal) return 0; const i = p % W, j = ((p / W) | 0) % H, k = (p / (W * H)) | 0,
    ii = Math.min(cal.W - 1, i >> 1), jj = Math.min(cal.H - 1, j >> 1), q = (k * cal.H + jj) * cal.W + ii;
    return cal.m[q] || (ii > 0 && cal.m[q - 1]) || (ii < cal.W - 1 && cal.m[q + 1]) || (jj > 0 && cal.m[q - cal.W]) || (jj < cal.H - 1 && cal.m[q + cal.W]); };
  for (let p = 0; p < n; p++) if (d[p] >= seme && !calR(p)) { dist[p] = 1; coda.push(p); }
  for (let liv = 2; liv <= 8 && coda.length; liv++) {
    const nuova = [];
    for (const p of coda) { const i = p % W, j = ((p / W) | 0) % H, k = (p / (W * H)) | 0;
      for (const [q, ok] of [[p - 1, i > 0], [p + 1, i < W - 1], [p - W, j > 0], [p + W, j < H - 1], [p - W * H, k > 0], [p + W * H, k < N - 1]])
        if (ok && !dist[q] && d[q] >= 160 && (!dv || d[q] < dv * 0.85 || d[q] >= seme)) { dist[q] = liv; nuova.push(q); } }
    coda = nuova;
  }
  const out = new Uint8Array(n); for (let p = 0; p < n; p++) if (dist[p]) out[p] = 1;
  // cavità piccole chiuse dall'osso, strato per strato
  const maxPix = Math.round(2000 / (VOL.sp[0] * VOL.sp[1])), WH = W * H, lab = new Int32Array(WH), cq = new Int32Array(WH);
  for (let k = 0; k < N; k++) {
    const o = k * WH; lab.fill(0); let L = 1;
    for (let q0 = 0; q0 < WH; q0++) {
      if (lab[q0] || out[o + q0]) continue;
      L++; let qi = 0, qn = 0, bordo = false; cq[qn++] = q0; lab[q0] = L;
      while (qi < qn) { const q = cq[qi++], x = q % W, y = (q / W) | 0; if (x === 0 || y === 0 || x === W - 1 || y === H - 1) bordo = true;
        for (const [b, ok] of [[q - 1, x > 0], [q + 1, x < W - 1], [q - W, y > 0], [q + W, y < H - 1]]) if (ok && !lab[b] && !out[o + b]) { lab[b] = L; cq[qn++] = b; } }
      if (!bordo && qn <= maxPix) for (let t = 0; t < qn; t++) out[o + cq[t]] = 1;
    }
  }
  // un voxel di margine nel piano (volume parziale)
  const m2 = out.slice();
  for (let p = 0; p < n; p++) if (out[p]) { const i = p % W, j = ((p / W) | 0) % H;
    if (i > 0 && d[p - 1] > 90) m2[p - 1] = 1; if (i < W - 1 && d[p + 1] > 90) m2[p + 1] = 1; if (j > 0 && d[p - W] > 90) m2[p - W] = 1; if (j < H - 1 && d[p + W] > 90) m2[p + W] = 1; }
  return m2;
}
// torace «interno»: inviluppo convesso dei polmoni strato per strato (griglia ridotta), allargato di 2 voxel: cuore,
// mediastino, vasi e polmoni restano, la parete (cute, muscoli, coste in gran parte) va via
function toraceInternoR() {
  const R = ridottaC(), C = corpo3dR().m, pol = polmoni(R, C), { W, H, N } = R, WH = W * H, out = new Uint8Array(W * H * N);
  let strati = 0;
  for (let k = 0; k < N; k++) {
    const pts = []; for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) if (pol[k * WH + j * W + i]) pts.push([i, j]);
    if (pts.length < 20) continue; strati++;
    pts.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
    const cr = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]), lo = [], hi = [];
    for (const p of pts) { while (lo.length >= 2 && cr(lo[lo.length - 2], lo[lo.length - 1], p) <= 0) lo.pop(); lo.push(p); }
    for (let t = pts.length - 1; t >= 0; t--) { const p = pts[t]; while (hi.length >= 2 && cr(hi[hi.length - 2], hi[hi.length - 1], p) <= 0) hi.pop(); hi.push(p); }
    const poli = lo.slice(0, -1).concat(hi.slice(0, -1));
    for (let j = 0; j < H; j++) {   // riempimento a righe
      const xs = []; for (let a = 0; a < poli.length; a++) { const p = poli[a], q = poli[(a + 1) % poli.length];
        if ((p[1] <= j && q[1] > j) || (q[1] <= j && p[1] > j)) xs.push(p[0] + (j - p[1]) / (q[1] - p[1]) * (q[0] - p[0])); }
      xs.sort((a, b) => a - b); for (let t = 0; t + 1 < xs.length; t += 2) for (let i = Math.ceil(xs[t]); i <= Math.floor(xs[t + 1]); i++) out[k * WH + j * W + i] = 1;
    }
  }
  return strati ? { m: dilataIn(out, new Uint8Array(out.length).fill(1), W, H, N, 2), W, H, N } : null;
}
// vasi del torace / arterie polmonari: i polmoni con i loro vasi (buchi della maschera riempiti strato per strato) più i vasi
// con mdc (segmentazione dei vasi: cuore, aorta, tronco polmonare). Niente parete e niente «inviluppo»: nessuna superficie
// di taglio davanti al cuore.
function toraceVasiR() {
  const R = ridottaC(), C = corpo3dR().m, pol = polmoni(R, C); let tot = 0; for (let p = 0; p < pol.length; p++) tot += pol[p];
  if (!tot) return null;
  const m = riempiBuchi(pol.slice(), R.W, R.H, R.N);
  try { const v = vasi(R, C); if (v.tot) for (let p = 0; p < m.length; p++) if (v.m[p]) m[p] = 1; } catch (e) { console.warn('vasi', e); }
  return { m, W: R.W, H: R.H, N: R.N };
}
// polmoni con trachea e bronchi, anche nel collo: la componente d'aria dei polmoni comprende le vie aeree collegate.
// Due voxel di margine nel piano per la parete. est = ingombro in mm lungo gli assi del volume, per inquadrare e per il riquadro
function polmoniVieAereeR() {
  const R = ridottaC(), C = corpo3dR().m, { r, W, H, N } = R, n = W * H * N, m = polmoni(R, C);
  let tot = 0; for (let p = 0; p < n; p++) tot += m[p]; if (!tot) return null;
  const est = [0, 1, 2].map(() => [Infinity, -Infinity]);
  for (let p = 0; p < n; p++) if (m[p]) [(p % W) * R.sp[0], (((p / W) | 0) % H) * R.sp[1], ((p / (W * H)) | 0) * R.sp[2]].forEach((v, a) => { if (v < est[a][0]) est[a][0] = v; if (v > est[a][1]) est[a][1] = v; });
  return { m: dilataIn(m, new Uint8Array(n).fill(1), W, H, N, 2), W, H, N, est: est.map(([x, y]) => [x - 5, y + 5]) };
}
// solo colonna (26/12): il centro della vertebra si segue strato per strato, da metà volume verso la testa e verso il bacino
// (scoliosi e curve comprese); attorno resta l'osso entro 36 mm ai lati, 34 davanti e 62 dietro (processi spinosi). Coste, spalle,
// sterno e ali iliache restano fuori. Ci si ferma al cranio (anello osseo chiuso e grande) e dove l'osso finisce (coccige)
const media3z = (d, W, H, N) => { const WH = W * H, o = new Int16Array(d.length); for (let k = 0; k < N; k++) { const a = Math.max(0, k - 1) * WH, b = k * WH, c = Math.min(N - 1, k + 1) * WH; for (let q = 0; q < WH; q++) o[b + q] = (d[a + q] + 2 * d[b + q] + d[c + q]) >> 2; } return o; };
function colonnaPiena() {
  if (Math.abs(VOL.assi[2][2]) < 0.8) return { motivo: 'serve una serie assiale' };
  const [W, H, N] = VOL.dim, WH = W * H, [sx, sy, sz] = VOL.sp, osso = mascheraOssoFine(), R = ridottaC(), C = corpo3dR().m;
  const ic = Math.round((lineaMediana(R, C) - VOL.origine[0]) / (VOL.assi[0][0] * sx)), dorso = VOL.assi[1][1] >= 0 ? 1 : -1;
  const baricentro = (k, ci, cj, lat, av, di) => { let a = 0, b = 0, n = 0; const J = Math.ceil(Math.max(av, di) / sy), I = Math.ceil(lat / sx);
    for (let j = Math.max(0, Math.round(cj) - J); j <= Math.min(H - 1, Math.round(cj) + J); j++) { const y = (j - cj) * sy * dorso; if (y < -av || y > di) continue;
      for (let i = Math.max(0, Math.round(ci) - I); i <= Math.min(W - 1, Math.round(ci) + I); i++) if (osso[k * WH + j * W + i]) { a += i; b += j; n++; } }
    return n ? { i: a / n, j: b / n, mm2: n * sx * sy } : null; };
  const parti = (k) => { let y0 = H, y1 = -1; for (let j = 0; j < R.H; j++) for (let i = 0; i < R.W; i += 2) if (C[(k * R.H + j) * R.W + i]) { if (j * 2 < y0) y0 = j * 2; if (j * 2 > y1) y1 = j * 2; }
    if (y1 < 0) return null; const m = (y0 + y1) / 2, mezza = (y1 - y0) * sy / 2; return baricentro(k, ic, m + dorso * mezza / 2 / sy, 25, mezza / 2, mezza / 2); };
  let k0 = -1, c0 = null; for (let t = 0; t < N && !c0; t++) { const k = (N >> 1) + (t & 1 ? (t + 1) >> 1 : -(t >> 1)); if (k < 0 || k >= N) continue; const b = parti(k); if (b?.mm2 > 400) { k0 = k; c0 = b; } }
  if (!c0) return { motivo: 'colonna non trovata in questa serie' };
  // cavità chiusa dall'osso più grande di 40 cm² nello strato: cranio
  const cranio = (k) => { const m = new Uint8Array(R.W * R.H); let n = 0; for (let j = 0; j < R.H; j++) for (let i = 0; i < R.W; i++) if (R.rmax[(k * R.H + j) * R.W + i] > 250) { m[j * R.W + i] = 1; n++; }
    const q = riempiBuchi(m, R.W, R.H, 1); let t = 0; for (let p = 0; p < q.length; p++) t += q[p]; return (t - n) * R.sp[0] * R.sp[1] > 4000; };
  const out = new Uint8Array(WH * N), zona = new Uint8Array(WH * N), passo = (sz + 0.4) * 1.2;
  for (const v of [1, -1]) { let c = { ...c0 }, vuoti = 0;
    for (let k = v > 0 ? k0 : k0 - 1; k >= 0 && k < N; k += v) {
      const b = baricentro(k, c.i, c.j, 24, 24, 34);
      if (!b || b.mm2 < 60) { if (++vuoti * sz > 15) break; } else { vuoti = 0; const dx = (b.i - c.i) * sx, dy = (b.j - c.j) * sy, L = Math.hypot(dx, dy), f = L > passo ? passo / L : 1; c = { i: c.i + dx * f / sx, j: c.j + dy * f / sy }; }
      if (cranio(k)) break;
      for (let j = 0; j < H; j++) { const y = (j - c.j) * sy * dorso; if (y < -34 || y > 62) continue; const ry = y < 0 ? y / 34 : y / 62;
        for (let i = 0; i < W; i++) { const p = k * WH + j * W + i, x = Math.abs(i - c.i) * sx; if (x <= 36 && (x / 40) ** 2 + ry * ry <= 1.15) { zona[p] = 1; if (osso[p]) out[p] = 1; } } }
    } }
  // resta il pezzo più grande (e quelli almeno al 3%): via frammenti di coste, calcificazioni e cateteri
  const { lab, comp } = componenti3d(out, W, H, N), max = comp.reduce((a, c) => Math.max(a, c.n), 0), ok = new Uint8Array(comp.length + 1); for (const c of comp) if (c.n >= max * 0.03) ok[c.L] = 1;
  const est = [0, 1, 2].map(() => [Infinity, -Infinity]);
  for (let p = 0; p < out.length; p++) { if (!out[p]) continue; if (!ok[lab[p]]) { out[p] = 0; continue; }
    [(p % W) * sx, (((p / W) | 0) % H) * sy, ((p / WH) | 0) * sz].forEach((x, a) => { if (x < est[a][0]) est[a][0] = x; if (x > est[a][1]) est[a][1] = x; }); }
  if (max * sx * sy * sz < 5000) return { motivo: 'colonna non trovata in questa serie' };
  // superficie piena anche con osso poco denso: nel riquadro della colonna la maschera si chiude (2 voxel e buchi per strato) e la
  // spongiosa sotto la soglia del preset si porta appena sopra; il canale (liquor e midollo, sotto 90 HU in media) resta vuoto
  const lo = est.map(([x], a) => Math.max(0, Math.round(x / VOL.sp[a]) - 4)), hi = est.map(([, y], a) => Math.min(VOL.dim[a] - 1, Math.round(y / VOL.sp[a]) + 4));
  const w = hi[0] - lo[0] + 1, h = hi[1] - lo[1] + 1, n = hi[2] - lo[2] + 1; let m = new Uint8Array(w * h * n); const v = new Int16Array(w * h * n), uno = new Uint8Array(w * h * n).fill(1);
  for (let k = 0; k < n; k++) for (let j = 0; j < h; j++) { const o = ((k + lo[2]) * H + j + lo[1]) * W + lo[0], q = (k * h + j) * w; for (let i = 0; i < w; i++) { m[q + i] = out[o + i]; v[q + i] = VOL.dati[o + i]; } }
  const media = media3z(liscia(v, w, h, n), w, h, n);
  // corpi vertebrali con corticale sottile (osteoporosi, mdc): dalla maschera si cresce nella spongiosa (oltre 105 HU in media) fino
  // a 14 mm, mai nei vasi con mdc, che toccano la colonna davanti
  let vs = null; try { const x = vasi(R, C); if (x.tot) vs = dilataIn(x.m, new Uint8Array(x.m.length).fill(1), R.W, R.H, R.N, 1); } catch (e) { console.warn('vasi', e); }
  const cand = new Uint8Array(m.length);
  for (let k = 0; k < n; k++) for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const p = (k * h + j) * w + i; if (media[p] <= 105 || !zona[((k + lo[2]) * H + j + lo[1]) * W + i + lo[0]]) continue;
    if (vs && vs[((k + lo[2]) * R.H + Math.min(R.H - 1, (j + lo[1]) >> 1)) * R.W + Math.min(R.W - 1, (i + lo[0]) >> 1)]) continue; cand[p] = 1; }
  m = dilataIn(m, cand, w, h, n, Math.round(14 / sx));
  m = riempiBuchi(erodi(dilataIn(m, uno, w, h, n, 2), w, h, n, 2).map((x, p) => x | m[p]), w, h, n);
  const pieno = new Uint8Array(m.length); for (let p = 0; p < m.length; p++) if (m[p] && media[p] > 90) pieno[p] = 1;
  const cp = componenti3d(pieno, w, h, n), mx = cp.comp.reduce((a, c) => Math.max(a, c.n), 0), si = new Uint8Array(cp.comp.length + 1); for (const c of cp.comp) if (c.n >= mx * 0.02) si[c.L] = 1;
  const valori = new Int16Array(m.length).fill(-1024);
  for (let p = 0; p < m.length; p++) if (pieno[p] && si[cp.lab[p]]) valori[p] = Math.max(300, Math.round((v[p] + media[p]) / 2)); else if (m[p]) valori[p] = 0;
  return { valori, lo, w, h, n, est: est.map(([x, y]) => [x - 5, y + 5]) };
}
// inquadra una zona (mm lungo gli assi del volume) senza cambiare l'orientamento della vista
function inquadra(est) {
  const vp = motore.getViewport(VP.vr), c = vp.getCamera(), f = mondoBox(est.map(([x, y]) => (x + y) / 2)), L = Math.hypot(...[0, 1, 2].map((q) => c.position[q] - c.focalPoint[q]));
  const lato = (v) => est.reduce((t, [x, y], a) => t + Math.abs(punto(VOL.assi[a], v)) * (y - x), 0), dx = croce(c.viewUp, c.viewPlaneNormal), k = vp.canvas.width / Math.max(1, vp.canvas.height);
  vp.setCamera({ focalPoint: f, position: f.map((v, q) => v + c.viewPlaneNormal[q] * L), parallelScale: Math.max(lato(c.viewUp), lato(dx) / k) * 0.54 });
}
const daRidotta = (m, i, j, k) => m.m[(k * m.H + Math.min(m.H - 1, j >> 1)) * m.W + Math.min(m.W - 1, i >> 1)];

// ---- volume del 3D: base (elaborazioni) + ritagli
let baseVR = null, tagli = [], mipVR = false, vistaCorrente = null;
const TORACE = ['CT-Chest-Vessels', 'CT-Pulmonary-Arteries', 'CT-Lung'];
// 28/12: arterie del collo già calcolate sul Mac (strumenti/arterie_collo_ia.py): prob = Uint8Array 0-255 sulla griglia della rete
// (circa 1,2 mm), geo = la sua geometria nel mondo LPS. La probabilità si interpola in modo continuo e il bordo vero lo dà la TC: si
// tengono i voxel con almeno il 15% e la densità del sangue, o con almeno il 50% (calcificazioni comprese)
function soloArterie({ geo, prob }) {
  const [W, H, N] = VOL.dim, d = VOL.dati, [LW, LH, LN] = geo.dim, A = geo.assi, o = geo.origine, sp = geo.sp;
  if (prob.length !== LW * LH * LN) return null;
  const pr = (w) => [0, 1, 2].map((a) => ((w[0] - o[0]) * A[a][0] + (w[1] - o[1]) * A[a][1] + (w[2] - o[2]) * A[a][2]) / sp[a]);
  const mondo = (i, j, k) => [0, 1, 2].map((q) => VOL.origine[q] + VOL.assi[0][q] * i * VOL.sp[0] + VOL.assi[1][q] * j * VOL.sp[1] + VOL.assi[2][q] * k * VOL.sp[2]);
  const p0 = pr(mondo(0, 0, 0)), [pi, pj, pk] = [[1, 0, 0], [0, 1, 0], [0, 0, 1]].map((e) => pr(mondo(...e)).map((v, a) => v - p0[a]));
  // per saltare in fretta il vuoto: riquadro delle probabilità diverse da zero
  const lo = [LW, LH, LN], hi = [-1, -1, -1];
  for (let k = 0, q = 0; k < LN; k++) for (let j = 0; j < LH; j++) for (let i = 0; i < LW; i++, q++) if (prob[q]) { if (i < lo[0]) lo[0] = i; if (i > hi[0]) hi[0] = i; if (j < lo[1]) lo[1] = j; if (j > hi[1]) hi[1] = j; if (k < lo[2]) lo[2] = k; if (k > hi[2]) hi[2] = k; }
  if (hi[0] < 0) return null;
  const LL = LW * LH, passa = (fn) => {
    for (let k = 0; k < N; k++) for (let j = 0; j < H; j++) {
      let x = p0[0] + pj[0] * j + pk[0] * k, y = p0[1] + pj[1] * j + pk[1] * k, z = p0[2] + pj[2] * j + pk[2] * k;
      for (let i = 0; i < W; i++, x += pi[0], y += pi[1], z += pi[2]) {
        if (x < lo[0] - 1 || y < lo[1] - 1 || z < lo[2] - 1 || x > hi[0] + 1 || y > hi[1] + 1 || z > hi[2] + 1) continue;
        const x0 = Math.floor(x), y0 = Math.floor(y), z0 = Math.floor(z), fx = x - x0, fy = y - y0, fz = z - z0; let s = 0;
        for (let c = 0; c < 8; c++) { const xi = x0 + (c & 1), yi = y0 + ((c >> 1) & 1), zi = z0 + (c >> 2);
          if (xi < 0 || yi < 0 || zi < 0 || xi >= LW || yi >= LH || zi >= LN) continue; const v = prob[zi * LL + yi * LW + xi];
          if (v) s += v * (c & 1 ? fx : 1 - fx) * ((c >> 1) & 1 ? fy : 1 - fy) * (c >> 2 ? fz : 1 - fz); }
        if (s >= 38) fn((k * H + j) * W + i, s, i, j, k);
      } } };
  // densità del sangue: mediana dove la rete è sicura
  const isto = new Uint32Array(1600); let n = 0; passa((p, s) => { if (s > 230 && d[p] > 0 && d[p] < 1600) { isto[d[p] | 0]++; n++; } });
  if (!n) return null; let med = 0; for (let t = 0; med < 1600; med++) { t += isto[med]; if (t >= n / 2) break; }
  const dati = new Int16Array(d.length).fill(-1024), e0 = [W, H, N], e1 = [-1, -1, -1]; let tot = 0;
  passa((p, s, i, j, k) => { const v = d[p]; if (!(s >= 128 ? v > med * 0.35 : v > med * 0.55 && v < med * 1.35)) return;
    dati[p] = v; tot++; if (i < e0[0]) e0[0] = i; if (i > e1[0]) e1[0] = i; if (j < e0[1]) e0[1] = j; if (j > e1[1]) e1[1] = j; if (k < e0[2]) e0[2] = k; if (k > e1[2]) e1[2] = k; });
  return tot ? { dati, est: e0.map((v, q) => [v * VOL.sp[q] - 5, e1[q] * VOL.sp[q] + 5]) } : null;
}
/** tipo: id del menu (preset vtk o QR-…); lettino = true per lasciarlo (di base si toglie); osso / gabbia: toglierli */
export async function vista3d({ tipo, lettino = false, osso = false, gabbia = false, arterie = null, ia = null } = {}) {
  await attendiPieno();
  if (!motore || !VOL) return { ok: false };
  registraPresetQR();
  const ct = VOL.unita === 'HU', [W0, H0, N] = VOL.dim, info = {};
  const prima = vistaCorrente?.tipo; let zona = null;
  vistaCorrente = { tipo, lettino, osso, gabbia };
  if (tipo === 'QR-angio-dorata') {
    try { return await angioDorata(ia); } catch (e) { console.error(e); return { ok: false, motivo: 'memoria insufficiente su questo dispositivo (' + e.message + ')' }; }
  }
  let dati = null, preset = tipo, mip = false;
  try {
    if (tipo === 'QR-arterie-ia') {
      if (!ct || !arterie) return { ok: false, motivo: 'arterie con IA non disponibili per questa serie' };
      const a = soloArterie(arterie); if (!a) return { ok: false, motivo: 'nessuna arteria in questo volume' };
      dati = a.dati; vistaCorrente.est = zona = a.est; preset = 'QR-Vascular';
    } else if (/^QR-(vascular|willis|angiography)$/.test(tipo)) {
      const R = ridottaC(), C = ct ? corpo3dR().m : new Uint8Array(R.r.length).fill(1), v = vasi(R, C);
      if (!v.tot) return { ok: false, motivo: 'vasi con mdc non trovati: serve un\'angio-TC o un\'angio-RM' };
      info.soglia = v.soglia;
      dati = new Int16Array(W0 * H0 * N).fill(ct ? -1024 : 0); const d = VOL.dati;
      for (let k = 0; k < N; k++) for (let j = 0; j < H0; j++) for (let i = 0; i < W0; i++) {
        const ii = Math.min(R.W - 1, Math.round(i / R.f)), jj = Math.min(R.H - 1, Math.round(j / R.f)), b = (k * R.H + jj) * R.W + ii;
        if (v.m[b] || (ii > 0 && v.m[b - 1]) || (ii < R.W - 1 && v.m[b + 1]) || (jj > 0 && v.m[b - R.W]) || (jj < R.H - 1 && v.m[b + R.W])) { const p = (k * H0 + j) * W0 + i; dati[p] = d[p]; }
      }
      mip = tipo === 'QR-angiography'; preset = mip ? (ct ? 'QR-MIP' : 'QR-MIP-RM') : ct ? 'QR-Vascular' : 'MR-Angio';
    } else {
      dati = new Int16Array(VOL.dati.length); dati.set(VOL.dati);
      if (ct) {
        if (!lettino) { const m = corpoPieno();
          // cute: si tengono anche due voxel fuori dal corpo, cioè il passaggio graduale pelle → aria: senza, la superficie va a gradini
          if (tipo === 'CT-Soft-Tissue') { for (let p = 0; p < dati.length; p++) if (!m[p] && !m[p - 1] && !m[p + 1] && !m[p - 2] && !m[p + 2] && !m[p - W0] && !m[p + W0] && !m[p - 2 * W0] && !m[p + 2 * W0]) dati[p] = -1024; }
          else for (let p = 0; p < dati.length; p++) if (!m[p]) dati[p] = -1024; }
        if (tipo === 'QR-angio-ossa' || tipo === 'QR-angio-verde') {
          // vasi dalla segmentazione dei vasi (rossi, valori reali); tutto il resto denso (≥ 150 HU: ossa, ma anche
          // calcificazioni e organi molto impregnati) avorio, codificato sotto l'aria
          const R = ridottaC(), v = vasi(R, corpo3dR().m), mv = v.m;
          for (let k = 0; k < N; k++) for (let j = 0; j < H0; j++) for (let i = 0; i < W0; i++) {
            const p = (k * H0 + j) * W0 + i, x = VOL.dati[p]; if (x < 150 || dati[p] === -1024) continue;
            const ii = Math.min(R.W - 1, Math.round(i / R.f)), jj = Math.min(R.H - 1, Math.round(j / R.f)), b = (k * R.H + jj) * R.W + ii;
            if (mv[b] || (ii > 0 && mv[b - 1]) || (ii < R.W - 1 && mv[b + 1]) || (jj > 0 && mv[b - R.W]) || (jj < R.H - 1 && mv[b + R.W])) continue;
            dati[p] = Math.max(-1900, -1150 - (x - 150) * 0.6);
          }
          preset = tipo === 'QR-angio-verde' ? 'QR-AngioVerde' : 'QR-AngioOssa';
        } else if (osso || tipo === 'CT-Pulmonary-Arteries') { const o = mascheraOssoFine(); for (let p = 0; p < dati.length; p++) if (o[p]) dati[p] = 30; }
        else if (gabbia) { const o = mascheraGabbia(); for (let p = 0; p < dati.length; p++) if (o[p]) dati[p] = 30; }
        if (tipo === 'QR-polmoni-vetro') {
          const t = polmoniVieAereeR(); if (!t) return { ok: false, motivo: 'polmoni non trovati: serve una TC del torace' };
          for (let k = 0; k < N; k++) for (let j = 0; j < H0; j++) for (let i = 0; i < W0; i++) if (!daRidotta(t, i, j, k)) dati[(k * H0 + j) * W0 + i] = 0;
          preset = 'QR-Vetro'; vistaCorrente.est = zona = t.est;
        }
        if (tipo === 'QR-colonna') {
          const t = colonnaPiena(); if (!t.valori) return { ok: false, motivo: t.motivo };
          dati.fill(-1024);
          for (let k = 0; k < t.n; k++) for (let j = 0; j < t.h; j++) { const q = (k * t.h + j) * t.w; dati.set(t.valori.subarray(q, q + t.w), ((k + t.lo[2]) * H0 + j + t.lo[1]) * W0 + t.lo[0]); }
          preset = 'QR-Ossa'; vistaCorrente.est = zona = t.est;
          info.avviso = 'superficie in parte ricostruita: per fratture e corticale usa i piani MPR in finestra osso';
        }
        if (TORACE.includes(tipo)) {
          const t = tipo === 'CT-Lung' ? toraceInternoR() : toraceVasiR();
          if (t) { const fuori = tipo === 'CT-Lung' ? 0 : -1024;
            for (let k = 0; k < N; k++) for (let j = 0; j < H0; j++) for (let i = 0; i < W0; i++) if (!daRidotta(t, i, j, k)) dati[(k * H0 + j) * W0 + i] = fuori; }
          else info.avviso = 'polmoni non trovati: niente ritaglio del torace';
        }
      } else if (tipo === 'QR-angiography') { mip = true; preset = 'QR-MIP-RM'; }
      if (ct) preset = { 'CT-Bone': 'QR-Ossa', 'CT-Soft-Tissue': 'QR-Cute', 'CT-Chest-Vessels': 'QR-Torace', 'CT-Pulmonary-Arteries': 'QR-AP' }[tipo] || preset;
    }
  } catch (e) { console.error(e); return { ok: false, motivo: 'memoria insufficiente su questo dispositivo (' + e.message + ')' }; }
  baseVR = VOL.dim[0] * VOL.dim[1] * VOL.dim[2] > 30e6 ? dimezzaVR(dati) : { dati, dim: VOL.dim, sp: VOL.sp, origine: VOL.origine };
  // cute: superficie opaca, la luce mette in rilievo i gradini dei voxel come curve di livello: volume levigato, solo per questa vista
  if (preset === 'QR-Cute') baseVR = { ...baseVR, dati: levigato(baseVR.dati, baseVR.dim) };
  mipVR = mip; presetVR = preset;
  await carica3d();
  // polmoni e colonna si inquadrano da soli (in una TC total body sarebbero piccoli); uscendo si torna a tutto il corpo
  if (zona && prima !== tipo) inquadra(zona); else if (!zona && ['QR-polmoni-vetro', 'QR-colonna', 'QR-arterie-ia'].includes(prima)) { const vr = motore.getViewport(VP.vr); vr.resetCamera(); vr.render(); }
  return { ok: true, ...info, tagli: tagli.length };
}
// media pesata 1-2-1 lungo un asse alla volta: tre passaggi nel piano, uno tra gli strati
function levigato(d, [W, H, N]) {
  const WH = W * H, out = new Int16Array(d.length), a = new Int16Array(WH), b = new Int16Array(WH);
  for (let k = 0; k < N; k++) {
    const o = k * WH, su = Math.max(0, k - 1) * WH, giu = Math.min(N - 1, k + 1) * WH;
    for (let q = 0; q < WH; q++) a[q] = (d[su + q] + 2 * d[o + q] + d[giu + q]) >> 2;
    for (let t = 0; t < 3; t++) {
      for (let j = 0; j < H; j++) { const r = j * W; b[r] = a[r]; b[r + W - 1] = a[r + W - 1]; for (let i = 1; i < W - 1; i++) b[r + i] = (a[r + i - 1] + 2 * a[r + i] + a[r + i + 1]) >> 2; }
      for (let j = 0; j < H; j++) { const r = j * W, x = j ? r - W : r, y = j < H - 1 ? r + W : r; for (let i = 0; i < W; i++) a[r + i] = (b[x + i] + 2 * b[r + i] + b[y + i]) >> 2; }
    }
    out.set(a, o);
  }
  return out;
}
async function carica3d() {
  const vr = motore.getViewport(VP.vr), cam = vr.getCamera(), vecchio = idVR;
  let d = baseVR.dati;
  if (tagli.length) { d = baseVR.dati.slice(); for (const t of tagli) applicaTaglio(t, d, baseVR); }
  try {
    idVR = volumeDaDati('quizVR', d, { dim: baseVR.dim, sp: baseVR.sp, origine: baseVR.origine, assi: VOL.assi }).volumeId;
    await setVolumesForViewports(motore, volumiVR(), [VP.vr]);
  } finally { try { if (vecchio && vecchio !== idVR) cache.removeVolumeLoadObject(vecchio); } catch {} }
  modo3d(); vr.setCamera(cam); vr.render();
  if (idPet && aspettoPet) aspettoFusione(aspettoPet);
}
function blend3d() {
  try { const a = motore.getViewport(VP.vr).getActors()[0]?.actor, m = a?.getMapper?.(); if (!m) return;
    if (mipVR) m.setBlendModeToMaximumIntensity(); else m.setBlendModeToComposite(); } catch (e) { console.warn('blend', e); }
  applicaCinema(true); applicaRiquadro();
}
// ---- 3D «cinematic» (28/11): la luce si diffonde nel volume (ombre morbide, profondità) e l'occlusione ambientale
// locale scurisce pieghe e cavità. Sono le funzioni di vtk.js (Kitware; Xu et al., «Interactive, in-browser cinematic
// volume rendering of medical images», Comput Methods Biomech Biomed Eng Imaging Vis 2023), già nel motore: niente da
// scaricare. Non è il path tracing di Siemens: è una resa quasi in tempo reale. Resa estetica, stessi dati del 3D standard.
// La luce viene dall'alto a sinistra rispetto a chi guarda e segue la rotazione.
export const CINEMA = {
  // tarati su TC (osso, addome con mdc) il 28/11: poca diffusione e occlusione locale danno rilievo senza sbiadire i vasi
  morbido: { diffusione: 0.12, portata: 0.05, anisotropia: 0, lao: true, ambiente: 0.22, luce: 1 },
  intenso: { diffusione: 0.3, portata: 0.2, anisotropia: 0.3, lao: true, ambiente: 0.15, luce: 1.1 },
};
let cinema = null, luceCinema = null, segueCamera = null, luciStandard = null;
const AMBIENTE = new WeakMap();   // luce ambiente del preset, da rimettere tornando alla resa standard
function aggiornaLuce() {
  const vp = motore?.getViewport(VP.vr); if (!vp || !luceCinema) return;
  const c = vp.getRenderer().getActiveCamera(), p = c.getPosition(), f = c.getFocalPoint(), u = c.getViewUp();
  const d = [f[0] - p[0], f[1] - p[1], f[2] - p[2]], L = Math.hypot(...d) || 1, dn = d.map((v) => v / L);
  const r = [dn[1] * u[2] - dn[2] * u[1], dn[2] * u[0] - dn[0] * u[2], dn[0] * u[1] - dn[1] * u[0]];
  luceCinema.setPosition(...[0, 1, 2].map((i) => p[i] + (u[i] * 0.8 + r[i] * 0.6) * L));
  luceCinema.setFocalPoint(...f);
}
// nuovo = le proprietà sono appena state riscritte da un preset: la luce ambiente da ricordare è quella attuale
function applicaCinema(nuovo = false) {
  const vp = motore?.getViewport(VP.vr), att = vp?.getActors()[0]; if (!att) return;
  const pr = att.actor.getProperty(); if (nuovo) AMBIENTE.delete(pr);
  const m = att.actor.getMapper(), ren = vp.getRenderer(), on = !!cinema && !mipVR && !(idPet && petMip3d);
  try {
    if (on) {
      pr.setShade(true); pr.setUseGradientOpacity?.(0, false);
      pr.setVolumetricScatteringBlending(cinema.diffusione); pr.setGlobalIlluminationReach(cinema.portata); pr.setAnisotropy(cinema.anisotropia);
      pr.setLocalAmbientOcclusion(cinema.lao); pr.setLAOKernelSize(12); pr.setLAOKernelRadius(6);
      if (!AMBIENTE.has(pr)) AMBIENTE.set(pr, pr.getAmbient()); pr.setAmbient(Math.max(cinema.ambiente, AMBIENTE.get(pr)));
      m.setVolumeShadowSamplingDistFactor?.(5);
      if (!luceCinema) { luceCinema = vtkLight.newInstance(); luceCinema.setLightTypeToSceneLight(); luceCinema.setPositional(false); }
      luceCinema.setIntensity(cinema.luce ?? 1.15);
      if (!ren.getLights().includes(luceCinema)) { luciStandard = ren.getLights().slice(); ren.removeAllLights(); ren.addLight(luceCinema); }
      const cam = ren.getActiveCamera(); if (segueCamera?.cam !== cam) { segueCamera?.sub.unsubscribe(); segueCamera = { cam, sub: cam.onModified(aggiornaLuce) }; }
      aggiornaLuce();
    } else {
      pr.setVolumetricScatteringBlending(0); pr.setLocalAmbientOcclusion(false); if (AMBIENTE.has(pr)) { pr.setAmbient(AMBIENTE.get(pr)); AMBIENTE.delete(pr); }
      if (luceCinema && ren.getLights().includes(luceCinema)) { ren.removeAllLights(); (luciStandard || []).forEach((l) => ren.addLight(l)); }
      segueCamera?.sub.unsubscribe(); segueCamera = null;
    }
  } catch (e) { console.warn('cinematic', e); }
}
/** resa del 3D: null (standard), 'morbido' o 'intenso' */
export function diag3d() {
  const vp = motore?.getViewport(VP.vr); if (!vp) return null;
  return { attori: vp.getActors().map((x) => ({ uid: x.uid, classe: x.actor.getClassName?.(), limiti: x.actor.getBounds?.() })), camera: vp.getCamera(), luci: vp.getRenderer().getLights().length };
}
export function cinematic3d(tipo) {
  cinema = tipo && CINEMA[tipo] ? CINEMA[tipo] : null;
  applicaCinema(); motore?.getViewport(VP.vr)?.render();
  return { tipo: cinema ? tipo : null, applicabile: !mipVR && !(idPet && petMip3d) };
}
// ---- Ritaglio a mano libera: il poligono disegnato sulla vista 3D si proietta lungo la direzione di vista; i voxel
// che cadono dentro si tolgono (aria). La proiezione mondo → schermo è la matrice 3×4 stimata dai punti di Cornerstone.
function matriceProiezione() {
  const vp = motore.getViewport(VP.vr), g = baseVR, A = VOL.assi, pts = [];
  for (const a of [0, 0.5, 1]) for (const b of [0, 0.5, 1]) for (const c of [0, 0.5, 1]) {
    const ijk = [a * (g.dim[0] - 1), b * (g.dim[1] - 1), c * (g.dim[2] - 1)];
    const w = [0, 1, 2].map((q) => g.origine[q] + ijk[0] * g.sp[0] * A[0][q] + ijk[1] * g.sp[1] * A[1][q] + ijk[2] * g.sp[2] * A[2][q]);
    const s = vp.worldToCanvas(w); if (s?.every(Number.isFinite)) pts.push([w, s]);
  }
  // minimi quadrati con p34 = 1: 11 incognite
  const M = Array.from({ length: 11 }, () => new Float64Array(12));
  const riga = (r, y) => { for (let a = 0; a < 11; a++) { for (let b = 0; b < 11; b++) M[a][b] += r[a] * r[b]; M[a][11] += r[a] * y; } };
  for (const [[x, y, z], [u, v]] of pts) { riga([x, y, z, 1, 0, 0, 0, 0, -u * x, -u * y, -u * z], u); riga([0, 0, 0, 0, x, y, z, 1, -v * x, -v * y, -v * z], v); }
  for (let c = 0; c < 11; c++) { let piv = c; for (let r = c + 1; r < 11; r++) if (Math.abs(M[r][c]) > Math.abs(M[piv][c])) piv = r; [M[c], M[piv]] = [M[piv], M[c]];
    for (let r = 0; r < 11; r++) if (r !== c) { const f = M[r][c] / M[c][c]; for (let t = c; t < 12; t++) M[r][t] -= f * M[c][t]; } }
  const p = M.map((r, i) => r[11] / r[i]); p.push(1);
  return p;   // [p11 p12 p13 p14 p21 … p34]
}
function applicaTaglio(t, d, g) {
  const [W, H, N] = g.dim, A = VOL.assi, P = t.P, w = t.w, h = t.h, m = t.mask, vuoto = VOL.unita === 'HU' ? -1024 : 0;
  const pr = (q) => [P[0] * q[0] + P[1] * q[1] + P[2] * q[2], P[4] * q[0] + P[5] * q[1] + P[6] * q[2], P[8] * q[0] + P[9] * q[1] + P[10] * q[2]];
  const ax = [0, 1, 2].map((a) => pr([0, 1, 2].map((q) => A[a][q] * g.sp[a])));
  const o0 = pr(g.origine), b0 = [o0[0] + P[3], o0[1] + P[7], o0[2] + P[11]];
  for (let k = 0; k < N; k++) for (let j = 0; j < H; j++) {
    let u = b0[0] + j * ax[1][0] + k * ax[2][0], v = b0[1] + j * ax[1][1] + k * ax[2][1], s = b0[2] + j * ax[1][2] + k * ax[2][2];
    const o = (k * H + j) * W;
    for (let i = 0; i < W; i++, u += ax[0][0], v += ax[0][1], s += ax[0][2]) {
      const x = Math.round(u / s), y = Math.round(v / s);
      if (x >= 0 && y >= 0 && x < w && y < h && m[y * w + x]) d[o + i] = vuoto;
    }
  }
}
/** poli: punti [x, y] in pixel CSS della vista 3D (larghezza w, altezza h) */
export async function taglia(poli, w, h) {
  await attendiPieno();
  if (!motore || !baseVR || poli.length < 3) return { ok: false };
  const cv = new OffscreenCanvas(Math.round(w), Math.round(h)), cx = cv.getContext('2d');
  cx.beginPath(); poli.forEach(([x, y], i) => (i ? cx.lineTo(x, y) : cx.moveTo(x, y))); cx.closePath(); cx.fillStyle = '#fff'; cx.fill();
  const px = cx.getImageData(0, 0, cv.width, cv.height).data, mask = new Uint8Array(cv.width * cv.height);
  for (let q = 0; q < mask.length; q++) mask[q] = px[q * 4 + 3] > 0 ? 1 : 0;
  tagli.push({ P: matriceProiezione(), mask, w: cv.width, h: cv.height });
  await carica3d();
  return { ok: true, n: tagli.length };
}
export async function annullaTaglio() { if (!tagli.length || !baseVR) return 0; tagli.pop(); await carica3d(); return tagli.length; }
export async function azzeraTagli() { if (!baseVR) return 0; tagli = []; await carica3d(); return 0; }
export const numeroTagli = () => tagli.length;
export function _diagnosiVR() {
  const vp = motore?.getViewport(VP.vr); return { preset: presetVR, mip: mipVR, tagli: tagli.length, attori: (vp?.getActors() || []).map((x) => { const m = x.actor.getMapper(); return { uid: x.uid, blend: m.getBlendMode?.(), classe: m.getClassName?.() }; }) };
}
// ---- Riquadro di taglio (26/12): una scatola sui tre assi del volume; ogni faccia si trascina e il 3D si taglia mentre si
// muove (piani di taglio di vtk.js sulla scheda grafica: i dati non cambiano). Vale per ogni preset, si somma al Ritaglio ✂.
// lim = limiti in mm lungo gli assi del volume: [min, max] per asse; tutto = i limiti di partenza (il corpo)
let riquadro = null;
const FIRME = new WeakMap();   // piani già messi su ogni mapper (gli oggetti di vtk.js sono bloccati)
const FACCE = [[0, 0], [0, 1], [1, 0], [1, 1], [2, 0], [2, 1]];
const NOMI_FACCE = { L: 'Taglia da sinistra', R: 'Taglia da destra', P: 'Taglia da dietro', A: 'Taglia da davanti', S: "Taglia dall'alto", I: 'Taglia dal basso' };
const mondoBox = (q) => [0, 1, 2].map((c) => VOL.origine[c] + q[0] * VOL.assi[0][c] + q[1] * VOL.assi[1][c] + q[2] * VOL.assi[2][c]);
function limitiCorpo() {
  if (vistaCorrente?.est) return vistaCorrente.est.map(([x, y], a) => [Math.max(0, x), Math.min((VOL.dim[a] - 1) * VOL.sp[a], y)]);
  const dim = VOL.dim, est = [0, 1, 2].map((a) => [Infinity, -Infinity]), ct = VOL.unita === 'HU';
  if (ct) { const c = corpo3dR(); for (let k = 0; k < c.N; k++) for (let j = 0; j < c.H; j++) for (let i = 0; i < c.W; i++) if (c.m[(k * c.H + j) * c.W + i])
    [i * c.f, j * c.f, k].forEach((v, a) => { if (v < est[a][0]) est[a][0] = v; if (v > est[a][1]) est[a][1] = v; }); }
  else { const d = VOL.dati; let mx = 0; for (let p = 0; p < d.length; p += 7) if (d[p] > mx) mx = d[p];
    for (let k = 0; k < dim[2]; k++) for (let j = 0; j < dim[1]; j += 2) for (let i = 0; i < dim[0]; i += 2) if (d[(k * dim[1] + j) * dim[0] + i] > mx * 0.1)
      [i, j, k].forEach((v, a) => { if (v < est[a][0]) est[a][0] = v; if (v > est[a][1]) est[a][1] = v; }); }
  return est.map(([x, y], a) => { const max = (dim[a] - 1) * VOL.sp[a]; return x < y ? [Math.max(0, x * VOL.sp[a] - 3), Math.min(max, y * VOL.sp[a] + 3)] : [0, max]; });
}
const facciaMossa = (a, f) => Math.abs(riquadro.lim[a][f] - riquadro.tutto[a][f]) > 0.01;
function applicaRiquadro() {
  const vp = motore?.getViewport(VP.vr); if (!vp) return false;
  // Cornerstone riorienta i primi due piani di taglio secondo la camera (li crede quelli dello strato): nel 3D non serve
  if (riquadro) vp.setOrientationOfClippingPlanes = () => {};
  let nuovi = false;
  for (const { actor } of vp.getActors()) { const m = actor?.getMapper?.(); if (!m?.addClippingPlane || !actor.isA?.('vtkVolume')) continue;
    const piani = !riquadro ? [] : FACCE.filter(([a, f]) => facciaMossa(a, f));
    if (!piani.length && !FIRME.has(m)) continue;
    const firma = piani.map(([a, f]) => `${a}${f}${riquadro.lim[a][f].toFixed(2)}`).join(' '); if (FIRME.get(m) === firma) continue;
    FIRME.set(m, firma); nuovi = true; m.removeAllClippingPlanes();
    for (const [a, f] of piani) { const q = [0, 0, 0]; q[a] = riquadro.lim[a][f];
      m.addClippingPlane(vtkPlane.newInstance({ origin: mondoBox(q), normal: VOL.assi[a].map((x) => (f ? -x : x)) })); }
  }
  return nuovi;
}
function togliRiquadro() {
  if (!riquadro) return; const { svg, el } = riquadro; riquadro = null;
  try { el.removeEventListener(Enums.Events.IMAGE_RENDERED, disegnaRiquadro); el.removeEventListener(Enums.Events.CAMERA_MODIFIED, disegnaRiquadro); svg.remove(); applicaRiquadro(); } catch {}
}
function disegnaRiquadro() {
  if (!riquadro || !motore) return; const vp = motore.getViewport(VP.vr), { svg, lim } = riquadro;
  if (applicaRiquadro()) vp.render();   // un 3D ricostruito (altro preset, organi dell'IA) riprende lo stesso taglio
  if (svg.style.display === 'none') return;
  const s = (q) => vp.worldToCanvas(mondoBox(q)), vn = vp.getCamera().viewPlaneNormal, davanti = (a, f) => punto(VOL.assi[a], vn) * (f ? 1 : -1) > 0;
  riquadro.spigoli.forEach(({ a, fb, fc, l }) => { const b = (a + 1) % 3, c = (a + 2) % 3, p = [0, 0, 0], q = [0, 0, 0];
    p[b] = q[b] = lim[b][fb]; p[c] = q[c] = lim[c][fc]; p[a] = lim[a][0]; q[a] = lim[a][1];
    const u = s(p), v = s(q); l.setAttribute('x1', u[0]); l.setAttribute('y1', u[1]); l.setAttribute('x2', v[0]); l.setAttribute('y2', v[1]);
    l.setAttribute('class', davanti(b, fb) || davanti(c, fc) ? '' : 'dietro'); });
  riquadro.maniglie.forEach(({ a, f, g }) => { const q = lim.map(([x, y]) => (x + y) / 2); q[a] = lim[a][f]; const u = s(q);
    g.setAttribute('transform', `translate(${u[0].toFixed(1)} ${u[1].toFixed(1)})`); g.classList.toggle('dietro', !davanti(a, f));
    g.setAttribute('aria-valuenow', Math.round(lim[a][f] - riquadro.tutto[a][0])); });
}
function muoviFaccia(a, f, mm) {
  const L = riquadro.lim[a], T = [0, (VOL.dim[a] - 1) * VOL.sp[a]];
  L[f] = f ? Math.max(L[0] + 5, Math.min(T[1], mm)) : Math.min(L[1] - 5, Math.max(T[0], mm));
  if (!riquadro.raf) riquadro.raf = requestAnimationFrame(() => { if (!riquadro) return; riquadro.raf = 0; applicaRiquadro(); motore.getViewport(VP.vr).render(); disegnaRiquadro(); riquadro.cambia?.(); });
}
function creaRiquadro(cambia) {
  const NS = 'http://www.w3.org/2000/svg', el = motore.getViewport(VP.vr).element, svg = document.createElementNS(NS, 'svg'), tutto = limitiCorpo();
  svg.setAttribute('class', 'mpr-riquadro'); el.appendChild(svg);
  riquadro = { svg, el, tutto, lim: tutto.map((x) => x.slice()), raf: 0, cambia, spigoli: [], maniglie: [] };
  for (const a of [0, 1, 2]) for (const fb of [0, 1]) for (const fc of [0, 1]) { const l = document.createElementNS(NS, 'line'); svg.appendChild(l); riquadro.spigoli.push({ a, fb, fc, l }); }
  for (const [a, f] of FACCE) {
    const n = VOL.assi[a].map((x) => (f ? x : -x)), d = [0, 1, 2].reduce((m, c) => (Math.abs(n[c]) > Math.abs(n[m]) ? c : m), 0), lato = [['R', 'L'], ['A', 'P'], ['I', 'S']][d][n[d] > 0 ? 1 : 0];
    const g = document.createElementNS(NS, 'g'); g.innerHTML = `<title>${NOMI_FACCE[lato]}</title><circle class="presa" r="20"/><circle class="punto" r="7"/>`;
    for (const [k, v] of Object.entries({ tabindex: 0, role: 'slider', 'aria-label': NOMI_FACCE[lato], 'aria-valuemin': 0, 'aria-valuemax': Math.round(tutto[a][1] - tutto[a][0]), 'data-lato': lato })) g.setAttribute(k, v);
    svg.appendChild(g); riquadro.maniglie.push({ a, f, g });
    let da = null;
    g.addEventListener('pointerdown', (e) => { if (e.button !== 0) return; e.preventDefault(); e.stopPropagation(); g.setPointerCapture(e.pointerId); g.focus({ preventScroll: true });
      // quanti pixel vale un millimetro lungo l'asse della faccia; se la faccia guarda chi osserva l'asse è un punto: si usa il verticale
      const vp = motore.getViewport(VP.vr), q = [0, 0, 0], o = vp.worldToCanvas(mondoBox(q)); q[a] = 100; const p = vp.worldToCanvas(mondoBox(q)); let v = [(p[0] - o[0]) / 100, (p[1] - o[1]) / 100];
      const giu = vp.getCamera(), alto = giu.viewUp, z = vp.worldToCanvas([0, 1, 2].map((c) => VOL.origine[c] + alto[c] * 100)), z0 = vp.worldToCanvas(VOL.origine), scala = Math.hypot(z[0] - z0[0], z[1] - z0[1]) / 100;
      if (Math.hypot(...v) < scala * 0.2) v = [0, f ? -scala : scala];
      da = { x: e.clientX, y: e.clientY, mm: riquadro.lim[a][f], v }; g.classList.add('presa-ora'); });
    g.addEventListener('pointermove', (e) => { if (!da) return; e.stopPropagation(); const [vx, vy] = da.v; muoviFaccia(a, f, da.mm + ((e.clientX - da.x) * vx + (e.clientY - da.y) * vy) / (vx * vx + vy * vy)); });
    const fine = (e) => { if (!da) return; da = null; e.stopPropagation(); g.classList.remove('presa-ora'); try { g.releasePointerCapture(e.pointerId); } catch {} };
    g.addEventListener('pointerup', fine); g.addEventListener('pointercancel', fine);
    g.addEventListener('keydown', (e) => { const v = { ArrowUp: 1, ArrowRight: 1, ArrowDown: -1, ArrowLeft: -1 }[e.key]; if (!v) return; e.preventDefault(); e.stopPropagation(); muoviFaccia(a, f, riquadro.lim[a][f] + (f ? v : -v) * (e.shiftKey ? 10 : 2)); });
    for (const ev of ['mousedown', 'mouseup', 'click', 'dblclick', 'touchstart']) g.addEventListener(ev, (e) => e.stopPropagation());
  }
  el.addEventListener(Enums.Events.IMAGE_RENDERED, disegnaRiquadro); el.addEventListener(Enums.Events.CAMERA_MODIFIED, disegnaRiquadro);
}
/** mostra (true) o nasconde (false) le linee; il taglio resta finché non si azzera. cambia(): richiamata a ogni spostamento */
export async function riquadro3d(mostra, cambia) {
  await attendiPieno(); if (!motore || !VOL || endo) return { ok: false };
  if (mostra && !riquadro) creaRiquadro(cambia); if (riquadro) { riquadro.svg.style.display = mostra ? '' : 'none'; disegnaRiquadro(); }
  return { ok: true, ...statoRiquadro() };
}
export function azzeraRiquadro() { if (!riquadro) return; riquadro.lim = riquadro.tutto.map((x) => x.slice()); applicaRiquadro(); motore.getViewport(VP.vr).render(); disegnaRiquadro(); }
export const statoRiquadro = () => ({ visibile: !!riquadro && riquadro.svg.style.display !== 'none', tagliato: !!riquadro && FACCE.some(([a, f]) => facciaMossa(a, f)), lim: riquadro?.lim.map((x) => x.map(Math.round)) });
// ---- finestra (contrasto) sul volume rendering: sposta e stringe/allarga le curve del preset (opacità e colori).
// Verso il basso si vedono strutture meno dense, fino ai tessuti molli e alla cute.
let tfBase = null, tfStato = { sposta: 0, scala: 1 };
function proprieta3d() { return motore?.getViewport(VP.vr)?.getActors()[0]?.actor?.getProperty?.(); }
function memorizzaTF() {
  const pr = proprieta3d(); if (!pr) return null;
  const of = pr.getScalarOpacity(0), cf = pr.getRGBTransferFunction(0), o = [], c = [];
  for (let i = 0; i < of.getSize(); i++) { const v = [0, 0, 0, 0]; of.getNodeValue(i, v); o.push(v); }
  for (let i = 0; i < cf.getSize(); i++) { const v = [0, 0, 0, 0, 0, 0]; cf.getNodeValue(i, v); c.push(v); }
  const ancora = (o.find((v) => v[1] > 0.01 && v[0] > -2000) || o[0] || [0])[0];
  return { o, c, ancora };
}
export function contrasto3d(sposta, scala = 1) {
  if (!motore) return null;
  tfBase ||= memorizzaTF(); const pr = proprieta3d(); if (!tfBase || !pr) return null;
  tfStato = { sposta, scala: Math.max(0.2, Math.min(5, scala)) };
  const X = (x) => (x <= -2000 || x >= 3000 ? x : tfBase.ancora + (x - tfBase.ancora) * tfStato.scala + sposta);
  const of = pr.getScalarOpacity(0), cf = pr.getRGBTransferFunction(0);
  of.removeAllPoints(); for (const [x, y, m, s] of tfBase.o) of.addPointLong(X(x), y, m, s);
  cf.removeAllPoints(); for (const [x, r, g, b, m, s] of tfBase.c) cf.addRGBPointLong(X(x), r, g, b, m, s);
  motore.getViewport(VP.vr).render();
  return tfStato;
}
export const statoContrasto3d = () => ({ ...tfStato });
// ---- punto centrale delle linee di riferimento: si trascina e sposta tutte e due le linee
const CENTRI = [];
function centroLinee() { try { return ToolGroupManager.getToolGroup(ID_GRUPPO_MPR)?.getToolInstance(CrosshairsTool.toolName)?.toolCenter || null; } catch { return null; } }
function aggiornaCentri() {
  const c = centroLinee();
  for (const { id, dot } of CENTRI) {
    const vp = motore?.getViewport(id); if (!vp || !c) { dot.hidden = true; continue; }
    const s = vp.worldToCanvas(c); if (!s?.every(Number.isFinite)) { dot.hidden = true; continue; }
    dot.hidden = false; dot.style.left = s[0] + 'px'; dot.style.top = s[1] + 'px';
  }
}
function creaCentri() {
  for (const id of [VP.assiale, VP.coronale, VP.sagittale]) {
    const vp = motore.getViewport(id), el = vp.element, dot = document.createElement('div');
    dot.className = 'mpr-centro'; dot.title = 'Trascina: sposta insieme le due linee (il centro delle ricostruzioni)';
    el.appendChild(dot);
    let att = false, raf = 0, ultimo = null;
    dot.addEventListener('pointerdown', (e) => { if (e.button !== 0) return; e.stopPropagation(); e.preventDefault(); att = true; dot.setPointerCapture(e.pointerId); });
    dot.addEventListener('pointermove', (e) => {
      if (!att) return; e.stopPropagation(); const r = el.getBoundingClientRect(); ultimo = [e.clientX - r.left, e.clientY - r.top];
      if (!raf) raf = requestAnimationFrame(() => { raf = 0; const w = motore?.getViewport(id)?.canvasToWorld(ultimo); if (w?.every(Number.isFinite)) vaiAlPunto([...w]); aggiornaCentri(); });
    });
    const fine = (e) => { if (!att) return; att = false; e.stopPropagation(); try { dot.releasePointerCapture(e.pointerId); } catch {} };
    dot.addEventListener('pointerup', fine); dot.addEventListener('pointercancel', fine);
    for (const ev of ['mousedown', 'mouseup', 'click']) dot.addEventListener(ev, (e) => e.stopPropagation());   // il doppio clic passa: scambia le viste
    el.addEventListener(Enums.Events.IMAGE_RENDERED, aggiornaCentri);
    CENTRI.push({ id, dot, el });
  }
  aggiornaCentri();
}

function dimezzaVR(d) {
  const [W, H, N] = VOL.dim, W2 = W >> 1, H2 = H >> 1, out = new Int16Array(W2 * H2 * N);
  for (let k = 0; k < N; k++) { const o = k * W * H, o2 = k * W2 * H2;
    for (let j = 0; j < H2; j++) { const r = o + 2 * j * W; for (let i = 0; i < W2; i++) { const q = r + 2 * i; out[o2 + j * W2 + i] = (d[q] + d[q + 1] + d[q + W] + d[q + W + 1]) >> 2; } } }
  const [a, b] = VOL.assi, sp = VOL.sp, origine = [0, 1, 2].map((c) => VOL.origine[c] + 0.5 * sp[0] * a[c] + 0.5 * sp[1] * b[c]);
  return { dati: out, dim: [W2, H2, N], sp: [sp[0] * 2, sp[1] * 2, sp[2]], origine };
}

// ---- segmentazioni automatiche (polmoni, fegato) su una griglia ridotta di metà nel piano
let idSeg = null, segInfo = null;
const COLORI_SEG = { polmoni: [0.25, 0.6, 1], fegato: [0.85, 0.45, 0.2], vasi: [0.95, 0.15, 0.15], aorta: [1, 0.25, 0.3], reni: [0.6, 0.3, 0.9], vescica: [1, 0.85, 0.2], intestino: [0.3, 0.85, 0.4], encefalo: [0.95, 0.6, 0.75], 'vaso-mirino': [1, 0.25, 0.3] };
const GRASSO_VOCI = { 1: ['Grasso viscerale', [255, 146, 43]], 2: ['Grasso sottocutaneo', [255, 224, 102]], 3: ['Grasso interno dove c\'è polmone', [151, 117, 250]] };
function ridotta() {
  // media 2×2 nel piano e, con fette sottili (< 1,5 mm), anche delle fette vicine: il rumore delle
  // acquisizioni sottili spezzerebbe le crescite di regione
  const f = 2, [W0, H0, N] = VOL.dim, W = Math.ceil(W0 / f), H = Math.ceil(H0 / f), r = new Int16Array(W * H * N), d = VOL.dati;
  const vz = VOL.sp[2] < 1.5 ? 1 : 0, rmax = new Int16Array(W * H * N);   // rmax: massimo 2×2 dello strato (la corticale sottile resta densa)
  const WH0 = W0 * H0;
  for (let k = 0, q = 0; k < N; k++) { const ka = Math.max(0, k - vz), kb = Math.min(N - 1, k + vz);
    for (let j = 0; j < H; j++) { const ja = j * f, jb = Math.min(H0, ja + f);
      for (let i = 0; i < W; i++, q++) { const ia = i * f, ib = Math.min(W0, ia + f); let t = 0, c = 0, mx = -32768;
        for (let kk = ka; kk <= kb; kk++) for (let jj = ja; jj < jb; jj++) for (let p = kk * WH0 + jj * W0 + ia, pf = p + ib - ia; p < pf; p++) { const v = d[p]; t += v; c++; if (kk === k && v > mx) mx = v; }
        r[q] = Math.round(t / c); rmax[q] = mx; } } }
  return { r, rmax, W, H, N, f, sp: [VOL.sp[0] * f, VOL.sp[1] * f, VOL.sp[2]] };
}
function componenti3d(maschera, W, H, N) {
  const WH = W * H, n = WH * N, lab = new Int32Array(n), dim = [], W1 = W - 1, H1 = H - 1, N1 = N - 1;
  let coda = new Int32Array(1 << 16);   // cresce quando serve: i pezzi sono quasi sempre piccoli
  for (let p = 0; p < n; p++) {
    if (!maschera[p] || lab[p]) continue;
    const L = dim.length + 1; let qi = 0, qn = 0, sx = 0, sz = 0; coda[qn++] = p; lab[p] = L;
    while (qi < qn) { const q = coda[qi++], k = (q / WH) | 0, s = q - k * WH, j = (s / W) | 0, i = s - j * W; sx += i; sz += k;
      if (qn + 6 > coda.length) { const c = new Int32Array(coda.length * 2); c.set(coda); coda = c; }
      let r;
      if (i > 0 && maschera[r = q - 1] && !lab[r]) { lab[r] = L; coda[qn++] = r; }
      if (i < W1 && maschera[r = q + 1] && !lab[r]) { lab[r] = L; coda[qn++] = r; }
      if (j > 0 && maschera[r = q - W] && !lab[r]) { lab[r] = L; coda[qn++] = r; }
      if (j < H1 && maschera[r = q + W] && !lab[r]) { lab[r] = L; coda[qn++] = r; }
      if (k > 0 && maschera[r = q - WH] && !lab[r]) { lab[r] = L; coda[qn++] = r; }
      if (k < N1 && maschera[r = q + WH] && !lab[r]) { lab[r] = L; coda[qn++] = r; } }
    dim.push({ L, n: qn, cx: sx / qn, cz: sz / qn });
  }
  return { lab, comp: dim };
}
function polmoni(R, corpo) {
  const { r, W, H, N } = R, n = W * H * N, aria = new Uint8Array(n);
  for (let p = 0; p < n; p++) aria[p] = r[p] < -400 && corpo[p] ? 1 : 0;
  const { lab, comp } = componenti3d(aria, W, H, N);
  // il polmone ha densità media circa −850 HU (parenchima con vasi); il gas intestinale è quasi −1000:
  // si tengono le componenti grandi con densità media da polmone
  // criterio più robusto: nel gas intestinale molti voxel sono aria pura (< −970 HU), nel polmone quasi nessuno
  const puri = new Float64Array(comp.length + 1);
  for (let p = 0; p < n; p++) if (lab[p] && r[p] < -970) puri[lab[p]]++;
  const vv = R.sp[0] * R.sp[1] * R.sp[2];
  const polm = comp.filter((c) => c.n * vv > 30e3 && puri[c.L] / c.n < 0.06).sort((a, b) => b.n - a.n);
  const scelte = polm.filter((c) => c.n >= (polm[0]?.n || 0) * 0.15).slice(0, 3).map((c) => c.L);
  const m = new Uint8Array(n); for (let p = 0; p < n; p++) if (scelte.includes(lab[p])) m[p] = 1;
  return m;
}
const aMondo = (R, i, j, k) => [0, 1, 2].map((q) => VOL.origine[q] + VOL.assi[0][q] * i * R.sp[0] + VOL.assi[1][q] * j * R.sp[1] + VOL.assi[2][q] * k * R.sp[2]);
function daMondo(R, w) { const d = [0, 1, 2].map((q) => w[q] - VOL.origine[q]); return [0, 1, 2].map((a) => Math.round(punto(d, VOL.assi[a]) / R.sp[a])); }
function erodi(m, W, H, N, volte) {
  let a = m; const WH = W * H;
  for (let t = 0; t < volte; t++) { const b = new Uint8Array(a.length);
    for (let o = 0; o < a.length; o += WH) for (let j = 1; j < H - 1; j++) for (let p = o + j * W + 1, f = p + W - 2; p < f; p++)
      if (a[p] && a[p - 1] && a[p + 1] && a[p - W] && a[p + W]) b[p] = 1;
    a = b; }
  return a;
}
function dilataIn(m, cand, W, H, N, volte) {
  if (volte < 1) return m;
  // cresce solo dal fronte: il primo passo guarda tutta la maschera, i successivi i voxel appena aggiunti
  const a = m.slice(), n = a.length, WH = W * H; let fr = new Int32Array(1 << 16), fn = 0;
  const metti = (q) => { a[q] = 1; if (fn === fr.length) { const c = new Int32Array(fn * 2); c.set(fr); fr = c; } fr[fn++] = q; };
  for (let o = 0; o < n; o += WH) for (let j = 0, p = o; j < H; j++) for (let i = 0; i < W; i++, p++) { if (!m[p]) continue;
    if (i > 0 && !a[p - 1] && cand[p - 1]) metti(p - 1);
    if (i < W - 1 && !a[p + 1] && cand[p + 1]) metti(p + 1);
    if (j > 0 && !a[p - W] && cand[p - W]) metti(p - W);
    if (j < H - 1 && !a[p + W] && cand[p + W]) metti(p + W); }
  for (let t = 1, da = 0; t < volte; t++) { const fine = fn; if (da === fine) break;
    for (; da < fine; da++) { const p = fr[da], s = p % WH, i = s % W;
      if (i > 0 && !a[p - 1] && cand[p - 1]) metti(p - 1);
      if (i < W - 1 && !a[p + 1] && cand[p + 1]) metti(p + 1);
      if (s >= W && !a[p - W] && cand[p - W]) metti(p - W);
      if (s < WH - W && !a[p + W] && cand[p + W]) metti(p + W); } }
  return a;
}
function riempiBuchi(m, W, H, N) {           // per strato: i vasi dentro il fegato
  const coda = new Int32Array(W * H);
  for (let k = 0; k < N; k++) { const o = k * W * H, fuori = new Uint8Array(W * H); let qn = 0, qi = 0;
    const metti = (q) => { if (!fuori[q] && !m[o + q]) { fuori[q] = 1; coda[qn++] = q; } };
    for (let x = 0; x < W; x++) { metti(x); metti((H - 1) * W + x); } for (let y = 0; y < H; y++) { metti(y * W); metti(y * W + W - 1); }
    while (qi < qn) { const q = coda[qi++], x = q % W, y = (q / W) | 0; if (x > 0) metti(q - 1); if (x < W - 1) metti(q + 1); if (y > 0) metti(q - W); if (y < H - 1) metti(q + W); }
    for (let q = 0; q < W * H; q++) if (!fuori[q]) m[o + q] = 1; }
  return m;
}
function liscia(r0, W, H, N) {      // media 3×3 nel piano: toglie il rumore delle fasi tardive e delle fette spesse
  const o = new Int16Array(r0.length);
  for (let k = 0; k < N; k++) for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
    let t = 0, c = 0; for (let jj = Math.max(0, j - 1); jj <= Math.min(H - 1, j + 1); jj++) for (let ii = Math.max(0, i - 1); ii <= Math.min(W - 1, i + 1); ii++) { t += r0[(k * H + jj) * W + ii]; c++; }
    o[(k * H + j) * W + i] = Math.round(t / c); }
  return o;
}
function riempiPiccoli(m, W, H, N, maxPix) {   // come riempiBuchi, ma solo cavità fino a maxPix pixel per strato
  const pieno = riempiBuchi(m.slice(), W, H, N), out = m.slice(), WH = W * H, visto = new Uint8Array(WH), coda = new Int32Array(WH);
  for (let k = 0; k < N; k++) { const o = k * WH; visto.fill(0);
    for (let q0 = 0; q0 < WH; q0++) { if (visto[q0] || m[o + q0] || !pieno[o + q0]) continue;
      let qi = 0, qn = 0; coda[qn++] = q0; visto[q0] = 1;
      while (qi < qn) { const q = coda[qi++], x = q % W, y = (q / W) | 0;
        for (const [b, ok] of [[q - 1, x > 0], [q + 1, x < W - 1], [q - W, y > 0], [q + W, y < H - 1]]) if (ok && !visto[b] && !m[o + b] && pieno[o + b]) { visto[b] = 1; coda[qn++] = b; } }
      if (qn <= maxPix) for (let t = 0; t < qn; t++) out[o + coda[t]] = 1; } }
  return out;
}
function riempiBuchi3(m, W, H, N) {   // buchi chiusi anche nei piani coronale e sagittale (vasi, strati mancanti)
  for (const [A, B, idx] of [[W, N, (a, b, c) => (b * H + c) * W + a], [H, N, (a, b, c) => (b * H + a) * W + c]]) {
    const C = A === W ? H : W, fuori = new Uint8Array(A * B), coda = new Int32Array(A * B);
    for (let c = 0; c < C; c++) { fuori.fill(0); let qi = 0, qn = 0;
      const metti = (a, b) => { const q = b * A + a; if (!fuori[q] && !m[idx(a, b, c)]) { fuori[q] = 1; coda[qn++] = q; } };
      for (let a = 0; a < A; a++) { metti(a, 0); metti(a, B - 1); } for (let b = 0; b < B; b++) { metti(0, b); metti(A - 1, b); }
      while (qi < qn) { const q = coda[qi++], a = q % A, b = (q / A) | 0; if (a > 0) metti(a - 1, b); if (a < A - 1) metti(a + 1, b); if (b > 0) metti(a, b - 1); if (b < B - 1) metti(a, b + 1); }
      for (let b = 0; b < B; b++) for (let a = 0; a < A; a++) if (!fuori[b * A + a]) m[idx(a, b, c)] = 1; }
  }
  return m;
}
function fegato(R, corpo, pol, seme) {
  const { W, H, N } = R, n = W * H * N, WH = W * H, r = liscia(R.r, W, H, N);
  // asse superiore-inferiore: la componente z (LPS: +z verso la testa) della normale agli strati
  const su = VOL.assi[2][2] >= 0 ? 1 : -1;
  if (!seme) {
    // base del polmone destro (x del paziente più bassa = destra in LPS), poi 3 cm più in basso
    let cx = 0, cn = 0; for (let p = 0; p < n; p += 7) if (corpo[p]) { cx += aMondo(R, p % W, ((p / W) | 0) % H, 0)[0]; cn++; }
    const xMedio = cn ? cx / cn : 0;
    let kBase = null;
    for (let k = 0; k < N; k++) { let c = 0; for (let q = 0; q < WH; q += 2) if (pol[k * WH + q] && aMondo(R, q % W, (q / W) | 0, k)[0] < xMedio) c++;
      if (c > 20) { if (kBase == null || (su > 0 ? k < kBase : k > kBase)) kBase = k; } }
    if (kBase == null) return { errore: 'polmone destro non trovato: metti il mirino nel fegato e usa «Fegato dal mirino»' };
    const k = Math.max(0, Math.min(N - 1, kBase - su * Math.round(30 / R.sp[2])));
    // nello strato: pixel di tessuto (−20..250 HU) nella metà destra, eroso, il più grande
    const cand = new Uint8Array(WH);
    for (let q = 0; q < WH; q++) { const v = r[k * WH + q]; cand[q] = corpo[k * WH + q] && v > -20 && v < 250 && aMondo(R, q % W, (q / W) | 0, k)[0] < xMedio ? 1 : 0; }
    const e = erodi(cand, W, H, 1, 4); let best = -1, bestN = 0;
    const lab = new Int32Array(WH), coda = new Int32Array(WH); let L = 0;
    for (let q = 0; q < WH; q++) { if (!e[q] || lab[q]) continue; L++; let qi = 0, qn = 0; coda[qn++] = q; lab[q] = L;
      while (qi < qn) { const a = coda[qi++], x = a % W, y = (a / W) | 0; for (const [b, ok] of [[a - 1, x > 0], [a + 1, x < W - 1], [a - W, y > 0], [a + W, y < H - 1]]) if (ok && e[b] && !lab[b]) { lab[b] = L; coda[qn++] = b; } }
      if (qn > bestN) { bestN = qn; best = q; } }
    if (best < 0) return { errore: 'fegato non trovato: metti il mirino nel fegato e usa «Fegato dal mirino»' };
    // il primo pixel trovato sta sul bordo (spesso nel lobo sinistro sottile): si erode la componente
    // finché resta qualcosa e si prende il punto più interno
    let comp = new Uint8Array(WH); const Lb = lab[best]; for (let q = 0; q < WH; q++) if (lab[q] === Lb) comp[q] = 1;
    for (let t = 0; t < 60; t++) { const c2 = erodi(comp, W, H, 1, 1); let qq = -1; for (let q = 0; q < WH; q++) if (c2[q]) { qq = q; break; } if (qq < 0) break; comp = c2; best = qq; }
    { let sx = 0, sy = 0, c = 0; for (let q = 0; q < WH; q++) if (comp[q]) { sx += q % W; sy += (q / W) | 0; c++; }
      if (c) { const cx0 = Math.round(sx / c), cy0 = Math.round(sy / c); if (comp[cy0 * W + cx0]) best = cy0 * W + cx0; } }
    seme = [best % W, (best / W) | 0, k];
  } else seme = daMondo(R, seme);
  const [si, sj, sk] = seme;
  if (si < 0 || sj < 0 || sk < 0 || si >= W || sj >= H || sk >= N) return { errore: 'il punto di partenza è fuori dal volume' };
  // intervallo di densità dal dintorno del seme
  const v = []; for (let k = sk - 1; k <= sk + 1; k++) for (let j = sj - 5; j <= sj + 5; j++) for (let i = si - 5; i <= si + 5; i++) if (k >= 0 && k < N && j >= 0 && j < H && i >= 0 && i < W) v.push(r[(k * H + j) * W + i]);
  v.sort((a, b) => a - b); const m = v[v.length >> 1], ds = Math.max(8, (v[Math.floor(v.length * 0.84)] - v[Math.floor(v.length * 0.16)]) / 2);
  const semi_ampiezza = Math.min(30, Math.max(22, 2 * ds)), lo = m - semi_ampiezza, hi = m + semi_ampiezza;   // dati lisciati: ds è già ridotto
  // il fegato sta a destra e supera la linea mediana di pochi centimetri (lobo sinistro)
  let cx = 0, cn = 0; for (let p = 0; p < n; p += 7) if (corpo[p]) { cx += aMondo(R, p % W, ((p / W) | 0) % H, 0)[0]; cn++; }
  const xMax = (cn ? cx / cn : 0) + 90;
  const xDi = new Float32Array(W); for (let i = 0; i < W; i++) xDi[i] = aMondo(R, i, 0, 0)[0];   // assiale: x dipende quasi solo dalla colonna
  const candStrato = (k) => { const c = new Uint8Array(WH), o = k * WH;
    for (let q = 0; q < WH; q++) { const val = r[o + q]; c[q] = corpo[o + q] && !pol[o + q] && val >= lo && val <= hi && xDi[q % W] <= xMax ? 1 : 0; } return c; };
  const cresci2d = (er, semi) => { const out = new Uint8Array(WH), coda = new Int32Array(WH); let qi = 0, qn = 0;
    for (const q of semi) if (er[q] && !out[q]) { out[q] = 1; coda[qn++] = q; }
    while (qi < qn) { const q = coda[qi++], x = q % W, y = (q / W) | 0;
      for (const [b, ok] of [[q - 1, x > 0], [q + 1, x < W - 1], [q - W, y > 0], [q + W, y < H - 1]]) if (ok && er[b] && !out[b]) { out[b] = 1; coda[qn++] = b; } }
    return { out, area: qn }; };
  const fin = new Uint8Array(n);
  // strato del seme
  const er0 = erodi(candStrato(sk), W, H, 1, 3);
  let q0 = sj * W + si;
  if (!er0[q0]) { let d = 1e9, mig = -1; for (let j = Math.max(0, sj - 15); j < Math.min(H, sj + 15); j++) for (let i = Math.max(0, si - 15); i < Math.min(W, si + 15); i++) { const q = j * W + i; if (er0[q]) { const dd = (i - si) ** 2 + (j - sj) ** 2; if (dd < d) { d = dd; mig = q; } } }
    if (mig < 0) return { errore: 'il punto di partenza non è nel fegato' }; q0 = mig; }
  const base = cresci2d(er0, [q0]);
  const scrivi = (k, mm, cand) => { const d3 = riempiBuchi(dilataIn(mm, cand, W, H, 1, 3), W, H, 1); fin.set(d3, k * WH); };
  scrivi(sk, base.out, candStrato(sk));
  // propagazione strato per strato: i semi sono il fegato dello strato vicino; se l'area salta, si
  // tiene solo la parte vicina allo strato precedente (sconfinamento nei visceri vicini)
  for (const dir of [-1, 1]) {
    let prec = base.out, area = base.area;
    for (let k = sk + dir; k >= 0 && k < N; k += dir) {
      const cand = candStrato(k), er = erodi(cand, W, H, 1, 3);
      const semi = []; for (let q = 0; q < WH; q++) if (prec[q] && er[q]) semi.push(q);
      if (semi.length < 4) break;
      let { out, area: a } = cresci2d(er, semi);
      if (a > area * 1.35 + 30) { const vicino = dilataIn(prec, new Uint8Array(WH).fill(1), W, H, 1, 4); for (let q = 0; q < WH; q++) if (!vicino[q]) out[q] = 0; a = out.reduce((s, x) => s + x, 0); }
      if (a < 12) break;
      scrivi(k, out, cand); prec = out; area = a;
    }
  }
  // ponti sottili verso i visceri vicini (duodeno, pancreas, parete): erosione, componente 3D più
  // grande, poi ricostruzione dentro la maschera di partenza
  const er3 = erodi(fin, W, H, N, 2), { lab: lb3, comp: cp3 } = componenti3d(er3, W, H, N);
  if (cp3.length) {
    const Lmax = cp3.reduce((a, c) => (c.n > a.n ? c : a)).L;
    let tieni = new Uint8Array(n); for (let p = 0; p < n; p++) if (lb3[p] === Lmax) tieni[p] = 1;
    tieni = dilataIn(tieni, fin, W, H, N, 3); fin.set(tieni);
  }
  riempiBuchi3(fin, W, H, N);
  return { maschera: fin, intervallo: [Math.round(lo), Math.round(hi)] };
}

// ---- altri organi con regole classiche (TC): aorta, reni, vescica, gas intestinale, encefalo
// x del paziente (LPS: destra = x minore) di ogni colonna e linea mediana del corpo
function lineaMediana(R, corpo) {
  let cx = 0, cn = 0; for (let p = 0; p < corpo.length; p += 7) if (corpo[p]) { cx += aMondo(R, p % R.W, ((p / R.W) | 0) % R.H, 0)[0]; cn++; }
  return cn ? cx / cn : 0;
}
function comp2d(m, W, H, q0, lab, coda) {        // componente 2D (4-connessa) che contiene q0
  let qi = 0, qn = 0; coda[qn++] = q0; lab[q0] = 1;
  while (qi < qn) { const q = coda[qi++], x = q % W, y = (q / W) | 0;
    for (const [b, ok] of [[q - 1, x > 0], [q + 1, x < W - 1], [q - W, y > 0], [q + W, y < H - 1]]) if (ok && m[b] && !lab[b]) { lab[b] = 1; coda[qn++] = b; } }
  return qn;
}
// diametro massimo di un vaso (maschera sulla griglia ridotta): per ogni strato e componente, asse corto
// dell'ellisse equivalente (4·σ minore); solo sezioni quasi circolari (asse lungo / corto < 1,6)
function diametroMassimo(fin, R) {
  const { W, H, N } = R, WH = W * H;
  let dmax = 0, kmax = -1;
  { const lb = new Uint8Array(WH), cc = new Int32Array(WH), sx = R.sp[0], sy = R.sp[1];
    for (let k = 2; k < N - 2; k++) { lb.fill(0); const o = k * WH;   // primi e ultimi strati esclusi: il vaso tagliato dal bordo del volume
      for (let q = 0; q < WH; q++) { if (!fin[o + q] || lb[q]) continue;
        let qi = 0, qn = 0; cc[qn++] = q; lb[q] = 1;
        while (qi < qn) { const a = cc[qi++], x = a % W, y = (a / W) | 0; for (const [b2, ok] of [[a - 1, x > 0], [a + 1, x < W - 1], [a - W, y > 0], [a + W, y < H - 1]]) if (ok && fin[o + b2] && !lb[b2]) { lb[b2] = 1; cc[qn++] = b2; } }
        if (qn * sx * sy < 80) continue;
        let mx = 0, my = 0; for (let t = 0; t < qn; t++) { mx += (cc[t] % W) * sx; my += ((cc[t] / W) | 0) * sy; } mx /= qn; my /= qn;
        let xx = 0, yy = 0, xy = 0; for (let t = 0; t < qn; t++) { const dx = (cc[t] % W) * sx - mx, dy = ((cc[t] / W) | 0) * sy - my; xx += dx * dx; yy += dy * dy; xy += dx * dy; }
        xx /= qn; yy /= qn; xy /= qn; const tr = (xx + yy) / 2, dd = Math.sqrt(Math.max(0, tr * tr - (xx * yy - xy * xy)));
        const dMin = 4 * Math.sqrt(Math.max(0, tr - dd)) + sx, dMag = 4 * Math.sqrt(tr + dd) + sx;
        if (dMag / dMin < 1.6 && dMin > dmax) { dmax = dMin; kmax = k; } } } }
  return { dmax, kmax };
}
// aorta: oggetto rotondo e omogeneo con mdc davanti alla colonna, seguito strato per strato
function aorta(R, corpo) {
  const { r, W, H, N } = R, WH = W * H, a2 = R.sp[0] * R.sp[1], xm = lineaMediana(R, corpo);
  // densità del sangue: prima quella dei vasi più densi (arteriosa, venosa); in fase tardiva l'aorta
  // (100-150 HU) è meno densa dei reni e delle vie urinarie opacizzate: si riprova con soglie più basse
  const dvs = [densitaVasi(R, corpo), densitaVasiA(R, corpo, 100), densitaVasiA(R, corpo, 80)].filter((d, i, a) => d && a.findIndex((x) => x && Math.abs(x - d) < 8) === i);
  if (!dvs.length) return { errore: 'aorta con mdc non trovata (serve una TC con mdc)' };
  const m = new Uint8Array(WH), lab = new Uint8Array(WH), coda = new Int32Array(WH);
  let dv = 0, lo = 0, hi = 0, seme = null;
  const cand = (k) => { const o = k * WH; for (let q = 0; q < WH; q++) m[q] = corpo[o + q] && r[o + q] >= lo && r[o + q] <= hi ? 1 : 0; };
  for (const d of dvs) {
  dv = d; lo = dv * 0.65; hi = dv * 1.6 + 100;
  // seme: negli strati centrali, la componente rotonda più grande vicino alla linea mediana (± 5 cm)
  for (let k = Math.floor(N * 0.3); k < N * 0.7; k += Math.max(1, Math.floor(N / 30))) {
    cand(k); lab.fill(0);
    for (let q = 0; q < WH; q++) {
      if (!m[q] || lab[q]) continue;
      const n = comp2d(m, W, H, q, lab, coda); let x0 = W, x1 = 0, y0 = H, y1 = 0, sx = 0, s1 = 0, s2 = 0, densi = 0;
      for (let t = 0; t < n; t++) { const b = coda[t], x = b % W, y = (b / W) | 0, v = r[k * WH + b]; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; sx += x; s1 += v; s2 += v * v; if (R.rmax[k * WH + b] >= 450) densi++; }
      const area = n * a2, bw = x1 - x0 + 1, bh = y1 - y0 + 1, riemp = n / (Math.PI / 4 * bw * bh), cx = aMondo(R, sx / n, 0, k)[0];
      const media = s1 / n, cv = Math.sqrt(Math.max(0, s2 / n - media * media)) / media;
      if (area < 150 || area > 1500 || riemp < 0.7 || bw / bh < 0.65 || bw / bh > 1.5 || Math.abs(cx - xm) > 35) continue;
      // il sangue: densità vicina a quella dei vasi, omogeneo, senza corticale (la vertebra è rotonda ma ha l'osso)
      if (media < dv * 0.75 || media > dv * 1.3 || cv > 0.2 || densi / n > 0.03) continue;
      // la vertebra (spongiosa opacizzata quanto il sangue) ha intorno la corticale: si guarda un anello
      // di 3 pixel attorno alla componente; l'aorta è circondata da grasso e tessuti molli
      { let anello = 0, osso2 = 0; const vis = new Uint8Array(WH); for (let t = 0; t < n; t++) vis[coda[t]] = 1;
        for (let t = 0; t < n; t++) { const b = coda[t], x = b % W, y = (b / W) | 0;
          for (let dy = -3; dy <= 3; dy++) for (let dx = -3; dx <= 3; dx++) { const xx = x + dx, yy = y + dy; if (xx < 0 || yy < 0 || xx >= W || yy >= H) continue; const c = yy * W + xx; if (vis[c]) continue; vis[c] = 1; anello++; if (R.rmax[k * WH + c] >= 400) osso2++; } }
        if (osso2 / Math.max(1, anello) > 0.08) continue; }
      // la spongiosa dell'osso porotico è meno omogenea del sangue (cv del sangue in aorta ≈ 0,07-0,12)
      if (cv > 0.14) continue;
      // si preferisce l'aorta discendente: la più posteriore (davanti alla colonna), poi la più grande
      let sy = 0; for (let t = 0; t < n; t++) sy += (coda[t] / W) | 0;
      const post = aMondo(R, sx / n, sy / n, k)[1];
      if (!seme || post > seme.post + 15 || (Math.abs(post - seme.post) <= 15 && area > seme.area)) seme = { k, q: coda[Math.floor(n / 2)], area, post, media };
    }
  }
  if (seme) break;
  }
  // fase tardiva: l'intervallo di densità si ricentra sul sangue del seme (l'aorta a 110-140 HU)
  if (seme && dv !== dvs[0] && seme.media < dv * 0.9) { dv = seme.media; lo = dv * 0.65; hi = dv * 1.6 + 100; }
  if (!seme) return { errore: 'aorta non trovata: è un\'angio-TC o una TC con mdc?' };
  // inseguimento strato per strato di TUTTE le componenti collegate (ascendente, arco, discendente,
  // addominale). Una componente si accetta se tocca il vaso dello strato vicino e il suo spessore
  // (raggio massimo, dalla distanza dal bordo) è simile: il cuore è molto più spesso, i rami
  // (tronchi sovraortici, iliache, renali) molto più sottili. Si ripete in su e in giù finché cambia.
  const su = VOL.assi[2][2] >= 0 ? 1 : -1, bud = new Float32Array(r.length), osso = Math.max(450, dv * 1.4 + 60), fin = new Uint8Array(r.length), spes = new Float32Array(r.length);
  const dist = new Float32Array(WH), lab2 = new Int32Array(WH);
  const candE = (k) => { const o = k * WH; for (let q = 0; q < WH; q++) m[q] = corpo[o + q] && r[o + q] >= lo && r[o + q] <= hi && R.rmax[o + q] < osso ? 1 : 0;
    const e = erodi(m, W, H, 1, 1); return e; };
  const distanza = (mm) => {       // distanza dal bordo (chamfer 3-4) in pixel
    for (let q = 0; q < WH; q++) dist[q] = mm[q] ? 1e9 : 0;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const q = y * W + x; if (!dist[q]) continue; let d = dist[q];
      if (x > 0) d = Math.min(d, dist[q - 1] + 1); if (y > 0) d = Math.min(d, dist[q - W] + 1); if (x > 0 && y > 0) d = Math.min(d, dist[q - W - 1] + 1.4); if (x < W - 1 && y > 0) d = Math.min(d, dist[q - W + 1] + 1.4); dist[q] = x === 0 || y === 0 || x === W - 1 || y === H - 1 ? 1 : d; }
    for (let y = H - 1; y >= 0; y--) for (let x = W - 1; x >= 0; x--) { const q = y * W + x; if (!dist[q]) continue; let d = dist[q];
      if (x < W - 1) d = Math.min(d, dist[q + 1] + 1); if (y < H - 1) d = Math.min(d, dist[q + W] + 1); if (x < W - 1 && y < H - 1) d = Math.min(d, dist[q + W + 1] + 1.4); if (x > 0 && y < H - 1) d = Math.min(d, dist[q + W - 1] + 1.4); dist[q] = d; } };
  // strato del seme
  let Tseme = 0;
  { const e = candE(seme.k); lab.fill(0); let q0 = seme.q; if (!e[q0]) { for (let q = 0; q < WH; q++) if (e[q] && (q % W - q0 % W) ** 2 + ((q / W | 0) - (q0 / W | 0)) ** 2 < 25) { q0 = q; break; } }
    if (!e[q0]) return { errore: 'aorta non trovata' };
    const n = comp2d(e, W, H, q0, lab, coda); const mm = new Uint8Array(WH); for (let t = 0; t < n; t++) mm[coda[t]] = 1; distanza(mm);
    let T = 0; for (let t = 0; t < n; t++) T = Math.max(T, dist[coda[t]]);
    for (let t = 0; t < n; t++) { fin[seme.k * WH + coda[t]] = 1; spes[seme.k * WH + coda[t]] = T; } Tseme = T; }
  const passo = (k, dir) => {          // aggiunge allo strato k le componenti collegate allo strato k - dir
    const kp = k - dir; if (kp < 0 || kp >= N) return 0;
    const e = candE(k); lab2.fill(0); let nuovi = 0;
    for (let q = 0; q < WH; q++) {
      if (!e[q] || lab2[q]) continue;
      lab.fill(0); const n = comp2d(e, W, H, q, lab, coda);
      let Tp = 0, gia = 0, ap = 0; for (let t = 0; t < n; t++) { const b = coda[t]; lab2[b] = 1; if (fin[kp * WH + b]) { Tp = Math.max(Tp, spes[kp * WH + b]); } if (fin[k * WH + b]) gia++; }
      // area dello strato vicino nelle componenti toccate (per il limite verso il basso: radice aortica → cuore)
      if (Tp) { const vis = new Uint8Array(WH), cc = new Int32Array(WH); for (let t = 0; t < n; t++) { const b = coda[t]; if (fin[kp * WH + b] && !vis[b]) { let qi = 0, qn = 0; cc[qn++] = b; vis[b] = 1;
        while (qi < qn) { const a = cc[qi++], x = a % W, y = (a / W) | 0; ap++; for (const [c2, ok] of [[a - 1, x > 0], [a + 1, x < W - 1], [a - W, y > 0], [a + W, y < H - 1]]) if (ok && !vis[c2] && fin[kp * WH + c2]) { vis[c2] = 1; cc[qn++] = c2; } } } } }
      if (!Tp || gia === n) continue;
      const mm = new Uint8Array(WH); for (let t = 0; t < n; t++) mm[coda[t]] = 1; distanza(mm);
      let T = 0; for (let t = 0; t < n; t++) T = Math.max(T, dist[coda[t]]);
      // il cuore cresce poco per volta da uno strato all'altro: serve anche il limite assoluto rispetto al seme
      if (T < Tp * 0.6 - 0.5 || T < 2) continue;
      if (T > Tp * 1.35 + 1.5 || T > Tseme * 1.45 + 1) {
        // il vaso si fonde con una struttura vicina (vena cava, pilastri, cuore): si tiene solo la parte
        // che sta dentro il vaso dello strato vicino allargato di un pixel, se resta abbastanza grande
        const vic = dilataIn(fin.subarray(kp * WH, kp * WH + WH), mm, W, H, 1, 1); let c = 0;
        for (let t = 0; t < n; t++) if (vic[coda[t]]) c++;
        if (c < ap * 0.7) continue;
        for (let t = 0; t < n; t++) { const b = coda[t]; if (vic[b] && !fin[k * WH + b]) { fin[k * WH + b] = 1; spes[k * WH + b] = Tp; nuovi++; } }
        continue;
      }
      // verso i piedi l'area non può crescere molto (dall'aorta ascendente al ventricolo sinistro);
      // verso la testa sì (la discendente che diventa arco)
      let normali = 0; for (let t = 0; t < n; t++) { const b = coda[t]; if (fin[kp * WH + b] && !bud[kp * WH + b]) normali++; }
      if ((dir !== su && n > ap * 1.6 + 30) || !normali) {
        // l'aorta ascendente che tocca l'arteria polmonare o il cuore: si tiene solo la parte sotto il
        // vaso dello strato vicino (con un pixel di margine), per al massimo 2 cm
        let bp = 0; for (let t = 0; t < n; t++) { const b = coda[t]; if (fin[kp * WH + b]) bp = Math.max(bp, bud[kp * WH + b]); }
        if (bp + R.sp[2] > 20) continue;
        const vic = dilataIn(fin.subarray(kp * WH, kp * WH + WH), mm, W, H, 1, 1); let c = 0;
        for (let t = 0; t < n; t++) { const b = coda[t]; if (vic[b] && !fin[k * WH + b]) { fin[k * WH + b] = 1; spes[k * WH + b] = Tp; bud[k * WH + b] = bp + R.sp[2]; c++; } }
        nuovi += c; continue;
      }
      for (let t = 0; t < n; t++) { const b = coda[t]; if (!fin[k * WH + b]) { fin[k * WH + b] = 1; spes[k * WH + b] = T; nuovi++; } }
    }
    return nuovi;
  };
  for (let giro = 0; giro < 4; giro++) {
    let c = 0;
    for (let k = 1; k < N; k++) c += passo(k, 1);
    for (let k = N - 2; k >= 0; k--) c += passo(k, -1);
    if (!c) break;
  }
  // il bordo tolto dall'erosione torna (un pixel, dentro l'intervallo di densità)
  for (let k = 0; k < N; k++) { const o = k * WH; let any = 0; for (let q = 0; q < WH; q++) if (fin[o + q]) { any = 1; break; } if (!any) continue;
    for (let q = 0; q < WH; q++) m[q] = corpo[o + q] && r[o + q] >= lo && r[o + q] <= hi ? 1 : 0;
    fin.set(dilataIn(fin.subarray(o, o + WH), m, W, H, 1, 1), o); }
  // fase tardiva: arterie e vene hanno la stessa densità e la cava inferiore entra dalla vena renale
  // sinistra. Si segue il centro dell'aorta dal seme, strato per strato (cerchio poco più grande del
  // vaso), e si toglie quello che sta a destra dell'aorta alla stessa profondità; poi resta solo la
  // parte collegata al seme (la cava sotto le renali si stacca)
  if (dv !== dvs[0]) {
    const xDi = new Float32Array(W), yDi = new Float32Array(H);
    for (let i = 0; i < W; i++) xDi[i] = aMondo(R, i, 0, 0)[0]; for (let j = 0; j < H; j++) yDi[j] = aMondo(R, 0, j, 0)[1];
    const disco = (k, X, Y, rag) => { let n = 0, sx = 0, sy = 0; const o = k * WH;
      for (let q = 0; q < WH; q++) if (fin[o + q]) { const dx = xDi[q % W] - X, dy = yDi[(q / W) | 0] - Y; if (dx * dx + dy * dy <= rag * rag) { n++; sx += dx + X; sy += dy + Y; } }
      return n ? { X: sx / n, Y: sy / n, rag: Math.sqrt(n * a2 / Math.PI) } : null; };
    const c0 = disco(seme.k, xDi[seme.q % W], yDi[(seme.q / W) | 0], 20);
    if (c0) for (const dir of [-1, 1]) {
      let c = c0;
      for (let k = seme.k; k >= 0 && k < N; k += dir) {
        const nc = k === seme.k ? c0 : disco(k, c.X, c.Y, c.rag * 1.3 + 3);
        if (!nc || nc.rag < c0.rag * 0.6) break;              // biforcazione o fine del vaso
        c = nc; const o = k * WH;
        for (let q = 0; q < WH; q++) if (fin[o + q] && xDi[q % W] < c.X - c.rag - 4 && Math.abs(yDi[(q / W) | 0] - c.Y) < 25) fin[o + q] = 0;
      }
    }
    const { lab: l3, comp: c3 } = componenti3d(fin, W, H, N);
    let Ls = l3[seme.k * WH + seme.q]; if (!Ls && c0) for (let q = 0; q < WH && !Ls; q++) if (fin[seme.k * WH + q] && (xDi[q % W] - c0.X) ** 2 + (yDi[(q / W) | 0] - c0.Y) ** 2 <= c0.rag * c0.rag) Ls = l3[seme.k * WH + q];
    if (Ls && c3.length > 1) for (let p = 0; p < fin.length; p++) if (fin[p] && l3[p] !== Ls) fin[p] = 0;
  }
  const { dmax, kmax } = diametroMassimo(fin, R);
  const zmax = kmax >= 0 ? punto(aMondo(R, 0, 0, kmax), VOL.assi[2]) : null;
  return { maschera: fin, info: { ...(dmax ? { diametro: Math.round(dmax), posizione: zmax != null ? Math.round(zmax * 10) / 10 : null } : {}), densita: Math.round(dv) } };
}
// reni (TC con mdc): parenchima opacizzato ai lati della colonna, nella metà posteriore del corpo,
// separato dai vasi con un'erosione
function reni(R, corpo) {
  const { r, W, H, N } = R, n = W * H * N, vv = R.sp[0] * R.sp[1] * R.sp[2], xm = lineaMediana(R, corpo);
  const dorsoY = VOL.assi[1][1] >= 0 ? 1 : -1;
  // i reni stanno nella metà posteriore del corpo (il cuore, il fegato e la milza opacizzati più avanti)
  let cy = 0, cn = 0; for (let p = 0; p < n; p += 11) if (corpo[p]) { cy += ((p / W) | 0) % H; cn++; } cy = cn ? cy / cn : H / 2;
  const cand = new Uint8Array(n); for (let p = 0; p < n; p++) cand[p] = corpo[p] && r[p] >= 100 && r[p] <= 400 ? 1 : 0;
  // fase corticomidollare: la corticale è un anello, la midollare meno densa sta dentro: si riempie strato per strato
  const pieno = riempiBuchi(cand.slice(), W, H, N);
  const e = erodi(pieno, W, H, N, 2), { lab, comp } = componenti3d(e, W, H, N);
  const sx = new Float64Array(comp.length + 1), sy = new Float64Array(comp.length + 1), alti = new Float64Array(comp.length + 1);
  for (let p = 0; p < n; p++) { const L = lab[p]; if (!L) continue; sx[L] += aMondo(R, p % W, 0, 0)[0]; sy[L] += ((p / W) | 0) % H; if (R.rmax[p] >= 600) alti[L]++; }
  // densità media: il rene opacizzato è più denso della milza e del fegato; ed è più vicino alla colonna
  const med = new Float64Array(comp.length + 1); for (let p = 0; p < n; p++) if (lab[p]) med[lab[p]] += r[p];
  const punti = (c) => med[c.L] / c.n - 0.5 * Math.abs(sx[c.L] / c.n - xm);
  const scelti = comp.filter((c) => { const v = c.n * vv / 1000, x = sx[c.L] / c.n - xm, y = sy[c.L] / c.n;
    const posteriore = (y - cy) * dorsoY > 0;
    return v >= 30 && v <= 600 && Math.abs(x) >= 25 && Math.abs(x) <= 150 && posteriore && alti[c.L] / c.n < 0.02; });
  const dx = scelti.filter((c) => sx[c.L] / c.n < xm).sort((a, b) => punti(b) - punti(a))[0], sn = scelti.filter((c) => sx[c.L] / c.n >= xm).sort((a, b) => punti(b) - punti(a))[0];
  if (!dx && !sn) return { errore: 'reni non trovati: serve una TC con mdc (fase venosa o nefrografica)' };
  let m = new Uint8Array(n); for (let p = 0; p < n; p++) if ((dx && lab[p] === dx.L) || (sn && lab[p] === sn.L)) m[p] = 1;
  m = dilataIn(m, pieno, W, H, N, 2);
  let vdx = 0, vsn = 0; for (let p = 0; p < n; p++) if (m[p]) { if (aMondo(R, p % W, 0, 0)[0] < xm) vdx++; else vsn++; }
  return { maschera: m, info: { destro: vdx * vv / 1000, sinistro: vsn * vv / 1000 } };
}
// vescica: liquido (−5…35 HU) nella parte bassa del corpo, vicino alla linea mediana, compatta
function vescica(R, corpo) {
  const { r, W, H, N } = R, n = W * H * N, vv = R.sp[0] * R.sp[1] * R.sp[2], xm = lineaMediana(R, corpo), su = VOL.assi[2][2] >= 0 ? 1 : -1;
  const cand = new Uint8Array(n); for (let p = 0; p < n; p++) cand[p] = corpo[p] && r[p] >= -5 && r[p] <= 35 ? 1 : 0;
  const e = erodi(cand, W, H, N, 2), { lab, comp } = componenti3d(e, W, H, N), sx = new Float64Array(comp.length + 1);
  for (let p = 0; p < n; p++) if (lab[p]) sx[lab[p]] += aMondo(R, p % W, 0, 0)[0];
  // basso = fette verso i piedi (z minore in LPS)
  const basso = (c) => (su > 0 ? c.cz < N * 0.45 : c.cz > N * 0.55);
  const c = comp.filter((c) => c.n * vv / 1000 >= 15 && c.n * vv / 1000 <= 1500 && Math.abs(sx[c.L] / c.n - xm) < 40 && basso(c)).sort((a, b) => b.n - a.n)[0];
  if (!c) return { errore: 'vescica non trovata (serve la pelvi nel volume, vescica con urina non opacizzata)' };
  let m = new Uint8Array(n); for (let p = 0; p < n; p++) if (lab[p] === c.L) m[p] = 1;
  return { maschera: dilataIn(m, cand, W, H, N, 2) };
}
// intestino: gas nel corpo fuori dai polmoni (le anse piene di liquido non si distinguono senza modello)
function gasIntestinale(R, corpo, pol) {
  const { r, W, H, N } = R, n = W * H * N, vv = R.sp[0] * R.sp[1] * R.sp[2];
  const g = new Uint8Array(n); for (let p = 0; p < n; p++) g[p] = corpo[p] && !pol[p] && r[p] < -400 ? 1 : 0;
  const { lab, comp } = componenti3d(g, W, H, N), tieni = new Uint8Array(comp.length + 1);
  for (const c of comp) tieni[c.L] = c.n * vv >= 500 ? 1 : 0;
  const m = new Uint8Array(n); for (let p = 0; p < n; p++) if (tieni[lab[p]]) m[p] = 1;
  return { maschera: dilataIn(m, new Uint8Array(n).fill(1), W, H, N, 1) };
}
// encefalo: dentro la teca cranica (osso ≥ 300 HU, buchi riempiti strato per strato), tessuto 0…90 HU
function encefalo(R, corpo) {
  const { r, W, H, N } = R, n = W * H * N, vv = R.sp[0] * R.sp[1] * R.sp[2];
  let osso = new Uint8Array(n); for (let p = 0; p < n; p++) osso[p] = r[p] >= 300 ? 1 : 0;
  osso = dilataIn(osso, new Uint8Array(n).fill(1), W, H, N, 1);
  const dentro = riempiBuchi(osso.slice(), W, H, N);
  const c = new Uint8Array(n); for (let p = 0; p < n; p++) c[p] = dentro[p] && !osso[p] && r[p] >= 0 && r[p] <= 90 ? 1 : 0;
  const e = erodi(c, W, H, N, 1), { lab, comp } = componenti3d(e, W, H, N), best = comp.sort((a, b) => b.n - a.n)[0];
  if (!best || best.n * vv / 1000 < 200) return { errore: 'encefalo non trovato (serve una TC del cranio)' };
  let m = new Uint8Array(n); for (let p = 0; p < n; p++) if (lab[p] === best.L) m[p] = 1;
  return { maschera: dilataIn(m, c, W, H, N, 1) };
}
/** tipo: 'polmoni' | 'fegato' | null (toglie); seme: punto del mondo (centro del mirino) per il fegato */
function levelSetComponenti(R, m) {
  const { W, H, N } = R, n = W * H * N, lab = new Int32Array(n), coda = new Int32Array(n), comp = [];
  for (let p = 0; p < n; p++) {
    if (!m[p] || lab[p]) continue;
    const L = comp.length + 1; let qi = 0, qn = 0; coda[qn++] = p; lab[p] = L; const lo = [W, H, N], hi = [0, 0, 0];
    while (qi < qn) { const q = coda[qi++], i = q % W, j = ((q / W) | 0) % H, k = (q / (W * H)) | 0;
      if (i < lo[0]) lo[0] = i; if (j < lo[1]) lo[1] = j; if (k < lo[2]) lo[2] = k; if (i > hi[0]) hi[0] = i; if (j > hi[1]) hi[1] = j; if (k > hi[2]) hi[2] = k;
      for (const [r, ok] of [[q - 1, i > 0], [q + 1, i < W - 1], [q - W, j > 0], [q + W, j < H - 1], [q - W * H, k > 0], [q + W * H, k < N - 1]]) if (ok && m[r] && !lab[r]) { lab[r] = L; coda[qn++] = r; } }
    comp.push({ L, n: qn, lo, hi });
  }
  const vv = R.sp[0] * R.sp[1] * R.sp[2], out = new Uint8Array(n); let prima = 0, dopo = 0, iter = 0;
  for (const c of comp) {
    if (c.n * vv < 5000) continue;   // sotto 5 cm³: si lascia com'è
    const marg = [0, 1, 2].map((q) => Math.ceil(8 / R.sp[q])), lo = c.lo.map((x, q) => Math.max(0, x - marg[q])), hi = c.hi.map((x, q) => Math.min([W, H, N][q] - 1, x + marg[q]));
    const box = ritaglia({ W, H, N, dati: R.r, sp: R.sp }, lo, hi), bm = new Uint8Array(box.W * box.H * box.N);
    for (let k = 0; k < box.N; k++) for (let j = 0; j < box.H; j++) for (let i = 0; i < box.W; i++) bm[(k * box.H + j) * box.W + i] = lab[((k + lo[2]) * H + j + lo[1]) * W + i + lo[0]] === c.L ? 1 : 0;
    const r = affinaLevelSet(box, bm); let nd = 0; for (const x of r.maschera) nd += x; iter = Math.max(iter, r.iter);
    const usa = nd >= c.n * 0.5 ? r.maschera : bm; prima += c.n; dopo += nd >= c.n * 0.5 ? nd : c.n;
    for (let k = 0; k < box.N; k++) for (let j = 0; j < box.H; j++) for (let i = 0; i < box.W; i++) if (usa[(k * box.H + j) * box.W + i]) out[((k + lo[2]) * H + j + lo[1]) * W + i + lo[0]] = 1;
  }
  if (!prima) return null;
  return { m: out, prima: prima * vv / 1000, dopo: dopo * vv / 1000, iter };
}
const versi = () => ({ su: VOL.assi[2][2] >= 0 ? 1 : -1, dietro: VOL.assi[1][1] >= 0 ? 1 : -1, destra: VOL.assi[0][0] >= 0 ? -1 : 1 });
const NO_AORTA = 'aorta opacizzata non riconosciuta con sicurezza: porta il mirino al centro del vaso e usa «Aorta o vaso dal centro del mirino»';
// 2/1/2027: aorta() dà solo i punti di partenza. Da sola entrava nel ventricolo, nel fegato, nei reni o in una vertebra (9 TC su 20)
function seguiAorta(R, C) { const b = aorta(R, C); return aortaSeguita(R, b.maschera || null, { corpo: C, ...versi() }); }
function aortaTC(R, C) {
  const a = seguiAorta(R, C); if (!a) return { errore: NO_AORTA };
  const { dmax, kmax } = diametroMassimo(a.m, R), dd = datiDiametro(dmax, kmax, R);
  return { maschera: a.m, info: { ...dd, densita: Math.round(a.densita), ascendente: !!a.ascendente } };
}
// vasi senza le etichette degli organi: nel tronco servono l'aorta e il suo sangue per scartare intestino, reni e cuore
function vasiSenzaEtichette(R, C) {
  if (VOL.unita !== 'HU') return vasi(R, C);
  // capo, collo e arti come prima. Il segno R.collo da solo non basta: lo prendevano anche addomi in fase venosa, e si coloravano le vertebre
  const WH = R.W * R.H, ar = []; for (let k = 0; k < R.N; k += 3) { let c = 0; for (let q = 0; q < WH; q++) c += C[k * WH + q]; ar.push(c * R.sp[0] * R.sp[1]); } ar.sort((x, y) => x - y);
  const tronco = ar[ar.length >> 1] > 35000, a = tronco || !R.collo ? seguiAorta(R, C) : null;
  if (!a) return tronco ? { errore: NO_AORTA } : vasi(R, C);
  const v = vasi(R, C, OPZ_VASI.calcio, a.densita), k = reni(R, C).maschera || null, g = vasiConAorta(R, v.m, a, { dietro: versi().dietro, via: k });
  return { m: g.m, soglia: v.soglia, sangue: Math.round(a.densita), conAorta: true };
}
// ia: { geo, lab } = etichette degli organi della serie, se ci sono: «Vasi» e «Aorta» le usano
export async function segmenta(tipo, { seme = null, ia = null } = {}) {
  await attendiPieno();
  if (!motore || !VOL) return { ok: false };
  fineCorrezione(); segE = null;
  if (!tipo) {
    const eraVasi = !!segInfo?.vr; segInfo = null; await mettiSeg(null);
    if (eraVasi) { const vr = motore.getViewport(VP.vr), cam = vr.getCamera(), vecchio = idVR; idVR = null; await setVolumesForViewports(motore, volumiVR(), [VP.vr]); modo3d(); vr.setCamera(cam); vr.render(); try { if (vecchio) cache.removeVolumeLoadObject(vecchio); } catch {} }
    return { ok: true };
  }
  if (VOL.unita !== 'HU' && tipo !== 'vasi') return { ok: false, motivo: 'la segmentazione automatica funziona sulla TC' };
  const R = ridottaC();   // la stessa griglia dell'analisi del vaso: le correzioni valgono anche lì
  const C = VOL.unita === 'HU' ? mascheraCorpo(2).dentro : new Uint8Array(R.r.length).fill(1);
  let m, info = {}, intervallo = null;
  if (tipo === 'grasso') return segmentaGrasso(R, C, ia);
  if (tipo === 'vaso-mirino') {
    if (!seme) return { ok: false, motivo: 'porta il mirino al centro del vaso' };
    const v = vasoDaSeme(R, daMondo(R, seme), { corpo: C }); if (v.errore) return { ok: false, motivo: v.errore };
    m = v.m; const { dmax, kmax } = diametroMassimo(m, R);
    info = { daMirino: true, densita: v.densita, lunghezza: Math.round(v.lunghezza), ...datiDiametro(dmax, kmax, R) }; intervallo = [v.densita * 0.7, v.densita * 1.6 + 60];
  } else if (tipo === 'vasi') {
    const g = ia && VOL.unita === 'HU' ? vasiGuidati(R, C, etichetteC(ia.geo, ia.lab), ia.geo.etichette) : null;
    if (g?.errore) return { ok: false, motivo: g.errore };
    const v = g || vasiSenzaEtichette(R, C); if (v.errore) return { ok: false, motivo: v.errore }; m = v.m; vasiR = { m, R }; info = { soglia: v.soglia, componenti: v.componenti, guidata: !!g, sangue: v.sangue, conAorta: !!v.conAorta }; intervallo = [v.soglia, 1e5];
  } else if (['aorta', 'reni', 'vescica', 'intestino', 'encefalo'].includes(tipo)) {
    const r = tipo === 'aorta' ? aortaTC(R, C) : tipo === 'reni' ? reni(R, C) : tipo === 'vescica' ? vescica(R, C) : tipo === 'encefalo' ? encefalo(R, C) : gasIntestinale(R, C, polmoni(R, C));
    if (r.errore) return { ok: false, motivo: r.errore };
    m = r.maschera; info = r.info || {}; if (tipo === 'aorta' && info.densita) intervallo = [info.densita * 0.65, info.densita * 1.6 + 100];
  } else if (tipo === 'polmoni') {
    const pol = polmoni(R, C);
    m = pol;
    // destro e sinistro rispetto alla linea mediana del corpo
    let cx = 0, cn = 0; for (let p = 0; p < C.length; p += 7) if (C[p]) { cx += aMondo(R, p % R.W, ((p / R.W) | 0) % R.H, 0)[0]; cn++; }
    const xm = cn ? cx / cn : 0; let dx = 0, sx = 0;
    for (let p = 0; p < m.length; p++) if (m[p]) { if (aMondo(R, p % R.W, ((p / R.W) | 0) % R.H, 0)[0] < xm) dx++; else sx++; }
    const vv = R.sp[0] * R.sp[1] * R.sp[2] / 1000;
    info = { destro: dx * vv, sinistro: sx * vv };
  } else {
    const r = fegato(R, C, polmoni(R, C), seme);
    if (r.errore) return { ok: false, motivo: r.errore };
    m = r.maschera; info = { intervallo: r.intervallo };
  }
  // 7/12: fegato, reni e vescica affinati con il contorno attivo geodetico (levelset.js): via i ponti verso organi della
  // stessa densità e i bordi a gradini; ogni componente (i due reni) a parte. Se il risultato perde più di metà del
  // volume si tiene la maschera delle regole.
  if (['fegato', 'reni', 'vescica'].includes(tipo) && m) {
    try { const t0 = performance.now(), r = levelSetComponenti(R, m); if (r) { m = r.m; info = { ...info, levelSet: { prima: r.prima, dopo: r.dopo, iter: r.iter, ms: Math.round(performance.now() - t0) } }; } }
    catch (e) { console.warn('contorno attivo non riuscito', e); }
  }
  let nv = 0; for (let p = 0; p < m.length; p++) nv += m[p];
  const volume = nv * R.sp[0] * R.sp[1] * R.sp[2] / 1000;
  if (!nv) return { ok: false, motivo: { aorta: 'aorta non trovata', reni: 'reni non trovati', vescica: 'vescica non trovata', intestino: 'gas intestinale non trovato', encefalo: 'encefalo non trovato', polmoni: 'polmoni non trovati in questo volume', fegato: 'fegato non trovato', vasi: 'vasi con mdc non trovati: serve un\'angio-TC o un\'angio-RM' }[tipo] };
  const dati = new Int16Array(m.length); for (let p = 0; p < m.length; p++) dati[p] = m[p] ? 1000 : 0;
  await mettiSeg({ dati, geom: { dim: [R.W, R.H, R.N], sp: R.sp, origine: VOL.origine, assi: VOL.assi }, colore: COLORI_SEG[tipo] });
  if (tipo === 'fegato' && volume < 400) return { ok: false, motivo: `trovati solo ${Math.round(volume)} cm³: porta il mirino al centro del fegato (lontano dai vasi) e usa «Fegato dal centro del mirino»` };
  // organo tagliato dal campo di vista: maschera sul primo o sull'ultimo strato della serie
  const WH0 = R.W * R.H; let bordo = false;
  for (const k of [0, R.N - 1]) { let c = 0; for (let q = 0; q < WH0; q++) c += m[k * WH0 + q]; if (c * R.sp[0] * R.sp[1] > 300) bordo = true; }
  segInfo = { tipo, volume, ...info, sconfina: tipo === 'fegato' && volume > 3500, tagliato: bordo };
  // nel 3D resta solo la struttura estratta (vasi, organo, gas), con un preset adatto
  const PRESET_ORGANO = { vasi: null, aorta: 'solido', polmoni: 'solido', intestino: 'solido', fegato: 'solido', reni: 'solido', vescica: 'solido', encefalo: 'solido' };
  const preset = tipo === 'vaso-mirino' ? 'solido' : PRESET_ORGANO[tipo];
  segInfo.vr = true; await vr3dVasi(m, R, preset);
  nuovaSegE({ R, lab: m, tipo, scala: 1000, preset, intervallo, voci: { 1: [NOMI_SEG[tipo] || tipo, null] } });
  return { ok: true, ...segInfo };
}
// ---- grasso (2/1/2027): viscerale e sottocutaneo, con il volume (grasso-tc.js)
async function segmentaGrasso(R, C, ia) {
  const { m, tagliato, grave } = grassoTC(R, C, polmoni(R, C), versi()), n = contaEtichette(m);
  if (n[1] + n[2] < 1000) return { ok: false, motivo: 'grasso non trovato in questa serie' };
  const L = ia ? etichetteC(ia.geo, ia.lab) : null, WH = R.W * R.H, vert = {};
  if (L) for (const nome of ['L1', 'L3', 'L5']) { const id = +(Object.entries(ia.geo.etichette).find(([, v]) => v === 'vertebrae_' + nome)?.[0] || 0); if (!id) continue;
    const q = new Float64Array(R.N); let t = 0; for (let p = 0; p < L.length; p++) if (L[p] === id) { q[(p / WH) | 0]++; t++; } if (t * R.sp[0] * R.sp[1] * R.sp[2] < 8000) continue;   // vertebra tagliata dal campo
    let s = 0, k0 = -1, k1 = -1; for (let k = 0; k < R.N; k++) { s += q[k] * k; if (q[k]) { if (k0 < 0) k0 = k; k1 = k; } } vert[nome] = { k: Math.round(s / t), k0, k1 }; }
  await mettiSeg({ dati: datiSeg(m, 8), geom: { dim: [R.W, R.H, R.N], sp: R.sp, origine: VOL.origine, assi: VOL.assi }, colori: Object.fromEntries(Object.entries(GRASSO_VOCI).map(([k, v]) => [k, v[1].map((x) => x / 255)])) });
  segInfo = { tipo: 'grasso', vr: true };
  nuovaSegE({ R, lab: m, tipo: 'grasso', scala: 8, preset: 'solido', intervallo: HU_GRASSO, voci: GRASSO_VOCI, vert });
  await vr3dEtichette(m, { ...R, passoSeg: Math.max(...R.sp) }, Object.fromEntries(Object.entries(GRASSO_VOCI).map(([k, v]) => [k, v[1]])));
  return { ok: true, tipo: 'grasso', ...misureSeg(), tagliato, grave };
}
/** grasso nel tratto scelto: 'tutto', 'mirino' (10 cm attorno al mirino), 'l1l5' */
export function grassoTratto(tratto = 'tutto') {
  if (segE?.tipo !== 'grasso') return null;
  const { R, lab, vert } = segE; let k0 = 0, k1 = R.N - 1;
  if (tratto === 'mirino') { const c = centroMirino(); if (c) { const k = daMondo(R, c)[2], d = 50 / R.sp[2]; k0 = Math.max(0, Math.round(k - d)); k1 = Math.min(R.N - 1, Math.round(k + d)); } }
  if (tratto === 'l1l5' && vert.L1 && vert.L5) { k0 = Math.min(vert.L1.k0, vert.L5.k0); k1 = Math.max(vert.L1.k1, vert.L5.k1); }
  return { ...misuraGrasso(lab, R, k0, k1), tratto, haL1L5: !!(vert.L1 && vert.L5), l3: vert.L3 ? areeGrasso(lab, R, vert.L3.k) : null };
}

// ---- correzione a mano della segmentazione mostrata (2/1/2027): pennello, gomma, togli o tieni un pezzo, annulla.
// Lavora sulla griglia ridotta (metà risoluzione nel piano), nelle tre viste MPR. Calcoli in maschera-griglia.js.
const NOMI_SEG = { polmoni: 'Polmoni', fegato: 'Fegato', vasi: 'Vasi', aorta: 'Aorta', reni: 'Reni', vescica: 'Vescica', intestino: 'Gas intestinale', encefalo: 'Encefalo', 'vaso-mirino': 'Vaso' };
let segE = null, corr = null;   // segE: segmentazione modificabile; corr: strumento attivo nelle viste
const datiSeg = (lab, scala) => { const d = new Int16Array(lab.length); for (let p = 0; p < lab.length; p++) d[p] = scala === 1000 ? (lab[p] ? 1000 : 0) : lab[p] * 8; return d; };
const datiDiametro = (dmax, kmax, R) => (dmax ? { diametro: Math.round(dmax), kmax, posizione: Math.round(punto(aMondo(R, 0, 0, kmax), VOL.assi[2]) * 10) / 10 } : {});
function nuovaSegE(s) { segE = { storia: [], modificata: false, ...s }; }
/** voci della segmentazione mostrata (per il pannello), o null */
export const segCorreggibile = () => (segE ? { tipo: segE.tipo, voci: Object.entries(segE.voci).map(([k, v]) => [+k, v[0]]), vincolo: !!segE.intervallo, modificata: segE.modificata, annulla: segE.storia.length } : null);
/** volumi e misure della segmentazione com'è ora, dopo le correzioni */
export function misureSeg() {
  if (!segE) return null;
  const { R, lab, tipo } = segE, c = contaEtichette(lab), vv = R.sp[0] * R.sp[1] * R.sp[2] / 1000, volumi = {}; let n = 0;
  for (let v = 1; v < 256; v++) if (c[v]) { volumi[v] = c[v] * vv; n += c[v]; }
  const out = { tipo, volume: n * vv, volumi, modificata: segE.modificata };
  if (tipo === 'polmoni' || tipo === 'reni') { const C = mascheraCorpo(2).dentro, xm = segE.xm ??= lineaMediana(R, C); let dx = 0; for (let p = 0; p < lab.length; p++) if (lab[p] && aMondo(R, p % R.W, ((p / R.W) | 0) % R.H, 0)[0] < xm) dx++; out.destro = dx * vv; out.sinistro = (n - dx) * vv; }
  const ao = aortaDi(); if (ao) { const { dmax, kmax } = diametroMassimo(ao, R); Object.assign(out, datiDiametro(dmax, kmax, R)); }
  if (tipo === 'grasso') out.grasso = grassoTratto('tutto');
  return out;
}
// maschera del vaso singolo (aorta o vaso seguito dal mirino), se la segmentazione mostrata lo è
function aortaDi() {
  if (!segE) return null; if (segE.tipo === 'aorta' || segE.tipo === 'vaso-mirino') return segE.lab;
  const id = Object.entries(segE.nomi || {}); return id.length === 1 && id[0][1] === 'aorta' ? segE.lab : null;
}
/** il vaso singolo mostrato, nel formato delle etichette IA: per linea centrale, CPR e diametri */
export function vasoCorretto() {
  const m = aortaDi(); if (!m) return null; const { R } = segE, lab = new Uint8Array(m.length); for (let p = 0; p < m.length; p++) lab[p] = m[p] ? 1 : 0;
  const nome = segE.tipo === 'vaso-mirino' ? 'vaso' : 'aorta';
  return { geo: { dim: [R.W, R.H, R.N], sp: R.sp, origine: VOL.origine, assi: VOL.assi, etichette: { 1: nome } }, lab, nome };
}
/** porta i piani sul punto di diametro massimo (strato k, baricentro della sezione) */
export function vaiAlDiametro(k) {
  const m = aortaDi(); if (!m || k == null) return false; const { W, H } = segE.R, WH = W * H; let n = 0, x = 0, y = 0;
  const lb = new Uint8Array(WH), cc = new Int32Array(WH), s = m.subarray(k * WH, (k + 1) * WH); let best = 0;
  for (let q = 0; q < WH; q++) { if (!s[q] || lb[q]) continue; n = comp2d(s, W, H, q, lb, cc); if (n > best) { best = n; x = y = 0; for (let t = 0; t < n; t++) { x += cc[t] % W; y += (cc[t] / W) | 0; } x /= n; y /= n; } }
  return best ? vaiAlPunto(aMondo(segE.R, x, y, k)) : false;
}
function aggiornaStrati(strati) {
  const vol = cache.getVolume(idSeg); if (!vol) return; const { W, H } = segE.R, WH = W * H;
  for (const k of strati) { const d = cache.getImage(vol.imageIds[k])?.voxelManager?.getScalarData?.(); if (!d) continue;
    for (let q = 0, p = k * WH; q < WH; q++, p++) d[q] = segE.scala === 1000 ? (segE.lab[p] ? 1000 : 0) : segE.lab[p] * 8;
    vol.vtkOpenGLTexture?.setUpdatedFrame?.(k); }
  vol.modified?.(); vol.imageData?.modified?.();
  for (const id of [VP.assiale, VP.coronale, VP.sagittale]) motore.getViewport(id).render();
}
const stratiDi = (diff) => { const WH = segE.R.W * segE.R.H, s = new Set(); for (const p of diff.keys()) s.add((p / WH) | 0); return s; };
function registra(diff) {
  if (!diff.size) return; segE.storia.push(diff); let tot = 0; for (const d of segE.storia) tot += d.size;
  while (segE.storia.length > 30 || (tot > 12e6 && segE.storia.length > 1)) tot -= segE.storia.shift().size;
  segE.modificata = true; if (segE.tipo === 'vasi') vasiR = { m: segE.lab, R: segE.R };
  cacheL = null; corr?.suCambio?.();
}
export function annullaCorrezione() {
  const d = segE?.storia.pop(); if (!d) return false; for (const [p, v] of d) segE.lab[p] = v;
  aggiornaStrati(stratiDi(d)); segE.modificata = segE.storia.length > 0; cacheL = null; corr?.suCambio?.(); return true;
}
// indice (con i decimali) sulla griglia ridotta di un punto del paziente
const indiceR = (R, w) => { const d = sotto(w, VOL.origine); return [0, 1, 2].map((a) => punto(d, VOL.assi[a]) / R.sp[a]); };
export const impostaCorrezione = (o) => { if (corr) { Object.assign(corr.opz, o); disegnaCursoreCorr(); } };
/** attiva gli strumenti nelle tre viste. opz: { modo: 'pennello' | 'gomma' | 'togli' | 'tieni', r: mm, sfera, vincola, voce } */
export function correggiSeg(opz, suCambio) {
  fineCorrezione(); if (!motore || !segE) return false;
  corr = { opz: { modo: 'pennello', r: 5, sfera: true, vincola: false, voce: +Object.keys(segE.voci)[0], ...opz }, suCambio, tele: [], asc: [], cursore: null, tratto: null };
  for (const id of [VP.assiale, VP.coronale, VP.sagittale]) {
    const vp = motore.getViewport(id), el = vp.element, t = document.createElement('canvas'); t.className = 'corr-tela'; t.dataset.vp = id;
    Object.assign(t.style, { position: 'absolute', inset: '0', width: '100%', height: '100%', zIndex: 6, cursor: 'crosshair', touchAction: 'none' });
    el.appendChild(t); corr.tele.push(t);
    const mondo = (e) => { const r = el.getBoundingClientRect(); return vp.canvasToWorld([e.clientX - r.left, e.clientY - r.top]); };
    const nostro = (e) => e.button === 0 && !e.shiftKey && !e.ctrlKey && !e.metaKey;
    // il tasto sinistro è del pennello; destro, rotellina e Maiusc restano di finestra, scorrimento, zoom e spostamento
    const ferma = (e) => { if (e.type === 'touchstart' ? e.touches.length === 1 : nostro(e)) e.stopPropagation(); };
    const giu = (e) => { if (!nostro(e) || !e.isPrimary) return; e.stopPropagation(); e.preventDefault(); const w = mondo(e); corr.cursore = { id, w };
      const { modo } = corr.opz; if (modo === 'togli' || modo === 'tieni') { clicPezzo(w, modo); return; }
      try { t.setPointerCapture(e.pointerId); } catch {}
      corr.tratto = { id, ultimo: indiceR(segE.R, w), diff: new Map(), gomma: (modo === 'gomma') !== e.altKey }; passa(w); };
    const passa = (w) => { const T = corr.tratto, R = segE.R, q = indiceR(R, w), o = corr.opz, nv = vp.getCamera().viewPlaneNormal, n = [0, 1, 2].map((a) => punto(nv, VOL.assi[a])), [lo, hi] = segE.intervallo || [];
      const k = trattoGriglia(segE.lab, R, T.ultimo, q, o.r, { valore: T.gomma ? 0 : o.voce, diff: T.diff, piano: o.sfera ? null : { n, meta: Math.max(0.5, [0, 1, 2].reduce((s, a) => s + Math.abs(n[a]) * R.sp[a], 0) / 2) },
        ammesso: o.vincola && segE.intervallo ? (p) => R.r[p] >= lo && R.r[p] <= hi : null });
      T.ultimo = q; if (k.size) aggiornaStrati(k); };
    const muovi = (e) => { const w = mondo(e); corr.cursore = { id, w, alt: e.altKey }; if (corr.tratto?.id === id) { e.stopPropagation(); passa(w); } disegnaCursoreCorr(); };
    const su = () => { const T = corr?.tratto; if (!T) return; corr.tratto = null; registra(T.diff); };
    const via = () => { if (corr && !corr.tratto) { corr.cursore = null; disegnaCursoreCorr(); } };
    for (const [n, f] of [['pointerdown', giu], ['pointermove', muovi], ['pointerup', su], ['pointercancel', su], ['pointerleave', via], ['mousedown', ferma], ['touchstart', ferma]]) t.addEventListener(n, f);
  }
  return true;
}
function disegnaCursoreCorr() {
  if (!corr) return;
  for (const t of corr.tele) {
    const r = t.getBoundingClientRect(); if (t.width !== Math.round(r.width) || t.height !== Math.round(r.height)) { t.width = Math.round(r.width); t.height = Math.round(r.height); }
    const x = t.getContext('2d'); x.clearRect(0, 0, t.width, t.height); const c = corr.cursore; if (!c || c.id !== t.dataset.vp || !['pennello', 'gomma'].includes(corr.opz.modo)) continue;
    const vp = motore.getViewport(c.id), su = vp.getCamera().viewUp, a = vp.worldToCanvas(c.w), b = vp.worldToCanvas([0, 1, 2].map((q) => c.w[q] + su[q] * corr.opz.r)), gomma = corr.tratto ? corr.tratto.gomma : (corr.opz.modo === 'gomma') !== !!c.alt;
    x.strokeStyle = gomma ? '#7fd3ff' : '#ff9a5a'; x.lineWidth = 1.5; x.setLineDash(gomma ? [4, 3] : []); x.beginPath(); x.arc(a[0], a[1], Math.max(2, Math.hypot(a[0] - b[0], a[1] - b[1])), 0, 7); x.stroke();
  }
}
function clicPezzo(w, modo) {
  const { R, lab } = segE, p = accesoVicino(lab, R, indiceR(R, w), 4); if (p < 0) { corr.suCambio?.({ vuoto: true }); return; }
  const l = pezzo(lab, R, p, { stacca: modo === 'togli' ? 3 : 0 }), diff = new Map();
  if (modo === 'togli') { for (const q of l) { diff.set(q, lab[q]); lab[q] = 0; } }
  else { const v = lab[p], t = new Uint8Array(lab.length); for (const q of l) t[q] = 1; for (let q = 0; q < lab.length; q++) if (lab[q] === v && !t[q]) { diff.set(q, v); lab[q] = 0; } }
  aggiornaStrati(stratiDi(diff)); registra(diff);
}
export function fineCorrezione() { if (!corr) return; for (const t of corr.tele) t.remove(); corr = null; }
/** il 3D rifatto con la segmentazione corretta */
export async function aggiorna3dCorretto() {
  if (!segE || !motore) return; const { R, lab, voci, scala, preset } = segE;
  if (scala === 1000) await vr3dVasi(lab, R, preset);
  else if (preset === 'solido') await vr3dEtichette(lab, { ...R, passoSeg: segE.passoSeg || Math.max(...R.sp) }, Object.fromEntries(Object.entries(voci).map(([k, v]) => [k, v[1]])));
  else { const m = new Uint8Array(lab.length); for (let p = 0; p < m.length; p++) m[p] = lab[p] ? 1 : 0; await vr3dVasi(m, R, preset); }
}
let nLutIA = 0;
// etichette IA riportate sulla griglia ridotta del volume aperto (vicino più prossimo)
function etichetteSuR(geo, lab, R) {
  const { W, H, N } = R, n = W * H * N, [LW, LH, LN] = geo.dim, out = new Uint8Array(n), A = geo.assi, o = geo.origine, sp = geo.sp;
  const proietta = (w) => [0, 1, 2].map((a) => ((w[0] - o[0]) * A[a][0] + (w[1] - o[1]) * A[a][1] + (w[2] - o[2]) * A[a][2]) / sp[a]);
  const p0 = proietta(aMondo(R, 0, 0, 0)), pi = proietta(aMondo(R, 1, 0, 0)).map((v, a) => v - p0[a]), pj = proietta(aMondo(R, 0, 1, 0)).map((v, a) => v - p0[a]), pk = proietta(aMondo(R, 0, 0, 1)).map((v, a) => v - p0[a]);
  for (let k = 0; k < N; k++) for (let j = 0; j < H; j++) {
    let x = p0[0] + pj[0] * j + pk[0] * k, y = p0[1] + pj[1] * j + pk[1] * k, z = p0[2] + pj[2] * j + pk[2] * k;
    for (let i = 0; i < W; i++, x += pi[0], y += pi[1], z += pi[2]) {
      const li = Math.round(x), lj = Math.round(y), lk = Math.round(z);
      if (li < 0 || lj < 0 || lk < 0 || li >= LW || lj >= LH || lk >= LN) continue;
      out[(k * H + j) * W + i] = lab[(lk * LH + lj) * LW + li];
    }
  }
  return out;
}
// Misure «opportunistiche» della TC (stime didattiche, da verificare):
// · densità di L1: spongiosa del soma (etichetta erosa di 2 voxel, mediana HU); ≤ 100 HU sospetta osteoporosi,
//   101-159 incerta, ≥ 160 normale (Pickhardt 2013);
// · muscoli a L3: area di psoas e paravertebrali nello strato centrale di L3 (il modello veloce non segmenta
//   i muscoli della parete addominale: niente SMI completo) e densità media (miosteatosi se bassa);
// · enfisema: percentuale di polmone sotto −950 HU, per lobo;
// · calcio coronarico (Agatston) solo senza mdc: calcificazioni ≥ 130 HU nel cuore (esclusa l'aorta),
//   area × peso del picco (1-4), normalizzata a strati di 3 mm.
function misureOpportunistiche(R, L, id) {
  const { W, H, N, r } = R, WH = W * H, n = WH * N, out = {}, a2 = R.sp[0] * R.sp[1];
  const voxel = (k) => { const v = []; if (!k) return v; for (let p = 0; p < n; p++) if (L[p] === k) v.push(p); return v; };
  const mediana = (a) => { if (!a.length) return null; const b = Float32Array.from(a).sort(); return b[b.length >> 1]; };
  // L1
  const kL1 = id.vertebrae_L1;
  if (kL1) { const m = new Uint8Array(n); for (let p = 0; p < n; p++) if (L[p] === kL1) m[p] = 1;
    const e = erodi(m, W, H, N, 2), v = []; for (let p = 0; p < n; p++) if (e[p]) v.push(r[p]);
    const hu = mediana(v); if (hu != null && v.length > 40) out.L1 = { hu: Math.round(hu) }; }
  // L3: strato centrale
  const kL3 = id.vertebrae_L3;
  if (kL3) { let k0 = N, k1 = -1; for (let p = 0; p < n; p++) if (L[p] === kL3) { const z = (p / WH) | 0; if (z < k0) k0 = z; if (z > k1) k1 = z; }
    if (k1 >= 0) { const k = (k0 + k1) >> 1, o = k * WH, mus = ['iliopsoas_left', 'iliopsoas_right', 'autochthon_left', 'autochthon_right'].map((x) => id[x]).filter(Boolean);
      let ps = 0, pv = 0, sh = 0, c = 0; const kps = new Set([id.iliopsoas_left, id.iliopsoas_right]);
      for (let q = 0; q < WH; q++) { const l = L[o + q]; if (!mus.includes(l)) continue; const hu = r[o + q]; if (hu < -29 || hu > 150) continue; if (kps.has(l)) ps++; else pv++;
        // densità solo all'interno del muscolo (i voxel di bordo, mediati con il grasso, la abbassano)
        if (L[o + q - 1] === l && L[o + q + 1] === l && L[o + q - W] === l && L[o + q + W] === l) { sh += hu; c++; } }
      if (ps + pv) out.L3 = { psoas: ps * a2 / 100, paravertebrali: pv * a2 / 100, hu: c ? Math.round(sh / c) : null }; } }
  // enfisema per lobo
  const lobi = [['lung_upper_lobe_right', 'superiore dx'], ['lung_middle_lobe_right', 'medio'], ['lung_lower_lobe_right', 'inferiore dx'], ['lung_upper_lobe_left', 'superiore sn'], ['lung_lower_lobe_left', 'inferiore sn']];
  const enf = []; let tot = 0, bassi = 0;
  for (const [nome, t] of lobi) { const k = id[nome]; if (!k) continue; let c = 0, b = 0; for (let p = 0; p < n; p++) if (L[p] === k) { c++; if (r[p] < -950) b++; }
    if (c > 200) { enf.push({ lobo: t, perc: Math.round(1000 * b / c) / 10 }); tot += c; bassi += b; } }
  if (enf.length) out.enfisema = { lobi: enf, totale: Math.round(1000 * bassi / tot) / 10 };
  // Agatston (solo senza mdc: sangue nel cuore < 100 HU), sulla piena risoluzione
  const kc = id.heart;
  if (kc) {
    // mdc: si guarda il sangue nell'aorta (il «cuore» del modello comprende il miocardio e il grasso epicardico)
    const ka0 = id.aorta, vc = []; if (ka0) { const ma = new Uint8Array(n); for (let p = 0; p < n; p++) if (L[p] === ka0) ma[p] = 1; const e = erodi(ma, W, H, N, 1); for (let p = 0; p < n; p++) if (e[p]) vc.push(r[p]); }
    if (!vc.length) for (let p = 0; p < n; p += 3) if (L[p] === kc) vc.push(r[p]);
    const sangue = mediana(vc);
    if (sangue != null && sangue < 90) {
      const [W0, H0] = VOL.dim, d = VOL.dati, spx = VOL.sp[0] * VOL.sp[1], f = R.f, ka = id.aorta;
      const vis = new Uint8Array(W0 * H0), coda = new Int32Array(W0 * H0); let score = 0, lesioni = 0;
      for (let k = 0; k < N; k++) {
        // solo il riquadro del cuore in questo strato
        let x0 = W, x1 = -1, y0 = H, y1 = -1; for (let q = 0; q < WH; q++) if (L[k * WH + q] === kc) { const x = q % W, y = (q / W) | 0; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
        if (x1 < 0) continue;
        vis.fill(0); const o0 = k * W0 * H0;
        const cuore = (i, j) => L[k * WH + Math.min(H - 1, (j / f) | 0) * W + Math.min(W - 1, (i / f) | 0)] === kc;
        for (let j = y0 * f; j <= Math.min(H0 - 1, y1 * f + f); j++) for (let i = x0 * f; i <= Math.min(W0 - 1, x1 * f + f); i++) { const q = j * W0 + i; if (vis[q] || d[o0 + q] < 130 || !cuore(i, j)) continue;
          let qi = 0, qn = 0, pk = 0; coda[qn++] = q; vis[q] = 1;
          while (qi < qn) { const a = coda[qi++], x = a % W0, y = (a / W0) | 0; pk = Math.max(pk, d[o0 + a]);
            for (const [b, ok] of [[a - 1, x > 0], [a + 1, x < W0 - 1], [a - W0, y > 0], [a + W0, y < H0 - 1]]) if (ok && !vis[b] && d[o0 + b] >= 130 && cuore(b % W0, (b / W0) | 0)) { vis[b] = 1; coda[qn++] = b; } }
          const area = qn * spx; if (area < 1) continue;
          score += area * (pk >= 400 ? 4 : pk >= 300 ? 3 : pk >= 200 ? 2 : 1); lesioni++; } }
      out.agatston = { punteggio: Math.round(score * VOL.sp[2] / 3), lesioni, spessore: VOL.sp[2] };
    } else if (sangue != null) out.agatston = { conMdc: true };
  }
  return out;
}
// ---- vertebre numerate nelle tre viste MPR: etichette (L1, T12…) accanto al soma, solo per le vertebre
// tagliate dal piano mostrato. lista = [{ nome, c: [x,y,z] centro, min: [..], max: [..] }] in coordinate paziente
let vertebre = null, vertAscolto = [];
export function etichetteVertebre(lista) {
  for (const [el, f] of vertAscolto) el.removeEventListener(Enums.Events.IMAGE_RENDERED, f);
  vertAscolto = []; document.querySelectorAll('.vert-strato').forEach((x) => x.remove());
  vertebre = lista && lista.length ? lista : null;
  if (!vertebre || !motore) return;
  for (const id of [VP.assiale, VP.coronale, VP.sagittale]) {
    const vp = motore.getViewport(id); if (!vp) continue;
    const el = vp.element, strato = document.createElement('div'); strato.className = 'vert-strato'; el.appendChild(strato);
    const f = () => {
      const cam = vp.getCamera(), nrm = cam.viewPlaneNormal, fp = cam.focalPoint, html = [];
      const vis = vertebre.map((v) => { const d = (v.c[0] - fp[0]) * nrm[0] + (v.c[1] - fp[1]) * nrm[1] + (v.c[2] - fp[2]) * nrm[2];
        const semi = [0, 1, 2].reduce((t, i) => t + Math.abs(nrm[i]) * (v.max[i] - v.min[i]) / 2, 0); return { v, d, r: Math.abs(d) / Math.max(1, semi) }; }).filter((x) => x.r <= 0.9);
      // piano assiale: una sola vertebra, quella tagliata più vicino al centro
      const scelte = Math.abs(nrm[2]) > 0.8 ? vis.sort((a, b) => a.r - b.r).slice(0, 1) : vis;
      for (const { v, d } of scelte) {
        // punto del soma proiettato sul piano, etichetta poco a lato
        const q = [0, 1, 2].map((i) => v.c[i] - d * nrm[i]), [x, y] = vp.worldToCanvas(q);
        html.push(`<span class="vert-et" style="left:${Math.round(x + 14)}px;top:${Math.round(y - 8)}px">${v.nome}</span>`);
      }
      strato.innerHTML = html.join('');
    };
    el.addEventListener(Enums.Events.IMAGE_RENDERED, f); vertAscolto.push([el, f]); f();
  }
}
/** Misure automatiche dalla segmentazione IA: volumi, lunghezza cranio-caudale, densità media (TC)
 *  dell'interno dell'organo (eroso, senza bordi), diametro massimo dell'aorta. */
export function misureIA({ geo, lab }) {
  if (!motore || !VOL) return null;
  const R = ridotta(), { W, H, N } = R, n = W * H * N, L = etichetteSuR(geo, lab, R), vv = R.sp[0] * R.sp[1] * R.sp[2] / 1000;
  const id = Object.fromEntries(Object.entries(geo.etichette).map(([k, v]) => [v, +k]));
  const organo = (nome) => {
    const k = id[nome]; if (!k) return null;
    const m = new Uint8Array(n); let c = 0, k0 = N, k1 = -1;
    for (let p = 0; p < n; p++) if (L[p] === k) { m[p] = 1; c++; const z = (p / (W * H)) | 0; if (z < k0) k0 = z; if (z > k1) k1 = z; }
    if (!c) return null;
    const bordo = k0 === 0 || k1 === N - 1;   // tagliato dal campo di vista
    let hu = null;
    if (VOL.unita === 'HU') { const e = erodi(m, W, H, N, 2), v = []; for (let p = 0; p < n; p++) if (e[p]) v.push(R.r[p]); v.sort((a, b) => a - b); if (v.length > 30) hu = v[v.length >> 1]; }
    return { m, volume: c * vv, lunghezza: (k1 - k0 + 1) * R.sp[2] / 10, hu, bordo };
  };
  const out = {};
  for (const [chiave, nome] of [['fegato', 'liver'], ['milza', 'spleen'], ['reneDx', 'kidney_right'], ['reneSn', 'kidney_left'], ['prostata', 'prostate'], ['pancreas', 'pancreas']]) {
    const o = organo(nome); if (o) { const { m, ...r } = o; out[chiave] = r; }
  }
  if (VOL.unita === 'HU') Object.assign(out, misureOpportunistiche(R, L, id));
  const ao = organo('aorta');
  if (ao) {
    // aorta toracica e addominale separate allo iato aortico (margine superiore di T12); senza T12, tutta insieme
    const WH = W * H, zk = (k) => aMondo(R, 0, 0, k)[2], pos = (k) => Math.round(punto(aMondo(R, 0, 0, k), VOL.assi[2]) * 10) / 10;
    let zT12 = null; const k12 = id.vertebrae_T12;
    if (k12) for (let k = 0; k < N; k++) { let c = 0; for (let q = 0; q < WH; q++) if (L[k * WH + q] === k12) { c = 1; break; } if (c) { const z = zk(k); if (zT12 == null || z > zT12) zT12 = z; } }
    const parte = (addome) => { const m = new Uint8Array(n); for (let k = 0; k < N; k++) { const sotto = zT12 != null && zk(k) <= zT12; if (zT12 != null && sotto !== addome) continue; for (let q = 0; q < WH; q++) m[k * WH + q] = ao.m[k * WH + q]; } return diametroMassimo(m, R); };
    out.aorta = { volume: ao.volume, bordo: ao.bordo };
    if (zT12 != null) {
      const a = parte(true), t = parte(false);
      if (a.dmax) out.aorta.addominale = { diametro: Math.round(a.dmax), posizione: pos(a.kmax) };
      if (t.dmax) out.aorta.toracica = { diametro: Math.round(t.dmax), posizione: pos(t.kmax) };
    } else { const d = diametroMassimo(ao.m, R); if (d.dmax) out.aorta.tutta = { diametro: Math.round(d.dmax), posizione: pos(d.kmax) }; }
  }
  return out;
}

/** volume aperto nell'MPR (dopo l'eventuale anteprima), per i calcoli con IA su questo computer: niente seconda copia delle immagini */
export async function volumeAperto() { await attendiPieno(); return VOL ? { W: VOL.dim[0], H: VOL.dim[1], N: VOL.dim[2], dati: VOL.dati, sp: VOL.sp, origine: VOL.origine, assi: VOL.assi, unita: VOL.unita } : null; }
/** Segmentazione con IA già calcolata (TotalSegmentator, sul Mac): geo = geometria delle etichette
 *  (mondo LPS, metà risoluzione), lab = Uint8Array (strato, riga, colonna), scelte = { etichetta: [r, g, b] }.
 *  Le etichette si riportano sulla griglia ridotta del volume aperto (vicino più prossimo). */
export async function segmentaIA({ geo, lab, scelte, preset = 'solido' }) {
  await attendiPieno();
  if (!motore || !VOL) return { ok: false };
  fineCorrezione(); segE = null;
  const R = ridottaC(), { W, H, N } = R, n = W * H * N, [LW, LH, LN] = geo.dim, out = new Uint8Array(n), sel = new Uint8Array(256);
  for (const k of Object.keys(scelte)) sel[+k] = 1;
  const A = geo.assi, o = geo.origine, sp = geo.sp;
  // indice nelle etichette = (mondo − origine) · asse / passo: lineare in i, j, k
  const proietta = (w) => [0, 1, 2].map((a) => ((w[0] - o[0]) * A[a][0] + (w[1] - o[1]) * A[a][1] + (w[2] - o[2]) * A[a][2]) / sp[a]);
  const p0 = proietta(aMondo(R, 0, 0, 0)), pi = proietta(aMondo(R, 1, 0, 0)).map((v, a) => v - p0[a]), pj = proietta(aMondo(R, 0, 1, 0)).map((v, a) => v - p0[a]), pk = proietta(aMondo(R, 0, 0, 1)).map((v, a) => v - p0[a]);
  const conta = new Float64Array(256);
  for (let k = 0; k < N; k++) for (let j = 0; j < H; j++) {
    let x = p0[0] + pj[0] * j + pk[0] * k, y = p0[1] + pj[1] * j + pk[1] * k, z = p0[2] + pj[2] * j + pk[2] * k;
    for (let i = 0; i < W; i++, x += pi[0], y += pi[1], z += pi[2]) {
      const li = Math.round(x), lj = Math.round(y), lk = Math.round(z);
      if (li < 0 || lj < 0 || lk < 0 || li >= LW || lj >= LH || lk >= LN) continue;
      const v = lab[(lk * LH + lj) * LW + li];
      if (v && sel[v]) { const p = (k * H + j) * W + i; out[p] = v; conta[v]++; }
    }
  }
  // per il 3D a colori: quota delle strutture scelte negli 8 voxel vicini della segmentazione (trilineare). Con il
  // voxel più vicino, griglie di passo diverso (segmentazione 1,7 mm, volume 1,5 mm) danno onde regolari sulle superfici
  let morbida = null;
  if (preset === 'solido') { morbida = new Float32Array(n);
    for (let k = 0; k < N; k++) for (let j = 0; j < H; j++) {
      let x = p0[0] + pj[0] * j + pk[0] * k, y = p0[1] + pj[1] * j + pk[1] * k, z = p0[2] + pj[2] * j + pk[2] * k;
      for (let i = 0; i < W; i++, x += pi[0], y += pi[1], z += pi[2]) {
        const x0 = Math.floor(x), y0 = Math.floor(y), z0 = Math.floor(z); if (x0 < -1 || y0 < -1 || z0 < -1 || x0 >= LW || y0 >= LH || z0 >= LN) continue;
        const fx = x - x0, fy = y - y0, fz = z - z0; let s = 0;
        for (let c = 0; c < 8; c++) { const xi = x0 + (c & 1), yi = y0 + ((c >> 1) & 1), zi = z0 + (c >> 2);
          if (xi < 0 || yi < 0 || zi < 0 || xi >= LW || yi >= LH || zi >= LN) continue; const v = lab[(zi * LH + yi) * LW + xi]; if (!v || !sel[v]) continue;
          s += (c & 1 ? fx : 1 - fx) * ((c >> 1) & 1 ? fy : 1 - fy) * (c >> 2 ? fz : 1 - fz); }
        morbida[(k * H + j) * W + i] = s;
      }
    } }
  let nv = 0; for (let v = 1; v < 256; v++) nv += conta[v];
  if (!nv) return { ok: false, motivo: 'struttura non presente in questo volume' };
  const vv = R.sp[0] * R.sp[1] * R.sp[2] / 1000, volumi = {};
  for (let v = 1; v < 256; v++) if (conta[v]) volumi[v] = conta[v] * vv;
  const dati = new Int16Array(n); for (let p = 0; p < n; p++) dati[p] = out[p] * 8;   // etichetta × 8 su 0-1000, come le altre segmentazioni
  const colori = {}; for (const [k, c] of Object.entries(scelte)) if (conta[+k]) colori[k] = c.map((x) => x / 255);
  await mettiSeg({ dati, geom: { dim: [W, H, N], sp: R.sp, origine: VOL.origine, assi: VOL.assi }, colori });
  const m = new Uint8Array(n); for (let p = 0; p < n; p++) m[p] = out[p] ? 1 : 0;
  segInfo = { tipo: 'ia', volume: nv * vv, volumi, vr: true };
  if (preset === 'solido') {
    // passo reale della segmentazione: quello del modello se più grosso della griglia (TotalSegmentator veloce: 3 o 6 mm)
    const mm = Number((/(\d+(?:[.,]\d+)?)\s*mm/.exec(geo.modello || '')?.[1] || '0').replace(',', '.'));
    await vr3dEtichette(out, { ...R, morbida, passoSeg: Math.max(mm || 0, ...geo.sp) }, scelte);
  } else await vr3dVasi(m, R, preset);
  const nomi = Object.fromEntries(Object.keys(colori).map((k) => [k, geo.etichette[k] || geo.etichette_x?.[k] || k]));
  nuovaSegE({ R, lab: out, tipo: 'ia', scala: 8, preset, intervallo: null, nomi, passoSeg: Math.max(...geo.sp), voci: Object.fromEntries(Object.keys(colori).map((k) => [k, [nomi[k], scelte[k]]])) });
  const ao = aortaDi(); if (ao) { const { dmax, kmax } = diametroMassimo(ao, R); Object.assign(segInfo, datiDiametro(dmax, kmax, R)); }
  return { ok: true, ...segInfo };
}
async function mettiSeg(s) {
  const mpr = [VP.assiale, VP.coronale, VP.sagittale];
  const voi = Object.fromEntries(mpr.map((id) => [id, motore.getViewport(id).getProperties().voiRange]));
  const camere = Object.fromEntries(mpr.map((id) => [id, motore.getViewport(id).getCamera()]));
  const vecchio = idSeg;
  let nomeLut = null;
  if (s) {
    const v = volumeDaDati('quizSeg', s.dati, s.geom); idSeg = v.volumeId;
    if (s.colori) {          // etichette (IA): un colore per struttura, valore = numero dell'etichetta
      nomeLut = 'quiz-ia-' + (++nLutIA);
      const pt = [0, 0, 0, 0]; for (const [v, c] of Object.entries(s.colori)) pt.push((+v * 8 - 3) / 1000, ...c, (+v * 8 + 3) / 1000, ...c); pt.push(1, 0, 0, 0);   // con 0 e 1: setMappingRange riscala tra il primo e l'ultimo punto   // punti normalizzati sull'intervallo 0-255
      csUtils.colormap.registerColormap({ Name: nomeLut, name: nomeLut, ColorSpace: 'RGB', RGBPoints: pt });
    } else {
      nomeLut = 'quiz-seg-' + s.colore.join('-');
      if (!csUtils.colormap.getColormap(nomeLut)) csUtils.colormap.registerColormap({ Name: nomeLut, name: nomeLut, ColorSpace: 'RGB', RGBPoints: [0, ...s.colore, 1, ...s.colore] });
    }
  } else idSeg = null;
  await setVolumesForViewports(motore, [{ volumeId: idVolume }, ...(idPet ? [{ volumeId: idPet }] : []), ...(idSeg ? [{ volumeId: idSeg }] : [])], mpr);
  try { if (vecchio) cache.removeVolumeLoadObject(vecchio); } catch {}
  for (const id of mpr) {
    const vp = motore.getViewport(id);
    if (voi[id]) vp.setProperties({ voiRange: voi[id] }, idVolume);
    vp.setCamera(camere[id]);
    if (idSeg) {
      vp.setProperties(s.colori
        ? { colormap: { name: nomeLut, opacity: 0.45, opacityMapping: [{ value: -1, opacity: 0 }, { value: 4, opacity: 0 }, { value: 5, opacity: 1 }, { value: 1001, opacity: 1 }] }, voiRange: { lower: 0, upper: 1000 } }
        : { colormap: { name: nomeLut, opacity: 0.4, opacityMapping: [{ value: -1, opacity: 0 }, { value: 400, opacity: 0 }, { value: 600, opacity: 1 }, { value: 1001, opacity: 1 }] }, voiRange: { lower: 0, upper: 1000 } }, idSeg);
      const att = vp.getActors().find((a) => a.referencedId === idSeg);
      // etichette: niente interpolazione, altrimenti tra 0 e l'etichetta 2 si disegna un bordo del colore della 1
      if (s.colori) try { att?.actor.getProperty().setInterpolationTypeToNearest(); } catch {}
      try { att?.actor.getProperty().setScalarOpacityUnitDistance(0, Math.max(0.01, vp.getSlabThickness?.() || 0.05)); } catch {}
    }
  }
  if (idPet && aspettoPet) aspettoFusione(aspettoPet); else motore.render();
}


// ---- vasi: estrazione automatica (angio-TC e angio-RM) sulla griglia ridotta
// TC: voxel con mdc (soglia dal 60% della densità dell'aorta) nel corpo, tolto l'osso e i frammenti che
// lo toccano; restano le componenti di almeno 0,3 cm³.
// RM: il 1,5% più intenso del volume (il sangue nelle sequenze angiografiche è la struttura più chiara).
let vasiR = null;   // { m, R } maschera dei vasi, per l'analisi del vaso
// densità del sangue opacizzato: aorta (o altri grossi vasi) cercata negli strati centrali come oggetto
// rotondo e omogeneo (la vertebra è rotonda ma disomogenea: corticale e spongiosa)
function densitaVasi(R, corpo) {
  // soglia alta prima (fase arteriosa: l'aorta si stacca dalle strutture vicine), poi più bassa
  for (const soglia of [260, 150]) { const d = densitaVasiA(R, corpo, soglia); if (d) return d; }
  const c = densitaVasiCollo(R, corpo); R.collo = !!c; return c;
}
// soglia dei semi dell'osso: nel collo più vicina al sangue (la corticale delle vertebre cervicali è sottile e meno densa)
const semeOssoDa = (R, dv, f) => Math.max(450, Math.round(R.collo ? dv * 1.2 + 40 : dv * f + 60));
// 28/12: angio-TC di collo ed encefalo: l'aorta manca o è solo negli strati più bassi, e senza la densità del sangue le carotidi
// oltre 450 HU finivano nell'osso. Si cercano sezioni piccole (12-150 mm²), rotonde, omogenee e circondate da tessuti molli (il midollo
// osseo è chiuso nella corticale), in almeno un quarto degli strati esaminati: mediana delle loro densità al centro.
function densitaVasiCollo(R, corpo) {
  const { r, W, H, N } = R, WH = W * H, a2 = R.sp[0] * R.sp[1], lab = new Int32Array(WH), coda = new Int32Array(WH), valori = [];
  let strati = 0, con = 0;
  for (let k = 0; k < N; k += Math.max(1, Math.floor(N / 60))) {
    lab.fill(0); const o = k * WH; let L = 0, trovati = 0; strati++;
    for (let q0 = 0; q0 < WH; q0++) {
      if (lab[q0] || !corpo[o + q0] || r[o + q0] < 180) continue;
      L++; let qi = 0, qn = 0, x0 = W, x1 = 0, y0 = H, y1 = 0; coda[qn++] = q0; lab[q0] = L;
      while (qi < qn) { const q = coda[qi++], x = q % W, y = (q / W) | 0;
        if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y;
        for (const [b, ok] of [[q - 1, x > 0], [q + 1, x < W - 1], [q - W, y > 0], [q + W, y < H - 1]]) if (ok && !lab[b] && corpo[o + b] && r[o + b] >= 180) { lab[b] = L; coda[qn++] = b; } }
      const area = qn * a2, bw = x1 - x0 + 1, bh = y1 - y0 + 1, asp = bw / bh;
      if (area < 12 || area > 150 || qn / (Math.PI / 4 * bw * bh) < 0.7 || asp < 0.55 || asp > 1.8) continue;
      // centro del vaso: la metà più densa dei voxel (il bordo è volume parziale); un dente o un frammento d'osso è disomogeneo
      const v = []; for (let t = 0; t < qn; t++) v.push(r[o + coda[t]]); v.sort((a, b) => b - a); v.length = Math.max(2, v.length >> 1);
      const m = v.reduce((a, b) => a + b, 0) / v.length, sd = Math.sqrt(v.reduce((a, b) => a + (b - m) * (b - m), 0) / v.length);
      if (m < 200 || m > 900 || sd / m > 0.15) continue;
      // anello a 2 voxel dal riquadro: tessuti molli o grasso, non osso
      let an = 0, duri = 0; for (let y = Math.max(0, y0 - 2); y <= Math.min(H - 1, y1 + 2); y++) for (let x = Math.max(0, x0 - 2); x <= Math.min(W - 1, x1 + 2); x++) {
        if (x > x0 - 2 && x < x1 + 2 && y > y0 - 2 && y < y1 + 2) continue; an++; if (r[o + y * W + x] >= 180) duri++; }
      if (an && duri / an > 0.2) continue;
      valori.push(m); trovati++;
    }
    if (trovati) con++;
  }
  if (valori.length < 8 || con < strati * 0.25) return null;
  valori.sort((a, b) => a - b); return valori[valori.length >> 1];
}
function densitaVasiA(R, corpo, soglia) {
  const { r, W, H, N } = R, WH = W * H, a2 = R.sp[0] * R.sp[1], medie = [], lab = new Int32Array(WH), coda = new Int32Array(WH);
  for (let k = Math.floor(N * 0.15); k < N * 0.85; k += Math.max(1, Math.floor(N / 40))) {
    lab.fill(0); const o = k * WH; let L = 0;
    for (let q0 = 0; q0 < WH; q0++) {
      if (lab[q0] || !corpo[o + q0] || r[o + q0] < soglia) continue;
      L++; let qi = 0, qn = 0, s1 = 0, s2 = 0, x0 = W, x1 = 0, y0 = H, y1 = 0; coda[qn++] = q0; lab[q0] = L;
      while (qi < qn) { const q = coda[qi++], x = q % W, y = (q / W) | 0, v = r[o + q]; s1 += v; s2 += v * v;
        if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y;
        for (const [b, ok] of [[q - 1, x > 0], [q + 1, x < W - 1], [q - W, y > 0], [q + W, y < H - 1]]) if (ok && !lab[b] && corpo[o + b] && r[o + b] >= soglia) { lab[b] = L; coda[qn++] = b; } }
      const area = qn * a2, bw = x1 - x0 + 1, bh = y1 - y0 + 1, riemp = qn / (Math.PI / 4 * bw * bh), asp = bw / bh;
      if (area < 150 || area > 1500 || riemp < 0.75 || asp < 0.6 || asp > 1.6) continue;
      const m = s1 / qn, sd = Math.sqrt(Math.max(0, s2 / qn - m * m));
      if (sd / m < 0.2 && m < 700) medie.push(m);
    }
  }
  // l'aorta è il vaso più denso (in fase arteriosa molto più della cava e della porta): 85° percentile
  medie.sort((a, b) => a - b);
  return medie.length >= 3 ? medie[Math.floor(medie.length * 0.85)] : null;
}
// dvNota: densità del sangue misurata nell'aorta seguita (tronco senza etichette); in fase venosa la soglia scende sotto 140 HU
function vasi(R, corpo, conCalcio = OPZ_VASI.calcio, dvNota = null) {
  const { r, W, H, N } = R, n = W * H * N, ct = VOL.unita === 'HU', vv = R.sp[0] * R.sp[1] * R.sp[2];
  let lo, semeOsso = 450, dv = null, calc = null;
  if (ct) { if (dvNota) R.collo = false; dv = dvNota || densitaVasi(R, corpo); lo = dvNota ? Math.max(110, dv * 0.6, Math.min(165, dv * 0.82)) : dv ? Math.max(140, dv * (R.collo ? 0.5 : 0.6)) : 160; if (dv) semeOsso = semeOssoDa(R, dv, 1.4); }
  else { const c = []; let mx = 0; for (let p = 0; p < n; p += 13) if (r[p] > mx) mx = r[p];
    for (let p = 0; p < n; p += 13) if (r[p] > mx * 0.03) c.push(r[p]); c.sort((a, b) => a - b); lo = c[Math.floor(c.length * 0.985)] || mx / 2; }
  const cand = new Uint8Array(n); for (let p = 0; p < n; p++) cand[p] = (ct ? corpo[p] : 1) && r[p] >= lo ? 1 : 0;
  let libero = cand, osso = null, cranio = null;   // cranio: dentro la teca, tolto l'osso (solo collo ed encefalo)
  if (ct) {
    // osso: corticale (più densa del sangue opacizzato) cresciuta per 5 voxel nella spongiosa (≥ 170 HU),
    // poi i buchi riempiti strato per strato e un voxel di margine
    let o = new Uint8Array(n); for (let p = 0; p < n; p++) o[p] = R.rmax[p] >= semeOsso ? 1 : 0;
    // 28/12, collo: con i filtri nitidi il rumore porta singoli voxel del vaso sopra la soglia: il seme deve essere denso anche nella
    // media e non un frammento isolato (meno di 30 mm³)
    if (R.collo) {
      for (let p = 0; p < n; p++) if (o[p] && r[p] < dv * 1.15) o[p] = 0;
      const S = componenti3d(o, W, H, N), via = new Uint8Array(S.comp.length + 1), mx = new Float64Array(S.comp.length + 1);
      for (let p = 0; p < n; p++) if (S.lab[p] && r[p] > mx[S.lab[p]]) mx[S.lab[p]] = r[p];
      // un pezzo che fino a 0,6 cm³ che non supera mai 1,5 volte il sangue è il centro di un vaso con il bolo più denso, non corticale
      for (const c of S.comp) if (c.n * vv < 30 || (c.n * vv < 600 && mx[c.L] < dv * 1.5)) via[c.L] = 1;
      for (let p = 0; p < n; p++) if (via[S.lab[p]]) o[p] = 0;
    }
    // le calcificazioni dei vasi non sono osso: prima facevano da seme e si portavano via un pezzo di vaso
    // prima passata senza la regola: i vasi sicuri, il cui lume fa da riferimento
    calc = conCalcio && dv >= 250 ? calcificazioniR(R, o, dv, semeOsso, vasi(R, corpo, false, dvNota).m) : null;
    if (calc) for (let p = 0; p < n; p++) if (calc[p]) o[p] = 0;
    const spong = new Uint8Array(n); for (let p = 0; p < n; p++) spong[p] = r[p] >= 170 && (!R.collo || r[p] < dv * 0.8 || r[p] >= semeOsso) ? 1 : 0;   // collo: l'osso non cresce nel sangue arterioso
    o = dilataIn(o, spong, W, H, N, R.collo ? 3 : 5);
    // il cranio è un anello chiuso: riempirlo tutto toglieva anche i vasi intracranici. Nel collo solo cavità fino a 6 cm²
    if (R.collo) { cranio = riempiBuchi(o.slice(), W, H, N); o = riempiPiccoli(o, W, H, N, 600 / (R.sp[0] * R.sp[1])); for (let p = 0; p < n; p++) if (o[p]) cranio[p] = 0; }
    else o = riempiBuchi(o, W, H, N);
    osso = dilataIn(o, cand, W, H, N, 1);
    libero = new Uint8Array(n); for (let p = 0; p < n; p++) libero[p] = cand[p] && !osso[p] ? 1 : 0;
  }
  // classificazione per componenti, dopo un'erosione che stacca i vasi dall'osso che toccano
  // (aorta davanti alla vertebra): restano le parti che toccano poco l'osso, sono omogenee e non troppo piccole
  const tocca = (p) => { const i = p % W, j = ((p / W) | 0) % H; return osso && ((i > 0 && osso[p - 1]) || (i < W - 1 && osso[p + 1]) || (j > 0 && osso[p - W]) || (j < H - 1 && osso[p + W]) || (p >= W * H && osso[p - W * H]) || (p + W * H < n && osso[p + W * H])); };
  const classifica = (maschera, minimo) => {
    const { lab, comp } = componenti3d(maschera, W, H, N), vic = new Float64Array(comp.length + 1), s1 = new Float64Array(comp.length + 1), s2 = new Float64Array(comp.length + 1);
    for (let p = 0; p < n; p++) { const L = lab[p]; if (!L) continue; s1[L] += r[p]; s2[L] += r[p] * r[p]; if (tocca(p)) vic[L]++; }
    const ok = new Uint8Array(comp.length + 1);
    for (const c of comp) { const m = s1[c.L] / c.n, cv = Math.sqrt(Math.max(0, s2[c.L] / c.n - m * m)) / m;
      ok[c.L] = c.n * vv >= minimo && vic[c.L] / c.n < 0.15 && (!ct || cv < 0.45) ? 1 : 0; }
    return { lab, ok };
  };
  const er = erodi(libero, W, H, N, 1), A = classifica(er, 200);
  let m = new Uint8Array(n); for (let p = 0; p < n; p++) if (A.ok[A.lab[p]]) m[p] = 1;
  m = dilataIn(m, libero, W, H, N, 2);
  // vasi sottili (spariti con l'erosione): componenti senza parte erosa, prese se non stanno sull'osso
  const B = classifica(libero, 50), conErosa = new Uint8Array(B.ok.length);
  for (let p = 0; p < n; p++) if (er[p] && B.lab[p]) conErosa[B.lab[p]] = 1;
  let tot = 0; for (let p = 0; p < n; p++) { const L = B.lab[p]; if (L && !conErosa[L] && B.ok[L]) m[p] = 1; tot += m[p]; }
  // frammenti di coste e cartilagini calcifiche (corticale sottile, meno densa della soglia dell'osso):
  // pezzi piccoli che stanno per buona parte a ridosso dell'osso riconosciuto
  let ncomp = 0;
  if (osso) {
    const vicino = dilataIn(osso, new Uint8Array(n).fill(1), W, H, N, 3), { lab: L2, comp: C2 } = componenti3d(m, W, H, N), nv = new Float64Array(C2.length + 1);
    for (let p = 0; p < n; p++) if (L2[p] && vicino[p]) nv[L2[p]]++;
    const via = new Uint8Array(C2.length + 1);
    for (const c of C2) { const vol = c.n * vv / 1000; if (vol < 0.3 || (vol < 8 && nv[c.L] / c.n > 0.25)) via[c.L] = 1; else ncomp++; }
    tot = 0; for (let p = 0; p < n; p++) { if (via[L2[p]]) m[p] = 0; tot += m[p]; }
  } else ncomp = A.ok.reduce((a, b) => a + b, 0);
  // 28/12: nel collo la carotide entra nella base del cranio e si fonde con il bordo dell'osso (volume parziale): il componente intero
  // veniva scartato. Si classifica di nuovo senza i 3 voxel attorno all'osso, poi si riallarga dentro i candidati
  if (osso && R.collo) {
    const attorno = dilataIn(osso, new Uint8Array(n).fill(1), W, H, N, 3), lontano = new Uint8Array(n), WH = W * H;
    // dilataIn lavora nel piano: sopra e sotto si guardano due strati (la base del cranio è quasi orizzontale)
    for (let p = 0; p < n; p++) lontano[p] = libero[p] && !attorno[p] && !(osso[p - WH] || osso[p + WH] || osso[p - 2 * WH] || osso[p + 2 * WH]) ? 1 : 0;
    const D = classifica(lontano, 300); for (let p = 0; p < n; p++) if (D.ok[D.lab[p]]) m[p] = 1;
    // vasi piccoli (vertebrali tra un forame e l'altro, arterie cerebrali): pezzi da 25 mm³ lontani dall'osso, dentro il cranio
    // oppure con la densità del sangue arterioso
    const Q = componenti3d(lontano, W, H, N), sq = new Float64Array(Q.comp.length + 1), dq = new Float64Array(Q.comp.length + 1), tieni = new Uint8Array(Q.comp.length + 1);
    for (let p = 0; p < n; p++) { const L = Q.lab[p]; if (L) { sq[L] += r[p]; dq[L] += cranio[p]; } }
    for (const c of Q.comp) if (c.n * vv >= 25 && (dq[c.L] > c.n * 0.5 || sq[c.L] / c.n > dv * 0.72)) tieni[c.L] = 1;
    for (let p = 0; p < n; p++) if (tieni[Q.lab[p]]) m[p] = 1;
    m = dilataIn(m, libero, W, H, N, 2); tot = 0; for (let p = 0; p < n; p++) tot += m[p];
  }
  ultimiVasi = { m, R, dv, semeOsso, calc };
  return { m, soglia: Math.round(lo), componenti: ncomp, tot };
}
// Calcificazioni dei vasi (griglia ridotta): componenti dei semi densi piccole (<= 6 cm³) che per almeno un quarto del
// contorno toccano il lume dei vasi principali (sangue opacizzato, 0,75-1,35 × densità dei vasi, già riconosciuto come vaso da una prima passata senza la regola). Solo con i vasi ben opacizzati (≥ 250 HU):
// in fase venosa il midollo osseo ha la densità del sangue e non si distingue.
let OPZ_VASI = { calcio: true }, ultimiVasi = null;
function calcificazioniR(R, semi, dv, seme, vasiBase) {
  if (!dv || dv < 250) return null;
  const { r, W, H, N } = R, n = W * H * N, WH = W * H, vv = R.sp[0] * R.sp[1] * R.sp[2];
  const { lab, comp } = componenti3d(semi, W, H, N), bordo = new Float64Array(comp.length + 1), sangue = new Float64Array(comp.length + 1);
  const lo = dv * 0.75, hi = Math.min(seme, dv * 1.35);
  // lume dei vasi principali: regioni di sangue opacizzato grandi (il midollo delle coste è piccolo e chiuso nella corticale)
  const bl = new Uint8Array(n); for (let p = 0; p < n; p++) bl[p] = !semi[p] && r[p] >= lo && r[p] < hi ? 1 : 0;
  // lume: regioni di sangue opacizzato di almeno 2 cm³ che per almeno metà stanno nei vasi della prima passata
  // e non racchiuse dall'osso (il midollo di sterno e vertebre tocca la corticale densa per buona parte del contorno)
  const S = componenti3d(erodi(bl, W, H, N, 1), W, H, N), dentro = new Float64Array(S.comp.length + 1), cont = new Float64Array(S.comp.length + 1), contO = new Float64Array(S.comp.length + 1);
  for (let p = 0; p < n; p++) { const L = S.lab[p]; if (!L) continue; if (vasiBase[p]) dentro[L]++;
    const i = p % W, j = ((p / W) | 0) % H, k = (p / WH) | 0;
    for (const [q, ok] of [[p - 1, i > 0], [p + 1, i < W - 1], [p - W, j > 0], [p + W, j < H - 1], [p - WH, k > 0], [p + WH, k < N - 1]])
      if (ok && S.lab[q] !== L) { cont[L]++; if (semi[q]) contO[L]++; } }
  const lume = new Uint8Array(S.comp.length + 1);
  for (const c of S.comp) if (c.n * vv >= 2000 && dentro[c.L] >= c.n * 0.5 && contO[c.L] < cont[c.L] * 0.2) lume[c.L] = 1;
  let lm = new Uint8Array(n); for (let p = 0; p < n; p++) if (lume[S.lab[p]]) lm[p] = 1;
  lm = dilataIn(lm, bl, W, H, N, 2);
  for (let p = 0; p < n; p++) { const L = lab[p]; if (!L) continue; const i = p % W, j = ((p / W) | 0) % H, k = (p / WH) | 0;
    for (const [q, ok] of [[p - 1, i > 0], [p + 1, i < W - 1], [p - W, j > 0], [p + W, j < H - 1], [p - WH, k > 0], [p + WH, k < N - 1]])
      if (ok && !semi[q]) { bordo[L]++; if (lm[q]) sangue[L]++; } }
  const ok = new Uint8Array(comp.length + 1); let tot = 0;
  for (const c of comp) if (c.n * vv <= 6000 && bordo[c.L] && sangue[c.L] / bordo[c.L] >= 0.25) { ok[c.L] = 1; tot += c.n; }
  if (!tot) return null;
  const out = new Uint8Array(n); for (let p = 0; p < n; p++) if (ok[lab[p]]) out[p] = 1;
  return out;
}
// calcificazioni per «togli l'osso» (stessi semi della segmentazione dei vasi), in cache per volume
let cacheCalcio = null;
function calcioPerOsso() {
  if (cacheCalcio?.vol === VOL) return cacheCalcio.c;
  let c = null;
  if (OPZ_VASI.calcio && VOL.unita === 'HU') {
    const R = ridottaC(), dv = densitaVasi(R, corpo3dR().m);
    if (dv) { const seme = semeOssoDa(R, dv, 1.4), n = R.r.length, s0 = new Uint8Array(n);
      for (let p = 0; p < n; p++) s0[p] = R.rmax[p] >= seme ? 1 : 0;
      const m = calcificazioniR(R, s0, dv, seme, vasi(R, corpo3dR().m, false).m); if (m) c = { m, W: R.W, H: R.H, N: R.N }; }
  }
  cacheCalcio = { vol: VOL, c };
  return c;
}
let vasiSalvati = null;
export function _salvaVasi() { vasiSalvati = ultimiVasi ? ultimiVasi.m.slice() : null; return !!vasiSalvati; }
/** confronto con la maschera salvata: voxel aggiunti / tolti e aggiunti lontani (> 3 voxel) dai vasi di prima */
export function _confrontoVasi() {
  if (!vasiSalvati || !ultimiVasi || vasiSalvati.length !== ultimiVasi.m.length) return null;
  const { m, R, semeOsso } = ultimiVasi, { W, H, N } = R, n = W * H * N, vv = R.sp[0] * R.sp[1] * R.sp[2] / 1000;
  const vic = dilataIn(vasiSalvati, new Uint8Array(n).fill(1), W, H, N, 3), lont = new Uint8Array(n);
  let ag = 0, to = 0, nl = 0, densi = 0;
  for (let p = 0; p < n; p++) { if (m[p] && !vasiSalvati[p]) { ag++; if (!vic[p]) { lont[p] = 1; nl++; if (R.rmax[p] >= semeOsso) densi++; } } else if (!m[p] && vasiSalvati[p]) to++; }
  const { comp } = componenti3d(lont, W, H, N), grandi = comp.filter((c) => c.n * vv >= 0.3).sort((a, b) => b.n - a.n).map((c) => Math.round(c.n * vv * 10) / 10 + '@' + Math.round(c.cz));
  const cm = (x) => Math.round(x * vv * 100) / 100;
  return { aggiunti: cm(ag), tolti: cm(to), lontani: cm(nl), lontaniDensi: cm(densi), pezziLontani: grandi.slice(0, 8), prima: cm(vasiSalvati.reduce((a, b) => a + b, 0)), dopo: cm(m.reduce((a, b) => a + b, 0)) };
}
/** dataURL PNG: a sinistra proiezione coronale (x, z), a destra sagittale (y, z) */
export function _mappaConfronto() {
  if (!vasiSalvati || !ultimiVasi) return null;
  const { m, R, dv, semeOsso } = ultimiVasi, { W, H, N } = R, n = W * H * N, WH = W * H;
  const s0 = new Uint8Array(n); for (let p = 0; p < n; p++) s0[p] = R.rmax[p] >= semeOsso ? 1 : 0;
  const cal = ultimiVasi.calc || new Uint8Array(n);
  const vic = dilataIn(vasiSalvati, new Uint8Array(n).fill(1), W, H, N, 3);
  // classe per voxel: 1 prima, 2 aggiunto vicino, 3 aggiunto lontano, 4 calcificazione, 5 tolto (priorità crescente)
  const zs = Math.max(1, R.sp[2] / R.sp[0]), Hz = Math.round(N * zs), cw = W + H + 10;
  const cv = document.createElement('canvas'); cv.width = cw; cv.height = Hz; const g = cv.getContext('2d'), img = g.createImageData(cw, Hz);
  const pc = new Uint8Array(W * N), ps = new Uint8Array(H * N);
  for (let p = 0; p < n; p++) { let c = 0;
    if (vasiSalvati[p] && !m[p]) c = 5; else if (cal[p] && m[p]) c = 4; else if (m[p] && !vasiSalvati[p]) c = vic[p] ? 2 : 3; else if (m[p]) c = 1;
    if (!c) continue; const i = p % W, j = ((p / W) | 0) % H, k = (p / WH) | 0;
    if (c > pc[k * W + i]) pc[k * W + i] = c; if (c > ps[k * H + j]) ps[k * H + j] = c; }
  const col = [[0, 0, 0], [150, 150, 150], [40, 200, 60], [240, 40, 40], [255, 230, 0], [60, 120, 255]];
  const su = VOL.assi?.[2]?.[2] >= 0;
  for (let y = 0; y < Hz; y++) { const k0 = Math.min(N - 1, Math.floor(y / zs)), k = su ? N - 1 - k0 : k0;
    for (let x = 0; x < cw; x++) { let c = 0; if (x < W) c = pc[k * W + x]; else if (x >= W + 10) c = ps[k * H + (x - W - 10)]; const o = (y * cw + x) * 4, cc = col[c];
      img.data[o] = cc[0]; img.data[o + 1] = cc[1]; img.data[o + 2] = cc[2]; img.data[o + 3] = 255; } }
  g.putImageData(img, 0, 0);
  return cv.toDataURL('image/png');
}
export function _fettaConfronto(k) {
  if (!ultimiVasi) return null;
  const { m, R, calc } = ultimiVasi, { r, W, H } = R, WH = W * H, o = k * WH, prima = vasiSalvati || m;
  const cv = document.createElement('canvas'); cv.width = W; cv.height = H; const g = cv.getContext('2d'), img = g.createImageData(W, H);
  for (let q = 0; q < WH; q++) { const p = o + q, v = Math.max(0, Math.min(255, (r[p] + 160) / 400 * 255)); let c = [v, v, v];
    if (calc?.[p] && m[p]) c = [255, 230, 0]; else if (m[p] && !prima[p]) c = [240, 40, 40]; else if (m[p]) c = [v * 0.5, v * 0.5 + 60, v * 0.5 + 120];
    img.data[q * 4] = c[0]; img.data[q * 4 + 1] = c[1]; img.data[q * 4 + 2] = c[2]; img.data[q * 4 + 3] = 255; }
  g.putImageData(img, 0, 0); return cv.toDataURL('image/png');
}
export function _opzioniVasi(o = {}) { Object.assign(OPZ_VASI, o); cacheCalcio = null; return { ...OPZ_VASI }; }
/** Diagnosi: calcificazioni e lume vicino, quanto ne resta nell'ultima maschera dei vasi (griglia ridotta). */
export function _diagnosiCalcio() {
  if (!ultimiVasi?.dv) return null;
  const { m, R, dv, semeOsso } = ultimiVasi, { r, W, H, N } = R, n = W * H * N, WH = W * H, s0 = new Uint8Array(n);
  for (let p = 0; p < n; p++) s0[p] = R.rmax[p] >= semeOsso ? 1 : 0;
  const c = ultimiVasi.calc;
  if (!c) return { dv: Math.round(dv), calcificazioni: 0 };
  const vic = dilataIn(c, new Uint8Array(n).fill(1), W, H, N, 2), vv = R.sp[0] * R.sp[1] * R.sp[2] / 1000;
  let nc = 0, ncm = 0, nl = 0, nlm = 0;
  for (let p = 0; p < n; p++) { if (c[p]) { nc++; if (m[p]) ncm++; }
    else if (vic[p] && r[p] >= dv * 0.75 && r[p] < dv * 1.35) { nl++; if (m[p]) nlm++; } }
  const cm = (x) => Math.round(x * vv * 100) / 100;
  return { dv: Math.round(dv), calcificazioni: cm(nc), calcioNeiVasi: cm(ncm), lumeVicino: cm(nl), lumeVicinoNeiVasi: cm(nlm) };
}
// 3D con i soli vasi: la maschera ridotta riportata alla risoluzione piena (e allargata di un voxel)
async function vr3dVasi(mR, R, preset = null) {
  // fuori dalla struttura: aria per i tessuti, tessuto (0 HU, trasparente nel preset «Aria») per polmoni e gas
  const [W0, H0, N] = VOL.dim, d = VOL.dati, fondo = VOL.unita === 'HU' && preset !== 'CT-Air' ? -1024 : 0, dati = new Int16Array(d.length).fill(fondo);
  if (preset === 'solido') {
    // organo pieno (fegato, reni, vescica, encefalo): superficie liscia invece della densità reale,
    // che con il rumore e i valori dei tessuti molli dà un 3D «a puntini». La maschera della griglia
    // ridotta si sfuma (media 3×3×3, due volte) e si porta a piena risoluzione interpolando nel piano.
    const { W, H } = R; let a = Float32Array.from(mR);
    for (let t = 0; t < 2; t++) { const b = new Float32Array(a.length);
      for (let k = 0; k < N; k++) for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { let s2 = 0, c = 0;
        for (let kk = Math.max(0, k - 1); kk <= Math.min(N - 1, k + 1); kk++) for (let jj = Math.max(0, j - 1); jj <= Math.min(H - 1, j + 1); jj++) for (let ii = Math.max(0, i - 1); ii <= Math.min(W - 1, i + 1); ii++) { s2 += a[(kk * H + jj) * W + ii]; c++; }
        b[(k * H + j) * W + i] = s2 / c; }
      a = b; }
    for (let k = 0; k < N; k++) for (let j = 0; j < H0; j++) { const y = Math.min(H - 1, j / R.f), j0 = Math.floor(y), j1 = Math.min(H - 1, j0 + 1), fy = y - j0;
      for (let i = 0; i < W0; i++) { const x = Math.min(W - 1, i / R.f), i0 = Math.floor(x), i1 = Math.min(W - 1, i0 + 1), fx = x - i0, o = k * H * W;
        const v = (a[o + j0 * W + i0] * (1 - fx) + a[o + j0 * W + i1] * fx) * (1 - fy) + (a[o + j1 * W + i0] * (1 - fx) + a[o + j1 * W + i1] * fx) * fy;
        // il preset diventa opaco da ~145 HU: superficie a metà del bordo sfumato, anche per organi sottili (pancreas, surreni)
        if (v > 0.02) dati[(k * H0 + j) * W0 + i] = Math.round(-1024 + Math.min(1, v * 2.2) * 1300); } }
    preset = 'CT-Muscle';
  } else for (let k = 0; k < N; k++) for (let j = 0; j < H0; j++) for (let i = 0; i < W0; i++) {
    const ii = Math.min(R.W - 1, Math.round(i / R.f)), jj = Math.min(R.H - 1, Math.round(j / R.f)), b = (k * R.H + jj) * R.W + ii;
    if (mR[b] || (ii > 0 && mR[b - 1]) || (ii < R.W - 1 && mR[b + 1]) || (jj > 0 && mR[b - R.W]) || (jj < R.H - 1 && mR[b + R.W])) { const p = (k * H0 + j) * W0 + i; dati[p] = d[p]; }
  }
  const vr = motore.getViewport(VP.vr), cam = vr.getCamera(), vecchio = idVR;
  idVR = volumeDaDati('quizVR', dati, { dim: VOL.dim, sp: VOL.sp, origine: VOL.origine, assi: VOL.assi }).volumeId;
  await setVolumesForViewports(motore, volumiVR(), [VP.vr]);
  try { if (vecchio) cache.removeVolumeLoadObject(vecchio); } catch {}
  if (preset) presetVR = preset; else if (VOL.unita !== 'HU') presetVR = 'MR-Angio'; else if (!/AAA|Vessel|Coronary|Angio|Arter|MIP/.test(presetVR || '')) presetVR = 'CT-AAA';
  modo3d(); vr.setCamera(cam); vr.render();
}

// 3D delle strutture segmentate con l'IA, ognuna con il suo colore (lo stesso delle viste MPR).
// Il contorno viene dalla maschera sfumata a piena risoluzione (superficie liscia), il colore dall'etichetta
// più vicina; il valore del voxel è 100 + 8 × etichetta, letto senza interpolazione (niente colori misti ai bordi).
// 28/11: organi a colori con superfici lisce. Volume RGBA (vtk.js, componenti dipendenti): colore dell'etichetta
// (allargato di qualche voxel verso l'esterno, così il bordo non si scurisce) e opacità da una maschera lisciata,
// entrambi interpolati in modo continuo: niente gradini dei voxel. Le normali vengono dall'opacità.
// Prima: etichette con interpolazione «nearest», superfici a scalini (strato per strato). Se qualcosa non va, si
// torna al disegno di prima (vr3dEtichetteVoxel).
let attoreRGBA = null;

// ---- 1/1/2027: «Angio a colori»: ossa azzurre semitrasparenti, arterie dorate, reni rossi, anche dall'aorta ai piedi.
// Volume a colori (RGBA): il colore viene dalla classe (osso, vaso, rene) e dalla densità, l'opacità dalla TC, quindi i bordi
// restano quelli veri. Si lavora sul riquadro che contiene ossa e vasi, ricampionato nel piano solo se è troppo grande.
const COL_ANGIO = { osso: [142, 172, 218], oro: [226, 176, 88], calcio: [250, 236, 196], rene: [176, 50, 24], fine: [150, 38, 16], vena: [112, 104, 176], ossoScuro: [84, 112, 166] };
export const ANGIO_DORATA = { voxelMax: 90e6, aortaMin: 180, osso: 0.15, gambe: 0.55, vaso: 0.9, rene: 0.7 };
// o = 1 dove la densità raggiunge la soglia della propria classe (classe non elencata: mai)
function sogliaPerClasse(o, cl, g, soglie) {
  const s = new Float64Array(256).fill(Infinity); for (const [c, v] of Object.entries(soglie)) s[+c] = v;
  for (let p = 0, n = o.length; p < n; p++) o[p] = g[p] >= s[cl[p]] ? 1 : 0;
}
// riempimento a spartiacque di due vasi che si toccano: si parte dai semi e si prendono sempre prima i voxel più densi (densità lisciata, fino a «cima»)
function separaVasi({ W, H, N, g, aV, cima, semi, esito }) {
  const WH = W * H, n = WH * N, code = Array.from({ length: cima + 1 }, () => []), chi = new Uint8Array(n), passi = [1, -1, W, -W, WH, -WH];
  const liscio = (p) => { let s = 0; for (let c = -1; c <= 1; c++) for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) { const h = g[p + c * WH + b * W + a]; s += (h > cima ? cima : h) * (2 - Math.abs(a)) * (2 - Math.abs(b)) * (2 - Math.abs(c)); } return Math.max(0, Math.min(cima, Math.round(s / 64))); };
  const dentro = (p) => { const i = p % W, j = ((p / W) | 0) % H; return p >= WH && p < n - WH && i > 0 && i < W - 1 && j > 0 && j < H - 1; };
  let liv = 0; const metti = (p, c) => { if (chi[p] || !dentro(p)) return; chi[p] = c; const h = liscio(p); code[h].push(p); if (h > liv) liv = h; };
  semi.forEach((l, c) => { for (const p of l) metti(p, c + 1); });
  const testa = new Int32Array(cima + 1);
  while (liv >= 0) { if (testa[liv] >= code[liv].length) { liv--; continue; }
    const p = code[liv][testa[liv]++], c = chi[p]; esito[c - 1][p] = 1; for (const st of passi) if (aV[p + st] > 60) metti(p + st, c); }
}
// i tre passaggi più pesanti stanno in funzioni piccole a parte: dentro angioDorata, molto lunga, il motore JavaScript non li ottimizza
function campionaAngio({ d, W0, H0, R, W, H, N, f, ox, oy, C, eti, sup, calc, ren, vm, g, gl, art, cl }) {
  const RW = R.W, RH = RW * R.H, r = R.r, xi = new Int32Array(W), fx = new Float64Array(W), ir = new Int32Array(W), haE = !!eti, haS = !!sup, haC = !haE && !!calc, haR = !!ren;
  for (let i = 0; i < W; i++) { const x = ox + i * f; xi[i] = Math.min(W0 - 2, x | 0); fx[i] = x - xi[i]; ir[i] = Math.min(RW - 1, Math.round(x / R.f)); }
  for (let k = 0, p = 0; k < N; k++) for (let j = 0; j < H; j++) {
    const y = oy + j * f, yi = Math.min(H0 - 2, y | 0), fy = y - yi, q0 = (k * H0 + yi) * W0, b0 = k * RH + Math.min(R.H - 1, Math.round(y / R.f)) * RW;
    for (let i = 0; i < W; i++, p++) { const q = q0 + xi[i], t = fx[i], b = b0 + ir[i], e = haE ? eti[b] : 0;
      g[p] = (d[q] * (1 - t) + d[q + 1] * t) * (1 - fy) + (d[q + W0] * (1 - t) + d[q + W0 + 1] * t) * fy;
      gl[p] = r[b]; art[p] = (e === 2 ? 1 : 0) | (haS && sup[b] ? 2 : 0);
      cl[p] = !C[b] || e === 4 ? 9 : e === 1 ? 1 : e === 2 || e === 5 ? 2 : e === 3 ? 3 : haC && calc[b] ? 4 : haR && ren[b] ? 3 : !haE && vm[b] ? 2 : 0; } }
}
function opacitaAngio({ W, H, N, cl, g, lo, hi, loK, hiK, dv, aV, aO, aR, conta, velo }) {
  const WH = W * H, n = WH * N, rampa = (x) => (x <= 0 ? 0 : x >= 1 ? 1 : x);
  for (let k = 0, p = 0; k < N; k++) { const lk = loK[k], hk = hiK[k], vk = velo[k];
    for (let j = 0; j < H; j++) for (let i = 0; i < W; i++, p++) { const c = cl[p], h = g[p]; if (c < 5) conta[c]++;
      if (c === 1) aO[p] = vk * (255 * rampa((h - 130) / 220) * 0.6 + 255 * 0.4 * rampa((h - 320) / 500));
      else if (c === 3) aR[p] = h > dv * 0.3 ? 255 : 0;
      else if (c !== 9) {
        // volume parziale a ridosso dell'osso: non è vaso
        if (c !== 5 && h < lo && ((i > 0 && cl[p - 1] === 1) || (i < W - 1 && cl[p + 1] === 1) || (j > 0 && cl[p - W] === 1) || (j < H - 1 && cl[p + W] === 1) || (p >= WH && cl[p - WH] === 1) || (p + WH < n && cl[p + WH] === 1))) continue;
        const l1 = c === 5 ? 80 : c === 2 ? lk : lo, h1 = c === 5 ? 150 : c === 2 ? hk : hi; aV[p] = 255 * rampa((h - l1) / (h1 - l1)); } } }
}
function coloraAngio({ W, n, g, aV, aO, aR, vena, tV, tR, tO, tP, cV, cR, cO, base, rgba }) {
  const b0 = base[0], b1 = base[1], b2 = base[2];
  for (let p = 0, q = 0; p < n; p++, q += 4) {
    const v1 = cV[aV[p]], r1 = cR[aR[p]], o1 = cO[aO[p]], t = v1 + r1 + o1; if (t <= 0) { rgba[q] = b0; rgba[q + 1] = b1; rgba[q + 2] = b2; continue; }
    let h = p > W && p < n - W - 1 ? (4 * g[p] + 2 * (g[p - 1] + g[p + 1] + g[p - W] + g[p + W]) + g[p - W - 1] + g[p - W + 1] + g[p + W - 1] + g[p + W + 1]) >> 4 : g[p];
    h = (h < 0 ? 0 : h > 2000 ? 2000 : h) * 3; const T = vena[p] ? tP : tV;
    rgba[q] = (T[h] * v1 + tR[h] * r1 + tO[h] * o1) / t; rgba[q + 1] = (T[h + 1] * v1 + tR[h + 1] * r1 + tO[h + 1] * o1) / t; rgba[q + 2] = (T[h + 2] * v1 + tR[h + 2] * r1 + tO[h + 2] * o1) / t;
    rgba[q + 3] = Math.max(v1, r1, o1) * 255;
  }
}
async function angioDorata(ia = null) {
  if (VOL.unita !== 'HU') return { ok: false, motivo: 'serve un\'angio-TC' };
  if (!ia?.lab) return { ok: false, motivo: 'per questa resa serve la segmentazione IA della serie (separa ossa, reni e intestino dalle arterie)' };
  const t0 = performance.now(), R = ridottaC();
  // senza contrasto arterioso (TC diretta, fasi portale e tardiva) calcio e uretere passerebbero per arterie: si dice e ci si ferma
  { const L = etichetteSuR(ia.geo, ia.lab, R), ao = new Set(Object.entries(ia.geo.etichette || {}).filter(([, x]) => x === 'aorta').map(([k]) => +k)), h = []; for (let p = 0; p < L.length; p++) if (ao.has(L[p])) h.push(R.r[p]);
    h.sort((x, y) => x - y); if (h.length > 50 && h[Math.floor(h.length * 0.75)] < ANGIO_DORATA.aortaMin) return { ok: false, motivo: 'per questa resa serve un\'angio-TC in fase arteriosa: in questa serie l\'aorta ha poco contrasto' }; }
  const C = corpo3dR().m, v = vasi(R, C), { dv, semeOsso, calc } = ultimiVasi;
  if (!v.tot || !dv) return { ok: false, motivo: 'vasi con mdc non trovati: serve un\'angio-TC' };
  let ren = null; if (!ia?.lab) try { ren = reni(R, C).maschera || null;
    // apertura: le arterie renali, sottili, escono dalla maschera del rene
    if (ren) { const t = Math.max(2, Math.round(4 / R.sp[0])); ren = dilataIn(erodi(ren, R.W, R.H, R.N, t), ren, R.W, R.H, R.N, t); } } catch (e) { console.warn('reni', e); }
  // con la segmentazione IA (TotalSegmentator): ossa e reni dalle etichette, arterie grandi sempre vaso; si nascondono intestino, cuore, vene
  let eti = null, sottoBacino = () => false, braccia = false, sup = null;
  if (ia?.lab && ia.geo?.etichette) {
    const L = etichetteSuR(ia.geo, ia.lab, R), t = new Uint8Array(256), nR = L.length, RW2 = R.W * R.H, m = (q) => { const x = new Uint8Array(nR); for (let p = 0; p < nR; p++) x[p] = t[L[p]] === q ? 1 : 0; return x; };
    for (const [k, nome] of Object.entries(ia.geo.etichette)) t[+k] = /^(rib_|vertebrae_|sternum|hip_|sacrum|femur_|clavicula_|scapula_|humerus_|skull|costal_cart)/.test(nome) ? 1
      : /^(aorta|iliac_artery|brachiocephalic_trunk|subclavian|common_carotid)/.test(nome) ? 2 : /^kidney_(left|right)$/.test(nome) ? 3
      : /^(stomach|duodenum|small_bowel|colon|urinary_bladder|gallbladder|esophagus|heart|atrial|pulmonary_vein|lung_|liver|spleen|superior_vena|inferior_vena|portal_vein|brachiocephalic_vein|iliac_vena)/.test(nome) ? 4 : 0;
    const denso = new Uint8Array(nR); for (let p = 0; p < nR; p++) denso[p] = R.r[p] >= 120 || R.rmax[p] >= 200 ? 1 : 0;
    const os = dilataIn(m(1), denso, R.W, R.H, R.N, Math.max(2, Math.round(5 / R.sp[0]))), rn = dilataIn(m(3), denso, R.W, R.H, R.N, Math.max(1, Math.round(3 / R.sp[0])));
    const via = dilataIn(m(4), denso, R.W, R.H, R.N, 1); eti = new Uint8Array(nR);
    for (let p = 0; p < nR; p++) { const q = t[L[p]]; eti[p] = q === 2 ? 2 : q ? q : os[p] ? 1 : rn[p] ? 3 : via[p] ? 4 : 0; }
    // dentro le etichette «arteria» vale la densità; l'osso allargato non entra nelle arterie grandi
    const ar = dilataIn(m(2), denso, R.W, R.H, R.N, 2); for (let p = 0; p < nR; p++) if (ar[p] && t[L[p]] !== 1 && eti[p] !== 3) eti[p] = 2;
    // fuori dalle etichette si crede ai vasi riconosciuti solo se in quello strato sono una sezione piccola: le trabecole di piatto
    // tibiale, caviglia e piede, chiuse di 3,5 mm, fanno un blocco più largo di 2 cm (un'arteria isolata resta sottile)
    const t2 = Math.max(1, Math.round(3.5 / R.sp[0])), tutto = new Uint8Array(nR).fill(1), chiuso = erodi(dilataIn(v.m, tutto, R.W, R.H, R.N, t2), R.W, R.H, R.N, t2), grossi = new Uint8Array(nR);
    // linea mediana (colonna) negli strati da C2 a C6
    const cer = new Set(Object.entries(ia.geo.etichette).filter(([, x]) => /^vertebrae_C[2-6]$/.test(x)).map(([k]) => +k)), collo = new Float64Array(R.N);
    if (cer.size) for (let k = 0; k < R.N; k++) { let s = 0, m2 = 0; for (let q = 0; q < RW2; q++) if (cer.has(L[k * RW2 + q])) { s += q % R.W; m2++; } if (m2 > 5) collo[k] = s / m2; }
    { const cd = new Int32Array(RW2), vis = new Uint8Array(nR);
      for (let p0 = 0; p0 < nR; p0++) { if (!chiuso[p0] || vis[p0]) continue; const o0 = p0 - p0 % RW2; let qi = 0, qn = 0, a = R.W, b = 0, c = R.H, d2 = 0; cd[qn++] = p0 - o0; vis[p0] = 1;
        while (qi < qn) { const q = cd[qi++], x = q % R.W, y = (q / R.W) | 0; if (x < a) a = x; if (x > b) b = x; if (y < c) c = y; if (y > d2) d2 = y;
          for (const [h, ok] of [[q - 1, x > 0], [q + 1, x < R.W - 1], [q - R.W, y > 0], [q + R.W, y < R.H - 1]]) if (ok && chiuso[o0 + h] && !vis[o0 + h]) { vis[o0 + h] = 1; cd[qn++] = h; } }
        if (Math.max(b - a, d2 - c) * R.sp[0] > 20) for (let h = 0; h < qn; h++) grossi[o0 + cd[h]] = 1; } }
    // collo: osso ioide e cartilagini calcificate non hanno etichetta; passano da un lato all'altro della linea mediana davanti alla colonna, le carotidi no
    if (cer.size) { const den = new Uint8Array(nR); for (let p = 0; p < nR; p++) den[p] = collo[(p / RW2) | 0] && denso[p] && !t[L[p]] && eti[p] !== 2 ? 1 : 0;
      const ch = erodi(dilataIn(den, tutto, R.W, R.H, R.N, t2), R.W, R.H, R.N, t2), vis = new Uint8Array(nR), cd = new Int32Array(RW2);
      for (let p0 = 0; p0 < nR; p0++) { if (!ch[p0] || vis[p0]) continue; const k = (p0 / RW2) | 0, o0 = k * RW2, mz = collo[k]; let qi = 0, qn = 0, a = R.W, b = 0; cd[qn++] = p0 - o0; vis[p0] = 1;
        while (qi < qn) { const q = cd[qi++], x = q % R.W, y = (q / R.W) | 0; if (x < a) a = x; if (x > b) b = x;
          for (const [h, ok] of [[q - 1, x > 0], [q + 1, x < R.W - 1], [q - R.W, y > 0], [q + R.W, y < R.H - 1]]) if (ok && ch[o0 + h] && !vis[o0 + h]) { vis[o0 + h] = 1; cd[qn++] = h; } }
        if (mz && (b - a) * R.sp[0] > 15 && a < mz - 1 && b > mz + 1) for (let h = 0; h < qn; h++) { const p = o0 + cd[h]; if (!eti[p] && Math.abs(cd[h] % R.W - mz) * R.sp[0] < 24) eti[p] = 1; } } }
    // sagoma dell'osso: corticale e blocchi di spongiosa, chiusi di 3,5 mm e riempiti strato per strato; quel che resta dentro è osso
    let sag = new Uint8Array(nR); for (let p = 0; p < nR; p++) sag[p] = (R.rmax[p] >= semeOsso && !v.m[p]) || grossi[p] || t[L[p]] === 1 ? 1 : 0;
    { const k0 = componenti3d(sag, R.W, R.H, R.N), via = new Uint8Array(k0.comp.length + 1), vr = R.sp[0] * R.sp[1] * R.sp[2]; for (const c of k0.comp) if (c.n * vr < 400) via[c.L] = 1; for (let p = 0; p < nR; p++) if (via[k0.lab[p]]) sag[p] = 0; }
    sag = riempiPiccoli(erodi(dilataIn(sag, tutto, R.W, R.H, R.N, t2), R.W, R.H, R.N, t2), R.W, R.H, R.N, Math.round(5000 / (R.sp[0] * R.sp[1])));
    // un'arteria della gamba è sottile e lunga: i pezzi alti almeno 4 cm restano vasi anche a ridosso dell'osso (poplitea dietro al femore)
    const lun = new Uint8Array(nR); for (let p = 0; p < nR; p++) lun[p] = v.m[p] && !grossi[p] ? 1 : 0;
    { const k1 = componenti3d(lun, R.W, R.H, R.N), a = new Int32Array(k1.comp.length + 1).fill(R.N), b = new Int32Array(k1.comp.length + 1).fill(-1);
      for (let p = 0; p < nR; p++) { const q = k1.lab[p]; if (!q) continue; const k = (p / RW2) | 0; if (k < a[q]) a[q] = k; if (k > b[q]) b[q] = k; }
      for (let p = 0; p < nR; p++) { const q = k1.lab[p]; if (q) lun[p] = (b[q] - a[q] + 1) * R.sp[2] >= 40 ? 2 : 1; } }
    { // da qui in giù (sotto il bacino, verso i piedi) l'osso non ha etichette: lato e strato di confine
    const anca = new Set(Object.entries(ia.geo.etichette).filter(([, x]) => /^hip_/.test(x)).map(([k]) => +k)); let k0 = R.N, k1 = -1; for (let p = 0; p < nR; p++) if (anca.has(L[p])) { const k = (p / RW2) | 0; if (k < k0) k0 = k; if (k > k1) k1 = k; }
    if (k1 >= 0) sottoBacino = VOL.assi[2][2] >= 0 ? (k) => k < k0 : (k) => k > k1; }
    // la spongiosa del piatto tibiale può toccare la poplitea e passare per vaso: a più di 5 mm dentro la sagoma dell'osso è osso
    const fondo = erodi(sag, R.W, R.H, R.N, Math.max(2, Math.round(5 / R.sp[0])));
    for (let p = 0; p < nR; p++) if (!eti[p]) { if (lun[p] && fondo[p] && sottoBacino((p / RW2) | 0)) eti[p] = 1; else if (lun[p] === 2 || (lun[p] && !sag[p])) eti[p] = 5; else if (lun[p] && sag[p]) eti[p] = 1; }
    // fili degli elettrodi e cannule appoggiati sulla pelle: fuori dal corpo «aperto» di 3 mm (via le cose sottili) si nasconde tutto tranne l'osso etichettato
    const pieno = new Uint8Array(nR); for (let p = 0; p < nR; p++) pieno[p] = R.r[p] > -300 ? 1 : 0;
    const t3 = Math.max(1, Math.round(3 / R.sp[0])), dentro = erodi(pieno, R.W, R.H, R.N, t3), k2 = componenti3d(dentro, R.W, R.H, R.N), v3 = R.sp[0] * R.sp[1] * R.sp[2], pic = new Uint8Array(k2.comp.length + 1);
    for (const c of k2.comp) if (c.n * v3 < 20000) pic[c.L] = 1; for (let p = 0; p < nR; p++) if (pic[k2.lab[p]]) dentro[p] = 0;
    const interno = riempiBuchi(dentro, R.W, R.H, R.N);   // i polmoni contano come corpo
    for (let p = 0; p < nR; p++) if (interno[p]) pieno[p] = 1;
    const corpo = dilataIn(interno, pieno, R.W, R.H, R.N, t3); for (let p = 0; p < nR; p++) if (!corpo[p] && t[L[p]] !== 1) eti[p] = 4;
    // fili che toccano la pelle: pezzi tutti entro 6 mm dalla superficie e più densi del sangue (un'arteria superficiale ha la densità del contrasto)
    { const int = erodi(corpo, R.W, R.H, R.N, Math.max(1, Math.round(6 / R.sp[0]))), fm = new Uint8Array(nR); for (let p = 0; p < nR; p++) fm[p] = corpo[p] && R.rmax[p] >= 200 && t[L[p]] !== 1 ? 1 : 0;
      const k3 = componenti3d(fm, R.W, R.H, R.N), ne = k3.comp.length + 1, sup = new Uint32Array(ne), den = new Uint32Array(ne); for (let p = 0; p < nR; p++) { const q = k3.lab[p]; if (!q) continue; if (!int[p]) sup[q]++; if (R.rmax[p] > dv * 1.1) den[q]++; }
      const sp1 = new Uint8Array(ne); for (const c of k3.comp) if (sup[c.L] > c.n * 0.9 && den[c.L] > c.n * 0.08) sp1[c.L] = 1; for (let p = 0; p < nR; p++) if (sp1[k3.lab[p]]) eti[p] = 4; }
    { const i2 = erodi(corpo, R.W, R.H, R.N, Math.max(1, Math.round(9 / R.sp[0]))); sup = new Uint8Array(nR); for (let p = 0; p < nR; p++) sup[p] = i2[p] ? 0 : 1; }   // entro 9 mm dalla pelle
    // torace e braccia: la testa copre il collo e qui non serve; si nasconde il cranio (etichetta) quando nell'esame ci sono le clavicole
    const nomi = Object.entries(ia.geo.etichette), cranio = new Set(nomi.filter(([, x]) => x === 'skull').map(([k]) => +k));
    if (cranio.size && nomi.some(([, x]) => /^clavicula_/.test(x))) { const c2 = new Set(nomi.filter(([, x]) => /^vertebrae_C[23]$/.test(x)).map(([k]) => +k)), su = VOL.assi[2][2] >= 0; let cima = su ? -1 : R.N;
      for (let p = 0; p < nR; p++) if (c2.has(L[p])) { const k = (p / RW2) | 0; if (su ? k > cima : k < cima) cima = k; }
      const c0 = new Uint8Array(nR), vic = new Uint8Array(nR); for (let p = 0; p < nR; p++) { c0[p] = cranio.has(L[p]) ? 1 : 0; vic[p] = t[L[p]] === 1 && !c0[p] ? 0 : 1; }
      const largo = dilataIn(c0, vic, R.W, R.H, R.N, Math.max(1, Math.round(4 / R.sp[0])));
      for (let p = 0; p < nR; p++) { const k = (p / RW2) | 0; if ((cima >= 0 && cima < R.N && (su ? k > cima : k < cima) && !/^humerus|^scapula/.test(ia.geo.etichette[L[p]] || '') && Math.abs(p % R.W - R.W / 2) * R.sp[0] < 110) || (largo[p] && eti[p] !== 2 && eti[p] !== 5)) eti[p] = 4; } }
    if (nomi.some(([, x]) => /^humerus_/.test(x)) && nomi.some(([, x]) => /^clavicula_/.test(x))) {
      // zona delle braccia: dall'ascella in fuori (più di metà strada fra colonna e omero)
      const om = new Set(nomi.filter(([, x]) => /^humerus_/.test(x)).map(([k]) => +k)), ve = new Set(nomi.filter(([, x]) => /^vertebrae_/.test(x)).map(([k]) => +k)); let m0 = 0, mn = 0, sx = 0, sn = 0, dx = 0, dn = 0;
      for (let p = 0; p < nR; p++) if (ve.has(L[p])) { m0 += p % R.W; mn++; } m0 /= mn || 1;
      for (let p = 0; p < nR; p++) if (om.has(L[p])) { const x = p % R.W; if (x < m0) { sx += x; sn++; } else { dx += x; dn++; } }
      if (mn) braccia = [sn ? (m0 + sx / sn) / 2 : -1, dn ? (m0 + dx / dn) / 2 : 1e6]; }
    ren = null;
  }
  // riquadro: righe e colonne con abbastanza voxel densi dentro il corpo
  const nx = new Uint32Array(R.W), ny = new Uint32Array(R.H), RH = R.W * R.H;
  for (let p = 0; p < C.length; p++) if (C[p] && R.r[p] >= 150) { nx[p % R.W]++; ny[((p / R.W) | 0) % R.H]++; }
  const lim = (a) => { let x = 0, y = a.length - 1; while (x < y && a[x] < 8) x++; while (y > x && a[y] < 8) y--; return [Math.max(0, x - 3), Math.min(a.length - 1, y + 3)]; };
  const [x0, x1] = lim(nx), [y0, y1] = lim(ny), [W0, H0, N] = VOL.dim, cw = Math.min(W0, (x1 + 1) * R.f) - x0 * R.f, ch = Math.min(H0, (y1 + 1) * R.f) - y0 * R.f;
  const f = Math.max(1, Math.sqrt(cw * ch * N / ANGIO_DORATA.voxelMax)), W = Math.floor(cw / f), H = Math.floor(ch / f), WH = W * H, n = WH * N, d = VOL.dati;
  const sp = [VOL.sp[0] * f, VOL.sp[1] * f, VOL.sp[2]], vv = sp[0] * sp[1] * sp[2], ox = x0 * R.f + (f - 1) / 2, oy = y0 * R.f + (f - 1) / 2;
  const g = new Int16Array(n), gl = new Int16Array(n), art = new Uint8Array(n), cl = new Uint8Array(n);   // cl: 1 osso, 2 vaso riconosciuto, 3 rene, 4 calcificazione, 9 fuori dal corpo
  campionaAngio({ d, W0, H0, R, W, H, N, f, ox, oy, C, eti, sup, calc, ren, vm: v.m, g, gl, art, cl });
  // osso: semi densi, tolti i pezzi piccoli e isolati (calcificazioni delle arterie sottili, clip)
  const o = new Uint8Array(n); sogliaPerClasse(o, cl, g, { 0: semeOsso, 1: -32768 });
  { const { lab, comp } = componenti3d(o, W, H, N), via = new Uint8Array(comp.length + 1); for (const c of comp) if (c.n * vv < 400) via[c.L] = 1; for (let p = 0; p < n; p++) if (via[lab[p]]) o[p] = 0; }
  // cresce fino a 120 mm nella spongiosa e nella corticale sottile (meno densa del sangue negli anziani), mai nei vasi riconosciuti né nei reni; poi le cavità chiuse, strato per strato
  // con l'IA le ossa del tronco ci sono già: la crescita serve solo per le ossa senza etichetta (gambe)
  let fr = []; for (let p = 0; p < n; p++) if (o[p]) fr.push(p);
  const metti = (q, nu) => { if (!o[q] && cl[q] === 0 && gl[q] >= 140) { o[q] = 1; nu.push(q); } };
  for (let liv = Math.round((eti ? 30 : 120) / sp[0]); liv > 0 && fr.length; liv--) { const nu = [];
    for (const p of fr) { const i = p % W, j = ((p / W) | 0) % H;
      if (i > 0) metti(p - 1, nu); if (i < W - 1) metti(p + 1, nu); if (j > 0) metti(p - W, nu); if (j < H - 1) metti(p + W, nu); if (p >= WH) metti(p - WH, nu); if (p + WH < n) metti(p + WH, nu); }
    fr = nu; }
  for (let p = 0; p < n; p++) if (o[p] && cl[p] !== 2 && cl[p] !== 4 && cl[p] !== 9) cl[p] = 1;
  const lo0 = Math.max(130, dv * 0.45);
  // protesi e viti: negli strati con metallo (> 2500 HU), entro 7 cm, restano solo le sezioni piccole e compatte (un vaso), non le strie
  const et2 = new Int32Array(WH), cq = new Int32Array(WH), dz = Math.ceil(4 / sp[2]), met = [];
  for (let k = 0; k < N; k++) { let m = 0, a = W, b = 0, c = H, e = 0; const o0 = k * WH;
    for (let q = 0; q < WH; q++) if (g[o0 + q] > 2500 && cl[o0 + q] !== 9) { m++; const i = q % W, j = (q / W) | 0; if (i < a) a = i; if (i > b) b = i; if (j < c) c = j; if (j > e) e = j; }
    met.push(m * sp[0] * sp[1] < 20 ? null : [a, b, c, e]); }
  for (let k = 0; k < N; k++) { let z = null; for (let t = Math.max(0, k - dz); t <= Math.min(N - 1, k + dz) && !z; t++) z = met[t];
    if (!z) continue; const t = Math.round(70 / sp[0]), o0 = k * WH, sv = Math.max(150, dv * 0.6), V2 = (q) => (cl[o0 + q] === 0 || cl[o0 + q] === 2 || cl[o0 + q] === 4) && g[o0 + q] >= sv; et2.fill(0);
    for (let j0 = Math.max(0, z[2] - t); j0 <= Math.min(H - 1, z[3] + t); j0++) for (let i0 = Math.max(0, z[0] - t); i0 <= Math.min(W - 1, z[1] + t); i0++) {
      const q0 = j0 * W + i0; if (et2[q0] || !V2(q0)) continue;
      let qi = 0, qn = 0, a = W, b = 0, c = H, e = 0; cq[qn++] = q0; et2[q0] = 1;
      while (qi < qn) { const q = cq[qi++], x = q % W, y = (q / W) | 0; if (x < a) a = x; if (x > b) b = x; if (y < c) c = y; if (y > e) e = y;
        for (const [h, ok] of [[q - 1, x > 0], [q + 1, x < W - 1], [q - W, y > 0], [q + W, y < H - 1]]) if (ok && !et2[h] && V2(h)) { et2[h] = 1; cq[qn++] = h; } }
      const bw = b - a + 1, bh = e - c + 1; if (Math.max(bw, bh) * sp[0] <= 16 && qn * sp[0] * sp[1] >= 3 && qn / (bw * bh) >= 0.45 && Math.max(bw, bh) <= 2.2 * Math.min(bw, bh)) for (let h = 0; h < qn; h++) et2[cq[h]] = 2;
    }
    for (let j = Math.max(1, z[2] - t); j <= Math.min(H - 2, z[3] + t); j++) for (let i = Math.max(1, z[0] - t); i <= Math.min(W - 2, z[1] + t); i++) { const q = j * W + i, c = cl[o0 + q];
      if ((c === 0 || c === 2 || c === 4) && et2[q] !== 2 && et2[q - 1] !== 2 && et2[q + 1] !== 2 && et2[q - W] !== 2 && et2[q + W] !== 2) cl[o0 + q] = 9; } }
  // una stria può sembrare un vaso in uno strato solo: vicino al metallo i pezzi alti meno di 15 mm si nascondono
  if (met.some(Boolean)) { sogliaPerClasse(o, cl, g, { 0: lo0, 2: lo0, 4: lo0 });
    const { lab, comp } = componenti3d(o, W, H, N), a = new Int32Array(comp.length + 1).fill(N), b = new Int32Array(comp.length + 1).fill(-1), tocca = new Uint8Array(comp.length + 1), t = Math.round(70 / sp[0]);
    for (let p = 0; p < n; p++) { const L = lab[p]; if (!L) continue; const k = (p / WH) | 0, i = p % W, j = ((p / W) | 0) % H; if (k < a[L]) a[L] = k; if (k > b[L]) b[L] = k;
      const z = met[k]; if (z && i >= z[0] - t && i <= z[1] + t && j >= z[2] - t && j <= z[3] + t) tocca[L] = 1; }
    for (let p = 0; p < n; p++) { const L = lab[p]; if (L && tocca[L] && (b[L] - a[L] + 1) * sp[2] < 15) cl[p] = 9; } }
  // granelli: pezzi visibili, né osso né vaso riconosciuto, sotto 25 mm³
  const lo = Math.max(130, dv * 0.45), hi = Math.max(lo + 60, dv * 0.72);
  { sogliaPerClasse(o, cl, g, { 0: lo, 2: lo, 3: lo, 4: lo, 5: lo });
    const { lab, comp } = componenti3d(o, W, H, N), fa = new Uint8Array(comp.length + 1), vic = new Float64Array(comp.length + 1), za = new Int32Array(comp.length + 1).fill(N), zb = new Int32Array(comp.length + 1).fill(-1);
    for (let p = 0; p < n; p++) { const L = lab[p]; if (!L) continue; const kk = (p / WH) | 0; if (kk < za[L]) za[L] = kk; if (kk > zb[L]) zb[L] = kk; const i = p % W, j = ((p / W) | 0) % H;
      if ((i > 0 && cl[p - 1] === 1) || (i < W - 1 && cl[p + 1] === 1) || (j > 0 && cl[p - W] === 1) || (j < H - 1 && cl[p + W] === 1) || (p >= WH && cl[p - WH] === 1) || (p + WH < n && cl[p + WH] === 1)) vic[L]++; }
    // schegge a ridosso dell'osso (volume parziale della corticale): osso; granelli isolati: via
    // nelle gambe anche i pezzi più grandi ma corti (spongiosa di ginocchio, caviglia e piede): un'arteria lì è lunga
    for (const c of comp) fa[c.L] = (c.n * vv < 600 && vic[c.L] > c.n * 0.2) || (sottoBacino(za[c.L]) && sottoBacino(zb[c.L]) && (((zb[c.L] - za[c.L] + 1) * sp[2] < 30 && vic[c.L] > c.n * 0.06) || ((zb[c.L] - za[c.L] + 1) * sp[2] < 60 && vic[c.L] > c.n * 0.02 && c.n * sp[0] * sp[1] / (zb[c.L] - za[c.L] + 1) > 25))) ? 1 : c.n * vv < 25 ? 9 : 0;
    for (let p = 0; p < n; p++) if (fa[lab[p]]) cl[p] = fa[lab[p]]; }
  // gambe: un'arteria sottile che corre a contatto con la tibia si confonde con l'osso e sembrerebbe interrotta. Dal capo di ogni pezzo lungo
  // almeno 4 cm la si segue strato per strato, cercando il massimo locale di densità più vicino (il bordo dell'osso non ha massimi a quei valori)
  const t1 = performance.now(); let seguiti = 0;
  if (eti) { sogliaPerClasse(o, cl, g, { 2: lo });
    const { lab, comp } = componenti3d(o, W, H, N), nc = comp.length + 1, za = new Int32Array(nc).fill(N), zb = new Int32Array(nc).fill(-1);
    for (let p = 0; p < n; p++) { const L = lab[p]; if (L) { const k = (p / WH) | 0; if (k < za[L]) za[L] = k; if (k > zb[L]) zb[L] = k; } }
    const centro = (L, k) => { let x = 0, y = 0, c = 0; for (let q = 0; q < WH; q++) if (lab[k * WH + q] === L) { x += q % W; y += (q / W) | 0; c++; } return c && c * sp[0] * sp[1] < 60 ? [x / c, y / c] : null; };
    const val = (x, y, k) => x < 1 || y < 1 || x > W - 2 || y > H - 2 ? -1000 : g[k * WH + Math.round(y) * W + Math.round(x)], r1 = 2.5 / sp[0], r3 = 3.5 / sp[0];
    for (const c of comp) { const L = c.L; if ((zb[L] - za[L] + 1) * sp[2] < 40) continue;
      for (const verso of [-1, 1]) { const k0 = verso < 0 ? za[L] : zb[L], ind = Math.max(1, Math.round(8 / sp[2])); if (!sottoBacino(k0)) continue;
        const a = centro(L, k0), b = centro(L, k0 - verso * ind); if (!a || !b || Math.hypot(a[0] - b[0], a[1] - b[1]) * sp[0] > 12) continue;
        let x = a[0], y = a[1], vx = (a[0] - b[0]) / ind, vy = (a[1] - b[1]) / ind, persi = 0; const punti = [];
        for (let k = k0 + verso; k >= 0 && k < N && persi < 4 && !met[k]; k += verso) { const px = x + vx, py = y + vy; let m = null, dm = r1 * (1 + persi * 0.3);
          for (let j = Math.ceil(py - dm); j <= py + dm; j++) for (let i = Math.ceil(px - dm); i <= px + dm; i++) { const h = val(i, j, k), t = Math.hypot(i - px, j - py); if (h < 120 || h > dv * 1.5 || t > dm) continue;
            let su = true; for (let e = -1; e <= 1 && su; e++) for (let q = -1; q <= 1; q++) if ((e || q) && val(i + q, j + e, k) > h) { su = false; break; }
            if (su) { dm = t; m = [i, j, h]; } }
          if (m) { let d3 = 0; for (let e = 0; e < 8; e++) if (val(m[0] + r3 * Math.cos(e * Math.PI / 4), m[1] + r3 * Math.sin(e * Math.PI / 4), k) > 180) d3++; if (d3 > 4) m = null; }   // dentro l'osso
          if (!m) { persi++; x = px; y = py; continue; }
          if (lab[k * WH + m[1] * W + m[0]] && lab[k * WH + m[1] * W + m[0]] !== L) break;
          persi = 0; vx = vx * 0.7 + (m[0] - x) * 0.3; vy = vy * 0.7 + (m[1] - y) * 0.3; x = m[0]; y = m[1]; punti.push([k, x, y, m[2]]); }
        if (punti.length * sp[2] < 8) continue; seguiti++;
        for (const [k, i0, j0, h0] of punti) for (let j = Math.ceil(j0 - r1); j <= j0 + r1; j++) for (let i = Math.ceil(i0 - r1); i <= i0 + r1; i++) { const q = k * WH + j * W + i; if (i < 0 || j < 0 || i >= W || j >= H || Math.hypot(i - i0, j - j0) > r1) continue; if (g[q] <= h0 && g[q] >= Math.max(90, h0 * 0.5)) cl[q] = 5; } } } }
  const t2b = performance.now(), rgba = new Uint8Array(n * 4), K = COL_ANGIO, mix = (a, b, t) => [0, 1, 2].map((q) => a[q] + (b[q] - a[q]) * Math.max(0, Math.min(1, t)));
  const tav = []; for (let h = 0; h <= 2000; h++) tav.push(h < dv * 0.7 ? mix(K.fine, K.oro, (h - lo) / (dv * 0.7 - lo)) : mix(K.oro, K.calcio, (h - dv * 1.2) / (dv * 0.6)));
  const conta = new Float64Array(5);
  // il contrasto cala lungo l'aorta: dove le arterie etichettate sono meno dense della media le soglie scendono con loro (niente buchi)
  const loK = new Float64Array(N).fill(lo), hiK = new Float64Array(N).fill(hi);
  if (eti) { const med = new Float64Array(N); for (let k = 0; k < N; k++) { const a = []; for (let q = k * RH; q < (k + 1) * RH; q++) if (eti[q] === 2 && R.r[q] >= 100) a.push(R.r[q]); if (a.length * R.sp[0] * R.sp[1] >= 60) { a.sort((x, y) => x - y); med[k] = a[a.length >> 1]; } }
    for (let k = 0; k < N; k++) { let s = 0, c = 0; for (let h = Math.max(0, k - 4); h <= Math.min(N - 1, k + 4); h++) if (med[h]) { s += med[h]; c++; } if (c) { loK[k] = Math.max(100, Math.min(lo, s / c * 0.45)); hiK[k] = Math.max(loK[k] + 40, Math.min(hi, s / c * 0.72)); } } }
  // una opacità per materiale (0-255), poi lisciata: così i bordi delle classi non fanno gradini
  const aV = new Uint8Array(n), aO = new Uint8Array(n), aR = new Uint8Array(n), vena = new Uint8Array(n);
  // femore e tibia sono corticale spessa: sotto il bacino l'osso si fa via via più trasparente, per lasciar vedere le arterie che ci passano dietro
  const velo = new Float64Array(N).fill(1); { let dist = 1e6; const vai = (k) => { dist = sottoBacino(k) ? dist + sp[2] : 0; if (dist < 1e6) velo[k] = Math.min(velo[k], 1 - (1 - ANGIO_DORATA.gambe) * Math.min(1, dist / 80)); };
    for (let k = 0; k < N; k++) vai(k); dist = 1e6; for (let k = N - 1; k >= 0; k--) vai(k); }
  opacitaAngio({ W, H, N, cl, g, lo, hi, loK, hiK, dv, aV, aO, aR, conta, velo });
  // pezzi staccati: si tengono solo quelli lunghi almeno 15 mm (un collaterale); sulla pelle e vicino alle articolazioni via anche i blocchi tozzi
  { for (let p = 0; p < n; p++) o[p] = aV[p] > 60 ? 1 : 0; const { lab, comp } = componenti3d(o, W, H, N), nc = comp.length + 1, M = () => new Int32Array(nc).fill(1e6), X = () => new Int32Array(nc).fill(-1),
      a0 = M(), a1 = X(), b0 = M(), b1 = X(), c0 = M(), c1 = X(), via = new Uint8Array(nc), pelle = new Uint32Array(nc), osso = new Uint32Array(nc), seg = new Uint8Array(nc);
    for (let k = 0, p = 0; k < N; k++) for (let j = 0; j < H; j++) for (let i = 0; i < W; i++, p++) { const L = lab[p]; if (!L) continue; if (cl[p] === 5) seg[L] = 1; if (art[p] & 2) pelle[L]++; if (cl[p - 1] === 1 || cl[p + 1] === 1 || cl[p - W] === 1 || cl[p + W] === 1 || cl[p - 2 * W] === 1 || cl[p + 2 * W] === 1) osso[L]++;
      if (i < a0[L]) a0[L] = i; if (i > a1[L]) a1[L] = i; if (j < b0[L]) b0[L] = j; if (j > b1[L]) b1[L] = j; if (k < c0[L]) c0[L] = k; if (k > c1[L]) c1[L] = k; }
    const vicinoMetallo = (x, y) => { for (let k = Math.max(0, x - 2 * dz); k <= Math.min(N - 1, y + 2 * dz); k++) if (met[k]) return true; return false; };
    for (const c of comp) { const L = c.L, ex = (a1[L] - a0[L] + 1) * sp[0], ey = (b1[L] - b0[L] + 1) * sp[1], ez = (c1[L] - c0[L] + 1) * sp[2], lungo = Math.hypot(ex, ey, ez), sez = c.n * vv / lungo, giu = sottoBacino(c0[L]) && sottoBacino(c1[L]);
      // vicino alle viti le strie spezzano l'arteria vera: lì i pezzi non si tolgono
      if (seg[L]) continue;   // arteria seguita strato per strato
      if (vicinoMetallo(c0[L], c1[L])) { if (lungo < 8) via[L] = 1; } else if (lungo < 15 || (!giu && lungo < 50 && pelle[L] > c.n * 0.8) || (giu && lungo < 60 && osso[L] > c.n * (lungo < 30 ? 0.15 : 0.35)) || (giu && lungo < 45 && sez > 14 && ez < 1.2 * Math.max(ex, ey))) via[L] = 1; }
    for (let p = WH; p < n - WH; p++) if (aV[p]) { const L = lab[p]; if (L ? via[L] : !(lab[p - 1] || lab[p + 1] || lab[p - W] || lab[p + W] || lab[p - WH] || lab[p + WH])) aV[p] = 0; } }
  // braccia: la vena in cui è stato iniettato il contrasto è più densa delle arterie; si riconosce dal nucleo denso e si colora a parte
  if (braccia) { const vc = [[1, (p) => p % W > 0], [-1, (p) => p % W < W - 1], [W, (p) => ((p / W) | 0) % H > 0], [-W, (p) => ((p / W) | 0) % H < H - 1], [WH, (p) => p >= WH], [-WH, (p) => p + WH < n]];
    const cresci = (fr, liv, cond) => { for (; liv > 0 && fr.length; liv--) { const nu = []; for (const p of fr) for (const [st, ok] of vc) if (ok(p) && !vena[p - st] && cond(p - st)) { vena[p - st] = 1; nu.push(p - st); } fr = nu; } };
    const laterale = (p) => { const x = (ox + (p % W) * f) / R.f; return x < braccia[0] || x > braccia[1]; };
    for (let p = 0; p < n; p++) o[p] = aV[p] > 60 && g[p] > dv * 1.2 && !(art[p] & 1) && laterale(p) ? 1 : 0;
    const { lab, comp } = componenti3d(o, W, H, N), si = new Uint8Array(comp.length + 1); for (const c of comp) if (c.n * vv >= 7) si[c.L] = 1;
    let fr = []; for (let p = 0; p < n; p++) { o[p] = si[lab[p]]; if (o[p]) { vena[p] = 1; fr.push(p); } }
    cresci(fr, Math.round(12 / sp[0]), (q) => aV[q] && g[q] > dv * 0.69 && !(art[q] & 1));
    // una vena iniettata è lunga e ha molto contrasto denso; una placca calcifica no
    const k5 = componenti3d(vena, W, H, N), m5 = k5.comp.length + 1, B5 = [0, 1, 2, 3, 4, 5].map((q) => new Int32Array(m5).fill(q & 1 ? -1 : 1e6)), den5 = new Uint32Array(m5), no = new Uint8Array(m5);
    for (let p = 0; p < n; p++) { const L = k5.lab[p]; if (!L) continue; if (o[p]) den5[L]++; const v3 = [p % W, ((p / W) | 0) % H, (p / WH) | 0]; for (let q = 0; q < 3; q++) { if (v3[q] < B5[2 * q][L]) B5[2 * q][L] = v3[q]; if (v3[q] > B5[2 * q + 1][L]) B5[2 * q + 1][L] = v3[q]; } }
    for (const c of k5.comp) { const L = c.L; const e5 = Math.hypot(...[0, 1, 2].map((q) => (B5[2 * q + 1][L] - B5[2 * q][L] + 1) * sp[q])); no[L] = den5[L] > c.n * 0.4 ? 2 : e5 < 15 || den5[L] < c.n * 0.04 ? 1 : 0; }
    fr = []; for (let p = 0; p < n; p++) if (vena[p]) { const x = no[k5.lab[p]]; if (x) { vena[p] = 0; if (x === 2) aV[p] = 0; } else fr.push(p); }   // 2: quasi solo nucleo denso, è un frammento (elettrodo, calcio)
    // arteria e vena corrono a contatto: dai due tratti sicuri si riempie il vaso partendo dai punti più densi, così il confine cade nella
    // valle di densità fra i due. L'etichetta dell'arteria succlavia può sconfinare nella vena: gli ultimi 35 mm verso il braccio non contano
    const arte = new Uint8Array(n); if (fr.length) { let xa = W, xb = -1; for (let p = 0; p < n; p++) if ((art[p] & 1) && aV[p] > 60) { const x = p % W; if (x < xa) xa = x; if (x > xb) xb = x; }
      const t = 35 / sp[0], semi = []; for (let p = 0; p < n; p++) if ((art[p] & 1) && aV[p] > 60 && !vena[p]) { const x = p % W; if (x > xa + t && x < xb - t) semi.push(p); }
      const nuclei = fr.filter((p) => o[p]); if (semi.length && nuclei.length) { for (const p of fr) vena[p] = 0; separaVasi({ W, H, N, g, aV, cima: Math.round(dv * 0.8), semi: [semi, nuclei], esito: [arte, vena] }); } }
    // il colore si allarga di 3 mm attorno a tutti e due, insieme: sul bordo sfumato della vena non restano puntini dorati
    let fv = [], fa = []; for (let p = 0; p < n; p++) if (vena[p]) fv.push(p); else if (arte[p]) fa.push(p);
    const passo = (f2, mio, altro) => { const nu = []; for (const p of f2) for (const [st, ok] of vc) { const q = p - st; if (ok(p) && !mio[q] && !altro[q]) { mio[q] = 1; nu.push(q); } } return nu; };
    if (fv.length) for (let liv = Math.round(3 / sp[0]); liv > 0; liv--) { fa = passo(fa, arte, vena); fv = passo(fv, vena, arte); } }
  const liscia3 = (a, passi, tutti) => { const t = new Uint8Array(n); for (let u = 0; u < passi; u++) for (const st of !tutti && sp[2] > sp[0] * 1.9 && u ? [1, W] : [1, W, WH]) {
    t.set(a); for (let p = st; p < n - st; p++) { const x = t[p - st], y = t[p + st], z = t[p]; if (x | y | z) a[p] = (x + 2 * z + y + 2) >> 2; } } };
  const passi = sp[0] > 1.2 ? 2 : 1; liscia3(aV, passi); liscia3(aO, 1); liscia3(aR, 2, true);
  // colori da tabelle (densità 0-2000), con la densità lisciata nel piano
  const tab = (fn) => { const t = new Uint8Array(2001 * 3); for (let h = 0; h <= 2000; h++) { const c = fn(h); for (let e = 0; e < 3; e++) t[h * 3 + e] = c[e]; } return t; };
  const tV = tab((h) => (h > dv * 1.2 ? tav[h] : K.oro)), tR = tab((h) => mix(K.rene, [205, 82, 38], (h - dv * 0.5) / (dv * 0.6))), tO = tab((h) => mix(K.ossoScuro, K.osso, (h - 150) / 550)), tP = tab(() => K.vena);
  const cV = new Float32Array(256), cR = new Float32Array(256), cO = new Float32Array(256);
  for (let u = 0; u < 256; u++) { const x = u / 255; cV[u] = Math.max(0, Math.min(1, (x - 0.08) / 0.5)) * ANGIO_DORATA.vaso; cR[u] = Math.max(0, Math.min(1, (x - 0.3) / 0.45)) * ANGIO_DORATA.rene; cO[u] = x * ANGIO_DORATA.osso; }
  coloraAngio({ W, n, g, aV, aO, aR, vena, tV, tR, tO, tP, cV, cR, cO, base: K.osso, rgba });
  const t3b = performance.now(), img = vtkImageData.newInstance(), [riga, colo, normale] = VOL.assi;
  img.setDimensions(W, H, N); img.setSpacing(...sp); img.setOrigin(...[0, 1, 2].map((q) => VOL.origine[q] + riga[q] * ox * VOL.sp[0] + colo[q] * oy * VOL.sp[1])); img.setDirection([...riga, ...colo, ...normale]);
  img.getPointData().setScalars(vtkDataArray.newInstance({ name: 'rgba', numberOfComponents: 4, values: rgba }));
  const passo = Math.min(...sp), mapper = vtkVolumeMapper.newInstance(); mapper.setInputData(img); mapper.setSampleDistance(passo * 0.45); mapper.setMaximumSamplesPerRay?.(4000);
  const actor = vtkVolume.newInstance(); actor.setMapper(mapper);
  const pr = actor.getProperty(); pr.setIndependentComponents(false);
  const fc = vtkColorTransferFunction.newInstance(); fc.addRGBPoint(0, 0, 0, 0); fc.addRGBPoint(255, 1, 1, 1); pr.setRGBTransferFunction(0, fc);
  const op = vtkPiecewiseFunction.newInstance(); op.addPoint(0, 0); op.addPoint(255, 1); pr.setScalarOpacity(0, op);
  pr.setInterpolationTypeToLinear(); pr.setShade(true); pr.setComputeNormalFromOpacity?.(true); pr.setUseGradientOpacity(0, false);
  pr.setAmbient(0.22); pr.setDiffuse(0.95); pr.setSpecular(0.25); pr.setSpecularPower(22); pr.setScalarOpacityUnitDistance(0, 1);
  const vr = motore.getViewport(VP.vr); vr.setActors([{ uid: 'quiz-organi-rgba', actor }]); attoreRGBA = actor; presetVR = 'CT-Muscle'; mipVR = false; togliRiquadro();
  baseVR = null; tagli = [];
  const est = [[ox * VOL.sp[0], (ox + cw) * VOL.sp[0]], [oy * VOL.sp[1], (oy + ch) * VOL.sp[1]], [0, N * VOL.sp[2]]];
  vistaCorrente.est = est; applicaCinema(true); inquadra(est); vr.render();
  return { ok: true, soglia: v.soglia, tagli: 0, diag: { ms: Math.round(performance.now() - t0), parti: [t1 - t0, t2b - t1, t3b - t2b].map(Math.round), dv: Math.round(dv), semeOsso, dim: [W, H, N], sp, reni: !!ren, seguiti, cm3: [...conta].map((x) => Math.round(x * vv / 1000)) } };
}
// 27/12: volume a colori già composto (coronarie-3d.js): rgba con l'opacità nella quarta componente. Sotto 128 il tessuto è un velo
// trasparente, sopra le superfici diventano piene
export async function volumeColori({ dim, sp, origine, rgba, est, tipo = 'QR-coronarie' }) {
  await attendiPieno(); if (!motore || !VOL) return { ok: false };
  const img = vtkImageData.newInstance(); const [riga, colo, normale] = VOL.assi;
  img.setDimensions(...dim); img.setSpacing(...sp); img.setOrigin(...origine); img.setDirection([...riga, ...colo, ...normale]);
  img.getPointData().setScalars(vtkDataArray.newInstance({ name: 'rgba', numberOfComponents: 4, values: rgba }));
  const passo = Math.min(...sp), mapper = vtkVolumeMapper.newInstance(); mapper.setInputData(img); mapper.setSampleDistance(passo * 0.7); mapper.setMaximumSamplesPerRay?.(4000);
  const actor = vtkVolume.newInstance(); actor.setMapper(mapper);
  const pr = actor.getProperty(); pr.setIndependentComponents(false);
  const f = vtkColorTransferFunction.newInstance(); f.addRGBPoint(0, 0, 0, 0); f.addRGBPoint(255, 1, 1, 1); pr.setRGBTransferFunction(0, f);
  const op = vtkPiecewiseFunction.newInstance(); for (const [x, y] of [[0, 0], [6, 0], [46, 0.022], [90, 0.03], [135, 0.9], [255, 1]]) op.addPoint(x, y); pr.setScalarOpacity(0, op);
  pr.setInterpolationTypeToLinear(); pr.setShade(true); pr.setComputeNormalFromOpacity?.(true); pr.setUseGradientOpacity(0, false);
  pr.setAmbient(0.28); pr.setDiffuse(0.85); pr.setSpecular(0.18); pr.setSpecularPower(18); pr.setScalarOpacityUnitDistance(0, passo);
  const vr = motore.getViewport(VP.vr); vr.setActors([{ uid: 'quiz-organi-rgba', actor }]); attoreRGBA = actor; presetVR = 'CT-Muscle'; mipVR = false; togliRiquadro();
  baseVR = null; tagli = [];   // il ritaglio a mano libera lavora sui valori TC: qui non c'è
  vistaCorrente = { tipo, est }; applicaCinema(true);
  // si apre in obliqua anteriore sinistra (35°, 15° dall'alto): discendente anteriore, circonflessa e calcio in primo piano
  { const c = vr.getCamera(), L = Math.hypot(...[0, 1, 2].map((q) => c.position[q] - c.focalPoint[q])), g = Math.PI / 180, n = [Math.sin(35 * g) * Math.cos(15 * g), -Math.cos(35 * g) * Math.cos(15 * g), Math.sin(15 * g)], d = croce([0, 0, 1], n), ld = Math.hypot(...d);
    vr.setCamera({ position: c.focalPoint.map((v, q) => v + n[q] * L), viewUp: croce(n, d.map((x) => x / ld)), viewPlaneNormal: n }); }
  if (est) { inquadra(est); vr.setCamera({ parallelScale: vr.getCamera().parallelScale * 0.96 }); } vr.render();
  return { ok: true };
}
async function vr3dEtichette(Lr, R, colori) {
  try { await vr3dEtichetteRGBA(Lr, R, colori); }
  catch (e) { console.warn('3D a colori lisci non riuscito, disegno a voxel', e); await vr3dEtichetteVoxel(Lr, R, colori); }
}
async function vr3dEtichetteRGBA(Lr, R, colori) {
  const { W, H, N } = R, n = W * H * N, WH = W * H;
  // maschera di tutte le strutture lisciata due volte (media 3×3×3): opacità
  let a = R.morbida; if (!a) { a = new Float32Array(n); for (let p = 0; p < n; p++) a[p] = Lr[p] ? 1 : 0; }
  // lisciatura con deviazione standard circa 0,8 volte il passo della segmentazione (gradini di 3 mm del modello veloce)
  const passi = Math.max(2, Math.min(14, Math.round(1.5 * ((R.passoSeg || 0) * 0.8 / Math.min(...R.sp)) ** 2)));
  for (let t = 0; t < passi; t++) a = media3(a, W, H, N);
  // colore: etichetta più vicina, allargata di 3 voxel fuori dalle strutture (6-vicini)
  let L = Lr.slice();
  for (let t = 0; t < 3; t++) { const B = L.slice();
    for (let p = 0; p < n; p++) { if (L[p]) continue; const i = p % W, j = ((p / W) | 0) % H, k = (p / WH) | 0;
      const v = (i > 0 && L[p - 1]) || (i < W - 1 && L[p + 1]) || (j > 0 && L[p - W]) || (j < H - 1 && L[p + W]) || (k > 0 && L[p - WH]) || (k < N - 1 && L[p + WH]) || 0;
      if (v) B[p] = v; }
    L = B; }
  const col = new Uint8Array(256 * 3); for (const [k, c] of Object.entries(colori)) { col[+k * 3] = c[0]; col[+k * 3 + 1] = c[1]; col[+k * 3 + 2] = c[2]; }
  const rgba = new Uint8Array(n * 4);
  for (let p = 0; p < n; p++) { const l = L[p] * 3, q = p * 4; rgba[q] = col[l]; rgba[q + 1] = col[l + 1]; rgba[q + 2] = col[l + 2]; rgba[q + 3] = Math.round(a[p] * 255); }
  const img = vtkImageData.newInstance(); const [riga, colo, normale] = VOL.assi;
  img.setDimensions(W, H, N); img.setSpacing(...R.sp); img.setOrigin(...VOL.origine); img.setDirection([...riga, ...colo, ...normale]);
  img.getPointData().setScalars(vtkDataArray.newInstance({ name: 'rgba', numberOfComponents: 4, values: rgba }));
  const mapper = vtkVolumeMapper.newInstance(); mapper.setInputData(img); mapper.setSampleDistance(Math.min(...R.sp) * 0.6); mapper.setMaximumSamplesPerRay?.(4000);
  const actor = vtkVolume.newInstance(); actor.setMapper(mapper);
  const pr = actor.getProperty(); pr.setIndependentComponents(false);
  // componenti dipendenti: vtk.js usa le funzioni della componente 0 per scalare colore (0-255 → 0-1) e opacità (sulla 4ª componente)
  const f = vtkColorTransferFunction.newInstance(); f.addRGBPoint(0, 0, 0, 0); f.addRGBPoint(255, 1, 1, 1); pr.setRGBTransferFunction(0, f);
  const op = vtkPiecewiseFunction.newInstance(); op.addPoint(0, 0); op.addPoint(95, 0); op.addPoint(125, 1); op.addPoint(255, 1); pr.setScalarOpacity(0, op);
  pr.setInterpolationTypeToLinear(); pr.setShade(true); pr.setComputeNormalFromOpacity?.(true); pr.setUseGradientOpacity(0, false);
  pr.setAmbient(0.25); pr.setDiffuse(0.8); pr.setSpecular(0.15); pr.setSpecularPower(20); pr.setScalarOpacityUnitDistance(0, Math.min(...R.sp));
  const vr = motore.getViewport(VP.vr), cam = vr.getCamera();
  vr.setActors([{ uid: 'quiz-organi-rgba', actor }]); attoreRGBA = actor; presetVR = 'CT-Muscle';
  applicaCinema(true); vr.setCamera(cam); vr.render();
}
// media 3×3×3 separabile (tre passaggi di 3 voxel lungo x, y, z; ai bordi la media dei voxel presenti)
function media3(a, W, H, N) {
  const n = a.length, b = new Float32Array(n), WH = W * H;
  for (let p = 0; p < n; p++) { const i = p % W; let s2 = a[p], c = 1; if (i > 0) { s2 += a[p - 1]; c++; } if (i < W - 1) { s2 += a[p + 1]; c++; } b[p] = s2 / c; }
  for (let p = 0; p < n; p++) { const j = ((p / W) | 0) % H; let s2 = b[p], c = 1; if (j > 0) { s2 += b[p - W]; c++; } if (j < H - 1) { s2 += b[p + W]; c++; } a[p] = s2 / c; }
  for (let p = 0; p < n; p++) { const k = (p / WH) | 0; let s2 = a[p], c = 1; if (k > 0) { s2 += a[p - WH]; c++; } if (k < N - 1) { s2 += a[p + WH]; c++; } b[p] = s2 / c; }
  return b;
}
async function vr3dEtichetteVoxel(Lr, R, colori) {
  const [W0, H0, N] = VOL.dim, { W, H } = R, dati = new Int16Array(W0 * H0 * N);
  let a = new Float32Array(Lr.length); for (let p = 0; p < Lr.length; p++) a[p] = Lr[p] ? 1 : 0;
  for (let t = 0; t < 2; t++) { const b = new Float32Array(a.length);
    for (let k = 0; k < N; k++) for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { let s2 = 0, c = 0;
      for (let kk = Math.max(0, k - 1); kk <= Math.min(N - 1, k + 1); kk++) for (let jj = Math.max(0, j - 1); jj <= Math.min(H - 1, j + 1); jj++) for (let ii = Math.max(0, i - 1); ii <= Math.min(W - 1, i + 1); ii++) { s2 += a[(kk * H + jj) * W + ii]; c++; }
      b[(k * H + j) * W + i] = s2 / c; }
    a = b; }
  const etichetta = (o, i, j) => { const ii = Math.min(W - 1, Math.round(i)), jj = Math.min(H - 1, Math.round(j)), q = o + jj * W + ii; if (Lr[q]) return Lr[q];
    for (const d of [-1, 1, -W, W, -W - 1, -W + 1, W - 1, W + 1]) { const z = q + d; if (z >= o && z < o + W * H && Lr[z]) return Lr[z]; } return 0; };
  for (let k = 0; k < N; k++) for (let j = 0; j < H0; j++) { const y = Math.min(H - 1, j / R.f), j0 = Math.floor(y), j1 = Math.min(H - 1, j0 + 1), fy = y - j0, o = k * H * W;
    for (let i = 0; i < W0; i++) { const x = Math.min(W - 1, i / R.f), i0 = Math.floor(x), i1 = Math.min(W - 1, i0 + 1), fx = x - i0;
      const v = (a[o + j0 * W + i0] * (1 - fx) + a[o + j0 * W + i1] * fx) * (1 - fy) + (a[o + j1 * W + i0] * (1 - fx) + a[o + j1 * W + i1] * fx) * fy;
      if (v < 0.42) continue;
      const l = etichetta(o, x, y); if (l) dati[(k * H0 + j) * W0 + i] = 100 + 8 * l; } }
  const vr = motore.getViewport(VP.vr), cam = vr.getCamera(), vecchio = idVR;
  idVR = volumeDaDati('quizVR', dati, { dim: VOL.dim, sp: VOL.sp, origine: VOL.origine, assi: VOL.assi }).volumeId;
  await setVolumesForViewports(motore, volumiVR(), [VP.vr]);
  try { if (vecchio) cache.removeVolumeLoadObject(vecchio); } catch {}
  presetVR = 'CT-Muscle'; modo3d();     // impostazioni di luce e ombreggiatura del preset, poi i colori delle etichette
  const att = vr.getActors().find((x) => x.referencedId === idVR) || vr.getActors()[0];
  const pr = att.actor.getProperty(), ctf = pr.getRGBTransferFunction(0), ofun = pr.getScalarOpacity(0);
  ctf.removeAllPoints(); ofun.removeAllPoints();
  ctf.addRGBPoint(0, 0, 0, 0); ofun.addPoint(0, 0); ofun.addPoint(99, 0);
  for (const [k, c] of Object.entries(colori)) { const v = 100 + 8 * +k; ctf.addRGBPoint(v - 3, c[0] / 255, c[1] / 255, c[2] / 255); ctf.addRGBPoint(v + 3, c[0] / 255, c[1] / 255, c[2] / 255); }
  ofun.addPoint(100, 1); ofun.addPoint(3000, 1);
  try { pr.setInterpolationTypeToNearest(); pr.setUseGradientOpacity(0, false); pr.setShade(true); pr.setAmbient(0.25); pr.setDiffuse(0.8); pr.setSpecular(0.15); } catch {}
  applicaCinema(true);
  vr.setCamera(cam); vr.render();
}

// ---- analisi del vaso: linea centrale automatica tra i punti cliccati, CPR e diametri lungo il vaso
let metodoLinea = 'frangi';
function percorsoNelVaso(R, m, a, b) {
  const { W, H, N } = R;
  // riquadro attorno ai due punti (+3 cm), dentro il quale si cerca il percorso
  const marg = [0, 1, 2].map((q) => Math.ceil(30 / R.sp[q]));
  const lo = [0, 1, 2].map((q) => Math.max(0, Math.min(a[q], b[q]) - marg[q])), hi = [0, 1, 2].map((q, i) => Math.min([W, H, N][i] - 1, Math.max(a[q], b[q]) + marg[q]));
  const bw = hi[0] - lo[0] + 1, bh = hi[1] - lo[1] + 1, bd = hi[2] - lo[2] + 1, bn = bw * bh * bd;
  const g = (i, j, k) => ((k - lo[2]) * bh + (j - lo[1])) * bw + (i - lo[0]);
  const dentro = new Uint8Array(bn);
  for (let k = lo[2]; k <= hi[2]; k++) for (let j = lo[1]; j <= hi[1]; j++) for (let i = lo[0]; i <= hi[0]; i++) dentro[g(i, j, k)] = m[(k * H + j) * W + i];
  // il punto cliccato va portato nel vaso più vicino (entro 6 mm)
  const aggancia = (p) => { let mig = -1, dm = 1e9; const rr = [0, 1, 2].map((q) => Math.ceil(6 / R.sp[q]));
    for (let k = Math.max(lo[2], p[2] - rr[2]); k <= Math.min(hi[2], p[2] + rr[2]); k++) for (let j = Math.max(lo[1], p[1] - rr[1]); j <= Math.min(hi[1], p[1] + rr[1]); j++) for (let i = Math.max(lo[0], p[0] - rr[0]); i <= Math.min(hi[0], p[0] + rr[0]); i++) {
      const q = g(i, j, k); if (!dentro[q]) continue; const d = ((i - p[0]) * R.sp[0]) ** 2 + ((j - p[1]) * R.sp[1]) ** 2 + ((k - p[2]) * R.sp[2]) ** 2; if (d < dm) { dm = d; mig = q; } }
    return mig; };
  const sa = aggancia(a), sb = aggancia(b);
  if (sa < 0 || sb < 0) return null;
  // distanza dal bordo del vaso (smussatura a due passate): il percorso preferisce il centro
  const dt = new Float32Array(bn); for (let q = 0; q < bn; q++) dt[q] = dentro[q] ? 1e6 : 0;
  const passi = [[-1, 0, 0], [0, -1, 0], [0, 0, -1], [-1, -1, 0], [1, -1, 0]].map(([x, y, z]) => [x, y, z, Math.hypot(x * R.sp[0], y * R.sp[1], z * R.sp[2])]);
  for (const verso of [1, -1]) for (let k = verso > 0 ? 0 : bd - 1; verso > 0 ? k < bd : k >= 0; k += verso) for (let j = verso > 0 ? 0 : bh - 1; verso > 0 ? j < bh : j >= 0; j += verso) for (let i = verso > 0 ? 0 : bw - 1; verso > 0 ? i < bw : i >= 0; i += verso) {
    const q = (k * bh + j) * bw + i; if (!dt[q]) continue;
    for (const [x, y, z, c] of passi) { const ii = i + x * verso, jj = j + y * verso, kk = k + z * verso;
      const v = ii < 0 || jj < 0 || kk < 0 || ii >= bw || jj >= bh || kk >= bd ? 0 : dt[(kk * bh + jj) * bw + ii]; if (v + c < dt[q]) dt[q] = v + c; } }
  // Dijkstra (coda a priorità binaria) con costo per passo / (distanza dal bordo)²
  const dist = new Float32Array(bn).fill(Infinity), da = new Int32Array(bn).fill(-1), heap = [], fatto = new Uint8Array(bn);
  const push = (q, d) => { heap.push([d, q]); let i = heap.length - 1; while (i) { const pa = (i - 1) >> 1; if (heap[pa][0] <= heap[i][0]) break; [heap[pa], heap[i]] = [heap[i], heap[pa]]; i = pa; } };
  const pop = () => { const t = heap[0], u = heap.pop(); if (heap.length) { heap[0] = u; let i = 0; for (;;) { const l = 2 * i + 1, r = l + 1; let m = i; if (l < heap.length && heap[l][0] < heap[m][0]) m = l; if (r < heap.length && heap[r][0] < heap[m][0]) m = r; if (m === i) break; [heap[m], heap[i]] = [heap[i], heap[m]]; i = m; } } return t; };
  const vic = []; for (let z = -1; z <= 1; z++) for (let y = -1; y <= 1; y++) for (let x = -1; x <= 1; x++) if (x || y || z) vic.push([x, y, z, Math.hypot(x * R.sp[0], y * R.sp[1], z * R.sp[2])]);
  dist[sa] = 0; push(sa, 0);
  while (heap.length) {
    const [d, q] = pop(); if (fatto[q]) continue; fatto[q] = 1; if (q === sb) break;
    const i = q % bw, j = ((q / bw) | 0) % bh, k = (q / (bw * bh)) | 0;
    for (const [x, y, z, c] of vic) { const ii = i + x, jj = j + y, kk = k + z; if (ii < 0 || jj < 0 || kk < 0 || ii >= bw || jj >= bh || kk >= bd) continue;
      const r = (kk * bh + jj) * bw + ii; if (!dentro[r] || fatto[r]) continue;
      const nd = d + c / (0.05 + dt[r] * dt[r]); if (nd < dist[r]) { dist[r] = nd; da[r] = q; push(r, nd); } }
  }
  if (!fatto[sb]) return null;
  const via = []; for (let q = sb; q >= 0; q = da[q]) { const i = q % bw, j = ((q / bw) | 0) % bh, k = (q / (bw * bh)) | 0; via.push(aMondo(R, i + lo[0], j + lo[1], k + lo[2])); if (q === sa) break; }
  return via.reverse();
}
// raggio approssimato del vaso attorno al voxel p (mm): mediana, su 26 direzioni, della distanza a cui il valore scende
// sotto la metà tra il centro e 0 HU (TC) o la metà del centro; 0 se il punto non è opacizzato
function raggioGrezzo(R, p) {
  const { W, H, N } = R, at = (i, j, k) => (i < 0 || j < 0 || k < 0 || i >= W || j >= H || k >= N ? null : R.r[(k * H + j) * W + i]);
  const c = at(...p); if (c == null) return 0;
  const ct = VOL.unita === 'HU'; if (ct && c < 150) return 0;
  const sog = ct ? (c + 20) / 2 : c / 2, d = [];
  for (let z = -1; z <= 1; z++) for (let y = -1; y <= 1; y++) for (let x = -1; x <= 1; x++) {
    if (!x && !y && !z) continue; const L = Math.hypot(x * R.sp[0], y * R.sp[1], z * R.sp[2]);
    let t = 1; for (; t < 60; t++) { const v = at(p[0] + x * t, p[1] + y * t, p[2] + z * t); if (v == null || v < sog) break; }
    d.push(t * L);
  }
  d.sort((u, v) => u - v); return d[d.length >> 1];
}
// 7/12: linea centrale come percorso minimo sulla vesselness di Frangi (fast marching + discesa del gradiente, vaso.js),
// nel riquadro attorno ai due punti (+2 cm). null se il vaso non si vede (TC senza contrasto): si usa il metodo di prima.
function percorsoFrangi(R, a, b, piccolo = false) {
  // 10/12: margine attorno ai punti almeno 1,5 volte il raggio del vaso (stimato dai voxel opacizzati attorno ai punti),
  // e scale fino a r/√3: con 2 cm fissi l'aorta toracica (34 mm) riempiva il riquadro e la vesselness al centro era 0,01
  const rv = Math.max(raggioGrezzo(R, a), raggioGrezzo(R, b));
  const { W, H, N } = R, marg = [0, 1, 2].map((q) => Math.ceil(Math.max(20, 1.5 * rv + 5) / R.sp[q]));
  const lo = [0, 1, 2].map((q) => Math.max(0, Math.min(a[q], b[q]) - marg[q])), hi = [0, 1, 2].map((q) => Math.min([W, H, N][q] - 1, Math.max(a[q], b[q]) + marg[q]));
  if ((hi[0] - lo[0] + 1) * (hi[1] - lo[1] + 1) * (hi[2] - lo[2] + 1) > 6e6) return null;   // tratto troppo lungo per un solo riquadro
  const box = ritaglia({ W, H, N, dati: R.r, sp: R.sp }, lo, hi), mn = Math.min(...R.sp);
  // 10/12: valori tagliati tra il fondo e il lume dei due punti: l'osso (più chiaro del lume) non deve dominare la
  // costante «c» di Frangi né dare bordi più forti di quelli del vaso
  const ic = Math.max(R.r[(a[2] * H + a[1]) * W + a[0]], R.r[(b[2] * H + b[1]) * W + b[0]]), fondo = VOL.unita === 'HU' ? 0 : -Infinity;
  if (Number.isFinite(ic)) for (let q = 0; q < box.dati.length; q++) box.dati[q] = Math.min(ic, Math.max(fondo, box.dati[q]));
  // 26/12: nei vasi piccoli (coronarie) solo scale vicine al raggio del vaso e aggancio del clic entro il raggio: con le
  // scale di 3 e 6 mm e l'aggancio a 6 mm la linea passava sul bordo dell'atrio o su un vaso vicino, 1-2 mm fuori dal
  // lume, e lì misurava stenosi inesistenti (12 su 12 delle stenosi ≥ 50% nella prova su 26 pazienti ImageCAS-X)
  const agg = piccolo ? 1.5 : 6;
  const V = frangi(box, { scale: piccolo ? [0.8, 1.2, 1.8] : [1.5, 3, 6, 10, 14].filter((s) => s >= mn * 0.8 && s <= Math.max(6, rv / Math.SQRT2)) });
  const pa = agganciaVaso(box, V, a.map((x, q) => x - lo[q]), agg), pb = agganciaVaso(box, V, b.map((x, q) => x - lo[q]), agg);
  if (!pa || !pb) return null;
  const vv = (p) => V[(p[2] * box.H + p[1]) * box.W + p[0]];
  if (vv(pa) < 0.05 || vv(pb) < 0.05) return null;
  const via = percorsoMinimo(box, V, pa, pb);
  if (!via) return null;
  // 10/12: il percorso deve restare nel lume opacizzato (valore sopra metà tra lume e fondo) per almeno il 90%: altrimenti
  // è passato per un altro vaso o fuori dal vaso, e si usa il metodo della soglia
  const sog = VOL.unita === 'HU' ? (Math.min(R.r[(a[2] * H + a[1]) * W + a[0]], R.r[(b[2] * H + b[1]) * W + b[0]]) + 20) / 2 : -Infinity;
  const fuori = via.filter((p) => R.r[((p[2] + lo[2]) * H + p[1] + lo[1]) * W + p[0] + lo[0]] < sog).length;
  if (fuori > 0.1 * via.length) return null;
  return via.map((p) => aMondo(R, p[0] + lo[0], p[1] + lo[1], p[2] + lo[2]));
}
export async function analisiVaso() {
  await attendiPieno();
  if (!cpr || cpr.punti.length < 2 || !VOL) return { ok: false, motivo: 'servono almeno due punti sul vaso' };
  const R = ridottaC(), clic = cpr.punti.slice();
  const maschera = () => { if (!vasiR || vasiR.R !== R) { const C = VOL.unita === 'HU' ? mascheraCorpo(2).dentro : new Uint8Array(R.r.length).fill(1); vasiR = { m: vasi(R, C).m, R }; } return vasiR.m; };
  // vaso piccolo (coronaria) se lo è la maggior parte dei punti: accanto a una camera il raggio stimato può essere falso
  const raggi = clic.map((w) => raggioGrezzo(R, daMondo(R, w))).sort((a, b) => a - b);
  let via = [], piccolo = raggi[raggi.length >> 1] <= 3.5;
  metodoLinea = 'frangi';
  for (let s = 0; s < clic.length - 1; s++) {
    const a = daMondo(R, clic[s]), b = daMondo(R, clic[s + 1]);
    // 10/12: Frangi per i vasi piccoli e medi (raggio fino a 8 mm). Nei vasi grandi (aorta, iliache) la vesselness
    // normalizzata tra le scale preferisce i rami piccoli vicini (un caso: aorta toracica → un ramo di 6 mm a 23 mm):
    // lì il percorso sulla soglia, poi la ricentratura, è più affidabile
    let p = null;
    if (Math.max(raggioGrezzo(R, a), raggioGrezzo(R, b)) <= 8 || piccolo) { try { p = percorsoFrangi(R, a, b, piccolo); } catch (e) { console.warn('linea centrale con Frangi non riuscita', e); } }
    if (!p) { metodoLinea = 'soglia'; p = percorsoNelVaso(R, maschera(), a, b); }
    if (!p) return { ok: false, motivo: `non trovo un vaso continuo tra il punto ${s + 1} e il punto ${s + 2}: avvicina i punti o mettili al centro del vaso` };
    via = via.concat(s ? p.slice(1) : p);
  }
  // linea centrale liscia: media mobile su ±3 voxel, poi un punto ogni 3 mm (1,5 nelle coronarie, che curvano di più)
  const lisc = via.map((_, i) => { const a = Math.max(0, i - 3), b = Math.min(via.length - 1, i + 3); return [0, 1, 2].map((q) => { let t = 0; for (let k = a; k <= b; k++) t += via[k][q]; return t / (b - a + 1); }); });
  // (distanza dall'ultimo punto tenuto, non la strada fatta: niente punti doppi se il percorso oscilla)
  const punti = [lisc[0]];
  for (let i = 1; i < lisc.length; i++) if (lung(sotto(lisc[i], punti[punti.length - 1])) >= (piccolo ? 1.5 : 3)) punti.push(lisc[i]);
  if (lung(sotto(punti[punti.length - 1], lisc[lisc.length - 1])) > 0.5) punti.push(lisc[lisc.length - 1]);
  const centrata = ricentraLinea(punti, piccolo);
  cpr.punti = centrata.punti; cpr.clic = clic; disegnaPuntiCPR();
  return { ok: true, metodo: metodoLinea, spostamento: centrata.spostamento, ...profiloVaso() };
}
// 10/12: ricentratura della linea centrale nelle sezioni perpendicolari (raggi dal punto, bordo FWHM; Wink, Niessen,
// Viergever, IEEE TMI 2000). Né il percorso su Frangi né quello sulla soglia stanno al centro dei vasi grandi: nel caso
// 118 (aorta 20-34 mm) la linea era a 2-3 mm dal centro del lume, 5 mm al 90° percentile. Per un lume spostato di o,
// r(θ) ≈ R + o·u(θ), quindi o = (2/n)·Σ r·u. Ogni giro sposta i punti di o (al massimo metà del raggio e 5 mm), poi una
// media su 3 punti; 4 giri. Un raggio che non trova il bordo entro 40 mm (lume non distinto) lascia il punto dov'è.
function ricentraLinea(punti0, piccolo = false) {
  const n = punti0.length, RAGGI = 24, ct = VOL.unita === 'HU', norm = (v) => { const l = lung(v) || 1; return v.map((x) => x / l); };
  if (n < 2) return { punti: punti0, spostamento: 0 };
  let punti = punti0.map((p) => [...p]);
  const dirsU = Array.from({ length: RAGGI }, (_, t) => [Math.cos(t * 2 * Math.PI / RAGGI), Math.sin(t * 2 * Math.PI / RAGGI)]);
  for (let giro = 0; giro < 4; giro++) {
    const mossi = punti.map((c, i) => {
      const T = norm(sotto(punti[Math.min(n - 1, i + 1)], punti[Math.max(0, i - 1)]));
      const A = norm(croce(T, Math.abs(T[2]) < 0.9 ? [0, 0, 1] : [0, 1, 0])), B = croce(T, A);
      let ic = 0, nc = 0; for (const [x, y] of dirsU.filter((_, t) => t % 3 === 0)) { const v = campiona([0, 1, 2].map((q) => c[q] + (A[q] * x + B[q] * y) * 0.7)); if (v != null) { ic += v; nc++; } }
      const v0 = campiona(c); if (v0 != null) { ic += v0; nc++; }
      if (!nc) return c;
      ic /= nc; const soglia = ct ? Math.max(100, (ic + 20) / 2) : ic / 2;
      if (ct && ic < 150) return c;   // centro non opacizzato: non si sa dove sia il lume
      const dirs = dirsU.map(([x, y]) => [0, 1, 2].map((q) => A[q] * x + B[q] * y));
      const r = raggiLume(c, dirs, ic, soglia, 40).r;
      if (r.some((x) => !(x < 39))) return c;
      // 26/12: dove un ramo o una camera toccano il vaso i raggi da quel lato sono lunghissimi e tiravano la linea fuori:
      // nei vasi piccoli si tagliano a 1,5 volte la mediana e il punto resta entro 0,4 mm da dov'era: la cresta di Frangi è già al centro
      const med = [...r].sort((x, y) => x - y)[RAGGI >> 1];
      let ox = 0, oy = 0; r.forEach((x0, t) => { const x = piccolo ? Math.min(x0, 1.5 * med) : x0; ox += x * dirsU[t][0]; oy += x * dirsU[t][1]; }); ox *= 2 / RAGGI; oy *= 2 / RAGGI;
      const lim = Math.min(5, med / 2), o = Math.hypot(ox, oy), k = o > lim ? lim / o : 1;
      const nuovo = [0, 1, 2].map((q) => c[q] + (A[q] * ox + B[q] * oy) * k);
      if (piccolo) { const v = sotto(nuovo, punti0[i]), l = lung(v), mx = 0.4; if (l > mx) return punti0[i].map((x, q) => x + v[q] * mx / l); }
      return nuovo;
    });
    punti = mossi.map((c, i) => (i === 0 || i === n - 1 ? c : [0, 1, 2].map((q) => (mossi[i - 1][q] + 2 * c[q] + mossi[i + 1][q]) / 4)));
  }
  let sp = 0; punti.forEach((p, i) => { sp = Math.max(sp, lung(sotto(p, punti0[i]))); });
  return { punti, spostamento: sp };
}
// 7/12: raggi del lume con il bordo a metà altezza (FWHM, vaso.js). Primo giro con la soglia di prima (raggio
// approssimato), poi il tessuto attorno = mediana dei valori tra 1,5·r + 1 mm e 1,5·r + 3 mm su tutti i raggi, e il
// bordo dove il profilo scende a (lume + tessuto)/2, interpolato tra due campioni. Se il contrasto è troppo basso
// si tengono i raggi del primo giro.
function raggiLume(c, dirs, ic, soglia, dmax) {
  const ds = 0.2, prof = dirs.map((D) => { const v = []; for (let d = 0; d <= dmax + 1e-9; d += ds) { const x = campiona([0, 1, 2].map((q) => c[q] + D[q] * d)); v.push(x); if (x == null) break; } return v; });
  const r0 = prof.map((v) => { let r = 0; for (let t = 0; t < v.length; t++) { if (v[t] == null || v[t] < soglia) break; r = t * ds; } return r + 0.1; });
  const fuori = [];
  prof.forEach((v, t) => { const a = Math.round((1.5 * r0[t] + 1) / ds), b = Math.round((1.5 * r0[t] + 3) / ds); for (let q = a; q <= b && q < v.length; q++) if (v[q] != null) fuori.push(v[q]); });
  if (fuori.length < dirs.length) return { r: r0, fondo: null };
  fuori.sort((x, y) => x - y); const fondo = fuori[fuori.length >> 1];
  if (!(ic - fondo > (VOL.unita === 'HU' ? 60 : 0.2 * Math.abs(ic)))) return { r: r0, fondo: null };
  return { r: prof.map((v, t) => { const x = bordoFWHM(v, ds, ic, fondo); return x == null ? r0[t] : Math.min(x, r0[t] * 1.5 + 1); }), fondo };
}
/** diametri nelle sezioni perpendicolari alla linea centrale, ogni millimetro */
function profiloVaso() {
  const curva = curvaCPR(1), n = curva.length, norm = (v) => { const l = lung(v) || 1; return v.map((x) => x / l); };
  const ct = VOL.unita === 'HU', RAGGI = 24, out = [];
  let N0 = null;
  for (let i = 0; i < n; i++) {
    const T = norm(sotto(curva[Math.min(n - 1, i + 1)], curva[Math.max(0, i - 1)]));
    let A = N0 ? sotto(N0, T.map((x) => x * punto(N0, T))) : croce(T, Math.abs(T[2]) < 0.9 ? [0, 0, 1] : [0, 1, 0]); A = norm(A); N0 = A;
    const B = croce(T, A), c = curva[i];
    // intensità del lume: media vicino al centro; soglia a metà tra lume e fondo (TC: tessuti ~ 0 HU)
    let ic = 0, nc = 0; const campioni = []; for (let t = 0; t < 8; t++) { const a = t * Math.PI / 4; const v = campiona([0, 1, 2].map((q) => c[q] + (A[q] * Math.cos(a) + B[q] * Math.sin(a)) * 0.7)); if (v != null) { ic += v; nc++; campioni.push(v); } }
    const v0 = campiona(c); if (v0 != null) { ic += v0; nc++; campioni.push(v0); }
    if (!nc) { out.push(null); continue; }
    ic /= nc; const soglia = ct ? Math.max(100, (ic + 20) / 2) : ic / 2;
    const dirs = Array.from({ length: RAGGI }, (_, t) => { const a = t * 2 * Math.PI / RAGGI; return [0, 1, 2].map((q) => A[q] * Math.cos(a) + B[q] * Math.sin(a)); });
    const r = raggiLume(c, dirs, ic, soglia, 40).r;
    // 17/12: placca nella sezione (TC con mezzo di contrasto, lume opacizzato): profili fino a 5 mm oltre il lume
    let placca = null;
    if (ct && ic >= 150) try {
      const ds = 0.2, sd = Math.sqrt(campioni.reduce((a, x) => a + (x - ic) ** 2, 0) / Math.max(1, campioni.length - 1));
      const profili = dirs.map((D, t) => { const v = []; for (let d = 0; d <= Math.min(40, r[t] + 6) + 1e-9; d += ds) v.push(campiona([0, 1, 2].map((q) => c[q] + D[q] * d))); return v; });
      placca = sezionePlacca(profili, ds, r, { ic, sd: Math.max(10, sd) });
      if (globalThis.__profiliPlacca) globalThis.__profiliPlacca.push({ i, profili, r: r.slice(), ic, sd: Math.max(10, sd) });   // solo per le prove
      // il calcio a contatto con il lume non è lume: raggi del lume fermati prima della calcificazione
      for (let t = 0; t < RAGGI; t++) r[t] = placca.rL[t];
    } catch (e) { console.warn('placca non calcolata in questa sezione', e); placca = null; }
    let area = 0; for (let t = 0; t < RAGGI; t++) area += 0.5 * r[t] * r[(t + 1) % RAGGI] * Math.sin(2 * Math.PI / RAGGI);
    // distanza della linea centrale dal centro del lume nella sezione: per un cerchio spostato di o, r(θ) ≈ R + o·u(θ)
    let ox = 0, oy = 0; for (let t = 0; t < RAGGI; t++) { const a = t * 2 * Math.PI / RAGGI; ox += r[t] * Math.cos(a); oy += r[t] * Math.sin(a); }
    const fuoriCentro = Math.hypot(ox, oy) * 2 / RAGGI;
    let dmin = Infinity, dmax = 0; for (let t = 0; t < RAGGI / 2; t++) { const d = r[t] + r[t + RAGGI / 2]; if (d < dmin) dmin = d; if (d > dmax) dmax = d; }
    out.push({ s: i, ic, raggi: r, c, dirs, area, deq: 2 * Math.sqrt(area / Math.PI), dmin, dmax, fuoriCentro, placca });
  }
  const icV = (i) => { const l = out.slice(Math.max(0, i - 10), i + 11).filter(Boolean).map((x) => x.ic).sort((x, y) => x - y); return l.length ? l[Math.floor(l.length * 0.75)] : 0; };
  // 26/12: lume più stretto della risoluzione della TC. Sotto circa 1,5 mm il vaso non appare più sottile ma più scuro, e
  // il bordo a metà della densità LOCALE lo misurava largo: una stenosi del 70% simulata veniva letta 20%. Se il centro ha
  // meno del 90% della densità dei tratti vicini (±10 mm) l'area si pesa con la densità: ogni punto conta (v − tessuto) /
  // (lume vicino − tessuto), tra 0 e 1, con il tessuto a 50 HU (volume parziale). Solo TC opacizzate, vasi fino a 6 mm
  if (ct) out.forEach((x, i) => {
    if (!x || x.deq > 6) return; const rf = icV(i); if (rf < 200 || x.ic >= 0.9 * rf) return;
    const ds = 0.2, dth = 2 * Math.PI / RAGGI; let a = 0;
    x.dirs.forEach((D, t) => { for (let d = ds / 2; d < x.raggi[t] + 0.4; d += ds) { const v = campiona([0, 1, 2].map((q) => x.c[q] + D[q] * d)); if (v != null) a += Math.max(0, Math.min(1, (v - 50) / (rf - 50))) * d * ds * dth; } });
    if (a >= x.area) return; const k = Math.sqrt(a / x.area); x.area = a; x.deq *= k; x.dmin *= k; x.dmax *= k; x.pesata = true;
  });
  // riferimento interpolato (come nell'angiografia quantitativa): mediana del tratto iniziale e di quello
  // finale (20% ciascuno), raccordate in linea retta; la stenosi è il massimo restringimento rispetto
  // al riferimento atteso in quel punto, cercato lontano dagli estremi (10% per parte)
  // 23/12: all'ostio di un ramo la sezione taglia anche il ramo (lume oltre 1,5 volte la mediana entro ±5 mm, e 1 mm
  // accanto): quelle sezioni non fanno da riferimento né da punto più stretto (come in coronarie.js)
  const medA = (a) => { const b = a.filter(Boolean).map((x) => x.area).sort((x, y) => x - y); return b.length ? b[b.length >> 1] : 0; };
  const bif = out.map((x, i) => !!x && x.area > 1.5 * medA(out.slice(Math.max(0, i - 5), i + 6)));
  const suBif = (i) => bif[i] || bif[i - 1] || bif[i + 1];
  const val = out.filter((x, i) => x && !suBif(i)), med = (a) => { const b = a.map((x) => x.deq).sort((x, y) => x - y); return b.length ? b[b.length >> 1] : 0; };
  const k = Math.max(2, Math.round(val.length * 0.2)), rifP = med(val.slice(1, k + 1)), rifD = med(val.slice(-k - 1, -1));
  const rifIn = (i) => rifP + (rifD - rifP) * i / Math.max(1, n - 1), rif = (rifP + rifD) / 2;
  const m0 = Math.max(2, Math.round(out.length * 0.1)), m1 = Math.min(out.length - 2, Math.round(out.length * 0.9));
  let piu = null; for (let i = m0; i < m1; i++) { const w = out.slice(i - 1, i + 2); if (w.some((x) => !x) || suBif(i)) continue; const d = w.reduce((a, x) => a + x.deq, 0) / 3, st = 1 - d / rifIn(i); if (!piu || st > piu.st) piu = { d, i, st }; }
  const minimo = piu ? { s: piu.i, deq: piu.d, dmin: out[piu.i].dmin, dmax: out[piu.i].dmax, area: out[piu.i].area, rif: rifIn(piu.i) } : null;
  const stenosi = minimo ? Math.max(0, Math.round(piu.st * 100)) : null;
  const gradoStenosi = stenosi == null ? '' : stenosi < 1 ? 'nessuna stenosi' : stenosi < 25 ? 'minima (1-24%)' : stenosi < 50 ? 'lieve (25-49%)' : stenosi < 70 ? 'moderata (50-69%)' : stenosi < 100 ? 'severa (70-99%)' : 'occlusione';
  // 26/12: linea fuori dal lume. Se nel punto più stretto il centro della sezione ha perso oltre il 40% della densità dei
  // tratti vicini (±10 mm), o in TC non è opacizzato, o il tratto spento è lungo più di 3 mm, può essere la linea uscita
  // dal vaso e non una stenosi: la percentuale va controllata a vista e non entra da sola nel CAD-RADS
  const spenta = out.map((x, i) => !x || x.ic < 0.6 * icV(i) || (ct && x.ic < 150)), nSpente = spenta.filter(Boolean).length;
  const incerta = !!minimo && (spenta[piu.i] || spenta[piu.i - 1] || spenta[piu.i + 1] || nSpente > 0.1 * n);
  // 17/12: placca nel tratto (volumi, composizione, rimodellamento, caratteristiche ad alto rischio): coronarie.js;
  // solo nei vasi del calibro delle coronarie (riferimento fino a 6 mm), non nell'aorta o nelle iliache
  let placca = null; try { placca = ct && rif > 0 && rif <= 6 && out.some((x) => x?.placca) ? analisiPlacca(out.map((x) => x?.placca || null), { passo: 1, lesione: minimo ? minimo.s : null }) : null; } catch (e) { console.warn('analisi della placca non riuscita', e); }
  return { profilo: out.map((x) => (x ? { ...x, raggi: undefined, c: undefined, dirs: undefined, placca: x.placca ? { aree: x.placca.aree } : null } : x)), lunghezza: n - 1, riferimento: rif, rifP, rifD, minimo, stenosi, gradoStenosi, incerta, placca };
}

// ---- diametri del vaso nelle sezioni perpendicolari alla linea centrale (aneurismi, ectasie)
// parete esterna dalla segmentazione IA quando c'è (comprende il trombo), altrimenti il lume opacizzato
let iaVaso = null, cacheR = null;
function ridottaC() { if (!cacheR || cacheR.vol !== VOL) cacheR = { vol: VOL, R: ridotta() }; return cacheR.R; }
let cacheL = null;
function etichetteC(geo, lab) { if (!cacheL || cacheL.vol !== VOL || cacheL.lab !== lab) cacheL = { vol: VOL, lab, L: etichetteSuR(geo, lab, ridottaC()) }; return cacheL.L; }
/** sceglie il vaso della segmentazione IA per la parete esterna; senza nome: quello sotto la linea centrale */
export function impostaMascheraVaso({ geo, lab, nome } = {}) {
  iaVaso = null;
  if (!geo || !lab || !VOL) return null;
  const R = ridottaC(), L = etichetteC(geo, lab);
  let id = nome ? +(Object.entries(geo.etichette).find(([, v]) => v === nome)?.[0] || 0) : 0;
  if (!id && cpr?.punti.length >= 2) {   // etichetta più frequente lungo la linea centrale (solo vasi)
    const conta = {}, curva = curvaCPR(2);
    for (const w of curva) { const p = daMondo(R, w); if (p.some((v, a) => v < 0 || v >= [R.W, R.H, R.N][a])) continue; const e = L[(p[2] * R.H + p[1]) * R.W + p[0]]; if (e) conta[e] = (conta[e] || 0) + 1; }
    const vaso = /aorta|arter|vein|vena|trunk|carotid|subclavian|iliac/;
    const mig = Object.entries(conta).filter(([e]) => vaso.test(geo.etichette[e] || '')).sort((a, b) => b[1] - a[1])[0];
    if (mig && mig[1] >= curva.length * 0.4) id = +mig[0];
  }
  if (!id) return null;
  iaVaso = { R, L, id, nome: geo.etichette[id] };
  return iaVaso.nome;
}
function etichettaIn(w) {
  const { R, L } = iaVaso, p = daMondo(R, w);
  if (p.some((v, a) => v < 0 || v >= [R.W, R.H, R.N][a])) return 0;
  return L[(p[2] * R.H + p[1]) * R.W + p[0]];
}
/** sistemi di riferimento lungo la curva che ruotano il meno possibile (trasporto parallelo) */
function riferimentiCurva(curva) {
  const n = curva.length, norm = (v) => { const l = lung(v) || 1; return v.map((x) => x / l); }, out = [];
  let N = null;
  for (let i = 0; i < n; i++) {
    const T = norm(sotto(curva[Math.min(n - 1, i + 1)], curva[Math.max(0, i - 1)]));
    N = norm(N ? sotto(N, T.map((x) => x * punto(N, T))) : croce(T, Math.abs(T[2]) < 0.9 ? [0, 0, 1] : [0, 1, 0]));
    out.push({ T, A: N, B: croce(T, N) });
  }
  return out;
}
const RAGGI_D = 48;
/** una sezione: raggi del lume e della parete esterna, diametro massimo e quello perpendicolare */
function misuraSezione(c, A, B) {
  const ct = VOL.unita === 'HU', dir = (t) => { const a = t * 2 * Math.PI / RAGGI_D; return [0, 1, 2].map((q) => A[q] * Math.cos(a) + B[q] * Math.sin(a)); };
  let ic = 0, nc = 0;
  for (let t = 0; t < 8; t++) { const D = dir(t * RAGGI_D / 8), v = campiona([0, 1, 2].map((q) => c[q] + D[q] * 0.8)); if (v != null) { ic += v; nc++; } }
  const v0 = campiona(c); if (v0 != null) { ic += v0; nc++; }
  if (!nc) return null;
  ic /= nc; const soglia = ct ? Math.max(100, (ic + 20) / 2) : ic / 2, opac = !ct || ic >= 110;   // TC senza contrasto: il lume non si distingue
  const rl = [], re = [], ia = iaVaso && etichettaIn(c) === iaVaso.id;
  if (!opac && !ia) return null;
  if (opac) rl.push(...raggiLume(c, Array.from({ length: RAGGI_D }, (_, t) => dir(t)), ic, soglia, 60).r);
  for (let t = 0; t < RAGGI_D; t++) {
    const D = dir(t);
    if (!opac) rl.push(0.1);
    if (ia) { let rr = 0, buchi = 0; for (let d = 0.25; d <= 70; d += 0.25) { if (etichettaIn([0, 1, 2].map((q) => c[q] + D[q] * d)) === iaVaso.id) { rr = d; buchi = 0; } else if (++buchi > 8) break; } re.push(rr + 0.5); }
  }
  // i raggi che escono lungo un ramo (arterie renali, tronco celiaco) non sono il diametro del vaso:
  // limitati a 1,6 volte la mediana della sezione
  // mediana mobile sugli angoli (5 raggi): un raggio isolato che sfugge non fa il diametro
  const taglia = (r0) => { const n = r0.length, r = r0.map((_, t) => [-3, -2, -1, 0, 1, 2, 3].map((d) => r0[(t + d + n) % n]).sort((a, b) => a - b)[3]);
    const m = [...r].sort((a, b) => a - b)[n >> 1]; return r.map((x) => Math.min(x, 1.6 * m)); };
  const rL = opac ? taglia(rl) : null, rE = ia ? taglia(re).map((x, t) => Math.max(x, rL ? rL[t] : 0)) : rL;
  const diam = (r) => { let dmax = 0, tmax = 0; for (let t = 0; t < RAGGI_D / 2; t++) { const d = r[t] + r[t + RAGGI_D / 2]; if (d > dmax) { dmax = d; tmax = t; } }
    const tp = (tmax + RAGGI_D / 4) % RAGGI_D; return { dmax, tmax, dperp: r[tp] + r[(tp + RAGGI_D / 2) % RAGGI_D] }; };
  const e = diam(rE), l = rL ? diam(rL) : { dmax: null };
  let area = 0; for (let t = 0; t < RAGGI_D; t++) area += 0.5 * rE[t] * rE[(t + 1) % RAGGI_D] * Math.sin(2 * Math.PI / RAGGI_D);
  return { rE, rL, ia, opac, dmax: e.dmax, dperp: e.dperp, tmax: e.tmax, dlume: l.dmax, area };
}
/** profilo dei diametri ogni millimetro e punto di diametro massimo (lontano dagli estremi) */
export function diametriVaso() {
  if (!cpr || cpr.punti.length < 2 || !VOL) return { ok: false, motivo: 'servono almeno due punti sul vaso' };
  const curva = curvaCPR(1), rif = riferimentiCurva(curva), n = curva.length, out = [];
  for (let i = 0; i < n; i++) { const m = misuraSezione(curva[i], rif[i].A, rif[i].B); out.push(m ? { s: i, dmax: m.dmax, dperp: m.dperp, dlume: m.dlume, area: m.area, ia: m.ia } : null); }
  const m0 = Math.min(5, Math.floor(n * 0.05)), m1 = n - 1 - m0;
  let max = null;
  // mediana su 9 mm: le origini dei rami (pochi millimetri) non fanno il massimo, un aneurisma sì
  for (let i = Math.max(4, m0); i < Math.min(n - 4, m1 + 1); i++) {
    const w = out.slice(i - 4, i + 5).filter(Boolean); if (w.length < 7) continue;
    const d = [...w.map((x) => x.dmax)].sort((a, b) => a - b)[w.length >> 1];
    if (!max || d > max.d) max = { d, i };
  }
  const val = out.filter(Boolean), med = (a) => { const b = [...a].sort((x, y) => x - y); return b.length ? b[b.length >> 1] : 0; };
  const k = Math.max(2, Math.round(val.length * 0.15)), rifP = med(val.slice(0, k).map((x) => x.dmax)), rifD = med(val.slice(-k).map((x) => x.dmax));
  const massimo = max ? { s: max.i, dmax: max.d, dsez: out[max.i].dmax, dperp: out[max.i].dperp, dlume: out[max.i].dlume, area: out[max.i].area } : null;
  const ia = val.filter((x) => x.ia).length > val.length / 2, opac = val.filter((x) => x.dlume != null).length > val.length / 2;
  if (!val.length) return { ok: false, motivo: 'TC senza contrasto e vaso non segmentato: il lume non si distingue' };
  return { ok: true, opac, profilo: out, lunghezza: n - 1, massimo, rifP, rifD, parete: ia ? 'ia' : 'lume', vaso: ia ? iaVaso.nome : null };
}
/** immagine della sezione perpendicolare alla linea centrale a «s» mm dall'inizio, con contorno e diametri */
export function sezioneVaso(s, { campo = 40, passo = 0.25 } = {}) {
  if (!cpr || cpr.punti.length < 2 || !VOL) return null;
  const curva = curvaCPR(1), i = Math.max(0, Math.min(curva.length - 1, Math.round(s))), rif = riferimentiCurva(curva.slice(0, i + 2))[i];
  const c = curva[i], { A, B } = rif, m = misuraSezione(c, A, B);
  const cm = m ? Math.max(campo, Math.max(...m.rE) * 1.35) : campo, lato = Math.round(2 * cm / passo), dati = new Float32Array(lato * lato);
  for (let y = 0; y < lato; y++) for (let x = 0; x < lato; x++) {
    const u = (x - lato / 2) * passo, v = (lato / 2 - y) * passo;
    const val = campiona([0, 1, 2].map((q) => c[q] + A[q] * u + B[q] * v)); dati[y * lato + x] = val == null ? -1024 : val;
  }
  const px = (r, t) => { const a = t * 2 * Math.PI / RAGGI_D; return [lato / 2 + r * Math.cos(a) / passo, lato / 2 - r * Math.sin(a) / passo]; };
  const out = { dati, lato, passo: cm * 2 / lato, s: i, voi: motore.getViewport(VP.assiale).getProperties().voiRange || { lower: -160, upper: 240 } };
  if (m) {
    out.contorno = m.rE.map((r, t) => px(r, t)); out.lume = m.ia && m.rL ? m.rL.map((r, t) => px(r, t)) : null;
    const t0 = m.tmax, tp = (t0 + RAGGI_D / 4) % RAGGI_D;
    out.linee = [{ a: px(m.rE[t0], t0), b: px(m.rE[(t0 + RAGGI_D / 2) % RAGGI_D], t0 + RAGGI_D / 2), mm: m.dmax, tipo: 'max' },
      { a: px(m.rE[tp], tp), b: px(m.rE[(tp + RAGGI_D / 2) % RAGGI_D], tp + RAGGI_D / 2), mm: m.dperp, tipo: 'perp' }];
    out.dmax = m.dmax; out.dperp = m.dperp; out.dlume = m.dlume; out.ia = m.ia;
  }
  return out;
}
/** linea centrale di un vaso della segmentazione IA (non l'aorta, che ha la sua): dagli estremi più lontani */
export function lineaVasoIA({ geo, lab, nome }) {
  if (!motore || !VOL || !cpr) return { ok: false, motivo: 'apri prima lo strumento CPR' };
  const id = +(Object.entries(geo.etichette).find(([, v]) => v === nome)?.[0] || 0); if (!id) return { ok: false, motivo: 'vaso non segmentato in questa serie' };
  const R = ridottaC(), { W, H, N } = R, WH = W * H, L = etichetteC(geo, lab);
  const m = new Uint8Array(W * H * N); let primo = -1, tot = 0;
  for (let p = 0; p < m.length; p++) if (L[p] === id) { m[p] = 1; tot++; if (primo < 0) primo = p; }
  if (tot < 20) return { ok: false, motivo: 'vaso troppo piccolo in questa serie' };
  // componente più grande, poi gli estremi: il voxel più lontano da uno qualsiasi, e il più lontano da quello
  const segno = new Int32Array(m.length), coda = new Int32Array(tot + 1); let gen = 0;
  const visita = (da) => { gen++; let qi = 0, qn = 0, ult = da; segno[da] = gen; coda[qn++] = da;
    while (qi < qn) { const q = coda[qi++], i = q % W, j = ((q / W) | 0) % H, k = (q / WH) | 0; ult = q;
      for (const [r, ok] of [[q - 1, i > 0], [q + 1, i < W - 1], [q - W, j > 0], [q + W, j < H - 1], [q - WH, k > 0], [q + WH, k < N - 1]])
        if (ok && m[r] && segno[r] !== gen) { segno[r] = gen; coda[qn++] = r; } }
    return { ult, n: qn }; };
  let seme = primo, mig = visita(primo);
  if (mig.n < tot * 0.5) {   // la prima componente è piccola: cerca la più grande
    const fatto = new Uint8Array(m.length);
    for (let p = 0; p < m.length; p++) if (m[p] && !fatto[p]) { const v = visita(p); for (let x = 0; x < v.n; x++) fatto[coda[x]] = 1; if (v.n > mig.n) { mig = v; seme = p; } if (mig.n > tot * 0.5) break; }
  }
  const a = visita(seme).ult, b = visita(a).ult;
  const vox = (q) => [q % W, ((q / W) | 0) % H, (q / WH) | 0];
  const via = percorsoNelVaso(R, m, vox(a), vox(b));
  if (!via || via.length < 3) return { ok: false, motivo: 'non trovo un percorso continuo nel vaso' };
  const lisc = via.map((_, i) => { const x = Math.max(0, i - 3), y = Math.min(via.length - 1, i + 3); return [0, 1, 2].map((q) => { let t = 0; for (let k = x; k <= y; k++) t += via[k][q]; return t / (y - x + 1); }); });
  const punti = [lisc[0]]; let acc = 0, tl = 0;
  for (let i = 1; i < lisc.length; i++) { const d = lung(sotto(lisc[i], lisc[i - 1])); acc += d; tl += d; if (acc >= 8) { punti.push(lisc[i]); acc = 0; } }
  if (lung(sotto(punti[punti.length - 1], lisc[lisc.length - 1])) > 0.5) punti.push(lisc[lisc.length - 1]);
  // dall'alto verso il basso (craniale → caudale), come si legge
  if (punti[0][2] < punti[punti.length - 1][2]) punti.reverse();
  cpr.punti = punti; disegnaPuntiCPR(); cpr.suPunti?.(cpr.punti.length);
  return { ok: true, n: punti.length, lunghezza: Math.round(tl) };
}

// ---- CPR: ricostruzione curva lungo una linea centrale indicata con i clic nelle viste MPR
let cpr = null;   // { punti: [mondo], ascoltatori, tele: canvas per vista }
export function modoCPR(attivo, { suPunti } = {}) {
  if (!motore) return;
  const mpr = [VP.assiale, VP.coronale, VP.sagittale];
  if (cpr) { cpr.rami?.chiuso?.(); for (const [el, tipo, f] of cpr.ascoltatori) el.removeEventListener(tipo, f); for (const c of cpr.tele) c.remove(); }
  if (!attivo) { cpr = null; strumento(strumentoAttivo); motore.render(); return; }
  cpr = { punti: [], ascoltatori: [], tele: [], suPunti };
  const g = ToolGroupManager.getToolGroup(ID_GRUPPO_MPR);
  for (const t of [CrosshairsTool.toolName, WindowLevelTool.toolName, ...MISURE()]) try { g.setToolPassive(t); } catch {}
  for (const id of mpr) {
    const vp = motore.getViewport(id), el = vp.element;
    const tela = document.createElement('canvas'); tela.className = 'cpr-tela';
    Object.assign(tela.style, { position: 'absolute', inset: '0', pointerEvents: 'none', zIndex: 5 });
    el.appendChild(tela); cpr.tele.push(tela);
    let giu = null;
    const down = (e) => { if (e.button === 0) giu = [e.clientX, e.clientY]; };
    const up = (e) => {
      if (e.button !== 0 || !giu || Math.hypot(e.clientX - giu[0], e.clientY - giu[1]) > 4) { giu = null; return; }
      giu = null; const r = el.getBoundingClientRect();
      const w = vp.canvasToWorld([e.clientX - r.left, e.clientY - r.top]);
      if (cpr.rami) { cpr.rami.suClic([...w]); return; }   // 23/12: rami dell'aneurisma (rami.js)
      cpr.punti.push(w); disegnaPuntiCPR(); cpr.suPunti?.(cpr.punti.length);
    };
    el.addEventListener('mousedown', down); el.addEventListener('mouseup', up);
    cpr.ascoltatori.push([el, 'mousedown', down], [el, 'mouseup', up]);
    const ridisegna = () => disegnaPuntiCPR();
    el.addEventListener(Enums.Events.IMAGE_RENDERED, ridisegna);
    cpr.ascoltatori.push([el, Enums.Events.IMAGE_RENDERED, ridisegna]);
  }
  disegnaPuntiCPR();
}
// 23/12/2026: rami della sacca di un aneurisma (rami.js): i clic vanno al modulo, che disegna i suoi marcatori qui
export function modoRami(r) { if (cpr) { cpr.rami = r; disegnaPuntiCPR(); } }
export const ridisegnaRami = () => disegnaPuntiCPR();
export const valoreIn = (w) => campiona(w);
export const _suTela = (w, q = 'assiale') => motore?.getViewport(VP[q])?.worldToCanvas(w);   // prove automatiche
export const passoVolume = () => (VOL ? [...VOL.sp] : null);
export function centroMirino() {
  try { const c = ToolGroupManager.getToolGroup(ID_GRUPPO_MPR)?.getToolInstance(CrosshairsTool.toolName)?.toolCenter; if (c) return [...c]; } catch {}
  try { return [...motore.getViewport(VP.assiale).getCamera().focalPoint]; } catch { return null; }
}
// linea centrale dell'aorta dalla segmentazione IA: fetta per fetta (dal basso verso l'alto) il baricentro della sezione
// dell'aorta più vicina alla precedente; ci si ferma all'arco (sezione molto più grande della mediana o salto > 15 mm).
// I punti, uno ogni ~10 mm, diventano i punti della CPR (poi si correggono come quelli cliccati a mano).
export function lineaAortaIA({ geo, lab }) {
  if (!motore || !VOL || !cpr) return { ok: false, motivo: 'apri prima lo strumento CPR' };
  const R = ridottaC(), { W, H, N } = R, WH = W * H, L = etichetteC(geo, lab);
  const id = Object.entries(geo.etichette).find(([, v]) => v === 'aorta')?.[0]; if (!id) return { ok: false, motivo: 'aorta non segmentata in questa serie' };
  const k = +id, zk = (q) => aMondo(R, 0, 0, q)[2];
  const fette = [...Array(N).keys()].sort((a, b) => zk(a) - zk(b));   // dal basso (caudale) all'alto
  const sezioni = (q) => {   // componenti connesse (4-connessione) dell'aorta nella fetta q
    const vis = new Uint8Array(WH), out = [];
    for (let p = 0; p < WH; p++) { if (vis[p] || L[q * WH + p] !== k) continue;
      const pila = [p]; vis[p] = 1; let n = 0, sx = 0, sy = 0;
      while (pila.length) { const c = pila.pop(), i = c % W, j = (c / W) | 0; n++; sx += i; sy += j;
        for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const ii = i + di, jj = j + dj; if (ii < 0 || jj < 0 || ii >= W || jj >= H) continue; const cc = jj * W + ii; if (!vis[cc] && L[q * WH + cc] === k) { vis[cc] = 1; pila.push(cc); } } }
      if (n >= 4) out.push({ n, w: aMondo(R, sx / n, sy / n, q) }); }
    return out;
  };
  const centri = []; let prec = null; const aree = [];
  for (const q of fette) {
    const s = sezioni(q); if (!s.length) { if (prec) break; continue; }
    let c = prec ? s.map((x) => ({ ...x, d: lung(sotto(x.w, prec.w)) })).sort((a, b) => a.d - b.d)[0] : s.sort((a, b) => b.n - a.n)[0];
    if (prec && c.d > 15) break;
    const med = aree.length >= 5 ? [...aree].sort((a, b) => a - b)[aree.length >> 1] : null;
    if (med && c.n > 2.5 * med) break;            // arco aortico: le sezioni si fondono
    centri.push(c.w); aree.push(c.n); prec = c;
  }
  if (centri.length < 3) return { ok: false, motivo: 'aorta troppo corta in questa serie' };
  const punti = [centri[0]]; let acc = 0;
  for (let i = 1; i < centri.length; i++) { acc += lung(sotto(centri[i], centri[i - 1])); if (acc >= 10) { punti.push(centri[i]); acc = 0; } }
  if (punti[punti.length - 1] !== centri[centri.length - 1]) punti.push(centri[centri.length - 1]);
  cpr.punti = punti.reverse(); disegnaPuntiCPR(); cpr.suPunti?.(cpr.punti.length);
  return { ok: true, n: cpr.punti.length, lunghezza: Math.round(centri.slice(1).reduce((t, w, i) => t + lung(sotto(w, centri[i])), 0)) };
}
/** 10/12: punti della CPR (coordinate del paziente, mm): letti, o sostituiti (prove automatiche nel browser) */
export function puntiCPR(nuovi) {
  if (!cpr) return null;
  if (nuovi) { cpr.punti = nuovi.map((p) => [...p]); disegnaPuntiCPR(); cpr.suPunti?.(cpr.punti.length); }
  return cpr.punti.map((p) => [...p]);
}
export function annullaPuntoCPR() { if (cpr?.punti.length) { cpr.punti.pop(); disegnaPuntiCPR(); cpr.suPunti?.(cpr.punti.length); } }
function disegnaPuntiCPR() {
  if (!cpr || !motore) return;
  [VP.assiale, VP.coronale, VP.sagittale].forEach((id, n) => {
    const vp = motore.getViewport(id), tela = cpr.tele[n]; if (!vp || !tela) return;
    const r = vp.element.getBoundingClientRect(); tela.width = r.width; tela.height = r.height;
    const cx = tela.getContext('2d'), cam = vp.getCamera(), nrm = cam.viewPlaneNormal, fp = cam.focalPoint;
    const pts = cpr.punti.map((w) => ({ c: vp.worldToCanvas(w), d: Math.abs(punto(sotto(w, fp), nrm)) }));
    cx.strokeStyle = 'rgba(255,220,60,.8)'; cx.lineWidth = 1.5; cx.beginPath();
    pts.forEach((p, i) => (i ? cx.lineTo(p.c[0], p.c[1]) : cx.moveTo(p.c[0], p.c[1]))); if (pts.length > 1) cx.stroke();
    for (const p of pts) { cx.fillStyle = p.d < 3 ? '#ffd23c' : 'rgba(255,210,60,.35)'; cx.beginPath(); cx.arc(p.c[0], p.c[1], p.d < 3 ? 4 : 3, 0, 7); cx.fill(); }
    for (const r of cpr.rami?.marcatori() || []) { const [x, y] = vp.worldToCanvas(r.w), vicino = Math.abs(punto(sotto(r.w, fp), nrm)) < 4; cx.globalAlpha = vicino ? 1 : 0.35; cx.strokeStyle = cx.fillStyle = r.sel ? '#ffd23c' : '#3ad1ff'; cx.lineWidth = 2; cx.beginPath(); cx.arc(x, y, 9, 0, 7); cx.stroke(); cx.font = 'bold 13px system-ui'; cx.fillText(r.t, x + 12, y - 6); cx.globalAlpha = 1; }
  });
}
function campiona(w) {           // trilineare nel volume, coordinate del mondo
  const { dati, dim, sp, origine, assi } = VOL, d = sotto(w, origine);
  const x = punto(d, assi[0]) / sp[0], y = punto(d, assi[1]) / sp[1], z = punto(d, assi[2]) / sp[2];
  const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z);
  if (i < 0 || j < 0 || k < 0 || i >= dim[0] - 1 || j >= dim[1] - 1 || k >= dim[2] - 1) return null;
  const fx = x - i, fy = y - j, fz = z - k, W = dim[0], WH = dim[0] * dim[1], b = k * WH + j * W + i;
  const l = (a, c, t) => a + (c - a) * t;
  return l(l(l(dati[b], dati[b + 1], fx), l(dati[b + W], dati[b + W + 1], fx), fy), l(l(dati[b + WH], dati[b + WH + 1], fx), l(dati[b + WH + W], dati[b + WH + W + 1], fx), fy), fz);
}
/** linea centrale: Catmull-Rom tra i punti, poi ricampionata ogni «passo» mm lungo la curva */
function curvaCPR(passo) {
  const P = cpr.punti;
  const fitti = [];
  for (let s = 0; s < P.length - 1; s++) {
    const p0 = P[Math.max(0, s - 1)], p1 = P[s], p2 = P[s + 1], p3 = P[Math.min(P.length - 1, s + 2)];
    const seg = Math.max(2, Math.ceil(lung(sotto(p2, p1)) / 0.25));
    for (let t = 0; t < seg; t++) { const u = t / seg, u2 = u * u, u3 = u2 * u;
      fitti.push([0, 1, 2].map((q) => 0.5 * (2 * p1[q] + (-p0[q] + p2[q]) * u + (2 * p0[q] - 5 * p1[q] + 4 * p2[q] - p3[q]) * u2 + (-p0[q] + 3 * p1[q] - 3 * p2[q] + p3[q]) * u3))); }
  }
  fitti.push(P[P.length - 1]);
  // ricampionamento esatto per lunghezza d'arco (un punto ogni «passo» mm)
  const curva = [fitti[0]]; let prossimo = passo, fatto = 0;
  for (let i = 1; i < fitti.length; i++) {
    const a = fitti[i - 1], b = fitti[i], l = lung(sotto(b, a));
    while (l > 0 && fatto + l >= prossimo) { const t = (prossimo - fatto) / l; curva.push([0, 1, 2].map((q) => a[q] + (b[q] - a[q]) * t)); prossimo += passo; }
    fatto += l;
  }
  return curva;
}
/** CPR stirata: righe lungo la curva (passo 0,5 mm), colonne di traverso (±larghezza/2), ruotata di «angolo» */
export function calcolaCPR({ angolo = 0, larghezza = 80, passo = 0.5 } = {}) {
  if (!cpr || cpr.punti.length < 2 || !VOL) return null;
  const curva = curvaCPR(passo);
  const n = curva.length, cols = Math.round(larghezza / passo), out = new Float32Array(n * cols);
  // sistema di riferimento che ruota il meno possibile lungo la curva (trasporto parallelo)
  const norm = (v) => { const l = lung(v) || 1; return v.map((x) => x / l); };
  let T = norm(sotto(curva[Math.min(1, n - 1)], curva[0]));
  let N = croce(T, Math.abs(T[2]) < 0.9 ? [0, 0, 1] : [0, 1, 0]); N = norm(N);
  for (let i = 0; i < n; i++) {
    const Tn = norm(sotto(curva[Math.min(n - 1, i + 1)], curva[Math.max(0, i - 1)]));
    // trasporto: togli da N la componente lungo la nuova tangente
    N = norm(sotto(N, Tn.map((x) => x * punto(N, Tn)))); T = Tn;
    const B = croce(T, N), a = angolo * Math.PI / 180, D = [0, 1, 2].map((q) => N[q] * Math.cos(a) + B[q] * Math.sin(a));
    for (let c = 0; c < cols; c++) { const o = (c - cols / 2) * passo; const v = campiona([0, 1, 2].map((q) => curva[i][q] + D[q] * o)); out[i * cols + c] = v == null ? -1024 : v; }
  }
  const vp = motore.getViewport(VP.assiale), voi = vp.getProperties().voiRange || { lower: -160, upper: 240 };
  return { dati: out, larghezza: cols, altezza: n, lunghezza: (n - 1) * passo, passo, voi };
}
export { csUtils };
/** Solo per diagnosi: stato delle viste */
export function _diagnosi() {
  if (!motore) return null;
  const out = {};
  for (const [nome, id] of Object.entries(VP)) {
    const vp = motore.getViewport(id);
    const cam = vp.getCamera();
    out[nome] = { tipo: vp.type, fuoco: cam.focalPoint?.map((x) => +x.toFixed(1)), normale: cam.viewPlaneNormal?.map((x) => +x.toFixed(2)),
      imageId: vp.getCurrentImageId?.(), slab: vp.getSlabThickness?.(), actors: vp.getActors?.().length };
  }
  const vol = cache.getVolume(idVolume);
  out.volume = { dim: vol?.dimensions, spacing: vol?.spacing, origin: vol?.origin, direction: vol?.direction,
    campione: (() => { try { const vm = vol.voxelManager; const [x, y, z] = vol.dimensions; return [vm.getAtIJK(x/2|0, y/2|0, 0), vm.getAtIJK(x/2|0, y/2|0, z/2|0), vm.getAtIJK(x/2|0, y/2|0, z-1)]; } catch (e) { return String(e); } })() };
  return out;
}
// piano della misura dalla normale della vista: assiale, coronale, sagittale oppure obliquo
function pianoDa(n) {
  if (!n) return '';
  const a = n.map(Math.abs), i = a.indexOf(Math.max(...a));
  return a[i] < 0.95 ? 'obliquo' : ['sagittale', 'coronale', 'assiale'][i];
}
/** Solo per i test: misure presenti con statistiche 2D e 3D */
export function _misure() {
  return annotazioni.state.getAllAnnotations().filter((a) => MISURE().includes(a.metadata?.toolName)).map((a) => ({ tool: a.metadata.toolName,
    stats: Object.values(a.data.cachedStats || {})[0], vp: pianoDa(a.metadata?.viewPlaneNormal), uid: a.annotationUID, st3d: a.metadata.toolName === EllipticalROITool.toolName ? statistiche3D(a.data.handles.points) : null,
    punti: a.data.handles.points }));
}
/** Solo per i test: testi delle misure (posizione nel mondo e se spostati) e scala delle viste */
export const _testi = () => annotazioni.state.getAllAnnotations().filter((a) => MISURE().includes(a.metadata?.toolName)).map((a) => ({ tool: a.metadata.toolName, tb: a.data.handles.textBox?.worldPosition ? [...a.data.handles.textBox.worldPosition] : null, mosso: !!a.data.handles.textBox?.hasMoved }));
export const _scala = (q = 'assiale') => motore?.getViewport(VP[q])?.getCamera()?.parallelScale ?? null;
/** misure fatte nell'MPR (per portarle nel referto) */
export const elencoMisure = () => _misure();
export function _stato() {
  const g = ToolGroupManager.getToolGroup(ID_GRUPPO_MPR);
  const vp = motore?.getViewport(VP.assiale);
  return { opzioni: Object.fromEntries(Object.entries(g?.toolOptions || {}).map(([k, v]) => [k, v.mode])), annotazioni: annotazioni.state.getAllAnnotations().map((a) => a.metadata?.toolName), voi: vp?.getProperties?.().voiRange, fuoco: vp?.getCamera().focalPoint };
}
export function _fusione(qualeVp = 'assiale') {
  const vp = motore?.getViewport(VP[qualeVp]); if (!vp) return null;
  const vol = idPet ? cache.getVolume(idPet) : null;
  return { idPet, actors: vp.getActors().map((a) => { const pr = a.actor.getProperty(); return { uid: a.uid, rgb: pr.getRGBTransferFunction(0)?.getRange(), col: (() => { const f = pr.getRGBTransferFunction(0), r = f?.getRange(); if (!r) return null; const c = []; f.getColor(r[0] + (r[1] - r[0]) * 0.3, c); return c.map((x) => +x.toFixed(2)); })(), op: pr.getScalarOpacity(0)?.getRange(), opv: [0, 1, 3, 6].map((v) => pr.getScalarOpacity(0)?.getValue(v)), vis: a.actor.getVisibility(), ref: a.referencedId, ud: pr.getScalarOpacityUnitDistance(0), sd: a.actor.getMapper().getSampleDistance?.(), cls: a.actor.getMapper().getClassName?.() }; }),
    pet: vol && { dim: vol.dimensions, sp: vol.spacing, or: vol.origin, dir: vol.direction, c: (() => { const vm = vol.voxelManager; const [x, y, z] = vol.dimensions; return [vm.getAtIJK(x / 2 | 0, y / 2 | 0, z / 2 | 0), vm.getAtIJK(x / 2 | 0, y / 2.5 | 0, z / 2 | 0)]; })() } };
}
/** unità dei valori del volume: 'HU' per la TC */
export const unita = () => VOL?.unita || '';

/** Porta i tre piani MPR (e quindi il mirino) sul punto del mondo w = [x, y, z] (LPS, mm):
 *  usato dalla seconda lettura dei noduli («vai al nodulo»). */
export function vaiAlPunto(w) {
  if (!motore || !Array.isArray(w) || w.length !== 3) return false;
  let ok = false;
  for (const nome of ['assiale', 'coronale', 'sagittale']) {
    // sposta il piano lungo la sua normale fino a passare per w (stesso ingrandimento e inquadratura)
    try {
      const vp = motore.getViewport(VP[nome]); if (!vp) continue;
      const cam = vp.getCamera(), n = cam.viewPlaneNormal, fp = cam.focalPoint, pos = cam.position;
      const d = (w[0] - fp[0]) * n[0] + (w[1] - fp[1]) * n[1] + (w[2] - fp[2]) * n[2];
      vp.setCamera({ focalPoint: fp.map((v, i) => v + d * n[i]), position: pos.map((v, i) => v + d * n[i]) });
      vp.render(); ok = true;
    } catch {}
  }
  try { const c = ToolGroupManager.getToolGroup(ID_GRUPPO_MPR)?.getToolInstance(CrosshairsTool.toolName); if (c) c.toolCenter = [...w]; } catch {}
  try { motore.render(); } catch {}
  return ok;
}

// ---- endoscopia virtuale (5/12/2026): camera prospettica dentro il lume (vie aeree, colon), lungo il percorso dei punti
// cliccati come per la CPR. Il percorso (Catmull-Rom, un punto ogni 2 mm) viene centrato nel lume: in ogni punto, nel
// piano perpendicolare, il punto più lontano dalla parete entro 6 mm; poi una media mobile toglie i salti. L'aria è
// trasparente, la parete opaca con luce e riflessi (preset QR-Endo). Il «su» della camera segue il precedente, senza
// rotazioni brusche. I piani dell'MPR seguono la posizione della camera.
let endo = null;
const PRESET_ENDO = { name: 'QR-Endo', gradientOpacity: '4 0 1 255 1', specularPower: '20', specular: '0.35', shade: '1', ambient: '0.25', diffuse: '0.8', interpolation: '1',
  scalarOpacity: '8 -3024 0 -650 0 -420 1 3071 1', colorTransfer: '16 -3024 0.85 0.5 0.45 -450 0.85 0.5 0.45 80 0.95 0.72 0.66 3071 1 0.95 0.9' };
const unitario = (v) => { const l = lung(v) || 1; return v.map((x) => x / l); };
function centraLume(p, dir, soglia) {
  const a = Math.abs(dir[0]) < 0.9 ? [1, 0, 0] : [0, 1, 0], u = unitario(croce(dir, a)), v = croce(dir, u);
  const raggi = Array.from({ length: 12 }, (_, k) => { const t = (k * Math.PI) / 6; return [0, 1, 2].map((i) => u[i] * Math.cos(t) + v[i] * Math.sin(t)); });
  const distParete = (q) => { const x = campiona(q); if (x == null || x >= soglia) return 0; let m = 99;
    for (const d of raggi) { let r = 0.5; while (r < 30) { const y = campiona([q[0] + d[0] * r, q[1] + d[1] * r, q[2] + d[2] * r]); if (y == null || y >= soglia) break; r += 0.5; } if (r < m) m = r; }
    return m; };
  let best = p, bd = distParete(p);
  for (let i = -6; i <= 6; i += 1.5) for (let j = -6; j <= 6; j += 1.5) {
    if (i * i + j * j > 36) continue; const q = [0, 1, 2].map((k) => p[k] + u[k] * i + v[k] * j), d = distParete(q); if (d > bd) { bd = d; best = q; } }
  return best;
}
export async function endoscopia({ soglia = -500 } = {}) {
  await attendiPieno();
  if (!motore || !VOL) return { ok: false, motivo: 'apri prima l\'MPR' };
  if (VOL.unita !== 'HU') return { ok: false, motivo: 'serve una TC (vie aeree o colon)' };
  if (!cpr || cpr.punti.length < 2) return { ok: false, motivo: 'clicca prima almeno due punti lungo il lume, dall\'inizio alla fine' };
  const curva = curvaCPR(2); if (curva.length < 3) return { ok: false, motivo: 'percorso troppo corto' };
  const tang = (i) => unitario(sotto(curva[Math.min(curva.length - 1, i + 2)], curva[Math.max(0, i - 2)]));
  let c = curva.map((p, i) => centraLume(p, tang(i), soglia));
  c = c.map((p, i) => { const s = [0, 0, 0]; let n = 0; for (let d = -2; d <= 2; d++) { const q = c[i + d]; if (!q) continue; s[0] += q[0]; s[1] += q[1]; s[2] += q[2]; n++; } return s.map((x) => x / n); });
  const fuoriAria = c.filter((p) => !((campiona(p) ?? 0) < soglia)).length;
  registraPresetQR(); try { if (!CONSTANTS.VIEWPORT_PRESETS.some((x) => x.name === 'QR-Endo')) CONSTANTS.VIEWPORT_PRESETS.push(PRESET_ENDO); } catch {}
  const dati = new Int16Array(VOL.dati.length); dati.set(VOL.dati);
  baseVR = VOL.dim[0] * VOL.dim[1] * VOL.dim[2] > 30e6 ? dimezzaVR(dati) : { dati, dim: VOL.dim, sp: VOL.sp, origine: VOL.origine };
  togliRiquadro(); mipVR = false; presetVR = 'QR-Endo'; tagli = []; vistaCorrente = { tipo: 'QR-Endo' };
  await carica3d();
  endo = { curva: c, i: 0, timer: null, su: null, dir: null };
  vaiEndo(0);
  return { ok: true, n: c.length, lunghezza: (c.length - 1) * 2, fuoriAria };
}
export function vaiEndo(i) {
  if (!endo || !motore) return null;
  const c = endo.curva; i = Math.max(0, Math.min(c.length - 1, Math.round(i))); endo.i = i;
  const p = c[i], q = c[Math.min(c.length - 1, i + 3)], dir = i < c.length - 1 ? unitario(sotto(q, p)) : endo.dir || [0, 0, 1]; endo.dir = dir;
  let su = endo.su || (Math.abs(dir[2]) < 0.9 ? [0, 0, 1] : [0, -1, 0]);
  su = sotto(su, dir.map((x) => x * punto(su, dir))); if (lung(su) < 1e-3) su = Math.abs(dir[2]) < 0.9 ? [0, 0, 1] : [0, -1, 0];
  su = unitario(su); endo.su = su;
  // camera di vtk.js direttamente: setCamera di Cornerstone tiene la proiezione parallela e aggiunge piani di taglio
  // attorno al punto focale (la vista diventerebbe una sezione vista da fuori)
  const vp = motore.getViewport(VP.vr), cam = vp.getRenderer().getActiveCamera(), f = [0, 1, 2].map((k) => p[k] + dir[k] * 20);
  vaiAlPunto(p);
  cam.setParallelProjection(false); cam.setViewAngle(75);
  cam.setPosition(...p); cam.setFocalPoint(...f); cam.setViewUp(...su); cam.setClippingRange(0.2, 800);
  for (const a of vp.getActors()) { try { a.actor.getMapper().removeAllClippingPlanes?.(); } catch {} }
  vp.render();
  return { i, n: c.length, mm: i * 2, hu: campiona(p) };
}
export function voloEndo(on, mmAlSecondo = 10, suPasso) {
  if (!endo) return false; clearInterval(endo.timer); endo.timer = null; if (!on) return false;
  endo.timer = setInterval(() => {
    if (!endo) return;
    if (endo.i >= endo.curva.length - 1) { clearInterval(endo.timer); endo.timer = null; suPasso?.(endo.i, true); return; }
    suPasso?.(vaiEndo(endo.i + 1)?.i, false);
  }, Math.max(30, 2000 / mmAlSecondo));
  return true;
}
export function esciEndoscopia() {
  if (!endo) return false; clearInterval(endo.timer); endo = null;
  try { const vp = motore.getViewport(VP.vr); vp.getRenderer().getActiveCamera().setParallelProjection(true); vp.resetCamera(); vp.render(); } catch {}
  return true;
}
export const statoEndo = () => (endo ? { i: endo.i, n: endo.curva.length, volo: !!endo.timer } : null);

// percorso automatico della trachea: dall'alto in basso, strato per strato, la componente d'aria (< −900 HU) chiusa
// (non l'aria esterna) di 60-600 mm² più vicina alla linea mediana, poi quella più vicina alla precedente; ci si ferma
// alla carena (due componenti vicine) o quando la sezione cambia troppo. Punti ogni 10 mm come quelli della CPR.
export function percorsoTrachea() {
  if (!VOL || VOL.unita !== 'HU') return { ok: false, motivo: 'serve una TC del torace' };
  if (!cpr) return { ok: false, motivo: 'apri prima lo strumento CPR' };
  const { dati, dim: [W, H, N], sp, origine, assi } = VOL, f = Math.max(1, Math.round(1 / Math.min(sp[0], sp[1]))), w = Math.floor(W / f), h = Math.floor(H / f);
  const zk = (k) => origine[2] + k * sp[2] * assi[2][2], ordine = [...Array(N).keys()].sort((a, b) => zk(b) - zk(a));
  const mm2 = f * f * sp[0] * sp[1], mondo = (i, j, k) => [0, 1, 2].map((q) => origine[q] + i * f * sp[0] * assi[0][q] + j * f * sp[1] * assi[1][q] + k * sp[2] * assi[2][q]);
  const centri = []; let prec = null, area0 = null;
  for (const k of ordine) {
    const o = k * W * H, aria = new Uint8Array(w * h), lab = new Int32Array(w * h), comp = [];
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) aria[j * w + i] = dati[o + j * f * W + i * f] < -900 ? 1 : 0;
    let n = 0;
    for (let q = 0; q < w * h; q++) {
      if (!aria[q] || lab[q]) continue; n++; const pila = [q]; lab[q] = n; let a = 0, sx = 0, sy = 0, bordo = false;
      while (pila.length) { const c = pila.pop(), x = c % w, y = (c / w) | 0; a++; sx += x; sy += y; if (x === 0 || y === 0 || x === w - 1 || y === h - 1) bordo = true;
        for (const d of [1, -1, w, -w]) { const e = c + d; if (e < 0 || e >= w * h || (d === 1 && x === w - 1) || (d === -1 && x === 0)) continue; if (aria[e] && !lab[e]) { lab[e] = n; pila.push(e); } } }
      if (!bordo && a * mm2 >= 30 && a * mm2 <= 900) comp.push({ a: a * mm2, x: sx / a, y: sy / a });
    }
    if (!prec) {   // inizio: vicino alla linea mediana (centro dell'immagine in x), 60-600 mm²
      const c = comp.filter((c) => c.a >= 60 && c.a <= 600 && Math.abs(c.x - w / 2) * f * sp[0] < 30).sort((a, b) => Math.abs(a.x - w / 2) - Math.abs(b.x - w / 2))[0];
      if (c) { prec = c; area0 = c.a; centri.push(mondo(c.x, c.y, k)); }
      continue;
    }
    const vicine = comp.filter((c) => Math.hypot((c.x - prec.x) * f * sp[0], (c.y - prec.y) * f * sp[1]) < 12).sort((a, b) => Math.hypot(a.x - prec.x, a.y - prec.y) - Math.hypot(b.x - prec.x, b.y - prec.y));
    if (!vicine.length) break;
    if (vicine.length >= 2 && vicine[1].a > 20) break;   // carena: due bronchi
    const c = vicine[0]; if (c.a > 2.5 * area0 || c.a < 0.3 * area0) break;
    prec = c; centri.push(mondo(c.x, c.y, k));
  }
  if (centri.length < 5) return { ok: false, motivo: 'trachea non trovata in questa serie' };
  const punti = [centri[0]]; let acc = 0;
  for (let i = 1; i < centri.length; i++) { acc += lung(sotto(centri[i], centri[i - 1])); if (acc >= 10) { punti.push(centri[i]); acc = 0; } }
  if (punti[punti.length - 1] !== centri[centri.length - 1]) punti.push(centri[centri.length - 1]);
  cpr.punti = punti; disegnaPuntiCPR(); cpr.suPunti?.(cpr.punti.length);
  return { ok: true, n: punti.length, lunghezza: Math.round(centri.slice(1).reduce((t, p, i) => t + lung(sotto(p, centri[i])), 0)) };
}
