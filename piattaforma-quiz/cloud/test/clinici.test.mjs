// Strumenti clinici del 5/12/2026 (clinici-calcoli.js) su dati sintetici: costole srotolate, perfusione TC,
// curve intensità-tempo, anca, dismetria, percorso dell'endoscopia virtuale.
import test from 'node:test'; import assert from 'node:assert/strict';
import * as C from '../web/clinici-calcoli.js';
let seme = 11; const rnd = () => { seme = (seme * 16807) % 2147483647; return seme / 2147483647; };
const gauss = () => Math.sqrt(-2 * Math.log(rnd() + 1e-12)) * Math.cos(2 * Math.PI * rnd());

// ---------------------------------------------------------------- torace sintetico
// corpo ellittico, due polmoni, colonna dietro, 10 costole ad anello appena fuori dalla pleura (in alto dietro, più
// in basso davanti, come le vere), una frattura di 4 mm sulla 5ª costola a destra, una scapola a sinistra dietro,
// 2 cm fuori dalle costole. Coordinate LPS: x verso sinistra, y verso dietro.
function torace() {
  const W = 200, H = 200, N = 110, sp = [1.5, 1.5, 2.5], dati = new Int16Array(W * H * N);
  const origine = [-150, -150, 0], assi = [[1, 0, 0], [0, 1, 0], [0, 0, 1]];
  const costole = [];
  for (let k = 0; k < N; k++) {
    const z = k * sp[2];
    for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
      const x = origine[0] + i * sp[0], y = origine[1] + j * sp[1], q = k * W * H + j * W + i;
      let v = -1000;
      const e = (x / 135) ** 2 + (y / 105) ** 2;
      if (e < 1) v = 40;
      const pol = (cx) => ((x - cx) / 55) ** 2 + ((y + 5) / 75) ** 2 < 1;
      if (z > 30 && z < 250 && (pol(-62) || pol(62))) v = -850;
      if (Math.hypot(x, y - 70) < 16) v = 400;                       // colonna
      // costole: ellisse a 120×92 mm (fuori dalla pleura), spessore radiale 9 mm, 7 mm in altezza
      const r = Math.hypot(x / 1.0, y * 120 / 92), fi = Math.atan2(-x, -y);   // 0 avanti, π/2 destra (x < 0)
      const rr = Math.hypot(x, y);
      for (let c = 0; c < 10; c++) {
        const zc = 60 + c * 18 + 14 * Math.cos(fi / 1);                // più in alto dietro (fi = ±π → cos = −1… usiamo cos(fi))
        if (Math.abs(r - 120) < 4.5 && Math.abs(z - zc) < 3.5 && Math.abs(Math.cos(fi)) < 0.97) {
          const frattura = c === 4 && Math.abs(fi - Math.PI / 2) < 4 / rr;
          if (!frattura) v = 600;
        }
      }
      // scapola sinistra dietro: placca a raggio 140, fuori dalle costole
      if (x > 40 && x < 100 && y > 40 && Math.abs(Math.hypot(x, y * 120 / 92) - 141) < 3 && z > 120 && z < 220 && e < 1.2) v = 500;
      dati[q] = v;
    }
  }
  return { W, H, N, dati, assi, sp, origine, costole };
}
test('costole srotolate: costole continue, frattura visibile, scapola fuori, ritorno al punto 3D', async () => {
  const vol = torace(), r = await C.costoleSrotolate(vol, { colonne: 720 });
  assert.ok(r.rows > 60 && r.cols === 720, `${r.rows}×${r.cols}`);
  // colonna della frattura (destra, fi = π/2) e una colonna di controllo (sinistra, 3π/2)
  const colDi = (fi) => Math.round((fi / (2 * Math.PI)) * r.cols - 0.5);
  const quinta = (fi) => { const z = 60 + 4 * 18 + 14 * Math.cos(fi); return r.strati.findIndex((k) => Math.abs(k * 2.5 - z) < 1.3); };
  const massimoVicino = (fi) => { const c = colDi(fi), y = quinta(fi); let m = -2000; for (let dy = -2; dy <= 2; dy++) m = Math.max(m, r.pix[(y + dy) * r.cols + c]); return m; };
  assert.ok(massimoVicino(3 * Math.PI / 2) > 400, `costola sana: ${massimoVicino(3 * Math.PI / 2)}`);
  assert.ok(massimoVicino(Math.PI / 2) < 200, `frattura: ${massimoVicino(Math.PI / 2)}`);
  assert.ok(massimoVicino(Math.PI / 2 + 0.08) > 400, 'costola subito accanto alla frattura');
  // scapola: dietro a sinistra (fi ≈ 4) la superficie resta sulle costole, non a 141 mm
  const c = colDi(4.0); const rs = [...Array(r.rows).keys()].map((y) => r.superficie[y * r.cols + c]);
  const mediaR = rs.reduce((a, b) => a + b, 0) / rs.length;
  assert.ok(mediaR < 128, `raggio della superficie dietro a sinistra ${mediaR.toFixed(1)} mm`);
  // ritorno al 3D: un pixel della costola sana porta sulla costola (raggio ellittico 120 ± 5)
  const yS = quinta(3 * Math.PI / 2), q = r.punto(colDi(3 * Math.PI / 2), yS);
  const re = Math.hypot(q[0], q[1] * 120 / 92);
  assert.ok(Math.abs(re - 120) < 6, `punto 3D a raggio ${re.toFixed(1)}`);
  const ind = r.pixel(q); assert.ok(Math.abs(ind.x - colDi(3 * Math.PI / 2)) < 3 && Math.abs(ind.y - yS) < 2, JSON.stringify(ind));
  assert.ok(r.spCol > 0.6 && r.spCol < 1.5, `mm per colonna ${r.spCol}`);
});

