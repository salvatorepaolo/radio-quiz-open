# applica_eta.py (5/12/2026): età ossea con calcolo. Età anagrafica e sesso letti dall'immagine (nel client da data di nascita
# e data dell'esame; altrimenti dall'età DICOM), stima per interpolazione tra due riferimenti dell'atlante, differenza
# con l'età anagrafica e giudizio, e il METODO scritto in evidenza nel pannello e nel testo per il referto.
import sys
W = sys.argv[1] if len(sys.argv) > 1 else '/Volumes/Caloggero/piattaforma-quiz/cloud/web'
def rep(p, a, b):
    s = open(p).read(); assert s.count(a) == 1, (p, a[:80]); open(p, 'w').write(s.replace(a, b))
F = f'{W}/strumenti-clinici.js'
# 1) all'apertura: sesso ed età dall'immagine del riquadro attivo
rep(F, "    catch { A.avvisoBreve('Atlante dell\\'età ossea non disponibile'); return; }\n  }\n  pannelloEta();",
"""    catch { A.avvisoBreve('Atlante dell\\'età ossea non disponibile'); return; }
  }
  const d = datiEtaImmagine(A.P()?.img);
  if (d.sesso) CL.eta.sesso = d.sesso;
  if (d.eta != null) { CL.eta.eta = d.eta; CL.eta.fonteEta = d.fonte;
    const voci = CL.eta.indice.immagini.filter((x) => x.sesso === CL.eta.sesso).sort((a, b) => a.eta - b.eta);
    CL.eta.i = Math.max(0, voci.findIndex((x) => x.eta >= d.eta - 0.25)); }   // si parte dal riferimento dell'età anagrafica
  CL.eta.ris = null;
  pannelloEta();""")
# funzioni di calcolo (pure) prima di apriEtaOssea
rep(F, "export async function apriEtaOssea() {",
"""// età anagrafica in anni (con decimali) e sesso dall'immagine: nel client data di nascita e data dell'esame (0010,0030 e
// 0008,0020); altrimenti l'età DICOM (0010,1010, «010Y», «030M») e il sesso (0010,0040), che restano nei casi anonimizzati
export function datiEtaImmagine(img) {
  const p = img?.paziente, e = img?.esame, r = { sesso: '', eta: null, fonte: '' };
  const sx = String(p?.sesso || e?.sesso || '').toUpperCase(); if (sx === 'M' || sx === 'F') r.sesso = sx;
  const data = (s) => (/^\\d{8}$/.test(s || '') ? Date.UTC(+s.slice(0, 4), +s.slice(4, 6) - 1, +s.slice(6, 8)) : null);
  const n = data(p?.nascita), d = data(p?.esame || e?.data);
  if (n != null && d != null && d >= n) { r.eta = Math.round((d - n) / (365.25 * 864e5) * 10) / 10; r.fonte = 'data di nascita e data dell\\'esame'; return r; }
  const m = /^(\\d{1,3})([YMWD])$/i.exec(String(e?.eta || '').trim());
  if (m) { const x = +m[1], u = m[2].toUpperCase(); r.eta = Math.round((u === 'Y' ? x : u === 'M' ? x / 12 : u === 'W' ? x / 52.18 : x / 365.25) * 10) / 10; r.fonte = 'età scritta nell\\'immagine'; }
  return r;
}
// stima: un riferimento (il più simile) o la media di due vicini (a metà tra i due); differenza con l'età anagrafica.
// Giudizio indicativo: nell'età scolare una deviazione standard dell'età ossea è di circa 1 anno, quindi sotto 1 anno
// di differenza è nella norma e oltre 2 anni è significativa (oltre 2 deviazioni standard); in mezzo va valutata.
export function stimaEtaOssea(etaRif, etaAnagrafica) {
  const v = etaRif.filter((x) => Number.isFinite(x)); if (!v.length) return null;
  const stima = v.reduce((a, b) => a + b, 0) / v.length;
  const r = { stima: Math.round(stima * 10) / 10, intervallo: v.length > 1 ? Math.abs(v[1] - v[0]) / 2 : null, diff: null, giudizio: '' };
  if (Number.isFinite(etaAnagrafica)) {
    r.diff = Math.round((stima - etaAnagrafica) * 10) / 10; const a = Math.abs(r.diff);
    r.giudizio = a < 1 ? 'concordante con l\\'età anagrafica' : a <= 2 ? `${r.diff > 0 ? 'avanzata' : 'ritardata'} di ${String(a).replace('.', ',')} anni: al limite, da valutare con l'atlante completo e la clinica`
      : `${r.diff > 0 ? 'avanzata' : 'ritardata'} di ${String(a).replace('.', ',')} anni: differenza significativa (oltre circa 2 deviazioni standard)`;
  }
  return r;
}
export const METODO_ETA = 'confronto visivo con un atlante di radiografie del polso (GRAZPEDWRI-DX, bambini senza fratture), non l\\'atlante di Greulich e Pyle della mano intera';
export async function apriEtaOssea() {""")
# 2) pannello: metodo in evidenza in alto, fonte dell'età, due scelte (uguale / a metà con la successiva)
rep(F, """      <label class="small">età anagrafica <input id="clin-eta-anni" type="number" min="0" max="19" step="0.1" value="${E.eta ?? ''}" style="width:4.5em"> anni</label></div>""",
"""      <label class="small">età anagrafica <input id="clin-eta-anni" type="number" min="0" max="19" step="0.1" value="${E.eta ?? ''}" style="width:4.5em"> anni</label>${E.fonteEta ? ` <span class="small muted">(dalla ${A.esc(E.fonteEta)})</span>` : ''}</div>
    <p class="clin-metodo small"><b>Metodo:</b> ${A.esc(METODO_ETA)}. Precisione limitata dal passo dell'atlante (circa 6 mesi) e dal giudizio di chi legge.</p>""")
