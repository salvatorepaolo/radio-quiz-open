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
// immagine ridotta (o ingrandita) a w×h con il filtro di Pillow, valori interi 0-255
export function riduci(g, W, H, w, h) {
  const px = pesiPIL(W, w), py = pesiPIL(H, h), tmp = new Float32Array(w * H), a = new Float32Array(w * h);
  for (let y = 0; y < H; y++) for (let x = 0; x < w; x++) { const [i0, ws] = px[x]; let v = 0; for (let k = 0; k < ws.length; k++) v += g[y * W + i0 + k] * ws[k]; tmp[y * w + x] = Math.round(Math.max(0, Math.min(255, v))); }
  for (let y = 0; y < h; y++) { const [j0, ws] = py[y]; for (let x = 0; x < w; x++) { let v = 0; for (let k = 0; k < ws.length; k++) v += tmp[(j0 + k) * w + x] * ws[k]; a[y * w + x] = Math.round(Math.max(0, Math.min(255, v))); } }
  return a;
}
// 512×512 come nell'addestramento (lato lungo 512 con il filtro di Pillow, al centro), poi z-score sui pixel non nulli
export function ingresso(g, W, H, L = 512) {
  const sc = L / Math.max(W, H), w = Math.max(1, Math.round(W * sc)), h = Math.max(1, Math.round(H * sc)), x0 = (L - w) >> 1, y0 = (L - h) >> 1;
  const r = riduci(g, W, H, w, h), a = new Float32Array(L * L);
  for (let y = 0; y < h; y++) a.set(r.subarray(y * w, (y + 1) * w), (y0 + y) * L + x0);
  let sm = 0, sq = 0, c = 0; for (const v of a) if (v > 0) { sm += v; sq += v * v; c++; }
  const mu = c ? sm / c : 0, sd = c ? Math.sqrt(Math.max(0, sq / c - mu * mu)) : 1;
  for (let j = 0; j < a.length; j++) a[j] = (a[j] - mu) / (sd + 1e-6);
  return a;
}
// riquadro della mano (2/1/2027, come strumenti_claude/eta_ossea/ritaglio.py): soglia di Otsu sull'immagine a lato lungo 512,
// maschera allargata di 8 pixel, componente più grande (4-vicini), margine del 4%; sotto il 3% dell'immagine non si ritaglia. Lascia fuori marcatori, bordi, campo vuoto
// e l'eventuale seconda mano staccata. In pixel dell'immagine data: { x0, y0, x1, y1 } (x1, y1 esclusi)
export function riquadroMano(g, W, H) {
  const sc = Math.min(1, 512 / Math.max(W, H)), w = Math.max(1, Math.round(W * sc)), h = Math.max(1, Math.round(H * sc)), a = riduci(g, W, H, w, h), n = w * h, R = 8;
  const isto = new Float64Array(256); for (const v of a) isto[v]++;
  let tot = 0; for (let i = 0; i < 256; i++) tot += i * isto[i];
  let w0 = 0, s0 = 0, best = -1, t = 0;
  for (let i = 0; i < 256; i++) { w0 += isto[i]; if (!w0) continue; const w1 = n - w0; if (!w1) break; s0 += i * isto[i]; const d = s0 / w0 - (tot - s0) / w1, v = w0 * w1 * d * d; if (v > best) { best = v; t = i; } }
  const o = new Uint8Array(n), m = new Uint8Array(n);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (a[y * w + x] > t) for (let q = Math.max(0, x - R); q <= Math.min(w - 1, x + R); q++) o[y * w + q] = 1;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (o[y * w + x]) for (let q = Math.max(0, y - R); q <= Math.min(h - 1, y + R); q++) m[q * w + x] = 1;
  const pila = new Int32Array(n); let mig = null;
  for (let s = 0; s < n; s++) {
    if (!m[s]) continue;
    let c = 0, k = 0, x0 = w, y0 = h, x1 = -1, y1 = -1; pila[c++] = s; m[s] = 0;
    while (c) {
      const p = pila[--c], y = (p / w) | 0, x = p - y * w; k++;
      if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y;
      if (x && m[p - 1]) { m[p - 1] = 0; pila[c++] = p - 1; } if (x < w - 1 && m[p + 1]) { m[p + 1] = 0; pila[c++] = p + 1; }
      if (y && m[p - w]) { m[p - w] = 0; pila[c++] = p - w; } if (y < h - 1 && m[p + w]) { m[p + w] = 0; pila[c++] = p + w; }
    }
    if (!mig || k > mig.k) mig = { k, x0, y0, x1: x1 + 1, y1: y1 + 1 };
  }
  if (!mig || mig.k < 0.03 * n) return { x0: 0, y0: 0, x1: W, y1: H };
  const b = Math.round(0.04 * Math.max(w, h)), f = (v, max) => Math.max(0, Math.min(max, Math.round(v / sc)));
  return { x0: f(mig.x0 - b, W), y0: f(mig.y0 - b, H), x1: f(mig.x1 + b, W), y1: f(mig.y1 + b, H) };
}
// parte dell'immagine ruotata di 0, 90, 180 o 270 gradi in senso orario: { g, W, H }
export function ritaglia(g, W, H, r, giri = 0) {
  const w = r.x1 - r.x0, h = r.y1 - r.y0, q = ((giri % 4) + 4) % 4, w2 = q % 2 ? h : w, h2 = q % 2 ? w : h, o = new Uint8ClampedArray(w * h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const X = q === 0 ? x : q === 1 ? h - 1 - y : q === 2 ? w - 1 - x : y, Y = q === 0 ? y : q === 1 ? x : q === 2 ? h - 1 - y : w - 1 - x;
    o[Y * w2 + X] = g[(r.y0 + y) * W + r.x0 + x];
  }
  return { g: o, W: w2, H: h2 };
}
// stima in mesi da un'immagine 0-255 (la rete fa anche la media con l'immagine specchiata)
export async function stimaPixel(g, W, H, maschio) {
  const { ort, s } = await carica();
  const r = await s.run({ immagine: new ort.Tensor('float32', ingresso(g, W, H), [1, 1, 512, 512]), sesso: new ort.Tensor('float32', new Float32Array([maschio ? 1 : 0]), [1, 1]) });
  return r.eta_ossea_mesi.data[0];
}
export const stimaIA = (img, wc, ww, maschio, inverti = false) => stimaPixel(pixelVisti(img, wc, ww, inverti), img.cols, img.rows, maschio);
