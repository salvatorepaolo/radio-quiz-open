#!/usr/bin/env python3
"""Inserisce gli strumenti clinici del 5/12/2026 nel visualizzatore (app.js, index.html, decodifica.js, style.css,
lingua/en.json, test/fixture). Uso: python3 applica.py <cartella web> [<cartella test>]
Ogni sostituzione controlla che il testo di partenza ci sia una volta sola: se un'altra modifica l'ha cambiato,
lo script si ferma senza scrivere nulla. I file nuovi (strumenti-clinici.js, clinici-calcoli.js) si copiano a parte."""
import json, sys, os, shutil

WEB = sys.argv[1]
TEST = sys.argv[2] if len(sys.argv) > 2 else None
FATTO = '5/12: strumenti clinici'


def sostituisci(testo, vecchio, nuovo, nome):
    n = testo.count(vecchio)
    if n != 1:
        raise SystemExit(f'{nome}: atteso una volta, trovato {n} volte:\n{vecchio[:160]}')
    return testo.replace(vecchio, nuovo)


def leggi(f):
    with open(os.path.join(WEB, f), encoding='utf-8') as h:
        return h.read()


nuovi = {}
# ------------------------------------------------------------------------------------------------ app.js
a = leggi('app.js')
if FATTO in a:
    raise SystemExit('app.js: modifiche già presenti')
a = sostituisci(a, "const img = f.virt ? (f.resl ? await fettaRiallineata(f) : f.obl",
                "const img = f.virt ? (f.fn ? await f.fn(f) : f.resl ? await fettaRiallineata(f) : f.obl", 'immagineDi')
a = sostituisci(a, "function aPaziente(img, p) {\n  const [rx, ry, rz, cx, cy, cz] = img.iop;",
                "function aPaziente(img, p) {\n  if (img.mappa3d) return img.mappa3d(p);   // 5/12: immagini non piane (costole srotolate): ogni pixel sa il suo punto 3D\n  const [rx, ry, rz, cx, cy, cz] = img.iop;", 'aPaziente')
a = sostituisci(a, "function daPaziente(img, q) {\n",
                "function daPaziente(img, q) {\n  if (img.daMappa3d) return img.daMappa3d(q);\n", 'daPaziente')
a = sostituisci(a, "const a = P(k); if (!a.img?.ipp || a.img.proiezione) { avvisoBreve('Il punto collegato funziona",
                "const a = P(k); if (!a.img?.ipp || (a.img.proiezione && !a.img.mappa3d)) { avvisoBreve('Il punto collegato funziona", 'collegaPunto')
PONTE = r"""
// 5/12: strumenti clinici (costole srotolate, perfusione TC, curve nel tempo, anca e arti, età ossea) in strumenti-clinici.js,
// scaricato la prima volta che serve. Qui il ponte, le funzioni di ingresso e i pulsanti.
let TAB_FASI = null;   // ultima tabella delle ROI attraverso le fasi (per le curve nel tempo)
const PONTE_CLIN = { get $() { return $; }, get V() { return V; }, get P() { return P; }, get T() { return T; }, get MPR() { return MPR; }, get ctx() { return ctx; }, get TAB_FASI() { return TAB_FASI; },
  get aSchermo() { return aSchermo; }, get ruotaCtx() { return ruotaCtx; }, get testoContorno() { return testoContorno; }, get virgola() { return virgola; }, get esc() { return esc; }, get avvisoBreve() { return avvisoBreve; },
  get disegna() { return disegna; }, get volumeDi() { return volumeDi; }, get mostraDi() { return mostraDi; }, get selezionaSerie() { return selezionaSerie; }, get stopCine() { return stopCine; }, get evidenziaSerie() { return evidenziaSerie; },
  get posSlider() { return posSlider; }, get aggiornaPulsantiPiani() { return aggiornaPulsantiPiani; }, get impostaRiquadri() { return impostaRiquadri; }, get caricaRaw() { return caricaRaw; }, get decodificaDicom() { return decodificaDicom; },
  get normaleDi() { return normaleDi; }, get gruppiFasi() { return gruppiFasi; }, get inserisciNelReferto() { return inserisciNelReferto; } };
function caricaClinici() { return (caricaClinici.p ||= import('./strumenti-clinici.js').then((m) => { m.collega(PONTE_CLIN); caricaClinici.m = m; return m; }).catch((e) => { caricaClinici.p = null; throw e; })); }
const clinici = (nome) => () => caricaClinici().then((m) => m[nome]()).catch((e) => avvisoBreve('Strumento non disponibile: ' + e.message));
function disegnaClinici(...a) { return caricaClinici.m?.disegnaClinici(...a); }
$('#btn-costole')?.addEventListener('click', clinici('apriCostole'));
$('#btn-perfusione')?.addEventListener('click', clinici('apriPerfusione'));
$('#btn-eta-ossea')?.addEventListener('click', clinici('apriEtaOssea'));
"""
a = sostituisci(a, "function disegnaEco(...a) { return caricaExtra.m?.disegnaEco(...a); }\n",
                "function disegnaEco(...a) { return caricaExtra.m?.disegnaEco(...a); }\n" + PONTE, 'ponte')
