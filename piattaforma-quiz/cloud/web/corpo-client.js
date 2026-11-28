// 28/11/2026: atlante del corpo nel visualizzatore gratuito, calcolato SU RICHIESTA su questo computer.
// Modelli TotalSegmentator (Wasserthal et al., Radiology: AI 2023), compito «total», licenza Apache-2.0: «veloce» a 6 mm
// e «preciso» a 3 mm, convertiti in ONNX con l'etichetta calcolata dentro il modello (strumenti_claude/corpo/
// esporta_corpo_onnx.py) e compressi in int8 (quantizza_corpo.py). Si eseguono con onnxruntime-web (MIT) su WebAssembly,
// in più processi in parallelo (un worker per processore libero, secondo la memoria): la WebGPU di onnxruntime non
// accelera le convoluzioni 3D. Si scaricano una volta da radio-quiz.it e restano nella cache; le immagini non escono.
// Preparazione come TotalSegmentator + nnU-Net: assi R-A-S (array S, A, R), griglia isotropa, interpolazione lineare,
// HU tagliati ai percentili 0,5-99,5 del dataset e normalizzati con media e deviazione standard; finestre sovrapposte di
// metà, ogni voxel dalla finestra in cui è più centrale. Verificato in Python (corpo_riferimento.py) contro la
// segmentazione calcolata sul Mac.

export const VERSIONE = 'corpo-ts-v1';
export const CARTELLA = `/modelli-ia/${VERSIONE}/`;
const ORT = ['ort.webgpu.min.mjs', 'ort-wasm-simd-threaded.asyncify.mjs', 'ort-wasm-simd-threaded.asyncify.wasm'];
export const MODELLI = {
  veloce: { nome: 'Veloce (6 mm)', file: 'ts6mm.onnx', mm: 6, patch: [64, 64, 64], mb: 49, memoria: 0.4,
    int: { lo: -1002, hi: 1584, media: -50.4849524394411, ds: 505.81990262489825 },
    pro: 'pochi secondi su qualunque computer recente; poca memoria (circa 0,4 GB per processo)',
    contro: 'griglia di 6 mm: organi, vertebre e vasi grandi bene, coste e strutture sottili approssimative' },
  preciso: { nome: 'Preciso (3 mm)', file: 'ts3mm.onnx', mm: 3, patch: [112, 112, 128], mb: 49, memoria: 1.8,
    int: { lo: -1004, hi: 1588, media: -50.38697721419439, ds: 503.39235619144 },
    pro: 'come nei casi del sito: coste, vasi e vertebre più precisi',
    contro: 'da 1 a 5 minuti secondo il computer; circa 1,8 GB di memoria per processo' },
};
export const ETICHETTE = ["", "spleen", "kidney_right", "kidney_left", "gallbladder", "liver", "stomach", "pancreas", "adrenal_gland_right", "adrenal_gland_left", "lung_upper_lobe_left", "lung_lower_lobe_left", "lung_upper_lobe_right", "lung_middle_lobe_right", "lung_lower_lobe_right", "esophagus", "trachea", "thyroid_gland", "small_bowel", "duodenum", "colon", "urinary_bladder", "prostate", "kidney_cyst_left", "kidney_cyst_right", "sacrum", "vertebrae_S1", "vertebrae_L5", "vertebrae_L4", "vertebrae_L3", "vertebrae_L2", "vertebrae_L1", "vertebrae_T12", "vertebrae_T11", "vertebrae_T10", "vertebrae_T9", "vertebrae_T8", "vertebrae_T7", "vertebrae_T6", "vertebrae_T5", "vertebrae_T4", "vertebrae_T3", "vertebrae_T2", "vertebrae_T1", "vertebrae_C7", "vertebrae_C6", "vertebrae_C5", "vertebrae_C4", "vertebrae_C3", "vertebrae_C2", "vertebrae_C1", "heart", "aorta", "pulmonary_vein", "brachiocephalic_trunk", "subclavian_artery_right", "subclavian_artery_left", "common_carotid_artery_right", "common_carotid_artery_left", "brachiocephalic_vein_left", "brachiocephalic_vein_right", "atrial_appendage_left", "superior_vena_cava", "inferior_vena_cava", "portal_vein_and_splenic_vein", "iliac_artery_left", "iliac_artery_right", "iliac_vena_left", "iliac_vena_right", "humerus_left", "humerus_right", "scapula_left", "scapula_right", "clavicula_left", "clavicula_right", "femur_left", "femur_right", "hip_left", "hip_right", "spinal_cord", "gluteus_maximus_left", "gluteus_maximus_right", "gluteus_medius_left", "gluteus_medius_right", "gluteus_minimus_left", "gluteus_minimus_right", "autochthon_left", "autochthon_right", "iliopsoas_left", "iliopsoas_right", "brain", "skull", "rib_left_1", "rib_left_2", "rib_left_3", "rib_left_4", "rib_left_5", "rib_left_6", "rib_left_7", "rib_left_8", "rib_left_9", "rib_left_10", "rib_left_11", "rib_left_12", "rib_right_1", "rib_right_2", "rib_right_3", "rib_right_4", "rib_right_5", "rib_right_6", "rib_right_7", "rib_right_8", "rib_right_9", "rib_right_10", "rib_right_11", "rib_right_12", "sternum", "costal_cartilages"];
const cacheDi = (q) => 'rq-modelli-' + VERSIONE + '-' + q;
const fileDi = (q) => [...ORT, MODELLI[q].file];