// ---------------------------------------------------------------- perfusione sintetica
function gamma(t, t0, A, a = 3, b = 1.5) { return t <= t0 ? 0 : A * ((t - t0) ** a) * Math.exp(-(t - t0) / b); }
function fantoccioPerfusione(rumore = 3) {
  const W = 48, H = 48, T = 45, dts = 1.5, tempi = Array.from({ length: T }, (_, i) => i * dts), kH = 0.55 / 0.75, rho = 1.04;
  const aifVero = (t) => gamma(t, 8, 300 / (27 * Math.exp(-3)) / 1.5 ** 3 * 1);   // picco circa 300 HU
  const fine = 0.1, tt = Array.from({ length: Math.round(tempi[T - 1] / fine) + 1 }, (_, i) => i * fine), aifF = tt.map(aifVero);
  const tessuto = (cbf, mtt, ritardo) => {   // c = CBF·ρ/(6000·kH) · (AIF ⊗ R), R = exp(−(t−ritardo)/mtt) per t ≥ ritardo
    const k = cbf * rho / (6000 * kH), out = new Float64Array(tt.length);
    for (let i = 0; i < tt.length; i++) { let s = 0; for (let j = 0; j <= i; j++) { const u = tt[i] - tt[j]; if (u >= ritardo) s += aifF[j] * Math.exp(-(u - ritardo) / mtt); } out[i] = s * fine * k; }
    return (t) => out[Math.round(t / fine)];
  };
  const reg = { sano: tessuto(55, 4, 0), penombra: tessuto(30, 8, 8), core: tessuto(8, 8, 8),
    vena: (t) => gamma(t, 13, 300 / (27 * Math.exp(-3)) / 2.2 ** 3 * 0.75, 3, 2.2) };
  const zona = (x, y) => (x >= 4 && x < 8 && y >= 4 && y < 8 ? 'arteria' : x >= 40 && x < 44 && y >= 40 && y < 44 ? 'vena' : x < 24 ? 'sano' : y < 24 ? 'penombra' : 'core');
  const strati = [0, 1, 2].map(() => ({ tempi, frames: tempi.map((t) => { const f = new Float32Array(W * H);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const z = zona(x, y), b = z === 'arteria' || z === 'vena' ? 40 : 32;
      f[y * W + x] = b + (z === 'arteria' ? aifVero(t) : reg[z](t)) + rumore * gauss(); }
    return f; }) }));
  return { strati, W, H, zona };
}
test('perfusione TC: AIF e VOF automatiche, CBV, CBF, Tmax, core e penombra', async () => {
  const F = fantoccioPerfusione(), r = await C.perfusione(F.strati, F.W, F.H, { riduzione: 1, sp: [2, 2], spessore: 5 });
  // l'AIF deve venire dall'arteria, la VOF dalla vena
  assert.ok(r.aifVoxel.every((v) => F.zona(v.q % 48, Math.floor(v.q / 48)) === 'arteria'), 'AIF fuori dall\'arteria');
  assert.ok(r.vofVoxel.some((v) => F.zona(v.q % 48, Math.floor(v.q / 48)) === 'vena'), 'VOF senza la vena');
  const media = (m, z, chiave) => { let s = 0, n = 0; for (let y = 0; y < 48; y++) for (let x = 0; x < 48; x++) if (F.zona(x, y) === z && x % 23 > 1 && y % 23 > 1 && !(x >= 38 && x < 46 && y >= 38 && y < 46)) { s += r.mappe[1][chiave][y * 48 + x]; n++; } return s / n; };
  const cbvS = media(0, 'sano', 'cbv'), cbvP = media(0, 'penombra', 'cbv'), cbvC = media(0, 'core', 'cbv');
  assert.ok(Math.abs(cbvS - 55 * 4 / 60) / (55 * 4 / 60) < 0.15, `CBV sano ${cbvS.toFixed(2)} atteso 3,67`);
  assert.ok(Math.abs(cbvP - 4) / 4 < 0.15, `CBV penombra ${cbvP.toFixed(2)} atteso 4`);
  assert.ok(Math.abs(cbvC - 8 * 8 / 60) / (8 * 8 / 60) < 0.25, `CBV core ${cbvC.toFixed(2)} atteso 1,07`);
  const cbfS = media(0, 'sano', 'cbf'), cbfP = media(0, 'penombra', 'cbf'), cbfC = media(0, 'core', 'cbf');
  assert.ok(cbfS > 22 && cbfS < 60, `CBF sano ${cbfS.toFixed(1)} (vero 50 con l'AIF riscalata: la regolarizzazione sottostima i flussi alti)`);
  assert.ok(cbfP / cbfS > 0.45 && cbfP / cbfS < 0.85, `rapporto CBF penombra/sano ${(cbfP / cbfS).toFixed(2)}`);
  assert.ok(cbfC / cbfS < 0.35, `rapporto CBF core/sano ${(cbfC / cbfS).toFixed(2)}`);
  const tmS = media(0, 'sano', 'tmax'), tmP = media(0, 'penombra', 'tmax');
  assert.ok(tmS < 2.5, `Tmax sano ${tmS}`); assert.ok(tmP > 6.3 && tmP < 9.5, `Tmax penombra ${tmP}`);
  // volumi: core ≈ quarto in basso a destra, ipoperfusione ≈ metà destra
  const v = r.volumi, pix = 2 * 2 * 5 / 1000;
  assert.ok(Math.abs(v.core - 3 * 24 * 24 * pix) / (3 * 24 * 24 * pix) < 0.3, `core ${v.core.toFixed(1)} mL`);
  assert.ok(Math.abs(v.ipoperfusione - 3 * 24 * 48 * pix) / (3 * 24 * 48 * pix) < 0.25, `ipoperfusione ${v.ipoperfusione.toFixed(1)} mL`);
  assert.ok(v.rapporto > 1.5 && v.rapporto < 2.8, `mismatch ${v.rapporto.toFixed(2)}`);
});
test('perfusione TC con più rumore (6 HU per pixel): core e ipoperfusione tengono', async () => {
  const F = fantoccioPerfusione(6), r = await C.perfusione(F.strati, F.W, F.H, { riduzione: 1, sp: [2, 2], spessore: 5 }), pix = 2 * 2 * 5 / 1000;
  assert.ok(Math.abs(r.volumi.core - 3 * 24 * 24 * pix) / (3 * 24 * 24 * pix) < 0.35, `core ${r.volumi.core.toFixed(1)} mL`);
  assert.ok(Math.abs(r.volumi.ipoperfusione - 3 * 24 * 48 * pix) / (3 * 24 * 48 * pix) < 0.25, `ipoperfusione ${r.volumi.ipoperfusione.toFixed(1)} mL`);
});

