// SPDX-License-Identifier: EUPL-1.2
// Superfici STL dei volumi segnati (stampa 3D), solo nel visualizzatore scaricabile. Da app.js (2/1/2027).
export async function esportaSTL({ V, MM, esportaPermesso, pannelloDi, immagineDi, passoSeg, normaleDi }) {
  if (!esportaPermesso()) throw new Error('esportazione disponibile solo nel visualizzatore scaricabile');
  const l = (V.volumi || []).filter((v) => !v.pet && v.maschere.size); if (!l.length) throw new Error('nessun volume da salvare (strumenti «Volume» o «Pennello e gomma»)');
  const out = [];
  for (const [n, v] of l.entries()) {
    const p = await pannelloDi(v.sIdx), idxs = [...v.maschere.keys()].sort((a, b) => a - b), im0 = await immagineDi(p, idxs[0]);
    const lo = Math.max(0, idxs[0] - 4), hi = Math.min(p.frames.length - 1, idxs[idxs.length - 1] + 4), pos = [];
    for (let j = lo; j <= hi; j++) { const im = await immagineDi(p, j); if (im?.ipp) pos.push([j, im.ipp]); }
    const passo = v.passo || passoSeg(p, idxs[0]), nrm = im0.iop ? normaleDi(im0.iop) : [0, 0, 1];
    const [jf, a] = pos[0] || [idxs[0], [0, 0, 0]], [jl, b] = pos[pos.length - 1] || [jf, a];
    const d = jl > jf ? [0, 1, 2].map((c) => (b[c] - a[c]) / (jl - jf)) : nrm.map((c) => c * passo), noti = new Map(pos);
    const geom = { cols: im0.cols, rows: im0.rows, riga: im0.iop ? im0.iop.slice(0, 3) : [1, 0, 0], col: im0.iop ? im0.iop.slice(3, 6) : [0, 1, 0], sx: im0.spCol || 1, sy: im0.spRow || 1,
      nFette: p.frames.length, ipp: (j) => noti.get(j) || [0, 1, 2].map((c) => a[c] + d[c] * (j - jf)) };
    const sup = MM.superficie(v.maschere, geom, { liscia: 1 });
    out.push({ nome: `volume${n + 1}_serie${v.sIdx + 1}.stl`, dati: new Uint8Array(MM.stlBinario(sup.triangoli)) });
  }
  return out;
}
