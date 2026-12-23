# Correzione delle segmentazioni nel visualizzatore 2D (16/12/2026): pennello e gomma 3D, interpolazione, isole, STL
import json, os, sys
W = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'piattaforma-quiz', 'cloud', 'web')
W = os.path.normpath(sys.argv[1] if len(sys.argv) > 1 else W)

def sost(testo, vecchio, nuovo, n=1):
    c = testo.count(vecchio)
    assert c == n, (vecchio[:80], c)
    return testo.replace(vecchio, nuovo)

# ---------------------------------------------------------------- app.js
f = os.path.join(W, 'app.js'); s = open(f, encoding='utf8').read()
s = sost(s, "import * as AE from './atlante-encefalo.js';",
 "import * as MM from './maschere-modifica.js';   // 16/12: pennello e gomma, interpolazione, isole, STL delle segmentazioni\nimport * as AE from './atlante-encefalo.js';")
# scelta dello strumento: cursore e pannello
s = sost(s, "|| V.tool === 'collega' || V.tool === 'anca' ? 'crosshair'", "|| V.tool === 'collega' || V.tool === 'anca' || V.tool === 'pennello' ? 'crosshair'")
s = sost(s, "  $('#calcio-pannello').hidden = V.tool !== 'calcio' && !CAC.lesioni.length; if (V.tool === 'calcio') { stopCine(); pannelloCalcio(); }\n",
 "  $('#calcio-pannello').hidden = V.tool !== 'calcio' && !CAC.lesioni.length; if (V.tool === 'calcio') { stopCine(); pannelloCalcio(); }\n"
 "  $('#seg-pannello').hidden = V.tool !== 'pennello'; if (V.tool === 'pennello') { stopCine(); pannelloSeg(); } else SEG.cursore = null;\n")
# pointerdown
s = sost(s, "  if (tool === 'volume') { volumeDa(k, pt); return; }\n",
 "  if (tool === 'volume') { volumeDa(k, pt); return; }\n"
 "  if (tool === 'pennello' && e.button === 0) { if (e.ctrlKey || e.metaKey) tieniParteSeg(k, pt).catch((err) => avvisoBreve(err.message)); else inizioPennello(k, pt, e); return; }\n")
# pointermove: cursore del pennello e tratto
s = sost(s, "  if (!drag) return;\n  if (drag.tool === 'loc') {",
 "  if (V.tool === 'pennello' && p.img) { SEG.cursore = { k, q: aImmagine(geometriaDi(k), e.clientX - r.left, e.clientY - r.top) }; if (!drag) disegnaPresto(); }\n"
 "  if (!drag) return;\n"
 "  if (drag.tool === 'pennello') { if (SEG.lavoro && SEG.cursore?.k === drag.k) colpoPennello(SEG.cursore.q); return; }\n"
 "  if (drag.tool === 'loc') {")
# pointerup
s = sost(s, "  fineTocco(e);\n  if (drag?.tool === 'loc') {",
 "  fineTocco(e);\n  if (drag?.tool === 'pennello') { drag = null; finePennello().catch((err) => avvisoBreve(err.message)); return; }\n  if (drag?.tool === 'loc') {")
# tasti [ ] per il raggio
s = sost(s, "  if (lenteAttiva() && (e.key === '[' || e.key === ']')) {",
 "  if (V.tool === 'pennello' && (e.key === '[' || e.key === ']')) { SEG.r = Math.max(0.5, Math.min(40, +(SEG.r * (e.key === ']' ? 1.25 : 0.8)).toFixed(1))); pannelloSeg(); disegna(); e.preventDefault(); return; }\n"
 "  if (lenteAttiva() && (e.key === '[' || e.key === ']')) {")
# cursore del pennello sopra le immagini
s = sost(s, "function disegnaVolumi(k, g) {\n  const p = P(k);\n",
 "function disegnaVolumi(k, g) {\n  const p = P(k);\n  disegnaCursoreSeg(k, g);\n")
