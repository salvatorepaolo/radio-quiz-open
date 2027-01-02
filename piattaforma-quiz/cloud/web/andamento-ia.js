// SPDX-License-Identifier: EUPL-1.2
// Analisi IA in tutti gli esami del caso (una serie per esame), in tabella: ventricoli, emorragia, versamenti nei controlli. Da app.js (2/1/2027).
export async function andamentoAnalisiIA({ V, studioDi, geoIA, ml1, mm1, mlsAffidabile, esc, etichettaStudio }) {
  const st0 = studioDi(V.serie[V.sIdx]), righe = [];
  for (const st of V.studi.filter((x) => !st0.regione || x.regione === st0.regione)) {
    for (const s of V.serie.filter((x) => studioDi(x).id === st.id && x.files.length >= 40)) {
      try { const g = await geoIA(s.files[0].split('/')[1]); if (g?.analisi && Object.keys(g.analisi).length > 1) { righe.push({ st, an: g.analisi }); break; } } catch {}
    }
  }
  if (!righe.length) return '<span class="muted">Nessun altro esame con le analisi IA.</span>';
  const col = [
    ['Ventricoli', (a) => a.ventricoli?.totale_ml >= 3 && ml1(a.ventricoli.totale_ml)], ['Evans', (a) => a.ventricoli?.evans != null && String(a.ventricoli.evans).replace('.', ',')],
    ['Linea mediana', (a) => mlsAffidabile(a.ventricoli) && mm1(a.ventricoli.mls_mm)], ['Emorragia', (a) => a.emorragia && ml1(a.emorragia.volume_ml)],
    ['Versam. dx', (a) => a.versamenti && ml1(a.versamenti.pleurico_dx_ml)], ['Versam. sx', (a) => a.versamenti && ml1(a.versamenti.pleurico_sx_ml)],
    ['Pericardio', (a) => a.versamenti && ml1(a.versamenti.pericardico_ml)], ['Noduli ≤ 3 cm', (a) => { const n = a.noduli?.filter((x) => x.diametro_medio_mm <= 30); return n && `${n.length}${n[0] ? ` (max ${mm1(n[0].diametro_medio_mm)})` : ''}`; }],
    ['VD/VS', (a) => a.cuore?.vd_vs != null && String(a.cuore.vd_vs).replace('.', ',')], ['SMA L3', (a) => a.l3 && a.l3.sma_cm2 >= 60 && `${a.l3.sma_cm2} cm²`],
  ].filter(([, f]) => righe.some((r) => f(r.an)));
  return `<table class="tab"><thead><tr><th>Esame</th>${col.map(([t]) => `<th>${t}</th>`).join('')}</tr></thead><tbody>${righe.map((r) => `<tr><td>${esc(etichettaStudio(r.st.id) || r.st.data || '')}</td>${col.map(([, f]) => `<td>${f(r.an) || '—'}</td>`).join('')}</tr>`).join('')}</tbody></table>`;
}
