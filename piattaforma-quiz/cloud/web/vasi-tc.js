// SPDX-License-Identifier: EUPL-1.2
// Vasi e aorta in TC sulla griglia ridotta del visualizzatore 3D (2/1/2027). Solo calcoli, senza DOM e senza dipendenze.
//
//  1. vasiGuidati: vasi con mezzo di contrasto quando la serie ha le etichette degli organi (TotalSegmentator, Wasserthal et al.,
//     Radiology: Artificial Intelligence 2023;5(5):e230024). La densità del sangue si misura dentro l'aorta (o un altro grosso
//     vaso) invece di cercarla; organi, intestino e ossa si escludono; restano le parti collegate ai vasi riconosciuti.
//     Le sole soglie, con il contrasto per bocca o i reni opacizzati, prendevano anse intestinali e organi.
//  2. vasoDaSeme: un vaso seguito strato per strato dal punto indicato (aorta discendente e addominale, iliache, carotidi):
//     regione connessa con la densità del seme dentro un cerchio poco più grande della sezione precedente
//     (crescita di regione: Adams e Bischof, IEEE TPAMI 1994;16(6):641-647).

const VASI = /^(aorta$|pulmonary_(artery|vein)|brachiocephalic|subclavian|common_carotid|superior_vena|inferior_vena|portal_vein|iliac_(artery|vena)|atrial_appendage)/;
export const eVaso = (nome) => VASI.test(nome || '');
const OSSO = /^(vertebrae|rib_|sacrum|hip_|femur|humerus|scapula|clavicula|sternum|costal|skull)/;

const mediana = (a) => { a.sort((x, y) => x - y); return a.length ? a[a.length >> 1] : null; };

/** R = { r, W, H, N, sp }, corpo e E (etichette sulla stessa griglia) Uint8Array; etichette = { numero: nome } */
export function vasiGuidati(R, corpo, E, etichette) {
  const { r, W, H, N } = R, WH = W * H, n = WH * N, tipo = new Uint8Array(256);   // 1 vaso, 2 organo, 3 osso
  for (const [k, nome] of Object.entries(etichette)) tipo[+k] = eVaso(nome) ? 1 : OSSO.test(nome) ? 3 : 2;
  const id = (nome) => +(Object.entries(etichette).find(([, v]) => v === nome)?.[0] || 0);
  // densità del sangue: voxel interni (i quattro vicini nel piano hanno la stessa etichetta) del vaso più adatto
  const interni = (k) => { const v = []; for (let p = W; p < n - W; p++) if (E[p] === k && E[p - 1] === k && E[p + 1] === k && E[p - W] === k && E[p + W] === k) v.push(r[p]); return v; };
  let sangue = null, da = null;
  for (const nome of ['aorta', 'common_carotid_artery_left', 'common_carotid_artery_right', 'iliac_artery_left', 'iliac_artery_right', 'portal_vein_and_splenic_vein', 'inferior_vena_cava']) {
    const k = id(nome); if (!k) continue; const v = interni(k); if (v.length < 60) continue;
    const m = mediana(v); if (sangue == null || (sangue < 110 && m > sangue * 1.3)) { sangue = m; da = nome; }   // un altro vaso solo se l'aorta non è opacizzata: un'iliaca calcificata (377 HU contro 200) alzava la soglia e spariva quasi tutto
  }
  if (sangue == null) return { errore: 'nessun grosso vaso riconosciuto in questa serie' };
  if (sangue < 110) return { errore: `il sangue non è opacizzato (${Math.round(sangue)} HU): serve una TC con mezzo di contrasto in fase vascolare` };
  const soglia = Math.max(100, sangue * 0.6), cand = new Uint8Array(n);
  // un vaso riconosciuto ma non opacizzato (la cava in fase arteriosa) darebbe solo puntini di rumore sopra la soglia: fuori
  for (const k of Object.keys(etichette)) { if (tipo[+k] !== 1) continue; const v = interni(+k); if (v.length >= 30 && mediana(v) < soglia) tipo[+k] = 2; }
  // dischi e limitanti tra due vertebre: densi, non etichettati, appoggiati all'aorta. Colonna per colonna si riempie lo spazio fino a 20 mm
  E = E.slice(); { let osso = 0; for (let k = 255; k > 0; k--) if (!etichette[k]) { osso = k; break; }
    const vert = (p) => /^(vertebrae|sacrum)/.test(etichette[E[p]] || ''), max = Math.round(20 / R.sp[2]);
    if (osso) { tipo[osso] = 3; for (let q = 0; q < WH; q++) { let u = -1; for (let k = 0; k < N; k++) { const p = k * WH + q; if (!vert(p)) continue; if (u >= 0 && k - u > 1 && k - u <= max) for (let j = u + 1; j < k; j++) if (!E[j * WH + q]) E[j * WH + q] = osso; u = k; } } } }
  for (let p = 0; p < n; p++) { const t = tipo[E[p]]; cand[p] = corpo[p] && r[p] >= soglia && (!t || t === 1) ? 1 : 0; }
  // fuori dagli organi e dalle ossa anche il bordo di un voxel (due per l'osso: volume parziale), ma mai dentro un vaso riconosciuto
  for (let p = 0; p < n; p++) { const t = tipo[E[p]]; if (t < 2) continue;
    const i = p % W, j = ((p / W) | 0) % H;
    for (const [q, ok] of [[p - 1, i > 0], [p + 1, i < W - 1], [p - W, j > 0], [p + W, j < H - 1]]) if (ok && !tipo[E[q]]) cand[q] = 0;
    if (t === 3) for (const [q, ok] of [[p - 2, i > 1], [p + 2, i < W - 2], [p - 2 * W, j > 1], [p + 2 * W, j < H - 2], [p - WH, p >= WH], [p + WH, p + WH < n]]) if (ok && !tipo[E[q]]) cand[q] = 0; }
  // parti collegate ai vasi riconosciuti
  const m = new Uint8Array(n), coda = new Int32Array(n); let qi = 0, qn = 0;
  for (let p = 0; p < n; p++) if (cand[p] && tipo[E[p]] === 1) { m[p] = 1; coda[qn++] = p; }
  const semi = qn; if (!semi) return { errore: 'vasi opacizzati non trovati' };
  while (qi < qn) { const p = coda[qi++], i = p % W, j = ((p / W) | 0) % H;
    for (const [q, ok] of [[p - 1, i > 0], [p + 1, i < W - 1], [p - W, j > 0], [p + W, j < H - 1], [p - WH, p >= WH], [p + WH, p + WH < n]]) if (ok && cand[q] && !m[q]) { m[q] = 1; coda[qn++] = q; } }
  return { m, tot: qn, soglia: Math.round(soglia), sangue: Math.round(sangue), da };
}

