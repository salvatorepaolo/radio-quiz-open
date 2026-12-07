// SPDX-License-Identifier: EUPL-1.2
// Coregistrazione affine + deformabile (registra.js) fuori dalla pagina: il visualizzatore resta usabile.
import { registra } from './registra.js';
self.onmessage = async (e) => {
  const { vF, vM, TF, TM, deformabile } = e.data;
  try {
    const r = await registra(vF, vM, TF, TM, { deformabile, avanza: (t) => self.postMessage({ stato: t }) });
    self.postMessage({ fatto: r });
  } catch (err) { self.postMessage({ errore: err.message || String(err) }); }
};
