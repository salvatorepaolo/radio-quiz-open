// SPDX-License-Identifier: EUPL-1.2
// calcoli dell'endoscopia fuori dalla pagina, che così non si blocca (23/12/2026): percorso, oppure un blocco da disegnare
import { calcola, sfoca, distanza, perGrafica, TIPI } from './endoscopia-calcoli.js';
self.onmessage = (e) => {
  const { id, blocco, ...x } = e.data, K = TIPI[x.tipo].K;
  try {
    if (blocco) { const m = sfoca(x.v, x.dim), g = perGrafica(m, distanza(m, x.dim, x.s, x.soglia), K); self.postMessage({ id, ok: true, g }, [g.buffer]); return; }
    const r = calcola(x); if (!r.ok) { self.postMessage({ id, ...r }); return; }
    const g = perGrafica(r.v, r.d, K); self.postMessage({ id, ok: true, via: r.via, soglia: r.soglia, minimo: r.minimo, g }, [g.buffer]);
  } catch (y) { self.postMessage({ id, ok: false, motivo: 'errore', testo: String(y?.message || y) }); }
};
