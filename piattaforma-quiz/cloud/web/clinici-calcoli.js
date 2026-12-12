// Calcoli degli strumenti clinici aggiunti il 5/12/2026 (codice nostro, nessuna libreria): costole srotolate,
// perfusione TC, curve intensità-tempo, anca (indice acetabolare, angolo CE, Graf), dismetria degli arti, percorso
// dell'endoscopia virtuale. Solo numeri: nessun accesso alla pagina, così i test in node li provano su dati sintetici.
// Coordinate del paziente in mm (LPS, come il DICOM): x verso sinistra, y verso dietro, z verso l'alto.

const dot3 = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const pausa = () => new Promise((ok) => setTimeout(ok, 0));

// =====================================================================================================================
// COSTOLE SROTOLATE. Per ogni strato assiale si lanciano raggi dal centro del corpo, dall'avanti (sterno) attraverso
// il fianco destro, la colonna (al centro dell'immagine) e il fianco sinistro, fino di nuovo allo sterno. Su ogni
// raggio si cerca la costola appena fuori dalla pleura; la superficie delle costole (raggio per angolo e strato) viene
// riempita tra una costola e l'altra e levigata, poi si fa la MIP in uno strato di ±spessore/2 attorno a quella
// superficie. Risultato: una sola immagine con tutte le costole affiancate (in alto la testa, a sinistra il lato
// destro del paziente, come nella lettura radiologica). Ogni pixel ricorda il punto 3D del valore massimo, per
// tornare all'assiale con un clic. La scapola resta fuori perché sta oltre lo strato attorno alle costole.
// vol: { W, H, N, dati (HU), assi: [riga, colonna, normale], sp: [mm colonna, mm riga, mm tra strati], origine }
export async function costoleSrotolate(vol, opz = {}) {
  const { W, H, N, dati, assi, sp, origine } = vol, WH = W * H;
  if (Math.abs(assi[2][2]) < 0.9) throw new Error('serve una TC acquisita in assiale');
  const spessore = opz.spessore ?? 12, sogliaOsso = opz.osso ?? 200, avanza = opz.avanza || (() => {});
  // griglia ridotta per le maschere (corpo, aria esterna, polmoni): circa 128 punti per lato
  const f = Math.max(1, Math.round(Math.max(W, H) / 128)), w = Math.floor(W / f), h = Math.floor(H / f);
  const zDi = (k) => origine[2] + k * sp[2] * assi[2][2];
  const centri = new Float64Array(N * 2).fill(NaN), polmone = new Float64Array(N), esterni = new Array(N);
  const coda = new Int32Array(w * h);
  for (let k = 0; k < N; k++) {
    const o = k * WH, aria = new Uint8Array(w * h), est = new Uint8Array(w * h);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) aria[y * w + x] = dati[o + (y * f + (f >> 1)) * W + x * f + (f >> 1)] < -500 ? 1 : 0;
    // aria esterna: riempimento dal bordo
    let t = 0;
    const push = (q) => { if (aria[q] && !est[q]) { est[q] = 1; coda[t++] = q; } };
    for (let x = 0; x < w; x++) { push(x); push((h - 1) * w + x); }
    for (let y = 0; y < h; y++) { push(y * w); push(y * w + w - 1); }
    for (let i = 0; i < t; i++) { const q = coda[i], x = q % w, y = (q / w) | 0;
      if (x > 0) push(q - 1); if (x < w - 1) push(q + 1); if (y > 0) push(q - w); if (y < h - 1) push(q + w); }
    let sx = 0, sy = 0, n = 0, np = 0;
    for (let q = 0; q < w * h; q++) { if (!est[q]) { sx += q % w; sy += (q / w) | 0; n++; if (aria[q]) np++; } }
    if (n > 50) { centri[2 * k] = (sx / n) * f + (f >> 1); centri[2 * k + 1] = (sy / n) * f + (f >> 1); }
    polmone[k] = np * f * f * sp[0] * sp[1];   // mm² di aria dentro il corpo
    esterni[k] = est;
    if (k % 32 === 31) { avanza(k + 1, N * 3, 'maschere'); await pausa(); }
  }
  // strati del torace: dove c'è polmone (≥ 15 cm²), più 1 cm sopra e 6 cm sotto (ultime costole)
  const conPolmone = [...polmone.keys()].filter((k) => polmone[k] > 1500);
  if (conPolmone.length < 5) throw new Error('nella serie non trovo i polmoni: serve una TC del torace');
  const zs = conPolmone.map(zDi), zAlto = Math.max(...zs) + 10, zBasso = Math.min(...zs) - 60;
  const strati = [...Array(N).keys()].filter((k) => zDi(k) <= zAlto && zDi(k) >= zBasso && Number.isFinite(centri[2 * k])).sort((a, b) => zDi(b) - zDi(a));
  const R = strati.length;
  // centro levigato lungo z (media mobile su ±15 mm), così la colonna resta dritta al centro dell'immagine
  const mezzo = Math.max(1, Math.round(15 / sp[2])), cx = new Float64Array(R), cy = new Float64Array(R);
  for (let r = 0; r < R; r++) { let a = 0, b = 0, n = 0;
    for (let d = -mezzo; d <= mezzo; d++) { const s = strati[r + d]; if (s == null) continue; a += centri[2 * s]; b += centri[2 * s + 1]; n++; }
    cx[r] = a / n; cy[r] = b / n; }
  // colonne: angolo da 0 (avanti) a 2π passando per destra (π/2), dietro (π) e sinistra (3π/2)
  const perimetro = 2 * Math.PI * 130, M = Math.max(600, Math.min(1400, Math.round(opz.colonne || perimetro / Math.min(sp[0], sp[1], 1))));
  const dirI = new Float64Array(M), dirJ = new Float64Array(M);   // passo per mm in voxel (i colonna, j riga)
  for (let c = 0; c < M; c++) {
    const fi = (2 * Math.PI * (c + 0.5)) / M, d = [-Math.sin(fi), -Math.cos(fi), 0];
    dirI[c] = dot3(d, assi[0]) / sp[0]; dirJ[c] = dot3(d, assi[1]) / sp[1];
  }
  const passo = 0.5, Rmax = 300;
  const val = (o, i, j) => {   // bilineare nel piano
    if (i < 0 || j < 0 || i > W - 1.001 || j > H - 1.001) return -1024;
    const i0 = i | 0, j0 = j | 0, fx = i - i0, fy = j - j0, b = o + j0 * W + i0;
    return (dati[b] * (1 - fx) + dati[b + 1] * fx) * (1 - fy) + (dati[b + W] * (1 - fx) + dati[b + W + 1] * fx) * fy;
  };
  const rOsso = new Float32Array(R * M).fill(NaN), rPleura = new Float32Array(R * M).fill(NaN), rPelle = new Float32Array(R * M).fill(NaN);
  for (let r = 0; r < R; r++) {
    const k = strati[r], o = k * WH, est = esterni[k];
    for (let c = 0; c < M; c++) {
      let ultimaAria = NaN, pelle = NaN;
      for (let s = 0; s * passo < Rmax; s++) {
        const i = cx[r] + dirI[c] * s * passo, j = cy[r] + dirJ[c] * s * passo;
        if (i < 0 || j < 0 || i >= W || j >= H) break;
        const q = Math.min(h - 1, (j / f) | 0) * w + Math.min(w - 1, (i / f) | 0);
        if (est[q]) { pelle = s * passo; break; }
        if (dati[o + (j | 0) * W + (i | 0)] < -500) ultimaAria = s * passo;
      }
      if (!Number.isFinite(pelle)) continue;
      rPelle[r * M + c] = pelle;
      if (Number.isFinite(ultimaAria) && ultimaAria < pelle - 5) rPleura[r * M + c] = ultimaAria;
      // la costola: il primo tratto d'osso dopo la pleura (o, senza polmone sul raggio, dopo metà della distanza dalla pelle)
      const da = Number.isFinite(rPleura[r * M + c]) ? Math.max(0, ultimaAria - 3) : pelle * 0.5;
      let inizio = NaN;
      for (let rr = da; rr < pelle; rr += passo) {
        const v = val(o, cx[r] + dirI[c] * rr, cy[r] + dirJ[c] * rr);
        if (v > sogliaOsso) { if (!Number.isFinite(inizio)) inizio = rr; }
        else if (Number.isFinite(inizio)) { rOsso[r * M + c] = (inizio + rr) / 2; break; }
      }
    }
    if (r % 16 === 15) { avanza(N + Math.round((r + 1) * N / R), N * 3, 'superficie'); await pausa(); }
  }
  // superficie: buchi riempiti lungo z (tra una costola e l'altra, fino a 4 cm), poi lungo l'angolo, poi pleura + 6 mm
  const S = Float32Array.from(rOsso), maxZ = Math.max(1, Math.round(40 / sp[2]));
  for (let c = 0; c < M; c++) {
    let prec = -1;
    for (let r = 0; r <= R; r++) {
      const ok = r < R && Number.isFinite(rOsso[r * M + c]);
      if (!ok && r < R) continue;
      if (prec >= 0 && r < R && r - prec > 1 && r - prec <= maxZ) {
        const a = rOsso[prec * M + c], b = rOsso[r * M + c];
        for (let q = prec + 1; q < r; q++) S[q * M + c] = a + ((b - a) * (q - prec)) / (r - prec);
      }
      if (r < R) prec = r;
    }
  }
  for (let r = 0; r < R; r++) {
    const riga = S.subarray(r * M, r * M + M), validi = [];
    for (let c = 0; c < M; c++) if (Number.isFinite(riga[c])) validi.push(c);
    if (!validi.length) { for (let c = 0; c < M; c++) riga[c] = Number.isFinite(rPleura[r * M + c]) ? rPleura[r * M + c] + 6 : (rPelle[r * M + c] || 100) * 0.85; continue; }
    for (let c = 0; c < M; c++) {
      if (Number.isFinite(riga[c])) continue;
      let a = -1, b = -1;
      for (let d = 1; d < M / 6; d++) { if (a < 0 && Number.isFinite(riga[(c - d + M) % M])) a = (c - d + M) % M; if (b < 0 && Number.isFinite(riga[(c + d) % M])) b = (c + d) % M; if (a >= 0 && b >= 0) break; }
      if (a >= 0 && b >= 0) { const da = (c - a + M) % M, db = (b - c + M) % M; riga[c] = (riga[a] * db + riga[b] * da) / (da + db); }
      else riga[c] = Number.isFinite(rPleura[r * M + c]) ? rPleura[r * M + c] + 6 : (rPelle[r * M + c] || 100) * 0.85;
    }
  }
  // levigatura: mediana 3×9 e media 5×11 (l'angolo è circolare)
  const mediana = new Float32Array(R * M), tmp = [];
  for (let r = 0; r < R; r++) for (let c = 0; c < M; c++) {
    tmp.length = 0;
    for (let dr = -1; dr <= 1; dr++) { const rr = Math.min(R - 1, Math.max(0, r + dr)); for (let dc = -4; dc <= 4; dc++) tmp.push(S[rr * M + (c + dc + M) % M]); }
    tmp.sort((x, y) => x - y); mediana[r * M + c] = tmp[tmp.length >> 1];
  }
  const sup = new Float32Array(R * M);
  for (let r = 0; r < R; r++) for (let c = 0; c < M; c++) {
    let t = 0, n = 0;
    for (let dr = -2; dr <= 2; dr++) { const rr = r + dr; if (rr < 0 || rr >= R) continue; for (let dc = -5; dc <= 5; dc++) { t += mediana[rr * M + (c + dc + M) % M]; n++; } }
    sup[r * M + c] = t / n;
  }
  // MIP nello strato attorno alla superficie; per ogni pixel il raggio del massimo
  const pix = new Float32Array(R * M), rMax = new Float32Array(R * M), mezzaS = spessore / 2;
  for (let r = 0; r < R; r++) {
    const o = strati[r] * WH;
    for (let c = 0; c < M; c++) {
      const r0 = sup[r * M + c]; let m = -1024, rm = r0;
      for (let rr = Math.max(0, r0 - mezzaS); rr <= r0 + mezzaS; rr += passo) {
        const v = val(o, cx[r] + dirI[c] * rr, cy[r] + dirJ[c] * rr); if (v > m) { m = v; rm = rr; }
      }
      pix[r * M + c] = m; rMax[r * M + c] = rm;
    }
    if (r % 16 === 15) { avanza(2 * N + Math.round((r + 1) * N / R), N * 3, 'immagine'); await pausa(); }
  }
  const sup2 = [...sup].sort((a, b) => a - b), rMedio = sup2[sup2.length >> 1];
  const spCol = (2 * Math.PI * rMedio) / M, spRow = Math.abs(zDi(strati[0]) - zDi(strati[R - 1])) / Math.max(1, R - 1);
  const punto = (x, y) => {   // pixel dell'immagine srotolata → coordinate del paziente (mm)
    const r = Math.max(0, Math.min(R - 1, Math.round(y))), c = ((Math.round(x) % M) + M) % M, k = strati[r], rr = rMax[r * M + c];
    const i = cx[r] + dirI[c] * rr, j = cy[r] + dirJ[c] * rr;
    return [0, 1, 2].map((q) => origine[q] + i * sp[0] * assi[0][q] + j * sp[1] * assi[1][q] + k * sp[2] * assi[2][q]);
  };
  // ritorno (per segnare sull'immagine srotolata un punto scelto altrove): strato più vicino, angolo dal centro
  const pixel = (q) => {
    const d = [q[0] - origine[0], q[1] - origine[1], q[2] - origine[2]], i = dot3(d, assi[0]) / sp[0], j = dot3(d, assi[1]) / sp[1], k = dot3(d, assi[2]) / sp[2];
    let r = 0, best = Infinity; strati.forEach((s, n) => { const e = Math.abs(s - k); if (e < best) { best = e; r = n; } });
    const di = (i - cx[r]) * sp[0], dj = (j - cy[r]) * sp[1];
    // direzione nel piano del paziente → angolo (avanti = 0, destra = π/2)
    const px = di * assi[0][0] + dj * assi[1][0], py = di * assi[0][1] + dj * assi[1][1];
    let fi = Math.atan2(-px, -py); if (fi < 0) fi += 2 * Math.PI;
    return { x: (fi / (2 * Math.PI)) * M - 0.5, y: r };
  };
  return { pix, cols: M, rows: R, spCol, spRow, rMedio, strati, punto, pixel, superficie: sup };
}