/** Senza etichette: m = vasi trovati dalle sole soglie, aorta = { m, densita } di aorta-tc.js. Restano le parti collegate all'aorta o con la
 *  densità del suo sangue; via l'intestino con il contrasto per bocca (più denso e disomogeneo) e i pezzi spessi che nessun vaso
 *  tranne l'aorta raggiunge: cavità del cuore, reni, milza (raggio nel piano oltre SPESSO mm). via = maschera da escludere (reni). */
export const SPESSO = 15;
export function vasiConAorta(R, m, aorta, { dietro = 1, via = null } = {}) {
  const { r, W, H, N, sp } = R, WH = W * H, n = WH * N, px = (sp[0] + sp[1]) / 2, D = aorta.densita, vv = sp[0] * sp[1] * sp[2];
  const c = new Uint8Array(n), d = new Float32Array(WH); for (let p = 0; p < n; p++) c[p] = m[p] && !via?.[p] && r[p] < D * 1.7 + 60 ? 1 : 0;
  const cham = (v, avanti) => { for (let i = 0; i < WH; i++) { const q = avanti ? i : WH - 1 - i, x = q % W, y = (q / W) | 0, s = avanti ? -1 : 1; let b = d[q]; if (!b) continue;
    const xo = x + s >= 0 && x + s < W, yo = y + s >= 0 && y + s < H, xp = x - s >= 0 && x - s < W;
    b = Math.min(b, xo ? d[q + s] + 1 : v, yo ? d[q + s * W] + 1 : v, xo && yo ? d[q + s * W + s] + 1.4 : v, yo && xp ? d[q + s * W - s] + 1.4 : v); d[q] = b; } };
  // centro dell'aorta per strato: dietro e di lato ci sono solo reni e milza, lì bastano 9 mm di raggio (corticale e midollare insieme)
  const ax = new Float64Array(N).fill(NaN), ay = new Float64Array(N); for (let k = 0; k < N; k++) { let t = 0, x = 0, y = 0, yy = -1e9; for (let q = 0; q < WH; q++) if (aorta.m[k * WH + q]) { const j = ((q / W) | 0) * dietro; if (j > yy) yy = j; } for (let q = 0; q < WH; q++) if (aorta.m[k * WH + q] && yy - ((q / W) | 0) * dietro < 30 / sp[1]) { t++; x += q % W; y += (q / W) | 0; } if (t) { ax[k] = x / t; ay[k] = y / t; } }
  const F = new Uint8Array(WH), pila = new Int32Array(WH);
  // dietro l'aorta c'è la colonna: la spongiosa dei giovani ha la densità del sangue e passava per vaso
  for (let k = 0; k < N; k++) { if (Number.isNaN(ax[k])) continue; let fondo = -1e9; const o = k * WH;
    for (let q = 0; q < WH; q++) if (aorta.m[o + q] && Math.abs(q % W - ax[k]) * sp[0] < 20 && Math.abs(((q / W) | 0) - ay[k]) * sp[1] < 25) fondo = Math.max(fondo, ((q / W) | 0) * dietro);
    for (let q = 0; q < WH; q++) if (c[o + q] && !aorta.m[o + q] && (((q / W) | 0) * dietro - fondo) * sp[1] > 4 && Math.abs(q % W - ax[k]) * sp[0] < 50) c[o + q] = 0; }
  for (let k = 0; k < N; k++) { const o = k * WH; let largo = false;
    // buchi chiusi: la midollare del rene, i papillari del ventricolo
    F.fill(0); let fi = 0, fn = 0; const va = (q) => { if (!F[q] && !c[o + q]) { F[q] = 1; pila[fn++] = q; } };
    for (let x = 0; x < W; x++) { va(x); va(WH - W + x); } for (let y = 0; y < H; y++) { va(y * W); va(y * W + W - 1); }
    while (fi < fn) { const q = pila[fi++], x = q % W; if (x) va(q - 1); if (x < W - 1) va(q + 1); if (q >= W) va(q - W); if (q + W < WH) va(q + W); }
    for (let q = 0; q < WH; q++) d[q] = !F[q] && !aorta.m[o + q] ? 1e6 : 0;
    cham(1, true); cham(1, false);
    const rene = (q) => !Number.isNaN(ax[k]) && Math.abs(q % W - ax[k]) * sp[0] > 30 && (((q / W) | 0) - ay[k]) * sp[1] * dietro > -12;
    for (let q = 0; q < WH; q++) { const v = d[q] * px; if (v > SPESSO || (v > 9 && rene(q))) { largo = true; d[q] = v > SPESSO ? 0 : 6 / px; } else d[q] = 1e6; }
    if (!largo) continue; cham(1e6, true); cham(1e6, false); for (let q = 0; q < WH; q++) if (!aorta.m[o + q] && d[q] * px <= SPESSO * 1.3) c[o + q] = 0; }
  for (let p = 0; p < n; p++) if (aorta.m[p]) c[p] = 1;
  const out = new Uint8Array(n), vis = new Uint8Array(n), coda = new Int32Array(n); let tot = 0;
  for (let s = 0; s < n; s++) { if (!c[s] || vis[s]) continue; let qi = 0, qn = 0, a = 0, s1 = 0, s2 = 0; coda[qn++] = s; vis[s] = 1;
    while (qi < qn) { const p = coda[qi++], i = p % W, j = ((p / W) | 0) % H; if (aorta.m[p]) a++; s1 += r[p]; s2 += r[p] * r[p];
      if (i > 0 && c[p - 1] && !vis[p - 1]) { vis[p - 1] = 1; coda[qn++] = p - 1; } if (i < W - 1 && c[p + 1] && !vis[p + 1]) { vis[p + 1] = 1; coda[qn++] = p + 1; }
      if (j > 0 && c[p - W] && !vis[p - W]) { vis[p - W] = 1; coda[qn++] = p - W; } if (j < H - 1 && c[p + W] && !vis[p + W]) { vis[p + W] = 1; coda[qn++] = p + W; }
      if (p >= WH && c[p - WH] && !vis[p - WH]) { vis[p - WH] = 1; coda[qn++] = p - WH; } if (p + WH < n && c[p + WH] && !vis[p + WH]) { vis[p + WH] = 1; coda[qn++] = p + WH; } }
    const media = s1 / qn, cv = Math.sqrt(Math.max(0, s2 / qn - media * media)) / media;
    if (a || (qn * vv > 1000 && media < D * 1.15 && cv < 0.22)) { tot += qn; for (let t = 0; t < qn; t++) out[coda[t]] = 1; } }
  return { m: out, tot };
}

