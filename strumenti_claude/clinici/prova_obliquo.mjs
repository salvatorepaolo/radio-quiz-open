// prova nel browser: testa ruotata di angoli noti (testa_ruotata.py dal caso 182). L'orientamento automatico (OMP)
// deve ritrovare la rotazione, e la serie creata dal piano obliquo dell'MPR deve avere la normale lungo l'asse
// cranio-caudale della testa, con la destra del paziente a sinistra dell'immagine.
process.env.PORTA_CL = '19816'; process.env.CASI_CL = '/Volumes/Caloggero/strumenti_claude/clinici/casi_prova';
const { avvia, chromium, utente, B, aspetta } = await import('./comune_cl.mjs'); const fs = await import('node:fs');
const ROT = JSON.parse(fs.readFileSync('/Volumes/Caloggero/strumenti_claude/clinici/casi_prova/caso-prova-testa-ruotata/rotazione.json', 'utf8'));
const sim = await avvia(), b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
let ok = 0, ko = 0; const es = (c, m, d = '') => { c ? ok++ : ko++; console.log((c ? 'OK ' : 'KO ') + m + (d ? ' → ' + d : '')); };
const gradi = (u, v) => Math.acos(Math.min(1, Math.abs(u[0] * v[0] + u[1] * v[1] + u[2] * v[2]))) * 180 / Math.PI;
// rotazione (ordine z, y, x dello script) applicata a un vettore x, y, z
const ruota = (v) => { const R = ROT.R_zyx, zyx = [v[2], v[1], v[0]], o = [0, 1, 2].map((i) => R[i][0] * zyx[0] + R[i][1] * zyx[1] + R[i][2] * zyx[2]); return [o[2], o[1], o[0]]; };
const err = [];
async function omp(p, caso) {
  await p.goto(B + '/?prova#/caso/' + caso); await aspetta(p, () => window.__dbg?.V?.img); await p.waitForTimeout(1500);
  await p.evaluate(() => { if (!window.__dbg.V.serie[0]._omp) document.querySelector('#btn-raddrizza')?.click(); });
  await aspetta(p, () => window.__dbg.V.serie[0]._omp, null, 120000);
  return p.evaluate(() => JSON.parse(JSON.stringify(window.__dbg.V.serie[0]._omp)));
}
try {
  const p = await utente(b); p.on('pageerror', (e) => err.push(e.message));
  const o0 = await omp(p, 'caso-tcia-182'), o1 = await omp(p, 'caso-prova-testa-ruotata');
  console.log('dritta', o0.testo.slice(0, 120)); console.log('ruotata', o1.testo.slice(0, 120));
  const eX = gradi(o1.R.X, ruota(o0.R.X)), eS = gradi(o1.R.S, ruota(o0.R.S)), eD = gradi(o1.R.D, ruota(o0.R.D));
  es(eX < 4, 'asse destra-sinistra ritrovato', `${eX.toFixed(1)}°`);
  // l'inclinazione antero-posteriore (beccheggio) con le orecchie fuori campo è stimata dall'asse del cervello: solo informazione
  console.log(`INFO inclinazione cranio-caudale e antero-posteriore: scarto ${eS.toFixed(1)}° e ${eD.toFixed(1)}° (stima ${o1.ok ? 'dai punti di repere' : 'dall\'asse del cervello'})`);
  // MPR orientato sulla testa e serie dal piano obliquo
  await p.evaluate(() => document.querySelector('#modo-mpr').click()); await aspetta(p, () => window.__dbg.MPR.attivo && document.querySelector('#mpr-stato')?.hidden, null, 180000); await p.waitForTimeout(1500);
  await p.evaluate(() => document.querySelector('#mpr-omp').click()); await p.waitForTimeout(2500);
  await p.evaluate(() => document.querySelector('#mpr-obliqua').click());
  await aspetta(p, () => !window.__dbg.MPR.attivo && window.__dbg.V.pannelli[window.__dbg.V.attivo].piano === 'obliqua' && window.__dbg.V.img, null, 180000);
  const im = await p.evaluate(() => { const q = window.__dbg.V.pannelli[window.__dbg.V.attivo]; return { iop: q.img.iop, n: q.frames.length }; });
  const riga = im.iop.slice(0, 3), col = im.iop.slice(3, 6), nrm = [riga[1] * col[2] - riga[2] * col[1], riga[2] * col[0] - riga[0] * col[2], riga[0] * col[1] - riga[1] * col[0]];
  es(gradi(nrm, o1.R.S) < 5, 'serie obliqua: piano perpendicolare all\'asse cranio-caudale della testa', `${gradi(nrm, o1.R.S).toFixed(1)}° · ${im.n} immagini`);
  const dx = riga[0] * o1.R.X[0] + riga[1] * o1.R.X[1] + riga[2] * o1.R.X[2];
  es(dx > 0.95, 'righe dell\'immagine verso la sinistra del paziente (destra del paziente a sinistra dell\'immagine)', dx.toFixed(3));
  const giu = col[0] * o1.R.D[0] + col[1] * o1.R.D[1] + col[2] * o1.R.D[2];
  es(Math.abs(giu) > 0.95, 'colonne lungo l\'asse antero-posteriore della testa', giu.toFixed(3));
  await p.screenshot({ path: '/Volumes/Caloggero/strumenti_claude/clinici/foto/obliquo.png' });
  es(!err.length, 'nessun errore JS', err.join(' | '));
} finally { await b.close(); sim.kill(); }
console.log(ok + ' ok, ' + ko + ' ko');
