# 23/12/2026: l'albero coronarico con IA usava l'indice della fetta nel volume (ordinato lungo la normale) come indice
# dell'immagine nella serie. Nelle serie salvate dalla testa ai piedi (come le TC ImageCAS convertite) il contorno
# finiva nell'immagine speculare: atrio destro e parete toracica invece delle coronarie. volumeDi ora restituisce
# kSerie (fetta del volume → immagine della serie) e l'albero lo usa.
P = '/Volumes/Caloggero/piattaforma-quiz/cloud/web/app.js'
s = open(P, encoding='utf-8').read()
def sost(a, b, n=1):
    global s
    assert s.count(a) == n, (s.count(a), a[:80]); s = s.replace(a, b)
sost("""    if (frames.length > 900) { const passo = Math.ceil(frames.length / 900); frames = frames.filter((_, k) => k % passo === 0); }
    const fette = await decodificaAPezzi(frames, { suv: s.suv, paralleli: 8, avanza: (a, b) => avanza?.(a, b) });""",
"""    let orig = frames.map((_, k) => k);   // 23/12: indice dell'immagine nella serie, per riportare i risultati per fetta
    if (frames.length > 900) { const passo = Math.ceil(frames.length / 900); frames = frames.filter((_, k) => k % passo === 0); orig = orig.filter((_, k) => k % passo === 0); }
    const fette = await decodificaAPezzi(frames, { suv: s.suv, paralleli: 8, avanza: (a, b) => avanza?.(a, b) });
    fette.forEach((f, q) => { f.iSerie = orig[q]; });""")
sost("""    const dati = intero ? new Int16Array(W * H * N) : new Float32Array(W * H * N);
    for (let k = 0, j = 0; k < N; k++) {     // salti tra le fette: ogni posizione prende la fetta più vicina
      const z = d[0] + k * dz; while (j < fette.length - 1 && Math.abs(d[j + 1] - z) <= Math.abs(d[j] - z)) j++;
      const f = fette[j], o = k * W * H, px = f.pix, sl = f.slope, it = f.inter;""",
"""    const dati = intero ? new Int16Array(W * H * N) : new Float32Array(W * H * N), kSerie = new Int32Array(N);
    for (let k = 0, j = 0; k < N; k++) {     // salti tra le fette: ogni posizione prende la fetta più vicina
      const z = d[0] + k * dz; while (j < fette.length - 1 && Math.abs(d[j + 1] - z) <= Math.abs(d[j] - z)) j++;
      const f = fette[j], o = k * W * H, px = f.pix, sl = f.slope, it = f.inter; kSerie[k] = f.iSerie;""")
sost("""    const { pix, ...meta } = f0;""", """    const { pix, iSerie: _i0, ...meta } = f0;""")
sost("""    if (taglio.some((v) => v)) return raddrizzaTaglio({ si, W, H, N, dati, assi, sp: [f0.spCol, f0.spRow, dz], origine: fette[0].ipp, meta }, taglio);
    return { si, W, H, N, dati, assi, sp: [f0.spCol, f0.spRow, dz], origine: fette[0].ipp, taglio, meta };""",
"""    if (taglio.some((v) => v)) return raddrizzaTaglio({ si, W, H, N, dati, assi, sp: [f0.spCol, f0.spRow, dz], origine: fette[0].ipp, meta }, taglio);
    return { si, W, H, N, dati, assi, sp: [f0.spCol, f0.spRow, dz], origine: fette[0].ipp, taglio, meta, kSerie };""")
sost("""    if (!r.maschere.size) { avvisoBreve('La rete non ha trovato coronarie in questa serie (serve un\\'angio-TC coronarica con buon contrasto)'); return; }""",
"""    if (!r.maschere.size) { avvisoBreve('La rete non ha trovato coronarie in questa serie (serve un\\'angio-TC coronarica con buon contrasto)'); return; }
    // 23/12: le chiavi sono le fette del volume (ordinate lungo la normale): si riportano alle immagini della serie,
    // che possono essere salvate anche dalla testa ai piedi (prima il contorno finiva nell'immagine speculare)
    if (vol.kSerie) { const m = new Map(); for (const [k, l] of r.maschere) { const i = vol.kSerie[k]; m.set(i, m.has(i) ? [...new Set([...m.get(i), ...l])] : l); } r.maschere = m; }""")
open(P, 'w', encoding='utf-8').write(s); print('ok app.js')
# Nota (23/12, dopo il controllo del peso di app.js): la conversione delle chiavi è stata spostata in coronarie-ia.js (alberoCoronarico), in app.js resta solo kSerie in volumeDi.