test('perfusione TC su un encefalo sintetico (sostanza grigia e bianca, arterie piccole, rumore 12 HU): volumi di core e Tmax > 6 s', async () => {
  seme = 3;
  const N = 256, T = 40, DT = 1.5, SP = 0.9, rumore = 12;
const fine = 0.1, tmax = (T - 1) * DT, tt = Array.from({ length: Math.round(tmax / fine) + 1 }, (_, i) => i * fine);
const gamma = (x, t0, A, a = 3, b = 1.5) => (x > t0 ? A * (x - t0) ** a * Math.exp(-(x - t0) / b) : 0);
const aifF = tt.map((x) => gamma(x, 8, 300 / (27 * Math.exp(-3)) / 1.5 ** 3)), kH = 0.55 / 0.75, rho = 1.04;
const tess = (cbf, mtt, rit) => { const k = cbf * rho / (6000 * kH), o = new Float64Array(tt.length);
  for (let i = 0; i < tt.length; i++) { let s = 0; for (let j = 0; j <= i; j++) { const u = tt[i] - tt[j]; if (u >= rit) s += aifF[j] * Math.exp(-(u - rit) / mtt); } o[i] = s * fine * k; } return o; };
const cu = { sano: tess(55, 4, 0), bianca: tess(22, 4.5, 0), pen: tess(25, 8, 8), core: tess(8, 8, 8), vena: tt.map((x) => gamma(x, 13, 300 / (27 * Math.exp(-3)) / 2.2 ** 3 * 0.75, 3, 2.2)), arteria: aifF };
const cx = 128, cy = 128, zona = new Array(N * N);
for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
  const t = ((x - cx) / 100) ** 2 + ((y - cy) / 120) ** 2; let z = 'aria';
  if (t < 1 && t > 0.85) z = 'osso'; else if (t <= 0.85) {
    z = 'sano'; if (((x - cx) / 60) ** 2 + ((y - cy) / 80) ** 2 < 1) z = 'bianca';
    if (((x - cx) / 14) ** 2 + ((y - cy + 5) / 40) ** 2 < 1) z = 'ventr';
    if (x > cx + 6 && ((x - cx - 50) / 38) ** 2 + ((y - cy + 10) / 55) ** 2 < 1) z = 'pen';
    if (x > cx + 6 && ((x - cx - 55) / 18) ** 2 + ((y - cy + 10) / 25) ** 2 < 1) z = 'core';
    for (const [ax, ay] of [[cx - 30, cy - 20], [cx + 30, cy - 20], [cx - 8, cy - 70], [cx + 8, cy - 70]]) if ((x - ax) ** 2 + (y - ay) ** 2 <= 4) z = 'arteria';
    if ((x - cx) ** 2 + (y - cy - 112) ** 2 <= 9) z = 'vena';
  }
  zona[y * N + x] = z;
}
const base = { sano: 32, bianca: 26, ventr: 6, pen: 32, core: 32, arteria: 40, vena: 40, osso: 900, aria: -1000 };
const strati = [0, 1, 2, 3].map(() => ({ tempi: Array.from({ length: T }, (_, i) => i * DT), frames: Array.from({ length: T }, (_, i) => { const f = new Float32Array(N * N), id = Math.round(i * DT / fine);
  for (let q = 0; q < N * N; q++) { const z = zona[q]; f[q] = base[z] + (cu[z] ? cu[z][id] : 0) + (z === 'aria' ? 0 : rumore * gauss()); } return f; }) }));
  const r = await C.perfusione(strati, N, N, { sp: [SP, SP], spessore: 5, riduzione: 2 });
  const core = Math.PI * 18 * 25 * SP * SP / 100 * 2, pen = Math.PI * 38 * 55 * SP * SP / 100 * 2;   // mL (4 strati da 5 mm)
  assert.ok(Math.abs(r.volumi.core - core) / core < 0.35, `core ${r.volumi.core.toFixed(1)} mL, atteso ${core.toFixed(1)}`);
  assert.ok(Math.abs(r.volumi.ipoperfusione - pen) / pen < 0.25, `Tmax > 6 s ${r.volumi.ipoperfusione.toFixed(1)} mL, atteso ${pen.toFixed(1)}`);
  assert.ok(r.cbfSano > 25 && r.cbfSano < 60, `CBF sano ${r.cbfSano.toFixed(1)}`);
});
test('deconvoluzione: insensibile al ritardo, Tmax uguale al ritardo', () => {
  const dt = 1, L = 60, aif = Array.from({ length: L }, (_, i) => gamma(i, 5, 200 / (27 * Math.exp(-3)) / 3.375));
  const dec = C.deconvolutore(aif, dt, 0.1);
  for (const rit of [0, 3, 6, 9]) {
    const c = Array.from({ length: L }, (_, i) => { let s = 0; for (let j = 0; j <= i; j++) { const u = i - j; if (u >= rit) s += aif[j] * Math.exp(-(u - rit) / 4); } return s * 0.01; });
    const d = dec(c); assert.ok(Math.abs(d.tmax - rit) <= 1, `ritardo ${rit} → Tmax ${d.tmax}`);
  }
});

