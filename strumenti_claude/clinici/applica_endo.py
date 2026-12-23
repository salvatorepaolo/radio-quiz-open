#!/usr/bin/env python3
"""Endoscopia virtuale (5/12/2026): aggiunge le funzioni al modulo 3D (mpr3d.src.js) e i comandi al visualizzatore
(app.js, index.html, style.css, lingua/en.json). Uso: python3 applica_endo.py <cartella mpr3d> <cartella web>
Si ferma senza scrivere nulla se un testo di partenza non c'è esattamente una volta."""
import json, os, sys
MPR, WEB = sys.argv[1], sys.argv[2]


def sost(t, a, b, nome):
    n = t.count(a)
    if n != 1:
        raise SystemExit(f'{nome}: atteso una volta, trovato {n}')
    return t.replace(a, b)


def leggi(p):
    with open(p, encoding='utf-8') as h:
        return h.read()


nuovi = {}
# ------------------------------------------------------------------------------------------------ mpr3d.src.js
m = leggi(os.path.join(MPR, 'mpr3d.src.js'))
if 'endoscopia virtuale' in m:
    raise SystemExit('mpr3d.src.js: endoscopia già presente')
m += r'''
// ---- endoscopia virtuale (5/12/2026): camera prospettica dentro il lume (vie aeree, colon), lungo il percorso dei punti
// cliccati come per la CPR. Il percorso (Catmull-Rom, un punto ogni 2 mm) viene centrato nel lume: in ogni punto, nel
// piano perpendicolare, il punto più lontano dalla parete entro 6 mm; poi una media mobile toglie i salti. L'aria è
// trasparente, la parete opaca con luce e riflessi (preset QR-Endo). Il «su» della camera segue il precedente, senza
// rotazioni brusche. I piani dell'MPR seguono la posizione della camera.
let endo = null;
const PRESET_ENDO = { name: 'QR-Endo', gradientOpacity: '4 0 1 255 1', specularPower: '20', specular: '0.35', shade: '1', ambient: '0.25', diffuse: '0.8', interpolation: '1',
  scalarOpacity: '8 -3024 0 -650 0 -420 1 3071 1', colorTransfer: '16 -3024 0.85 0.5 0.45 -450 0.85 0.5 0.45 80 0.95 0.72 0.66 3071 1 0.95 0.9' };
const unitario = (v) => { const l = lung(v) || 1; return v.map((x) => x / l); };
function centraLume(p, dir, soglia) {
  const a = Math.abs(dir[0]) < 0.9 ? [1, 0, 0] : [0, 1, 0], u = unitario(croce(dir, a)), v = croce(dir, u);
  const raggi = Array.from({ length: 12 }, (_, k) => { const t = (k * Math.PI) / 6; return [0, 1, 2].map((i) => u[i] * Math.cos(t) + v[i] * Math.sin(t)); });
  const distParete = (q) => { const x = campiona(q); if (x == null || x >= soglia) return 0; let m = 99;
    for (const d of raggi) { let r = 0.5; while (r < 30) { const y = campiona([q[0] + d[0] * r, q[1] + d[1] * r, q[2] + d[2] * r]); if (y == null || y >= soglia) break; r += 0.5; } if (r < m) m = r; }
    return m; };
  let best = p, bd = distParete(p);
  for (let i = -6; i <= 6; i += 1.5) for (let j = -6; j <= 6; j += 1.5) {
    if (i * i + j * j > 36) continue; const q = [0, 1, 2].map((k) => p[k] + u[k] * i + v[k] * j), d = distParete(q); if (d > bd) { bd = d; best = q; } }
  return best;
}
export async function endoscopia({ soglia = -500 } = {}) {
  if (!motore || !VOL) return { ok: false, motivo: 'apri prima l\'MPR' };
  if (VOL.unita !== 'HU') return { ok: false, motivo: 'serve una TC (vie aeree o colon)' };
  if (!cpr || cpr.punti.length < 2) return { ok: false, motivo: 'clicca prima almeno due punti lungo il lume, dall\'inizio alla fine' };
  const curva = curvaCPR(2); if (curva.length < 3) return { ok: false, motivo: 'percorso troppo corto' };
  const tang = (i) => unitario(sotto(curva[Math.min(curva.length - 1, i + 2)], curva[Math.max(0, i - 2)]));
  let c = curva.map((p, i) => centraLume(p, tang(i), soglia));
  c = c.map((p, i) => { const s = [0, 0, 0]; let n = 0; for (let d = -2; d <= 2; d++) { const q = c[i + d]; if (!q) continue; s[0] += q[0]; s[1] += q[1]; s[2] += q[2]; n++; } return s.map((x) => x / n); });
  const fuoriAria = c.filter((p) => !((campiona(p) ?? 0) < soglia)).length;
  registraPresetQR(); try { if (!CONSTANTS.VIEWPORT_PRESETS.some((x) => x.name === 'QR-Endo')) CONSTANTS.VIEWPORT_PRESETS.push(PRESET_ENDO); } catch {}
  const dati = new Int16Array(VOL.dati.length); dati.set(VOL.dati);
  baseVR = VOL.dim[0] * VOL.dim[1] * VOL.dim[2] > 30e6 ? dimezzaVR(dati) : { dati, dim: VOL.dim, sp: VOL.sp, origine: VOL.origine };
  mipVR = false; presetVR = 'QR-Endo'; tagli = []; vistaCorrente = { tipo: 'QR-Endo' };
  await carica3d();
  endo = { curva: c, i: 0, timer: null, su: null, dir: null };
  vaiEndo(0);
  return { ok: true, n: c.length, lunghezza: (c.length - 1) * 2, fuoriAria };
}
export function vaiEndo(i) {
  if (!endo || !motore) return null;
  const c = endo.curva; i = Math.max(0, Math.min(c.length - 1, Math.round(i))); endo.i = i;
  const p = c[i], q = c[Math.min(c.length - 1, i + 3)], dir = i < c.length - 1 ? unitario(sotto(q, p)) : endo.dir || [0, 0, 1]; endo.dir = dir;
  let su = endo.su || (Math.abs(dir[2]) < 0.9 ? [0, 0, 1] : [0, -1, 0]);
  su = sotto(su, dir.map((x) => x * punto(su, dir))); if (lung(su) < 1e-3) su = Math.abs(dir[2]) < 0.9 ? [0, 0, 1] : [0, -1, 0];
  su = unitario(su); endo.su = su;
  // camera di vtk.js direttamente: setCamera di Cornerstone tiene la proiezione parallela e aggiunge piani di taglio
  // attorno al punto focale (la vista diventerebbe una sezione vista da fuori)
  const vp = motore.getViewport(VP.vr), cam = vp.getRenderer().getActiveCamera(), f = [0, 1, 2].map((k) => p[k] + dir[k] * 20);
  vaiAlPunto(p);
  cam.setParallelProjection(false); cam.setViewAngle(75);
  cam.setPosition(...p); cam.setFocalPoint(...f); cam.setViewUp(...su); cam.setClippingRange(0.2, 800);
  for (const a of vp.getActors()) { try { a.actor.getMapper().removeAllClippingPlanes?.(); } catch {} }
  vp.render();
  return { i, n: c.length, mm: i * 2, hu: campiona(p) };
}
export function voloEndo(on, mmAlSecondo = 10, suPasso) {
  if (!endo) return false; clearInterval(endo.timer); endo.timer = null; if (!on) return false;
  endo.timer = setInterval(() => {
    if (!endo) return;
    if (endo.i >= endo.curva.length - 1) { clearInterval(endo.timer); endo.timer = null; suPasso?.(endo.i, true); return; }
    suPasso?.(vaiEndo(endo.i + 1)?.i, false);
  }, Math.max(30, 2000 / mmAlSecondo));
  return true;
}
export function esciEndoscopia() {
  if (!endo) return false; clearInterval(endo.timer); endo = null;
  try { const vp = motore.getViewport(VP.vr); vp.getRenderer().getActiveCamera().setParallelProjection(true); vp.resetCamera(); vp.render(); } catch {}
  return true;
}
export const statoEndo = () => (endo ? { i: endo.i, n: endo.curva.length, volo: !!endo.timer } : null);
'''
nuovi[os.path.join(MPR, 'mpr3d.src.js')] = m

