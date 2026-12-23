// SPDX-License-Identifier: EUPL-1.2
// calcolo del percorso dell'endoscopia fuori dalla pagina, che così non si blocca (23/12/2026)
import { calcola, perGrafica } from './endoscopia-calcoli.js';
self.onmessage = (e) => { try { const r = calcola(e.data); if (!r.ok) { self.postMessage(r); return; } const g = perGrafica(r.v, r.d); self.postMessage({ ok: true, via: r.via, soglia: r.soglia, minimo: r.minimo, g }, [g.buffer]); } catch (x) { self.postMessage({ ok: false, motivo: 'errore', testo: String(x?.message || x) }); } };
