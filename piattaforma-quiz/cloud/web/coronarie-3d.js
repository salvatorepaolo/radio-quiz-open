// SPDX-License-Identifier: EUPL-1.2
// «Coronarie in evidenza» (27/12/2026): dall'albero coronarico (rete di coronarie-ia.js, o corretto a mano) e dai valori della TC
// prepara un volume a colori per il 3D: aorta e coronarie rosse e piene, calcio bianco, cuore semitrasparente dietro.
// - Superficie dei vasi: viene dai valori HU (passaggio al 50% tra lume e tessuto), non dai voxel di 1 mm della rete, che indica solo dove cercare.
// - Calcio: oltre 350 HU e oltre il lume di 3 deviazioni standard, come nell'analisi del vaso (coronarie.js). Dice dov'è, non quanto stringe:
//   il calcio in TC appare più grande del vero (blooming), per la stenosi si usa la CPR.
// - Aorta: seguita strato per strato dall'alto fino al piano degli osti; niente rete.
// componi() è un calcolo puro, senza pagina: provato in test/coronarie-3d.test.mjs. Resa illustrativa per la didattica, non per la diagnosi.
export const PASSO = 0.5;
const rampa = (x, a, b) => { const t = x <= a ? 0 : x >= b ? 1 : (x - a) / (b - a); return t * t * (3 - 2 * t); };
const mediana = (a) => { const s = Float32Array.from(a).sort(); return s.length ? s[s.length >> 1] : 0; };

function sfuma(a, W, H, N, giri = 1) {   // media 1-2-1 lungo i tre assi
  const WH = W * H, n = a.length; let b = new Float32Array(n);
  for (let g = 0; g < giri; g++) for (const [d, L, ind] of [[1, W, (p) => p % W], [W, H, (p) => ((p / W) | 0) % H], [WH, N, (p) => (p / WH) | 0]]) {
    for (let p = 0; p < n; p++) { const i = ind(p); b[p] = (a[i > 0 ? p - d : p] + 2 * a[p] + a[i < L - 1 ? p + d : p]) / 4; }
    [a, b] = [b, a];
  }
  return a;
}
function allarga(m, W, H, N, giri) {
  const WH = W * H;
  for (let g = 0; g < giri; g++) { const o = m.slice();
    for (let p = 0; p < m.length; p++) { if (m[p]) continue; const i = p % W, j = ((p / W) | 0) % H, k = (p / WH) | 0;
      if ((i && m[p - 1]) || (i < W - 1 && m[p + 1]) || (j && m[p - W]) || (j < H - 1 && m[p + W]) || (k && m[p - WH]) || (k < N - 1 && m[p + WH])) o[p] = 1; }
    m = o; }
  return m;
}
// componenti di uno strato
function componenti2d(si, W, H) {
  const lab = new Int32Array(W * H), out = [], q = new Int32Array(W * H);
  for (let s = 0; s < W * H; s++) { if (!si[s] || lab[s]) continue; const L = out.length + 1; let a = 0, n = 0, sx = 0, sy = 0, sxx = 0, syy = 0; q[n++] = s; lab[s] = L;
    while (a < n) { const p = q[a++], x = p % W, y = (p / W) | 0; sx += x; sy += y; sxx += x * x; syy += y * y;
      if (x && si[p - 1] && !lab[p - 1]) { lab[p - 1] = L; q[n++] = p - 1; } if (x < W - 1 && si[p + 1] && !lab[p + 1]) { lab[p + 1] = L; q[n++] = p + 1; }
      if (y && si[p - W] && !lab[p - W]) { lab[p - W] = L; q[n++] = p - W; } if (y < H - 1 && si[p + W] && !lab[p + W]) { lab[p + W] = L; q[n++] = p + W; } }
    const cx = sx / n, cy = sy / n; out.push({ L, n, cx, cy, giro: n * n / (2 * Math.PI * Math.max(1e-6, sxx + syy - n * (cx * cx + cy * cy))) }); }   // giro = 1 per un disco
  return { lab, comp: out };
}
/** Aorta ascendente e bulbo: dallo strato più alto si segue la sezione rotonda più vicina alla precedente. Ci si ferma sotto gli osti,
 *  o dove si apre nel ventricolo. h: HU sulla griglia; m: coronarie allargate; su: +1 se gli strati salgono verso la testa. */
