// SPDX-License-Identifier: EUPL-1.2
// Aorta in TC con contrasto quando la serie non ha le etichette degli organi (2/1/2027). Solo calcoli, senza DOM.
// La crescita per componenti di mpr3d.src.js trova bene il sangue ma, toccando il ventricolo, le vene o una vertebra, li prendeva
// interi. Qui si usa solo per scegliere il punto di partenza: poi il vaso si segue sezione per sezione (vasoDaSeme), la discendente
// e l'ascendente da sole, e l'arco si riempie nello spazio tra le due. L'ascendente si ferma alla radice, l'addominale al carrefour.
import { vasoDaSeme } from './vasi-tc.js';

const mediana = (a) => { const b = [...a].sort((x, y) => x - y); return b.length ? b[b.length >> 1] : null; };

/** componenti connesse di uno strato: { n, cx, cy, tondo, area } */
function pezzi(buono, W, H, lab, coda) {
  lab.fill(0); const out = [];
  for (let q0 = 0; q0 < W * H; q0++) { if (lab[q0] || !buono(q0)) continue;
    let qi = 0, qn = 0, sx = 0, sy = 0, x0 = W, x1 = 0, y0 = H, y1 = 0; coda[qn++] = q0; lab[q0] = 1;
    while (qi < qn) { const q = coda[qi++], x = q % W, y = (q / W) | 0; sx += x; sy += y; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y;
      for (const [b, ok] of [[q - 1, x > 0], [q + 1, x < W - 1], [q - W, y > 0], [q + W, y < H - 1]]) if (ok && !lab[b] && buono(b)) { lab[b] = 1; coda[qn++] = b; } }
    const bw = x1 - x0 + 1, bh = y1 - y0 + 1; out.push({ n: qn, cx: sx / qn, cy: sy / qn, tondo: qn / (Math.PI / 4 * bw * bh), forma: Math.max(bw / bh, bh / bw), q: coda[qn >> 1] }); }
  return out;
}
/** sezioni (centro, raggio in mm) di una maschera strato per strato */
function sezioni(m, R) {
  const { W, H, N, sp } = R, WH = W * H, out = new Array(N).fill(null);
  for (let k = 0; k < N; k++) { let n = 0, x = 0, y = 0; for (let q = 0; q < WH; q++) if (m[k * WH + q]) { n++; x += q % W; y += (q / W) | 0; } if (n) out[k] = { cx: x / n, cy: y / n, rag: Math.sqrt(n * sp[0] * sp[1] / Math.PI) }; }
  return out;
}

// punto più interno di una zona di sangue vicino a (cx, cy): { x, y, v } con v = profondità in mm
function centroVicino(d, W, H, sp, cx, cy, raggio) {
  let b = null; const rx = Math.ceil(raggio / sp[0]), ry = Math.ceil(raggio / sp[1]);
  for (let y = Math.max(1, Math.round(cy) - ry); y <= Math.min(H - 2, Math.round(cy) + ry); y++) for (let x = Math.max(1, Math.round(cx) - rx); x <= Math.min(W - 2, Math.round(cx) + rx); x++) {
    const v = d[y * W + x], l = Math.hypot((x - cx) * sp[0], (y - cy) * sp[1]); if (v < 3 || l > raggio) continue; const voto = v - l * 0.35; if (!b || voto > b.voto) b = { x, y, v, voto }; }
  return b;
}
// corpi vertebrali: attorno c'è la corticale e dentro la densità è poco omogenea
export function spongiosaDi(R, m) {
  const { r, W, H, N, sp } = R, WH = W * H; let t = 0, u = 0; const cv = [];
  const S = sezioni(m, R); for (let k = 0; k < N; k++) { const s = S[k]; if (!s) continue; const o = k * WH; let n = 0, a = 0, b = 0;
    for (let g = 0; g < 32; g++) for (const e of [1, 2.5, 4]) { const x = Math.round(s.cx + Math.cos(g / 16 * Math.PI) * (s.rag + e) / sp[0]), y = Math.round(s.cy + Math.sin(g / 16 * Math.PI) * (s.rag + e) / sp[1]); if (x < 0 || y < 0 || x >= W || y >= H) continue; t++; if ((R.rmax || r)[o + y * W + x] >= 300) u++; }
    for (let q = 0; q < WH; q++) if (m[o + q]) { const v = r[o + q]; n++; a += v; b += v * v; } cv.push(Math.sqrt(Math.max(0, b / n - (a / n) ** 2)) / (a / n)); }
  return { anello: u / Math.max(1, t), cv: mediana(cv) };
}
const unisci = (m, a) => { for (let p = 0; p < m.length; p++) if (a[p]) m[p] = 1; };