# esportazione STL nel dialogo di esportazione
s = sost(s, "  } else if (cosa === 'seg') {",
 "  } else if (cosa === 'stl') {\n"
 "    st('Preparo la superficie per la stampa 3D…'); const fl = await esportaSTL();\n"
 "    if (fl.length === 1) scarica(new Blob([fl[0].dati], { type: 'model/stl' }), `${base}_${fl[0].nome}`); else scarica(creaZip(fl), `${base}_superfici_stl.zip`);\n"
 "    st(`${fl.length === 1 ? 'Superficie salvata' : fl.length + ' superfici salvate'} in STL (millimetri, coordinate del paziente): si apre nei programmi di stampa 3D e in 3D Slicer. Non è un dispositivo medico.`);\n"
 "  } else if (cosa === 'seg') {")

BLOCCO = r'''
// ---------------------------------------------------------------- correzione delle segmentazioni (16/12/2026)
// Pennello e gomma sui volumi (strumento «Volume» o disegnati da zero), su un disco o su una sfera 3D in mm;
// interpolazione di forma tra le immagini disegnate; rimozione delle isole (componenti connesse in 3D);
// superficie STL per la stampa 3D. Calcoli in maschere-modifica.js, tutto nel browser. L'esportazione (STL, DICOM SEG)
// solo nel visualizzatore scaricabile, come le altre (esportaPermesso).
const SEG = { r: 4, gomma: false, sfera: true, sel: null, storia: [], cursore: null, lavoro: null };
const volumiSerieSeg = (si) => (V.volumi || []).filter((v) => v.sIdx === si && !v.pet);
function volumeSeg(k = V.attivo) {
  const p = P(k); if (SEG.sel === -1) return null;
  let v = V.volumi?.[SEG.sel];
  if (!v || v.sIdx !== p.sIdx || v.pet) { const l = volumiSerieSeg(p.sIdx); v = l[l.length - 1] || null; SEG.sel = v ? V.volumi.indexOf(v) : null; }
  return v;
}
// distanza tra le immagini lungo la normale (dalle posizioni già lette), altrimenti lo spessore
function passoSeg(p, idx) {
  const a = p.frames[idx]?.pos, j = idx + 1 < p.frames.length ? idx + 1 : idx - 1, b = p.frames[j]?.pos, iop = p.img?.iop;
  if (a && b && iop) { const n = normaleDi(iop), d = Math.abs((b[0] - a[0]) * n[0] + (b[1] - a[1]) * n[1] + (b[2] - a[2]) * n[2]) / Math.abs(j - idx); if (d > 1e-3) return d; }
  return p.img?.spessore || 1;
}
let presto = 0;
function disegnaPresto() { if (presto) return; presto = requestAnimationFrame(() => { presto = 0; disegna(); }); }
function disegnaCursoreSeg(k, g) {
  const c = SEG.cursore, p = P(k); if (V.tool !== 'pennello' || !c || c.k !== k || !p.img) return;
  const q = aSchermo(g, c.q), s = aSchermo(g, { x: c.q.x + SEG.r / (p.img.spCol || 1), y: c.q.y }), rr = Math.max(2, Math.hypot(s.x - q.x, s.y - q.y));
  const gomma = SEG.lavoro ? SEG.lavoro.gomma : SEG.gomma;
  ctx.save(); ctx.strokeStyle = gomma ? '#7fd3ff' : '#ff9a5a'; ctx.lineWidth = 1.5; ctx.setLineDash(gomma ? [4, 3] : []);
  ctx.beginPath(); ctx.arc(q.x, q.y, rr, 0, Math.PI * 2); ctx.stroke(); ctx.restore();
}
function inizioPennello(k, pt, e) {
  const p = P(k);
  if (!p.img || p.img.rgb) { avvisoBreve('Pennello e gomma lavorano sulle immagini in scala di grigi (TC, RM, PET, ecografia, radiografia)'); return; }
  let v = volumeSeg(k);
  const gomma = SEG.gomma !== !!e.altKey;
  if (!v) {
    if (gomma) { avvisoBreve('Nessuna segmentazione da cancellare in questa serie: disegna con il pennello o usa lo strumento «Volume»'); return; }
    const st = studioDi(V.serie[p.sIdx]);
    v = { sIdx: p.sIdx, k, maschere: new Map(), vol: 0, media: 0, sconfina: false, estensione: 0, unita: unita(p.img), pet: null, diametro: 0, studio: st.id, data: st.data, idx: p.idx, x: Math.round(pt.x), y: Math.round(pt.y), _cv: new Map(), manuale: true };
    V.volumi.push(v); SEG.sel = V.volumi.length - 1;
  }
  v.passo ||= passoSeg(p, p.idx);
  SEG.storia.push({ v, maschere: new Map(v.maschere), idx: v.idx, x: v.x, y: v.y }); if (SEG.storia.length > 30) SEG.storia.shift();
  v.maschere = new Map([...v.maschere].map(([j, l]) => [j, new Set(l)]));
  SEG.lavoro = { v, k, ultimo: pt, gomma };
  drag = { tool: 'pennello', k };
  colpoPennello(pt);
}
function colpoPennello(pt) {
  const L = SEG.lavoro, p = P(L.k), im = p.img; if (!im) return;
  const cambiate = MM.tratto(L.v.maschere, L.ultimo, pt, { idx: p.idx, raggioMm: SEG.r, sx: im.spCol || 1, sy: im.spRow || 1, passo: L.v.passo, cols: im.cols, rows: im.rows, nFette: p.frames.length, gomma: L.gomma, sfera: SEG.sfera, insiemi: true });
  L.ultimo = pt; for (const j of cambiate) L.v._cv.delete(j);
  disegnaPresto();
}
async function finePennello() {
  const L = SEG.lavoro; SEG.lavoro = null; if (!L) return;
  MM.ordina(L.v.maschere); await ricalcolaSeg(L.v);
}
// volume, media, estensione, diametro e RECIST dopo una correzione; un volume svuotato si toglie
async function ricalcolaSeg(v) {
  v._cv = new Map(); MM.ordina(v.maschere);
  const i = V.volumi.indexOf(v);
  if (!v.maschere.size) { if (i >= 0) V.volumi.splice(i, 1); togliRecistSeg(v); SEG.sel = null; disegnaVolumiLista(); pannelloSeg(); disegna(); return; }
  const vis = visibili().find(([q]) => q.sIdx === v.sIdx && q.img)?.[0], p = vis || await pannelloDi(v.sIdx);
  const idxs = [...v.maschere.keys()], im0 = await immagineDi(p, idxs[0]);
  let vox = 0, somma = 0, best = idxs[0];
  for (const j of idxs) { const im = await immagineDi(p, j), l = v.maschere.get(j); if (l.length > v.maschere.get(best).length) best = j; for (const q of l) { somma += im.pix[q] * im.slope + im.inter; vox++; } }
  v.passo = passoSeg(p, idxs[0]) || v.passo || 1;
  v.vol = vox * (im0.spCol || 1) * (im0.spRow || 1) * v.passo / 1000; v.media = somma / vox;
  v.estensione = (idxs[idxs.length - 1] - idxs[0] + 1) * v.passo; v.diametro = diametroMaschere(v.maschere, im0); v.sconfina = false; v.manuale = true;
  if (!v.maschere.has(v.idx)) { const l = v.maschere.get(best); let sx = 0, sy = 0; for (const q of l) { sx += q % im0.cols; sy += (q / im0.cols) | 0; } v.idx = best; v.x = Math.round(sx / l.length); v.y = Math.round(sy / l.length); }
  togliRecistSeg(v);
  const rc = recistDaMaschere(v.maschere, im0);
  if (rc) { const key = `${v.sIdx}:${rc.j}`, m = { tipo: 'recist', a: rc.a, b: rc.b, auto: true, sp: [im0.spCol, im0.spRow] }; (V.misure[key] = V.misure[key] || []).push(m); v.recist = rc; v.recistMisura = m; }
  disegnaVolumiLista(); pannelloSeg(); disegna();
}
function togliRecistSeg(v) {
  if (!v.recist) return;
  const key = `${v.sIdx}:${v.recist.j}`, l = V.misure[key]; v.recist = null; if (!l) return;
  const n = l.findIndex((m) => m === v.recistMisura || (m.auto && m.tipo === 'recist' && m.a?.x === v.recist?.a?.x));
  if (n >= 0) l.splice(n, 1);
}
function annullaSeg() {
  const u = SEG.storia.pop(); if (!u) { avvisoBreve('Niente da annullare'); return; }
  const { v } = u; v.maschere = u.maschere; v.idx = u.idx; v.x = u.x; v.y = u.y;
  if (!V.volumi.includes(v) && v.maschere.size) { V.volumi.push(v); SEG.sel = V.volumi.length - 1; }
  ricalcolaSeg(v).catch((err) => avvisoBreve(err.message));
}
async function interpolaSeg() {
  const v = volumeSeg(); if (!v) { avvisoBreve('Disegna prima la lesione su almeno due immagini non vicine'); return; }
  const p = P(), im = p.img;
  SEG.storia.push({ v, maschere: new Map(v.maschere), idx: v.idx, x: v.x, y: v.y });
  const n = MM.interpolaFette(v.maschere, im.cols, im.rows);
  if (!n.length) { SEG.storia.pop(); avvisoBreve('Nessun salto da riempire: disegna la lesione ogni 3–5 immagini, lasciando vuote quelle in mezzo, e premi di nuovo'); return; }
  await ricalcolaSeg(v); avvisoBreve(`Riempite ${n.length} immagini tra quelle disegnate: controllale scorrendo e correggi con pennello e gomma.`);
}
async function isoleSeg(seme = null) {
  const v = volumeSeg(); if (!v) { avvisoBreve('Nessuna segmentazione in questa serie'); return; }
  SEG.storia.push({ v, maschere: new Map(v.maschere), idx: v.idx, x: v.x, y: v.y });
  const tolti = MM.rimuoviIsole(v.maschere, P().img.cols, { seme });
  if (!tolti) { SEG.storia.pop(); avvisoBreve('La segmentazione è già tutta in un pezzo'); return; }
  await ricalcolaSeg(v); avvisoBreve(`Tolti ${tolti} pixel staccati dalla parte ${seme ? 'cliccata' : 'più grande'}.`);
}
async function tieniParteSeg(k, pt) {
  const p = P(k), x = Math.floor(pt.x), y = Math.floor(pt.y), i = y * p.img.cols + x, v = volumeSeg(k);
  if (!v || !(v.maschere.get(p.idx) || []).includes(i)) { avvisoBreve('Ctrl (⌘) + clic dentro la parte colorata da tenere'); return; }
  await isoleSeg({ idx: p.idx, i });
}
// superficie STL di ogni volume (non PET) in coordinate del paziente, mm
async function esportaSTL() {
  if (!esportaPermesso()) throw new Error('esportazione disponibile solo nel visualizzatore scaricabile');
  const l = (V.volumi || []).filter((v) => !v.pet && v.maschere.size); if (!l.length) throw new Error('nessun volume da salvare (strumenti «Volume» o «Pennello e gomma»)');
  const out = [];
  for (const [n, v] of l.entries()) {
    const p = await pannelloDi(v.sIdx), idxs = [...v.maschere.keys()].sort((a, b) => a - b), im0 = await immagineDi(p, idxs[0]);
    const lo = Math.max(0, idxs[0] - 4), hi = Math.min(p.frames.length - 1, idxs[idxs.length - 1] + 4), pos = [];
    for (let j = lo; j <= hi; j++) { const im = await immagineDi(p, j); if (im?.ipp) pos.push([j, im.ipp]); }
    const passo = v.passo || passoSeg(p, idxs[0]), nrm = im0.iop ? normaleDi(im0.iop) : [0, 0, 1];
    const [jf, a] = pos[0] || [idxs[0], [0, 0, 0]], [jl, b] = pos[pos.length - 1] || [jf, a];
    const d = jl > jf ? [0, 1, 2].map((c) => (b[c] - a[c]) / (jl - jf)) : nrm.map((c) => c * passo), noti = new Map(pos);
    const geom = { cols: im0.cols, rows: im0.rows, riga: im0.iop ? im0.iop.slice(0, 3) : [1, 0, 0], col: im0.iop ? im0.iop.slice(3, 6) : [0, 1, 0], sx: im0.spCol || 1, sy: im0.spRow || 1,
      nFette: p.frames.length, ipp: (j) => noti.get(j) || [0, 1, 2].map((c) => a[c] + d[c] * (j - jf)) };
    const sup = MM.superficie(v.maschere, geom, { liscia: 1 });
    out.push({ nome: `volume${n + 1}_serie${v.sIdx + 1}.stl`, dati: new Uint8Array(MM.stlBinario(sup.triangoli)) });
  }
  return out;
}
function pannelloSeg() {
  const box = $('#seg-pannello'); if (!box || box.hidden) return;
  const p = P(), si = p.sIdx, l = volumiSerieSeg(si), v = volumeSeg();
  const opz = l.map((x) => { const i = V.volumi.indexOf(x); return `<option value="${i}"${x === v ? ' selected' : ''}>Volume ${i + 1} · ${virgola(x.vol, 2)} cm³</option>`; }).join('') + `<option value="-1"${!v ? ' selected' : ''}>Nuova segmentazione</option>`;
  box.innerHTML = `<div class="riga eco-testa"><b>Pennello e gomma</b><span style="flex:1"></span><button id="seg-chiudi" class="small" title="Chiudi">✕</button></div>
    <div class="eco-scelte"><select id="seg-vol" title="Segmentazione da correggere">${opz}</select>
      <label class="check"><input type="radio" name="seg-modo" value="p"${SEG.gomma ? '' : ' checked'}> Pennello</label><label class="check"><input type="radio" name="seg-modo" value="g"${SEG.gomma ? ' checked' : ''}> Gomma</label></div>
    <div class="riga"><span class="small">Raggio</span><input type="range" id="seg-r" min="0.5" max="40" step="0.5" value="${SEG.r}" style="flex:1"><b class="small">${virgola(SEG.r, 1)} mm</b></div>
    <label class="check small"><input type="checkbox" id="seg-sfera"${SEG.sfera ? ' checked' : ''}> Sfera 3D: anche le immagini vicine</label>
    <div class="eco-scelte"><button id="seg-interpola" title="Interpolazione di forma tra le immagini disegnate: disegna la lesione ogni 3–5 immagini e riempi quelle in mezzo">Interpola tra le immagini</button><button id="seg-isole" title="Tiene solo la parte più grande (componenti connesse in 3D). Ctrl (⌘) + clic tiene la parte cliccata">Togli le isole</button><button id="seg-annulla" title="Annulla l'ultima correzione">Annulla</button></div>
    ${esportaPermesso() ? '<div class="eco-scelte"><button id="seg-stl" title="Superficie per la stampa 3D, in millimetri">STL per la stampa 3D</button><button id="seg-dcm" title="Segmentazione DICOM (SEG) per 3D Slicer, OHIF e altri visualizzatori">DICOM SEG</button></div>' : '<p class="small muted">STL e DICOM SEG si salvano dal visualizzatore scaricabile.</p>'}
    ${v ? `<p class="small"><b>${virgola(v.vol, 2)} cm³</b> (${Math.round(v.vol * 1000)} mm³) · ${v.maschere.size} immagini · media ${valore({ suv: v.unita === ' SUV' }, v.media)}${v.unita}</p>` : ''}
    <p class="small muted">Trascina per disegnare; Alt + trascina per cancellare; [ e ] cambiano il raggio.</p>`;
  $('#seg-chiudi').onclick = () => { const sc = qs1('#barra-2d [data-tool="scroll"]') || qs1('[data-tool="scroll"]'); if (sc) sc.click(); else box.hidden = true; };
  $('#seg-vol').onchange = (e) => { SEG.sel = +e.target.value; pannelloSeg(); };
  box.querySelectorAll('input[name="seg-modo"]').forEach((x) => { x.onchange = () => { SEG.gomma = x.value === 'g'; disegna(); }; });
  $('#seg-r').oninput = (e) => { SEG.r = +e.target.value; e.target.nextElementSibling.textContent = `${virgola(SEG.r, 1)} mm`; disegna(); };
  $('#seg-sfera').onchange = (e) => { SEG.sfera = e.target.checked; };
  $('#seg-interpola').onclick = () => interpolaSeg().catch((err) => avvisoBreve(err.message));
  $('#seg-isole').onclick = () => isoleSeg().catch((err) => avvisoBreve(err.message));
  $('#seg-annulla').onclick = annullaSeg;
  const base = () => slug(CL.studio?.caso.titolo || 'esame');
  if ($('#seg-stl')) $('#seg-stl').onclick = async () => { try { const fl = await esportaSTL(); if (fl.length === 1) scarica(new Blob([fl[0].dati], { type: 'model/stl' }), `${base()}_${fl[0].nome}`); else scarica(creaZip(fl), `${base()}_superfici_stl.zip`); } catch (err) { avvisoBreve(err.message); } };
  if ($('#seg-dcm')) $('#seg-dcm').onclick = async () => { try { const fl = await esportaSEG(); if (fl.length === 1) scarica(new Blob([fl[0].dati], { type: 'application/dicom' }), `${base()}_segmentazione.dcm`); else scarica(creaZip(fl), `${base()}_segmentazioni.zip`); } catch (err) { avvisoBreve(err.message); } };
}
'''
s = sost(s, "\n// ---------------------------------------------------------------- lesione seguita nel tempo\n", BLOCCO + "\n// ---------------------------------------------------------------- lesione seguita nel tempo\n")
open(f, 'w', encoding='utf8').write(s)