export function seguiAorta(h, m, W, H, N, passo, soglia, su) {
  const WH = W * H, mm2 = passo * passo, ordine = Array.from({ length: N }, (_, t) => (su > 0 ? N - 1 - t : t)); let migliore = null;
  const strato = (k) => { const s = new Uint8Array(WH); for (let q = 0; q < WH; q++) s[q] = h[k * WH + q] > soglia ? 1 : 0; return s; };
  const partenze = [];
  for (const t0 of [0, 1, 2, 3].map((x) => Math.round(x * 6 / passo))) { if (t0 >= N / 2) continue; const { lab, comp } = componenti2d(strato(ordine[t0]), W, H);
    for (const c of comp) if (c.n * mm2 > 300 && c.n * mm2 < 2600 && c.giro > 0.86) partenze.push({ t0, c, lab }); }
  for (const { t0, c, lab } of partenze) {
    const out = new Uint8Array(WH * N); let prec = new Uint8Array(WH), area = c.n, cx = c.cx, cy = c.cy, tocca = 0, ultimo = t0, r = Math.sqrt(c.n / Math.PI);
    for (let q = 0; q < WH; q++) if (lab[q] === c.L) prec[q] = 1;
    const osti = [], scia = []; let dir = null;
    for (let t = t0; t < N; t++) {
      const k = ordine[t], s = strato(k); let n = 0, sx = 0, sy = 0; const ora = new Uint8Array(WH), giu = osti.length ? (t - osti[0]) * passo : 0, chiude = giu > 12 ? Math.sqrt(Math.max(0, 1 - ((giu - 12) / 9) ** 2)) : 1, rm = (r * 1.06 + 1) * chiude;
      // solo dentro un disco poco più largo della sezione precedente: gli atri, il tronco polmonare e le coronarie che toccano restano fuori
      for (let y = Math.max(0, Math.floor(cy - rm)); y <= Math.min(H - 1, Math.ceil(cy + rm)); y++) for (let x = Math.max(0, Math.floor(cx - rm)); x <= Math.min(W - 1, Math.ceil(cx + rm)); x++) {
        const q = y * W + x; if (s[q] && (x - cx) ** 2 + (y - cy) ** 2 <= rm * rm) { ora[q] = 1; n++; sx += x; sy += y; } }
      if (n < area * 0.55 && chiude === 1) break; if (!n || !chiude) break;
      let v = 0; for (let q = 0; q < WH; q++) if (ora[q]) { out[k * WH + q] = 1; if (m[k * WH + q]) v++; }
      if (v) { tocca += v; osti.push(t); }
      // sopra gli osti il centro segue la sezione; sotto prosegue nella stessa direzione, altrimenti scivola nel ventricolo o nell'atrio
      if (osti.length) { if (!dir) { const a = scia[Math.max(0, scia.length - Math.round(12 / passo))] || [cx, cy, t - 1], d = Math.max(1, t - a[2]); dir = [(cx - a[0]) / d, (cy - a[1]) / d]; } cx += dir[0]; cy += dir[1]; }
      else { cx = cx * 0.4 + sx / n * 0.6; cy = cy * 0.4 + sy / n * 0.6; r = Math.min(r * 1.02, 24 / passo, Math.max(9 / passo, Math.sqrt(n / Math.PI))); scia.push([cx, cy, t]); }
      area = n; prec = ora; ultimo = t;
      // il bulbo finisce 21 mm sotto il primo contatto con le coronarie, chiuso a cupola negli ultimi 9: più giù c'è il ventricolo
    }
    if (tocca && (!migliore || tocca > migliore.tocca * (t0 > migliore.t0 ? 2 : 1))) migliore = { m: out, tocca, t0, ultimo };
  }
  return migliore;
}
/** vol: { W, H, N, dati (HU), sp, assi, origine }; maschera: Uint8Array delle coronarie sulla stessa griglia.
 *  Restituisce { dim, sp, origine, rgba, est, info } sulla griglia isotropa del riquadro del cuore, oppure { motivo }. */
