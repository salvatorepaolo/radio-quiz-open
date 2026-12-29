// SPDX-License-Identifier: EUPL-1.2
// Arterie del collo e dell'encefalo con IA (28/12/2026), calcolate su questo computer: dall'arco aortico al poligono di Willis.
// Rete: Arterial, trained model weights 2.0 (Vall d'Hebron Research Institute e Universitat de Barcelona), CC BY-NC 4.0,
// doi:10.5281/zenodo.23488527; metodo di Canals P. et al., Comput Med Imaging Graph 2023;104:102170,
// doi:10.1016/j.compmedimag.2022.102170. Modificata: solo la rete «extracranial_vessels» a bassa risoluzione, in ONNX con pesi a 8 bit.
// Solo uso non commerciale: nella versione on premise non c'è. Il codice di Arterial non è usato qui.
// Gira nel browser con onnxruntime-web (MIT): le immagini non escono dal computer. Stesso calcolo di strumenti/arterie_collo_ia.py
// in modalità veloce. Strumento didattico: non è un dispositivo medico.

export const VERSIONE = 'arterie-collo-v1';
export const CARTELLA = `/modelli-ia/${VERSIONE}/`;
export const MB = 31, FIN = [112, 192, 112], PASSO = [1.2453539690636477, 1.1593113484761541, 1.2453539690636477];   // (y, z, x): finestra in voxel e passo in mm
export const FILE = CARTELLA + 'arterie-collo.onnx', CACHE = 'rq-modelli-' + VERSIONE, QUOTA = 0.86, MEMORIA = 1.5;   // GB per processo

export async function giaScaricato() { try { return !!(await (await caches.open(CACHE)).match(FILE)); } catch { return false; } }
async function prendiModello(avanza) {
  let c = null; try { c = await caches.open(CACHE); const g = await c.match(FILE); if (g) return g.arrayBuffer(); } catch { /* senza cache si scarica ogni volta */ }
  const r = await fetch(FILE); if (!r.ok) throw new Error('rete non installata (HTTP ' + r.status + ')');
  const rd = r.body.getReader(), pezzi = []; let n = 0;
  for (;;) { const { done, value } = await rd.read(); if (done) break; pezzi.push(value); n += value.length; avanza(0, `Scarico la rete: ${Math.round(n / 1e6)} di ${MB} MB (una volta sola)`); }
  const b = new Blob(pezzi); try { await c?.put(FILE, new Response(b)); } catch { /* spazio finito: si usa senza salvarla */ }
  return b.arrayBuffer();
}
export function quantiWorker(m = navigator.deviceMemory || 8, cpu = navigator.hardwareConcurrency || 2) { return Math.max(1, Math.min(4, cpu - 1, Math.floor(m * 0.6 / MEMORIA))); }
let MOTORE = null;
async function motore(quanti, avanza) {
  if (MOTORE) return MOTORE;
  const M = { workers: [], fermo: false }; MOTORE = M;
  try {
    const modello = await prendiModello(avanza); if (M.fermo) throw new Error('annullato');
    avanza(0.03, `Avvio ${quanti === 1 ? 'un processo' : quanti + ' processi'}…`);
    const liberi = [], attesa = [];
    const libera = (w) => { const p = attesa.shift(); if (p) { w.lavoro = p; w.postMessage({ dati: p.dati, forma: FIN }, [p.dati.buffer]); } else liberi.push(w); };
    const avvia = (indirizzo) => new Promise((ok, ko) => {
      const w = new Worker(new URL(indirizzo, import.meta.url), { type: 'module' }); M.workers.push(w); w.ko = ko;
      w.onmessage = (e) => { if (e.data.pronto) ok(w); else if (e.data.errore && !w.lavoro) ko(new Error(e.data.errore)); else { const l = w.lavoro; w.lavoro = null; e.data.errore ? l.ko(new Error(e.data.errore)) : l.ok(e.data.uscita); libera(w); } };
      w.onerror = (e) => { const l = w.lavoro; w.lavoro = null; (l?.ko || ko)(new Error(e.message || 'errore del processo (memoria?)')); };
      w.postMessage({ modello: modello.slice(0) });
    });
    // nel visualizzatore scaricabile il processo sta sotto /client/, così funziona anche senza rete (come coronarie-ia.js)
    const uno = () => (location.pathname.startsWith('/client/') ? avvia('/client/arterie-collo-worker.js').catch((e) => { if (M.fermo) throw e; return avvia('./arterie-collo-worker.js'); }) : avvia('./arterie-collo-worker.js'));
    (await Promise.all(Array.from({ length: quanti }, uno))).forEach(libera);
    M.esegui = (dati) => new Promise((ok, ko) => { const p = { dati, ok, ko }, w = liberi.shift(); if (w) { w.lavoro = p; w.postMessage({ dati, forma: FIN }, [dati.buffer]); } else attesa.push(p); });
    M.annulla = () => attesa.splice(0).forEach((p) => p.ko(new Error('annullato')));
    return M;
  } catch (e) { M.workers.forEach((w) => w.terminate()); if (MOTORE === M) MOTORE = null; throw e; }
}
/** ferma il calcolo in corso e libera la memoria */
export function chiudi() { const M = MOTORE; MOTORE = null; if (!M) return; M.fermo = true; M.annulla?.(); M.workers.forEach((w) => { w.terminate(); w.lavoro?.ko(new Error('annullato')); w.ko?.(new Error('annullato')); }); }

