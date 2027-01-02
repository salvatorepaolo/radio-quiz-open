// SPDX-License-Identifier: EUPL-1.2
// Percorso delle coronarie (2/1/2027): dalla segmentazione dell'albero (rete di coronarie-ia.js, anche corretta a mano) alle linee centrali
// della coronaria destra, della discendente anteriore e della circonflessa, pronte per la CPR e per l'analisi del vaso dell'MPR.
// - Aorta: seguita strato per strato (seguiAorta, coronarie-3d.js); gli osti sono i punti dell'albero che la toccano.
// - Rami: cammini minimi dall'ostio dentro la maschera, al centro del vaso; i pezzi staccati si riattaccano se distano poco.
// - Nomi: dalla posizione rispetto all'aorta e dalla direzione dei rami. Sono una proposta: si correggono nel pannello.
// percorsi() è un calcolo puro, senza pagina. Strumento didattico: non è un dispositivo medico.
import { seguiAorta } from './coronarie-3d.js';
export const NOMI = ['CDX', 'IVA', 'CX'];
const SALTO = 8, CODA = 0.7;   // mm: distanza massima tra due pezzi dello stesso vaso; raggio sotto il quale la linea si ferma

class Mucchio {   // coda a priorità binaria
  constructor() { this.c = []; this.v = []; }
  get n() { return this.v.length; }
  metti(c, v) { const C = this.c, V = this.v; let i = C.length; C.push(c); V.push(v); while (i) { const p = (i - 1) >> 1; if (C[p] <= c) break; C[i] = C[p]; V[i] = V[p]; i = p; } C[i] = c; V[i] = v; }
  togli() { const C = this.c, V = this.v, r = [C[0], V[0]], c = C.pop(), v = V.pop(), n = C.length; if (n) { let i = 0; for (;;) { let s = 2 * i + 1; if (s >= n) break; if (s + 1 < n && C[s + 1] < C[s]) s++; if (C[s] >= c) break; C[i] = C[s]; V[i] = V[s]; i = s; } C[i] = c; V[i] = v; } return r; }
}
const dist3 = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);

function trovaAorta(vol, mas, lo, hi) {   // griglia di 1 mm: riquadro delle coronarie più 25 mm e tutto quello che c'è sopra
  const { W, H, dati, sp, assi } = vol, D = [W, H, vol.N], su = assi[2][2] >= 0 ? 1 : -1, a0 = lo.map((v, a) => Math.max(0, v * sp[a] - 25)), a1 = hi.map((v, a) => Math.min((D[a] - 1) * sp[a], v * sp[a] + 25));
  if (su > 0) a1[2] = Math.min((D[2] - 1) * sp[2], hi[2] * sp[2] + 45); else a0[2] = Math.max(0, lo[2] * sp[2] - 45);
  const d = a0.map((v, a) => Math.floor(a1[a] - v) + 1), n = d[0] * d[1] * d[2], h = new Float32Array(n), m = new Uint8Array(n), lume = [];
  const ix = (a, t) => Math.min(D[a] - 1, Math.round((a0[a] + t) / sp[a]));
  for (let k = 0, q = 0; k < d[2]; k++) { const K = ix(2, k); for (let j = 0; j < d[1]; j++) { const J = ix(1, j); for (let i = 0; i < d[0]; i++, q++) { const I = ix(0, i); let s = 0, c = 0;
    for (let y = -1; y <= 1; y++) for (let x = -1; x <= 1; x++) { const X = I + x, Y = J + y; if (X >= 0 && Y >= 0 && X < W && Y < H) { s += dati[(K * H + Y) * W + X]; c++; } } h[q] = s / c; } } }
  for (const [x, y, z] of mas) { const g = [x, y, z].map((v, a) => Math.round(v * sp[a] - a0[a])); if (dati[(z * H + y) * W + x] > 120) lume.push(dati[(z * H + y) * W + x]);
    for (let c = -1; c <= 1; c++) for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) { const i = g[0] + a, j = g[1] + b, k = g[2] + c; if (i >= 0 && j >= 0 && k >= 0 && i < d[0] && j < d[1] && k < d[2]) m[(k * d[1] + j) * d[0] + i] = 1; } }
  if (lume.length < 100) return null; lume.sort((a, b) => a - b); const L = lume[lume.length >> 1];
  return [0.62, 0.75, 0.5].map((f) => () => { const r = seguiAorta(h, m, d[0], d[1], d[2], 1, Math.max(150, L * f), su); return r && { m: r.m, d, a0, lume: L, su }; });
}

