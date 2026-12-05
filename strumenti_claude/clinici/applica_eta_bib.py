# applica_eta_bib.py (5/12/2026): riferimenti alla letteratura nel pannello dell'età ossea (metodo, atlante, uso clinico).
import sys
W = sys.argv[1] if len(sys.argv) > 1 else '/Volumes/Caloggero/piattaforma-quiz/cloud/web'
def rep(p, a, b):
    s = open(p).read(); assert s.count(a) == 1, (p, a[:80]); open(p, 'w').write(s.replace(a, b))
F = f'{W}/strumenti-clinici.js'
rep(F, "export const METODO_ETA = ",
"""// bibliografia mostrata nel pannello (testo, DOI): il metodo di riferimento, l'atlante usato, l'uso clinico e i limiti
export const BIBLIO_ETA = [
  ['Greulich W.W., Pyle S.I. Radiographic Atlas of Skeletal Development of the Hand and Wrist. 2ª ed. Stanford University Press, 1959 (metodo di riferimento, mano intera).', ''],
  ['Nagy E. et al. A pediatric wrist trauma X-ray dataset (GRAZPEDWRI-DX) for machine learning. Sci Data 2022;9:222 (immagini dell\\'atlante del polso).', '10.1038/s41597-022-01328-z'],
  ['Martin D.D. et al. The use of bone age in clinical practice – part 1. Horm Res Paediatr 2011;76:1-9 (uso clinico, metodi e limiti).', '10.1159/000329372'],
];
export const METODO_ETA = """)
rep(F, """    <p class="small muted">Atlante costruito con radiografie del polso senza fratture""",
"""    <details class="small"><summary>Bibliografia</summary><ol>${BIBLIO_ETA.map(([t, d]) => `<li>${A.esc(t)}${d ? ` <a href="https://doi.org/${d}" target="_blank" rel="noopener">doi:${d}</a>` : ''}</li>`).join('')}</ol></details>
    <p class="small muted">Atlante costruito con radiografie del polso senza fratture""")
# il giudizio: soglie indicative con il riferimento
rep(F, "      : `${r.diff > 0 ? 'avanzata' : 'ritardata'} di ${String(a).replace('.', ',')} anni: differenza significativa (oltre circa 2 deviazioni standard)`;",
       "      : `${r.diff > 0 ? 'avanzata' : 'ritardata'} di ${String(a).replace('.', ',')} anni: differenza probabilmente significativa (oltre circa 2 deviazioni standard; Martin et al. 2011)`;")
print('ok')
# deviazione standard: circa 1 anno nell'età scolare (Zhang et al. 2013, BoneXpert, Greulich e Pyle)
rep(F, "differenza probabilmente significativa (oltre circa 2 deviazioni standard; Martin et al. 2011)`;",
       "differenza probabilmente significativa (oltre circa 2 deviazioni standard; Zhang et al. 2013)`;")
rep(F, "  ['Martin D.D. et al. The use of bone age in clinical practice – part 1. Horm Res Paediatr 2011;76:1-9 (uso clinico, metodi e limiti).', '10.1159/000329372'],",
       "  ['Martin D.D. et al. The use of bone age in clinical practice – part 1. Horm Res Paediatr 2011;76:1-9 (uso clinico, metodi e limiti).', '10.1159/000329372'],\n  ['Zhang S.Y. et al. Automated determination of bone age in a modern Chinese population. ISRN Radiol 2013:874570 (deviazione standard tra età ossea di Greulich e Pyle ed età anagrafica: circa 1 anno nell\\'età scolare).', '10.5402/2013/874570'],")
print('ok sd')
