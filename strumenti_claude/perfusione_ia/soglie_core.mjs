// 7/12/2026: mappe della deconvoluzione del visualizzatore (CBF, CBV, Tmax) sui 9 pazienti di validazione, per confrontare
// le regole del core (soglie_core.py) con le mappe di riferimento di UniToBrain
import fs from 'node:fs';
const C = await import('/Volumes/Caloggero/piattaforma-quiz/cloud/web/clinici-calcoli.js');
const D = '/Volumes/Disco_dati/_perfusione_ia';
for (const p of process.argv.slice(2)) {
  const buf = fs.readFileSync(`${D}/classico/${p}.f32`), a = new Float32Array(buf.buffer, buf.byteOffset, buf.length / 4);
  const S = 8, T = 89, N = 256 * 256;
  const strati = Array.from({ length: S }, (_, s) => ({ frames: Array.from({ length: T }, (_, t) => a.subarray((s * T + t) * N, (s * T + t + 1) * N)), tempi: Array.from({ length: T }, (_, t) => t * 0.5) }));
  const r = await C.perfusione(strati, 256, 256, { sp: [0.977, 0.977], spessore: 5, riduzione: 1 });
  const out = new Float32Array(S * 4 * N); r.mappe.forEach((m, s) => { out.set(m.tmax, (s * 4) * N); out.set(m.cbf, (s * 4 + 1) * N); out.set(m.cbv, (s * 4 + 2) * N); out.set(Float32Array.from(m.tessuto), (s * 4 + 3) * N); });
  fs.writeFileSync(`${D}/soglie/${p}.out`, Buffer.from(out.buffer)); fs.writeFileSync(`${D}/soglie/${p}.sano`, String(r.cbfSano)); console.log(p, r.cbfSano);
}
