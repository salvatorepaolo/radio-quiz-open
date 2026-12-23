// maschere-modifica.js (16/12/2026): correzione a mano delle segmentazioni del visualizzatore 2D e superficie STL.
// Le segmentazioni sono quelle dello strumento «Volume» (V.volumi): Map indice dell'immagine → elenco degli indici
// dei pixel (y × colonne + x) dentro la regione, sulla griglia dell'immagine originale. Qui solo calcoli, senza DOM:
// - pennello e gomma, su un disco o su una sfera 3D (raggio in mm, rispettando spaziatura dei pixel e passo tra le fette);
// - interpolazione tra fette disegnate a mano: interpolazione di forma con la distanza con segno (Raya e Udupa 1990,
//   Herman et al. 1992), distanza chamfer 3-4 (Borgefors 1986);
// - rimozione delle isole: componenti connesse in 3D (6-connessione), si tiene quella del punto indicato o la più grande;
// - superficie per la stampa 3D: marching tetrahedra (Doi e Koide 1991) sul campo della maschera lisciato, in STL binario,
//   con le coordinate del paziente in mm (DICOM LPS) calcolate da posizione e orientamento di ogni immagine.
// Funziona uguale nel sito e nel visualizzatore scaricabile; nessun dato esce dal computer.

const insieme = (maschere, j) => { const l = maschere.get(j); return l instanceof Set ? l : new Set(l || []); };
// insiemi: durante un tratto le fette restano Set (più veloce), si riconvertono in elenchi ordinati alla fine
const salva = (maschere, j, set, insiemi = false) => { if (set.size) maschere.set(j, insiemi ? set : [...set].sort((a, b) => a - b)); else maschere.delete(j); };

// disco (o sezione di sfera) nel piano di una fetta: raggio rx e ry in pixel
function disco(set, cx, cy, rx, ry, cols, rows, gomma) {
  if (!(rx > 0) || !(ry > 0)) return;
  const x0 = Math.max(0, Math.floor(cx - rx)), x1 = Math.min(cols - 1, Math.ceil(cx + rx));
  const y0 = Math.max(0, Math.floor(cy - ry)), y1 = Math.min(rows - 1, Math.ceil(cy + ry));
  for (let y = y0; y <= y1; y++) {
    const dy = (y + 0.5 - cy) / ry;
    for (let x = x0; x <= x1; x++) {
      const dx = (x + 0.5 - cx) / rx;
      if (dx * dx + dy * dy > 1) continue;
      const i = y * cols + x;
      if (gomma) set.delete(i); else set.add(i);
    }
  }
}

// un colpo di pennello (o di gomma) centrato in (x, y) dell'immagine idx; restituisce le fette cambiate
export function pennello(maschere, { idx, x, y, raggioMm, sx = 1, sy = 1, passo = 1, cols, rows, nFette = Infinity, gomma = false, sfera = true, insiemi = false }) {
  const cambiate = [];
  const nz = sfera && passo > 0 ? Math.floor(raggioMm / passo) : 0;
  for (let dz = -nz; dz <= nz; dz++) {
    const j = idx + dz; if (j < 0 || j >= nFette) continue;
    const r2 = raggioMm * raggioMm - (dz * passo) ** 2; if (r2 <= 0) continue;
    const r = Math.sqrt(r2), set = insieme(maschere, j), prima = set.size;
    disco(set, x, y, r / sx, r / sy, cols, rows, gomma);
    if (set.size !== prima) { salva(maschere, j, set, insiemi); cambiate.push(j); }
  }
  return cambiate;
}

// tratto da a a b (in pixel): colpi ravvicinati, così il trascinamento veloce non lascia buchi
export function tratto(maschere, a, b, opz) {
  const passoPx = Math.max(0.5, Math.min(opz.raggioMm / (opz.sx || 1), opz.raggioMm / (opz.sy || 1)) / 2);
  const L = Math.hypot(b.x - a.x, b.y - a.y), n = Math.max(1, Math.ceil(L / passoPx)), tutte = new Set();
  for (let s = 0; s <= n; s++) {
    const t = s / n;
    for (const j of pennello(maschere, { ...opz, x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t })) tutte.add(j);
  }
  return [...tutte];
}

