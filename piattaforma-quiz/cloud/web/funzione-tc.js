// SPDX-License-Identifier: EUPL-1.2
// Funzione del ventricolo sinistro dalla TC cardiaca multifase (ricostruzioni in più fasi del ciclo, gating retrospettivo).
// Metodo standard a soglia, senza modelli addestrati; senza dipendenze (sito, client, node).
//
//  1. Cavità del VS = crescita di regione 3D dal punto nel sangue (6-connessione), con soglia a metà tra il sangue
//     opacizzato e il miocardio: il bordo endocardico sta dove la densità è a metà strada (come il bordo a metà altezza).
//     Sangue = mediana in una sfera di 5 mm attorno al punto; miocardio = mediana dei valori tra 40 HU e il 60% del
//     sangue in una sfera di 6 cm (tessuto con mezzo di contrasto, esclusi grasso, aria e cavità).
//  2. Base: piano valvolare mitralico, perpendicolare all'asse lungo (apice → centro della mitrale) e passante per il
//     centro della mitrale. Esclude l'atrio sinistro; l'aorta resta fuori perché la valvola aortica sta oltre il piano.
//     La crescita resta anche entro una sfera attorno all'asse lungo (contro le perdite attraverso valvole insufficienti
//     o setti sottili). Il piano si può mettere fase per fase (in sistole la base scende verso l'apice).
//  3. Muscoli papillari e trabecole: inclusi nella cavità (buchi chiusi in ogni immagine assiale), come
//     nella convenzione più usata nelle linee guida SCMR per la RM; si possono escludere.
//     Rumore e setto (26/12): la crescita si fa sul volume lisciato (gaussiana di 0,8 mm) e poi si separano le camere con
//     un'apertura: resta ciò che è collegato al punto da passaggi larghi almeno 6 mm. Senza, nelle TC rumorose il
//     contorno attraversava il setto ed entrava nel ventricolo destro opacizzato (prova su una TC di 20 fasi: 308 ml
//     invece di 211 in telediastole).
//     Discesa della base (26/12): il piano mitralico si segna in telediastole e in telesistole; nelle altre fasi si
//     sposta in proporzione allo svuotamento (pianoFase). Con il piano fermo l'atrio entra nel volume telesistolico
//     e la frazione di eiezione risulta troppo bassa (48% invece di 62% nella stessa prova).
//  4. Volumi in ogni fase; telediastole = volume massimo, telesistole = minimo; gittata sistolica = VTD − VTS;
//     frazione di eiezione = GS / VTD. Indicizzati alla superficie corporea se nota.
//  Riferimenti: Juergens K.U. et al., Radiology 2004;230:403-410 (volumi e frazione di eiezione in TC multifase
//  concordi con la RM); Schulz-Menger J. et al., JCMR 2020;22:19 (convenzioni di contorno, papillari nella cavità).

import { gaussiana } from './vaso.js';

const sotto = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const punto = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const lung = (a) => Math.hypot(a[0], a[1], a[2]);
const mediana = (a) => { if (!a.length) return NaN; const b = Float64Array.from(a).sort(); return b[b.length >> 1]; };

/**
 * vol: { W, H, D, dati (Float32Array o Int16Array, valori in HU, indice = (z·H + y)·W + x), mondo(x, y, z) → [mm] }
 * seme, apice, mitrale: coordinate del mondo in mm (punti cliccati); il seme dentro la cavità.
 * Restituisce { volume (ml), n voxel, sangue, miocardio, soglia, perdita } o { errore }.
 */