// ------------------------------------------------------------------ download e cache (come synthseg-client.js)
export async function giaScaricato(q) {
  try { const c = await caches.open(cacheDi(q)); for (const f of fileDi(q)) if (!(await c.match(CARTELLA + f))) return false; return true; } catch { return false; }
}
export async function scarica(q, avanza = () => {}) {
  const c = await caches.open(cacheDi(q)), F = fileDi(q);
  const teste = await Promise.all(F.map((f) => fetch(CARTELLA + f, { method: 'HEAD', cache: 'no-store' }).then((r) => +r.headers.get('content-length') || 0).catch(() => 0)));
  const totale = teste.reduce((a, b) => a + b, 0) || MODELLI[q].mb * 1e6; let fatto = 0;
  for (const [i, f] of F.entries()) {
    if (await c.match(CARTELLA + f)) { fatto += teste[i]; continue; }
    let ultimo = null;
    for (let prova = 1; prova <= 3; prova++) {
      try {
        const r = await fetch(CARTELLA + f, { cache: 'no-store' });
        if (!r.ok) throw new Error(`${f}: HTTP ${r.status}`);
        const rd = r.body.getReader(), pezzi = []; let n = 0;
        for (;;) { const { done, value } = await rd.read(); if (done) break; pezzi.push(value); n += value.length; avanza((fatto + n) / totale, `Scarico il modello: ${Math.round((fatto + n) / 1e6)} di ${Math.round(totale / 1e6)} MB (una volta sola)`); }
        await c.put(CARTELLA + f, new Response(new Blob(pezzi), { headers: { 'Content-Type': r.headers.get('content-type') || 'application/octet-stream' } }));
        fatto += n; ultimo = null; break;
      } catch (e) { ultimo = e; avanza(fatto / totale, `Download interrotto, riprovo (${prova + 1}/3)…`); await new Promise((ok) => setTimeout(ok, 2000 * prova)); }
    }
    if (ultimo) throw ultimo;
  }
}
export async function elimina(q) { chiudi(); try { await caches.delete(cacheDi(q)); } catch {} }

// processi in parallelo: uno per processore libero, entro la memoria (navigator.deviceMemory si ferma a 8 GB)
export function quantiWorker(q) {
  const m = navigator.deviceMemory || 4, cpu = Math.max(1, (navigator.hardwareConcurrency || 2) - 1);
  const perMemoria = Math.max(1, Math.floor((m * 0.6) / MODELLI[q].memoria));
  return Math.max(1, Math.min(cpu, perMemoria, q === 'veloce' ? 6 : 4));
}
let MOTORE = null, MOTORE_Q = '';
async function motore(q, quanti, avanza) {
  if (MOTORE && MOTORE_Q === q) return MOTORE;
  chiudi(); MOTORE_Q = q;
  return (MOTORE = (async () => {
    if (!(await giaScaricato(q))) throw new Error('il modello non è ancora stato scaricato');
    avanza?.(`Avvio ${quanti} ${quanti === 1 ? 'processo' : 'processi'}…`);
    const modello = await (await (await caches.open(cacheDi(q))).match(CARTELLA + MODELLI[q].file)).arrayBuffer();
    const liberi = [], attesa = [];
    const avvia = () => new Promise((ok, ko) => {
      const w = new Worker(new URL('./corpo-worker.js', import.meta.url), { type: 'module' });
      w.onmessage = (e) => { if (e.data.pronto) ok(w); else if (e.data.errore && !w.lavoro) ko(new Error(e.data.errore)); else { const l = w.lavoro; w.lavoro = null; e.data.errore ? l.ko(new Error(e.data.errore)) : l.ok(e.data.etichette); libera(w); } };
      w.onerror = (e) => { const l = w.lavoro; w.lavoro = null; (l?.ko || ko)(new Error(e.message || 'errore del processo (memoria?)')); };
      w.postMessage({ cartella: CARTELLA, modello: modello.slice(0) });
    });
    const libera = (w) => { const p = attesa.shift(); if (p) { w.lavoro = p; w.postMessage({ dati: p.dati, forma: p.forma }, [p.dati.buffer]); } else liberi.push(w); };
    const workers = await Promise.all(Array.from({ length: quanti }, avvia));
    workers.forEach(libera);
    const esegui = (dati, forma) => new Promise((ok, ko) => { const p = { dati, forma, ok, ko }; const w = liberi.shift(); if (w) { w.lavoro = p; w.postMessage({ dati, forma }, [dati.buffer]); } else attesa.push(p); });
    return { esegui, chiudi: () => workers.forEach((w) => w.terminate()), quanti };
  })().catch((e) => { MOTORE = null; throw e; }));
}
export function chiudi() { MOTORE?.then((m) => m.chiudi()).catch(() => {}); MOTORE = null; MOTORE_Q = ''; }