export function componi(vol, maschera, { passo = PASSO, margine = 22 } = {}) {
  const { W: W0, H: H0, N: N0, dati, sp, assi, origine } = vol, WH0 = W0 * H0, lo = [1e9, 1e9, 1e9], hi = [-1, -1, -1];
  for (let p = 0; p < maschera.length; p++) if (maschera[p]) { const c = [p % W0, ((p / W0) | 0) % H0, (p / WH0) | 0]; for (let a = 0; a < 3; a++) { if (c[a] < lo[a]) lo[a] = c[a]; if (c[a] > hi[a]) hi[a] = c[a]; } }
  if (hi[0] < 0) return { motivo: 'coronarie non segmentate' };
  // riquadro in mm lungo gli assi del volume: coronarie più un margine, più tutto quello che c'è sopra per l'aorta
  const su = assi[2][2] >= 0 ? 1 : -1, D0 = [W0, H0, N0], a0 = lo.map((v, a) => Math.max(0, v * sp[a] - margine)), a1 = hi.map((v, a) => Math.min((D0[a] - 1) * sp[a], v * sp[a] + margine));
  const [W, H, N] = a0.map((v, a) => Math.max(2, Math.floor((a1[a] - v) / passo) + 1)), WH = W * H, n = WH * N;
  const h = new Float32Array(n), mm = new Float32Array(n);
  for (let k = 0; k < N; k++) { const z = (a0[2] + k * passo) / sp[2], k0 = Math.min(N0 - 1, z | 0), k1 = Math.min(N0 - 1, k0 + 1), fz = z - k0;
    for (let j = 0; j < H; j++) { const y = (a0[1] + j * passo) / sp[1], j0 = Math.min(H0 - 1, y | 0), j1 = Math.min(H0 - 1, j0 + 1), fy = y - j0;
      for (let i = 0; i < W; i++) { const x = (a0[0] + i * passo) / sp[0], i0 = Math.min(W0 - 1, x | 0), i1 = Math.min(W0 - 1, i0 + 1), fx = x - i0, q = (k * H + j) * W + i;
        const tri = (d) => { const f = (kk) => { const o = kk * WH0, u = d[o + j0 * W0 + i0] * (1 - fx) + d[o + j0 * W0 + i1] * fx, v = d[o + j1 * W0 + i0] * (1 - fx) + d[o + j1 * W0 + i1] * fx; return u * (1 - fy) + v * fy; }; return f(k0) * (1 - fz) + f(k1) * fz; };
        h[q] = tri(dati); mm[q] = tri(maschera); } } }
  const liscio = sfuma(h.slice(), W, H, N, 1);
  // lume: valori nel cuore della maschera
  const camp = []; for (let q = 0; q < n; q += 3) if (mm[q] > 0.95 && h[q] > 120) camp.push(h[q]);
  if (camp.length < 100) return { motivo: 'coronarie con poco contrasto' };
  const lume = mediana(camp), ds = 1.4826 * mediana(camp.map((v) => Math.abs(v - lume)));
  let m = new Uint8Array(n); for (let q = 0; q < n; q++) if (mm[q] > 0.5) m[q] = 1;
  const vicino = allarga(m, W, H, N, Math.round(1 / passo)), attorno = allarga(vicino, W, H, N, Math.round(1 / passo));
  const ao = seguiAorta(liscio, vicino, W, H, N, passo, Math.max(150, lume * 0.62), su);
  const mAo = ao ? allarga(ao.m, W, H, N, 2) : null, aoLume = ao ? (() => { const c = []; for (let q = 0; q < n; q += 11) if (ao.m[q]) c.push(liscio[q]); return mediana(c); })() : lume;
  // calcio: rispetto al sangue dell'aorta (lume largo, senza volume parziale), sulle stesse immagini lisciate
  const rum = ao ? (() => { const c = []; for (let q = 0; q < n; q += 7) if (ao.m[q]) c.push(Math.abs(liscio[q] - aoLume)); return 1.4826 * mediana(c); })() : ds;
  const sCalcio = Math.max(350, aoLume + 3 * Math.max(rum, 15));
  // vasi: opacità piena dove HU supera metà strada tra tessuto e lume, solo vicino alla maschera della rete (rami sottili: anche la maschera sfumata)
  const zona = sfuma(Float32Array.from(vicino), W, H, N, 1), dentro = sfuma(Float32Array.from(m), W, H, N, 1), zAo = mAo ? sfuma(Float32Array.from(mAo), W, H, N, 2) : null, largo = ao ? sfuma(liscio.slice(), W, H, N, 4) : null;
  const v = new Float32Array(n), calcio = new Uint8Array(n); let nCalcio = 0;
  for (let q = 0; q < n; q++) {
    let a = 0;
    if (zona[q] > 0.02) a = Math.max(rampa(liscio[q], lume * 0.3, lume * 0.7) * Math.min(1, zona[q] * 1.6), rampa(dentro[q], 0.2, 0.8) * rampa(liscio[q], 60, 160));
    if (zAo && zAo[q] > 0.02) a = Math.max(a, rampa(largo[q], aoLume * 0.3, aoLume * 0.75) * Math.min(1, zAo[q] * 1.15));
    v[q] = a;
    if (attorno[q] && liscio[q] > sCalcio && !(ao && ao.m[q] && !vicino[q])) { calcio[q] = 1; nCalcio++; }
  }
  // punti isolati di rumore: il calcio resta solo in gruppi di almeno 0,5 mm³
  { const lab = new Uint8Array(n), coda = []; const min = Math.ceil(0.5 / passo ** 3); for (let s = 0; s < n; s++) { if (!calcio[s] || lab[s]) continue; coda.length = 0; coda.push(s); lab[s] = 1;
    for (let t = 0; t < coda.length; t++) for (const d of [1, -1, W, -W, WH, -WH]) { const r = coda[t] + d; if (r >= 0 && r < n && calcio[r] && !lab[r]) { lab[r] = 1; coda.push(r); } }
    if (coda.length < min) { for (const r of coda) calcio[r] = 0; nCalcio -= coda.length; } } }
  // il colore bianco copre anche il guscio di 1 mm attorno, che è volume parziale del calcio: altrimenti resterebbe nascosto sotto il rosso
  const cal = sfuma(Float32Array.from(calcio), W, H, N, 1), calCol = sfuma(Float32Array.from(allarga(calcio, W, H, N, Math.round(1 / passo))), W, H, N, 1);
  // cuore: ellissoide attorno alle coronarie, sfumato al bordo; fuori niente (coste, colonna, polmoni)
  const med = [0, 0, 0], S = [0, 0, 0, 0, 0, 0], pti = []; for (let q = 0; q < n; q += 5) if (m[q]) pti.push([q % W, ((q / W) | 0) % H, (q / WH) | 0]);
  for (const p of pti) for (let a = 0; a < 3; a++) med[a] += p[a] / pti.length;
  for (const p of pti) { const [x, y, z] = p.map((c, a) => c - med[a]); [x * x, y * y, z * z, x * y, x * z, y * z].forEach((c, t) => { S[t] += c / pti.length; }); }
  const [a, b, c, d, e, f] = S, det = a * (b * c - f * f) - d * (d * c - f * e) + e * (d * f - b * e), I = [(b * c - f * f) / det, (a * c - e * e) / det, (a * b - d * d) / det, (e * f - d * c) / det, (d * f - e * b) / det, (d * e - a * f) / det];
  const r2 = (x, y, z) => I[0] * x * x + I[1] * y * y + I[2] * z * z + 2 * (I[3] * x * y + I[4] * x * z + I[5] * y * z);
  const dist = pti.map(([x, y, z]) => r2(x - med[0], y - med[1], z - med[2])).sort((x, y) => x - y), R = dist[Math.floor(dist.length * 0.97)];
  const rgba = new Uint8Array(n * 4), vCol = allarga(Uint8Array.from(v, (x) => (x > 0.35 ? 1 : 0)), W, H, N, 2), nucleo = ao ? sfuma(Float32Array.from(ao.m), W, H, N, 2) : null;
  for (let k = 0; k < N; k++) for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
    const q = (k * H + j) * W + i, t = q * 4, x = liscio[q]; let R0, G0, B0, al = 0;
    // tessuto: grasso giallo pallido, miocardio bruno, sangue arancio; opacità bassissima
    // il velo sfuma anche verso i lati del riquadro e verso il basso, dove comincia il fegato
    const lato = Math.min(i, W - 1 - i, j, H - 1 - j, (su > 0 ? k : N - 1 - k) - (margine - 9) / passo) * passo, w = (1 - rampa(r2(i - med[0], j - med[1], k - med[2]) / R, 0.65, 1.05)) * rampa(lato, 0, 10);
    const g = rampa(x, -160, -60) * (1 - rampa(x, -20, 40)), mio = rampa(x, 0, 80), sg = rampa(x, lume * 0.45, lume * 0.8);
    R0 = 205 * (1 - mio) + (150 + 75 * sg) * mio; G0 = 175 * (1 - mio) + (62 + 38 * sg) * mio; B0 = 120 * (1 - mio) + (34 + 16 * sg) * mio;
    al = w * (10 * g + 30 * mio + 6 * sg);
    if (vCol[q]) { R0 = 200; G0 = 48; B0 = 44; }
    if (nucleo && nucleo[q] > 0.97 && ao.m[q]) { R0 = 246; G0 = 214; B0 = 205; }   // interno dell'aorta: si vede solo sul taglio in alto
    al = Math.max(al, 255 * v[q]);
    if (calCol[q] > 0.3) { const u = rampa(calCol[q], 0.3, 0.7); R0 += (255 - R0) * u; G0 += (255 - G0) * u; B0 += (248 - B0) * u; al = Math.max(al, 255 * rampa(cal[q], 0.1, 0.45)); }
    { const b = Math.min(i, W - 1 - i, j, H - 1 - j, k, N - 1 - k); if (b < 4) al *= b / 4; }   // bordo vuoto: il taglio dell'aorta prende luce
    rgba[t] = R0; rgba[t + 1] = G0; rgba[t + 2] = B0; rgba[t + 3] = al;
  }
  return { dim: [W, H, N], sp: [passo, passo, passo], origine: origine.map((o, q) => o + a0[0] * assi[0][q] + a0[1] * assi[1][q] + a0[2] * assi[2][q]), rgba, est: lo.map((x, q) => [Math.max(a0[q], x * sp[q] - 6), Math.min(a1[q], hi[q] * sp[q] + (q === 2 && su > 0 ? margine : 6))]),
    info: { lume: Math.round(aoLume), ds: Math.round(rum), sogliaCalcio: Math.round(sCalcio), calcio: nCalcio * passo ** 3, aorta: !!ao } };
}

