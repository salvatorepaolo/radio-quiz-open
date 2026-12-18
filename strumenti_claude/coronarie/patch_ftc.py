# Funzione del ventricolo sinistro dalla TC cardiaca multifase (17/12/2026): strumento «Funzione VS (TC)»
import json, os, sys
W = os.path.normpath(sys.argv[1]) if len(sys.argv) > 1 else os.path.normpath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'piattaforma-quiz', 'cloud', 'web'))

def sost(t, a, b, n=1):
    assert t.count(a) == n, (a[:80], t.count(a)); return t.replace(a, b)

f = os.path.join(W, 'app.js'); s = open(f, encoding='utf8').read()
if 'const FTC = ' not in s:
    s = sost(s, "import * as CORO from './coronarie.js';",
     "import * as CORO from './coronarie.js';\nimport * as FTC_M from './funzione-tc.js';   // 17/12: funzione del VS dalla TC multifase")
    s = sost(s, "|| V.tool === 'collega' || V.tool === 'anca' || V.tool === 'pennello' ? 'crosshair'", "|| V.tool === 'collega' || V.tool === 'anca' || V.tool === 'pennello' || V.tool === 'ftc' ? 'crosshair'")
    s = sost(s, "  $('#seg-pannello').hidden = V.tool !== 'pennello';",
     "  $('#ftc-pannello').hidden = V.tool !== 'ftc'; if (V.tool === 'ftc') { stopCine(); pannelloFtc(); }\n  $('#seg-pannello').hidden = V.tool !== 'pennello';")
    s = sost(s, "  if (tool === 'pennello' && e.button === 0) {",
     "  if (tool === 'ftc' && e.button === 0 && !e.shiftKey) { puntoFtc(k, pt); return; }\n  if (tool === 'pennello' && e.button === 0) {")
    s = sost(s, "  if (tool === 'eco' && e.button === 0 && !e.shiftKey) { puntoEco(k, pt, g); return; }",
     "  if (tool === 'eco' && e.button === 0 && !e.shiftKey) { puntoEco(k, pt, g); return; }")
    BLOCCO = r'''
// ---------------------------------------------------------------- funzione del VS dalla TC multifase (17/12/2026)
// Tre clic (centro della cavità, apice, centro della mitrale) in una fase; poi in ogni fase della stessa acquisizione
// (serie dello stesso studio con stessa geometria e percentuale del ciclo nella descrizione) la cavità con la crescita
// di regione a soglia sotto il piano mitralico (funzione-tc.js). VTD, VTS, gittata, frazione di eiezione.
const FTC = { punti: [], ris: null, lavoro: '', errore: '', altezza: null, peso: null, spostato: false };
const NOMI_FTC = ['centro del ventricolo sinistro', 'apice', 'centro della valvola mitrale'];
function puntoFtc(k, pt) {
  const p = P(k), img = p.img;
  if (!img?.iop || !img.ipp || img.modalita !== 'CT') { avvisoBreve('Funzione del VS: serve una TC cardiaca con mezzo di contrasto (immagini con posizione nota)'); return; }
  if (FTC.punti.length >= 3) FTC.punti = [];
  FTC.punti.push({ w: aPaziente(img, pt), sIdx: p.sIdx, idx: p.idx, x: pt.x, y: pt.y });
  FTC.ris = null; FTC.errore = '';
  pannelloFtc(); disegna();
}
function disegnaPuntiFtc(k, g) {
  if (V.tool !== 'ftc' || !FTC.punti.length) return;
  const p = P(k); if (!p.img?.ipp) return;
  FTC.punti.forEach((q, i) => {
    if (q.sIdx !== p.sIdx || q.idx !== p.idx) return;
    const s = aSchermo(g, { x: q.x, y: q.y }); ctx.save(); ctx.fillStyle = ['#ff6b5b', '#ffd23c', '#3ad1ff'][i]; ctx.beginPath(); ctx.arc(s.x, s.y, 5, 0, Math.PI * 2); ctx.fill();
    ctx.font = '12px system-ui'; ctx.fillText(['VS', 'apice', 'mitrale'][i], s.x + 8, s.y - 6); ctx.restore();
  });
}
// fasi: serie dello stesso studio, TC, stessa matrice e stesso numero di immagini della serie dei clic
function fasiFtc(si) {
  const s0 = V.serie[si], st = studioDi(s0).id, l = V.serie.map((s, i) => ({ s, i })).filter(({ s }) => studioDi(s).id === st && s.files.length === s0.files.length);
  const conFase = l.map(({ s, i }) => ({ i, fase: FTC_M.percentualeFase(s.descrizione) })).filter((x) => x.fase != null);
  return conFase.length >= 2 ? conFase.sort((a, b) => a.fase - b.fase) : [{ i: si, fase: FTC_M.percentualeFase(s0.descrizione) }];
}
// volume ritagliato attorno al ventricolo, in HU, da una serie (immagini assiali parallele)
async function volumeFtc(si, centro, raggio) {
  const p = await pannelloTemp(si), n = p.frames.length, im0 = await immagineDi(p, 0), im1 = await immagineDi(p, n - 1);
  const r = im0.iop.slice(0, 3), c = im0.iop.slice(3, 6), nrm = normaleDi(im0.iop);
  const z0w = (w) => (w[0] - im0.ipp[0]) * nrm[0] + (w[1] - im0.ipp[1]) * nrm[1] + (w[2] - im0.ipp[2]) * nrm[2];
  const passo = z0w(im1.ipp) / Math.max(1, n - 1); if (!(Math.abs(passo) > 1e-3)) throw new Error('immagini senza posizione diversa: serve una pila assiale');
  const pc = daPaziente(im0, centro), zc = z0w(centro) / passo;
  const rx = raggio / im0.spCol, ry = raggio / im0.spRow, rz = raggio / Math.abs(passo);
  const x0 = Math.max(0, Math.floor(pc.x - rx)), x1 = Math.min(im0.cols - 1, Math.ceil(pc.x + rx)), y0 = Math.max(0, Math.floor(pc.y - ry)), y1 = Math.min(im0.rows - 1, Math.ceil(pc.y + ry));
  const z0 = Math.max(0, Math.floor(zc - rz)), z1 = Math.min(n - 1, Math.ceil(zc + rz));
  const Wd = x1 - x0 + 1, Hd = y1 - y0 + 1, Dd = z1 - z0 + 1, dati = new Int16Array(Wd * Hd * Dd);
  for (let z = 0; z < Dd; z++) {
    const im = await immagineDi(p, z + z0); if (!im) continue;
    for (let y = 0; y < Hd; y++) for (let x = 0; x < Wd; x++) { const v = im.pix[(y + y0) * im.cols + x + x0] * im.slope + im.inter; dati[(z * Hd + y) * Wd + x] = Math.max(-1024, Math.min(3071, v)); }
    if (z % 20 === 0) { FTC.lavoro = `Serie «${V.serie[si].descrizione}»: immagine ${z + 1} di ${Dd}…`; pannelloFtc(); await pausa(0); }
  }
  p.cache?.clear?.();
  const mondo = (x, y, z) => { const t = (z + z0) * passo; return [0, 1, 2].map((q) => im0.ipp[q] + r[q] * (x + x0) * im0.spCol + c[q] * (y + y0) * im0.spRow + nrm[q] * t); };
  const aVoxel = (w) => { const d = [0, 1, 2].map((q) => w[q] - im0.ipp[q]); return [(d[0] * r[0] + d[1] * r[1] + d[2] * r[2]) / im0.spCol - x0, (d[0] * c[0] + d[1] * c[1] + d[2] * c[2]) / im0.spRow - y0, (d[0] * nrm[0] + d[1] * nrm[1] + d[2] * nrm[2]) / passo - z0]; };
  return { vol: { W: Wd, H: Hd, D: Dd, dati, mondo, aVoxel }, voxelMm3: im0.spCol * im0.spRow * Math.abs(passo), info: { x0, y0, z0, Wd, Hd, Dd, cols: im0.cols } };
}
async function calcolaFtc() {
  if (FTC.punti.length < 3) return;
  const [seme, apice, mitrale] = FTC.punti.map((q) => q.w), L = Math.hypot(...[0, 1, 2].map((q) => mitrale[q] - apice[q]));
  const centro = [0, 1, 2].map((q) => (apice[q] + mitrale[q]) / 2), raggio = L / 2 * 1.3 + 15;
  const fasi = fasiFtc(FTC.punti[0].sIdx), out = [];
  FTC.errore = ''; FTC.ris = null;
  try {
    for (const { i, fase } of fasi) {
      FTC.lavoro = `Fase ${fase ?? '—'}%: lettura delle immagini…`; pannelloFtc(); await pausa(0);
      const { vol, voxelMm3 } = await volumeFtc(i, centro, raggio);
      FTC.lavoro = `Fase ${fase ?? '—'}%: cavità…`; pannelloFtc(); await pausa(0);
      // il punto nella cavità può finire nel miocardio in sistole: si provano anche punti sull'asse lungo
      let r = null;
      for (const sm of [seme, centro, ...[0.35, 0.65].map((t) => [0, 1, 2].map((q) => apice[q] + (mitrale[q] - apice[q]) * t))]) {
        r = FTC_M.cavitaVS(vol, { seme: sm, apice, mitrale, voxelMm3, aVoxel: vol.aVoxel }); if (!r.errore) break;
      }
      out.push({ fase: fase != null ? `${fase}%` : V.serie[i].descrizione, sIdx: i, volume: r.errore ? NaN : r.volume, errore: r.errore || '', sangue: r.sangue, soglia: r.soglia, perdita: r.perdita });
    }
    const bsa = FTC_M.mosteller(FTC.altezza, FTC.peso);
    FTC.ris = { fasi: out, funzione: FTC_M.funzione(out, { bsa }), bsa };
    if (!FTC.ris.funzione) FTC.errore = out.length < 2 ? 'Una sola fase: il volume è quello della serie aperta. Per la frazione di eiezione servono le ricostruzioni in più fasi (descrizioni con la percentuale del ciclo, es. «40%»).' : out.find((x) => x.errore)?.errore || 'Volumi non calcolati';
  } catch (e) { FTC.errore = e.message; }
  FTC.lavoro = ''; T.misure++; pannelloFtc();
}
function pannelloFtc() {
  const box = $('#ftc-pannello'); if (!box || box.hidden) return;
  const n = FTC.punti.length, r = FTC.ris, f = r?.funzione, ml = (x) => (Number.isFinite(x) ? virgola(x, 0) : '—');
  box.innerHTML = `<div class="riga eco-testa"><b>Funzione del VS (TC multifase)</b> <a class="small" href="/riferimenti.html#funzione-tc" target="_blank" rel="noopener" title="Metodi e articoli di riferimento">📚</a><span style="flex:1"></span><button id="ftc-chiudi" class="small" title="Chiudi">✕</button></div>
    <p class="small">${n < 3 ? `Clicca il <b>${NOMI_FTC[n]}</b>${n ? ` (${n} di 3)` : ''}. Apice e mitrale si possono cliccare in immagini diverse.` : 'Punti messi. <button type="button" id="ftc-calcola">Calcola in tutte le fasi</button> <button type="button" class="ghost" id="ftc-rifai">Rimetti i punti</button>'}</p>
    <div class="riga small"><span>Altezza</span><input id="ftc-alt" type="number" min="100" max="230" style="width:64px" value="${FTC.altezza ?? ''}"> cm <span>Peso</span><input id="ftc-peso" type="number" min="20" max="300" style="width:64px" value="${FTC.peso ?? ''}"> kg</div>
    ${FTC.lavoro ? `<p class="small">${esc(FTC.lavoro)}</p>` : ''}${FTC.errore ? `<p class="small avviso">${esc(FTC.errore)}</p>` : ''}
    ${r ? `<table class="small coro-comp"><tr><th>Fase</th><th>Volume</th></tr>${r.fasi.map((x) => `<tr><td>${esc(x.fase)}</td><td>${x.errore ? `<span class="avviso">${esc(x.errore)}</span>` : ml(x.volume) + ' ml'}</td></tr>`).join('')}</table>` : ''}
    ${f ? `<p><b>FE ${Math.round(f.fe * 100)}%</b> (${esc(f.giudizio)}) · VTD ${ml(f.vtd)} ml (fase ${esc(f.faseTD)}) · VTS ${ml(f.vts)} ml (fase ${esc(f.faseTS)}) · gittata ${ml(f.gs)} ml${f.vtdi ? ` · VTDi ${ml(f.vtdi)} ml/m² · VTSi ${ml(f.vtsi)} ml/m²` : ''}</p>
      <button type="button" class="ghost piccolo" id="ftc-referto">Copia nel referto</button>` : ''}
    <p class="small muted">Cavità con la soglia a metà tra sangue e miocardio, sotto il piano mitralico; muscoli papillari inclusi. Il piano resta lo stesso in tutte le fasi: in sistole la base scende e la frazione di eiezione può risultare un po' più bassa. Valori normali in TC: frazione di eiezione dal 55%.</p>`;
  $('#ftc-chiudi').onclick = () => { const sc = qs1('#barra-2d [data-tool="scroll"]') || qs1('[data-tool="scroll"]'); if (sc) sc.click(); else box.hidden = true; };
  if ($('#ftc-calcola')) $('#ftc-calcola').onclick = () => calcolaFtc();
  if ($('#ftc-rifai')) $('#ftc-rifai').onclick = () => { FTC.punti = []; FTC.ris = null; pannelloFtc(); disegna(); };
  $('#ftc-alt').onchange = (e) => { FTC.altezza = +e.target.value || null; if (FTC.ris) { FTC.ris.bsa = FTC_M.mosteller(FTC.altezza, FTC.peso); FTC.ris.funzione = FTC_M.funzione(FTC.ris.fasi, { bsa: FTC.ris.bsa }); pannelloFtc(); } };
  $('#ftc-peso').onchange = (e) => { FTC.peso = +e.target.value || null; if (FTC.ris) { FTC.ris.bsa = FTC_M.mosteller(FTC.altezza, FTC.peso); FTC.ris.funzione = FTC_M.funzione(FTC.ris.fasi, { bsa: FTC.ris.bsa }); pannelloFtc(); } };
  if ($('#ftc-referto')) $('#ftc-referto').onclick = () => { const t = $('#q-referto'); if (!t || !f) return;
    t.value = (t.value.trim() ? t.value.trim() + '\n' : '') + `Funzione ventricolare sinistra (TC multifase, metodo a soglia): volume telediastolico ${ml(f.vtd)} ml${f.vtdi ? ` (${ml(f.vtdi)} ml/m²)` : ''}, telesistolico ${ml(f.vts)} ml${f.vtsi ? ` (${ml(f.vtsi)} ml/m²)` : ''}, gittata sistolica ${ml(f.gs)} ml, frazione di eiezione ${Math.round(f.fe * 100)}% (${f.giudizio}).`;
    t.closest('details')?.setAttribute('open', ''); };
  box.querySelector('.eco-testa').onpointerdown = (e) => {
    if (e.target.closest('button, a')) return;
    const r0 = box.getBoundingClientRect(), dx = e.clientX - r0.left, dy = e.clientY - r0.top;
    const muovi = (ev) => (FTC.spostato = true, Object.assign(box.style, { left: Math.max(0, Math.min(innerWidth - r0.width, ev.clientX - dx)) + 'px', top: Math.max(0, Math.min(innerHeight - 40, ev.clientY - dy)) + 'px', bottom: 'auto' }));
    const fine = () => { removeEventListener('pointermove', muovi); removeEventListener('pointerup', fine); };
    addEventListener('pointermove', muovi); addEventListener('pointerup', fine);
  };
  if (!FTC.spostato) {
    const cr = canvas.getBoundingClientRect(), R = rettangolo(V.attivo), w = Math.min(380, innerWidth - 28);
    if (cr.width && R.w) { const left = cr.left + R.x + R.w / 2 <= cr.left + cr.width / 2 + 1 ? cr.right - w - 14 : cr.left + 14; Object.assign(box.style, { left: Math.round(Math.max(0, Math.min(innerWidth - w, left))) + 'px', top: '', bottom: '14px' }); }
  }
}
'''
    s = sost(s, "\n// ---------------------------------------------------------------- correzione delle segmentazioni (16/12/2026)\n", BLOCCO + "\n// ---------------------------------------------------------------- correzione delle segmentazioni (16/12/2026)\n")
    s = sost(s, "function disegnaVolumi(k, g) {\n  const p = P(k);\n  disegnaCursoreSeg(k, g);\n", "function disegnaVolumi(k, g) {\n  const p = P(k);\n  disegnaCursoreSeg(k, g); disegnaPuntiFtc(k, g);\n")
    # niente afferrare le misure con i clic dei punti
    s = sost(s, "'anca', 'pennello'].includes(V.tool)) {", "'anca', 'pennello', 'ftc'].includes(V.tool)) {")
    s = sost(s, "if (e.button === 0 && !e.shiftKey && !MPR.attivo && V.tool !== 'pennello') { const et = etichettaSotto(", "if (e.button === 0 && !e.shiftKey && !MPR.attivo && V.tool !== 'pennello' && V.tool !== 'ftc') { const et = etichettaSotto(")
    s = sost(s, "window.__dbg = { geo: (k) => geometriaDi(k), SEG, ", "window.__dbg = { geo: (k) => geometriaDi(k), SEG, FTC, ")
    open(f, 'w', encoding='utf8').write(s)