# ---------------------------------------------------------------- index.html
f = os.path.join(W, 'index.html'); h = open(f, encoding='utf8').read()
i = h.index('<button data-tool="volume"'); j = h.index('</button>', i) + len('</button>')
PEN = ('\n            <button data-tool="pennello" class="ico" aria-label="Pennello e gomma" title="Pennello e gomma: disegna o correggi una segmentazione (anche in 3D), interpola tra le immagini, togli le isole; volume ricalcolato. STL e DICOM SEG dal visualizzatore scaricabile">'
       '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M18 3l3 3-9 9-3-3z"/><path d="M9 12c-2 0-4 1.5-4 4 0 2-1 3-2 3 2 1 6 1 7.5-1 1-1.3 1.5-2.5 1.5-3"/></svg></button>')
h = h[:j] + PEN + h[j:]
h = sost(h, '<div id="t2s-pannello" class="eco-pannello" hidden></div>', '<div id="t2s-pannello" class="eco-pannello" hidden></div>\n<div id="seg-pannello" class="eco-pannello" hidden></div>')
h = sost(h, '<label class="check"><input type="radio" name="ex-cosa" value="seg"> Volumi e calcificazioni come segmentazione DICOM (SEG) per 3D Slicer o altri visualizzatori</label>',
 '<label class="check"><input type="radio" name="ex-cosa" value="seg"> Volumi e calcificazioni come segmentazione DICOM (SEG) per 3D Slicer o altri visualizzatori</label>\n  <label class="check"><input type="radio" name="ex-cosa" value="stl"> Volumi come superficie STL per la stampa 3D</label>')
