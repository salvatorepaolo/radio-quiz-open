// SPDX-License-Identifier: EUPL-1.2
// Coronarie in TC (angio-TC coronarica): placca nelle sezioni perpendicolari alla linea centrale e CAD-RADS 2.0.
// Solo metodi standard della letteratura, nessun modello addestrato; senza dipendenze (sito, client, node).
//
//  1. Lume: bordo a metà altezza (FWHM) lungo raggi dal centro della sezione (vaso.js, bordoFWHM). Una calcificazione
//     a contatto con il lume è più densa del mezzo di contrasto: il raggio del lume si ferma dove il profilo supera il
//     lume di 3 deviazioni standard (rumore misurato al centro) e oltre 350 HU, così il calcio resta fuori dal lume.
//  2. Parete esterna: interfaccia con il grasso epicardico, primo punto oltre il lume sotto −30 HU (grasso tra −190 e
//     −30 HU: Antonopoulos AS et al., Sci Transl Med 2017;9:eaal2658), al più 5 mm dal lume. Area del vaso = area entro
//     la parete esterna; placca = vaso − lume; carico di placca = placca / vaso.
//     Volume parziale (23/12): i bordi del lume e del grasso sono sfumati (risoluzione della TC ~0,5 mm), quindi tra i
//     due ci sono sempre campioni tra −30 e 130 HU anche in un vaso sano. Un raggio con parete fino a 1 mm senza calcio
//     è parete normale (non risolvibile in TC: vaso = lume); nella composizione si escludono 0,5 mm dopo il lume e
//     prima del grasso, tranne il calcio (scelta prudente di Claude per un vaso sano, da rivedere con un radiologo).
//     Tessuto accanto al vaso (23/12): la coronaria destra nel solco atrio-ventricolare e i tratti intramiocardici
//     toccano il miocardio o la parete delle camere, che dal lato del contatto sembrano «parete» di 2-4 mm fino al
//     grasso. Quel tessuto c'è per un lungo tratto e sempre dallo stesso lato, la placca è un tratto breve: per ogni
//     raggio si prende come fondo la mediana dello spessore nello stesso raggio (e nei due vicini) entro ±7 mm, e
//     resta placca solo lo spessore oltre il fondo (correggiTessutoAdiacente). Una placca diffusa lunga più di ~15 mm
//     viene sottostimata: scelta prudente di Claude contro i falsi positivi, da rivedere con un radiologo.
//     Soglia del calcio legata al lume (23/12): la densità della placca e del lume dipende dall'opacizzazione
//     (Cademartiri F et al., Eur Radiol 2005; Dey D et al., Radiology 2010; Matsumoto H et al., Eur Radiol 2019: soglie specifiche per l'esame più
//     vicine all'IVUS delle soglie fisse). Con il lume a 600-700 HU il bordo sfumato del lume supera 350 HU: è calcio
//     solo ciò che è più denso del lume di 3 deviazioni standard (e comunque oltre 350 HU), come fa il radiologo che
//     riconosce il calcio perché è più bianco del contrasto. Tra 350 HU e quella soglia la placca conta come fibrosa.
//  3. Composizione con le soglie fisse più usate (ACC 2024, «Quantitative coronary plaque analysis by CCTA»;
//     SCCT 2021 consensus sulla quantificazione della placca): bassa attenuazione −30…30 HU (sotto 30 HU,
//     LAP), fibro-adiposa 31…130, fibrosa 131…350, calcifica oltre 350 HU.
//  4. Caratteristiche di placca ad alto rischio (CAD-RADS 2.0, Cury RC et al., JCCT 2022;16:536-557):
//     rimodellamento positivo con indice > 1,1 (diametro esterno nella lesione / media dei diametri esterni di
//     riferimento prossimale e distale), placca a bassa attenuazione (< 30 HU), calcificazione puntiforme (≤ 3 mm).
//     HRP se una placca mostra almeno due caratteristiche. Il segno dell'anello (napkin ring) resta alla lettura.
//     Placca presente come nella SCCT (Leipsic 2014, ripresa in Nieman 2024): tessuto ≥ 1 mm² in almeno due piani,
//     qui ≥ 1 mm² in due sezioni di seguito (o calcio vero). Le caratteristiche si cercano entro ±5 mm dalla lesione e
//     solo se lì c'è placca presente. Riferimento del rimodellamento: la sezione più normale entro 10 mm prima e dopo
//     la lesione, senza biforcazioni in mezzo (ASCI-PT, Koo 2024); alle biforcazioni la placca si conta ma lì non si
//     prende il riferimento. Componente sotto 45 HU mostrata accanto (Matsumoto H et al., Eur Radiol 2019:
//     identifica la componente lipidica dell'IVUS meglio di 30 HU). Restano di Claude, da rivedere con un radiologo:
//     calcio puntiforme di almeno 0,5 mm² in sezione e bassa attenuazione di almeno 1 mm³ nella lesione.
//     Prova del 26/12 su 26 angio-TC di ImageCAS con la malattia nota (ImageCAS-X, Zenodo 21887809; 15 malati, 11 sani):
//     il volume non calcifico, la composizione e l'HRP automatici NON distinguono i malati dai sani (area sotto la curva
//     0,55-0,69; placca «presente» in 11 sani su 11). Quindi non si mostrano e non entrano nel CAD-RADS: le indica chi
//     legge. La placca calcifica si conta solo se il picco supera di 200 HU il lume del tratto iniziale (placcaCalcifica).
//     Verifica con le stesse soglie su altri 35 pazienti: placca calcifica in 15 malati su 24 e in 1 sano su 11.
//  5. CAD-RADS 2.0: categoria dalla stenosi più grave per paziente (0, 1-24, 25-49, 50-69, 70-99, 100%); 4B se tronco
//     comune ≥ 50% o tre vasi ≥ 70%; carico di placca P1-P4 dal calcio coronarico (1-100, 101-300, 301-999, > 1000).

