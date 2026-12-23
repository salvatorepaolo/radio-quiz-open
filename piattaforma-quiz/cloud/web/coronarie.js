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
//  3. Composizione con le soglie fisse più usate (ACC 2024, «Quantitative coronary plaque analysis by CCTA»;
//     SCCT 2021 consensus sulla quantificazione della placca): bassa attenuazione −30…30 HU (sotto 30 HU,
//     LAP), fibro-adiposa 31…130, fibrosa 131…350, calcifica oltre 350 HU.
//  4. Caratteristiche di placca ad alto rischio (CAD-RADS 2.0, Cury RC et al., JCCT 2022;16:536-557):
//     rimodellamento positivo con indice ≥ 1,1 (diametro esterno nella lesione / media dei diametri esterni di
//     riferimento prossimale e distale), placca a bassa attenuazione (< 30 HU), calcificazione puntiforme (≤ 3 mm).
//     HRP se ci sono almeno due caratteristiche. Il segno dell'anello (napkin ring) resta alla lettura del radiologo.
//  5. CAD-RADS 2.0: categoria dalla stenosi più grave per paziente (0, 1-24, 25-49, 50-69, 70-99, 100%); 4B se tronco
//     comune ≥ 50% o tre vasi ≥ 70%; carico di placca P1-P4 dal calcio coronarico (1-100, 101-300, 301-999, > 1000).

export const SOGLIE = { grasso: -30, lap: [-30, 30], fibroadiposa: [31, 130], fibrosa: [131, 350], calcio: 350 };
export const NOMI_COMPONENTI = { lap: 'bassa attenuazione (< 30 HU)', fibroadiposa: 'fibro-adiposa (31-130 HU)', fibrosa: 'fibrosa (131-350 HU)', calcio: 'calcifica (> 350 HU)' };

const mediana = (a) => { const b = a.filter(Number.isFinite).sort((x, y) => x - y); return b.length ? b[b.length >> 1] : NaN; };

/**
 * Una sezione: profili[t] = valori in HU dal centro verso l'esterno lungo il raggio t (passo ds mm), rLume[t] = raggio
 * del lume (FWHM). ic = densità del lume al centro, sd = deviazione standard del lume (rumore).
 * Restituisce raggi corretti e aree (mm²) di lume, vaso, placca e componenti.
 */
export const PARETE_NORMALE = 1.0, MARGINE_VP = 0.5;
export function sezionePlacca(profili, ds, rLume, { ic, sd = 20, spessoreMax = 5, pareteNormale = PARETE_NORMALE, margine = MARGINE_VP } = {}) {
  const n = profili.length, dth = 2 * Math.PI / n, sogliaCalcioLume = Math.max(SOGLIE.calcio, ic + 3 * sd);
  const rL = [], rV = [], aree = { lume: 0, vaso: 0, placca: 0, lap: 0, fibroadiposa: 0, fibrosa: 0, calcio: 0 };
  const calcioRaggi = [];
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
    for (let k = Math.ceil(r / ds); k * ds < rv; k++) if (v[k] != null && v[k] > SOGLIE.calcio) { conCalcio = true; break; }
    if (!conCalcio && rv - r <= pareteNormale) rv = r;
    rL.push(r); rV.push(rv);
    // composizione: anello tra lume e parete esterna, area di ogni campione = d·dθ·ds; senza i margini di volume
    // parziale (tranne il calcio, sempre placca)
    let calc = false;
    for (let k = Math.ceil(r / ds); k * ds < rv; k++) {
      const x = v[k]; if (x == null) break;
      const a = k * ds * dth * ds, bordo = k * ds < r + margine || k * ds > rv - margine;
      if (x > SOGLIE.calcio) { aree.calcio += a; calc = true; }
      else if (bordo) continue;
      else if (x > SOGLIE.fibroadiposa[1]) aree.fibrosa += a;
      else if (x > SOGLIE.lap[1]) aree.fibroadiposa += a;
      else aree.lap += a;
    }
    calcioRaggi.push(calc);
  }
  for (let t = 0; t < n; t++) { const u = (t + 1) % n; aree.lume += 0.5 * rL[t] * rL[u] * Math.sin(dth); aree.vaso += 0.5 * rV[t] * rV[u] * Math.sin(dth); }
  aree.placca = Math.max(0, aree.vaso - aree.lume);
  // la somma dei componenti campionati e l'area della placca differiscono di poco (discretizzazione): si riportano in proporzione
  const somma = aree.lap + aree.fibroadiposa + aree.fibrosa + aree.calcio;
  if (somma > 0) { const k = aree.placca / somma; for (const c of ['lap', 'fibroadiposa', 'fibrosa', 'calcio']) aree[c] *= k; }
  // arco della calcificazione (gradi) nella sezione
  const arcoCalcio = calcioRaggi.filter(Boolean).length * 360 / n;
  return { rL, rV, aree, arcoCalcio, deqVaso: 2 * Math.sqrt(aree.vaso / Math.PI), deqLume: 2 * Math.sqrt(aree.lume / Math.PI) };
}