// =====================================================================================================================
// PERFUSIONE TC (encefalo). Modello indicatore-diluizione con deconvoluzione: c(t) = CBF · (AIF ⊗ R)(t).
// - Curve ridotte a 2×2 pixel (rumore) e ricampionate a passo costante; basale = media delle immagini prima
//   dell'arrivo del contrasto (dalla curva media dell'encefalo).
// - AIF automatica: i voxel con picco alto, arrivo precoce e curva stretta; VOF: i voxel con l'area maggiore
//   (seno venoso). L'AIF viene riscalata perché la sua area sia uguale a quella della VOF (volume parziale).
// - Deconvoluzione circolante (insensibile al ritardo) con regolarizzazione di Tikhonov nel dominio di Fourier:
//   equivale a una SVD a blocchi circolanti con filtro morbido (Wu 2003, Fieselmann 2011).
// - CBF = max R · 60 · 100 · kH/ρ (mL/100 g/min), CBV = ∫c/∫AIF · 100 · kH/ρ (mL/100 g), MTT = CBV/CBF · 60 (s),
//   Tmax = tempo del massimo di R (s). kH = (1−0,45)/(1−0,25) (ematocrito grandi e piccoli vasi), ρ = 1,04 g/mL.
// - Soglie come nei software usati negli studi DEFUSE 3 / EXTEND (RAPID): ipoperfusione Tmax > 6 s; core
//   rCBF < 30% del tessuto sano (mediana del CBF dove Tmax < 4 s). Rapporto e volume di mismatch.
//   oppure, dentro il Tmax > 6 s, CBV < 60% del tessuto sano (rCBV).
//   7/12/2026: prima era CBV < 2 mL/100 g assoluto (Wintermark 2006), vicino ai valori normali della sostanza bianca: sui
//   9 pazienti di validazione di UniToBrain il core medio era 9,0 mL contro 4,1 delle mappe di riferimento (errore medio
//   4,9 mL); con il rCBV < 60% è 6,4 mL (errore 3,3). Con il solo rCBF < 30% (Campbell et al., Stroke 2011) il core quasi
//   spariva (0,8 mL): il CBF della deconvoluzione col rumore resta alto. Confronto: strumenti_claude/perfusione_ia/soglie_core.py
//   Solo a scopo didattico: i valori assoluti dipendono dall'algoritmo e dall'apparecchio.
const KH = (1 - 0.45) / (1 - 0.25), RHO = 1.04;
function fft(re, im, inversa) {   // radice 2, in place
  const n = re.length;
  for (let i = 1, j = 0; i < n; i++) { let bit = n >> 1; for (; j & bit; bit >>= 1) j ^= bit; j ^= bit; if (i < j) { [re[i], re[j]] = [re[j], re[i]]; [im[i], im[j]] = [im[j], im[i]]; } }
  for (let len = 2; len <= n; len <<= 1) {
    const a = (2 * Math.PI) / len * (inversa ? 1 : -1), wr = Math.cos(a), wi = Math.sin(a);
    for (let i = 0; i < n; i += len) { let cr = 1, ci = 0;
      for (let j = 0; j < len / 2; j++) {
        const ur = re[i + j], ui = im[i + j], vr = re[i + j + len / 2] * cr - im[i + j + len / 2] * ci, vi = re[i + j + len / 2] * ci + im[i + j + len / 2] * cr;
        re[i + j] = ur + vr; im[i + j] = ui + vi; re[i + j + len / 2] = ur - vr; im[i + j + len / 2] = ui - vi;
        const t = cr * wr - ci * wi; ci = cr * wi + ci * wr; cr = t; } }
  }
  if (inversa) for (let i = 0; i < n; i++) { re[i] /= n; im[i] /= n; }
}
// ricampiona una curva (tempi irregolari) a passo dt, da t0, L punti
export function ricampiona(t, y, t0, dt, L) {
  const out = new Float64Array(L); let j = 0;
  for (let i = 0; i < L; i++) { const x = t0 + i * dt; while (j < t.length - 2 && t[j + 1] < x) j++;
    const a = t[j], b = t[j + 1] ?? a; out[i] = b > a ? y[j] + ((y[j + 1] - y[j]) * Math.max(0, Math.min(1, (x - a) / (b - a)))) : y[j]; }
  return out;
}
function liscia(y, sigma) {   // gaussiana nel tempo (sigma in campioni)
  if (!sigma) return y;
  const r = Math.ceil(sigma * 2.5), k = Array.from({ length: 2 * r + 1 }, (_, i) => Math.exp(-((i - r) ** 2) / (2 * sigma * sigma))), out = new Float64Array(y.length);
  for (let i = 0; i < y.length; i++) { let a = 0, w = 0; for (let d = -r; d <= r; d++) { const j = i + d; if (j < 0 || j >= y.length) continue; a += y[j] * k[d + r]; w += k[d + r]; } out[i] = a / w; }
  return out;
}
export function deconvolutore(aif, dt, lambda = 0.15) {
  const L = aif.length, n = 1 << Math.ceil(Math.log2(2 * L)), Fr = new Float64Array(n), Fi = new Float64Array(n);
  for (let i = 0; i < L; i++) Fr[i] = aif[i] * dt;
  fft(Fr, Fi, false);
  let mx = 0; for (let i = 0; i < n; i++) mx = Math.max(mx, Math.hypot(Fr[i], Fi[i]));
  const l2 = (lambda * mx) ** 2, Gr = new Float64Array(n), Gi = new Float64Array(n);
  for (let i = 0; i < n; i++) { const m2 = Fr[i] ** 2 + Fi[i] ** 2, d = m2 + l2; Gr[i] = Fr[i] / d; Gi[i] = -Fi[i] / d; }   // conj(F)/(|F|²+λ²)
  const re = new Float64Array(n), im = new Float64Array(n);
  return (c) => {   // c: curva del tessuto (ΔHU) a passo dt → k(t) = CBF·R(t) in 1/s
    re.fill(0); im.fill(0); for (let i = 0; i < L; i++) re[i] = c[i];
    fft(re, im, false);
    for (let i = 0; i < n; i++) { const a = re[i] * Gr[i] - im[i] * Gi[i]; im[i] = re[i] * Gi[i] + im[i] * Gr[i]; re[i] = a; }
    fft(re, im, true);
    // massimo cercato da −L/4 a L (la parte circolare oltre n − L/4 sono i tempi negativi, dove la regolarizzazione
    // sparge un po' di residuo quando il tessuto arriva insieme all'AIF)
    const at = (i) => re[(i + n) % n], da = -Math.floor(L / 4);
    let m = -Infinity, im0 = 0; for (let i = da; i < L; i++) if (at(i) > m) { m = at(i); im0 = i; }
    // Tmax: tempo del massimo del residuo. La regolarizzazione allarga il fronte e sposta il massimo in avanti di
    // qualche secondo: si usa il punto in cui il residuo sale a metà del massimo, che per un fronte allargato in
    // modo simmetrico cade sul ritardo vero (interpolato tra i due campioni)
    let j = im0; while (j > da && at(j - 1) >= m / 2) j--;
    const a = at(j - 1), b = at(j), tm = j - 1 + (b > a ? (m / 2 - a) / (b - a) : 1);
    return { max: m, tmax: Math.max(0, tm * dt), tPicco: im0 * dt };
  };
}
// strati: [{ frames: [Float32Array (W×H, HU)], tempi: [s] }], tutti con le stesse dimensioni
export async function perfusione(strati, W, H, opz = {}) {
  const avanza = opz.avanza || (() => {}), r = opz.riduzione ?? 2, w = Math.floor(W / r), h = Math.floor(H / r), n = w * h;
  const T = Math.min(...strati.map((s) => s.frames.length));
  if (T < 8) throw new Error('servono almeno 8 tempi per strato');
  // curve ridotte
  const curve = strati.map((s) => { const out = Array.from({ length: T }, () => new Float32Array(n));
    for (let t = 0; t < T; t++) { const fr = s.frames[t], o = out[t];
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { let a = 0; for (let dy = 0; dy < r; dy++) for (let dx = 0; dx < r; dx++) a += fr[(y * r + dy) * W + x * r + dx]; o[y * w + x] = a / (r * r); } }
    return out; });
  // vasi (AIF e VOF) sulle curve non lisciate: la media 3×3 diluirebbe le arterie piccole (volume parziale)
  const grezze = curve.map((c) => c.slice());
  curve.forEach((out) => {
    if (opz.liscia !== false) for (let t = 0; t < T; t++) {   // media 3×3: il rumore della singola curva scende di 3 volte
      const a = out[t], b = new Float32Array(n);
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { let m = 0, c = 0;
        for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const yy = y + dy, xx = x + dx; if (yy < 0 || xx < 0 || yy >= h || xx >= w) continue; const v = a[yy * w + xx];
          m += v; c++; } b[y * w + x] = m / c; }
      out[t] = b; }
  });
  const tempi = strati[0].tempi.slice(0, T).map((x) => x - strati[0].tempi[0]);
  // encefalo: basale (primo tempo) tra 15 e 60 HU circa (niente osso, liquor e aria); curva media → arrivo del contrasto
  // bordo: niente tessuto entro 2 pixel (ridotti) da osso (> 150 HU) o aria/liquor esterno (< −50 HU) nella prima immagine
  const lontani = strati.map((st) => { const f = st.frames[0], ok = new Uint8Array(n), d = 2;
    const brutto = new Uint8Array(n); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { let b = 0; for (let dy = 0; dy < r && !b; dy++) for (let dx = 0; dx < r; dx++) { const v = f[(y * r + dy) * W + x * r + dx]; if (v > 150 || v < -50) { b = 1; break; } } brutto[y * w + x] = b; }
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { let b = 0; for (let dy = -d; dy <= d && !b; dy++) for (let dx = -d; dx <= d; dx++) { const yy = y + dy, xx = x + dx; if (yy >= 0 && xx >= 0 && yy < h && xx < w && brutto[yy * w + xx]) { b = 1; break; } } ok[y * w + x] = b ? 0 : 1; }
    return ok; });
  const maschere = curve.map((c, s) => { const m = new Uint8Array(n); for (let q = 0; q < n; q++) { const v = c[0][q]; m[q] = v > 10 && v < 70 && lontani[s][q] ? 1 : 0; } return m; });
  const media = new Float64Array(T); let nm = 0;
  curve.forEach((c, s) => { for (let q = 0; q < n; q++) if (maschere[s][q]) { nm++; for (let t = 0; t < T; t++) media[t] += c[t][q]; } });
  for (let t = 0; t < T; t++) media[t] /= Math.max(1, nm);   // somma → media
  const m0 = media[0], soglia = m0 + Math.max(1, (Math.max(...media) - m0) * 0.1);
  let arrivo = media.findIndex((v) => v > soglia); if (arrivo < 1) arrivo = 1;
  const nb = Math.max(1, Math.min(arrivo, 6));
  // ΔHU per voxel, picco, tempo al picco, area
  const dt = opz.dt ?? Math.max(0.5, Math.min(2, [...tempi.slice(1).map((x, i) => x - tempi[i])].sort((a, b) => a - b)[T >> 1] || 1));
  const L = Math.max(8, Math.floor(tempi[T - 1] / dt) + 1);
  const conBase = (c) => { const base = new Float32Array(n);
    for (let q = 0; q < n; q++) { let a = 0; for (let t = 0; t < nb; t++) a += c[t][q]; base[q] = a / nb; }
    return { base, at: (q) => { const y = new Float64Array(T); for (let t = 0; t < T; t++) y[t] = c[t][q] - base[q]; return y; } }; };
  const delta = curve.map(conBase), deltaG = grezze.map(conBase);
  // candidati AIF e VOF
  const cand = [];
  for (let s = 0; s < strati.length; s++) for (let q = 0; q < n; q++) {
    const b = deltaG[s].base[q]; if (b < -20 || b > 100) continue;
    const y0 = deltaG[s].at(q), y = new Float64Array(T);   // media su 3 tempi: un picco di rumore isolato non passa
    for (let t = 0; t < T; t++) y[t] = (y0[Math.max(0, t - 1)] + y0[t] + y0[Math.min(T - 1, t + 1)]) / 3;
    let pk = -Infinity, tp = 0, area = 0;
    for (let t = 0; t < T; t++) { if (y[t] > pk) { pk = y[t]; tp = tempi[t]; } if (t) area += (y[t] + y[t - 1]) / 2 * (tempi[t] - tempi[t - 1]); }
    if (pk < 50) continue;
    let larg = 0; for (let t = 0; t < T; t++) if (y[t] > pk / 2) larg += (tempi[Math.min(T - 1, t + 1)] - tempi[Math.max(0, t - 1)]) / 2;
    if (larg < 3 || larg > 30 || pk > 1000 || y[T - 1] > pk * 0.6) continue;   // un bolo vero: qualche secondo, poi scende
    cand.push({ s, q, pk, tp, area, larg });
  }
  if (cand.length < 10) throw new Error('nessun vaso riconoscibile: la serie non sembra una perfusione con contrasto');
  let ipm = 0; for (let t = 1; t < T; t++) if (media[t] > media[ipm]) ipm = t;
  const tArr = tempi[Math.max(0, arrivo - 1)], tPiccoTess = tempi[ipm];
  const plaus = cand.filter((c) => c.tp >= tArr - 3 && c.tp <= tPiccoTess + 15);
  if (plaus.length >= 10) cand.splice(0, cand.length, ...plaus);
  const tps = cand.map((c) => c.tp).sort((a, b) => a - b), tPrecoce = tps[Math.floor(tps.length * 0.25)];
  const aifC = cand.filter((c) => c.tp <= tPrecoce && c.larg <= 20).sort((a, b) => b.pk / Math.max(1, b.larg) - a.pk / Math.max(1, a.larg)).slice(0, opz.nAif ?? 12);
  const tAif = aifC.reduce((a, c) => a + c.tp, 0) / aifC.length;
  const vofC = cand.filter((c) => c.tp > tAif).sort((a, b) => b.area - a.area).slice(0, opz.nVof ?? 12);
  const curvaMedia = (lista) => { const y = new Float64Array(T); lista.forEach((c) => { const v = deltaG[c.s].at(c.q); for (let t = 0; t < T; t++) y[t] += v[t] / lista.length; }); return y; };
  let aif = curvaMedia(aifC); const vof = vofC.length ? curvaMedia(vofC) : null;
  if (!opz._finestra && opz.finestra !== false && tempi[T - 1] > 60) {   // solo acquisizioni lunghe (> 60 s)
    let ip = 0; for (let t = 1; t < T; t++) if (aif[t] > aif[ip]) ip = t;
    const Tn = tempi.findIndex((x) => x > tempi[ip] + (opz.dopoPicco ?? 45));
    if (Tn >= 12 && Tn < T) return perfusione(strati.map((s) => ({ ...s, frames: s.frames.slice(0, Tn), tempi: s.tempi.slice(0, Tn) })), W, H, { ...opz, _finestra: tempi[Tn - 1] });
  }
  const areaDi = (y) => { let a = 0; for (let t = 1; t < T; t++) a += (y[t] + y[t - 1]) / 2 * (tempi[t] - tempi[t - 1]); return a; };
  let scala = 1;
  if (vof && areaDi(vof) > areaDi(aif)) { scala = areaDi(vof) / areaDi(aif); aif = aif.map((v) => v * scala); }
  const aifU = liscia(ricampiona(tempi, aif, 0, dt, L), opz.sigma ?? 2), dec = deconvolutore(aifU, dt, opz.lambda ?? 0.08), aArea = areaDi(aif);
  // mappe
  const mappe = strati.map(() => ({ cbf: new Float32Array(n), cbv: new Float32Array(n), mtt: new Float32Array(n), tmax: new Float32Array(n), tessuto: new Uint8Array(n) }));
  // taratura: la regolarizzazione (e la media nel tempo) abbassa il massimo del residuo. Si deconvolve una curva
  // costruita con la stessa AIF e un residuo noto (esponenziale, MTT 4 s, tipico della sostanza grigia) e si corregge
  // il CBF di quel fattore: i flussi tornano nell'ordine di grandezza giusto, i rapporti tra zone non cambiano.
  const aifG = ricampiona(tempi, aif, 0, dt, L), cRif = new Float64Array(L);
  for (let i = 0; i < L; i++) { let a = 0; for (let j = 0; j <= i; j++) a += aifG[j] * Math.exp(-((i - j) * dt) / 4); cRif[i] = a * dt * 0.01; }
  const taratura = opz.taratura === false ? 1 : Math.max(1, Math.min(3, 0.01 / Math.max(1e-9, dec(liscia(cRif, opz.sigma ?? 2)).max)));
  const k = 60 * 100 * KH / RHO * taratura;
  for (let s = 0; s < strati.length; s++) {
    const M_ = mappe[s];
    for (let q = 0; q < n; q++) {
      const b = delta[s].base[q]; if (b < 10 || b > 70 || !lontani[s][q]) continue;   // solo tessuto cerebrale, lontano da osso e aria
      const y = delta[s].at(q), yu = liscia(ricampiona(tempi, y, 0, dt, L), opz.sigma ?? 2), d = dec(yu);
      const cbv = (areaDi(y) / aArea) * 100 * KH / RHO, cbf = Math.max(0, d.max) * k;
      M_.cbf[q] = cbf; M_.cbv[q] = Math.max(0, cbv); M_.mtt[q] = cbf > 0.5 ? Math.min(30, (M_.cbv[q] / cbf) * 60) : 30; M_.tmax[q] = d.tmax;
      M_.tessuto[q] = cbv < 8 ? 1 : 0;   // i vasi (CBV alto) non contano nei volumi
    }
    avanza(s + 1, strati.length, 'mappe'); await pausa();
  }
  // mediana 5×5 di CBF, CBV e Tmax sul tessuto (toglie i pixel isolati dovuti al rumore prima delle soglie)
  const rm = opz.raggioMediana ?? 2;
  if (opz.mediana !== false) mappe.forEach((m) => { for (const chiave of ['cbf', 'cbv', 'tmax']) {
    const a = m[chiave], b = new Float32Array(n), v = [];
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const q = y * w + x; if (!m.tessuto[q]) { b[q] = a[q]; continue; } v.length = 0;
      for (let dy = -rm; dy <= rm; dy++) for (let dx = -rm; dx <= rm; dx++) { const yy = y + dy, xx = x + dx; if (yy >= 0 && xx >= 0 && yy < h && xx < w && m.tessuto[yy * w + xx]) v.push(a[yy * w + xx]); }
      v.sort((i, j) => i - j); b[q] = v[v.length >> 1]; }
    m[chiave] = b; } });
  // tessuto sano: mediana del CBF dove Tmax < 4 s
  const sani = []; mappe.forEach((m) => { for (let q = 0; q < n; q++) if (m.tessuto[q] && m.tmax[q] < 4) sani.push(m.cbf[q]); });
  sani.sort((a, b) => a - b); const cbfSano = sani.length ? sani[sani.length >> 1] : NaN;
  const saniV = []; mappe.forEach((m) => { for (let q = 0; q < n; q++) if (m.tessuto[q] && m.tmax[q] < 4) saniV.push(m.cbv[q]); });
  saniV.sort((a, b) => a - b); const cbvSano = saniV.length ? saniV[saniV.length >> 1] : NaN, KCBV = opz.sogliaCbvRel ?? 0.6;
  const pxmm2 = (opz.sp?.[0] ?? 0.5) * (opz.sp?.[1] ?? 0.5) * r * r, spessoreStrato = opz.spessore ?? 5;
  let vIpo = 0, vCore = 0;
  mappe.forEach((m) => { m.classe = new Uint8Array(n);   // 0 niente, 1 ipoperfusione (Tmax > 6 s), 2 core (rCBF < 30%)
    for (let q = 0; q < n; q++) { if (!m.tessuto[q]) continue;
      const ipo = m.tmax[q] > 6, core = m.cbf[q] < 0.3 * cbfSano || (ipo && m.cbv[q] < KCBV * cbvSano);
      if (core) { m.classe[q] = 2; vCore++; } else if (ipo) m.classe[q] = 1;
      if (ipo || core) vIpo++; } });
  const mL = (nv) => (nv * pxmm2 * spessoreStrato) / 1000;
  const core = mL(vCore), ipo = mL(vIpo);
  return { w, h, riduzione: r, mappe, aif, vof, scalaAif: scala, taratura, tempi, dt, aifVoxel: aifC, vofVoxel: vofC, cbfSano, cbvSano, finestra: opz._finestra ?? null,
    volumi: { core, ipoperfusione: ipo, mismatch: Math.max(0, ipo - core), rapporto: core > 0 ? ipo / core : Infinity } };
}

