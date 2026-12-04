# analizza.py (3/12/2026): metodi di volume dei noduli rispetto ai radiologi di LIDC (risultati_lidc.json).
# Quota entro ×1,5 e ×2 e mediana di |log2(stima/riferimento)| per: geometrico, riquadro della rete (con fattore K),
# e regole miste. Le regole si scelgono sui noduli pari e si verificano sui dispari.
import json, math, statistics as st, sys
R = [r for r in json.load(open(sys.argv[1] if len(sys.argv) > 1 else 'risultati_lidc.json')) if not r.get('errore')]
def ia(r, K=1.0):
    a = r.get('ia') or {}
    return math.pi / 6 * a['lati'][0] * a['lati'][1] * a['lati'][2] * K ** 3 if a.get('trovato') else None
def misto(r, K, soglia, peso=None):
    g, i = r.get('geo'), ia(r, K)
    if not i: return g
    if not g: return i
    if abs(math.log2(g / i)) > soglia: return i                     # stime lontane: vale la rete
    return g if peso is None else 2 ** ((1 - peso) * math.log2(g) + peso * math.log2(i))
def stat(f, righe):
    l = [abs(math.log2(v / r['ref'])) if (v := f(r)) else math.inf for r in righe]
    s = sorted(l); return (sum(x <= math.log2(1.5) for x in l), sum(x <= 1 for x in l), s[len(s) // 2], len(l))
def riga(nome, f, righe=R):
    a, b, m, n = stat(f, righe); print(f'{nome:34s} ×1,5 {a:3d}/{n}  ×2 {b:3d}/{n}  mediana |log2| {m:.2f}')
riga('geometrico (volumeDa)', lambda r: r.get('geo'))
sg = sorted(math.log2(r['geo'] / r['ref']) for r in R if r.get('geo')); print(f'  scarto con segno del geometrico (mediana log2): {sg[len(sg) // 2]:+.2f}')
si = sorted(math.log2(ia(r) / r['ref']) for r in R if ia(r)); print(f'  scarto con segno della rete K=1 (mediana log2): {si[len(si) // 2]:+.2f}')
cg = 2 ** -sorted(math.log2(r['geo'] / r['ref']) for r in R[0::2] if r.get('geo'))[len([1 for r in R[0::2] if r.get('geo')]) // 2]
riga(f'geometrico × {cg:.2f} (corr. sui pari), dispari', lambda r: r.get('geo') and r['geo'] * cg, R[1::2])
for K in (0.8, 0.9, 1.0): riga(f'rete, K={K}', lambda r, K=K: ia(r, K))
pari, dispari = R[0::2], R[1::2]
cand = [(K, s, p) for K in (0.8, 0.85, 0.9, 0.95, 1.0) for s in (0.5, 0.75, 1.0, 1.5) for p in (None, 0.5)]
best = min(cand, key=lambda c: (stat(lambda r: misto(r, *c), pari)[2], -stat(lambda r: misto(r, *c), pari)[1]))
print('scelta sui pari:', best)
riga('misto (pari, scelta)', lambda r: misto(r, *best), pari); riga('misto (dispari, verifica)', lambda r: misto(r, *best), dispari)
riga('geometrico (dispari)', lambda r: r.get('geo'), dispari); riga('rete K=1 (dispari)', lambda r: ia(r, 1.0), dispari)
riga('misto su tutti', lambda r: misto(r, *best))
# per fascia di dimensione
for lo, hi in ((0, 250), (250, 2000), (2000, 1e9)):
    g = [r for r in R if lo <= r['ref'] < hi]
    if g: print(f'— rif {lo}–{hi if hi < 1e9 else "∞"} mm³ ({len(g)}):'); riga('  geometrico', lambda r: r.get('geo'), g); riga('  rete K=1', lambda r: ia(r, 1.0), g); riga('  misto', lambda r: misto(r, *best), g)
