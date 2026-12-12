// 28/11/2026: SynthSeg 1.0 nel browser, FACOLTATIVO (si sceglie nel pannello dell'atlante, a seconda del computer).
// Rete di Billot et al. (Medical Image Analysis 2023), codice e modello Apache 2.0, convertita in ONNX con i pesi
// invariati (strumenti_claude/encefalo/synthseg_onnx.py) ed eseguita con onnxruntime-web (MIT) su WebAssembly: la
// WebGPU di onnxruntime non accelera le convoluzioni 3D. Si scarica una volta sola da radio-quiz.it e resta nella
// cache del browser; le immagini non escono dal computer.
// Preparazione come l'originale (predict_synthseg.py): 1 mm, assi R-A-S, TC tra 0 e 80 HU, intensità riportate a 0-1
// tra il percentile 0,5 e il 99,5. La rete gira su tasselli 128×128×128 sovrapposti di 64: ogni voxel prende la
// risposta del tassello in cui è più centrale (provato sul Mac: 97% di voxel uguali al calcolo sul volume intero).

export const VERSIONE = 'synthseg-1.0';
export const CARTELLA = `/modelli-ia/${VERSIONE}/`;
export const CACHE = 'rq-modelli-' + VERSIONE;
export const FILE = ['ort.webgpu.min.mjs', 'ort-wasm-simd-threaded.asyncify.mjs', 'ort-wasm-simd-threaded.asyncify.wasm', 'synthseg.onnx'];
export const DIMENSIONE = 'circa 82 MB';
// canale della rete → etichetta FreeSurfer (stesso ordine di synthseg_segmentation_labels.npy, ordinato)
export const ETICHETTE = [0, 2, 3, 4, 5, 7, 8, 10, 11, 12, 13, 14, 15, 16, 17, 18, 26, 28, 41, 42, 43, 44, 46, 47, 49, 50, 51, 52, 53, 54, 58, 60];
const P = 128, OV = 64;

// ------------------------------------------------------------------ download e cache (come noduli-client.js)
export async function giaScaricato() {
  try { const c = await caches.open(CACHE); for (const f of FILE) if (!(await c.match(CARTELLA + f))) return false; return true; } catch { return false; }
}
export async function scarica(avanza = () => {}) {
  const c = await caches.open(CACHE);
  const teste = await Promise.all(FILE.map((f) => fetch(CARTELLA + f, { method: 'HEAD', cache: 'no-store' }).then((r) => +r.headers.get('content-length') || 0).catch(() => 0)));
  const totale = teste.reduce((a, b) => a + b, 0) || 82e6; let fatto = 0;
  for (const [i, f] of FILE.entries()) {
    if (await c.match(CARTELLA + f)) { fatto += teste[i]; continue; }
    let ultimo = null;
    for (let prova = 1; prova <= 3; prova++) {
      try {
        const r = await fetch(CARTELLA + f, { cache: 'no-store' });
        if (!r.ok) throw new Error(`${f}: HTTP ${r.status}`);
        const rd = r.body.getReader(), pezzi = []; let n = 0;
        for (;;) { const { done, value } = await rd.read(); if (done) break; pezzi.push(value); n += value.length; avanza((fatto + n) / totale, `Scarico SynthSeg: ${Math.round((fatto + n) / 1e6)} di ${Math.round(totale / 1e6)} MB (solo la prima volta)…`); }
        await c.put(CARTELLA + f, new Response(new Blob(pezzi), { headers: { 'Content-Type': r.headers.get('content-type') || 'application/octet-stream' } }));
        fatto += n; ultimo = null; break;
      } catch (e) { ultimo = e; avanza(fatto / totale, `Download interrotto, riprovo (${prova + 1}/3)…`); await new Promise((ok) => setTimeout(ok, 2000 * prova)); }
    }
    if (ultimo) throw ultimo;
  }
}
export async function elimina() { try { (await MOTORE)?.chiudi(); } catch {} MOTORE = null; try { await caches.delete(CACHE); } catch {} }