# ------------------------------------------------------------------------------------------------ app.js
a = leggi(os.path.join(WEB, 'app.js'))
a = sost(a, "function esciCPR() { CPRS.vaso = null;", "function esciCPR() { esciEndo(); CPRS.vaso = null;", 'esciCPR')
a = sost(a, "$('#cpr-esci').addEventListener('click', esciCPR);\n",
         "$('#cpr-esci').addEventListener('click', esciCPR);\n" + r'''// 5/12: endoscopia virtuale lungo i punti della CPR (vie aeree, colon): il riquadro grande passa al 3D con la camera dentro il lume
const ENDO = { attivo: false };
function testoEndo(s) { if (!s) return; $('#endo-pos').value = s.i; $('#endo-testo').textContent = `${virgola(s.mm ?? s.i * 2, 0)} mm di ${virgola((+$('#endo-pos').max) * 2, 0)}`; }
function esciEndo() { if (!ENDO.attivo) return; ENDO.attivo = false; MPR.modulo?.esciEndoscopia?.(); $('#endo-barra').hidden = true; $('#endo-vola').textContent = '▶ Vola'; }
$('#cpr-endo').addEventListener('click', async () => {
  if (!MPR.modulo?.endoscopia) { avvisoBreve('Endoscopia non disponibile: ricarica la pagina'); return; }
  statoMPR('Endoscopia: centro il percorso nel lume…'); await pausa(30);
  mostra3D(true);
  let r; try { r = await MPR.modulo.endoscopia({}); } catch (e) { r = { ok: false, motivo: e.message }; }
  statoMPR('');
  if (!r?.ok) { avvisoBreve('Endoscopia: ' + (r?.motivo || 'non riuscita')); return; }
  ENDO.attivo = true; T.endoscopia = (T.endoscopia || 0) + 1;
  const pos = $('#endo-pos'); pos.max = r.n - 1; pos.value = 0; $('#endo-barra').hidden = false; testoEndo({ i: 0, mm: 0 });
  avvisoBreve(r.fuoriAria > r.n * 0.2 ? `Percorso di ${virgola(r.lunghezza / 10, 1)} cm: in alcuni tratti non è nell'aria del lume (lume collassato o punti fuori): aggiungi punti dentro il lume`
    : `Endoscopia virtuale: percorso di ${virgola(r.lunghezza / 10, 1)} cm. ▶ per volare, frecce ◀ ▶ per un passo`);
});
$('#endo-pos').addEventListener('input', (e) => testoEndo(MPR.modulo?.vaiEndo?.(+e.target.value)));
$('#endo-prec').addEventListener('click', () => testoEndo(MPR.modulo?.vaiEndo?.(+$('#endo-pos').value - 5)));
$('#endo-succ').addEventListener('click', () => testoEndo(MPR.modulo?.vaiEndo?.(+$('#endo-pos').value + 5)));
$('#endo-vola').addEventListener('click', () => {
  const b = $('#endo-vola'), on = !MPR.modulo?.statoEndo?.()?.volo;
  MPR.modulo?.voloEndo?.(on, +$('#endo-vel').value || 10, (i, fine) => { if (i != null) testoEndo({ i }); if (fine) b.textContent = '▶ Vola'; });
  b.textContent = on ? '⏸ Ferma' : '▶ Vola';
});
$('#endo-esci').addEventListener('click', () => { esciEndo(); mostra3D(false); });
''', 'pulsanti endo')
a = sost(a, "$('#mpr-preset').addEventListener('change', (e) => {\n  MPR.presetScelto = true;",
         "$('#mpr-preset').addEventListener('change', (e) => {\n  esciEndo(); MPR.presetScelto = true;", 'preset')