export const SOGLIE = { grasso: -30, lap: [-30, 30], fibroadiposa: [31, 130], fibrosa: [131, 350], calcio: 350, lap45: 45 };
export const NOMI_COMPONENTI = { lap: 'bassa attenuazione (< 30 HU)', fibroadiposa: 'fibro-adiposa (31-130 HU)', fibrosa: 'fibrosa (131-350 HU)', calcio: 'calcifica (> 350 HU)' };

const mediana = (a) => { const b = a.filter(Number.isFinite).sort((x, y) => x - y); return b.length ? b[b.length >> 1] : NaN; };

/**
 * Una sezione: profili[t] = valori in HU dal centro verso l'esterno lungo il raggio t (passo ds mm), rLume[t] = raggio
 * del lume (FWHM). ic = densità del lume al centro, sd = deviazione standard del lume (rumore).
 * Restituisce raggi corretti e aree (mm²) di lume, vaso, placca e componenti.
 */
export const PARETE_NORMALE = 1.0, MARGINE_VP = 0.5, AREA_MIN = 1, CALCIO_MIN = 0.5;
export function sezionePlacca(profili, ds, rLume, { ic, sd = 20, spessoreMax = 5, pareteNormale = PARETE_NORMALE, margine = MARGINE_VP } = {}) {
  const n = profili.length, dth = 2 * Math.PI / n, sogliaCalcioLume = Math.max(SOGLIE.calcio, ic + 3 * sd);
  const rL = [], rV = [], aree = { lume: 0, vaso: 0, placca: 0, lap: 0, fibroadiposa: 0, fibrosa: 0, calcio: 0, lap45: 0 };
  const calcioRaggi = []; let piccoCalcio = 0;
  for (let t = 0; t < n; t++) {
    const v = profili[t];
    // lume: fino al bordo FWHM, ma non dentro una calcificazione più densa del contrasto
    let r = rLume[t];
    for (let k = 1; k * ds < r; k++) if (v[k] != null && v[k] > sogliaCalcioLume) { r = Math.max(0.2, (k - 0.5) * ds); break; }
    // parete esterna: primo campione di grasso oltre il lume
    let rv = r, k0 = Math.ceil(r / ds), trovato = false;
    for (let k = k0; k < v.length && k * ds <= r + spessoreMax; k++) {
      if (v[k] == null) break;
      if (v[k] <= SOGLIE.grasso) { const a = v[k - 1], b = v[k]; const f = a != null && a !== b ? (a - SOGLIE.grasso) / (a - b) : 0.5; rv = (k - 1 + Math.max(0, Math.min(1, f))) * ds; trovato = true; break; }
    }
    if (!trovato) rv = r + Math.min(spessoreMax, 0.5);   // parete non distinta dal grasso: parete sottile normale
    rv = Math.max(rv, r);
    // parete fino a 1 mm senza calcio: parete normale, non placca (volume parziale dei due bordi)
    let conCalcio = false;
    for (let k = Math.ceil(r / ds); k * ds < rv; k++) if (v[k] != null && v[k] > sogliaCalcioLume) { conCalcio = true; break; }
    if (!conCalcio && rv - r <= pareteNormale) rv = r;
    rL.push(r); rV.push(rv);
    // composizione: anello tra lume e parete esterna, area di ogni campione = d·dθ·ds; senza i margini di volume
    // parziale (tranne il calcio, sempre placca)
    let calc = false;
    for (let k = Math.ceil(r / ds); k * ds < rv; k++) {
      const x = v[k]; if (x == null) break;
      const a = k * ds * dth * ds, bordo = k * ds < r + margine || k * ds > rv - margine;
      if (x > sogliaCalcioLume) { aree.calcio += a; calc = true; if (x > piccoCalcio) piccoCalcio = x; }
      else if (bordo) continue;
      else if (x > SOGLIE.fibroadiposa[1]) aree.fibrosa += a;
      else if (x > SOGLIE.lap[1]) aree.fibroadiposa += a;
      else aree.lap += a;
      if (!bordo && x <= SOGLIE.lap45) aree.lap45 += a;   // sotto 45 HU (Matsumoto 2019): accanto alla componente, non al posto
    }
    calcioRaggi.push(calc);
  }
  for (let t = 0; t < n; t++) { const u = (t + 1) % n; aree.lume += 0.5 * rL[t] * rL[u] * Math.sin(dth); aree.vaso += 0.5 * rV[t] * rV[u] * Math.sin(dth); }
  aree.placca = Math.max(0, aree.vaso - aree.lume);
  // la somma dei componenti campionati e l'area della placca differiscono di poco (discretizzazione): si riportano in proporzione
  const somma = aree.lap + aree.fibroadiposa + aree.fibrosa + aree.calcio;
  if (somma > 0) { const k = aree.placca / somma; for (const c of ['lap', 'fibroadiposa', 'fibrosa', 'calcio', 'lap45']) aree[c] *= k; }
  // arco della calcificazione (gradi) nella sezione
  const arcoCalcio = calcioRaggi.filter(Boolean).length * 360 / n;
  return { rL, rV, aree, arcoCalcio, piccoCalcio, ic, sogliaCalcio: sogliaCalcioLume, deqVaso: 2 * Math.sqrt(aree.vaso / Math.PI), deqLume: 2 * Math.sqrt(aree.lume / Math.PI) };
}