// circa 1,8 GB di memoria per processo (tassello 128³): 3 con 8 GB o più (navigator.deviceMemory si ferma a 8)
export const quantiWorker = () => { const m = navigator.deviceMemory || 4; return Math.max(1, Math.min(m >= 8 ? 3 : m >= 6 ? 2 : 1, (navigator.hardwareConcurrency || 2) - 1)); };
let MOTORE = null;
async function motore(avanza, quanti = quantiWorker()) {
  if (MOTORE) return MOTORE;
  return (MOTORE = (async () => {
    if (!(await giaScaricato())) throw new Error('SynthSeg non è ancora stato scaricato');
    avanza?.(0, 'Avvio SynthSeg…');
    const modello = await (await (await caches.open(CACHE)).match(CARTELLA + 'synthseg.onnx')).arrayBuffer();
    const liberi = [], attesa = [];
    const avvia = () => new Promise((ok, ko) => {
      const w = new Worker(new URL('./synthseg-worker.js', import.meta.url), { type: 'module' });
      w.onmessage = (e) => { if (e.data.pronto) ok(w); else if (e.data.errore && !w.lavoro) ko(new Error(e.data.errore)); else { const l = w.lavoro; w.lavoro = null; e.data.errore ? l.ko(new Error(e.data.errore)) : l.ok(e.data.uscite[0]); libera(w); } };
      w.onerror = (e) => { const l = w.lavoro; w.lavoro = null; (l?.ko || ko)(new Error(e.message || 'errore del worker (memoria?)')); };
      w.postMessage({ cartella: CARTELLA, modello: modello.slice(0) });
    });
    const libera = (w) => { const p = attesa.shift(); if (p) { w.lavoro = p; w.postMessage({ dati: p.dati, forma: p.forma }, [p.dati.buffer]); } else liberi.push(w); };
    const workers = await Promise.all(Array.from({ length: quanti }, avvia));
    workers.forEach(libera);
    const esegui = (dati, forma) => new Promise((ok, ko) => { const p = { dati, forma, ok, ko }; const w = liberi.shift(); if (w) { w.lavoro = p; w.postMessage({ dati, forma }, [dati.buffer]); } else attesa.push(p); });
    const chiudi = () => { workers.forEach((w) => w.terminate()); MOTORE = null; };
    return { esegui, chiudi, quanti };
  })().catch((e) => { MOTORE = null; throw e; }));
}
export function chiudi() { MOTORE?.then((m) => m.chiudi()).catch(() => {}); MOTORE = null; }