/** base = maschera della crescita per componenti (o null); su = 1 se k cresce verso la testa; dietro = 1 se y cresce verso il dorso;
 *  destra = -1 se la destra del paziente è verso x piccole. Restituisce { m, densita, ascendente } oppure null. */
export function aortaSeguita(R, base, { corpo = null, su = 1, dietro = 1, destra = -1 } = {}) {
  const { r, W, H, N, sp } = R, WH = W * H, a2 = sp[0] * sp[1], px = (sp[0] + sp[1]) / 2, lab = new Uint8Array(WH), coda = new Int32Array(WH), d = new Float32Array(WH);
  let D = null, dove = null;
  // l'aorta discendente ha la colonna entro 2 cm, dietro; l'ascendente e le anse no
  const colonna = (c, k) => { const o = k * WH, rr = Math.sqrt(c.n * a2 / Math.PI); let osso = 0;
    for (let t = rr * 0.3; t < rr + 18; t += px) for (let u = -rr - 18; u <= rr + 18; u += px) { const x = Math.round(c.cx + u / sp[0]), y = Math.round(c.cy + dietro * t / sp[1]); if (x < 0 || y < 0 || x >= W || y >= H || Math.hypot(u, t) > rr + 18) continue; if ((R.rmax || r)[o + y * W + x] > 250) osso++; }
    return osso * a2 > 120; };   // la sola corticale anteriore basta: nei giovani la spongiosa è sotto 250 HU
  const lungoColonna = (v) => { let t = 0, u = 0; sezioni(v, R).forEach((s, k) => { if (!s) return; t++; if (colonna({ ...s, n: Math.PI * s.rag * s.rag / a2 }, k)) u++; }); return u / Math.max(1, t); };
  // di due vasi negli stessi strati la discendente è quello più vicino al dorso (l'altro è l'ascendente, la polmonare o il cuore)
  const dietroDi = (a, b) => { const t = []; for (let k = 0; k < N; k++) if (a[k] && b[k]) t.push((a[k].cy - b[k].cy) * sp[1] * dietro); const x = t.length * sp[2] >= 30 ? mediana(t) : 0; return x > 25 ? 1 : x < -25 ? -1 : 0; };
  const spongiosa = (v) => { const q = spongiosaDi(R, v); return q.anello > 0.25 && q.cv > 0.13 || q.anello > 0.15 && q.cv > 0.16 || q.anello > 0.4; };
  // cerchio con la corticale attorno: un corpo vertebrale, da non contare tra i tentativi
  const corticale = (c) => { const ra = Math.sqrt(c.n * a2 / Math.PI), o = c.k * WH; let t = 0, u = 0; for (let g = 0; g < 32; g++) for (const e of [-3, -1, 1, 2.5]) { const x = Math.round(c.cx + Math.cos(g / 16 * Math.PI) * (ra + e) / sp[0]), y = Math.round(c.cy + Math.sin(g / 16 * Math.PI) * (ra + e) / sp[1]); if (x < 0 || y < 0 || x >= W || y >= H) continue; t++; if ((R.rmax || r)[o + y * W + x] >= 450) u++; } return u > t * 0.4; };
  const prova = (cand, quante, minimo) => { const fatte = [];
    for (const c of cand) { if (fatte.length >= quante) break; if (!colonna(c, c.k) || corticale(c)) continue; if (fatte.some((f) => Math.abs(f.k - c.k) * sp[2] < 25 && Math.hypot(f.cx - c.cx, f.cy - c.cy) * px < 15)) continue; fatte.push(c);
      const v = vasoDaSeme(R, [Math.round(c.cx), Math.round(c.cy), c.k], { corpo }); if (v.errore || v.lunghezza < minimo || v.densita < 90 || spongiosa(v.m)) continue; const col = lungoColonna(v.m); if (col < 0.3) continue; v.voto = v.lunghezza * (0.2 + col) * Math.min(v.densita, 160); v.S = sezioni(v.m, R); const q = D ? dietroDi(v.S, D.S) : 0; if (!D || q > 0 || (!q && v.voto > D.voto)) { D = v; dove = c; } } };
  // partenza: le sezioni rotonde più posteriori della base, da quella con il raggio più comune
  if (base) { const cand = [];
    for (let k = 1; k < N - 1; k++) { let b = null; for (const c of pezzi((q) => base[k * WH + q], W, H, lab, coda)) { const a = c.n * a2; if (a < 90 || a > 2400 || c.tondo < 0.8 || c.forma > 1.35) continue; if (!b || (c.cy - b.cy) * dietro > 0) b = c; } if (b) cand.push({ k, ...b, rag: Math.sqrt(b.n * a2 / Math.PI) }); }
    const rm = mediana(cand.map((c) => c.rag)); cand.sort((a, b) => Math.abs(a.rag - rm) - Math.abs(b.rag - rm)); prova(cand, 6, 40); }
  // senza base: cerchi di sangue appoggiati davanti a una vertebra
  if (!D || D.densita < 130) { const cand = [];   // sotto 130 HU la base può essere la cava: si prova anche da qui, vince il vaso più denso
    for (let k = Math.round(N * 0.1); k < N * 0.9; k += Math.max(1, Math.round(12 / sp[2]))) { const o = k * WH;
      for (const c of pezzi((q) => r[o + q] >= 130 && r[o + q] <= 700 && (!corpo || corpo[o + q]), W, H, lab, coda)) { const a = c.n * a2; if (a < 150 || a > 2400 || c.tondo < 0.8 || c.forma > 1.35) continue;
        cand.push({ k, ...c }); } }
    prova(cand.sort((a, b) => b.tondo - a.tondo), 12, 90); }
  if (!D) return null;
  const m = D.m, media = D.densita; let S = sezioni(m, R), alto = su > 0 ? D.strati[1] : D.strati[0], basso = su > 0 ? D.strati[0] : D.strati[1];
  // il vaso si interrompe dove la densità cambia (bolo, dissecazione) o il calibro scende: si riparte dal centro più vicino
  const riparti = (verso) => { for (let giro = 0; giro < 5; giro++) { const fine = verso === su ? alto : basso, s = S[fine]; if (!s || fine <= 1 || fine >= N - 2) return;
    let fatto = false; for (let j = 1; j * sp[2] <= Math.max(12, sp[2] * 2) && !fatto; j++) { const k = fine + verso * j; if (k < 1 || k >= N - 1) break; const o = k * WH;
      profondita((q) => r[o + q] >= Math.max(90, media * 0.5) && r[o + q] <= Math.max(700, media * 2) && (!corpo || corpo[o + q]), W, H, px, d);
      const c = centroVicino(d, W, H, sp, s.cx, s.cy, Math.max(8, s.rag)); if (!c || c.v < Math.max(3, s.rag * (verso === su ? 0.8 : 0.45)) || c.v > s.rag * 1.6) continue;
      const v = vasoDaSeme(R, [c.x, c.y, k], { corpo }); if (v.errore) continue; const arriva = verso > 0 ? v.strati[1] : v.strati[0]; if ((arriva - fine) * verso * sp[2] < 10) continue;
      const a = v.m; if (verso > 0) a.fill(0, 0, (fine + 1) * WH); else a.fill(0, fine * WH); unisci(m, a); if (verso === su) alto = arriva; else basso = arriva; fatto = true; }
    if (!fatto) return; S = sezioni(m, R); } };
  riparti(-su); riparti(su);
  // aneurisma ovale: il cerchio seguito ne copre una parte. La sezione intera della base vale se è compatta (senza il collo di una vena o di un organo)
  if (base) for (let k = 0; k < N; k++) { const s = S[k]; if (!s) continue; const o = k * WH; for (const c of pezzi((q) => base[o + q], W, H, lab, coda)) { const ar = Math.sqrt(c.n * a2 / Math.PI);
    if (ar < s.rag * 1.05 || ar > Math.max(s.rag * 2, 20) || c.tondo < 0.8 || c.forma > 2.6 || Math.hypot((c.cx - s.cx) * sp[0], (c.cy - s.cy) * sp[1]) > s.rag * 1.6) continue;
    let qi = 0, qn = 0; lab.fill(0); coda[qn++] = c.q; lab[c.q] = 1; while (qi < qn) { const q = coda[qi++], x = q % W, y = (q / W) | 0; m[o + q] = 1; for (const [b, ok] of [[q - 1, x > 0], [q + 1, x < W - 1], [q - W, y > 0], [q + W, y < H - 1]]) if (ok && !lab[b] && base[o + b]) { lab[b] = 1; coda[qn++] = b; } } break; } }
  S = sezioni(m, R);
  // verso i piedi: dove il raggio scende di colpo comincia un'iliaca
  { const pr = []; let via = false, giu = 0; for (let k = dove.k; su > 0 ? k >= basso : k <= basso; k -= su) { const s = S[k]; if (!s) continue;
    if (!via) { const rif = mediana(pr.slice(-Math.max(3, Math.round(40 / sp[2])))); if (pr.length * sp[2] > 15 && s.rag < rif * 0.66) { giu += sp[2]; if (giu >= 8) { via = true; for (let j = k + su * (Math.round(giu / sp[2]) - 1); j !== k; j -= su) m.fill(0, j * WH, (j + 1) * WH); } } else { giu = 0; pr.push(s.rag); } }
    if (via) m.fill(0, k * WH, (k + 1) * WH); } }
  // l'ascendente si cerca solo se l'arco è nel volume: se la discendente esce dal primo strato, davanti c'è il cuore
  const margine = su > 0 ? N - 1 - alto : alto, asc = margine * sp[2] >= 6 ? ascendente(R, { m, S, alto, su, dietro, destra, media, corpo }) : null;
  if (asc) unisci(m, asc.m);
  return { m, densita: media, alto, basso, ascendente: asc?.info || null };
}