open(f, 'w', encoding='utf8').write(h)

# ---------------------------------------------------------------- traduzioni inglesi (en.json, una riga)
f = os.path.join(W, 'lingua', 'en.json'); en = json.load(open(f, encoding='utf8'))
nuove = {
 'Pennello e gomma': 'Brush and eraser',
 'Pennello e gomma: disegna o correggi una segmentazione (anche in 3D), interpola tra le immagini, togli le isole; volume ricalcolato. STL e DICOM SEG dal visualizzatore scaricabile':
   'Brush and eraser: draw or correct a segmentation (also in 3D), interpolate between images, remove islands; volume recalculated. STL and DICOM SEG from the downloadable viewer',
 'Volumi come superficie STL per la stampa 3D': 'Volumes as an STL surface for 3D printing',
 'Pennello': 'Brush', 'Gomma': 'Eraser', 'Raggio': 'Radius', 'Nuova segmentazione': 'New segmentation',
 'Segmentazione da correggere': 'Segmentation to correct',
 'Sfera 3D: anche le immagini vicine': '3D sphere: also the neighbouring images',
 'Interpola tra le immagini': 'Interpolate between images',
 'Interpolazione di forma tra le immagini disegnate: disegna la lesione ogni 3–5 immagini e riempi quelle in mezzo': 'Shape-based interpolation between the drawn images: draw the lesion every 3–5 images and fill the ones in between',
 'Togli le isole': 'Remove islands',
 'Tiene solo la parte più grande (componenti connesse in 3D). Ctrl (⌘) + clic tiene la parte cliccata': 'Keeps only the largest part (3D connected components). Ctrl (⌘) + click keeps the clicked part',
 'Annulla': 'Undo', "Annulla l'ultima correzione": 'Undo the last correction',
 'STL per la stampa 3D': 'STL for 3D printing', 'Superficie per la stampa 3D, in millimetri': 'Surface for 3D printing, in millimetres',
 'Segmentazione DICOM (SEG) per 3D Slicer, OHIF e altri visualizzatori': 'DICOM segmentation (SEG) for 3D Slicer, OHIF and other viewers',
 'STL e DICOM SEG si salvano dal visualizzatore scaricabile.': 'STL and DICOM SEG are saved from the downloadable viewer.',
 'Trascina per disegnare; Alt + trascina per cancellare; [ e ] cambiano il raggio.': 'Drag to draw; Alt + drag to erase; [ and ] change the radius.',
 'Niente da annullare': 'Nothing to undo',
 'Nessuna segmentazione in questa serie': 'No segmentation in this series',
 'La segmentazione è già tutta in un pezzo': 'The segmentation is already in one piece',
 'Disegna prima la lesione su almeno due immagini non vicine': 'First draw the lesion on at least two non-adjacent images',
 'Nessun salto da riempire: disegna la lesione ogni 3–5 immagini, lasciando vuote quelle in mezzo, e premi di nuovo': 'No gap to fill: draw the lesion every 3–5 images, leaving the ones in between empty, and press again',
 'Ctrl (⌘) + clic dentro la parte colorata da tenere': 'Ctrl (⌘) + click inside the coloured part to keep',
 'Pennello e gomma lavorano sulle immagini in scala di grigi (TC, RM, PET, ecografia, radiografia)': 'Brush and eraser work on greyscale images (CT, MRI, PET, ultrasound, radiography)',
 'Nessuna segmentazione da cancellare in questa serie: disegna con il pennello o usa lo strumento «Volume»': 'No segmentation to erase in this series: draw with the brush or use the «Volume» tool',
 'Preparo la superficie per la stampa 3D…': 'Preparing the surface for 3D printing…',
}
for k, v in nuove.items(): en.setdefault(k, v)
open(f, 'w', encoding='utf8').write(json.dumps(en, ensure_ascii=False))