// ------------------------------------------------------------------ preparazione (funzioni pure, provate in test/arterie-collo.test.mjs)
function inversa3(m) {
  const [a, b, c, d, e, f, g, h, i] = m, A = e * i - f * h, B = -(d * i - f * g), C = d * h - e * g, det = a * A + b * B + c * C;
  return [A / det, -(b * i - c * h) / det, (b * f - c * e) / det, B / det, (a * i - c * g) / det, -(a * f - c * d) / det, C / det, -(a * h - b * g) / det, (a * e - b * d) / det];
}
/** vol { W, H, N, dati (HU), assi, sp, origine } in LPS → valori normalizzati sulla griglia della rete, ordine (y, z, x) */
export function prepara(vol) {
  const { W, H, N, dati, assi: A, sp, origine: o } = vol, WH = W * H, n = dati.length, taglia = (v) => (v < -1024 ? -1024 : v > 3071 ? 3071 : v);
  let s1 = 0, s2 = 0; for (let p = 0; p < n; p++) { const v = taglia(dati[p]); s1 += v; s2 += v * v; }
  const media = s1 / n, ds = Math.sqrt(Math.max(1, s2 / n - media * media));
  const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9];
  for (const i of [0, W - 1]) for (const j of [0, H - 1]) for (const k of [0, N - 1]) for (let c = 0; c < 3; c++) { const v = o[c] + i * sp[0] * A[0][c] + j * sp[1] * A[1][c] + k * sp[2] * A[2][c]; lo[c] = Math.min(lo[c], v); hi[c] = Math.max(hi[c], v); }
  const P = [PASSO[2], PASSO[0], PASSO[1]], d = [0, 1, 2].map((c) => Math.floor((hi[c] - lo[c]) / P[c] + 1e-6) + 1);   // x, y, z
  const M = inversa3([A[0][0] * sp[0], A[1][0] * sp[1], A[2][0] * sp[2], A[0][1] * sp[0], A[1][1] * sp[1], A[2][1] * sp[2], A[0][2] * sp[0], A[1][2] * sp[1], A[2][2] * sp[2]]);
  const x = new Float32Array(d[0] * d[1] * d[2]), e = 1e-4; let w = 0;
  for (let j = 0; j < d[1]; j++) for (let k = 0; k < d[2]; k++) for (let i = 0; i < d[0]; i++, w++) {
    const q0 = lo[0] + i * P[0] - o[0], q1 = lo[1] + j * P[1] - o[1], q2 = lo[2] + k * P[2] - o[2];
    const a = M[0] * q0 + M[1] * q1 + M[2] * q2, b = M[3] * q0 + M[4] * q1 + M[5] * q2, c = M[6] * q0 + M[7] * q1 + M[8] * q2;
    let v = -1024;
    if (a >= -e && b >= -e && c >= -e && a <= W - 1 + e && b <= H - 1 + e && c <= N - 1 + e) {
      const i0 = Math.max(0, Math.min(W - 2, Math.floor(a))), j0 = Math.max(0, Math.min(H - 2, Math.floor(b))), k0 = Math.max(0, Math.min(N - 2, Math.floor(c))), fx = a - i0, fy = b - j0, fz = c - k0, p = k0 * WH + j0 * W + i0, q = p + WH;
      const t = (r) => (taglia(dati[r]) * (1 - fx) + taglia(dati[r + 1]) * fx) * (1 - fy) + (taglia(dati[r + W]) * (1 - fx) + taglia(dati[r + W + 1]) * fx) * fy;
      v = t(p) * (1 - fz) + t(q) * fz;
    }
    x[w] = (v - media) / ds;
  }
  return { x, d: [d[1], d[2], d[0]], origine: lo, fuori: (-1024 - media) / ds, media };
}
/** inizi delle finestre lungo un asse */
export function inizi(n, p, quota = QUOTA) { const k = Math.ceil(Math.max(0, n - p) / (p * quota)) + 1; return k === 1 ? [0] : Array.from({ length: k }, (_, i) => Math.round((n - p) * i / (k - 1))); }
const PESI = FIN.map((p) => Float32Array.from({ length: p }, (_, i) => Math.exp(-(((i - (p >> 1)) / (p / 8)) ** 2) / 2)));
export async function segmenta({ x, d, fuori }, esegui, avanza = () => {}) {
  const D = d.map((v, a) => Math.max(v, FIN[a])), somma = new Float32Array(D[0] * D[1] * D[2]), peso = new Float32Array(somma.length), q = [];
  for (const a of inizi(D[0], FIN[0])) for (const b of inizi(D[1], FIN[1])) for (const c of inizi(D[2], FIN[2])) q.push([a, b, c]);
  let fatte = 0; avanza(0, `Cerco le arterie: 0 di ${q.length} parti…`);
  await Promise.all(q.map(async ([a0, b0, c0]) => {
    const f = new Float32Array(FIN[0] * FIN[1] * FIN[2]).fill(fuori), nc = Math.min(FIN[2], d[2] - c0);
    for (let a = 0; a < FIN[0] && a0 + a < d[0]; a++) for (let b = 0; b < FIN[1] && b0 + b < d[1]; b++) { const s = ((a0 + a) * d[1] + b0 + b) * d[2] + c0; f.set(x.subarray(s, s + nc), (a * FIN[1] + b) * FIN[2]); }
    const u = await esegui(f);
    for (let a = 0, w = 0; a < FIN[0]; a++) for (let b = 0; b < FIN[1]; b++) { const s = ((a0 + a) * D[1] + b0 + b) * D[2] + c0, pab = PESI[0][a] * PESI[1][b];
      for (let c = 0; c < FIN[2]; c++, w++) { const g = Math.max(1e-4, pab * PESI[2][c]); somma[s + c] += u[w] * g; peso[s + c] += g; } }
    avanza(++fatte / q.length, `Cerco le arterie: ${fatte} di ${q.length} parti…`);
  }));
  // uscita (z, y, x), come i file dei casi
  const p = new Float32Array(d[0] * d[1] * d[2]);
  for (let k = 0, w = 0; k < d[1]; k++) for (let j = 0; j < d[0]; j++) { const s = (j * D[1] + k) * D[2]; for (let i = 0; i < d[2]; i++, w++) p[w] = somma[s + i] / peso[s + i]; }
  return p;
}
/** toglie i frammenti sotto 150 mm³ (tiene i pezzi grandi anche se staccati, per esempio oltre un'occlusione) → Uint8Array 0-255 */
export function pulisci(p, [X, Y, Z], sp, minimo = 150) {
  const XY = X * Y, n = p.length, vv = sp[0] * sp[1] * sp[2], lab = new Int32Array(n), coda = new Int32Array(n), pezzi = []; let tieni = new Uint8Array(n), L = 0;
  const vicini = (q, fn) => { const i = q % X, j = ((q / X) | 0) % Y, k = (q / XY) | 0; for (let c = -1; c <= 1; c++) for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) { const ii = i + a, jj = j + b, kk = k + c; if (ii >= 0 && jj >= 0 && kk >= 0 && ii < X && jj < Y && kk < Z) fn(kk * XY + jj * X + ii); } };
  for (let q0 = 0; q0 < n; q0++) { if (p[q0] <= 0.5 || lab[q0]) continue; L++; let t = 0, m = 0; coda[m++] = q0; lab[q0] = L;
    while (t < m) vicini(coda[t++], (r) => { if (p[r] > 0.5 && !lab[r]) { lab[r] = L; coda[m++] = r; } });
    if (m * vv >= minimo) { for (let h = 0; h < m; h++) tieni[coda[h]] = 1; pezzi.push(m * vv / 1000); } }
  for (let g = 0; g < 2; g++) { const t2 = tieni.slice(); for (let q = 0; q < n; q++) if (tieni[q]) vicini(q, (r) => { t2[r] = 1; }); tieni = t2; }
  const out = new Uint8Array(n); for (let q = 0; q < n; q++) if (tieni[q]) { const v = Math.round(p[q] * 255); out[q] = v < 8 ? 0 : v; }
  return { prob: out, pezzi: pezzi.sort((a, b) => b - a) };
}
/** motivo per non usare il risultato, oppure null */
export function controlla(prob, [X, Y, Z], sp, prep) {
  const XY = X * Y; let k0 = Z, k1 = -1; const hu = [];
  for (let k = 0, q = 0; k < Z; k++) for (let j = 0; j < Y; j++) for (let i = 0; i < X; i++, q++) if (prob[q] > 127) { if (k < k0) k0 = k; k1 = k; if (prob[q] > 229) hu.push(prep.x[(j * prep.d[1] + k) * prep.d[2] + i]); }
  if (k1 < 0 || !hu.length || XY === 0) return 'nessuna arteria trovata: serve un\'angio-TC del collo o dell\'encefalo';
  if ((k1 - k0 + 1) * sp[2] < 100) return 'arterie trovate solo per un tratto breve: l\'esame deve comprendere il collo';
  hu.sort((a, b) => a - b); const med = hu[hu.length >> 1] * (-1024 - prep.media) / prep.fuori + prep.media;
  return med < 180 ? 'il sangue non ha contrasto a sufficienza: serve un\'angio-TC' : null;
}
/** tutto: volume → { geo, prob, secondi, quanti }, lo stesso formato di ia/<serie>.ac.gz */
export async function arterieCollo(vol, avanza = () => {}) {
  const t0 = performance.now(), quanti = quantiWorker();
  try {
    const M = await motore(quanti, avanza);
    avanza(0.05, 'Preparo l\'esame…'); await new Promise((r) => setTimeout(r)); if (M.fermo) throw new Error('annullato');
    const prep = prepara(vol), sp = [PASSO[2], PASSO[0], PASSO[1]], dim = [prep.d[2], prep.d[0], prep.d[1]];
    const p = await segmenta(prep, M.esegui, (f, t) => avanza(0.08 + 0.88 * f, t)); if (M.fermo) throw new Error('annullato');
    const { prob, pezzi } = pulisci(p, dim, sp), motivo = controlla(prob, dim, sp, prep); if (motivo) throw new Error(motivo);
    return { geo: { dim, sp, origine: prep.origine, assi: [[1, 0, 0], [0, 1, 0], [0, 0, 1]], pezzi_ml: pezzi }, prob, secondi: Math.round((performance.now() - t0) / 1000), quanti };
  } finally { chiudi(); }
}