// =====================================================================================================================
// CURVE INTENSITÀ-TEMPO (in aggiunta alla tabella delle fasi del visualizzatore)
// Dinamica RM (DCE): enhancement iniziale = (S a ~2 min − S0)/S0 (lento < 50%, medio 50-100%, rapido > 100%),
// tipo di curva dalla fase tardiva rispetto al valore a ~2 min (±10%: I progressiva, II plateau, III wash-out),
// tempo al picco, pendenza massima (%/min). Con tempi veri (s) invece del solo ordine delle fasi.
export function analizzaDinamica(t, s) {
  const n = t.length; if (n < 3) return null;
  const t0 = t[0], S0 = s[0] || 1e-9, rel = s.map((v) => ((v - S0) / Math.abs(S0)) * 100);
  let ip = 0; for (let i = 1; i < n; i++) if (s[i] > s[ip]) ip = i;
  // valore iniziale: il punto più vicino a 2 minuti dal primo (o il picco se arriva prima)
  let i2 = 1; for (let i = 1; i < n; i++) if (Math.abs(t[i] - t0 - 120) < Math.abs(t[i2] - t0 - 120)) i2 = i;
  // senza ora di acquisizione t è il numero della fase (0, 1, 2…): il punto «a 2 minuti» è la prima fase dopo l'arrivo
  // del mdc, cioè quella con il salto di segnale più grande (5/12/2026: prima si prendeva l'ultima fase, la più vicina a
  // «120», e la curva risultava sempre di tipo II; anche quando il primo tempo della dinamica è ancora senza mdc)
  if (t.every((v, i) => v === t0 + i)) { i2 = 1; for (let i = 2; i < n; i++) if (s[i] - s[i - 1] > s[i2] - s[i2 - 1]) i2 = i; }
  const iniz = rel[i2], fine = rel[n - 1], vs = s[i2] ? ((s[n - 1] - s[i2]) / Math.abs(s[i2])) * 100 : 0;
  let pend = 0; for (let i = 1; i < n; i++) { const d = (rel[i] - rel[i - 1]) / Math.max(1e-6, (t[i] - t[i - 1]) / 60); if (d > pend) pend = d; }
  return { ttp: t[ip] - t0, piccoPerc: rel[ip], iniziale: iniz, velocita: iniz < 50 ? 'lenta' : iniz <= 100 ? 'media' : 'rapida',
    tipo: vs > 10 ? 'I' : vs < -10 ? 'III' : 'II', variazioneTardiva: vs, pendenza: pend, tFineIniziale: t[i2] - t0, finale: fine };
}
// Surrene in TC: basale, portale (~60-75 s) e tardiva (15 min). Adenoma se basale ≤ 10 HU, oppure wash-out
// assoluto ≥ 60% o relativo ≥ 40% (sensibilità e specificità attorno al 90% nelle casistiche classiche).
export function washoutSurrene({ basale, portale, tardiva }) {
  const r = { basale, portale, tardiva };
  if (basale != null && basale <= 10) return { ...r, giudizio: 'adenoma ricco di lipidi (basale ≤ 10 HU)', adenoma: true };
  if (portale == null || tardiva == null) return { ...r, giudizio: 'servono la fase portale e la tardiva (15 min)' };
  const rel = portale > 0 ? ((portale - tardiva) / portale) * 100 : null;
  const ass = basale != null && portale - basale > 0 ? ((portale - tardiva) / (portale - basale)) * 100 : null;
  const adenoma = ass != null ? ass >= 60 : rel != null ? rel >= 40 : null;
  return { ...r, assoluto: ass, relativo: rel, adenoma,
    giudizio: adenoma == null ? 'non valutabile' : adenoma ? `compatibile con adenoma (wash-out ${ass != null ? 'assoluto ≥ 60%' : 'relativo ≥ 40%'})` : `non tipico per adenoma (wash-out ${ass != null ? 'assoluto < 60%' : 'relativo < 40%'}): da inquadrare` };
}
// Lesione rispetto a una ROI di riferimento (fegato) fase per fase: iperenhancement arterioso non a cerchio (APHE) e
// wash-out (lesione meno del parenchima in portale o tardiva), come nei criteri maggiori LI-RADS. Margine ±10 HU
// (TC) o ±10% (RM), sotto il quale «simile al parenchima».
export function confrontoRiferimento(fasi, tc = true) {
  // fasi: [{ nome, tipo: 'basale'|'arteriosa'|'portale'|'tardiva'|'altra', lesione, rif }]
  const marg = (f) => (tc ? 10 : Math.abs(f.rif) * 0.1);
  const giud = fasi.map((f) => ({ ...f, diff: f.lesione - f.rif, rel: f.lesione - f.rif > marg(f) ? 'iper' : f.lesione - f.rif < -marg(f) ? 'ipo' : 'iso' }));
  const art = giud.find((f) => f.tipo === 'arteriosa'), dopo = giud.filter((f) => f.tipo === 'portale' || f.tipo === 'tardiva');
  return { fasi: giud, aphe: art ? art.rel === 'iper' : null, washout: dopo.length ? dopo.some((f) => f.rel === 'ipo') : null };
}
export function tipoFase(nome) {
  const t = (nome || '').toLowerCase();
  return /basal|senza|pre\b|nativ|unenh/.test(t) ? 'basale' : /arter/.test(t) ? 'arteriosa' : /portal|venos/.test(t) ? 'portale' : /tard|ritard|delay|late|15 ?min|epatobil/.test(t) ? 'tardiva' : 'altra';
}

