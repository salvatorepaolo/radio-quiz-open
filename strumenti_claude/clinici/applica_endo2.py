#!/usr/bin/env python3
"""Endoscopia virtuale, seconda parte (5/12/2026): percorso automatico della trachea (fino alla carena) come punti della
CPR, con il pulsante «Trachea». Da applicare dopo applica_endo.py. Uso: python3 applica_endo2.py <cartella mpr3d> <cartella web>"""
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
m = leggi(os.path.join(MPR, 'mpr3d.src.js'))
if 'export function percorsoTrachea' in m:
    raise SystemExit('già presente')
m += r'''
// percorso automatico della trachea: dall'alto in basso, strato per strato, la componente d'aria (< −900 HU) chiusa
// (non l'aria esterna) di 60-600 mm² più vicina alla linea mediana, poi quella più vicina alla precedente; ci si ferma
// alla carena (due componenti vicine) o quando la sezione cambia troppo. Punti ogni 10 mm come quelli della CPR.
export function percorsoTrachea() {
  if (!VOL || VOL.unita !== 'HU') return { ok: false, motivo: 'serve una TC del torace' };
  if (!cpr) return { ok: false, motivo: 'apri prima lo strumento CPR' };
  const { dati, dim: [W, H, N], sp, origine, assi } = VOL, f = Math.max(1, Math.round(1 / Math.min(sp[0], sp[1]))), w = Math.floor(W / f), h = Math.floor(H / f);
  const zk = (k) => origine[2] + k * sp[2] * assi[2][2], ordine = [...Array(N).keys()].sort((a, b) => zk(b) - zk(a));
  const mm2 = f * f * sp[0] * sp[1], mondo = (i, j, k) => [0, 1, 2].map((q) => origine[q] + i * f * sp[0] * assi[0][q] + j * f * sp[1] * assi[1][q] + k * sp[2] * assi[2][q]);
  const centri = []; let prec = null, area0 = null;
  for (const k of ordine) {
    const o = k * W * H, aria = new Uint8Array(w * h), lab = new Int32Array(w * h), comp = [];
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) aria[j * w + i] = dati[o + j * f * W + i * f] < -900 ? 1 : 0;
    let n = 0;
    for (let q = 0; q < w * h; q++) {
      if (!aria[q] || lab[q]) continue; n++; const pila = [q]; lab[q] = n; let a = 0, sx = 0, sy = 0, bordo = false;
      while (pila.length) { const c = pila.pop(), x = c % w, y = (c / w) | 0; a++; sx += x; sy += y; if (x === 0 || y === 0 || x === w - 1 || y === h - 1) bordo = true;
        for (const d of [1, -1, w, -w]) { const e = c + d; if (e < 0 || e >= w * h || (d === 1 && x === w - 1) || (d === -1 && x === 0)) continue; if (aria[e] && !lab[e]) { lab[e] = n; pila.push(e); } } }
      if (!bordo && a * mm2 >= 30 && a * mm2 <= 900) comp.push({ a: a * mm2, x: sx / a, y: sy / a });
    }
    if (!prec) {   // inizio: vicino alla linea mediana (centro dell'immagine in x), 60-600 mm²
      const c = comp.filter((c) => c.a >= 60 && c.a <= 600 && Math.abs(c.x - w / 2) * f * sp[0] < 30).sort((a, b) => Math.abs(a.x - w / 2) - Math.abs(b.x - w / 2))[0];
      if (c) { prec = c; area0 = c.a; centri.push(mondo(c.x, c.y, k)); }
      continue;
    }
    const vicine = comp.filter((c) => Math.hypot((c.x - prec.x) * f * sp[0], (c.y - prec.y) * f * sp[1]) < 12).sort((a, b) => Math.hypot(a.x - prec.x, a.y - prec.y) - Math.hypot(b.x - prec.x, b.y - prec.y));
    if (!vicine.length) break;
    if (vicine.length >= 2 && vicine[1].a > 20) break;   // carena: due bronchi
    const c = vicine[0]; if (c.a > 2.5 * area0 || c.a < 0.3 * area0) break;
    prec = c; centri.push(mondo(c.x, c.y, k));
  }
  if (centri.length < 5) return { ok: false, motivo: 'trachea non trovata in questa serie' };
  const punti = [centri[0]]; let acc = 0;
  for (let i = 1; i < centri.length; i++) { acc += lung(sotto(centri[i], centri[i - 1])); if (acc >= 10) { punti.push(centri[i]); acc = 0; } }
  if (punti[punti.length - 1] !== centri[centri.length - 1]) punti.push(centri[centri.length - 1]);
  cpr.punti = punti; disegnaPuntiCPR(); cpr.suPunti?.(cpr.punti.length);
  return { ok: true, n: punti.length, lunghezza: Math.round(centri.slice(1).reduce((t, p, i) => t + lung(sotto(p, centri[i])), 0)) };
}
'''
nuovi[os.path.join(MPR, 'mpr3d.src.js')] = m

a = leggi(os.path.join(WEB, 'app.js'))
a = sost(a, "$('#endo-pos').addEventListener('input'", r"""$('#cpr-trachea').addEventListener('click', () => {
  const r = MPR.modulo?.percorsoTrachea?.(); if (!r) return;
  avvisoBreve(r.ok ? `Trachea: ${r.n} punti, circa ${virgola(r.lunghezza / 10, 1)} cm fino alla carena. Correggi o aggiungi punti, poi 🔭 Endoscopia` : 'Trachea: ' + r.motivo);
});
$('#endo-pos').addEventListener('input'""", 'trachea')
nuovi[os.path.join(WEB, 'app.js')] = a

h = leggi(os.path.join(WEB, 'index.html'))
h = sost(h, '<button id="cpr-endo" ', '<button id="cpr-trachea" class="ghost" type="button" title="Percorso automatico della trachea, dall\'alto fino alla carena, come punti della linea (TC del torace)">↧ Trachea</button><button id="cpr-endo" ', 'pulsante trachea')
nuovi[os.path.join(WEB, 'index.html')] = h

en = json.loads(leggi(os.path.join(WEB, 'lingua/en.json')))
en.setdefault("↧ Trachea", "↧ Trachea")
en.setdefault("Percorso automatico della trachea, dall'alto fino alla carena, come punti della linea (TC del torace)", "Automatic path of the trachea, from the top down to the carina, as line points (chest CT)")
nuovi[os.path.join(WEB, 'lingua/en.json')] = json.dumps(en, ensure_ascii=False)
for p, t in nuovi.items():
    with open(p + '.tmp', 'w', encoding='utf-8') as f_:
        f_.write(t)
    os.replace(p + '.tmp', p)
print('modificati:', ', '.join(os.path.basename(p) for p in nuovi))