/** spessore della parete raggio per raggio lungo il vaso: toglie le punte isolate (mediana 3×3: raggi vicini × sezioni
 * vicine; una placca vera occupa almeno 3 raggi, 45°, e 2-3 mm) e il tessuto accanto al vaso (fondo lungo il vaso,
 * stesso raggio). Nuove sezioni con rV e aree corrette */
export function correggiTessutoAdiacente(sezioni, { passo = 1, finestra = 7, pareteNormale = PARETE_NORMALE } = {}) {
  const w = Math.max(2, Math.round(finestra / passo)), N = sezioni.length;
  const T = sezioni.map((s) => (s ? s.rV.map((r, t) => r - s.rL[t]) : null));
  const val = (i, t) => { const q = T[i]; if (!q) return NaN; const n = q.length; return q[((t % n) + n) % n]; };
  const M = T.map((q, i) => q && q.map((_, t) => { const a = []; for (let j = i - 1; j <= i + 1; j++) for (let u = t - 1; u <= t + 1; u++) if (j >= 0 && j < N && T[j] && T[j].length === q.length) a.push(val(j, u)); return mediana(a); }));
  return sezioni.map((s, i) => {
    if (!s) return s;
    const n = s.rL.length, dth = 2 * Math.PI / n, rV = s.rV.slice();
    for (let t = 0; t < n; t++) {
      if (T[i][t] <= 0) continue;
      const fondo = []; for (let j = Math.max(0, i - w); j <= Math.min(N - 1, i + w); j++) if (M[j] && M[j].length === n) fondo.push(M[j][t]);
      const resto = Math.min(T[i][t], M[i][t]) - Math.max(0, mediana(fondo) || 0);
      rV[t] = s.rL[t] + (resto > pareteNormale ? resto : 0);
    }
    let vaso = 0; for (let t = 0; t < n; t++) vaso += 0.5 * rV[t] * rV[(t + 1) % n] * Math.sin(dth);
    const placca = Math.max(0, vaso - s.aree.lume), k = s.aree.placca > 0 ? placca / s.aree.placca : 0;
    const aree = { ...s.aree, vaso, placca }; for (const c of ['lap', 'fibroadiposa', 'fibrosa', 'calcio', 'lap45']) aree[c] = (s.aree[c] || 0) * k;
    // il calcio non è rumore né tessuto adiacente: resta tutto, la placca non scende sotto il calcio
    if (s.aree.calcio > aree.calcio) { aree.calcio = s.aree.calcio; aree.placca = Math.max(placca, aree.lap + aree.fibroadiposa + aree.fibrosa + aree.calcio); aree.vaso = aree.lume + aree.placca; }
    return { ...s, rV, aree, deqVaso: 2 * Math.sqrt(aree.vaso / Math.PI) };
  });
}

