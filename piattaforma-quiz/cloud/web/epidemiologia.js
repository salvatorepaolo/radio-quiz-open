// SPDX-License-Identifier: EUPL-1.2
// Riga epidemiologica dei casi oncologici, dopo la risposta (27/12/2026). I numeri e le fonti arrivano dal server (api/epidemiologia.mjs).
import { EN } from './i18n.js';
const L = (it, en) => (EN ? en : it), n = (x) => String(x).replace(/\B(?=(\d{3})+(?!\d))/g, EN ? ',' : '.'), p = (x) => x.toFixed(1).replace('.', EN ? '.' : ',') + '%';
const SESSO = { uomini: L('negli uomini', 'in men'), donne: L('nelle donne', 'in women') };
export function riga(e, esc) {
  if (!e) return '';
  const sessi = e.sessi ? L(` (${n(e.sessi[0])} uomini e ${n(e.sessi[1])} donne)`, ` (${n(e.sessi[0])} men and ${n(e.sessi[1])} women)`) : '';
  const s = e.soprav.map(([k, a, b]) => `${SESSO[k]} ${L(`${p(a)} nel Nord-Centro e ${p(b)} nel Sud e nelle Isole`, `${p(a)} in northern and central Italy and ${p(b)} in the south and islands`)}`).join('; ');
  return `<section class="epidemiologia" style="border:1px solid var(--bord,#d7dde6);border-radius:12px;padding:14px 16px;margin:16px 0"><h3 style="margin:0 0 6px">${L('Quanto è frequente', 'How common it is')}</h3>
    <p style="margin:0 0 8px"><b>${esc(L(e.it, e.en))}</b>: ${L(`circa <b>${n(e.casi)}</b> nuove diagnosi stimate in Italia nel 2026${sessi}. Nell’Unione europea è il ${e.ue}% dei nuovi tumori (2024).`, `about <b>${n(e.casi)}</b> new diagnoses estimated in Italy in 2026${sessi}. In the European Union it accounts for ${e.ue}% of new cancers (2024).`)}</p>
    <p style="margin:0 0 8px">${L('Sopravvivenza netta a 5 anni', '5-year net survival')}: ${s}.</p>
    <p class="muted small" style="margin:0 0 6px">${L('Tutti gli stadi insieme, diagnosi 2013-2017: non è la prognosi di questo caso.', 'All stages together, diagnoses 2013-2017: this is not the prognosis of this case.')}</p>
    <p class="small" style="margin:0">${L('Fonti: dati dei registri tumori.', 'Sources: cancer registry data.')} ${e.fonti.map((f) => `<br><a style="color:inherit" href="${esc(f.url)}" target="_blank" rel="noopener">${esc(L(f.testo, f.en))}</a>`).join('')}</p></section>`;
}