// distanza (mm) dall'aorta sulla griglia di 1 mm, fino a 14 mm: più in là conta come lontana
function distanzaDa({ m, d: [A, B, C], a0 }) {
  const D = new Map(), M = new Mucchio(), AB = A * B, vic = []; for (let z = -1; z <= 1; z++) for (let y = -1; y <= 1; y++) for (let x = -1; x <= 1; x++) if (x || y || z) vic.push([z * AB + y * A + x, Math.hypot(x, y, z)]);
  for (let k = 1; k < C - 1; k++) for (let j = 1; j < B - 1; j++) for (let i = 1; i < A - 1; i++) { const q = k * AB + j * A + i; if (m[q] && !(m[q - 1] && m[q + 1] && m[q - A] && m[q + A] && m[q - AB] && m[q + AB])) M.metti(0, q); }
  while (M.n) { const [c, q] = M.togli(); if (c > (D.get(q) ?? 0) || c > 14) continue; const i = q % A, j = ((q / A) | 0) % B, k = (q / AB) | 0; if (!i || !j || !k || i === A - 1 || j === B - 1 || k === C - 1) continue;
    for (const [o, l] of vic) { const r = q + o; if (!m[r] && c + l < (D.get(r) ?? 1e6)) { D.set(r, c + l); M.metti(c + l, r); } } }
  return (p) => { const [i, j, k] = p.map((v, a) => Math.round(v - a0[a])); if (i < 0 || j < 0 || k < 0 || i >= A || j >= B || k >= C) return 1e6; const q = k * AB + j * A + i; return m[q] ? 0 : D.get(q) ?? 1e6; };
}
/** vol: { W, H, N, dati (HU), sp, assi, origine }; maschera: Uint8Array sulla stessa griglia.
 *  → { ok, vasi: { CDX|IVA|CX: { punti (mondo), lunghezza, salti } }, rami: [...] } oppure { ok: false, motivo } */