/** placca calcifica del tratto: focolai (sezioni di seguito, al più una vuota in mezzo) di almeno 1 mm³ con il picco
 * almeno 200 HU sopra il lume del tratto iniziale (20 mm). Il lume si schiarisce verso valle e accanto ci sono camere e
 * vene opacizzate: senza il confronto con il lume iniziale sembravano calcio anche nei pazienti sani */
export const PICCO_CALCIO = 200;
export function placcaCalcifica(sezioni, { passo = 1 } = {}) {
  const inizio = mediana(sezioni.slice(0, Math.round(20 / passo) + 1).filter(Boolean).map((x) => x.ic)), tutto = mediana(sezioni.filter(Boolean).map((x) => x.ic));
  const lume = Math.max(inizio || 0, tutto || 0), focolai = []; let f = null, vuote = 0;
  sezioni.forEach((x, i) => { if (x && x.aree.calcio > 0) { if (!f) { f = { da: i, a: i, volume: 0, picco: 0 }; focolai.push(f); } f.a = i; f.volume += x.aree.calcio * passo; f.picco = Math.max(f.picco, x.piccoCalcio || 0); vuote = 0; } else if (f && ++vuote > 1) { f = null; vuote = 0; } });
  const veri = focolai.filter((x) => x.volume >= 1 && x.picco >= lume + PICCO_CALCIO);
  return { presente: veri.length > 0, volume: veri.reduce((a, x) => a + x.volume, 0), picco: Math.max(0, ...veri.map((x) => x.picco)), focolai: veri, lume };
}

/**
 * Tratto analizzato: sezioni[i] (una ogni passo mm, null se non misurabile) come restituite da sezionePlacca.
 * lesione = indice della sezione con il lume minimo; rif = { p: [i0, i1], d: [i0, i1] } tratti di riferimento.
 */