export function cavitaVS(vol, { seme, apice, mitrale, voxelMm3, aVoxel, soglia = null, miocardio = null, papillari = true, margine = 1.25, liscia = 0.8, apertura = 3 }) {
  const { W, H, D, dati } = vol;
  const asse = sotto(mitrale, apice), L = lung(asse);
  if (!(L > 20)) return { errore: 'apice e piano mitralico troppo vicini: servono almeno 2 cm' };
  const u = asse.map((x) => x / L), centro = apice.map((x, q) => x + asse[q] / 2), Rmax = (L / 2) * margine;
  const s = aVoxel(seme).map(Math.round);
  const dentroVol = (x, y, z) => x >= 0 && y >= 0 && z >= 0 && x < W && y < H && z < D;
  if (!dentroVol(...s)) return { errore: 'il punto nella cavità è fuori dal volume' };
  const idx = (x, y, z) => (z * H + y) * W + x;
  // sangue attorno al seme (sfera di ~5 mm)
  const r5 = Math.max(1, Math.round(5 / Math.cbrt(voxelMm3))), vs = [];
  for (let dz = -r5; dz <= r5; dz++) for (let dy = -r5; dy <= r5; dy++) for (let dx = -r5; dx <= r5; dx++) {
    if (dx * dx + dy * dy + dz * dz > r5 * r5) continue; const x = s[0] + dx, y = s[1] + dy, z = s[2] + dz; if (dentroVol(x, y, z)) vs.push(dati[idx(x, y, z)]);
  }
  const sangue = mediana(vs);
  if (!(sangue > 150)) return { errore: `nel punto il sangue non è opacizzato (${Math.round(sangue)} HU): metti il punto al centro del ventricolo sinistro` };
  // miocardio: tessuto con contrasto nella sfera di 6 cm attorno al centro della cavità
  if (miocardio == null) {
    const c = aVoxel(centro).map(Math.round), r60 = Math.round(60 / Math.cbrt(voxelMm3)), passo = Math.max(1, Math.round(r60 / 20)), vm = [];
    for (let dz = -r60; dz <= r60; dz += passo) for (let dy = -r60; dy <= r60; dy += passo) for (let dx = -r60; dx <= r60; dx += passo) {
      if (dx * dx + dy * dy + dz * dz > r60 * r60) continue; const x = c[0] + dx, y = c[1] + dy, z = c[2] + dz; if (!dentroVol(x, y, z)) continue;
      const v = dati[idx(x, y, z)]; if (v >= 40 && v <= 0.6 * sangue) vm.push(v);
    }
    miocardio = vm.length > 50 ? mediana(vm) : 100;
  }
  const thr = soglia ?? (sangue + miocardio) / 2;
  const o0 = vol.mondo(0, 0, 0), sp = [vol.mondo(1, 0, 0), vol.mondo(0, 1, 0), vol.mondo(0, 0, 1)].map((w) => lung(sotto(w, o0)));
  const lisci = liscia > 0 ? gaussiana(dati, W, H, D, sp.map((x) => liscia / x)) : dati;
  // crescita di regione con i vincoli del piano mitralico e della sfera
  const m = new Uint8Array(W * H * D), coda = new Int32Array(W * H * D);
  const ammesso = (x, y, z) => {
    const w = vol.mondo(x, y, z), d = sotto(w, apice), t = punto(d, u);
    if (t > L || t < -5) return false;                         // oltre il piano mitralico o dietro l'apice
    return lung(sotto(w, centro)) <= Rmax;
  };
  let n = 0, t0 = 0, perdita = 0; const i0 = idx(...s); m[i0] = 1; coda[n++] = i0;
  while (t0 < n) {
    const j = coda[t0++], x = j % W, y = ((j / W) | 0) % H, z = (j / (W * H)) | 0;
    for (const [dx, dy, dz] of [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]]) {
      const xx = x + dx, yy = y + dy, zz = z + dz; if (!dentroVol(xx, yy, zz)) continue;
      const jj = idx(xx, yy, zz); if (m[jj] || lisci[jj] < thr) continue;
      if (!ammesso(xx, yy, zz)) { perdita++; continue; }
      m[jj] = 1; coda[n++] = jj;
    }
  }
  if (apertura > 0) {
    // seconda apertura più larga: se il volume cala di oltre il 12% c'era ancora un varco, e vale quella
    const r = Math.min(apertura, L / 25), m2 = m.slice(); let ap = separaCamere(vol, m, s, sp, r);
    const largo = ap ? separaCamere(vol, m2, s, sp, 1.5 * r) : 0;
    if (largo && largo < 0.88 * ap) { m.set(m2); ap = largo; }
    if (!ap) return { errore: 'la cavità è troppo stretta attorno al punto: mettilo al centro del ventricolo sinistro' };
    n = ap;
  }
  // papillari e trabecole: buchi chiusi nelle sezioni perpendicolari all'asse lungo (piani a passo di 1 mm)
  let aggiunti = 0;
  if (papillari) aggiunti = chiudiBuchi(vol, m, { ammesso });
  return { volume: (n + aggiunti) * voxelMm3 / 1000, n: n + aggiunti, sangue, miocardio, soglia: thr, papillari: aggiunti * voxelMm3 / 1000, perdita, maschera: m };
}

