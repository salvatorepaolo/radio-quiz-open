// SPDX-License-Identifier: EUPL-1.2
// Albero coronarico con IA (17/12/2026): rete 3D U-Net di MONAI (noahschuetz/coronary-segmentation, licenza MIT)
// addestrata su ImageCAS (1000 angio-TC coronariche, Zeng A. et al., Comput Med Imaging Graph 2023, arXiv:2211.01607, dati CC BY-NC 4.0),
// convertita in ONNX e quantizzata a int8 (strumenti_claude/coronarie). Gira nel browser con onnxruntime-web (MIT):
// le immagini non escono dal computer. Per la licenza non commerciale dei dati di addestramento, nell'installazione
// on-premise è spenta finché l'amministratore non la attiva.
// Preparazione come nell'addestramento: RAS, voxel di 1 mm (lineare), ritaglio del corpo (> −500 HU, margine 8 voxel),
// finestra −260…760 HU → 0…1, riduzione del rumore a variazione totale (Chambolle 2004, peso 0,06, 20 iterazioni,
// come skimage.restoration.denoise_tv_chambolle). Finestre 96³ sovrapposte al 50%, media dei logit, arteria dove il
// logit dell'arteria supera quello del fondo (softmax ≥ 0,5). Sui casi ImageCAS di validazione e prova (91, 98, 99):
// Dice 0,84, 0,71, 0,79 contro la segmentazione degli autori (strumenti_claude/coronarie/quantizza.py).
// Strumento didattico: non è un dispositivo medico.

export const VERSIONE = 'coronarie-v1';
export const CARTELLA = `/modelli-ia/${VERSIONE}/`;
const CACHE = 'rq-modelli-' + VERSIONE;
export const DIMENSIONE = 'circa 20 MB';
export const P = 96, PASSO = 48, FIN = [-260, 760], TV = { peso: 0.06, iter: 20, eps: 2e-4 };

// ------------------------------------------------------------------ modello: cache del browser e processi
async function prendiModello() {
  const url = CARTELLA + 'coronarie.onnx';
  try {
    for (const k of await caches.keys()) if (k.startsWith('rq-modelli-coronarie-') && k !== CACHE) await caches.delete(k);
    const c = await caches.open(CACHE), g = await c.match(url); if (g) return g.arrayBuffer();
    const r = await fetch(url); if (!r.ok) throw new Error('rete non installata (HTTP ' + r.status + '); nella versione on-premise si aggiunge con onprem/scarica-coronarie.mjs'); await c.put(url, r.clone()); return r.arrayBuffer();
  } catch (e) { if (/HTTP/.test(e.message)) throw e; const r = await fetch(url); if (!r.ok) throw new Error('modello non disponibile', { cause: e }); return r.arrayBuffer(); }
}
export async function giaScaricato() { try { return !!(await (await caches.open(CACHE)).match(CARTELLA + 'coronarie.onnx')); } catch { return false; } }
let MOTORE = null;
const quantiWorker = () => Math.max(1, Math.min(navigator.deviceMemory && navigator.deviceMemory < 8 ? 2 : 4, (navigator.hardwareConcurrency || 2) - 1));
async function motore() {
  if (MOTORE) return MOTORE;
  return (MOTORE = (async () => {
    const modello = await prendiModello(), liberi = [], attesa = [];
    const avvia = (indirizzo) => new Promise((ok, ko) => {
      const w = new Worker(new URL(indirizzo, import.meta.url), { type: 'module' });
      w.onmessage = (e) => { if (e.data.pronto) ok(w); else if (e.data.errore && !w.lavoro) ko(new Error(e.data.errore)); else { const l = w.lavoro; w.lavoro = null; e.data.errore ? l.ko(new Error(e.data.errore)) : l.ok(e.data.uscita); libera(w); } };
      w.onerror = (e) => { const l = w.lavoro; w.lavoro = null; (l?.ko || ko)(new Error(e.message || 'errore del processo')); };
      w.postMessage({ modello: modello.slice(0) });
    });
    const libera = (w) => { const p = attesa.shift(); if (p) { w.lavoro = p; w.postMessage({ dati: p.dati }, [p.dati.buffer]); } else liberi.push(w); };
    // nel visualizzatore scaricabile il processo sta sotto /client/: così la copia salvata (service worker) copre lui e onnxruntime anche senza
    // rete. Se la copia non c'è ancora si usa l'indirizzo normale
    const uno = () => (location.pathname.startsWith('/client/') ? avvia('/client/coronarie-worker.js').catch(() => avvia('./coronarie-worker.js')) : avvia('./coronarie-worker.js'));
    const workers = await Promise.all(Array.from({ length: quantiWorker() }, uno));
    workers.forEach(libera);
    const esegui = (dati) => new Promise((ok, ko) => { const p = { dati, ok, ko }; const w = liberi.shift(); if (w) { w.lavoro = p; w.postMessage({ dati }, [dati.buffer]); } else attesa.push(p); });
    return { esegui, chiudi: () => { workers.forEach((w) => w.terminate()); MOTORE = null; } };
  })().catch((e) => { MOTORE = null; throw e; }));
}
export function chiudi() { MOTORE?.then?.((m) => m.chiudi()).catch(() => {}); MOTORE = null; }

