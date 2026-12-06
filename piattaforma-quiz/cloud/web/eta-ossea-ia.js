// Età ossea automatica (5/12/2026): rete neurale con il metodo di Deeplasia (Rassmann et al., Pediatr Radiol 2024),
// riaddestrata da radio-quiz sul dataset RSNA Pediatric Bone Age (Halabi et al., Radiology 2019; età ossee di Greulich
// e Pyle). Gira tutta nel browser con onnxruntime-web (MIT): l'immagine non esce dal computer. Licenza NON commerciale
// (dati RSNA e metodo Deeplasia): solo sul sito gratuito e nel visualizzatore client, non nelle installazioni aziendali.
// Ingresso come nell'addestramento (strumenti_claude/eta_ossea/addestra.py): l'immagine come la si vede (finestra
// attuale, 0-255), lato lungo 512 px al centro di un quadrato 512×512 nero, z-score sui pixel diversi da zero.
const BASE = '/lib/eta-ossea/';
let sessione = null, info = null;
export const BIBLIO_IA = [
  ['Rassmann S. et al. Deeplasia: deep learning for bone age assessment validated on skeletal dysplasias. Pediatr Radiol 2024;54:82-95 (metodo della rete).', '10.1007/s00247-023-05789-1'],
  ['Halabi S.S. et al. The RSNA Pediatric Bone Age Machine Learning Challenge. Radiology 2019;290:498-503 (dati di addestramento, età ossee di Greulich e Pyle).', '10.1148/radiol.2018180736'],
  ['Tan M., Le Q.V. EfficientNet: rethinking model scaling for convolutional neural networks. ICML 2019 (rete di base).', '10.48550/arXiv.1905.11946'],
];
export async function infoModello() {
  if (info) return info;
  const r = await fetch(BASE + 'eta-ossea.json'); if (!r.ok) throw new Error('modello non disponibile'); return (info = await r.json());
}
async function carica() {
  if (sessione) return sessione;
  const ort = await import('./lib/ort/ort.wasm.min.mjs');
  ort.env.wasm.wasmPaths = '/lib/ort/'; ort.env.wasm.numThreads = self.crossOriginIsolated ? Math.min(4, navigator.hardwareConcurrency || 1) : 1;
  sessione = { ort, s: await ort.InferenceSession.create(BASE + 'eta-ossea.onnx', { executionProviders: ['wasm'] }) };
  return sessione;
}
// pixel come si vedono: finestra (wc, ww), MONOCHROME1 e «inverti» come nel disegno; RGB → luminanza
export function pixelVisti(img, wc, ww, inverti = false) {
  const n = img.rows * img.cols, out = new Uint8ClampedArray(n), s = img.slope ?? 1, b = img.inter ?? 0, lo = wc - ww / 2, inv = inverti !== !!img.mono1;
  for (let j = 0; j < n; j++) {
    const v = img.rgb ? 0.299 * img.pix[3 * j] + 0.587 * img.pix[3 * j + 1] + 0.114 * img.pix[3 * j + 2] : img.pix[j] * s + b;
    const g = Math.max(0, Math.min(255, ((v - lo) / Math.max(1e-6, ww)) * 255)); out[j] = inv ? 255 - g : g;
  }
  return out;
}
// pesi del filtro triangolare come Pillow (resize BILINEAR, con antialias quando si riduce): per ogni pixel di uscita
// il primo pixel di ingresso e i pesi normalizzati
function pesiPIL(inN, outN) {
  const scala = inN / outN, fs = Math.max(scala, 1), sup = fs, r = [];
  for (let x = 0; x < outN; x++) {
    const c = (x + 0.5) * scala, x0 = Math.max(Math.trunc(c - sup + 0.5), 0), x1 = Math.min(Math.trunc(c + sup + 0.5), inN), w = [];
    let t = 0; for (let i = x0; i < x1; i++) { const v = Math.max(0, 1 - Math.abs((i - c + 0.5) / fs)); w.push(v); t += v; }
    r.push([x0, w.map((v) => (t ? v / t : 0))]);
  }
  return r;
}
// 512×512 come nell'addestramento (lato lungo 512 con il filtro di Pillow, al centro), poi z-score sui pixel non nulli
export function ingresso(g, W, H, L = 512) {
  const sc = L / Math.max(W, H), w = Math.max(1, Math.round(W * sc)), h = Math.max(1, Math.round(H * sc)), x0 = (L - w) >> 1, y0 = (L - h) >> 1;
  const px = pesiPIL(W, w), py = pesiPIL(H, h), tmp = new Float32Array(w * H), a = new Float32Array(L * L);
  for (let y = 0; y < H; y++) for (let x = 0; x < w; x++) { const [i0, ws] = px[x]; let v = 0; for (let k = 0; k < ws.length; k++) v += g[y * W + i0 + k] * ws[k]; tmp[y * w + x] = Math.round(Math.max(0, Math.min(255, v))); }
  for (let y = 0; y < h; y++) { const [j0, ws] = py[y]; for (let x = 0; x < w; x++) { let v = 0; for (let k = 0; k < ws.length; k++) v += tmp[(j0 + k) * w + x] * ws[k]; a[(y0 + y) * L + x0 + x] = Math.round(Math.max(0, Math.min(255, v))); } }
  let sm = 0, sq = 0, c = 0; for (const v of a) if (v > 0) { sm += v; sq += v * v; c++; }
  const mu = c ? sm / c : 0, sd = c ? Math.sqrt(Math.max(0, sq / c - mu * mu)) : 1;
  for (let j = 0; j < a.length; j++) a[j] = (a[j] - mu) / (sd + 1e-6);
  return a;
}
// stima in mesi (la rete fa anche la media con l'immagine specchiata)
export async function stimaIA(img, wc, ww, maschio, inverti = false) {
  const { ort, s } = await carica();
  const x = ingresso(pixelVisti(img, wc, ww, inverti), img.cols, img.rows);
  const r = await s.run({ immagine: new ort.Tensor('float32', x, [1, 1, 512, 512]), sesso: new ort.Tensor('float32', new Float32Array([maschio ? 1 : 0]), [1, 1]) });
  return r.eta_ossea_mesi.data[0];
}