a = sostituisci(a, "    disegnaCmr(k, g);\n  }\n  if (img && !V.senzaScritte) disegnaRiferimento(k);",
                "    disegnaCmr(k, g);\n    disegnaClinici(k, g);\n  }\n  if (img && !V.senzaScritte) disegnaRiferimento(k);", 'disegna')
a = sostituisci(a, "  if (e.button === 0 && !e.shiftKey && !e.altKey && !V.inCorso && !ANAT.quiz && !['eco', 'cmr', 'anatomia', 'volume', 'collega', 't2s'].includes(V.tool)) {",
                "  // 5/12: sulle costole srotolate un clic con «Scorri» porta gli altri riquadri al punto (punto collegato)\n"
                "  if (e.button === 0 && !e.shiftKey && !e.altKey && V.tool === 'scroll' && P(k).img?.mappa3d) { collegaPunto(k, pt); drag = { tool: 'collega', x: e.clientX, y: e.clientY, k }; return; }\n"
                "  if (e.button === 0 && !e.shiftKey && !e.altKey && !V.inCorso && !ANAT.quiz && !['eco', 'cmr', 'anatomia', 'volume', 'collega', 't2s', 'anca'].includes(V.tool)) {", 'mousedown')
a = sostituisci(a, "  if (tool === 'eco' && e.button === 0 && !e.shiftKey) { puntoEco(k, pt, g); return; }\n",
                "  if (tool === 'eco' && e.button === 0 && !e.shiftKey) { puntoEco(k, pt, g); return; }\n"
                "  if (tool === 'anca' && e.button === 0 && !e.shiftKey) { caricaClinici().then((m) => m.puntoClinico(k, pt)); return; }\n", 'clic anca')
a = sostituisci(a, "V.tool === 'calcio' || V.tool === 'collega' ? 'crosshair'", "V.tool === 'calcio' || V.tool === 'collega' || V.tool === 'anca' ? 'crosshair'", 'cursore')
a = sostituisci(a, "if (V.tool === 'calcio') { stopCine(); pannelloCalcio(); }\n",
                "if (V.tool === 'calcio') { stopCine(); pannelloCalcio(); }\n"
                "  if (V.tool === 'anca') { stopCine(); caricaClinici().then((m) => m.pannelloAnca()).catch(() => {}); } else if (caricaClinici.m?.apertoClinici() === 'anca') caricaClinici.m.chiudiClinici();   // 5/12: strumenti clinici\n", 'scegliStrumento')
a = sostituisci(a, "  if (vetrinoDavanti()) return;\n  if ($('#vista-caso').hidden || [...qsAll('dialog[open]')].some((d) => !d.classList.contains('affiancato'))) return;\n  if (e.key === 'F11'",
                "  if (vetrinoDavanti()) return;\n  if ($('#vista-caso').hidden || [...qsAll('dialog[open]')].some((d) => !d.classList.contains('affiancato'))) return;\n"
                "  if (V.tool === 'anca' && !/^(INPUT|TEXTAREA|SELECT)$/.test(e.target?.tagName || '') && caricaClinici.m?.tastoClinico(e)) { e.preventDefault(); e.stopImmediatePropagation(); return; }\n  if (e.key === 'F11'", 'tasti')
a = sostituisci(a, "    Se il paziente si è mosso tra le fasi, controlla la posizione delle ROI a vista.</p>`;\n",
                "    Se il paziente si è mosso tra le fasi, controlla la posizione delle ROI a vista.</p>`;\n"
                "  TAB_FASI = { righe, fasiUsate, tc };   // 5/12: curve nel tempo e giudizio (strumenti-clinici.js)\n"
                "  box.insertAdjacentHTML('beforeend', '<p><button type=\"button\" class=\"piccolo\" id=\"btn-curve-tempo\">📈 Curve nel tempo e giudizio</button></p>');\n"
                "  $('#btn-curve-tempo').addEventListener('click', clinici('apriCurve'));\n", 'tabella fasi')
