// confronto: deconvoluzione del visualizzatore (clinici-calcoli.js) sugli stessi pazienti di validazione, con le soglie del
// visualizzatore (Tmax > 6 s) e con quelle del delay time (Tmax ≥ 3 s), contro le mappe di riferimento (delay ≥ 3 s)
import fs from 'node:fs';
const C = await import('/Volumes/Caloggero/piattaforma-quiz/cloud/web/clinici-calcoli.js');
const D = '/Volumes/Disco_dati/_perfusione_ia';
for (const p of process.argv.slice(2)) {
  const buf = fs.readFileSync(`${D}/classico/${p}.f32`), a = new Float32Array(buf.buffer, buf.byteOffset, buf.length / 4);
  const S = 8, T = 89, N = 256 * 256;
  const strati = Array.from({ length: S }, (_, s) => ({ frames: Array.from({ length: T }, (_, t) => a.subarray((s * T + t) * N, (s * T + t + 1) * N)), tempi: Array.from({ length: T }, (_, t) => t * 0.5) }));
  try {
    const r = await C.perfusione(strati, 256, 256, { sp: [0.977, 0.977], spessore: 5, riduzione: 1 });
    const out = new Float32Array(S * 2 * N); r.mappe.forEach((m, s) => { out.set(m.tmax, (s * 2) * N); out.set(m.cbf, (s * 2 + 1) * N); });
    fs.writeFileSync(`${D}/classico/${p}.out`, Buffer.from(out.buffer)); console.log(p, 'ok', r.volumi);
  } catch (e) { console.log(p, 'errore', e.message); }
}