// ------------------------------------------------------------------ griglia 1 mm R-A-S
// vol = volumeDi(si): {W,H,N,dati,assi:[col,row,normale],sp,origine}; voxel (i,j,k) → LPS = origine + i·sp0·A0 + j·sp1·A1 + k·sp2·A2
function inversa3(m) {
  const [a, b, c, d, e, f, g, h, i] = m, A = e * i - f * h, B = -(d * i - f * g), C = d * h - e * g, det = a * A + b * B + c * C;
  return [A / det, -(b * i - c * h) / det, (b * f - c * e) / det, B / det, (a * i - c * g) / det, -(a * f - c * d) / det, C / det, -(a * h - b * g) / det, (a * e - b * d) / det];
}
// punto LPS → indice frazionario del volume (con il gantry inclinato: taglio)
function indiceDi(vol) {
  const { assi: A, sp, origine: o } = vol, tg = vol.taglio || [0, 0, 0];
  const M = [A[0][0] * sp[0], A[1][0] * sp[1], A[2][0] * sp[2] + tg[0], A[0][1] * sp[0], A[1][1] * sp[1], A[2][1] * sp[2] + tg[1], A[0][2] * sp[0], A[1][2] * sp[1], A[2][2] * sp[2] + tg[2]], Mi = inversa3(M);
  return (x, y, z) => { const q0 = x - o[0], q1 = y - o[1], q2 = z - o[2]; return [Mi[0] * q0 + Mi[1] * q1 + Mi[2] * q2, Mi[3] * q0 + Mi[4] * q1 + Mi[5] * q2, Mi[6] * q0 + Mi[7] * q1 + Mi[8] * q2]; };
}
// riquadro LPS [min, max] → volume 1 mm con assi R (−x LPS), A (−y), S (+z); dati[(i·Y + j)·Z + k]
function ricampiona(vol, min, max) {
  const { W, H, N, dati } = vol, WH = W * H, idx = indiceDi(vol);
  const org = [max[0], max[1], min[2]], d = [0, 1, 2].map((c) => Math.max(1, Math.floor(max[c] - min[c]) + 1));
  const out = new Float32Array(d[0] * d[1] * d[2]);
  for (let i = 0, w = 0; i < d[0]; i++) for (let j = 0; j < d[1]; j++) for (let k = 0; k < d[2]; k++, w++) {
    const [x, y, z] = idx(org[0] - i, org[1] - j, org[2] + k);
    if (x < 0 || y < 0 || z < 0 || x > W - 1 || y > H - 1 || z > N - 1) { out[w] = NaN; continue; }
    const a = Math.min(W - 2, x | 0), b = Math.min(H - 2, y | 0), c = Math.min(Math.max(0, N - 2), z | 0), fx = x - a, fy = y - b, fz = N > 1 ? z - c : 0;
    const s = c * WH + b * W + a, t = N > 1 ? s + WH : s;
    const v0 = (dati[s] * (1 - fx) + dati[s + 1] * fx) * (1 - fy) + (dati[s + W] * (1 - fx) + dati[s + W + 1] * fx) * fy;
    const v1 = (dati[t] * (1 - fx) + dati[t + 1] * fx) * (1 - fy) + (dati[t + W] * (1 - fx) + dati[t + W + 1] * fx) * fy;
    out[w] = v0 * (1 - fz) + v1 * fz;
  }
  return { v: out, d, org };
}