rep(F, """    <div class="riga"><button id="clin-eta-scegli" class="piccolo">È la più simile</button></div><div id="clin-eta-ris"></div>""",
"""    <div class="riga"><button id="clin-eta-scegli" class="piccolo">È la più simile</button>${E.i < voci.length - 1 ? ` <button id="clin-eta-meta" class="piccolo ghost">A metà tra questa e la successiva (${A.virgola(voci[E.i + 1].eta, 1)} anni)</button>` : ''}</div><div id="clin-eta-ris"></div>""")
rep(F, """  A.$('#clin-eta-scegli').addEventListener('click', () => {
    const d = E.eta != null ? v.eta - E.eta : null;
    const t = `Età ossea stimata per confronto con un atlante del polso: circa ${A.virgola(v.eta, 1)} anni${d != null ? ` (età anagrafica ${A.virgola(E.eta, 1)} anni: ${Math.abs(d) < 1 ? 'concordante' : d > 0 ? `avanzata di ${A.virgola(d, 1)} anni` : `ritardata di ${A.virgola(-d, 1)} anni`})` : ''}.`;
    A.$('#clin-eta-ris').innerHTML = `<p class="small">${A.esc(t)}</p><button id="clin-eta-ref" class="piccolo">Copia nel referto</button>`;
    A.$('#clin-eta-ref').addEventListener('click', () => { A.inserisciNelReferto(t); A.avvisoBreve('Età ossea copiata nel referto'); });
  });""",
"""  const risultato = (rif) => {
    const r = stimaEtaOssea(rif, E.eta); if (!r) return;
    const t = `Età ossea stimata: circa ${A.virgola(r.stima, 1)} anni${r.intervallo ? ` (tra i riferimenti di ${A.virgola(rif[0], 1)} e ${A.virgola(rif[1], 1)} anni)` : ''}`
      + `${r.diff != null ? `; età anagrafica ${A.virgola(E.eta, 1)} anni: ${r.giudizio}` : ''}. Metodo: ${METODO_ETA}.`;
    A.$('#clin-eta-ris').innerHTML = `<p class="small"><b>${A.virgola(r.stima, 1)} anni</b>${r.diff != null ? ` · differenza ${r.diff > 0 ? '+' : ''}${A.virgola(r.diff, 1)} anni` : ''}</p><p class="small">${A.esc(t)}</p><button id="clin-eta-ref" class="piccolo">Copia nel referto</button>`;
    A.$('#clin-eta-ref').addEventListener('click', () => { A.inserisciNelReferto(t); A.avvisoBreve('Età ossea copiata nel referto'); });
  };
  A.$('#clin-eta-scegli').addEventListener('click', () => risultato([v.eta]));
  A.$('#clin-eta-meta')?.addEventListener('click', () => risultato([v.eta, voci[E.i + 1].eta]));""")
rep(f'{W}/style.css', ".clin-atlante{display:flex;align-items:center;gap:.3rem}",
    ".clin-metodo{border-left:3px solid #ffd34d;padding:.25rem .5rem;margin:.4rem 0;background:rgba(255,211,77,.08)}\n.clin-atlante{display:flex;align-items:center;gap:.3rem}")
print('ok')