// =====================================================================================================================
// GEOMETRIA: anca, dismetria. Punti in mm sull'immagine (x verso destra dello schermo, y verso il basso).
const ang = (u, v) => { const c = (u[0] * v[0] + u[1] * v[1]) / (Math.hypot(...u) * Math.hypot(...v) || 1); return (Math.acos(Math.max(-1, Math.min(1, c))) * 180) / Math.PI; };
const acuto = (a) => (a > 90 ? 180 - a : a);
const sub = (a, b) => [a[0] - b[0], a[1] - b[1]];
// Indice acetabolare (Hilgenreiner): angolo tra la linea delle due cartilagini triradiate e la linea dalla
// cartilagine triradiata al margine laterale del tetto, per lato. Valori indicativi: fino a circa 30° nel neonato,
// sotto 25° verso l'anno, sotto 20-22° dopo i 2-3 anni; i limiti esatti dipendono da età, sesso e lato (Tönnis).
export function indiceAcetabolare(yDx, ySx, tettoDx, tettoSx) {
  const H = sub(ySx, yDx);
  const dx = acuto(ang(H, sub(tettoDx, yDx))), sx = acuto(ang(H, sub(tettoSx, ySx)));
  return { dx, sx };
}
export function limiteIndiceAcetabolare(mesi) {
  if (mesi == null) return null;
  return mesi < 3 ? 30 : mesi < 12 ? 28 : mesi < 24 ? 25 : mesi < 48 ? 22 : 20;
}
// Angolo centro-margine (Wiberg): tra la verticale (perpendicolare alla linea che unisce i centri delle teste) e la
// linea dal centro della testa al margine laterale del tetto. Adulto: < 20° displasia, 20-25° limite, > 40° copertura eccessiva.
export function angoloCE(centro, margine, altroCentro) {
  const asse = altroCentro ? sub(altroCentro, centro) : [1, 0];
  let su = [asse[1], -asse[0]]; if (su[1] > 0) su = [-su[0], -su[1]];   // la verticale verso l'alto (y verso l'alto è negativa)
  const v = sub(margine, centro), a = ang(su, v);
  // segno: positivo se il margine è laterale alla verticale (lontano dall'altro centro)
  const lat = altroCentro ? Math.sign(-(v[0] * asse[0] + v[1] * asse[1])) || 1 : 1;
  const ce = a * lat;
  return { ce, giudizio: ce < 20 ? 'displasia (< 20°)' : ce < 25 ? 'valore limite (20-25°)' : ce > 40 ? 'copertura eccessiva (> 40°)' : 'normale (25-40°)' };
}
// Graf (ecografia dell'anca del lattante): α tra linea di base e tetto osseo, β tra linea di base e tetto cartilagineo.
export function graf(base, osseo, cartilagineo, settimane) {
  const a = acuto(ang(sub(base[1], base[0]), sub(osseo[1], osseo[0]))), b = acuto(ang(sub(base[1], base[0]), sub(cartilagineo[1], cartilagineo[0])));
  let tipo, nota;
  if (a >= 60) { tipo = b <= 55 ? 'Ia' : 'Ib'; nota = 'anca matura'; }
  else if (a >= 50) {
    if (settimane == null) { tipo = 'IIa/IIb'; nota = 'serve l\'età in settimane: IIa (fisiologica) sotto le 12 settimane, IIb dopo'; }
    else if (settimane < 12) { tipo = settimane >= 6 && a < 55 ? 'IIa−' : 'IIa+'; nota = tipo === 'IIa−' ? 'immatura con ritardo di maturazione per l\'età: controllo ravvicinato' : 'immaturità fisiologica: controllo'; }
    else { tipo = 'IIb'; nota = 'ritardo di ossificazione oltre le 12 settimane'; }
  } else if (a >= 43) { tipo = b <= 77 ? 'IIc' : 'D'; nota = tipo === 'D' ? 'anca decentrante' : 'anca critica'; }
  else { tipo = 'III/IV'; nota = 'anca decentrata: III se il labbro è spinto in alto, IV se è schiacciato verso il basso'; }
  return { alfa: a, beta: b, tipo, nota };
}
// Dismetria e asse meccanico. Per lato: centro della testa femorale, centro del ginocchio, centro della caviglia.
export function dismetria(dx, sx) {
  const lato = (p, altro) => {
    if (!p) return null;
    const fem = Math.hypot(...sub(p.testa, p.ginocchio)), tib = Math.hypot(...sub(p.ginocchio, p.caviglia));
    // deviazione dell'asse meccanico: distanza (mm) del ginocchio dalla linea testa-caviglia; verso la linea mediana = valgo
    const L = sub(p.caviglia, p.testa), Lm = Math.hypot(...L) || 1, g = sub(p.ginocchio, p.testa);
    const dist = (L[0] * g[1] - L[1] * g[0]) / Lm;
    const verso = altro ? Math.sign(altro.testa[0] - p.testa[0]) : 0;    // dove sta la linea mediana (x)
    const pt = p.testa[0] + (g[0] * L[0] + g[1] * L[1]) / Lm / Lm * L[0];   // x della linea nel punto del ginocchio
    const versoGin = Math.sign(p.ginocchio[0] - pt);
    const hka = 180 - ang(sub(p.testa, p.ginocchio), sub(p.caviglia, p.ginocchio));
    const tipo = Math.abs(dist) < 3 || !verso ? (Math.abs(dist) < 3 ? 'asse neutro' : '') : versoGin === verso ? 'valgo' : 'varo';
    return { femore: fem, tibia: tib, totale: fem + tib, deviazione: Math.abs(dist), hka, tipo };
  };
  const a = lato(dx, sx), b = lato(sx, dx);
  return { dx: a, sx: b, differenza: a && b ? a.totale - b.totale : null, diffFemore: a && b ? a.femore - b.femore : null, diffTibia: a && b ? a.tibia - b.tibia : null };
}