// ------------------------------------------------------------------ preparazione
// vol (volumeDi dell'app): { W, H, N, dati, assi: [colonne, righe, normale], sp: [spCol, spRow, dz], origine } in LPS;
// voxel (i, j, k) → LPS = origine + i·sp0·A0 + j·sp1·A1 + k·sp2·A2; dati[k·W·H + j·W + i]
function inversa3(m) {
  const [a, b, c, d, e, f, g, h, i] = m, A = e * i - f * h, B = -(d * i - f * g), C = d * h - e * g, det = a * A + b * B + c * C;
  return [A / det, -(b * i - c * h) / det, (b * f - c * e) / det, B / det, (a * i - c * g) / det, -(a * f - c * d) / det, C / det, -(a * h - b * g) / det, (a * e - b * d) / det];
}
/** griglia RAS a 1 mm che contiene il volume: indice (x, y, z) → LPS = [org0 − x, org1 − y, org2 + z] */
export function grigliaRAS(vol) {
  const { W, H, N, assi: A, sp, origine: o } = vol, lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9];
  for (const i of [0, W - 1]) for (const j of [0, H - 1]) for (const k of [0, N - 1])
    for (let c = 0; c < 3; c++) { const v = o[c] + i * sp[0] * A[0][c] + j * sp[1] * A[1][c] + k * sp[2] * A[2][c]; lo[c] = Math.min(lo[c], v); hi[c] = Math.max(hi[c], v); }
  const n = [0, 1, 2].map((c) => Math.floor(hi[c] - lo[c]) + 1);
  const M = [A[0][0] * sp[0], A[1][0] * sp[1], A[2][0] * sp[2], A[0][1] * sp[0], A[1][1] * sp[1], A[2][1] * sp[2], A[0][2] * sp[0], A[1][2] * sp[1], A[2][2] * sp[2]];
  return { n, org: [hi[0], hi[1], lo[2]], Mi: inversa3(M) };
}
const aIndice = (vol, G, p) => { const q = [p[0] - vol.origine[0], p[1] - vol.origine[1], p[2] - vol.origine[2]], m = G.Mi; return [m[0] * q[0] + m[1] * q[1] + m[2] * q[2], m[3] * q[0] + m[4] * q[1] + m[5] * q[2], m[6] * q[0] + m[7] * q[1] + m[8] * q[2]]; };
/** ricampiona (lineare) nel riquadro [lo, hi) della griglia RAS: Float32Array [x][y][z] (z più veloce), fuori dal volume −1024 */
export const ricampiona = (vol, G, lo, hi) => tutto(ricampionaPassi(vol, G, lo, hi));
function* ricampionaPassi(vol, G, lo, hi) {
  const { W, H, N, dati } = vol, WH = W * H, d = [0, 1, 2].map((c) => hi[c] - lo[c]), out = new Float32Array(d[0] * d[1] * d[2]);
  const p0 = [G.org[0] - lo[0], G.org[1] - lo[1], G.org[2] + lo[2]], q0 = aIndice(vol, G, p0);
  const di = aIndice(vol, G, [p0[0] - 1, p0[1], p0[2]]).map((v, c) => v - q0[c]), dj = aIndice(vol, G, [p0[0], p0[1] - 1, p0[2]]).map((v, c) => v - q0[c]), dk = aIndice(vol, G, [p0[0], p0[1], p0[2] + 1]).map((v, c) => v - q0[c]);
  // a pezzi di 8 piani, in una funzione a parte (veloce come prima): tra un pezzo e l'altro la pagina respira
  const pezzo = (i0, i1) => { let w = i0 * d[1] * d[2]; for (let i = i0; i < i1; i++) for (let j = 0; j < d[1]; j++) {
    let x = q0[0] + i * di[0] + j * dj[0], y = q0[1] + i * di[1] + j * dj[1], z = q0[2] + i * di[2] + j * dj[2];
    for (let k = 0; k < d[2]; k++, x += dk[0], y += dk[1], z += dk[2]) {
      if (x < 0 || y < 0 || z < 0 || x > W - 1 || y > H - 1 || z > N - 1) { out[w++] = -1024; continue; }
      const a = Math.min(W - 2, x | 0), b = Math.min(H - 2, y | 0), c = Math.min(Math.max(0, N - 2), z | 0), fx = x - a, fy = y - b, fz = N > 1 ? z - c : 0;
      const s = c * WH + b * W + a, t = N > 1 ? s + WH : s;
      const v0 = (dati[s] * (1 - fx) + dati[s + 1] * fx) * (1 - fy) + (dati[s + W] * (1 - fx) + dati[s + W + 1] * fx) * fy;
      const v1 = (dati[t] * (1 - fx) + dati[t + 1] * fx) * (1 - fy) + (dati[t + W] * (1 - fx) + dati[t + W + 1] * fx) * fy;
      out[w++] = v0 * (1 - fz) + v1 * fz;
    }
  } };
  for (let i = 0; i < d[0]; i += 8) { pezzo(i, Math.min(d[0], i + 8)); yield; }
  return { a: out, d };
}
/** riduzione del rumore a variazione totale, algoritmo di Chambolle come skimage (_denoise_tv_chambolle_nd), 3D */
// due passate sul volume per giro, in funzioni separate: tra l'una e l'altra la pagina può ridisegnare (29/12: prima restava
// ferma per tutto il calcolo, circa 6 s in Chrome e oltre 20 in Safari). Stesse operazioni nello stesso ordine: stessi numeri
function tvUscita(img, d, p0, p1, p2, out, primo) {
  const [X, Y, Z] = d, YZ = Y * Z; let E = 0;
  // out = img + d, con d = −div p (d = −Σp; poi d[ax: 1..] += p[ax][ax: ..−1])
  for (let i = 0, q = 0; i < X; i++) for (let j = 0; j < Y; j++) for (let k = 0; k < Z; k++, q++) {
    let dd = 0;
    if (!primo) { dd = -(p0[q] + p1[q] + p2[q]); if (i > 0) dd += p0[q - YZ]; if (j > 0) dd += p1[q - Z]; if (k > 0) dd += p2[q - 1]; }
    out[q] = img[q] + dd; E += dd * dd;
  }
  return E;
}
function tvGradiente(d, p0, p1, p2, out, peso, tau) {
  // gradiente (differenze in avanti, zero sull'ultimo), poi aggiornamento di p
  const [X, Y, Z] = d, YZ = Y * Z; let sn = 0;
  for (let i = 0, q = 0; i < X; i++) for (let j = 0; j < Y; j++) for (let k = 0; k < Z; k++, q++) {
    const v = out[q], g0 = i < X - 1 ? out[q + YZ] - v : 0, g1 = j < Y - 1 ? out[q + Z] - v : 0, g2 = k < Z - 1 ? out[q + 1] - v : 0;
    const nr = Math.sqrt(g0 * g0 + g1 * g1 + g2 * g2); sn += nr;
    const den = 1 + nr * tau / peso;
    p0[q] = (p0[q] - tau * g0) / den; p1[q] = (p1[q] - tau * g1) / den; p2[q] = (p2[q] - tau * g2) / den;
  }
  return sn;
}
function* tvPassi(img, d, { peso = TV.peso, iter = TV.iter, eps = TV.eps } = {}) {
  const n = img.length, tau = 1 / 6, p0 = new Float32Array(n), p1 = new Float32Array(n), p2 = new Float32Array(n), out = new Float32Array(n);
  let Einit = 0, Eprec = 0;
  for (let it = 0; it < iter; it++) {
    const Ed = tvUscita(img, d, p0, p1, p2, out, it === 0); yield;
    const E = (Ed + peso * tvGradiente(d, p0, p1, p2, out, peso, tau)) / n; yield;
    if (it === 0) { Einit = E; Eprec = E; } else if (Math.abs(Eprec - E) < eps * Einit) break; else Eprec = E;
  }
  return out;
}
const tutto = (g) => { for (;;) { const r = g.next(); if (r.done) return r.value; } };
export const tvChambolle = (img, d, opz) => tutto(tvPassi(img, d, opz));
/** volume → ingresso della rete: { x (0…1 dopo TV), d, lo (inizio del ritaglio nella griglia), G }.
 * Campo di vista più grande di 22 cm (TC del torace o dell'aorta): cubo di 20 cm attorno a centro (LPS, il cuore)
 * o al centro del corpo, per non far girare la rete su tutto il torace */