export function analisiPlacca(sezioni, { passo = 1, lesione = null, rif = null, adiacente = true } = {}) {
  if (adiacente) sezioni = correggiTessutoAdiacente(sezioni, { passo });
  // biforcazioni: dove parte un ramo la sezione taglia anche il suo ostio (lume oltre 1,5 volte la mediana entro ±5 mm,
  // e le sezioni entro 1,5 mm). Come nello standard SCCT 2024 (Nieman K et al., JCCT 2024;18:429-443) la placca della
  // biforcazione si conta, ma lì non si prende il riferimento né la lesione, e si avvisa che la misura è incerta
  const k5b = Math.round(5 / passo), biforcazioni = [];
  sezioni.forEach((s, i) => { if (!s) return; const m = mediana(sezioni.slice(Math.max(0, i - k5b), i + k5b + 1).filter(Boolean).map((q) => q.aree.lume)); if (s.aree.lume > 1.5 * m) biforcazioni.push(i); });
  const kb = Math.max(1, Math.round(1.5 / passo)), suBif = (i) => biforcazioni.some((b) => Math.abs(b - i) <= kb);
  const ok = sezioni.map((s, i) => [s, i]).filter(([s]) => s);
  if (!ok.length) return null;
  const n = sezioni.length, usabile = (i) => !!sezioni[i] && !suBif(i);
  const vol = { lume: 0, vaso: 0, placca: 0, lap: 0, fibroadiposa: 0, fibrosa: 0, calcio: 0, lap45: 0 };
  for (const [s] of ok) for (const c in vol) vol[c] += (s.aree[c] || 0) * passo;
  const carico = (s) => s.aree.placca / Math.max(1e-6, s.aree.vaso);
  // placca come la definisce la SCCT (Leipsic J et al., JCCT 2014;8:342-358; ripresa in Nieman 2024): tessuto ≥ 1 mm²
  // dentro o accanto al lume, visto in almeno due piani: qui almeno 1 mm² in due sezioni di seguito, o calcio vero
  const conPlacca = (s) => !!s && (s.aree.placca >= AREA_MIN || s.aree.calcio >= CALCIO_MIN);
  const tratti2 = []; { let da = null; sezioni.forEach((s, i) => { if (conPlacca(s)) { if (da == null) da = i; } else { if (da != null && (i - da) * passo >= 2) tratti2.push([da, i - 1]); da = null; } }); if (da != null && (n - da) * passo >= 2) tratti2.push([da, n - 1]); }
  const presente = tratti2.length > 0;
  // sezione della lesione: quella indicata (lume minimo) o quella con il carico di placca massimo, fuori dalle biforcazioni
  let iL = lesione;
  const m0 = Math.round(n * 0.1), m1 = n - 1 - m0;
  if (iL == null || !usabile(iL)) { iL = null; let best = -1; for (const [s, i] of ok) { if (i < m0 || i > m1 || suBif(i)) continue; const b = carico(s); if (b > best) { best = b; iL = i; } } }
  if (iL == null) iL = ok[ok.length >> 1][1];
  // riferimento come nell'IVUS e nel consenso ASCI-PT (Koo HJ et al., Korean J Radiol 2024;25:331-342): la sezione più
  // normale (carico minimo) entro 10 mm prima e dopo la lesione, senza biforcazioni in mezzo; media dei due; se manca, il
  // tratto iniziale e finale (20%) come prima
  const k10 = Math.round(10 / passo), k2 = Math.round(2 / passo);
  // «più normale» = la metà delle sezioni con meno placca; se ne prende la mediana del diametro esterno, perché la
  // sola sezione con il carico minimo è di solito anche la più stretta e gonfierebbe l'indice di rimodellamento
  const piuNormale = (dir) => { const l = []; for (let j = iL + dir * (k2 + 1); Math.abs(j - iL) <= k10 && j >= 0 && j < n; j += dir) { if (suBif(j)) break; if (sezioni[j]) l.push(sezioni[j]); } if (!l.length) return null; l.sort((a, b) => carico(a) - carico(b)); return { deqVaso: mediana(l.slice(0, Math.ceil(l.length / 2)).map((s) => s.deqVaso)) }; };
  const sP = rif ? null : piuNormale(-1), sD = rif ? null : piuNormale(1);
  const kRif = Math.max(2, Math.round(n * 0.2)), rP = rif?.p || [1, kRif], rD = rif?.d || [n - 1 - kRif, n - 2];
  const tratto = ([a, b]) => sezioni.slice(Math.max(0, a), Math.min(n, b + 1)).filter((s, q) => s && usabile(Math.max(0, a) + q));
  const dP = sP ? sP.deqVaso : mediana(tratto(rP).map((s) => s.deqVaso)), dD = sD ? sD.deqVaso : mediana(tratto(rD).map((s) => s.deqVaso));
  const rifVicino = !!(sP || sD);
  // diametro esterno nella lesione (CAD-RADS 2.0: nel punto della placca): media della sezione e delle due accanto,
  // non il massimo entro ±2 mm, che con il rumore della TC gonfia l'indice di rimodellamento
  const vicine = sezioni.slice(Math.max(0, iL - 1), iL + 2).filter((s, q) => s && usabile(Math.max(0, iL - 1) + q));
  const dLes = vicine.length ? vicine.reduce((a, s) => a + s.deqVaso, 0) / vicine.length : NaN;
  const rifEst = [dP, dD].filter(Number.isFinite), dRif = rifEst.length ? rifEst.reduce((a, b) => a + b, 0) / rifEst.length : NaN;
  const ir = Number.isFinite(dRif) && dRif > 0 && Number.isFinite(dLes) ? dLes / dRif : null;
  const sL = sezioni[iL], caricoLesione = sL ? carico(sL) : null;
  // CAD-RADS 2.0: HRP se una placca mostra almeno due caratteristiche; qui la placca della lesione (±5 mm), se c'è
  const k5 = Math.round(5 / passo), vicino = (i) => Math.abs(i - iL) <= k5;
  const placcaVera = tratti2.some(([a, b]) => a <= iL + k5 && b >= iL - k5);
  // bassa attenuazione < 30 HU: almeno 1 mm³ nella lesione (sotto si confonde con il rumore e il volume parziale)
  const lapLes = sezioni.reduce((a, s, i) => a + (s && vicino(i) ? s.aree.lap * passo : 0), 0);
  const lap = placcaVera && lapLes >= 1;
  // calcificazione puntiforme: calcio presente in un tratto lungo ≤ 3 mm e con arco < 90° in ogni sezione
  const tratti = []; let cur = null;
  sezioni.forEach((s, i) => { const c = s && s.aree.calcio >= CALCIO_MIN; if (c) { if (!cur) { cur = { da: i, a: i, arco: 0 }; tratti.push(cur); } cur.a = i; cur.arco = Math.max(cur.arco, s.arcoCalcio); } else cur = null; });
  const puntiforme = placcaVera && tratti.some((x) => (x.a - x.da + 1) * passo <= 3 && x.arco < 90 && vicino(x.da) && vicino(x.a));
  // rimodellamento positivo: indice > 1,1 (CAD-RADS 2.0, maggiore stretto)
  const rimodellamento = placcaVera && ir != null && ir > 1.1;
  const caratteristiche = [rimodellamento && 'rimodellamento positivo', lap && 'bassa attenuazione', puntiforme && 'calcificazione puntiforme'].filter(Boolean);
  const icM = mediana(ok.map(([s]) => s.ic)), avvertenze = [];
  if (icM > 500) avvertenze.push(`Lume molto opacizzato (${Math.round(icM)} HU): la densità della placca sale con quella del lume, quindi con le soglie fisse la componente a bassa attenuazione può essere sottostimata.`);
  else if (icM < 250) avvertenze.push(`Lume poco opacizzato (${Math.round(icM)} HU): bordo del lume e composizione della placca meno affidabili.`);
  if (sL && sL.aree.calcio >= CALCIO_MIN) avvertenze.push('Calcio nella lesione: l\'effetto blooming allarga il calcio e può far sovrastimare la stenosi; confrontare con le finestre larghe (L 300-400, W 1500).');
  const nBif = biforcazioni.filter((b, q) => q === 0 || b - biforcazioni[q - 1] > kb).length;
  if (nBif) avvertenze.push(`${nBif === 1 ? 'Una biforcazione' : nBif + ' biforcazioni'} nel tratto: la placca all'ostio del ramo è contata ma è meno affidabile, e lì non si prende il riferimento.`);
  if (!rifVicino && !rif) avvertenze.push('Nessuna sezione di riferimento entro 10 mm dalla lesione: riferimento dal tratto iniziale e finale.');
  if (!presente) avvertenze.push('Nessuna placca secondo la definizione SCCT (almeno 1 mm² in due sezioni di seguito): i pochi mm³ misurati sono al limite della risoluzione della TC.');
  return {
    calcifica: placcaCalcifica(sezioni, { passo }),
    presente, avvertenze, luminale: icM,
    volumi: vol, caricoTotale: vol.placca / Math.max(1e-6, vol.vaso), caricoLesione, lesione: iL, indiceRimodellamento: ir,
    riferimentoEsterno: { prossimale: dP, distale: dD, vicino: rifVicino }, rimodellamento, lap, lapLesione: lapLes, puntiforme, placcaVera, tratticalcio: tratti.length,
    caratteristiche, hrp: caratteristiche.length >= 2, biforcazioni,
    composizione: vol.placca > 0 ? { lap: vol.lap / vol.placca, fibroadiposa: vol.fibroadiposa / vol.placca, fibrosa: vol.fibrosa / vol.placca, calcio: vol.calcio / vol.placca } : null,
  };
}