// ------------------------------------------------------------------ griglia S, A, R
function inversa3(m) {
  const [a, b, c, d, e, f, g, h, i] = m, A = e * i - f * h, B = -(d * i - f * g), C = d * h - e * g, det = a * A + b * B + c * C;
  return [A / det, -(b * i - c * h) / det, (b * f - c * e) / det, B / det, (a * i - c * g) / det, -(a * f - c * d) / det, C / det, -(a * h - b * g) / det, (a * e - b * d) / det];
}
function indiceDi(vol) {
  const { assi: A, sp, origine: o } = vol, tg = vol.taglio || [0, 0, 0];
  const M = [A[0][0] * sp[0], A[1][0] * sp[1], A[2][0] * sp[2] + tg[0], A[0][1] * sp[0], A[1][1] * sp[1], A[2][1] * sp[2] + tg[1], A[0][2] * sp[0], A[1][2] * sp[1], A[2][2] * sp[2] + tg[2]], Mi = inversa3(M);
  return (x, y, z) => { const q0 = x - o[0], q1 = y - o[1], q2 = z - o[2]; return [Mi[0] * q0 + Mi[1] * q1 + Mi[2] * q2, Mi[3] * q0 + Mi[4] * q1 + Mi[5] * q2, Mi[6] * q0 + Mi[7] * q1 + Mi[8] * q2]; };
}
// voxel (a, b, c) della griglia → punto LPS [max_x − c·s, max_y − b·s, min_z + a·s]; dati[(a·d1 + b)·d2 + c]
function ricampiona(vol, s, I) {
  const { W, H, N, dati, assi: A, sp, origine: o } = vol, WH = W * H, idx = indiceDi(vol);
  const min = [1e9, 1e9, 1e9], max = [-1e9, -1e9, -1e9];
  for (const i of [0, W - 1]) for (const j of [0, H - 1]) for (const k of [0, N - 1]) for (let c = 0; c < 3; c++) {
    const v = o[c] + i * sp[0] * A[0][c] + j * sp[1] * A[1][c] + k * sp[2] * (A[2][c] + 0) + k * (vol.taglio?.[c] || 0); min[c] = Math.min(min[c], v); max[c] = Math.max(max[c], v);
  }
  const d = [Math.floor((max[2] - min[2]) / s) + 1, Math.floor((max[1] - min[1]) / s) + 1, Math.floor((max[0] - min[0]) / s) + 1];
  const out = new Float32Array(d[0] * d[1] * d[2]), fuori = (Math.min(I.hi, Math.max(I.lo, -1024)) - I.media) / I.ds;
  for (let a = 0, w = 0; a < d[0]; a++) for (let b = 0; b < d[1]; b++) for (let c = 0; c < d[2]; c++, w++) {
    const [x, y, z] = idx(max[0] - c * s, max[1] - b * s, min[2] + a * s);
    if (x < 0 || y < 0 || z < 0 || x > W - 1 || y > H - 1 || z > N - 1) { out[w] = fuori; continue; }
    const i0 = Math.min(W - 2, x | 0), j0 = Math.min(H - 2, y | 0), k0 = Math.min(Math.max(0, N - 2), z | 0), fx = x - i0, fy = y - j0, fz = N > 1 ? z - k0 : 0;
    const p = k0 * WH + j0 * W + i0, q = N > 1 ? p + WH : p;
    const v0 = (dati[p] * (1 - fx) + dati[p + 1] * fx) * (1 - fy) + (dati[p + W] * (1 - fx) + dati[p + W + 1] * fx) * fy;
    const v1 = (dati[q] * (1 - fx) + dati[q + 1] * fx) * (1 - fy) + (dati[q + W] * (1 - fx) + dati[q + W + 1] * fx) * fy;
    out[w] = (Math.min(I.hi, Math.max(I.lo, v0 * (1 - fz) + v1 * fz)) - I.media) / I.ds;
  }
  return { v: out, d, max, min };
}