export function percorsi(vol, maschera) {
  const { W, H, N, sp, assi, origine } = vol, WH = W * H, mas = [], lo = [1e9, 1e9, 1e9], hi = [-1, -1, -1];
  for (let p = 0; p < maschera.length; p++) if (maschera[p]) { const c = [p % W, ((p / W) | 0) % H, (p / WH) | 0]; mas.push(c); for (let a = 0; a < 3; a++) { if (c[a] < lo[a]) lo[a] = c[a]; if (c[a] > hi[a]) hi[a] = c[a]; } }
  if (mas.length < 200) return { ok: false, motivo: 'coronarie non trovate in questa serie' };
  const prove = trovaAorta(vol, mas, lo, hi);
  // grafo dei voxel della maschera, in mm lungo gli assi del volume
  const n = mas.length, d = hi.map((v, a) => v - lo[a] + 3), g = new Int32Array(d[0] * d[1] * d[2]).fill(-1), cella = (c) => ((c[2] - lo[2] + 1) * d[1] + c[1] - lo[1] + 1) * d[0] + c[0] - lo[0] + 1;
  const pos = mas.map((c) => c.map((v, a) => v * sp[a])); mas.forEach((c, i) => { g[cella(c)] = i; });
  const vic = []; for (let z = -1; z <= 1; z++) for (let y = -1; y <= 1; y++) for (let x = -1; x <= 1; x++) if (x || y || z) vic.push([(z * d[1] + y) * d[0] + x, Math.hypot(x * sp[0], y * sp[1], z * sp[2])]);
  const cel = mas.map(cella);
  // distanza dal bordo (raggio): onda dai voxel di superficie
  const bordo = new Float64Array(n).fill(Infinity), M0 = new Mucchio(), mezzo = Math.min(...sp) / 2;
  for (let i = 0; i < n; i++) for (const [o] of vic) if (g[cel[i] + o] < 0) { bordo[i] = mezzo; M0.metti(mezzo, i); break; }
  while (M0.n) { const [c, i] = M0.togli(); if (c > bordo[i]) continue; for (const [o, l] of vic) { const j = g[cel[i] + o]; if (j >= 0 && c + l < bordo[j]) { bordo[j] = c + l; M0.metti(c + l, j); } } }
  // pezzi separati
  const pezzo = new Int32Array(n).fill(-1), pezzi = []; for (let s = 0; s < n; s++) { if (pezzo[s] >= 0) continue; const l = [s]; pezzo[s] = pezzi.length; for (let a = 0; a < l.length; a++) for (const [o] of vic) { const j = g[cel[l[a]] + o]; if (j >= 0 && pezzo[j] < 0) { pezzo[j] = pezzi.length; l.push(j); } } pezzi.push(l); }
  // aorta: va bene quella a cui arrivano i due alberi più grandi; altrimenti la migliore, e i nomi restano da controllare
  const vox = sp[0] * sp[1] * sp[2], grandi = pezzi.map((l, t) => t).filter((t) => pezzi[t].length * vox > 150).sort((a, b) => pezzi[b].length - pezzi[a].length).slice(0, 2);
  let ao = null, dAo = null, vicini = -1;
  for (const f of prove || []) { const x = f(); if (!x) continue; const dd = distanzaDa(x), at = (p) => dd(p); const c = grandi.filter((t) => pezzi[t].some((i) => at(pos[i]) <= 12)).length; if (c > vicini) { vicini = c; ao = x; dAo = at; } if (c === grandi.length) break; }
  if (!ao) return { ok: false, motivo: 'non trovo l\'aorta: clicca a mano l\'inizio e la fine del vaso' };
  const [A, B, C] = ao.d, centro = (z) => { const k = Math.max(0, Math.min(C - 1, Math.round(z - ao.a0[2]))); for (let t = 0; t < 12; t++) for (const K of [k + t * ao.su, k - t * ao.su]) { if (K < 0 || K >= C) continue; let s = 0, x = 0, y = 0; for (let j = 0; j < B; j++) for (let i = 0; i < A; i++) if (ao.m[(K * B + j) * A + i]) { s++; x += i; y += j; } if (s > 80) return [ao.a0[0] + x / s, ao.a0[1] + y / s, z]; } return null; };
  const mondoDir = (v) => [0, 1, 2].map((q) => v[0] * assi[0][q] + v[1] * assi[1][q] + v[2] * assi[2][q]);   // LPS: x a sinistra, y indietro, z in alto
  // osti: per ogni pezzo lungo che arriva all'aorta, il punto più vicino; destra e sinistra dall'angolo attorno all'aorta
  const osti = [];
  pezzi.forEach((l, t) => { if (l.length * sp[0] * sp[1] * sp[2] < 40) return; const pr = l.map((i) => [dAo(pos[i]), i]).sort((a, b) => a[0] - b[0]); if (pr[0][0] > (l.length * sp[0] * sp[1] * sp[2] > 150 ? 12 : 4)) return;
    // uno stesso pezzo può toccare l'aorta in due punti (destra e sinistra unite da un errore della rete): un ostio ogni 15 mm
    const sc = []; for (const [v, i] of pr) { if (v > Math.max(3, pr[0][0] + 1)) break; if (sc.every((j) => dist3(pos[i], pos[j]) > 15)) sc.push(i); }
    for (const i of sc) { const c = centro(pos[i][2]); if (!c) continue; const v = mondoDir([pos[i][0] - c[0], pos[i][1] - c[1], 0]), ang = Math.atan2(-v[1], v[0]) * 180 / Math.PI; osti.push({ i, t, ang, sin: ang > -100 && ang < 52 }); } });   // 0° = sinistra del paziente, 90° = davanti
  if (!osti.length) return { ok: false, motivo: 'non trovo l\'origine delle coronarie dall\'aorta: clicca a mano l\'inizio e la fine del vaso' };
  // ponti tra pezzi vicini (calcio, movimento): coppia di punti più vicina, entro SALTO
  const ponti = new Map(), ponte = (a, b, l) => { for (const [x, y] of [[a, b], [b, a]]) { if (!ponti.has(x)) ponti.set(x, []); ponti.get(x).push([y, l]); } };
  const attaccati = new Set(osti.map((o) => o.t)), liberi = pezzi.map((l, t) => t).filter((t) => !attaccati.has(t) && pezzi[t].length * sp[0] * sp[1] * sp[2] > 15);
  // coppie più vicine tra pezzi: punti in cubi di lato SALTO, si guardano solo i cubi accanto
  const utili = new Set([...attaccati, ...liberi]), cubi = new Map(), ch = (x, y, z) => x + ',' + y + ',' + z, cub = (p) => p.map((v) => Math.floor(v / SALTO)), coppie = new Map();
  if (liberi.length) {
    for (const t of utili) pezzi[t].forEach((i) => { if (bordo[i] > mezzo * 2.01) return; const k = ch(...cub(pos[i])); if (!cubi.has(k)) cubi.set(k, []); cubi.get(k).push(i); });   // solo la superficie
    for (const t of liberi) for (const i of pezzi[t]) { if (bordo[i] > mezzo * 2.01) continue; const [x, y, z] = cub(pos[i]);
      for (let c = -1; c <= 1; c++) for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) for (const j of cubi.get(ch(x + a, y + b, z + c)) || []) { const u = pezzo[j]; if (u === t) continue; const v = dist3(pos[i], pos[j]), k = t + ':' + u; if (v <= SALTO && !(coppie.get(k)?.v <= v)) coppie.set(k, { v, i, j, t, u }); } }
    for (let giro = true; giro;) { giro = false; let m = null; for (const c of coppie.values()) if (!attaccati.has(c.t) && attaccati.has(c.u) && (!m || c.v < m.v)) m = c; if (m) { ponte(m.i, m.j, m.v); attaccati.add(m.t); giro = true; } }
  }
  // cammini dall'ostio: costo basso al centro del vaso; lung è la lunghezza vera
  const costo = new Float64Array(n).fill(Infinity), lung = new Float64Array(n), da = new Int32Array(n).fill(-1), di = new Int32Array(n).fill(-1), M = new Mucchio();
  osti.forEach((o, t) => { costo[o.i] = 0; di[o.i] = t; M.metti(0, o.i); });
  while (M.n) { const [c, i] = M.togli(); if (c > costo[i]) continue;
    const passa = (j, l, peso) => { const v = c + l * peso; if (v < costo[j]) { costo[j] = v; lung[j] = lung[i] + l; da[j] = i; di[j] = di[i]; M.metti(v, j); } };
    for (const [o, l] of vic) { const j = g[cel[i] + o]; if (j >= 0) passa(j, l, 1 / (0.15 + bordo[j]) ** 2); } for (const [j, l] of ponti.get(i) || []) passa(j, l, 12); }
  // rami: ogni volta la punta più lontana dall'albero già preso
  const rami = [], alb = new Uint8Array(n), vicAlb = new Float64Array(n).fill(Infinity);
  const copri = (l) => { const Q = new Mucchio(); for (const i of l) { alb[i] = 1; vicAlb[i] = 0; Q.metti(0, i); } while (Q.n) { const [c, i] = Q.togli(); if (c > vicAlb[i]) continue; const fa = (j, v) => { if (v < vicAlb[j]) { vicAlb[j] = v; Q.metti(v, j); } }; for (const [o, k] of vic) { const j = g[cel[i] + o]; if (j >= 0) fa(j, c + k); } for (const [j, k] of ponti.get(i) || []) fa(j, c + k); } };
  copri(osti.map((o) => o.i));
  for (let t = 0; t < 24; t++) { let p = -1; for (let i = 0; i < n; i++) if (costo[i] < Infinity && vicAlb[i] < Infinity && (p < 0 || vicAlb[i] > vicAlb[p])) p = i; if (p < 0 || vicAlb[p] < 8) break;
    const via = []; for (let i = p; i >= 0; i = da[i]) via.push(i); via.reverse(); rami.push({ via, ostio: osti[di[p]], nuovo: vicAlb[p] }); copri(via); }
  // densità lungo il ramo, massimo su 3×3 pixel (i vasi sottili sono larghi uno o due pixel): serve a fermare la linea dove il vaso non è più opacizzato
  const hu = (i) => { const [x, y, z] = mas[i]; let s = -1e4; for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) { const X = x + a, Y = y + b; if (X >= 0 && Y >= 0 && X < W && Y < H) s = Math.max(s, vol.dati[(z * H + Y) * W + X]); } return s; };
  const e = nomina({ hu, rami, pos, bordo, lung, mondoDir, origine, sp, ponti, osti });
  return { ...e, dubbio: vicini < grandi.length };
}

