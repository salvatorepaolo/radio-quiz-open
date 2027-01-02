// Fratture in radiografia con IA (12/12/2026): rete tipo CenterNet su EfficientNet-B0 (torchvision, BSD-3), addestrata da
// radio-quiz su GRAZPEDWRI-DX (Nagy et al., Sci Data 2022) e FracAtlas (Abedeen et al., Sci Data 2023), entrambi CC BY 4.0.
// Gira tutta nel browser con onnxruntime-web (MIT): l'immagine non esce dal computer. Codice di addestramento in
// strumenti_claude/fratture/ (rete.py, addestra.py). Strumento didattico: segnala zone da guardare, non fa diagnosi.
// Ingresso come nell'addestramento: valori dell'immagine (MONOCHROME1 invertita, RGB → luminanza) portati a 0-255 tra il
// percentile 0,5 e 99,5 (come prepara.py per i PNG a 16 bit; la finestra a schermo non conta), lato lungo 640 px al centro di
// un quadrato 640×640 nero, valori /255. Uscite a passo 8: hm (probabilità del centro), wh (log dimensioni/8), off (scarto).
const BASE = '/modelli-ia/fratture-v1/';
const L = 640, PASSO = 8;
let sessione = null, info = null;
// modello e metadati salvati alla prima apertura in una cache del browser: dopo, la rete funziona anche senza connessione
// (visualizzatore client installato: client/sw.js legge /modelli-ia/ dalle cache)
const CACHE = 'rq-modelli-fratture-v1';
let vecchie = false;
async function prendi(f) {
  const url = BASE + f;
  try { if (!vecchie) { vecchie = true; for (const k of await caches.keys()) if (k.startsWith('rq-modelli-fratture-') && k !== CACHE) await caches.delete(k); }
    const c = await caches.open(CACHE), g = await c.match(url); if (g) return g;
    const r = await fetch(url); if (r.ok) await c.put(url, r.clone()); return r; }
  catch { return fetch(url); }   // cache non disponibile (navigazione privata): solo rete
}
export const BIBLIO_FR = [
  ['Nagy E. et al. A pediatric wrist trauma X-ray dataset (GRAZPEDWRI-DX) for machine learning. Sci Data 2022;9:222 (dati di addestramento, CC BY 4.0).', '10.1038/s41597-022-01328-z'],
  ['Abedeen I. et al. FracAtlas: a dataset for fracture classification, localization and segmentation of musculoskeletal radiographs. Sci Data 2023;10:521 (dati di addestramento, CC BY 4.0).', '10.1038/s41597-023-02432-4'],
  ['Zhou X., Wang D., Krähenbühl P. Objects as points. arXiv 2019 (metodo di rilevamento, CenterNet).', '10.48550/arXiv.1904.07850'],
  ['Tan M., Le Q.V. EfficientNet: rethinking model scaling for convolutional neural networks. ICML 2019 (rete di base).', '10.48550/arXiv.1905.11946'],
];
export async function infoModello() {
  if (info) return info;
  const r = await prendi('fratture.json'); if (!r.ok) throw new Error('modello non disponibile'); return (info = await r.json());
}
async function carica() {
  if (sessione) return sessione;
  const ort = await import('./lib/ort/ort.wasm.min.mjs');
  ort.env.wasm.wasmPaths = '/lib/ort/'; ort.env.wasm.numThreads = self.crossOriginIsolated ? Math.min(4, navigator.hardwareConcurrency || 1) : 1;
  const r = await prendi('fratture.onnx'); if (!r.ok) throw new Error('modello non disponibile');
  sessione = { ort, s: await ort.InferenceSession.create(new Uint8Array(await r.arrayBuffer()), { executionProviders: ['wasm'] }) };
  return sessione;
}
// filtro triangolare come Pillow (resize BILINEAR con antialias in riduzione), come nell'addestramento
function pesiPIL(inN, outN) {
  const scala = inN / outN, fs = Math.max(scala, 1), r = [];
  for (let x = 0; x < outN; x++) {
    const c = (x + 0.5) * scala, x0 = Math.max(Math.trunc(c - fs + 0.5), 0), x1 = Math.min(Math.trunc(c + fs + 0.5), inN), w = [];
    let t = 0; for (let i = x0; i < x1; i++) { const v = Math.max(0, 1 - Math.abs((i - c + 0.5) / fs)); w.push(v); t += v; }
    r.push([x0, w.map((v) => (t ? v / t : 0))]);
  }
  return r;
}
// quadrato L×L: lato lungo L, immagine al centro, bordi neri, valori 0..1; restituisce anche scala e scarti per tornare indietro
export function ingresso(g, W, H) {
  const sc = L / Math.max(W, H), w = Math.max(1, Math.round(W * sc)), h = Math.max(1, Math.round(H * sc)), x0 = (L - w) >> 1, y0 = (L - h) >> 1;
  const px = pesiPIL(W, w), py = pesiPIL(H, h), tmp = new Float32Array(w * H), a = new Float32Array(L * L);
  for (let y = 0; y < H; y++) for (let x = 0; x < w; x++) { const [i0, ws] = px[x]; let v = 0; for (let k = 0; k < ws.length; k++) v += g[y * W + i0 + k] * ws[k]; tmp[y * w + x] = Math.round(Math.max(0, Math.min(255, v))); }
  for (let y = 0; y < h; y++) { const [j0, ws] = py[y]; for (let x = 0; x < w; x++) { let v = 0; for (let k = 0; k < ws.length; k++) v += tmp[(j0 + k) * w + x] * ws[k]; a[(y0 + y) * L + x0 + x] = Math.round(Math.max(0, Math.min(255, v))) / 255; } }
  return { a, sc, x0, y0 };
}
const iou = (a, b) => {
  const ix = Math.max(0, Math.min(a.x2, b.x2) - Math.max(a.x1, b.x1)), iy = Math.max(0, Math.min(a.y2, b.y2) - Math.max(a.y1, b.y1)), I = ix * iy;
  const U = (a.x2 - a.x1) * (a.y2 - a.y1) + (b.x2 - b.x1) * (b.y2 - b.y1) - I; return U > 0 ? I / U : 0;
};
// picchi 3×3 della mappa, i primi k sopra la soglia, NMS 0,4 (come rete.py: decodifica)
export function decodifica(hm, wh, off, G, soglia = 0.05, k = 20) {
  const N = G * G, pic = [];
  for (let i = 0; i < N; i++) {
    const v = hm[i]; if (v < soglia) continue;
    const y = (i / G) | 0, x = i - y * G; let max = true;
    for (let dy = -1; dy <= 1 && max; dy++) for (let dx = -1; dx <= 1; dx++) {
      const yy = y + dy, xx = x + dx; if (yy < 0 || xx < 0 || yy >= G || xx >= G) continue;
      if (hm[yy * G + xx] > v) { max = false; break; }
    }
    if (max) pic.push([v, i]);
  }
  pic.sort((a, b) => b[0] - a[0]);
  const scat = [];
  for (const [v, i] of pic.slice(0, k)) {
    const y = (i / G) | 0, x = i - y * G;
    const cx = (x + off[i]) * PASSO, cy = (y + off[N + i]) * PASSO, w = Math.exp(wh[i]) * PASSO, h = Math.exp(wh[N + i]) * PASSO;
    scat.push({ x1: cx - w / 2, y1: cy - h / 2, x2: cx + w / 2, y2: cy + h / 2, p: v });
  }
  const tenuti = [];
  for (const b of scat) if (tenuti.every((u) => iou(b, u) < 0.4)) tenuti.push(b);
  return tenuti;
}
// 0-255 tra i percentili 0,5 e 99,5 dei valori dell'immagine (su un campione di al massimo ~200.000 pixel)
export function pixelNormalizzati(img) {
  const n = img.rows * img.cols, v = new Float32Array(n), s = img.slope ?? 1, b = img.inter ?? 0;
  for (let j = 0; j < n; j++) v[j] = img.rgb ? 0.299 * img.pix[3 * j] + 0.587 * img.pix[3 * j + 1] + 0.114 * img.pix[3 * j + 2] : img.pix[j] * s + b;
  const passo = Math.max(1, Math.floor(n / 200000)), c = []; for (let j = 0; j < n; j += passo) c.push(v[j]);
  const ord = Float32Array.from(c).sort(), q = (f) => ord[Math.min(ord.length - 1, Math.max(0, Math.round(f * (ord.length - 1))))];
  const lo = q(0.005), hi = q(0.995), d = Math.max(hi - lo, 1), out = new Uint8ClampedArray(n), inv = !img.rgb && !!img.mono1;
  for (let j = 0; j < n; j++) { const g = Math.max(0, Math.min(255, ((v[j] - lo) / d) * 255)); out[j] = inv ? 255 - g : g; }
  return out;
}
// Sede nel polso (2/1/2027, strumenti_claude/fratture/sede.py): MobileNetV3 piccola che dice se la zona è nel radio distale o
// nell'ulna distale (addestrata sulle classificazioni AO di GRAZPEDWRI-DX). Ingresso 3×160×160 per zona: ritaglio attorno al
// riquadro, immagine intera, maschera del riquadro. Propone solo sopra la sua soglia; se il file manca, nessuna proposta.
const LS = 160;
let sede = null, infoS = null;   // sede.json a parte: fratture.json è già salvato nei browser e non si riscarica
export function ingressoSede(a, b) {
  const o = new Float32Array(3 * LS * LS), cx = (b.x1 + b.x2) / 2, cy = (b.y1 + b.y2) / 2, l = Math.max(2.5 * Math.max(b.x2 - b.x1, b.y2 - b.y1), 0.2 * L) / 2, f = LS / L;
  const campiona = (k, x0, y0, passo) => {
    for (let y = 0; y < LS; y++) for (let x = 0; x < LS; x++) {
      const u = x0 + (x + 0.5) * passo, v = y0 + (y + 0.5) * passo; if (u < 0 || v < 0 || u >= L || v >= L) continue;
      const i = Math.floor(u - 0.5), j = Math.floor(v - 0.5), du = u - 0.5 - i, dv = v - 0.5 - j, p = (yy, xx) => a[Math.max(0, Math.min(L - 1, yy)) * L + Math.max(0, Math.min(L - 1, xx))];
      o[k * LS * LS + y * LS + x] = (p(j, i) * (1 - du) + p(j, i + 1) * du) * (1 - dv) + (p(j + 1, i) * (1 - du) + p(j + 1, i + 1) * du) * dv;
    }
  };
  campiona(0, cx - l, cy - l, (2 * l) / LS); campiona(1, 0, 0, 1 / f);
  for (let y = Math.max(0, Math.trunc(b.y1 * f)); y <= Math.min(LS - 1, Math.trunc(b.y2 * f)); y++) for (let x = Math.max(0, Math.trunc(b.x1 * f)); x <= Math.min(LS - 1, Math.trunc(b.x2 * f)); x++) o[2 * LS * LS + y * LS + x] = 1;
  return o;
}
async function proponiSede(ort, a, zone) {
  if (!zone.length) return;
  try {
    if (!infoS) { const r = await prendi('sede.json'); if (!r.ok) return; infoS = await r.json(); }
    const S = infoS;
    if (!sede) { const r = await prendi('sede.onnx'); if (!r.ok) return; sede = await ort.InferenceSession.create(new Uint8Array(await r.arrayBuffer()), { executionProviders: ['wasm'] }); }
    const x = new Float32Array(zone.length * 3 * LS * LS); zone.forEach((b, i) => x.set(ingressoSede(a, b), i * 3 * LS * LS));
    const p = (await sede.run({ zone: new ort.Tensor('float32', x, [zone.length, 3, LS, LS]) })).p.data;
    zone.forEach((b, i) => { const q = [0, 1, 2].map((k) => p[3 * i + k]), k = q.indexOf(Math.max(...q)); b.proposta = k < 2 && q[k] >= S.soglia ? S.classi[k] : ''; });
  } catch (e) { console.warn('sede non proposta', e); }
}
// osso proposto per riquadri spostati o aggiunti a mano (in pixel dell'immagine originale)
export async function sedePerRiquadri(img, riquadri) {
  const { ort } = await carica(), { a, sc, x0, y0 } = ingresso(pixelNormalizzati(img), img.cols, img.rows);
  const z = riquadri.map((b) => ({ x1: b.x1 * sc + x0, y1: b.y1 * sc + y0, x2: b.x2 * sc + x0, y2: b.y2 * sc + y0 }));
  await proponiSede(ort, a, z); return z.map((b) => b.proposta || '');
}
// riquadri in pixel dell'immagine originale (colonne, righe), con il punteggio p e, nel polso, la sede proposta
export async function cercaFratture(img, conSede = true) {
  const { ort, s } = await carica(), inf = await infoModello();
  const { a, sc, x0, y0 } = ingresso(pixelNormalizzati(img), img.cols, img.rows);
  const r = await s.run({ immagine: new ort.Tensor('float32', a, [1, 1, L, L]) });
  if (self.__frDebug) { let mx = 0; for (const v of r.hm.data) mx = Math.max(mx, v); let sm = 0, nz = 0; for (const v of a) { sm += v; if (v > 0) nz++; } self.__frDebug = { mx, media: sm / a.length, nz, sc, x0, y0, W: img.cols, H: img.rows, mod: img.modalita, rgb: !!img.rgb, mono1: !!img.mono1, slope: img.slope, inter: img.inter, tipo: img.pix?.constructor?.name, a: Array.from(a) }; }
  const G = L / PASSO, soglia = Math.min(inf.soglia_bassa ?? 0.2, 0.1);
  const zone = decodifica(r.hm.data, r.wh.data, r.off.data, G, soglia).filter((b) => b.p >= soglia);
  if (conSede) await proponiSede(ort, a, zone);
  return zone.map((b) => ({
    x1: Math.max(0, (b.x1 - x0) / sc), y1: Math.max(0, (b.y1 - y0) / sc), x2: Math.min(img.cols, (b.x2 - x0) / sc), y2: Math.min(img.rows, (b.y2 - y0) / sc), p: b.p, proposta: b.proposta || '' }));
}