a = sostituisci(a, "CAC.lesioni = []; CAC.visivo = { TCS: 0, IVA: 0, CX: 0, CD: 0 };",
                "CAC.lesioni = []; CAC.visivo = { TCS: 0, IVA: 0, CX: 0, CD: 0 }; caricaClinici.m?.chiudiClinici();", 'nuovo caso')
a = sostituisci(a, "window.__dbg = { apriVetrinoClient,", "window.__dbg = { geo: (k) => geometriaDi(k), apriVetrinoClient,", 'debug')
nuovi['app.js'] = a

# ------------------------------------------------------------------------------------------------ decodifica.js
d = leggi('decodifica.js')
d = sostituisci(d, "trigger: num('x00181060'), te: num('x00180081'),",
                "trigger: num('x00181060'), te: num('x00180081'), tempo: (ds.string('x00080032') || ds.string('x00080033') || '').trim(),", 'decodifica')
nuovi['decodifica.js'] = d

# ------------------------------------------------------------------------------------------------ index.html
h = leggi('index.html')
BOTTONI = '''
            <button data-tool="anca" class="ico" aria-label="Anca e arti" title="Anca e arti: indice acetabolare, angolo CE di Wiberg, Graf (ecografia dell'anca del lattante), lunghezza degli arti e asse meccanico. Clicca i punti indicati nel pannello"><b style="font-size:11px;line-height:18px">∠A</b></button>
            <button id="btn-costole" class="ico" aria-label="Costole srotolate" title="Costole srotolate (TC del torace): tutte le costole in un'immagine per cercare le fratture; un clic porta al punto nell'assiale"><b style="font-size:11px;line-height:18px">Cs</b></button>
            <button id="btn-perfusione" class="ico" aria-label="Perfusione TC" title="Perfusione TC dell'encefalo: mappe CBF, CBV, MTT e Tmax, core e penombra con i volumi (apri prima la serie della perfusione)"><b style="font-size:11px;line-height:18px">Pf</b></button>
            <button id="btn-eta-ossea" class="ico" aria-label="Età ossea" title="Età ossea: atlante di confronto con radiografie del polso di bambini e ragazzi, per sesso ed età"><b style="font-size:11px;line-height:18px">EO</b></button>'''
i = h.find('<button data-tool="t2s"')
if i < 0 or h.count('<button data-tool="t2s"') != 1:
    raise SystemExit('index.html: pulsante T2* non trovato')
j = h.index('</button>', i) + len('</button>')
h = h[:j] + BOTTONI + h[j:]
h = sostituisci(h, '<div id="calcio-pannello" class="eco-pannello calcio-pannello" hidden></div>',
                '<div id="calcio-pannello" class="eco-pannello calcio-pannello" hidden></div>\n<div id="clin-pannello" class="eco-pannello clin-pannello" hidden></div>', 'pannello')
nuovi['index.html'] = h

# ------------------------------------------------------------------------------------------------ style.css
s = leggi('style.css')
s += '''
/* 5/12: strumenti clinici (strumenti-clinici.js) */
.clin-pannello{width:min(380px,92vw);max-height:78vh;overflow:auto}
.clin-pannello .clin-corpo>*{margin:.35rem 0}
.clin-scelte{display:flex;flex-wrap:wrap;gap:.3rem;align-items:center}
.clin-scelte button{padding:.15rem .5rem;font-size:.82rem}
.clin-scelte button.on{background:var(--accento,#2563eb);color:#fff}
.clin-curva{display:block;max-width:100%;color:inherit}
.clin-atlante{display:flex;align-items:center;gap:.3rem}
.clin-atlante figure{margin:0;flex:1;text-align:center}
.clin-atlante img{max-width:100%;max-height:46vh;background:#000;border-radius:4px}
#misure-roi #btn-curve-tempo{margin-top:.3rem}
'''
nuovi['style.css'] = s