// distanza al quadrato (mm²) dal più vicino voxel con f = 0, esatta (Felzenszwalb e Huttenlocher, Theory Comput 2012)
export function distanza2(f, W, H, D, sp) {
  const G = 1e12, d = new Float32Array(f.length); for (let q = 0; q < d.length; q++) d[q] = f[q] ? G : 0;
  const M = Math.max(W, H, D), g = new Float64Array(M), v = new Int32Array(M), z = new Float64Array(M + 1);
  const riga = (o, s, n, h) => {
    const h2 = h * h; let k = 0, c = false; for (let q = 0; q < n; q++) { g[q] = d[o + q * s]; if (g[q]) c = true; } if (!c) return;
    v[0] = 0; z[0] = -Infinity; z[1] = Infinity;
    for (let q = 1; q < n; q++) { let x; for (;;) { const p = v[k]; x = ((g[q] + h2 * q * q) - (g[p] + h2 * p * p)) / (2 * h2 * (q - p)); if (x > z[k] || !k) break; k--; } if (x <= z[k]) { v[k] = q; } else { k++; v[k] = q; z[k] = x; } z[k + 1] = Infinity; }
    k = 0; for (let q = 0; q < n; q++) { while (z[k + 1] < q) k++; const p = v[k]; d[o + q * s] = h2 * (q - p) * (q - p) + g[p]; }
  };
  for (let k = 0; k < D; k++) for (let j = 0; j < H; j++) riga((k * H + j) * W, 1, W, sp[0]);
  for (let k = 0; k < D; k++) for (let i = 0; i < W; i++) riga(k * W * H + i, W, H, sp[1]);
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) riga(j * W + i, W * H, D, sp[2]);
  return d;
}

// apertura della cavità: nucleo = voxel ad almeno «r» mm dal bordo, collegati al punto; poi si riprende il bordo entro
// r + 0,9 mm dal nucleo. I ponti più stretti di 2·r (rumore nel setto) cadono. Modifica m, restituisce i voxel rimasti
function separaCamere(vol, m, s, sp, r) {
  const { W, H, D } = vol, WH = W * H, d = distanza2(m, W, H, D, sp), r2 = r * r;
  let i0 = -1, best = 100;   // partenza: il voxel del nucleo più vicino al punto, entro 10 mm
  const R = sp.map((x) => Math.ceil(10 / x));
  for (let z = Math.max(0, s[2] - R[2]); z <= Math.min(D - 1, s[2] + R[2]); z++) for (let y = Math.max(0, s[1] - R[1]); y <= Math.min(H - 1, s[1] + R[1]); y++) for (let x = Math.max(0, s[0] - R[0]); x <= Math.min(W - 1, s[0] + R[0]); x++) {
    const j = z * WH + y * W + x; if (d[j] <= r2) continue; const q = ((x - s[0]) * sp[0]) ** 2 + ((y - s[1]) * sp[1]) ** 2 + ((z - s[2]) * sp[2]) ** 2; if (q < best) { best = q; i0 = j; } }
  if (i0 < 0) return 0;
  const fuori = new Uint8Array(m.length).fill(1), coda = [i0]; fuori[i0] = 0;   // 0 = nucleo collegato
  while (coda.length) { const j = coda.pop(), x = j % W, y = ((j / W) | 0) % H, z = (j / WH) | 0;
    for (const [q, ok] of [[j - 1, x > 0], [j + 1, x < W - 1], [j - W, y > 0], [j + W, y < H - 1], [j - WH, z > 0], [j + WH, z < D - 1]]) if (ok && fuori[q] && d[q] > r2) { fuori[q] = 0; coda.push(q); } }
  const e = distanza2(fuori, W, H, D, sp), lim = (r + 0.9) ** 2; let n = 0;
  for (let q = 0; q < m.length; q++) if (m[q]) { if (e[q] <= lim) n++; else m[q] = 0; }
  return n;
}

/** punti di una fase: tra telediastole e telesistole apice e mitrale si spostano in proporzione allo svuotamento.
 * td, ts = { apice, mitrale }; volume, max, min = volumi del primo giro (piano fermo) */
export function pianoFase(td, ts, volume, max, min) {
  const k = max > min && Number.isFinite(volume) ? Math.max(0, Math.min(1, (max - volume) / (max - min))) : 0, mix = (a, b) => a.map((x, q) => x + (b[q] - x) * k);
  return { apice: mix(td.apice, ts.apice), mitrale: mix(td.mitrale, ts.mitrale), k };
}

