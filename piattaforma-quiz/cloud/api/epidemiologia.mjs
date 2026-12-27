// SPDX-License-Identifier: EUPL-1.2
// 27/12/2026: riga epidemiologica nei casi oncologici, solo dopo la risposta (richiesta dell'utente: «cita il registro tumori»).
// Numeri letti sul volume AIOM-AIRTUM «I numeri del cancro in Italia 2026»: nuovi casi, tabelle 1 e 2 (pp. 11-12; il totale del polmone e del
// colon-retto è la somma di uomini e donne); sopravvivenza netta a 5 anni, tabelle 12A e 12B (pp. 36-37, diagnosi 2013-2017).
// Quota nell'Unione europea: scheda ECIS delle stime 2024 (JRC145734). Da aggiornare a ogni edizione del volume (dicembre).
export const FONTI = [
  { testo: 'AIOM, AIRTUM (Associazione Italiana Registri Tumori) e altri. I numeri del cancro in Italia 2026. Dicembre 2026.', en: 'AIOM, AIRTUM (Italian Association of Cancer Registries) et al. I numeri del cancro in Italia 2026 [Cancer in numbers in Italy 2026; in Italian]. December 2026.', url: 'https://www.aiom.it/wp-content/uploads/2026/12/2026_NDCweb.pdf' },
  { testo: 'ECIS – European Cancer Information System, stime 2024. © Unione europea, 2026 (CC BY 4.0).', en: 'ECIS – European Cancer Information System, 2024 estimates. © European Union, 2026 (CC BY 4.0).', url: 'https://ecis.jrc.ec.europa.eu' }];
export const DATI = {
  mammella: { it: 'Tumore della mammella', en: 'Breast cancer', casi: 56300, ue: 13, soprav: [['donne', 89.3, 85.6]] },
  polmone: { it: 'Tumore del polmone', en: 'Lung cancer', casi: 43900, sessi: [27000, 16900], ue: 12, soprav: [['uomini', 19.2, 15.5], ['donne', 24.7, 20.7]] },
  colonretto: { it: 'Tumore del colon-retto', en: 'Colorectal cancer', casi: 41500, sessi: [22700, 18800], ue: 13, soprav: [['uomini', 67.2, 62.1], ['donne', 67.3, 62.7]] } };
// sede del tumore dalla diagnosi scritta dall'autore; niente nelle metastasi di un altro tumore, nei dubbi e nello screening
export function sedeTumore(c) {
  const t = String(c?.titolo_interno || '');
  if (c?.screening || c?.riservato || !/carcinom/i.test(t) || /simulat|benign|\bnon (?:è |un )?(?:adeno)?carcinom|sospett|escluder|da carcinoma|collezione di carcinoma/i.test(t)) return '';
  if (/carcinoma[^.;:]{0,40}\b(?:colon|retto|sigma|cieco)\b/i.test(t)) return 'colonretto';
  if (c.distretto === 'Mammella') return 'mammella';
  if (c.distretto === 'Torace' && !/esofag|tim(?:o|ico)\b/i.test(t)) return 'polmone';
  return '';
}
export function epidemiologiaDi(c) { const s = sedeTumore(c); return s ? { sede: s, ...DATI[s], fonti: FONTI } : null; }