// distanza chamfer 3-4 dal bordo (in unità di pixel × 3), con segno: positiva dentro, negativa fuori
function distanzaConSegno(dentro, W, H) {
  const INF = 1e9, din = new Float32Array(W * H), dout = new Float32Array(W * H);
  for (let i = 0; i < W * H; i++) { din[i] = dentro[i] ? INF : 0; dout[i] = dentro[i] ? 0 : INF; }
  for (const d of [din, dout]) {
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const i = y * W + x; let v = d[i]; if (!v) continue;
      if (x > 0) v = Math.min(v, d[i - 1] + 3);
      if (y > 0) { v = Math.min(v, d[i - W] + 3); if (x > 0) v = Math.min(v, d[i - W - 1] + 4); if (x < W - 1) v = Math.min(v, d[i - W + 1] + 4); }
      d[i] = v;
    }
    for (let y = H - 1; y >= 0; y--) for (let x = W - 1; x >= 0; x--) {
      const i = y * W + x; let v = d[i]; if (!v) continue;
      if (x < W - 1) v = Math.min(v, d[i + 1] + 3);
      if (y < H - 1) { v = Math.min(v, d[i + W] + 3); if (x < W - 1) v = Math.min(v, d[i + W + 1] + 4); if (x > 0) v = Math.min(v, d[i + W - 1] + 4); }
      d[i] = v;
    }
  }
  const s = new Float32Array(W * H); for (let i = 0; i < W * H; i++) s[i] = dentro[i] ? din[i] - 1.5 : -(dout[i] - 1.5);
  return s;
}

