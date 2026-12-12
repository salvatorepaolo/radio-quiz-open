# 10/12: riferimenti al curriculum ESR anche in bibliografia, prima della risposta, nella pagina iniziale e nella Guida
import json, sys
W = '/Volumes/Caloggero/piattaforma-quiz/cloud/web/'
def sost(testo, vecchio, nuovo, n=1):
    assert testo.count(vecchio) == n, (vecchio[:80], testo.count(vecchio)); return testo.replace(vecchio, nuovo)

# ---- app.js
a = open(W + 'app.js').read()
vecchio_esr = a[a.index('let PRG_ESR = null;'):a.index('function htmlRassegna(l)')]
nuovo_esr = r'''let PRG_ESR = null;
async function codiciEsr(id) {
  PRG_ESR ||= fetch('programma.json').then((r) => { if (!r.ok) throw new Error(r.status); return r.json(); });
  const P = await PRG_ESR, nomi = new Map((P.esr?.capitoli || []).map((c) => [c.codice, c.nome]));
  const cod = [...new Set(P.aree.flatMap((a) => a.temi).filter((t) => (t.casi || []).includes(id)).flatMap((t) => t.esr || []))];
  return { P, nomi, cod };
}
const voceEsr = (nomi) => (k) => `<span class="esr-voce"><b>${esc(k)}</b> <span>${esc(nomi.get(k) || '')}</span></span>`;
async function htmlEsrCaso(id) {
  try {
    const { nomi, cod } = await codiciEsr(id);
    if (!cod.length) return '';
    return `<p class="esr-caso small">🇪🇺 <b>Curriculum europeo ESR</b> ${cod.map(voceEsr(nomi)).join(' · ')} · <a href="#/programma">argomenti nel Programma</a></p>`;
  } catch { PRG_ESR = null; return ''; }
}
// 10/12: i capitoli ESR anche prima della risposta, sotto il titolo; restano per dopo quelli che anticiperebbero la diagnosi
// (imaging oncologico, radiologia interventistica)
const ESR_DOPO = new Set(['B-II-11', 'B-I-8']);
async function mostraEsrPrima(c) {
  const el = $('#q-esr'); if (!el) return;
  el.hidden = true; el.innerHTML = '';
  try {
    const { nomi, cod } = await codiciEsr(c.id), v = cod.filter((k) => !ESR_DOPO.has(k));
    if (V.caso?.id !== c.id || !v.length) return;
    el.innerHTML = `🇪🇺 <b>Curriculum europeo ESR</b> ${v.map(voceEsr(nomi)).join(' · ')}`; el.hidden = false;
  } catch { PRG_ESR = null; }
}
// 10/12: il curriculum ESR anche come voce della bibliografia del caso (raccomandazioni internazionali), con il PDF ufficiale
async function rifEsr(id) {
  try {
    const { P, cod } = await codiciEsr(id), e = P.esr;
    return cod.length && e?.url ? [{ tipo: 'i', testo: 'European Society of Radiology (ESR). European Training Curriculum for Radiology, Levels I–II. 2025 update (March 2025).', url: e.url }] : [];
  } catch { return []; }
}
'''
a = a.replace(vecchio_esr, nuovo_esr)
a = sost(a, "      ${htmlRiferimenti(r.riferimenti)}\n", "      ${htmlRiferimenti([...(Array.isArray(r.riferimenti) ? r.riferimenti : []), ...await rifEsr(V.caso.id)])}\n")
a = sost(a, "  mostraRevisioni(c.id);\n  setTimeout(() => preparaAnnotazioni(c.id), 800);\n",
            "  mostraRevisioni(c.id);\n  mostraEsrPrima(c);\n  setTimeout(() => preparaAnnotazioni(c.id), 800);\n")
open(W + 'app.js', 'w').write(a)