# ---------------------------------------------------------------- service worker del visualizzatore scaricabile
f = os.path.join(W, 'client', 'sw.js'); w = open(f, encoding='utf8').read()
w = sost(w, "'/t2star.js', ", "'/t2star.js', '/maschere-modifica.js', ")
open(f, 'w', encoding='utf8').write(w)
print('ok')

# 2° passaggio: con il pennello, Alt + trascina è la gomma (non «collega») e i clic non afferrano le misure
f = os.path.join(W, 'app.js'); s = open(f, encoding='utf8').read()
if "'anca', 'pennello'].includes(V.tool)" not in s:
    s = sost(s, "!['eco', 'cmr', 'anatomia', 'volume', 'collega', 't2s', 'anca'].includes(V.tool)) {", "!['eco', 'cmr', 'anatomia', 'volume', 'collega', 't2s', 'anca', 'pennello'].includes(V.tool)) {")
    s = sost(s, "(e.altKey && !e.shiftKey && V.tool !== 'lente')))", "(e.altKey && !e.shiftKey && V.tool !== 'lente' && V.tool !== 'pennello')))")
    open(f, 'w', encoding='utf8').write(s)
if "geometriaDi(k), SEG, " not in s:
    s = sost(s, "window.__dbg = { geo: (k) => geometriaDi(k), ", "window.__dbg = { geo: (k) => geometriaDi(k), SEG, "); open(f, 'w', encoding='utf8').write(s)