// ---- dal menu del 3D (app.js, aggiorna3d)
// 27/12: «Coronarie in evidenza»: aorta e coronarie rosse, calcio bianco, cuore semitrasparente (A = funzioni della pagina). Usa l'albero coronarico
// già presente sulle immagini, anche corretto a mano; se non c'è, lo calcola con la rete, dopo un sì alla prima volta (circa 20 MB)
export async function apri(A) {
  const { $, qs1, qsAll, MPR, V, P, pausa, telefono, foglio, statoMPR, aggiornaTagli, resa3d, volumeDi, alberoCoronaricoIA } = A;
  const sel = $('#mpr-preset'), mio = MPR.token, info = (t) => { $('#mpr-info').textContent = t; }, qui = () => mio === MPR.token && sel.value === 'QR-coronarie';
  const p = P(), si = p.sIdx; let v = V.volumi.filter((x) => x.albero && x.sIdx === si && x.maschere?.size).pop();
  try {
    if (!v) {
      const M = await import('./coronarie-ia.js');
      if (!(await M.giaScaricato()) && !confirm(`Per trovare le coronarie serve scaricare la rete (${M.DIMENSIONE}, una volta sola). Le immagini restano su questo dispositivo. Continuo?`)) { info('3D: coronarie non calcolate'); return; }
      statoMPR('Cerco le coronarie…');
      const oss = new MutationObserver(() => { const b = $('#caricamento'); if (!b.hidden && b.textContent) statoMPR(b.textContent); }); oss.observe($('#caricamento'), { childList: true, characterData: true, subtree: true, attributes: true });
      try { await alberoCoronaricoIA(); } finally { oss.disconnect(); }
      v = V.volumi.filter((x) => x.albero && x.sIdx === si && x.maschere?.size).pop();
      if (!v) { info('3D: ' + (qs1('.avviso-breve')?.textContent || 'coronarie non trovate: serve un\'angio-TC coronarica con buon contrasto')); return; }
    }
    if (!qui()) return;
    statoMPR('Coloro aorta, coronarie e calcio…'); await pausa(30);
    const vol = await volumeDi(si), m = new Uint8Array(vol.W * vol.H * vol.N), WH = vol.W * vol.H;
    // le maschere sono per immagine della serie; vol.kSerie dice a quale immagine corrisponde ogni strato del volume
    for (let k = 0; k < vol.N; k++) for (const q of v.maschere.get(vol.kSerie ? vol.kSerie[k] : k) || []) m[k * WH + q] = 1;
    const r = componi(vol, m, { passo: innerWidth < 760 || matchMedia('(pointer:coarse)').matches ? 0.7 : 0.5 });
    if (r.motivo) { info('3D: ' + r.motivo); return; }
    if (!qui()) return;
    // smartphone: domanda ridotta e 3D a tutto spazio (doppio tocco sul 3D per tornare ai quattro riquadri)
    if (telefono()) { foglio(0); qsAll('.mpr-cella').forEach((c) => c.classList.toggle('scelta', !!c.querySelector('#vp-3d'))); $('#mpr').classList.add('solo'); MPR.modulo.ridimensiona(); await pausa(350); }
    const e = await MPR.modulo.volumeColori(r); if (!e?.ok) { info('3D: disegno non riuscito'); return; }
    resa3d(); A.usato();
    if (telefono()) info(`Bianco = calcio: dov'è, non quanto stringe. Vasi trovati con IA.`); else
    info(`Bianco = calcio (oltre ${r.info.sogliaCalcio} HU): mostra dov'è, non quanto stringe il vaso; in TC appare più grande del vero. Vasi trovati con IA (rete 3D U-Net, ImageCAS, Zeng 2023) e disegnati dai valori della TC: i rami sottili possono mancare. Per la stenosi usa la CPR.${r.info.aorta ? '' : ' Aorta non riconosciuta.'}`);
  } catch (e) { console.error(e); info('3D: coronarie non riuscite: ' + (e?.message || e)); }
  finally { if (mio === MPR.token) { statoMPR(''); aggiornaTagli(); } }
}