// nomi dei rami dalla direzione, nel sistema del paziente (x sinistra, y dietro, z alto), rispetto all'ostio
function nomina({ hu, rami, pos, bordo, lung, mondoDir, origine, ponti, osti }) {
  const mondo = (p) => mondoDir(p).map((v, q) => v + origine[q]);
  for (const r of rami) { const o = pos[r.ostio.i], f = r.via[r.via.length - 1]; r.len = lung[f]; r.fine = mondoDir(pos[f].map((v, q) => v - o[q])); const s = [0, 0, 0]; let c = 0; for (const i of r.via) if (lung[i] > r.len * 0.4) { const v = mondoDir(pos[i].map((x, q) => x - o[q])); for (let q = 0; q < 3; q++) s[q] += v[q]; c++; } r.med = s.map((v) => v / Math.max(1, c)); }
  const S = rami.filter((r) => r.ostio.sin), D = rami.filter((r) => !r.ostio.sin), piu = (l, f) => l.reduce((m, r) => (!m || f(r) > f(m) ? r : m), null), vasi = {};
  const LM = PESI;
  vasi.IVA = piu(S.filter((r) => r.med[1] < LM.ivaY), (r) => r.len * LM.iva[3] + r.fine[0] * LM.iva[0] + r.fine[1] * LM.iva[1] + r.fine[2] * LM.iva[2]);
  vasi.CX = piu(S.filter((r) => r !== vasi.IVA && r.med[1] > LM.cxY), (r) => r.len * LM.cx[3] + r.fine[0] * LM.cx[0] + r.fine[1] * LM.cx[1] + r.fine[2] * LM.cx[2]);
  vasi.CDX = piu(D, (r) => r.len * LM.cdx[3] + r.fine[0] * LM.cdx[0] + r.fine[1] * LM.cdx[1] + r.fine[2] * LM.cdx[2]);
  const uscita = (r) => { if (!r) return null; const v = linea(r, { hu, pos, bordo, lung, ponti }); return v && { ...v, punti: v.punti.map(mondo) }; };
  const out = {}; for (const k of ['CDX', 'IVA', 'CX']) { const v = uscita(vasi[k]); if (v) out[k] = v; }
  const tutti = rami.map((r) => { const u = uscita(r); return u && { ...u, sin: r.ostio.sin, fine: r.fine, med: r.med, len: r.len }; }).filter(Boolean);
  return Object.keys(out).length || tutti.length ? { ok: true, vasi: out, rami: tutti, osti: osti.length } : { ok: false, motivo: 'nessun ramo abbastanza lungo' };
}
export const PESI = { ivaY: 10, iva: [-0.3, -1, -0.8, 0.5], cxY: -5, cx: [-1, 1, 0, 0.3], cdx: [0, 1, -0.3, 0.6] };
// dalla catena di voxel alla linea: media mobile, fine dove il vaso è troppo sottile, un punto ogni 10 mm circa
function linea(r, { hu, pos, bordo, lung, ponti }) {
  let via = r.via; const R = via.map((i) => bordo[i]), media = (k) => { let s = 0, c = 0; for (let t = Math.max(0, k - 12); t <= Math.min(R.length - 1, k + 12); t++) { s += R[t]; c++; } return s / c; };
  let f = via.length - 1; while (f > 0 && media(f) < CODA && lung[via[f]] > 20) f--; 
  // coda non opacizzata: dalla fine si torna indietro finché la mediana su 5 mm non supera metà del lume del primo tratto
  const h = via.map(hu), med = (a) => a.slice().sort((x, y) => x - y)[a.length >> 1], lume = med(h.filter((_, k) => lung[via[k]] < 30)), f0 = f;
  const spento = (k) => { const l = []; for (let t = k; t >= 0 && lung[via[k]] - lung[via[t]] < 5; t--) l.push(h[t]); return med(l) < 0.5 * lume; };
  while (f > 0 && lung[via[f]] > 20 && spento(f)) f--;
  const fermata = lung[via[f0]] - lung[via[f]] > 5; via = via.slice(0, f + 1);
  const L = lung[via[via.length - 1]]; if (L < 15) return null;
  const lis = via.map((_, k) => { const a = Math.max(0, k - 4), b = Math.min(via.length - 1, k + 4), s = [0, 0, 0]; for (let t = a; t <= b; t++) for (let q = 0; q < 3; q++) s[q] += pos[via[t]][q]; return s.map((v) => v / (b - a + 1)); });
  const salti = via.filter((i, k) => k && ponti.get(i)?.some(([j]) => j === via[k - 1])).map((i) => Math.round(lung[i])), passi = Math.max(2, Math.round(L / 10)), punti = [], ini = Math.min(2, L / 10);
  let k = 0; for (let t = 0; t <= passi; t++) { const s = ini + (L - 1 - ini) * t / passi; while (k < via.length - 1 && lung[via[k]] < s) k++; punti.push(lis[k]); }
  return { punti, lunghezza: L, salti, fermata };
}
/** punto a «s» mm dall'inizio di una spezzata */
export function lungo(P, s) { for (let i = 1; i < P.length; i++) { const l = dist3(P[i - 1], P[i]); if (s <= l || i === P.length - 1) { const t = l ? Math.min(1, s / l) : 0; return P[i - 1].map((v, q) => v + (P[i][q] - v) * t); } s -= l; } return null; }