// distanza dal bordo in mm dentro una maschera di strato
function profondita(buono, W, H, px, d) {
  for (let q = 0; q < W * H; q++) { const x = q % W, y = (q / W) | 0; d[q] = buono(q) && x && y && x < W - 1 && y < H - 1 ? 1e6 : 0; }
  for (let q = W + 1; q < W * (H - 1); q++) if (d[q]) d[q] = Math.min(d[q], d[q - 1] + 1, d[q - W] + 1, d[q - W - 1] + 1.4, d[q - W + 1] + 1.4);
  for (let q = W * (H - 1) - 1; q > W; q--) if (d[q]) d[q] = Math.min(d[q], d[q + 1] + 1, d[q + W] + 1, d[q + W + 1] + 1.4, d[q + W - 1] + 1.4);
  for (let q = 0; q < W * H; q++) d[q] *= px;
  return d;
}

// Ascendente e arco. Sotto l'arco, davanti alla discendente, l'ascendente è il cerchio di sangue più a destra del paziente tra quelli
// grandi (a sinistra c'è la polmonare; la cava superiore è più piccola). Si segue in giù fino alla radice e in su fino all'arco.
function ascendente(R, { m, S, alto, su, dietro, destra, media, corpo }) {
  const { r, W, H, N, sp } = R, WH = W * H, px = (sp[0] + sp[1]) / 2, tol = Math.max(25, media * 0.3), d = new Float32Array(WH);
  const sangue = (p) => r[p] >= media - tol && r[p] <= media + tol * 2 && (!corpo || corpo[p]);
  const voti = [];
  for (let mm = 10; mm <= 60; mm += Math.max(4, sp[2])) { const k = alto - su * Math.round(mm / sp[2]), s = S[k]; if (!s || k < 0 || k >= N) continue;
    const o = k * WH; profondita((q) => sangue(o + q), W, H, px, d); let b = null;
    for (let q = 0; q < WH; q++) { const v = d[q]; if (v < 11 || v > 32 || m[o + q]) continue; if (v < d[q - 1] || v < d[q + 1] || v < d[q - W] || v < d[q + W]) continue;
      const dx = (q % W - s.cx) * sp[0] * destra, dy = (s.cy - ((q / W) | 0)) * sp[1] * dietro; if (dy < 25 || dy > 110 || dx < -15 || dx > 80) continue;
      if (!b || dx > b.dx + 12 || (dx > b.dx - 12 && v > b.v)) b = { q, v, dx, dy, k }; }
    if (b) voti.push(b); }
  if (!voti.length) return null;
  let best = null;
  for (const b of voti) { const a = vasoDaSeme(R, [b.q % W, (b.q / W) | 0, b.k], { corpo }); if (a.errore) continue;
    if (!best || a.lunghezza > best.a.lunghezza) best = { a, b }; }
  if (!best || best.a.lunghezza < 20) return null;
  // l'ascendente vera arriva in alto fino all'arco
  const cima = su > 0 ? best.a.strati[1] : best.a.strati[0]; if (Math.abs(cima - alto) * sp[2] > 25) return null;
  // la radice: dal punto più a destra il vaso torna a sinistra e dietro; oltre 4,5 cm, o oltre 2 cm di lato, è il ventricolo
  { const T = sezioni(best.a.m, R); let x0 = -1e9, k0 = cima, via = false; for (let k = cima; k >= 0 && k < N; k -= su) { if (via) { best.a.m.fill(0, k * WH, (k + 1) * WH); continue; } const s = T[k]; if (!s) continue; const x = s.cx * sp[0] * destra; if (x > x0) { x0 = x; k0 = k; } else if (x0 - x > 20 && Math.abs(cima - k) * sp[2] > 45 || Math.abs(k - k0) * sp[2] > 45) { via = true; best.a.m.fill(0, k * WH, (k + 1) * WH); } } }
  return { m: best.a.m, info: { k: best.b.k, lunghezza: best.a.lunghezza, strati: best.a.strati, voti: voti.length } };
}