# 3° passaggio: con il pennello i clic non afferrano i testi delle misure (il RECIST del volume sta sopra la lesione)
if "!MPR.attivo && V.tool !== 'pennello') { const et = etichettaSotto(" not in s:
    s = sost(s, "if (e.button === 0 && !e.shiftKey && !MPR.attivo) { const et = etichettaSotto(", "if (e.button === 0 && !e.shiftKey && !MPR.attivo && V.tool !== 'pennello') { const et = etichettaSotto(")
    open(f, 'w', encoding='utf8').write(s)
# 4° passaggio: il pannello si mette dalla parte opposta al riquadro attivo (come T2*) e si trascina dalla testa
if 'function posizionaPannelloSeg(' not in s:
    s = sost(s, "  if ($('#seg-dcm')) $('#seg-dcm').onclick =",
     "  box.querySelector('.eco-testa').onpointerdown = (e) => {\n"
     "    if (e.target.closest('button, a')) return;\n"
     "    const r0 = box.getBoundingClientRect(), dx = e.clientX - r0.left, dy = e.clientY - r0.top;\n"
     "    const muovi = (ev) => (SEG.spostato = true, Object.assign(box.style, { left: Math.max(0, Math.min(innerWidth - r0.width, ev.clientX - dx)) + 'px', top: Math.max(0, Math.min(innerHeight - 40, ev.clientY - dy)) + 'px', bottom: 'auto' }));\n"
     "    const fine = () => { removeEventListener('pointermove', muovi); removeEventListener('pointerup', fine); };\n"
     "    addEventListener('pointermove', muovi); addEventListener('pointerup', fine);\n"
     "  };\n"
     "  posizionaPannelloSeg();\n"
     "  if ($('#seg-dcm')) $('#seg-dcm').onclick =")
    s = sost(s, "function pannelloSeg() {\n",
     "function posizionaPannelloSeg(k = V.attivo) {\n"
     "  const box = $('#seg-pannello'); if (!box || box.hidden || SEG.spostato) return;\n"
     "  const cr = canvas.getBoundingClientRect(), R = rettangolo(k), w = Math.min(380, innerWidth - 28);\n"
     "  if (!cr.width || !R.w) return;\n"
     "  const aSinistra = cr.left + R.x + R.w / 2 <= cr.left + cr.width / 2 + 1, left = aSinistra ? cr.right - w - 14 : cr.left + 14;\n"
     "  Object.assign(box.style, { left: Math.round(Math.max(0, Math.min(innerWidth - w, left))) + 'px', top: '', bottom: '14px' });\n"
     "}\n"
     "function pannelloSeg() {\n")
    open(f, 'w', encoding='utf8').write(s)