// ---------------------------------------------------------------- curve
test('dinamica RM: tipo III rapido, tipo I lento; surrene; fegato rispetto al parenchima', () => {
  const t = [0, 60, 120, 180, 240, 300, 360], III = [100, 220, 240, 230, 215, 205, 200], I = [100, 120, 135, 150, 165, 175, 185];
  const a = C.analizzaDinamica(t, III), b = C.analizzaDinamica(t, I);
  assert.equal(a.tipo, 'III'); assert.equal(a.velocita, 'rapida'); assert.equal(a.ttp, 120);
  assert.equal(b.tipo, 'I'); assert.equal(b.velocita, 'lenta');
  // fasi senza ora (numero della fase), primo tempo della dinamica ancora senza mdc (caso 055): tipo III, rapido
  const n055 = C.analizzaDinamica([0, 1, 2, 3, 4, 5, 6], [107, 130, 337, 298, 252, 217, 192]);
  assert.equal(n055.tipo, 'III'); assert.equal(n055.velocita, 'rapida'); assert.equal(n055.tFineIniziale, 2);
  assert.match(C.washoutSurrene({ basale: 5, portale: 80, tardiva: 40 }).giudizio, /lipidi/);
  const ad = C.washoutSurrene({ basale: 25, portale: 95, tardiva: 40 }); assert.ok(Math.abs(ad.assoluto - 78.6) < 0.1 && ad.adenoma);
  const no = C.washoutSurrene({ basale: 35, portale: 100, tardiva: 85 }); assert.equal(no.adenoma, false);
  const sr = C.washoutSurrene({ portale: 100, tardiva: 55 }); assert.ok(sr.adenoma && Math.abs(sr.relativo - 45) < 1e-9);
  const lr = C.confrontoRiferimento([{ tipo: 'basale', lesione: 40, rif: 55 }, { tipo: 'arteriosa', lesione: 120, rif: 70 }, { tipo: 'portale', lesione: 85, rif: 105 }]);
  assert.equal(lr.aphe, true); assert.equal(lr.washout, true);
  assert.equal(C.tipoFase('Addome arteriosa'), 'arteriosa'); assert.equal(C.tipoFase('TC senza mdc'), 'basale'); assert.equal(C.tipoFase('Tardiva 15 min'), 'tardiva');
});

