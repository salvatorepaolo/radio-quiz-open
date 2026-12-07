// SPDX-License-Identifier: EUPL-1.2
// Coefficienti B-spline cubici di un volume (interpola.js), calcolati fuori dalla pagina: il visualizzatore non si ferma.
import { coefficientiBspline } from './interpola.js';
self.onmessage = (e) => {
  const { dati, W, H, N } = e.data, c = coefficientiBspline(dati, W, H, N);
  self.postMessage(c, [c.buffer]);
};