// ------------------------------------------------------------------ segmentazione
// Restituisce { geo, lab } nel formato delle segmentazioni dei casi del sito (etichettaIn): dim [R, A, S],
// assi LPS [[−1,0,0],[0,−1,0],[0,0,1]], origine = centro del primo voxel; più ms, parti, quanti.
export async function segmenta(vol, { qualita = 'veloce', avanza = () => {} } = {}) {
  const t0 = Date.now(), Mq = MODELLI[qualita], P = Mq.patch, s = Mq.mm;
  avanza(0.02, `Preparo l'esame (griglia di ${s} mm)…`); await new Promise((r) => setTimeout(r));
  const { v, d, max, min } = ricampiona(vol, s, Mq.int), n = v.length;
  const D = d.map((x, a) => Math.max(x, P[a]));
  const inizi = (m, p) => { const st = []; for (let a = 0; a + p < m; a += p >> 1) st.push(a); st.push(m - p); return [...new Set(st)].map((x) => Math.max(0, x)); };
  const lista = []; for (const a of inizi(D[0], P[0])) for (const b of inizi(D[1], P[1])) for (const c of inizi(D[2], P[2])) lista.push([a, b, c]);
  const quanti = Math.min(quantiWorker(qualita), lista.length);
  const M = await motore(qualita, quanti, (msg) => avanza(0.05, msg));
  const lab = new Uint8Array(n), peso = new Uint8Array(n), d12 = d[1] * d[2];
  const lin = P.map((p) => { const l = new Uint8Array(p); for (let a = 0; a < p; a++) l[a] = Math.min(a + 1, p - a, 255); return l; });
  let fatti = 0;
  avanza(0.06, `Riconosco le strutture: ${lista.length} ${lista.length === 1 ? 'parte' : 'parti'} del volume su ${M.quanti} ${M.quanti === 1 ? 'processo' : 'processi'}…`);
  await Promise.all(lista.map(async ([a0, b0, c0]) => {
    const t = new Float32Array(P[0] * P[1] * P[2]);   // fuori dal volume: 0, come nnU-Net
    for (let a = 0; a < P[0]; a++) { const ia = a0 + a; if (ia >= d[0]) continue; for (let b = 0; b < P[1]; b++) { const ib = b0 + b; if (ib >= d[1]) continue;
      const kk = Math.min(P[2], d[2] - c0); if (kk > 0) t.set(v.subarray(ia * d12 + ib * d[2] + c0, ia * d12 + ib * d[2] + c0 + kk), (a * P[1] + b) * P[2]); } }
    const l = await M.esegui(t, P);
    for (let a = 0; a < P[0]; a++) { const ia = a0 + a; if (ia >= d[0]) continue; for (let b = 0; b < P[1]; b++) { const ib = b0 + b; if (ib >= d[1]) continue; const wab = Math.min(lin[0][a], lin[1][b]);
      for (let c = 0; c < P[2]; c++) { const ic = c0 + c; if (ic >= d[2]) break; const w = Math.min(wab, lin[2][c]), q = ia * d12 + ib * d[2] + ic; if (w > peso[q]) { peso[q] = w; lab[q] = l[(a * P[1] + b) * P[2] + c]; } } } }
    fatti++; avanza(0.06 + 0.9 * fatti / lista.length, `Riconosco le strutture: parte ${fatti} di ${lista.length}…`);
  }));
  const presenti = new Uint32Array(256); for (let q = 0; q < n; q++) presenti[lab[q]]++;
  const etichette = {}; for (let k = 1; k < 256; k++) if (presenti[k] && ETICHETTE[k]) etichette[k] = ETICHETTE[k];
  const geo = { dim: [d[2], d[1], d[0]], sp: [s, s, s], origine: [max[0], max[1], min[2]], assi: [[-1, 0, 0], [0, -1, 0], [0, 0, 1]], etichette,
    modello: `TotalSegmentator ${Mq.nome.toLowerCase()}, su questo computer` };
  return { geo, lab, ms: Date.now() - t0, parti: lista.length, quanti: M.quanti, qualita };
}