// ------------------------------------------------------------------ segmentazione
// riquadro: { min, max } in LPS (mm) dell'encefalo già trovato dal template (si allarga di 15 mm); senza, tutto il volume.
// Restituisce { lab (etichette FreeSurfer), d, org }: il voxel (i, j, k) è nel punto LPS [org0 − i, org1 − j, org2 + k].
export async function segmenta(vol, { ct = false, riquadro = null, avanza = () => {} } = {}) {
  const t0 = Date.now(), idx = indiceDi(vol);
  let min = [1e9, 1e9, 1e9], max = [-1e9, -1e9, -1e9];
  if (riquadro) { min = riquadro.min.map((v) => v - 15); max = riquadro.max.map((v) => v + 15); }
  else {
    const { W, H, N, assi: A, sp, origine: o } = vol;
    for (const i of [0, W - 1]) for (const j of [0, H - 1]) for (const k of [0, N - 1]) for (let c = 0; c < 3; c++) {
      const v = o[c] + i * sp[0] * A[0][c] + j * sp[1] * A[1][c] + k * sp[2] * A[2][c]; min[c] = Math.min(min[c], v); max[c] = Math.max(max[c], v);
    }
  }
  void idx;
  avanza(0.02, 'Preparo l\'esame per SynthSeg (1 mm)…'); await new Promise((r) => setTimeout(r));
  const { v, d, org } = ricampiona(vol, min, max), n = v.length;
  // intensità: TC tra 0 e 80 HU; poi percentili 0,5 e 99,5 → 0-1 (fuori dall'esame: 0)
  if (ct) for (let q = 0; q < n; q++) if (!Number.isNaN(v[q])) v[q] = Math.min(80, Math.max(0, v[q]));
  const cam = []; for (let q = 0; q < n; q += 5) cam.push(Number.isNaN(v[q]) ? 0 : v[q]); cam.sort((a, b) => a - b);
  const p0 = cam[Math.floor(cam.length * 0.005)], p1 = cam[Math.floor(cam.length * 0.995)], s = 1 / Math.max(1e-6, p1 - p0);
  for (let q = 0; q < n; q++) v[q] = Number.isNaN(v[q]) ? 0 : Math.min(1, Math.max(0, (v[q] - p0) * s));
  // tasselli
  const D = d.map((x) => Math.max(x, P)), inizi = (m) => { const st = []; for (let a = 0; a + P < m; a += P - OV) st.push(a); st.push(m - P); return [...new Set(st)]; };
  const lista = []; for (const i of inizi(D[0])) for (const j of inizi(D[1])) for (const k of inizi(D[2])) lista.push([i, j, k]);
  const M = await motore((f, msg) => avanza(0.05, msg));
  const lab = new Uint8Array(n), peso = new Uint8Array(n), YZ = d[1] * d[2];
  const lin = new Uint8Array(P); for (let a = 0; a < P; a++) lin[a] = Math.min(a + 1, P - a);
  let fatti = 0;
  avanza(0.06, `SynthSeg: ${lista.length} parti del volume su ${M.quanti} ${M.quanti === 1 ? 'processo' : 'processi'}…`);
  await Promise.all(lista.map(async ([i0, j0, k0]) => {
    const t = new Float32Array(P * P * P);
    for (let a = 0; a < P; a++) { const i = i0 + a; if (i >= d[0]) continue; for (let b = 0; b < P; b++) { const j = j0 + b; if (j >= d[1]) continue;
      const src = i * YZ + j * d[2], dst = (a * P + b) * P, kk = Math.min(P, d[2] - k0); if (kk > 0) t.set(v.subarray(src + k0, src + k0 + kk), dst); } }
    const l = await M.esegui(t, [P, P, P]);
    for (let a = 0; a < P; a++) { const i = i0 + a; if (i >= d[0]) continue; for (let b = 0; b < P; b++) { const j = j0 + b; if (j >= d[1]) continue; const wab = Math.min(lin[a], lin[b]);
      for (let c = 0; c < P; c++) { const k = k0 + c; if (k >= d[2]) break; const w = Math.min(wab, lin[c]), q = i * YZ + j * d[2] + k; if (w > peso[q]) { peso[q] = w; lab[q] = ETICHETTE[l[(a * P + b) * P + c]]; } } } }
    fatti++; avanza(0.06 + 0.84 * fatti / lista.length, `SynthSeg: parte ${fatti} di ${lista.length}…`);
  }));
  // componente connessa più grande (l'encefalo), come l'originale
  const comp = new Int32Array(n), coda = new Int32Array(n); let best = 0, bestN = 0, id = 0;
  for (let s0 = 0; s0 < n; s0++) {
    if (!lab[s0] || comp[s0]) continue; id++; let te = 0, fi = 0; coda[fi++] = s0; comp[s0] = id;
    while (te < fi) { const q = coda[te++], i = (q / YZ) | 0, j = ((q / d[2]) | 0) % d[1], k = q % d[2];
      for (const r of [i > 0 ? q - YZ : -1, i < d[0] - 1 ? q + YZ : -1, j > 0 ? q - d[2] : -1, j < d[1] - 1 ? q + d[2] : -1, k > 0 ? q - 1 : -1, k < d[2] - 1 ? q + 1 : -1])
        if (r >= 0 && lab[r] && !comp[r]) { comp[r] = id; coda[fi++] = r; } }
    if (fi > bestN) { bestN = fi; best = id; }
  }
  for (let q = 0; q < n; q++) if (comp[q] !== best) lab[q] = 0;
  return { lab, d, org, volume_mL: bestN / 1000, parti: lista.length, ms: Date.now() - t0 };
}
