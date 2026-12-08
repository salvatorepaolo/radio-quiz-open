// Perfusione TC con IA (6/12/2026): rete neurale (U-Net 2D, il tempo come canali) addestrata da radio-quiz sulle mappe di
// riferimento del dataset UniToBrain (Perlo et al. 2022, CC BY 4.0: uso libero anche commerciale, con citazione).
// Dalle immagini nel tempo di ogni strato stima CBF, CBV, Tmax (Delay), MTT e TTP, senza scegliere AIF e VOF.
// Gira nel browser con onnxruntime-web (MIT): le immagini non escono dal computer. Codice di addestramento in
// strumenti_claude/perfusione_ia (prepara.py, rete.py, addestra.py, esporta.py).
// Ingresso come nell'addestramento: strato ridotto di un fattore intero a circa 256×256, 89 tempi ogni 0,5 s dall'inizio
// (interpolati; dopo l'ultima immagine si ripete l'ultima), aumento di densità = HU meno la media dei primi 3 tempi,
// tagliato tra −50 e 400 HU.
const BASE = '/modelli-ia/perfusione-v2/';   // 8/12/2026: v2 = modello 6 (strati vicini, protocolli diversi)
let sessione = null, info = null;
// 7/12/2026: modello e metadati salvati alla prima apertura in una cache del browser: dopo, la rete funziona anche senza
// connessione (visualizzatore client installato, service worker client/sw.js: /modelli-ia/ si legge dalle cache)
const CACHE = 'rq-modelli-perfusione-v2';
let vecchie = false;
async function prendi(f) {
  const url = BASE + f;
  try { if (!vecchie) { vecchie = true; for (const k of await caches.keys()) if (k.startsWith('rq-modelli-perfusione-') && k !== CACHE) await caches.delete(k); }
    const c = await caches.open(CACHE), g = await c.match(url); if (g) return g;
    const r = await fetch(url); if (r.ok) await c.put(url, r.clone()); return r; }
  catch { return fetch(url); }   // cache non disponibile (navigazione privata): solo rete
}
export const BIBLIO_PERF_IA = [
  ['Perlo D. et al. UniToBrain dataset: a Brain Perfusion Dataset. arXiv:2208.00650, 2022 (dati di addestramento, CC BY 4.0).', '10.48550/arXiv.2208.00650'],
  ['Gava U.A. et al. Neural network-derived perfusion maps: a model-free approach to computed tomography perfusion in patients with acute ischemic stroke. Front Neuroinform 2023;17:852105 (metodo).', '10.3389/fninf.2023.852105'],
  ['Lin L. et al. Whole-brain CT perfusion to quantify acute ischemic penumbra and core. Radiology 2016;279:876-887 (soglie per il delay time).', '10.1148/radiol.2015150319'],
  ['Ronneberger O. et al. U-Net: convolutional networks for biomedical image segmentation. MICCAI 2015 (rete).', '10.1007/978-3-319-24574-4_28'],
];
export async function infoModello() {
  if (info) return info;
  const r = await prendi('perfusione.json'); if (!r.ok) throw new Error('modello non disponibile'); return (info = await r.json());
}
async function carica() {
  if (sessione) return sessione;
  const ort = await import('./lib/ort/ort.wasm.min.mjs');
  ort.env.wasm.wasmPaths = '/lib/ort/'; ort.env.wasm.numThreads = self.crossOriginIsolated ? Math.min(4, navigator.hardwareConcurrency || 1) : 1;
  const r = await prendi('perfusione.onnx'); if (!r.ok) throw new Error('modello non disponibile');
  sessione = { ort, s: await ort.InferenceSession.create(new Uint8Array(await r.arrayBuffer()), { executionProviders: ['wasm'] }) };
  return sessione;
}
const pausa = () => new Promise((r) => setTimeout(r, 0));
// curve di uno strato sulla griglia della rete: (NT, h8, w8) con h8, w8 multipli di 8
export function ingresso(st, W, H, r, NT = 89, dt = 0.5) {
  const w = Math.floor(W / r), h = Math.floor(H / r), w8 = Math.ceil(w / 8) * 8, h8 = Math.ceil(h / 8) * 8, n = w * h;
  const T = st.frames.length, rid = st.frames.map((fr) => { const o = new Float32Array(n);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { let a = 0; for (let dy = 0; dy < r; dy++) for (let dx = 0; dx < r; dx++) a += fr[(y * r + dy) * W + x * r + dx]; o[y * w + x] = a / (r * r); }
    return o; });
  const t = st.tempi.map((x) => x - st.tempi[0]);
  const X = new Float32Array(NT * h8 * w8);
  const fr = (k) => { const tt = k * dt; let j = 0; while (j < T - 2 && t[j + 1] < tt) j++;
    if (tt >= t[T - 1]) return [T - 1, T - 1, 0]; const f = Math.max(0, Math.min(1, (tt - t[j]) / Math.max(1e-6, t[j + 1] - t[j]))); return [j, j + 1, f]; };
  const base = new Float32Array(n);
  const val = new Array(NT); for (let k = 0; k < NT; k++) val[k] = fr(k);
  for (let k = 0; k < 3; k++) { const [a, b, f] = val[k]; for (let q = 0; q < n; q++) base[q] += (rid[a][q] * (1 - f) + rid[b][q] * f) / 3; }
  for (let k = 0; k < NT; k++) { const [a, b, f] = val[k], o = k * h8 * w8;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const q = y * w + x; const v = rid[a][q] * (1 - f) + rid[b][q] * f - base[q]; X[o + y * w8 + x] = Math.max(-50, Math.min(400, v)); } }
  return { X, w, h, w8, h8, prima: rid[0] };
}
// tessuto cerebrale sulla prima immagine: 10-70 HU, lontano almeno 2 pixel da osso (> 150 HU) e aria/liquor esterno (< −50 HU)
function tessutoDi(f, w, h) {
  const n = w * h, brutto = new Uint8Array(n), ok = new Uint8Array(n);
  for (let q = 0; q < n; q++) brutto[q] = f[q] > 150 || f[q] < -50 ? 1 : 0;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const q = y * w + x; if (f[q] < 10 || f[q] > 70) continue; let b = 0;
    for (let dy = -2; dy <= 2 && !b; dy++) for (let dx = -2; dx <= 2; dx++) { const yy = y + dy, xx = x + dx; if (yy >= 0 && xx >= 0 && yy < h && xx < w && brutto[yy * w + xx]) { b = 1; break; } }
    ok[q] = b ? 0 : 1; }
  return ok;
}
// mappe di tutti gli strati e volumi, nella stessa forma del calcolo classico (clinici-calcoli.js, perfusione)
export async function perfusioneIA(strati, W, H, opz = {}) {
  const I = await infoModello(), { ort, s } = await carica(), avanza = opz.avanza || (() => {});
  const r = Math.max(1, Math.round(Math.max(W, H) / I.lato)), sc = I.scala;
  const mappe = [];
  // 7/12/2026: modelli 2,5D (perfusione.json «vicini» = V): in ingresso anche gli strati k−V…k+V, ai bordi si ripete
  // l'ultimo; si tengono in memoria solo gli ingressi che servono ancora
  const V = I.vicini || 0, nS = strati.length, cache = new Map();
  const ing = (j) => { j = Math.min(Math.max(j, 0), nS - 1); if (!cache.has(j)) cache.set(j, ingresso(strati[j], W, H, r, I.tempi, I.dt_s)); return cache.get(j); };
  for (let k = 0; k < nS; k++) {
    const g = ing(k);
    let X = g.X;
    if (V) { const parti = []; for (let d = -V; d <= V; d++) parti.push(ing(k + d).X); X = new Float32Array(parti.length * g.X.length); parti.forEach((p, i) => X.set(p, i * g.X.length)); }
    for (const j of [...cache.keys()]) if (j < k - V) cache.delete(j);
    const out = (await s.run({ curve: new ort.Tensor('float32', X, [1, I.tempi * (2 * V + 1), g.h8, g.w8]) })).mappe.data;
    const n = g.w * g.h, m = { cbf: new Float32Array(n), cbv: new Float32Array(n), tmax: new Float32Array(n), mtt: new Float32Array(n), ttp: new Float32Array(n), tessuto: tessutoDi(g.prima, g.w, g.h) };
    const nomi = ['cbf', 'cbv', 'tmax', 'mtt', 'ttp'];
    for (let c = 0; c < 5; c++) { const a = m[nomi[c]], o = c * g.h8 * g.w8; for (let y = 0; y < g.h; y++) for (let x = 0; x < g.w; x++) { const q = y * g.w + x; a[q] = m.tessuto[q] ? out[o + y * g.w8 + x] * sc[c] : 0; } }
    mappe.push(m); avanza(k + 1, nS); await pausa();
  }
  const w = Math.floor(W / r), h = Math.floor(H / r), n = w * h;
  // le mappe di riferimento di UniToBrain hanno il «delay time» (ritardo del residuo, software NLR), non il Tmax: soglie per il
  // delay time di Lin et al. (Radiology 2016): ipoperfusione = delay ≥ 3 s; core = CBF relativo ≤ 30% dentro il delay ≥ 3 s,
  // rispetto al tessuto sano (delay < 2 s)
  const sani = []; mappe.forEach((m) => { for (let q = 0; q < n; q++) if (m.tessuto[q] && m.tmax[q] < 2) sani.push(m.cbf[q]); });
  sani.sort((a, b) => a - b); const cbfSano = sani.length ? sani[sani.length >> 1] : NaN;
  const pxmm2 = (opz.sp?.[0] ?? 0.5) * (opz.sp?.[1] ?? 0.5) * r * r, spessore = opz.spessore ?? 5;
  let vIpo = 0, vCore = 0;
  mappe.forEach((m) => { m.classe = new Uint8Array(n);
    for (let q = 0; q < n; q++) { if (!m.tessuto[q]) continue;
      const ipo = m.tmax[q] >= 3, core = ipo && m.cbf[q] <= 0.3 * cbfSano;
      if (core) { m.classe[q] = 2; vCore++; } else if (ipo) m.classe[q] = 1;
      if (ipo || core) vIpo++; } });
  const mL = (nv) => (nv * pxmm2 * spessore) / 1000, core = mL(vCore), ipo = mL(vIpo);
  return { ia: true, w, h, riduzione: r, mappe, aif: null, vof: null, scalaAif: 1, taratura: 1, tempi: strati[0].tempi, cbfSano, finestra: null, info: I,
    volumi: { core, ipoperfusione: ipo, mismatch: Math.max(0, ipo - core), rapporto: core > 0 ? ipo / core : Infinity } };
}