export const LATO_MAX = 220, LATO = 200;
export const prepara = (vol, centro = null) => tutto(preparaPassi(vol, centro));
function* preparaPassi(vol, centro) {
  const G = grigliaRAS(vol), { a, d } = yield* ricampionaPassi(vol, G, [0, 0, 0], G.n);
  const lo = [1e9, 1e9, 1e9], hi = [-1, -1, -1];
  for (let i = 0, q = 0; i < d[0]; i++) for (let j = 0; j < d[1]; j++) for (let k = 0; k < d[2]; k++, q++) if (a[q] > -500) { if (i < lo[0]) lo[0] = i; if (i > hi[0]) hi[0] = i; if (j < lo[1]) lo[1] = j; if (j > hi[1]) hi[1] = j; if (k < lo[2]) lo[2] = k; if (k > hi[2]) hi[2] = k; }
  if (hi[0] < 0) throw new Error('nessun tessuto nel volume');
  let l = lo.map((v) => Math.max(0, v - 8)), h = hi.map((v, c) => Math.min(d[c], v + 9));
  if (h.some((v, c) => v - l[c] > LATO_MAX)) {
    const cg = centro ? [G.org[0] - centro[0], G.org[1] - centro[1], centro[2] - G.org[2]] : l.map((v, c) => (v + h[c]) / 2);
    const l2 = cg.map((v, c) => Math.max(l[c], Math.min(h[c] - LATO, Math.round(v - LATO / 2)))), h2 = l2.map((v, c) => Math.min(h[c], v + LATO));
    l = l2.map((v) => Math.max(0, v)); h = h2;
  }
  const e = h.map((v, c) => v - l[c]);
  const x = new Float32Array(e[0] * e[1] * e[2]);
  for (let i = 0, w = 0; i < e[0]; i++) for (let j = 0; j < e[1]; j++) { const s = ((i + l[0]) * d[1] + j + l[1]) * d[2] + l[2]; for (let k = 0; k < e[2]; k++) x[w++] = Math.min(1, Math.max(0, (a[s + k] - FIN[0]) / (FIN[1] - FIN[0]))); }
  yield; return { x: yield* tvPassi(x, e), d: e, lo: l, G };
}
/** inizi delle finestre lungo un asse (passo 48, l'ultima allineata alla fine) */
export function inizi(n) { if (n <= P) return [0]; const s = []; for (let i = 0; i + P <= n; i += PASSO) s.push(i); if (s[s.length - 1] !== n - P) s.push(n - P); return s; }
/** rete a finestre: esegui(Float32Array 96³) → logit (Float32Array 2·96³). Restituisce la maschera Uint8Array [x][y][z] */
export async function segmenta(x, d, esegui, avanza = () => {}) {
  const dp = d.map((v) => Math.max(v, P)), acc = new Float32Array(dp[0] * dp[1] * dp[2]), cnt = new Uint8Array(acc.length);
  const pos = []; for (const i of inizi(dp[0])) for (const j of inizi(dp[1])) for (const k of inizi(dp[2])) pos.push([i, j, k]);
  let fatte = 0;
  await Promise.all(pos.map(async ([i0, j0, k0]) => {
    const f = new Float32Array(P * P * P);
    for (let i = 0; i < P; i++) { const ii = i0 + i; if (ii >= d[0]) break; for (let j = 0; j < P; j++) { const jj = j0 + j; if (jj >= d[1]) break;
      const s = (ii * d[1] + jj) * d[2], o = (i * P + j) * P; for (let k = 0; k < P; k++) { const kk = k0 + k; if (kk < d[2]) f[o + k] = x[s + kk]; } } }
    const u = await esegui(f), V3 = P * P * P;
    for (let i = 0; i < P; i++) for (let j = 0; j < P; j++) { const s = ((i0 + i) * dp[1] + j0 + j) * dp[2] + k0, o = (i * P + j) * P;
      for (let k = 0; k < P; k++) { acc[s + k] += u[V3 + o + k] - u[o + k]; cnt[s + k]++; } }
    avanza(++fatte / pos.length, `Rete: finestra ${fatte} di ${pos.length}`);
  }));
  const m = new Uint8Array(d[0] * d[1] * d[2]);
  for (let i = 0, w = 0; i < d[0]; i++) for (let j = 0; j < d[1]; j++) { const s = (i * dp[1] + j) * dp[2]; for (let k = 0; k < d[2]; k++, w++) m[w] = acc[s + k] > 0 ? 1 : 0; }
  return { m, finestre: pos.length };
}
/** componenti connesse (26-vicini) sotto i min voxel tolte (rumore lontano dalle coronarie), e con x quelle non opacizzate */
export function togliPiccole(m, d, min = 50, x = null) {
  const [X, Y, Z] = d, YZ = Y * Z, lab = new Int32Array(m.length), coda = new Int32Array(m.length); let L = 0;
  for (let q0 = 0; q0 < m.length; q0++) {
    if (!m[q0] || lab[q0]) continue; L++; let t = 0, n = 0; coda[n++] = q0; lab[q0] = L;
    while (t < n) { const q = coda[t++], i = (q / YZ) | 0, j = ((q / Z) | 0) % Y, k = q % Z;
      for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (let c = -1; c <= 1; c++) {
        const ii = i + a, jj = j + b, kk = k + c; if ((!a && !b && !c) || ii < 0 || jj < 0 || kk < 0 || ii >= X || jj >= Y || kk >= Z) continue;
        const r = q + a * YZ + b * Z + c; if (m[r] && !lab[r]) { lab[r] = L; coda[n++] = r; } } }
    // 23/12: un pezzo dove la mediana della densità è grasso, aria o osso non è coronaria. x = finestra −260…760 HU →
    // 0…1 dopo la riduzione del rumore; a 1 mm il bordo pesa molto (sul caso ImageCAS 98 la mediana dell'albero vero
    // è sotto 150 HU), quindi soglie larghe 0-900 HU: scelta di Claude, da rivedere con un radiologo
    let via = n < min;
    if (!via && x) { const v = []; for (let h = 0; h < n; h += Math.max(1, (n / 400) | 0)) v.push(x[coda[h]]); v.sort((p, q) => p - q); const hu = FIN[0] + v[v.length >> 1] * (FIN[1] - FIN[0]); via = hu < HU_LUME[0] || hu > HU_LUME[1]; }
    if (via) for (let h = 0; h < n; h++) m[coda[h]] = 0;
  }
  return m;
}
export const HU_LUME = [0, 900];
/** maschera nella griglia RAS → maschere per immagine della serie (Map idx → indici dei pixel), vicino più prossimo */
export function aMaschereSerie(vol, prep, m) {
  const { G, lo, d } = prep, { W, H, N, assi: A, sp, origine: o } = vol, out = new Map();
  // riquadro della maschera nella griglia → angoli in LPS → riquadro negli indici della serie
  const mn = [1e9, 1e9, 1e9], mx = [-1, -1, -1];
  for (let i = 0, q = 0; i < d[0]; i++) for (let j = 0; j < d[1]; j++) for (let k = 0; k < d[2]; k++, q++) if (m[q]) { if (i < mn[0]) mn[0] = i; if (i > mx[0]) mx[0] = i; if (j < mn[1]) mn[1] = j; if (j > mx[1]) mx[1] = j; if (k < mn[2]) mn[2] = k; if (k > mx[2]) mx[2] = k; }
  if (mx[0] < 0) return out;
  const lps = (g) => [G.org[0] - (g[0] + lo[0]), G.org[1] - (g[1] + lo[1]), G.org[2] + g[2] + lo[2]];
  const sLo = [1e9, 1e9, 1e9], sHi = [-1e9, -1e9, -1e9];
  for (const a of [mn[0] - 1, mx[0] + 1]) for (const b of [mn[1] - 1, mx[1] + 1]) for (const c of [mn[2] - 1, mx[2] + 1]) { const s = aIndice(vol, G, lps([a, b, c])); for (let t = 0; t < 3; t++) { sLo[t] = Math.min(sLo[t], s[t]); sHi[t] = Math.max(sHi[t], s[t]); } }
  const r = [Math.max(0, Math.floor(sLo[0])), Math.max(0, Math.floor(sLo[1])), Math.max(0, Math.floor(sLo[2]))], R = [Math.min(W - 1, Math.ceil(sHi[0])), Math.min(H - 1, Math.ceil(sHi[1])), Math.min(N - 1, Math.ceil(sHi[2]))];
  for (let k = r[2]; k <= R[2]; k++) {
    const l = [];
    for (let j = r[1]; j <= R[1]; j++) for (let i = r[0]; i <= R[0]; i++) {
      const p = [0, 1, 2].map((c) => o[c] + i * sp[0] * A[0][c] + j * sp[1] * A[1][c] + k * sp[2] * A[2][c]);
      const g = [Math.round(G.org[0] - p[0]) - lo[0], Math.round(G.org[1] - p[1]) - lo[1], Math.round(p[2] - G.org[2]) - lo[2]];
      if (g[0] < 0 || g[1] < 0 || g[2] < 0 || g[0] >= d[0] || g[1] >= d[1] || g[2] >= d[2]) continue;
      if (m[(g[0] * d[1] + g[1]) * d[2] + g[2]]) l.push(j * W + i);
    }
    if (l.length) out.set(k, l);
  }
  return out;
}
/** tutto: volume della serie → { maschere (per immagine), voxel, finestre, secondi } */
export async function alberoCoronarico(vol, avanza = () => {}, centro = null) {
  const t0 = performance.now();
  avanza(0, 'Preparo il volume (1 mm, riduzione del rumore)…'); await new Promise((r) => setTimeout(r, 0));
  const passi = preparaPassi(vol, centro); let p; while (!(p = passi.next()).done) await new Promise((r) => setTimeout(r, 0));
  const prep = p.value;
  avanza(0.1, 'Avvio della rete…');
  const M = await motore();
  const { m, finestre } = await segmenta(prep.x, prep.d, M.esegui, (f, t) => avanza(0.1 + 0.85 * f, t));
  togliPiccole(m, prep.d, 50, prep.x);
  let voxel = 0; for (const v of m) voxel += v;
  avanza(0.97, 'Riporto il risultato sulle immagini…');
  let maschere = aMaschereSerie(vol, prep, m);
  // 23/12: le chiavi sono le fette del volume (ordinate lungo la normale); vol.kSerie le riporta alle immagini della
  // serie, che può essere salvata anche dalla testa ai piedi (prima il contorno finiva nell'immagine speculare)
  if (vol.kSerie) { const s = new Map(); for (const [k, l] of maschere) { const i = vol.kSerie[k]; s.set(i, s.has(i) ? [...new Set([...s.get(i), ...l])] : l); } maschere = s; }
  return { maschere, voxel, finestre, secondi: (performance.now() - t0) / 1000, prep, m };
}