# il pulsante si accende con almeno due punti (come «Crea la CPR»): dentro testoCPR, che sta su una riga sola
a = sost(a, "$('#cpr-crea').disabled = $('#cpr-vaso').disabled = $('#cpr-diametri').disabled = n < 2; }",
         "$('#cpr-crea').disabled = $('#cpr-vaso').disabled = $('#cpr-diametri').disabled = n < 2; const e = $('#cpr-endo'); if (e) e.disabled = n < 2; }", 'testoCPR')
nuovi[os.path.join(WEB, 'app.js')] = a

# ------------------------------------------------------------------------------------------------ index.html
h = leggi(os.path.join(WEB, 'index.html'))
k = h.index('<div id="cpr-guida"')
fine = h.index('</div>', k)
h = h[:fine] + '<button id="cpr-endo" class="ghost" type="button" disabled title="Endoscopia virtuale (vie aeree, colon): clicca i punti lungo il lume dall\'inizio alla fine, poi premi; il riquadro grande mostra il lume dall\'interno">🔭 Endoscopia</button>' + h[fine:]
fine = h.index('</div>', k) + len('</div>')
h = h[:fine] + '''
      <div id="endo-barra" class="cpr-guida endo-barra" hidden><b>🔭</b><button id="endo-prec" class="ghost" type="button" title="Indietro di 1 cm" aria-label="Indietro">◀</button><button id="endo-vola" class="ghost" type="button" title="Vola lungo il percorso">▶ Vola</button><button id="endo-succ" class="ghost" type="button" title="Avanti di 1 cm" aria-label="Avanti">▶|</button><input type="range" id="endo-pos" min="0" max="1" value="0" aria-label="Posizione lungo il percorso"><span id="endo-testo" class="small"></span><select id="endo-vel" class="compatto" title="Velocità del volo"><option value="5">lento</option><option value="10" selected>normale</option><option value="20">veloce</option></select><button id="endo-esci" class="ghost" type="button">Esci</button></div>''' + h[fine:]
