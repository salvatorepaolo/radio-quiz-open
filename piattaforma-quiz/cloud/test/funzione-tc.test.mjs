// Funzione del VS dalla TC multifase (web/funzione-tc.js): fantoccio con ventricolo, miocardio, papillare e atrio
import { test } from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
const QUI = path.dirname(fileURLToPath(import.meta.url));
const F = await import(pathToFileURL(path.join(QUI, '../web/funzione-tc.js')).href);

// voxel di 1 mm; ventricolo = ellissoide (semiassi a, a, c) con l'apice a z = 20 e la base a z = 100,
// miocardio di 10 mm, atrio sinistro (sfera di 22 mm sopra la base) unito alla cavità, papillare nella cavità
function fantoccio(a, c, { papillare = true } = {}) {
  const W = 110, H = 110, D = 140, dati = new Int16Array(W * H * D).fill(-80), cx = 55, cy = 55, zc = 100 - c;
  for (let z = 0; z < D; z++) for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const X = x + 0.5 - cx, Y = y + 0.5 - cy, Z = z + 0.5 - zc;
    const dentro = (X / a) ** 2 + (Y / a) ** 2 + (Z / c) ** 2 <= 1, muscolo = (X / (a + 10)) ** 2 + (Y / (a + 10)) ** 2 + (Z / (c + 10)) ** 2 <= 1;
    const atrio = X * X + Y * Y + (z + 0.5 - 118) ** 2 <= 22 * 22;
    let v = -80; if (muscolo && z < 100) v = 120; if (dentro || atrio) v = 400;
    if (papillare && dentro && (X - 10) ** 2 + Y * Y <= 16 && z > zc - c / 2 && z < zc) v = 120;   // papillare di 8 mm
    dati[(z * H + y) * W + x] = v;
  }
  const vol = { W, H, D, dati, mondo: (x, y, z) => [x + 0.5, y + 0.5, z + 0.5], aVoxel: (w) => [w[0] - 0.5, w[1] - 0.5, w[2] - 0.5] };
  return { vol, atteso: (4 / 3) * Math.PI * a * a * c / 1000, apice: [cx, cy, 100 - 2 * c], mitrale: [cx, cy, 100], seme: [cx - 8, cy, zc] };
}

test('volume della cavità: atrio escluso dal piano mitralico, papillare incluso', () => {
  const f = fantoccio(25, 40), r = F.cavitaVS(f.vol, { seme: f.seme, apice: f.apice, mitrale: f.mitrale, voxelMm3: 1, aVoxel: f.vol.aVoxel });
  assert.ok(!r.errore, r.errore);
  assert.ok(Math.abs(r.volume - f.atteso) / f.atteso < 0.05, `volume ${r.volume.toFixed(1)} contro ${f.atteso.toFixed(1)} ml`);
  assert.ok(r.papillari > 0, 'papillare chiuso dentro la cavità');
  assert.ok(Math.abs(r.soglia - 260) < 20, `soglia ${r.soglia}`);
  const senza = F.cavitaVS(f.vol, { seme: f.seme, apice: f.apice, mitrale: f.mitrale, voxelMm3: 1, aVoxel: f.vol.aVoxel, papillari: false });
  assert.ok(senza.volume < r.volume);
});

test('telediastole, telesistole, frazione di eiezione', () => {
  const fasi = [[25, 40, '0%'], [22, 37, '20%'], [20, 35, '40%'], [23, 38, '70%']].map(([a, c, fase]) => {
    const f = fantoccio(a, c, { papillare: false }); return { fase, volume: F.cavitaVS(f.vol, { seme: f.seme, apice: f.apice, mitrale: f.mitrale, voxelMm3: 1, aVoxel: f.vol.aVoxel }).volume, atteso: f.atteso };
  });
  const r = F.funzione(fasi, { bsa: F.mosteller(175, 75) });
  assert.equal(r.faseTD, '0%'); assert.equal(r.faseTS, '40%');
  const feAtt = 1 - fasi[2].atteso / fasi[0].atteso;
  assert.ok(Math.abs(r.fe - feAtt) < 0.03, `FE ${r.fe.toFixed(3)} contro ${feAtt.toFixed(3)}`);
  assert.ok(r.vtdi > 50 && r.vtdi < 60); assert.equal(r.giudizio, 'moderatamente ridotta');
});

test('errori e fasi dalla descrizione', () => {
  const f = fantoccio(25, 40);
  assert.match(F.cavitaVS(f.vol, { seme: [5, 5, 5], apice: f.apice, mitrale: f.mitrale, voxelMm3: 1, aVoxel: f.vol.aVoxel }).errore, /non è opacizzato/);
  assert.match(F.cavitaVS(f.vol, { seme: f.seme, apice: f.apice, mitrale: [f.apice[0], f.apice[1], f.apice[2] + 10], voxelMm3: 1, aVoxel: f.vol.aVoxel }).errore, /troppo vicini/);
  assert.equal(F.percentualeFase('Cardiac 0.75mm 40% BestSyst'), 40); assert.equal(F.percentualeFase('75 %'), 75); assert.equal(F.percentualeFase('Torace'), null);
  assert.ok(Math.abs(F.mosteller(170, 70) - 1.8181) < 1e-3);
});

// 26/12: nelle TC rumorose la crescita attraversava il setto ed entrava nel ventricolo destro opacizzato
test('ventricolo destro opacizzato con varchi nel setto: resta fuori', () => {
  const f = fantoccio(22, 40, { papillare: false }), { W, H, D, dati } = f.vol;
  for (let z = 25; z < 98; z++) for (let y = 30; y < 80; y++) for (let x = 84; x < 106; x++) dati[(z * H + y) * W + x] = 420;   // ventricolo destro accanto al setto (da x = 77 a 84)
  for (const z of [50, 60, 70]) for (let y = 53; y < 57; y++) for (let x = 70; x < 86; x++) for (let k = 0; k < 4; k++) dati[((z + k) * H + y) * W + x] = 410;   // varchi di 4 mm
  const o = { seme: f.seme, apice: f.apice, mitrale: f.mitrale, voxelMm3: 1, aVoxel: f.vol.aVoxel };
  const senza = F.cavitaVS(f.vol, { ...o, liscia: 0, apertura: 0 }), con = F.cavitaVS(f.vol, o);
  assert.ok(senza.volume > 1.2 * f.atteso, 'il fantoccio deve riprodurre lo sconfinamento');
  assert.ok(Math.abs(con.volume - f.atteso) / f.atteso < 0.08, `volume ${con.volume.toFixed(1)} contro ${f.atteso.toFixed(1)} ml`);
});

test('piano mitralico che segue la base', () => {
  const td = { apice: [0, 0, 0], mitrale: [0, 0, 90] }, ts = { apice: [0, 0, 4], mitrale: [0, 0, 76] };
  assert.deepEqual(F.pianoFase(td, ts, 200, 200, 80).mitrale, [0, 0, 90]); assert.deepEqual(F.pianoFase(td, ts, 80, 200, 80).mitrale, [0, 0, 76]);
  assert.equal(F.pianoFase(td, ts, 140, 200, 80).mitrale[2], 83); assert.equal(F.pianoFase(td, ts, 230, 200, 80).k, 0); assert.equal(F.pianoFase(td, ts, NaN, 200, 80).k, 0);
});