// ---------------------------------------------------------------- anca e arti
test('anca: indice acetabolare, angolo CE, Graf', () => {
  const ai = C.indiceAcetabolare([100, 200], [200, 200], [70, 200 - 30 * Math.tan(25 * Math.PI / 180)], [230, 200 - 30 * Math.tan(32 * Math.PI / 180)]);
  assert.ok(Math.abs(ai.dx - 25) < 0.01 && Math.abs(ai.sx - 32) < 0.01, JSON.stringify(ai));
  assert.equal(C.limiteIndiceAcetabolare(1), 30); assert.equal(C.limiteIndiceAcetabolare(36), 22);
  // testa destra (a sinistra dello schermo) in 100,300; margine 30° laterale (verso sinistra dello schermo)
  const ce = C.angoloCE([100, 300], [100 - 25 * Math.sin(30 * Math.PI / 180), 300 - 25 * Math.cos(30 * Math.PI / 180)], [300, 300]);
  assert.ok(Math.abs(ce.ce - 30) < 0.01, `${ce.ce}`); assert.match(ce.giudizio, /normale/);
  const ce2 = C.angoloCE([100, 300], [100 + 5, 280], [300, 300]); assert.ok(ce2.ce < 0, 'margine mediale: CE negativo');
  const linea = (deg) => [[0, 0], [Math.cos(deg * Math.PI / 180) * 10, -Math.sin(deg * Math.PI / 180) * 10]];
  const g = (a, b, w) => C.graf([[0, 0], [0, -10]], linea(90 - a), linea(90 - b), w);   // base verticale
  assert.equal(g(64, 50, 8).tipo, 'Ia'); assert.equal(g(62, 60, 8).tipo, 'Ib');
  assert.equal(g(56, 60, 4).tipo, 'IIa+'); assert.equal(g(52, 60, 8).tipo, 'IIa−'); assert.equal(g(55, 60, 14).tipo, 'IIb');
  assert.equal(g(46, 70, 8).tipo, 'IIc'); assert.equal(g(46, 80, 8).tipo, 'D'); assert.equal(g(40, 85, 8).tipo, 'III/IV');
  assert.ok(Math.abs(g(64, 50, 8).alfa - 64) < 0.01 && Math.abs(g(64, 50, 8).beta - 50) < 0.01);
});
test('dismetria: lunghezze, differenza, varo e valgo', () => {
  // gamba destra (sinistra dello schermo) dritta 440 + 380 mm; sinistra più corta di 12 mm in tibia, ginocchio verso la linea mediana (valgo)
  const dx = { testa: [100, 0], ginocchio: [100, 440], caviglia: [100, 820] };
  const sx = { testa: [300, 0], ginocchio: [290, 440], caviglia: [300, 808] };
  const d = C.dismetria(dx, sx);
  assert.ok(Math.abs(d.dx.totale - 820) < 0.01); assert.ok(Math.abs(d.differenza - (820 - d.sx.totale)) < 1e-9);
  assert.ok(d.differenza > 11 && d.differenza < 13.5, `${d.differenza}`);
  assert.equal(d.dx.tipo, 'asse neutro'); assert.equal(d.sx.tipo, 'valgo');
  const vr = C.dismetria(dx, { testa: [300, 0], ginocchio: [312, 440], caviglia: [300, 820] }); assert.equal(vr.sx.tipo, 'varo');
});