nuovi[os.path.join(WEB, 'index.html')] = h

s = leggi(os.path.join(WEB, 'style.css'))
s += '''
/* 5/12: endoscopia virtuale */
.endo-barra{display:flex;align-items:center;gap:.35rem;flex-wrap:wrap}
.endo-barra input[type=range]{flex:1;min-width:120px}
'''
nuovi[os.path.join(WEB, 'style.css')] = s

en = json.loads(leggi(os.path.join(WEB, 'lingua/en.json')))
for k_, v_ in {
    "🔭 Endoscopia": "🔭 Endoscopy",
    "Endoscopia virtuale (vie aeree, colon): clicca i punti lungo il lume dall'inizio alla fine, poi premi; il riquadro grande mostra il lume dall'interno": "Virtual endoscopy (airways, colon): click points along the lumen from start to end, then press; the large panel shows the lumen from inside",
    "Indietro di 1 cm": "Back 1 cm", "Indietro": "Back", "Avanti di 1 cm": "Forward 1 cm", "Avanti": "Forward",
    "Vola lungo il percorso": "Fly along the path", "▶ Vola": "▶ Fly", "⏸ Ferma": "⏸ Stop",
    "Posizione lungo il percorso": "Position along the path", "Velocità del volo": "Flight speed",
    "lento": "slow", "normale": "normal", "veloce": "fast", "Esci": "Exit",
}.items():
    en.setdefault(k_, v_)
nuovi[os.path.join(WEB, 'lingua/en.json')] = json.dumps(en, ensure_ascii=False)

for p, t in nuovi.items():
    with open(p + '.tmp', 'w', encoding='utf-8') as f:
        f.write(t)
    os.replace(p + '.tmp', p)
print('modificati:', ', '.join(os.path.basename(p) for p in nuovi))