// chiusura dei buchi della cavità in ogni immagine (piano z): i pixel non raggiungibili dal bordo del riquadro senza
// attraversare la cavità sono buchi (muscoli papillari, trabecole) e si aggiungono, se rispettano i vincoli
function chiudiBuchi(vol, m, { ammesso }) {
  const { W, H, D } = vol, WH = W * H;
  let x0 = W, y0 = H, z0 = D, x1 = -1, y1 = -1, z1 = -1;
  for (let z = 0; z < D; z++) for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (m[z * WH + y * W + x]) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; if (z < z0) z0 = z; if (z > z1) z1 = z; }
  if (x1 < 0) return 0;
  x0 = Math.max(0, x0 - 1); y0 = Math.max(0, y0 - 1); x1 = Math.min(W - 1, x1 + 1); y1 = Math.min(H - 1, y1 + 1);
  const w = x1 - x0 + 1, h = y1 - y0 + 1, fuori = new Uint8Array(w * h), coda = new Int32Array(w * h);
  let agg = 0;
  for (let z = z0; z <= z1; z++) {
    fuori.fill(0); let n = 0, t = 0;
    const metti = (x, y) => { const j = y * w + x; if (fuori[j] || m[z * WH + (y + y0) * W + x + x0]) return; fuori[j] = 1; coda[n++] = j; };
    for (let x = 0; x < w; x++) { metti(x, 0); metti(x, h - 1); }
    for (let y = 0; y < h; y++) { metti(0, y); metti(w - 1, y); }
    while (t < n) { const j = coda[t++], x = j % w, y = (j / w) | 0; if (x > 0) metti(x - 1, y); if (x < w - 1) metti(x + 1, y); if (y > 0) metti(x, y - 1); if (y < h - 1) metti(x, y + 1); }
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const i = z * WH + (y + y0) * W + x + x0;
      if (!fuori[y * w + x] && !m[i] && ammesso(x + x0, y + y0, z)) { m[i] = 1; agg++; }
    }
  }
  return agg;
}

/** fasi: [{ fase: '0%', volume: ml }] → telediastole, telesistole, gittata, frazione di eiezione (con la superficie corporea, gli indici) */
export function funzione(fasi, { bsa = null } = {}) {
  const ok = fasi.filter((f) => Number.isFinite(f.volume) && f.volume > 0);
  if (ok.length < 2) return null;
  const td = ok.reduce((a, f) => (f.volume > a.volume ? f : a)), ts = ok.reduce((a, f) => (f.volume < a.volume ? f : a));
  const gs = td.volume - ts.volume, fe = gs / td.volume;
  const ind = (x) => (bsa > 0 ? x / bsa : null);
  return { vtd: td.volume, vts: ts.volume, gs, fe, faseTD: td.fase, faseTS: ts.fase, vtdi: ind(td.volume), vtsi: ind(ts.volume), gsi: ind(gs),
    giudizio: fe >= 0.55 ? 'normale' : fe >= 0.45 ? 'lievemente ridotta' : fe >= 0.30 ? 'moderatamente ridotta' : 'severamente ridotta' };
}

/** superficie corporea di Mosteller (m²) */
export const mosteller = (cm, kg) => (cm > 0 && kg > 0 ? Math.sqrt(cm * kg / 3600) : null);

/** fasi dalla descrizione o dal tag 0020,9241 (percentuale del ciclo): '0%', '40 %', 'BestDiast 75%'… → numero, o null */
export function percentualeFase(testo) {
  const m = /(\d{1,3}(?:[.,]\d)?)\s*%/.exec(String(testo || ''));
  if (!m) return null; const v = parseFloat(m[1].replace(',', '.')); return v >= 0 && v <= 100 ? v : null;
}

// maschera della cavità → elenchi di pixel per immagine, come le segmentazioni del pennello (maschere-modifica.js)
export function fetteMaschera(m, { x0, y0, z0, Wd, Hd, Dd, cols }) {
  const out = new Map(); for (let z = 0, j = 0; z < Dd; z++) { const l = []; for (let y = 0; y < Hd; y++) for (let x = 0; x < Wd; x++, j++) if (m[j]) l.push((y + y0) * cols + x + x0); if (l.length) out.set(z + z0, Uint32Array.from(l)); }
  return out;
}