f = os.path.join(W, 'index.html'); h = open(f, encoding='utf8').read()
if 'data-tool="ftc"' not in h:
    i = h.index('<button data-tool="pennello"'); j = h.index('</button>', i) + len('</button>')
    h = h[:j] + ('\n            <button data-tool="ftc" class="ico" aria-label="Funzione del VS in TC" title="Funzione del ventricolo sinistro dalla TC cardiaca multifase: clicca il centro della cavità, l\'apice e il centro della mitrale; volumi in ogni fase, frazione di eiezione">'
                 '<b style="font-size:11px;line-height:1">FE</b></button>') + h[j:]
    h = sost(h, '<div id="seg-pannello" class="eco-pannello" hidden></div>', '<div id="seg-pannello" class="eco-pannello" hidden></div>\n<div id="ftc-pannello" class="eco-pannello" hidden></div>')
    h = sost(h, '<link rel="modulepreload" href="coronarie.js">', '<link rel="modulepreload" href="coronarie.js">\n<link rel="modulepreload" href="funzione-tc.js">')
    open(f, 'w', encoding='utf8').write(h)
f = os.path.join(W, 'client', 'sw.js'); w = open(f, encoding='utf8').read()
if "'/funzione-tc.js'" not in w:
    w = sost(w, "'/coronarie.js', ", "'/coronarie.js', '/funzione-tc.js', "); open(f, 'w', encoding='utf8').write(w)