// ---- CAD-RADS 2.0
export const VASI = { TC: 'tronco comune', IVA: 'discendente anteriore', CX: 'circonflessa', CDX: 'coronaria destra', ALTRO: 'altro ramo' };
export const gradoStenosi = (s) => (s == null ? null : s >= 100 ? 5 : s >= 70 ? 4 : s >= 50 ? 3 : s >= 25 ? 2 : s >= 1 ? 1 : 0);
export function caricoDaCAC(cac) { return cac == null ? null : cac <= 0 ? 0 : cac <= 100 ? 1 : cac <= 300 ? 2 : cac < 1000 ? 3 : 4; }

/**
 * vasi: [{ vaso: 'TC'|'IVA'|'CX'|'CDX'|'ALTRO', stenosi: % in diametro, placca: true/false, hrp: bool }]
 * opzioni: cac (Agatston) per il carico P; nonDiagnostico, stent, bypass, ischemia: modificatori N, S, G, I.
 */
export function cadrads(vasi, { cac = null, nonDiagnostico = false, stent = false, bypass = false, ischemia = null } = {}) {
  const l = vasi.filter((v) => Number.isFinite(v.stenosi));
  if (!l.length) return null;
  const max = Math.max(...l.map((v) => v.stenosi)), placca = l.some((v) => v.placca || v.stenosi > 0) || (cac ?? 0) > 0;
  let cat = max >= 100 ? '5' : max >= 70 ? '4A' : max >= 50 ? '3' : max >= 25 ? '2' : max >= 1 || placca ? '1' : '0';
  const tc = l.find((v) => v.vaso === 'TC'), tre = new Set(l.filter((v) => v.stenosi >= 70 && ['IVA', 'CX', 'CDX'].includes(v.vaso)).map((v) => v.vaso));
  if (cat !== '5' && ((tc && tc.stenosi >= 50) || tre.size === 3)) cat = '4B';
  const P = cat === '0' ? 0 : caricoDaCAC(cac);
  const mod = [];
  if (nonDiagnostico) mod.push('N');
  if (l.some((v) => v.hrp)) mod.push('HRP');
  if (ischemia === true) mod.push('I+'); else if (ischemia === false) mod.push('I-');
  if (stent) mod.push('S');
  if (bypass) mod.push('G');
  const sigla = ['CAD-RADS ' + cat, P != null && cat !== '0' ? 'P' + P : null, ...mod].filter(Boolean).join('/');
  const descrizione = { 0: 'nessuna placca né stenosi (0%)', 1: 'stenosi minima (1-24%) o placca senza stenosi', 2: 'stenosi lieve (25-49%)', 3: 'stenosi moderata (50-69%)',
    '4A': 'stenosi severa (70-99%) in uno o due vasi', '4B': 'tronco comune ≥ 50% o malattia dei tre vasi ≥ 70%', 5: 'occlusione totale (100%)' }[cat];
  const gestione = { 0: 'nessun ulteriore accertamento; considerare cause non aterosclerotiche del dolore',
    1: 'terapia preventiva e controllo dei fattori di rischio', 2: 'terapia preventiva e controllo dei fattori di rischio',
    3: 'considerare test funzionale; terapia preventiva e antianginosa',
    '4A': 'considerare coronarografia o valutazione funzionale (FFR-CT, perfusione)', '4B': 'coronarografia raccomandata',
    5: 'coronarografia e/o valutazione della vitalità' }[cat];
  return { categoria: cat, P, modificatori: mod, sigla, descrizione, gestione, stenosiMassima: max, cacUsato: cac != null,
    nota: P == null && cat !== '0' ? 'Carico di placca P non calcolato: serve il calcio coronarico (strumento CAC sulla TC senza mezzo di contrasto) o la stima visiva del radiologo.' : '' };
}