// interpolazione di forma tra le fette disegnate: riempie i salti tra due fette non vuote; restituisce le fette create
export function interpolaFette(maschere, cols, rows) {
  const idxs = [...maschere.keys()].filter((j) => (maschere.get(j)?.length ?? maschere.get(j)?.size) > 0).sort((a, b) => a - b), create = [];
  for (let k = 0; k + 1 < idxs.length; k++) {
    const a = idxs[k], b = idxs[k + 1]; if (b - a < 2) continue;
    // riquadro comune con un margine, per lavorare su poca superficie
    let x0 = cols, y0 = rows, x1 = 0, y1 = 0;
    for (const j of [a, b]) for (const i of maschere.get(j)) { const x = i % cols, y = (i / cols) | 0; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
    const m = 3; x0 = Math.max(0, x0 - m); y0 = Math.max(0, y0 - m); x1 = Math.min(cols - 1, x1 + m); y1 = Math.min(rows - 1, y1 + m);
    const W = x1 - x0 + 1, H = y1 - y0 + 1, A = new Uint8Array(W * H), B = new Uint8Array(W * H);
    for (const i of maschere.get(a)) A[(((i / cols) | 0) - y0) * W + (i % cols) - x0] = 1;
    for (const i of maschere.get(b)) B[(((i / cols) | 0) - y0) * W + (i % cols) - x0] = 1;
    const DA = distanzaConSegno(A, W, H), DB = distanzaConSegno(B, W, H);
    for (let j = a + 1; j < b; j++) {
      const t = (j - a) / (b - a), lista = [];
      for (let q = 0; q < W * H; q++) if ((1 - t) * DA[q] + t * DB[q] > 0) lista.push((((q / W) | 0) + y0) * cols + (q % W) + x0);
      if (lista.length) { const set = insieme(maschere, j); for (const i of lista) set.add(i); salva(maschere, j, set); create.push(j); }
    }
  }
  return create;
}

// componenti connesse in 3D (6-connessione); tiene quella che contiene il seme {idx, i} o, senza seme, la più grande.
// Restituisce i voxel tolti.
export function rimuoviIsole(maschere, cols, { seme = null } = {}) {
  const idxs = [...maschere.keys()].sort((a, b) => a - b); if (!idxs.length) return 0;
  // griglia densa sul riquadro che contiene la maschera, etichette con una coda di interi
  let x0 = Infinity, y0 = Infinity, x1 = -1, y1 = -1;
  for (const j of idxs) for (const i of maschere.get(j)) { const x = i % cols, y = (i / cols) | 0; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
  const z0 = idxs[0], W = x1 - x0 + 1, H = y1 - y0 + 1, D = idxs[idxs.length - 1] - z0 + 1, WH = W * H;
  const g = new Uint8Array(WH * D), lab = new Int32Array(WH * D), coda = new Int32Array(WH * D);
  for (const j of idxs) for (const i of maschere.get(j)) g[(j - z0) * WH + (((i / cols) | 0) - y0) * W + (i % cols) - x0] = 1;
  const dim = [0];
  let L = 0;
  for (let q0 = 0; q0 < g.length; q0++) {
    if (!g[q0] || lab[q0]) continue;
    L++; let t = 0, n = 0; coda[n++] = q0; lab[q0] = L;
    while (t < n) {
      const q = coda[t++], x = q % W, y = ((q / W) | 0) % H, z = (q / WH) | 0;
      if (x > 0 && g[q - 1] && !lab[q - 1]) { lab[q - 1] = L; coda[n++] = q - 1; }
      if (x < W - 1 && g[q + 1] && !lab[q + 1]) { lab[q + 1] = L; coda[n++] = q + 1; }
      if (y > 0 && g[q - W] && !lab[q - W]) { lab[q - W] = L; coda[n++] = q - W; }
      if (y < H - 1 && g[q + W] && !lab[q + W]) { lab[q + W] = L; coda[n++] = q + W; }
      if (z > 0 && g[q - WH] && !lab[q - WH]) { lab[q - WH] = L; coda[n++] = q - WH; }
      if (z < D - 1 && g[q + WH] && !lab[q + WH]) { lab[q + WH] = L; coda[n++] = q + WH; }
    }
    dim.push(n);
  }
  if (L < 2) return 0;
  let tieni = 0;
  if (seme) { const x = seme.i % cols - x0, y = ((seme.i / cols) | 0) - y0, z = seme.idx - z0; if (x >= 0 && x < W && y >= 0 && y < H && z >= 0 && z < D) tieni = lab[z * WH + y * W + x]; }
  if (!tieni) { let best = 0; for (let l = 1; l <= L; l++) if (dim[l] > best) { best = dim[l]; tieni = l; } }
  let tolti = 0; for (let l = 1; l <= L; l++) if (l !== tieni) tolti += dim[l];
  maschere.clear();
  for (let z = 0; z < D; z++) {
    const lista = [];
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (lab[z * WH + y * W + x] === tieni) lista.push((y + y0) * cols + x + x0);
    if (lista.length) maschere.set(z + z0, lista);
  }
  return tolti;
}

// elenchi ordinati e fette in ordine (dopo un tratto con insiemi: true)
export function ordina(maschere) {
  const l = [...maschere].filter(([, x]) => (x.length ?? x.size) > 0).map(([j, x]) => [j, x instanceof Set ? [...x].sort((a, b) => a - b) : x]).sort((a, b) => a[0] - b[0]);
  maschere.clear(); for (const [j, x] of l) maschere.set(j, x); return maschere;
}

export const contaVoxel = (maschere) => { let n = 0; for (const l of maschere.values()) n += l.length ?? l.size; return n; };

// ---- superficie STL (marching tetrahedra)
// geom: { cols, rows, riga: [3] (direzione delle colonne crescenti, prime 3 cifre di ImageOrientationPatient),
//         col: [3] (direzione delle righe crescenti, ultime 3), sx (mm tra colonne), sy (mm tra righe),
//         ipp: funzione idx → [x, y, z] posizione dell'immagine idx (ImagePositionPatient), nFette }
// liscia: passaggi di media 3×3×3 sul campo (0 = superficie a gradini dei voxel)
const TET = [[0, 5, 1, 6], [0, 1, 2, 6], [0, 2, 3, 6], [0, 3, 7, 6], [0, 7, 4, 6], [0, 4, 5, 6]];
const ANG = [[0, 0, 0], [1, 0, 0], [1, 1, 0], [0, 1, 0], [0, 0, 1], [1, 0, 1], [1, 1, 1], [0, 1, 1]];
export function superficie(maschere, geom, { liscia = 1, soglia = 0.5 } = {}) {
  const { cols, rows, riga, col, sx, sy } = geom, idxs = [...maschere.keys()].filter((j) => (maschere.get(j).length ?? maschere.get(j).size)).sort((a, b) => a - b);
  if (!idxs.length) return { triangoli: new Float32Array(0), n: 0 };
  let x0 = cols, y0 = rows, x1 = 0, y1 = 0;
  for (const j of idxs) for (const i of maschere.get(j)) { const x = i % cols, y = (i / cols) | 0; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
  const m = 2 + liscia; x0 -= m; y0 -= m; x1 += m; y1 += m;
  const z0 = idxs[0] - m, z1 = idxs[idxs.length - 1] + m;
  const W = x1 - x0 + 1, H = y1 - y0 + 1, D = z1 - z0 + 1;
  let f = new Float32Array(W * H * D);
  for (const j of idxs) for (const i of maschere.get(j)) f[((j - z0) * H + ((i / cols) | 0) - y0) * W + (i % cols) - x0] = 1;
  for (let p = 0; p < liscia; p++) {     // media 3×3×3 separabile
    for (const [dx, dy, dz] of [[1, 0, 0], [0, 1, 0], [0, 0, 1]]) {
      const g = new Float32Array(f.length), st = dx + dy * W + dz * W * H;
      for (let z = 0; z < D; z++) for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
        const q = (z * H + y) * W + x, lim = dx ? x : dy ? y : z, max = dx ? W : dy ? H : D;
        g[q] = (f[q] + (lim > 0 ? f[q - st] : 0) + (lim < max - 1 ? f[q + st] : 0)) / 3;
      }
      f = g;
    }
  }
  // posizioni del paziente dei nodi della griglia: per le fette fuori dall'esame si estrapola il passo
  const P0 = new Map(); const pos = (k) => {
    if (P0.has(k)) return P0.get(k);
    const lo = Math.max(0, Math.min(geom.nFette - 1, k)), a = geom.ipp(lo);
    let v = a;
    if (k !== lo) { const b = geom.ipp(lo === 0 ? Math.min(1, geom.nFette - 1) : Math.max(0, lo - 1)), d = [a[0] - b[0], a[1] - b[1], a[2] - b[2]], n = Math.abs(k - lo); v = [a[0] + d[0] * n, a[1] + d[1] * n, a[2] + d[2] * n]; }
    P0.set(k, v); return v;
  };
  const mondo = (x, y, z) => { const o = pos(z + z0), X = (x + x0) * sx, Y = (y + y0) * sy; return [o[0] + riga[0] * X + col[0] * Y, o[1] + riga[1] * X + col[1] * Y, o[2] + riga[2] * X + col[2] * Y]; };
  const out = []; const v = new Array(8), pc = new Array(8);
  for (let z = 0; z < D - 1; z++) for (let y = 0; y < H - 1; y++) for (let x = 0; x < W - 1; x++) {
    let dentro = 0, fuori = 0;
    for (let c = 0; c < 8; c++) { const [ax, ay, az] = ANG[c]; v[c] = f[((z + az) * H + y + ay) * W + x + ax]; if (v[c] > soglia) dentro++; else fuori++; }
    if (!dentro || !fuori) continue;
    for (let c = 0; c < 8; c++) { const [ax, ay, az] = ANG[c]; pc[c] = mondo(x + ax, y + ay, z + az); }
    for (const t of TET) {
      const ins = t.filter((c) => v[c] > soglia), outs = t.filter((c) => v[c] <= soglia);
      if (!ins.length || !outs.length) continue;
      const pt = (a, b) => { const u = (soglia - v[a]) / (v[b] - v[a]); return [pc[a][0] + (pc[b][0] - pc[a][0]) * u, pc[a][1] + (pc[b][1] - pc[a][1]) * u, pc[a][2] + (pc[b][2] - pc[a][2]) * u]; };
      const ci = ins.reduce((s, c) => [s[0] + pc[c][0] / ins.length, s[1] + pc[c][1] / ins.length, s[2] + pc[c][2] / ins.length], [0, 0, 0]);
      const co = outs.reduce((s, c) => [s[0] + pc[c][0] / outs.length, s[1] + pc[c][1] / outs.length, s[2] + pc[c][2] / outs.length], [0, 0, 0]);
      const fuoriDir = [co[0] - ci[0], co[1] - ci[1], co[2] - ci[2]];
      const tri = (a, b, c) => {     // normale verso l'esterno
        const n = [(b[1] - a[1]) * (c[2] - a[2]) - (b[2] - a[2]) * (c[1] - a[1]), (b[2] - a[2]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[2] - a[2]), (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])];
        if (n[0] * fuoriDir[0] + n[1] * fuoriDir[1] + n[2] * fuoriDir[2] < 0) out.push(a, c, b); else out.push(a, b, c);
      };
      if (ins.length === 1) tri(pt(ins[0], outs[0]), pt(ins[0], outs[1]), pt(ins[0], outs[2]));
      else if (ins.length === 3) tri(pt(ins[0], outs[0]), pt(ins[1], outs[0]), pt(ins[2], outs[0]));
      else { const p1 = pt(ins[0], outs[0]), p2 = pt(ins[0], outs[1]), p3 = pt(ins[1], outs[1]), p4 = pt(ins[1], outs[0]); tri(p1, p2, p3); tri(p1, p3, p4); }
    }
  }
  const tr = new Float32Array(out.length * 3); out.forEach((p, i) => { tr[i * 3] = p[0]; tr[i * 3 + 1] = p[1]; tr[i * 3 + 2] = p[2]; });
  return { triangoli: tr, n: out.length / 3 };
}

// STL binario (80 byte di intestazione, numero di triangoli, per ognuno normale + 3 vertici + 2 byte)
export function stlBinario(triangoli, intestazione = 'radio-quiz - superficie da segmentazione, mm, non per uso medico') {
  const n = triangoli.length / 9, buf = new ArrayBuffer(84 + n * 50), dv = new DataView(buf);
  const t = new TextEncoder().encode(intestazione.slice(0, 80)); new Uint8Array(buf, 0, 80).set(t);
  dv.setUint32(80, n, true);
  for (let k = 0, o = 84; k < n; k++, o += 50) {
    const a = triangoli.subarray(k * 9, k * 9 + 3), b = triangoli.subarray(k * 9 + 3, k * 9 + 6), c = triangoli.subarray(k * 9 + 6, k * 9 + 9);
    let nx = (b[1] - a[1]) * (c[2] - a[2]) - (b[2] - a[2]) * (c[1] - a[1]), ny = (b[2] - a[2]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[2] - a[2]), nz = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
    const L = Math.hypot(nx, ny, nz) || 1; nx /= L; ny /= L; nz /= L;
    [nx, ny, nz, a[0], a[1], a[2], b[0], b[1], b[2], c[0], c[1], c[2]].forEach((x, q) => dv.setFloat32(o + q * 4, x, true));
    dv.setUint16(o + 48, 0, true);
  }
  return buf;
}

// volume racchiuso dalla superficie (teorema della divergenza), per il controllo
export function volumeSuperficie(triangoli) {
  let v = 0;
  for (let k = 0; k < triangoli.length; k += 9) {
    const [ax, ay, az, bx, by, bz, cx, cy, cz] = triangoli.subarray(k, k + 9);
    v += (ax * (by * cz - bz * cy) - ay * (bx * cz - bz * cx) + az * (bx * cy - by * cx)) / 6;
  }
  return v;
}