/**
 * Tratto analizzato: sezioni[i] (una ogni passo mm, null se non misurabile) come restituite da sezionePlacca.
 * lesione = indice della sezione con il lume minimo; rif = { p: [i0, i1], d: [i0, i1] } tratti di riferimento.
 */
export function analisiPlacca(sezioni, { passo = 1, lesione = null, rif = null } = {}) {
  const ok = sezioni.map((s, i) => [s, i]).filter(([s]) => s);
  if (!ok.length) return null;
  const vol = { lume: 0, vaso: 0, placca: 0, lap: 0, fibroadiposa: 0, fibrosa: 0, calcio: 0 };
  for (const [s] of ok) for (const c in vol) vol[c] += s.aree[c] * passo;
  const n = sezioni.length, kRif = Math.max(2, Math.round(n * 0.2));
  const rP = rif?.p || [1, kRif], rD = rif?.d || [n - 1 - kRif, n - 2];
  const tratto = ([a, b]) => sezioni.slice(Math.max(0, a), Math.min(n, b + 1)).filter(Boolean);
  const dP = mediana(tratto(rP).map((s) => s.deqVaso)), dD = mediana(tratto(rD).map((s) => s.deqVaso));
  // sezione della lesione: quella indicata (lume minimo) o quella con il carico di placca massimo
  let iL = lesione;
  if (iL == null || !sezioni[iL]) { let best = -1; for (const [s, i] of ok) { const b = s.aree.placca / Math.max(1e-6, s.aree.vaso); if (b > best) { best = b; iL = i; } } }
  // diametro esterno nella lesione: il più grande entro ±2 mm (la placca più spessa può stare accanto al lume minimo)
  const vicine = sezioni.slice(Math.max(0, iL - Math.round(2 / passo)), iL + Math.round(2 / passo) + 1).filter(Boolean);
  const dLes = Math.max(...vicine.map((s) => s.deqVaso));
  const rifEst = [dP, dD].filter(Number.isFinite), dRif = rifEst.length ? rifEst.reduce((a, b) => a + b, 0) / rifEst.length : NaN;
  const ir = Number.isFinite(dRif) && dRif > 0 ? dLes / dRif : null;
  const sL = sezioni[iL], caricoLesione = sL ? sL.aree.placca / Math.max(1e-6, sL.aree.vaso) : null;
  // bassa attenuazione: almeno 1 mm³ nel tratto (sotto si confonde con il rumore e l'effetto di volume parziale)
  const lap = vol.lap >= 1;
  // calcificazione puntiforme: calcio presente in un tratto lungo ≤ 3 mm e con arco < 90° in ogni sezione
  const tratti = []; let cur = null;
  sezioni.forEach((s, i) => { const c = s && s.aree.calcio > 0.05; if (c) { if (!cur) { cur = { da: i, a: i, arco: 0 }; tratti.push(cur); } cur.a = i; cur.arco = Math.max(cur.arco, s.arcoCalcio); } else cur = null; });
  const puntiforme = tratti.some((x) => (x.a - x.da + 1) * passo <= 3 && x.arco < 90);
  const rimodellamento = ir != null && ir >= 1.1;
  const caratteristiche = [rimodellamento && 'rimodellamento positivo', lap && 'bassa attenuazione', puntiforme && 'calcificazione puntiforme'].filter(Boolean);
  return {
    volumi: vol, caricoTotale: vol.placca / Math.max(1e-6, vol.vaso), caricoLesione, lesione: iL, indiceRimodellamento: ir,
    riferimentoEsterno: { prossimale: dP, distale: dD }, rimodellamento, lap, puntiforme, tratticalcio: tratti.length,
    caratteristiche, hrp: caratteristiche.length >= 2,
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
