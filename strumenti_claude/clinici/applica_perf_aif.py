# applica_perf_aif.py (6/12/2026): scelta dei vasi robusta al rumore su una perfusione vera (UniToBrain MOL-003: 89 tempi,
# pixel 0,49 mm, 80 kV). Prima i picchi di rumore di un solo tempo passavano la soglia di 50 HU e diventavano l'AIF
# (Tmax ≈ 0 ovunque, CBF 1 mL/100 g/min). Ora i candidati si valutano sulla curva mediata su 3 tempi e devono restare
# sopra metà picco per almeno 3 s (un bolo vero dura così; il rumore no).
import sys
W = sys.argv[1] if len(sys.argv) > 1 else '/Volumes/Caloggero/piattaforma-quiz/cloud/web'
def rep(p, a, b):
    s = open(p).read(); assert s.count(a) == 1, (p, a[:80]); open(p, 'w').write(s.replace(a, b))
F = f'{W}/clinici-calcoli.js'
rep(F, """    const y = deltaG[s].at(q); let pk = -Infinity, tp = 0, area = 0;
    for (let t = 0; t < T; t++) { if (y[t] > pk) { pk = y[t]; tp = tempi[t]; } if (t) area += (y[t] + y[t - 1]) / 2 * (tempi[t] - tempi[t - 1]); }
    if (pk < 50) continue;
    let larg = 0; for (let t = 0; t < T; t++) if (y[t] > pk / 2) larg += (tempi[Math.min(T - 1, t + 1)] - tempi[Math.max(0, t - 1)]) / 2;""",
"""    const y0 = deltaG[s].at(q), y = new Float64Array(T);   // media su 3 tempi: un picco di rumore isolato non passa
    for (let t = 0; t < T; t++) y[t] = (y0[Math.max(0, t - 1)] + y0[t] + y0[Math.min(T - 1, t + 1)]) / 3;
    let pk = -Infinity, tp = 0, area = 0;
    for (let t = 0; t < T; t++) { if (y[t] > pk) { pk = y[t]; tp = tempi[t]; } if (t) area += (y[t] + y[t - 1]) / 2 * (tempi[t] - tempi[t - 1]); }
    if (pk < 50) continue;
    let larg = 0; for (let t = 0; t < T; t++) if (y[t] > pk / 2) larg += (tempi[Math.min(T - 1, t + 1)] - tempi[Math.max(0, t - 1)]) / 2;
    if (larg < 3) continue;                                  // un bolo vero resta sopra metà picco per qualche secondo""")
print('ok')
# acquisizioni lunghe (oltre 60 s, con il ricircolo del contrasto): la deconvoluzione circolante vuole curve che tornino
# verso la base. Si analizza fino a 45 s dopo il picco dell'AIF (primo passaggio e coda del tessuto in ritardo), poi si ricalcola.
rep(F, "  let aif = curvaMedia(aifC); const vof = vofC.length ? curvaMedia(vofC) : null;",
"""  let aif = curvaMedia(aifC); const vof = vofC.length ? curvaMedia(vofC) : null;
  if (!opz._finestra && opz.finestra !== false && tempi[T - 1] > 60) {   // solo acquisizioni lunghe (> 60 s)
    let ip = 0; for (let t = 1; t < T; t++) if (aif[t] > aif[ip]) ip = t;
    const Tn = tempi.findIndex((x) => x > tempi[ip] + (opz.dopoPicco ?? 45));
    if (Tn >= 12 && Tn < T) return perfusione(strati.map((s) => ({ ...s, frames: s.frames.slice(0, Tn), tempi: s.tempi.slice(0, Tn) })), W, H, { ...opz, _finestra: tempi[Tn - 1] });
  }""")
rep(F, "  return { w, h, riduzione: r, mappe, aif, vof, scalaAif: scala, taratura, tempi, dt, aifVoxel: aifC, vofVoxel: vofC, cbfSano,",
       "  return { w, h, riduzione: r, mappe, aif, vof, scalaAif: scala, taratura, tempi, dt, aifVoxel: aifC, vofVoxel: vofC, cbfSano, finestra: opz._finestra ?? null,")
rep(f'{W}/strumenti-clinici.js', "      ${r.scalaAif !== 1 ? `<p class=\"small muted\">AIF riscalata",
       "      ${r.finestra ? `<p class=\"small muted\">Acquisizione lunga: analisi sui primi ${v1(r.finestra, 0)} s (fino a 45 s dopo il picco dell'AIF), prima del ricircolo del contrasto.</p>` : ''}\n      ${r.scalaAif !== 1 ? `<p class=\"small muted\">AIF riscalata")
print('ok finestra')
# vasi plausibili: picco tra l'arrivo del contrasto nel tessuto e il picco del tessuto (l'arteria arriva prima, la vena
# dopo), larghezza a metà altezza 3-20 s (arteria) o fino a 30 s (vena), picco < 1000 HU, e la curva deve scendere sotto il
# 60% del picco prima della fine: i bordi dell'osso che si spostano col movimento della testa danno curve lunghe e altissime
rep(F, "    if (larg < 3) continue;                                  // un bolo vero resta sopra metà picco per qualche secondo",
"""    if (larg < 3 || larg > 30 || pk > 1000 || y[T - 1] > pk * 0.6) continue;   // un bolo vero: qualche secondo, poi scende""")
rep(F, "  const tps = cand.map((c) => c.tp).sort((a, b) => a - b), tPrecoce = tps[Math.floor(tps.length * 0.25)];\n  const aifC = cand.filter((c) => c.tp <= tPrecoce)",
"""  let ipm = 0; for (let t = 1; t < T; t++) if (media[t] > media[ipm]) ipm = t;
  const tArr = tempi[Math.max(0, arrivo - 1)], tPiccoTess = tempi[ipm];
  const plaus = cand.filter((c) => c.tp >= tArr - 3 && c.tp <= tPiccoTess + 15);
  if (plaus.length >= 10) cand.splice(0, cand.length, ...plaus);
  const tps = cand.map((c) => c.tp).sort((a, b) => a - b), tPrecoce = tps[Math.floor(tps.length * 0.25)];
  const aifC = cand.filter((c) => c.tp <= tPrecoce && c.larg <= 20)""")
print('ok vasi')
