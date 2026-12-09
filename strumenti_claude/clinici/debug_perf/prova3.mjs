import fs from 'node:fs'; import * as C from '/Volumes/Caloggero/piattaforma-quiz/cloud/web/clinici-calcoli.js';
const M = JSON.parse(fs.readFileSync('meta.json')), buf = fs.readFileSync('vol.f32'), A = new Float32Array(buf.buffer, buf.byteOffset, buf.length / 4);
const n = M.W * M.H, strati = [];
for (let s = 0; s < M.S; s++) strati.push({ frames: Array.from({ length: M.T }, (_, t) => A.subarray((s * M.T + t) * n, (s * M.T + t + 1) * n)), tempi: M.tempi });
const r = await C.perfusione(strati, M.W, M.H, { sp: [M.sp, M.sp], spessore: 5, riduzione: 1 });
const T = r.tempi.length;
console.log('AIF voxel', r.aifVoxel.map((c) => `s${c.s} x${c.q % M.W} y${Math.floor(c.q / M.W)} pk${Math.round(c.pk)} tp${c.tp} l${c.larg.toFixed(1)}`).join(' | '));
console.log('VOF voxel', r.vofVoxel.slice(0, 6).map((c) => `s${c.s} x${c.q % M.W} y${Math.floor(c.q / M.W)} pk${Math.round(c.pk)} tp${c.tp}`).join(' | '));
// curva media del tessuto (base 10-70 HU) per emisfero dell'immagine
for (const [nome, sx] of [['sx-img', true], ['dx-img', false]]) {
  const y = new Float64Array(T); let c = 0;
  strati.forEach((st) => { for (let q = 0; q < n; q++) { const b = st.frames[0][q]; const x = q % M.W; if (b > 20 && b < 50 && (x < M.W / 2) === sx) { c++; for (let t = 0; t < T; t++) y[t] += st.frames[t][q] - b; } } });
  console.log(nome, Array.from(y).map((v) => (v / c).toFixed(1)).join(' '));
}
console.log('aif', Array.from(r.aif).map((v) => Math.round(v)).join(' '));
console.log('tempi', r.tempi.join(' '));
// tmax per emisfero
const tm = { s: [], d: [] }; r.mappe.forEach((m) => { for (let q = 0; q < n; q++) if (m.tessuto[q]) (q % M.W < M.W / 2 ? tm.s : tm.d).push(m.tmax[q]); });
for (const k in tm) { tm[k].sort((a, b) => a - b); console.log('tmax', k, tm[k].length, tm[k][tm[k].length >> 2], tm[k][tm[k].length >> 1], tm[k][Math.floor(tm[k].length * 0.75)]); }
