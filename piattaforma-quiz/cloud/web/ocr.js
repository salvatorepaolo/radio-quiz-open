/* ============================================================
   OCR nel browser per il controllo dell'anonimato (Fase 2, 28/11/2026).
   Stesse regole di strumenti/anonimato_ocr.py (Tesseract sul Mac): immagine e negativo, testo sparso (psm 11),
   confidenza minima 0,5, righe «sospette» se contengono nomi propri, date, codici fiscali, numeri lunghi o parole
   di strutture e persone. Tutto gira sul computer del docente con Tesseract.js (Apache-2.0) e i modelli ita+eng
   serviti dal sito (lib/ocr): nessuna immagine esce dal browser. Restituisce solo FORME MASCHERATE
   (lettere → a, cifre → 9) e le zone da coprire, mai il testo letto.
   ============================================================ */
const BASE = new URL('./lib/ocr/', import.meta.url).href;
const BENIGNE = /^(?:[LRDSXAPHFI]{1,3}|DX|SX|PA|AP|LL|LAT|MLO|CC|RCC|LCC|RMLO|LMLO|CM|MM|KV|MAS|HU|SUP|INF|ANT|POST|TRASV|LONG|SAG|COR|AX|DIST|PROX|\d+(?:[.,]\d+)?\s*(?:CM|MM|%|DB|HZ|MHZ|S|MS|KV|MAS)?)$/i;
const SOSP = /ospedal|presidio|policlinic|azienda|\basp\b|\baou?\b|\basl\b|irccs|clinica|casa di cura|dott|dr\.|prof\.|cannizzaro|garibaldi|via |viale|piazza|tel|@|\d{1,2}[/.-]\d{1,2}[/.-]\d{2,4}|[A-Z]{6}\d{2}[A-Z]\d{2}[A-Z]\d{3}[A-Z]|\d{6,}|\bnato|\bnata|\bpaz|anni\b|sesso|\bid\b|esame|referto|radiolog|tecnico|tsrm/i;
const NOMI = /[A-ZÀ-Ý][a-zà-ÿ]{2,}\s+[A-ZÀ-Ý][a-zà-ÿ]{2,}|[A-Z]{3,}\s+[A-Z]{3,}/;
export const maschera = (t) => String(t).replace(/\d/g, '9').replace(/[A-Za-zÀ-ÿ]/g, 'a');
/** riga di testo letta → null (da ignorare) oppure { forma, sospetto } */
export function valutaRiga(testo, conf) {
  const t = String(testo || '').trim();
  if (conf < 0.5 || t.length < 3 || BENIGNE.test(t)) return null;
  return { forma: maschera(t), sospetto: SOSP.test(t) || NOMI.test(t) };
}

let pronto = null;
function script(src) {
  return new Promise((ok, ko) => { const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = () => ko(new Error('OCR non caricato')); document.head.append(s); });
}
/** prepara (una volta) il lavoratore Tesseract con i modelli italiano e inglese */
export function prepara() {
  pronto ||= (async () => {
    if (!globalThis.Tesseract) await script(BASE + 'tesseract.min.js');
    const T = globalThis.Tesseract;
    // motore con SIMD (tutti i browser recenti), altrimenti quello semplice: due soli file nel sito
    const crea = (core) => T.createWorker(['ita', 'eng'], T.OEM.LSTM_ONLY, { workerPath: BASE + 'worker.min.js', corePath: BASE + core, langPath: BASE.replace(/\/$/, ''), gzip: false, workerBlobURL: false });
    let w; try { w = await crea('tesseract-core-simd-lstm.wasm.js'); } catch { w = await crea('tesseract-core-lstm.wasm.js'); }
    await w.setParameters({ tessedit_pageseg_mode: T.PSM.SPARSE_TEXT });
    return w;
  })().catch((e) => { pronto = null; throw e; });
  return pronto;
}
export async function chiudi() { if (!pronto) return; try { (await pronto).terminate(); } catch {} pronto = null; }

// immagine decodificata (rows, cols, pix, mono1) → tela in scala di grigi, finestra tra i percentili 1 e 99,7,
// ingrandita ×2 se piccola (come anonimato_ocr.py); negativo a parte
function tela(img, negativo) {
  const { rows: H, cols: W, pix, mono1 } = img;
  const campioni = []; const passo = Math.max(1, Math.floor(pix.length / 200000));
  for (let i = 0; i < pix.length; i += passo) campioni.push(pix[i]);
  campioni.sort((a, b) => a - b);
  let lo = campioni[Math.floor(campioni.length * 0.01)], hi = campioni[Math.min(campioni.length - 1, Math.floor(campioni.length * 0.997))];
  if (!(hi > lo)) { lo = campioni[0]; hi = campioni[campioni.length - 1] || lo + 1; }
  const k = Math.max(W, H) < 1200 ? 2 : 1;
  const c0 = document.createElement('canvas'); c0.width = W; c0.height = H;
  const x0 = c0.getContext('2d'), id = x0.createImageData(W, H), d = id.data;
  for (let i = 0; i < W * H; i++) {
    let v = Math.max(0, Math.min(255, ((pix[i] - lo) / (hi - lo)) * 255));
    if (mono1) v = 255 - v; if (negativo) v = 255 - v;
    d[i * 4] = d[i * 4 + 1] = d[i * 4 + 2] = v; d[i * 4 + 3] = 255;
  }
  x0.putImageData(id, 0, 0);
  if (k === 1) return { cv: c0, k };
  const c = document.createElement('canvas'); c.width = W * k; c.height = H * k;
  c.getContext('2d').drawImage(c0, 0, 0, c.width, c.height);
  return { cv: c, k };
}
/** OCR di un'immagine decodificata (non a colori): { righe: [{ forma, sospetto, conf }], zone: [{x0,y0,x1,y1}] }.
 *  zone: riquadri (coordinate del file) delle righe sospette, da coprire */
export async function leggi(img) {
  if (!img?.pix || img.rgb) return { righe: [], zone: [] };
  const w = await prepara(), righe = [], zone = [], visti = new Set();
  for (const neg of [false, true]) {
    const { cv, k } = tela(img, neg);
    const { data } = await w.recognize(cv, {}, { blocks: true, text: false });
    for (const b of data.blocks || []) for (const p of b.paragraphs || []) for (const l of p.lines || []) {
      const parole = (l.words || []).filter((x) => String(x.text || '').trim());
      if (!parole.length) continue;
      const testo = parole.map((x) => x.text.trim()).join(' '), conf = parole.reduce((n, x) => n + (x.confidence || 0), 0) / parole.length / 100;
      const chiave = testo.toLowerCase(); if (visti.has(chiave)) continue; visti.add(chiave);
      const v = valutaRiga(testo, conf); if (!v) continue;
      righe.push({ ...v, conf: Math.round(conf * 100) / 100 });
      if (v.sospetto) { const bb = l.bbox, m = 4; zone.push({ x0: Math.max(0, Math.floor(bb.x0 / k) - m), y0: Math.max(0, Math.floor(bb.y0 / k) - m), x1: Math.min(img.cols - 1, Math.ceil(bb.x1 / k) + m), y1: Math.min(img.rows - 1, Math.ceil(bb.y1 / k) + m) }); }
    }
  }
  return { righe, zone };
}