// ---------------------------------------------------------------- endoscopia
test('endoscopia: percorso a passo costante e centratura nel lume', () => {
  const p = C.percorso([[0, 0, 0], [0, 0, 50], [0, 30, 90]], 1);
  for (let i = 1; i < p.length; i++) { const d = Math.hypot(...[0, 1, 2].map((q) => p[i].p[q] - p[i - 1].p[q])); assert.ok(Math.abs(d - 1) < 0.02, `passo ${d}`); }
  assert.ok(p[5].dir[2] > 0.99, 'direzione iniziale lungo z');
  // tubo d'aria di raggio 8 mm lungo z, centrato in (20, 10)
  const valore = (q) => (Math.hypot(q[0] - 20, q[1] - 10) < 8 ? -900 : 40);
  const c = C.centraNelLume(valore, [15, 13, 0], { raggio: 8, passo: 1 });
  assert.ok(Math.hypot(c.punto[0] - 20, c.punto[1] - 10) < 1.6, JSON.stringify(c));
});

// ---------------------------------------------------------------- età ossea: dati dall'immagine e stima con l'atlante
test('età ossea: età anagrafica dal DICOM e stima tra due riferimenti', async () => {
  const S = await import('../web/strumenti-clinici.js');
  // client: data di nascita e data dell'esame
  let d = S.datiEtaImmagine({ paziente: { nascita: '20150310', esame: '20260310', sesso: 'F' }, esame: {} });
  assert.equal(d.sesso, 'F'); assert.ok(Math.abs(d.eta - 11) < 0.05); assert.match(d.fonte, /nascita/);
  // casi anonimizzati: età DICOM «009Y» o «030M»
  d = S.datiEtaImmagine({ esame: { eta: '009Y', sesso: 'M' } }); assert.equal(d.eta, 9); assert.equal(d.sesso, 'M');
  assert.equal(S.datiEtaImmagine({ esame: { eta: '030M' } }).eta, 2.5);
  assert.equal(S.datiEtaImmagine({ esame: {} }).eta, null);
  // una scelta: concordante; due riferimenti: la media; differenze grandi: significative
  assert.match(S.stimaEtaOssea([10], 10.4).giudizio, /concordante/);
  const r = S.stimaEtaOssea([12, 13], 10); assert.equal(r.stima, 12.5); assert.equal(r.intervallo, 0.5); assert.equal(r.diff, 2.5); assert.match(r.giudizio, /avanzata.*significativa/);
  assert.match(S.stimaEtaOssea([8], 9.5).giudizio, /ritardata.*al limite/);
  assert.equal(S.stimaEtaOssea([NaN], 9), null);
  assert.ok(S.BIBLIO_ETA.length >= 3 && S.METODO_ETA.includes('Greulich'));
});