/** seme = [i, j, k] sulla griglia ridotta. Segue il vaso verso l'alto e verso il basso finché la sezione resta simile. */
export function vasoDaSeme(R, seme, { corpo = null } = {}) {
  const { r, W, H, N } = R, WH = W * H, a2 = R.sp[0] * R.sp[1], [si, sj, sk] = seme;
  if (si < 2 || sj < 2 || sk < 0 || si >= W - 2 || sj >= H - 2 || sk >= N) return { errore: 'punto fuori dal volume' };
  const v0 = []; for (let y = -2; y <= 2; y++) for (let x = -2; x <= 2; x++) if (x * x + y * y <= 4) v0.push(r[(sk * H + sj + y) * W + si + x]);
  let media = mediana(v0);
  if (media < 20 || media > 900) return { errore: `il mirino non è su un vaso (${Math.round(media)} HU)` };
  const m = new Uint8Array(r.length), lab = new Uint8Array(WH), coda = new Int32Array(WH);
  const tol = Math.max(25, media * 0.3);
  // sezione: componente connessa attorno al centro, dentro il cerchio di raggio «rag» (mm)
  const sezione = (k, cx, cy, rag) => {
    const o = k * WH, lo = media - tol, hi = media + tol * 2; lab.fill(0);
    const buono = (q) => { const x = q % W, y = (q / W) | 0, dx = (x - cx) * R.sp[0], dy = (y - cy) * R.sp[1]; return dx * dx + dy * dy <= rag * rag && r[o + q] >= lo && r[o + q] <= hi && (!corpo || corpo[o + q]); };
    let q0 = -1, best = 1e9; const X = Math.round(cx), Y = Math.round(cy);
    for (let y = -3; y <= 3; y++) for (let x = -3; x <= 3; x++) { const xx = X + x, yy = Y + y; if (xx < 1 || yy < 1 || xx >= W - 1 || yy >= H - 1) continue; const q = yy * W + xx, d = x * x + y * y; if (d < best && buono(q)) { best = d; q0 = q; } }
    if (q0 < 0) return null;
    let qi = 0, qn = 0; coda[qn++] = q0; lab[q0] = 1;
    while (qi < qn) { const q = coda[qi++], x = q % W, y = (q / W) | 0;
      for (const [b, ok] of [[q - 1, x > 0], [q + 1, x < W - 1], [q - W, y > 0], [q + W, y < H - 1]]) if (ok && !lab[b] && buono(b)) { lab[b] = 1; coda[qn++] = b; } }
    // via le code sottili (rami, ponti verso le strutture vicine): apertura di un pixel, poi la parte più grande
    const er = []; for (let t = 0; t < qn; t++) { const q = coda[t]; if (lab[q - 1] && lab[q + 1] && lab[q - W] && lab[q + W]) er.push(q); }
    const usa = new Set(); if (er.length * a2 > 12) { for (const q of er) { usa.add(q); usa.add(q - 1); usa.add(q + 1); usa.add(q - W); usa.add(q + W); } } else for (let t = 0; t < qn; t++) usa.add(coda[t]);
    return forma([...usa]);
  };
  // centro, raggio equivalente e allungamento (rapporto tra gli assi, dai momenti del secondo ordine)
  const forma = (l) => { const n = l.length; let sx = 0, sy = 0; for (const q of l) { sx += q % W; sy += (q / W) | 0; } sx /= n; sy /= n;
    let xx = 0, yy = 0, xy = 0; for (const q of l) { const dx = (q % W - sx) * R.sp[0], dy = (((q / W) | 0) - sy) * R.sp[1]; xx += dx * dx; yy += dy * dy; xy += dx * dy; }
    const t = (xx + yy) / 2, e = Math.sqrt(Math.max(0, t * t - (xx * yy - xy * xy)));
    return { l, cx: sx, cy: sy, rag: Math.sqrt(n * a2 / Math.PI), lungo: Math.sqrt((t + e) / Math.max(1e-6, t - e)), pieno: n * a2 / (4 * Math.PI * Math.sqrt(Math.max(1e-6, t * t - e * e))) };
  };
  // due sezioni attaccate (aorta e cava con la stessa densità): allungata e con una strozzatura, cioè meno piena della sua ellisse. Si tiene il
  // cerchio più grande che ci sta attorno al mirino, salendo dal mirino verso il punto più lontano dal bordo
  const separa = (s, x0, y0) => { if (s.lungo < 1.35 || s.pieno > 0.92) return s;
    const set = new Set(s.l), bordo = s.l.filter((q) => !set.has(q - 1) || !set.has(q + 1) || !set.has(q - W) || !set.has(q + W));
    const d = (x, y) => set.has(y * W + x) ? Math.min(...bordo.map((q) => Math.hypot((q % W - x) * R.sp[0], (((q / W) | 0) - y) * R.sp[1]))) : -1;
    let x = Math.round(x0), y = Math.round(y0), v = d(x, y); for (let g = 0; g < 60; g++) { let m = null; for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) { const t = d(x + a, y + b); if (t > v) { v = t; m = [x + a, y + b]; } } if (!m) break; [x, y] = m; }
    const r1 = v + R.sp[0] * 0.75, l = s.l.filter((q) => Math.hypot((q % W - x) * R.sp[0], (((q / W) | 0) - y) * R.sp[1]) <= r1); return l.length > 4 ? forma(l) : s; };
  // al seme: si parte da un cerchio largo e, se la regione lo riempie (fusa con altro), si restringe
  let s0 = null; for (const R0 of [35, 25, 18, 13, 9, 6]) { let s = sezione(sk, si, sj, R0); if (!s) continue; s = separa(s, si, sj); const xs = s.l.map((q) => q % W), ys = s.l.map((q) => (q / W) | 0);
    const bw = (Math.max(...xs) - Math.min(...xs) + 1) * R.sp[0], bh = (Math.max(...ys) - Math.min(...ys) + 1) * R.sp[1], tondo = s.l.length * a2 / (Math.PI / 4 * bw * bh);
    if (bw / bh < 1.7 && bh / bw < 1.7 && tondo > 0.75 && s.rag < R0 * 0.85) { s0 = s; break; } }
  if (!s0) return { errore: 'non riconosco la sezione di un vaso: porta il mirino al centro del vaso, in una sezione rotonda' };
  const segna = (k, s) => { for (const q of s.l) m[k * WH + q] = 1; };
  segna(sk, s0); let primo = sk, ultimo = sk;
  for (const dir of [-1, 1]) {
    let c = s0, prec = null, salti = 0; const raggi = [s0.rag];
    for (let k = sk + dir; k >= 0 && k < N; k += dir) {
      // il centro segue la direzione del vaso (spostamento dell'ultimo passo, smorzato)
      const px = prec ? c.cx + (c.cx - prec.cx) * 0.5 : c.cx, py = prec ? c.cy + (c.cy - prec.cy) * 0.5 : c.cy;
      const rif = mediana(raggi.slice(-Math.max(3, Math.round(15 / R.sp[2])))); let s = sezione(k, px, py, rif * 1.2 + 2.5);
      // sezione più grande e allungata: il vaso tocca una struttura con la stessa densità (la cava, un pilastro). Un aneurisma cresce ma resta
      // tondo. Si tiene la parte dentro il cerchio del vaso dello strato vicino
      if (s && s.rag > rif * 1.08 && s.lungo > 1.35 && s.pieno < 0.95) { const l = s.l.filter((q) => Math.hypot((q % W - px) * R.sp[0], (((q / W) | 0) - py) * R.sp[1]) <= rif * 1.03 + 0.3); s = l.length ? forma(l) : null; }
      if (!s || s.rag < rif * 0.7 || Math.hypot((s.cx - c.cx) * R.sp[0], (s.cy - c.cy) * R.sp[1]) > Math.max(6, rif * 0.9)) { if (++salti > Math.max(1, Math.round(4 / R.sp[2]))) break; continue; }
      // strati saltati nel mezzo: la sezione vicina, dove la densità è quella del vaso
      for (let j = k - dir; salti > 0; j -= dir, salti--) for (const q of c.l) { const v = r[j * WH + q]; if (v >= media - tol && v <= media + tol * 2) m[j * WH + q] = 1; }
      segna(k, s); prec = c; c = s; raggi.push(Math.min(s.rag, rif * 1.15)); primo = Math.min(primo, k); ultimo = Math.max(ultimo, k);
    }
  }
  let tot = 0; for (let p = 0; p < m.length; p++) tot += m[p];
  return { m, tot, densita: Math.round(media), strati: [primo, ultimo], lunghezza: (ultimo - primo) * R.sp[2] };
}