f = os.path.join(W, 'lingua', 'en.json'); en = json.load(open(f, encoding='utf8'))
for k, v in {
 'Funzione del VS in TC': 'LV function on CT',
 "Funzione del ventricolo sinistro dalla TC cardiaca multifase: clicca il centro della cavità, l'apice e il centro della mitrale; volumi in ogni fase, frazione di eiezione":
   'Left ventricular function from multiphase cardiac CT: click the centre of the cavity, the apex and the centre of the mitral valve; volumes in every phase, ejection fraction',
 'Funzione del VS (TC multifase)': 'LV function (multiphase CT)', 'Calcola in tutte le fasi': 'Calculate in all phases', 'Rimetti i punti': 'Place the points again',
 'Altezza': 'Height', 'Peso': 'Weight', 'Fase': 'Phase', 'Volume': 'Volume',
 "Cavità con la soglia a metà tra sangue e miocardio, sotto il piano mitralico; muscoli papillari inclusi. Il piano resta lo stesso in tutte le fasi: in sistole la base scende e la frazione di eiezione può risultare un po' più bassa. Valori normali in TC: frazione di eiezione dal 55%.":
   'Cavity with the threshold halfway between blood and myocardium, below the mitral plane; papillary muscles included. The plane stays the same in all phases: in systole the base descends and the ejection fraction may come out slightly lower. Normal CT values: ejection fraction from 55%.',
 'Funzione del VS: serve una TC cardiaca con mezzo di contrasto (immagini con posizione nota)': 'LV function: it needs a contrast-enhanced cardiac CT (images with known position)',
 'Una sola fase: il volume è quello della serie aperta. Per la frazione di eiezione servono le ricostruzioni in più fasi (descrizioni con la percentuale del ciclo, es. «40%»).':
   'Only one phase: the volume is that of the open series. The ejection fraction needs reconstructions in several phases (descriptions with the cycle percentage, e.g. «40%»).',
}.items(): en.setdefault(k, v)
open(f, 'w', encoding='utf8').write(json.dumps(en, ensure_ascii=False))
print('ok')