// ---- scheda della placca e testo per il referto (spostati da app.js il 23/12 per il peso della pagina)
const virgola = (x, d) => x.toFixed(d).replace('.', ',');
// 26/12: solo ciò che la prova sui pazienti ha confermato (placca calcifica); placca non calcifica e segni di alto
// rischio li spunta chi legge, dopo averli cercati nella CPR
export function htmlPlacca(p) {
  const c = p.calcifica, mm3 = (x) => virgola(x, x < 10 ? 1 : 0);
  const vasi = Object.entries(VASI).map(([k, n]) => `<option value="${k}">${n}</option>`).join('');
  const avv = [p.luminale < 250 && `Lume poco opacizzato (${Math.round(p.luminale)} HU): misure meno affidabili.`, c.presente && 'Il calcio sembra più grande di quello che è e può far sembrare la stenosi più grave: guarda con una finestra larga (L 400, W 1500).'].filter(Boolean);
  return `<div class="coro-placca"><b>Placca calcifica</b> <a class="small" href="/riferimenti.html#coronarie" target="_blank" rel="noopener" title="Metodi e articoli di riferimento">📚</a>
    <span class="small">${c.presente ? `${c.focolai.length === 1 ? 'un focolaio' : `${c.focolai.length} focolai`}, ${mm3(c.volume)} mm³, picco ${Math.round(c.picco)} HU` : 'non riconosciuta nel tratto'}</span>
    <p class="small muted">Le calcificazioni piccole possono sfuggire. Il computer non sa riconoscere la placca non calcifica: cercala tu nella CPR e nelle sezioni, poi spunta ciò che vedi.</p>${avv.map((x) => `<p class="small muted">⚠ ${x}</p>`).join('')}
    <label class="small"><input type="checkbox" id="coro-nc"> Vedo placca non calcifica</label><br>
    <label class="small"><input type="checkbox" id="coro-hrp"> Vedo almeno due segni di alto rischio (rimodellamento positivo, bassa attenuazione, calcio puntiforme, segno dell'anello)</label>
    <div class="riga"><select id="coro-vaso" class="compatto" title="Vaso analizzato">${vasi}</select><button type="button" class="ghost piccolo" id="coro-salva" title="Aggiunge la stenosi e la placca di questo vaso al CAD-RADS dell'esame">Aggiungi al CAD-RADS</button></div></div>
    <div id="coro-cadrads" class="coro-cadrads"></div>`;
}
// 26/12: nei vasi sani della prova lo strumento ha letto fino al 33% (rumore, assottigliamento naturale): sotto il 35%, senza
// placca vista, non è una stenosi
export const LIMITE_STENOSI = 35;
export const stenosiCadrads = (st, conPlacca) => (st == null ? 0 : st < LIMITE_STENOSI && !conPlacca ? 0 : st);
export function notaStenosi(r) {
  const n = [];
  if (r.incerta) n.push('Da controllare a vista: nel punto segnato il vaso perde contrasto. Può essere una stenosi vera oppure la linea uscita dal vaso. Guarda la CPR e la sezione.');
  if (r.placca && r.stenosi > 0 && r.stenosi < LIMITE_STENOSI) n.push(`Sotto il ${LIMITE_STENOSI}% può essere solo l'errore dello strumento: conta se lì vedi una placca.`);
  return n.map((x) => `<p class="small avviso">⚠ ${x}</p>`).join('') + (r.incerta && r.placca ? '<label class="small"><input type="checkbox" id="coro-ok"> Ho controllato: la stenosi è vera</label>' : '');
}
export function testoPlacca(p, { nonCalcifica = false, hrp = false } = {}) {
  const c = p.calcifica;
  return `Placca calcifica: ${c.presente ? `${virgola(c.volume, 0)} mm³, picco ${Math.round(c.picco)} HU` : 'non riconosciuta dal programma'}.${nonCalcifica ? ' Placca non calcifica presente (lettura visiva).' : ''}${hrp ? ' Segni di placca ad alto rischio (lettura visiva).' : ''}`;
}