# 5° passaggio: manuale (italiano e inglese), subito dopo il «Volume semiautomatico»
IT = ("Pennello e gomma (menu Altre misure): si disegna o si corregge una segmentazione, quella del Volume semiautomatico "
      "o una nuova. Il raggio è in millimetri (tasti [ e ]); con «Sfera 3D» il pennello agisce anche sulle immagini vicine. "
      "Alt + trascina cancella. «Interpola tra le immagini» riempie le immagini lasciate vuote tra due disegnate "
      "(interpolazione di forma): basta disegnare la lesione ogni 3–5 immagini. «Togli le isole» tiene solo la parte più grande; "
      "Ctrl (⌘) + clic tiene la parte cliccata. Volume, densità media e RECIST si ricalcolano dopo ogni correzione. "
      "Nel visualizzatore scaricabile la segmentazione si salva come DICOM SEG o come superficie STL per la stampa 3D "
      "(millimetri, coordinate del paziente); dalla piattaforma non si esporta.")
EN = ("Brush and eraser (More measurements menu): draw or correct a segmentation, the one from Semiautomatic volume "
      "or a new one. The radius is in millimetres ([ and ] keys); with «3D sphere» the brush also acts on the neighbouring images. "
      "Alt + drag erases. «Interpolate between images» fills the images left empty between two drawn ones "
      "(shape-based interpolation): drawing the lesion every 3–5 images is enough. «Remove islands» keeps only the largest part; "
      "Ctrl (⌘) + click keeps the clicked part. Volume, mean density and RECIST are recalculated after each correction. "
      "In the downloadable viewer the segmentation is saved as DICOM SEG or as an STL surface for 3D printing "
      "(millimetres, patient coordinates); it cannot be exported from the platform.")
for nome, testo in (('aiuto.json', IT), (os.path.join('lingua', 'en', 'aiuto.json'), EN)):
    f = os.path.join(W, nome); d = json.load(open(f, encoding='utf8'))
    b = d['sezioni'][6]['blocchi'][2]
    if testo not in b:
        b.insert(22, testo)
        open(f, 'w', encoding='utf8').write(json.dumps(d, ensure_ascii=False, indent=1) + '\n')
# 6° passaggio: modulepreload del nuovo modulo (importato da app.js)
f = os.path.join(W, 'index.html'); h = open(f, encoding='utf8').read()
if 'href="maschere-modifica.js"' not in h:
    h = sost(h, '<link rel="modulepreload" href="atlante-encefalo.js">', '<link rel="modulepreload" href="atlante-encefalo.js">\n<link rel="modulepreload" href="maschere-modifica.js">')
    open(f, 'w', encoding='utf8').write(h)