// ------------------------------------------------------------------ dalla pagina (app.js): stato e funzioni arrivano come argomenti
const AVVISO = 'Arterie trovate dall\'IA (Arterial, VHIR e UB, CC BY-NC 4.0, modificata), per uso didattico: un\'interruzione può essere un errore della rete e non un\'occlusione, e una stenosi può non vedersi. Controlla sempre sulle immagini';
/** arterie per la vista 3D: già calcolate nel caso, oppure calcolate qui dopo una conferma. null = niente vista (messaggio già mostrato) */
export async function perVista({ $, MPR, V, ARTERIE_LOC, sel, scaricaGz, statoMPR, mostra3D, aggiorna3d, calcolabili }) {
  const ia = MPR.ia, g = ia?.geo?.arterie_collo, mio = MPR.token, serie = MPR.serieIA, vecchio = () => mio !== MPR.token, con = (a) => ({ ...a, avviso: AVVISO });
  if (g?.file && !ia.arterieCollo) {
    statoMPR('Scarico le arterie…'); ia.arterieCollo = await scaricaGz(`/casi/${V.caso.id}/ia/${g.file}`).catch(() => null); if (vecchio()) return null;
    statoMPR(''); if (sel.value !== 'QR-arterie-ia') { aggiorna3d(); return null; }
  }
  if (ia?.arterieCollo) return con({ geo: g, prob: ia.arterieCollo });
  if (serie && ARTERIE_LOC.has(serie)) return con(ARTERIE_LOC.get(serie));
  if (!serie || !calcolabili()) { $('#mpr-info').textContent = '3D: arterie con IA non disponibili per questa serie'; return null; }
  let msg = '', r = null; sel.disabled = true;
  try { r = await calcolaQui({ $, MPR, statoMPR, mio }); if (r) ARTERIE_LOC.set(serie, r); }
  catch (e) { if (!/annullato/.test(e?.message)) { console.error(e); msg = '3D: arterie con IA non riuscite: ' + (e?.message || e); } }
  finally { sel.disabled = false; }
  if (vecchio()) return null; statoMPR('');
  if (!r) { sel.value = 'mpr'; mostra3D(false); $('#mpr-info').textContent = msg; return null; }
  return con(r);
}
// scaricamento, tempo e memoria si dicono prima; «Annulla» ferma i processi e libera la memoria
async function calcolaQui({ $, MPR, statoMPR, mio }) {
  const gia = await giaScaricato(), n = quantiWorker();
  const si = await new Promise((ok) => {
    statoMPR(`<b>Arterie del collo con IA</b><br>Il calcolo si fa su questo computer: le immagini non escono. Può durare alcuni minuti e usa circa ${Math.max(2, Math.round(n * MEMORIA))} GB di memoria.${gia ? '' : ` La prima volta si scarica la rete (${MB} MB).`}<br><span class="small">Arterial, VHIR e UB, CC BY-NC 4.0, modificata: solo uso didattico e non commerciale.</span><br><br><button id="art-via">Calcola</button> <button id="art-no">Annulla</button>`);
    $('#art-via').onclick = () => ok(true); $('#art-no').onclick = () => ok(false);
  });
  if (!si || mio !== MPR.token) return null;
  statoMPR('<span id="art-testo">Preparo…</span><br><br><button id="art-ferma">Annulla</button>'); $('#art-ferma').onclick = () => chiudi();
  const guardia = setInterval(() => { if (mio !== MPR.token) chiudi(); }, 1000);   // MPR chiuso o altra serie
  try { return await arterieCollo(await MPR.modulo.volumeAperto(), (f, t) => { const e = $('#art-testo'); if (e && mio === MPR.token) e.textContent = `${t} ${Math.round(f * 100)}%`; }); }
  finally { clearInterval(guardia); }
}