# ------------------------------------------------------------------------------------------------ lingua/en.json
en = json.loads(leggi('lingua/en.json'))
TRAD = {
    "Anca e arti": "Hip and limbs",
    "Anca e arti: indice acetabolare, angolo CE di Wiberg, Graf (ecografia dell'anca del lattante), lunghezza degli arti e asse meccanico. Clicca i punti indicati nel pannello": "Hip and limbs: acetabular index, Wiberg CE angle, Graf (infant hip ultrasound), leg length and mechanical axis. Click the points listed in the panel",
    "Costole srotolate": "Unfolded ribs",
    "Costole srotolate (TC del torace): tutte le costole in un'immagine per cercare le fratture; un clic porta al punto nell'assiale": "Unfolded ribs (chest CT): all ribs in one image to look for fractures; a click takes you to the point on the axial images",
    "Perfusione TC": "CT perfusion",
    "Perfusione TC dell'encefalo: mappe CBF, CBV, MTT e Tmax, core e penombra con i volumi (apri prima la serie della perfusione)": "Brain CT perfusion: CBF, CBV, MTT and Tmax maps, core and penumbra with volumes (open the perfusion series first)",
    "Età ossea": "Bone age",
    "Età ossea: atlante di confronto con radiografie del polso di bambini e ragazzi, per sesso ed età": "Bone age: comparison atlas of wrist radiographs of children and adolescents, by sex and age",
    "📈 Curve nel tempo e giudizio": "📈 Time curves and assessment",
    "Chiudi": "Close",
    "🦴 Costole srotolate": "🦴 Unfolded ribs",
    "🧠 Perfusione TC": "🧠 CT perfusion",
    "📈 Curve intensità-tempo": "📈 Time-intensity curves",
    "📐 Anca e arti": "📐 Hip and limbs",
    "✋ Età ossea: atlante di confronto": "✋ Bone age: comparison atlas",
    "Copia nel referto": "Copy to report",
    "Ricomincia": "Start again",
    "È la più simile": "This is the closest",
    "Maschio": "Male", "Femmina": "Female",
    "Sintesi": "Summary",
    "Core": "Core", "Mismatch": "Mismatch", "Rapporto": "Ratio",
    "Curve arteriosa (AIF) e venosa (VOF)": "Arterial (AIF) and venous (VOF) curves",
    "Indice acetabolare (RX bacino del bambino)": "Acetabular index (child pelvis X-ray)",
    "Angolo centro-margine di Wiberg (RX bacino)": "Wiberg centre-edge angle (pelvis X-ray)",
    "Graf (ecografia dell'anca del lattante)": "Graf (infant hip ultrasound)",
    "Lunghezza degli arti e asse meccanico (RX arti inferiori sotto carico)": "Leg length and mechanical axis (standing lower-limb X-ray)",
    "Il lato destro del paziente è a sinistra nell'immagine. ⌫ toglie l'ultimo punto, Esc ricomincia.": "The patient's right side is on the left of the image. ⌫ removes the last point, Esc starts again.",
    "Fatto: risultati sotto. Un nuovo clic ricomincia.": "Done: results below. A new click starts again.",
    "Giudizio:": "Assessment:", "solo curve": "curves only", "surrene": "adrenal", "fegato": "liver",
    "Disegna anche una ROI nel parenchima epatico sano (riferimento), alla stessa fase.": "Also draw an ROI in healthy liver parenchyma (reference), in the same phase.",
    "Clic su un punto": "Click a point",
    "Tutte le costole in un'immagine: in alto la testa, al centro la colonna, ai lati lo sterno (a sinistra il lato destro del paziente). Fratture: interruzioni o scalini della corticale, callo (osso in più).": "All ribs in one image: head at the top, spine in the middle, sternum at the sides (the patient's right side on the left). Fractures: breaks or steps in the cortex, callus (extra bone).",
    "dell'immagine: l'altro riquadro va alla stessa costola nell'assiale (punto collegato).": "of the image: the other panel goes to the same rib on the axial images (linked point).",
    "Spessore dello strato attorno alle costole": "Thickness of the slab around the ribs",
    "Confronta con l'immagine del paziente: nuclei di ossificazione del carpo, epifisi distali di radio e ulna (forma, larghezza rispetto alla metafisi, fusione).": "Compare with the patient's image: carpal ossification centres, distal radial and ulnar epiphyses (shape, width relative to the metaphysis, fusion).",
    "Clic {x} di {x}: {x}": "Click {x} of {x}: {x}",
    "Età {x} mesi": "Age {x} months",
}
for k_, v_ in TRAD.items():
    en.setdefault(k_, v_)
nuovi['lingua/en.json'] = json.dumps(en, ensure_ascii=False)

# ------------------------------------------------------------------------------------------------ scrittura
for f, t in nuovi.items():
    p = os.path.join(WEB, f)
    with open(p + '.tmp', 'w', encoding='utf-8') as h_:
        h_.write(t)
    os.replace(p + '.tmp', p)
print('modificati:', ', '.join(nuovi))