// ---- dal pulsante della pagina (app.js): funzioni e stato della pagina arrivano come argomenti
export async function avviaAlbero({ $, AZIENDA, getJSON, avvisoBreve, P, V, SEG, volumeDi, aPaziente, studioDi, unita, ricalcolaSeg, virgola }) {
  if (AZIENDA() && !(await getJSON('/api/impostazioni', { cache: 'no-store' }).catch(() => ({}))).coronarieNC) { avvisoBreve('Albero coronarico con IA spento: l\'amministratore lo può attivare in Gestione casi → Funzioni con IA'); return; }
  const p = P(), img = p.img;
  if (!img || img.modalita !== 'CT' || img.rgb || !img.iop || p.frames.length < 40) { avvisoBreve('Albero coronarico con IA: apri un\'angio-TC coronarica (TC con mezzo di contrasto, almeno 40 immagini)'); return; }
  const si = p.sIdx, box = $('#caricamento');
  const mostra = (t) => { box.hidden = false; box.textContent = t; };
  try {
    if (!(await giaScaricato())) mostra(`Scarico la rete delle coronarie (${DIMENSIONE}, una volta sola)…`);
    const vol = await volumeDi(si, (a, b) => mostra(`Albero coronarico con IA: carico le immagini ${a} / ${b}…`));
    // campo di vista grande (torace, aorta): cubo di 20 cm attorno al centro dell'immagine aperta, che va messa al livello del cuore
    const r = await alberoCoronarico(vol, (f, t) => mostra(`Albero coronarico con IA: ${t} (${Math.round(f * 100)}%)`), aPaziente(img, { x: img.cols / 2, y: img.rows / 2 }));
    if (!r.maschere.size) { avvisoBreve('La rete non ha trovato coronarie in questa serie (serve un\'angio-TC coronarica con buon contrasto)'); return; }
    const st = studioDi(V.serie[si]), idxs = [...r.maschere.keys()].sort((a, b) => a - b), mezzo = idxs[idxs.length >> 1], l = r.maschere.get(mezzo);
    const v = { sIdx: si, k: V.attivo, maschere: r.maschere, vol: 0, media: 0, sconfina: false, estensione: 0, unita: unita(img), pet: null, diametro: 0, studio: st.id, data: st.data,
      idx: mezzo, x: l[0] % img.cols, y: (l[0] / img.cols) | 0, _cv: new Map(), manuale: true, ia: 'Coronarie, segmentazione con IA (rete 3D U-Net addestrata su ImageCAS): da controllare', iaBreve: 'coronarie', albero: true };
    V.volumi.push(v); SEG.sel = V.volumi.length - 1;
    await ricalcolaSeg(v);
    avvisoBreve(`Albero coronarico con IA: ${Math.round(r.voxel)} mm³ in ${r.finestre} finestre, ${virgola(r.secondi, 0)} s. Contorno arancione sulle immagini: controllalo e correggilo con pennello e gomma; per la stenosi usa la CPR.`);
  } catch (e) { console.error(e); avvisoBreve('Albero coronarico con IA non riuscito: ' + (e?.message || e)); }
  finally { box.hidden = true; }
}
// interruttore dell'amministratore nella versione per le aziende (Gestione casi → Funzioni con IA); prima in app.js
export async function attivaNC(e, $) {
  const on = e.target.checked;
  try {
    const r = await fetch('/api/impostazioni', { method: 'POST', credentials: 'same-origin', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ coronarieNC: on }) });
    if (!r.ok) throw new Error((await r.json().catch(() => ({}))).errore || r.status);
    const x = await r.json(); $('#gc-msg').textContent = x.coronarieNC ? 'Albero coronarico con IA attivo.' : 'Albero coronarico con IA spento.'; if ($('#btn-coronarie-ia')) $('#btn-coronarie-ia').hidden = !x.coronarieNC;
  } catch (err) { e.target.checked = !on; $('#gc-msg').textContent = 'Impostazione non salvata: ' + err.message; }
}