// =====================================================================================================================
// ENDOSCOPIA VIRTUALE: percorso levigato (Catmull-Rom centripeta) dai punti cliccati, a passo costante, con la
// direzione di vista; «centra nel lume» sposta ogni punto dove la distanza dalla parete è massima.
export function percorso(punti, passoMm = 1) {
  if (punti.length < 2) return [];
  const P_ = [punti[0], ...punti, punti[punti.length - 1]], fini = [];
  for (let i = 1; i < P_.length - 2; i++) {
    const [p0, p1, p2, p3] = [P_[i - 1], P_[i], P_[i + 1], P_[i + 2]], d = Math.hypot(...[0, 1, 2].map((q) => p2[q] - p1[q])), n = Math.max(2, Math.ceil(d / (passoMm / 4)));
    for (let s = 0; s < n; s++) { const t = s / n, t2 = t * t, t3 = t2 * t;
      fini.push([0, 1, 2].map((q) => 0.5 * (2 * p1[q] + (-p0[q] + p2[q]) * t + (2 * p0[q] - 5 * p1[q] + 4 * p2[q] - p3[q]) * t2 + (-p0[q] + 3 * p1[q] - 3 * p2[q] + p3[q]) * t3))); }
  }
  fini.push(punti[punti.length - 1]);
  // ricampionamento a passo costante
  const out = [fini[0]]; let resto = 0;
  for (let i = 1; i < fini.length; i++) {
    const a = fini[i - 1], b = fini[i], l = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]); let pos = passoMm - resto;
    while (pos <= l) { const t = pos / l; out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]); pos += passoMm; }
    resto = l - (pos - passoMm);
  }
  return out.map((p, i) => { const a = out[Math.max(0, i - 3)], b = out[Math.min(out.length - 1, i + 3)], d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], m = Math.hypot(...d) || 1;
    return { p, dir: d.map((x) => x / m) }; });
}
// valore(q) → HU nel punto q (mm). Aria (lume) sotto soglia. Cerca entro raggio mm il punto più lontano dalla parete.
export function centraNelLume(valore, punto, opz = {}) {
  const soglia = opz.soglia ?? -500, raggio = opz.raggio ?? 10, passo = opz.passo ?? 1.5;
  const distParete = (q) => { if (!(valore(q) < soglia)) return 0; let m = Infinity;
    for (const d of DIREZIONI) { let r = 0; while (r < 40 && valore([q[0] + d[0] * r, q[1] + d[1] * r, q[2] + d[2] * r]) < soglia) r += 1; m = Math.min(m, r); } return m; };
  let best = punto, bd = distParete(punto);
  for (let x = -raggio; x <= raggio; x += passo) for (let y = -raggio; y <= raggio; y += passo) for (let z = -raggio; z <= raggio; z += passo) {
    if (x * x + y * y + z * z > raggio * raggio) continue; const q = [punto[0] + x, punto[1] + y, punto[2] + z], d = distParete(q); if (d > bd) { bd = d; best = q; }
  }
  return { punto: best, distanza: bd };
}
const DIREZIONI = (() => { const d = []; for (let i = 0; i < 26; i++) { const z = 1 - (2 * (i + 0.5)) / 26, r = Math.sqrt(1 - z * z), f = i * 2.39996; d.push([r * Math.cos(f), r * Math.sin(f), z]); } return d; })();