# ---- index.html: riga sotto il titolo del caso e riquadro nella pagina iniziale
h = open(W + 'index.html').read()
h = sost(h, '<h2 id="q-titolo"></h2>\n', '<h2 id="q-titolo"></h2>\n    <p id="q-esr" class="esr-caso esr-prima small" hidden></p>\n')
ico = '<i class="hv-ico"><svg class="hv-ico-svg" viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 4h12a4 4 0 0 1 4 4v12H8a4 4 0 0 1-4-4z"/><path d="M8 9h8M8 13h8M8 17h5"/></svg></i>'
riga = f'      <div>{ico}<b>Curriculum europeo ESR</b><span>Ogni caso è collegato ai capitoli del European Training Curriculum for Radiology dell\'ESR (aggiornamento 2025). <a href="#/programma">Programma</a> · <a href="https://www.myesr.org/app/uploads/2025/02/ESR_2025_European_Training_Curriculum_Level_I_II.pdf" target="_blank" rel="noopener">Curriculum ESR (PDF) ↗</a></span></div>\n'
i = h.index('<b>Per tutti</b>'); j = h.index('\n', i) + 1
h = h[:j] + riga + h[j:]
open(W + 'index.html', 'w').write(h)

# ---- en.json: le stringhe nuove
e = json.load(open(W + 'lingua/en.json'))
nuove = {
 "Curriculum europeo ESR": "ESR European curriculum",
 "Ogni caso è collegato ai capitoli del European Training Curriculum for Radiology dell'ESR (aggiornamento 2025).": "Every case is linked to the chapters of the ESR European Training Curriculum for Radiology (2025 update).",
 "Programma": e.get("Programma", "Curriculum"),
 "Curriculum ESR (PDF) ↗": "ESR curriculum (PDF) ↗",
}
agg = {k: v for k, v in nuove.items() if k not in e}
print('nuove stringhe en:', agg)
if agg:
    s = open(W + 'lingua/en.json').read().rstrip()
    assert s.endswith('}')
    s = s[:-1] + ''.join(', ' + json.dumps(k, ensure_ascii=False) + ': ' + json.dumps(v, ensure_ascii=False) for k, v in agg.items()) + '}\n'
    json.loads(s); open(W + 'lingua/en.json', 'w').write(s)

# ---- Guida: «Che cos'è» e «Chi l'ha realizzato», italiano e inglese
def guida(f, testi):
    s = open(f).read()
    for vecchio, nuovo in testi: s = sost(s, vecchio, nuovo)
    json.loads(s); open(f, 'w').write(s)
it = json.load(open(W + 'aiuto.json')); en = json.load(open(W + 'lingua/en/aiuto.json'))
b_it = it['sezioni'][0]['blocchi'][1]; b_en = en['sezioni'][0]['blocchi'][1]
c_it = it['sezioni'][12]['blocchi'][0]; c_en = en['sezioni'][12]['blocchi'][0]
add_it = " I casi sono collegati ai capitoli del curriculum europeo di formazione in radiologia (European Training Curriculum for Radiology dell'ESR, aggiornamento 2025): i capitoli si vedono sotto il titolo del caso, nella correzione, nella bibliografia del caso e nel Programma."
add_en = " Cases are linked to the chapters of the ESR European Training Curriculum for Radiology (2025 update): the chapters appear under the case title, in the correction, in the case bibliography and in the Curriculum page."
chi_it = " L'organizzazione dei casi segue il curriculum europeo di formazione in radiologia dell'ESR (European Society of Radiology, aggiornamento 2025); la corrispondenza tra casi e capitoli è una proposta di radio-quiz, da rivedere con i docenti."
chi_en = " Cases are organised following the ESR (European Society of Radiology) European Training Curriculum for Radiology, 2025 update; the mapping between cases and chapters is radio-quiz's own proposal, to be reviewed with the teachers."
J = lambda x: json.dumps(x, ensure_ascii=False)[1:-1]
guida(W + 'aiuto.json', [(J(b_it), J(b_it + add_it)), (J(c_it), J(c_it + chi_it))])
guida(W + 'lingua/en/aiuto.json', [(J(b_en), J(b_en + add_en)), (J(c_en), J(c_en + chi_en))])

# ---- style.css
c = open(W + 'style.css').read()
c = sost(c, '.riferimenti-caso .esr-caso{margin:6px 0 0}', '.riferimenti-caso .esr-caso{margin:6px 0 0}\n#q-esr.esr-prima{margin:-4px 0 8px;color:var(--muted)}')
open(W + 'style.css', 'w').write(c)
print('ok')
