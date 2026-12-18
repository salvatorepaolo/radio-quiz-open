# Albero coronarico con IA nel visualizzatore (17/12/2026): pulsante in «Altre misure», rete nel browser (coronarie-ia.js),
# risultato come segmentazione modificabile (pennello e gomma, STL, DICOM SEG). Non nella versione per le aziende.
import json, os, sys
W = os.path.normpath(sys.argv[1]) if len(sys.argv) > 1 else os.path.normpath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'piattaforma-quiz', 'cloud', 'web'))
def sost(t, a, b, n=1):
    assert t.count(a) == n, (a[:80], t.count(a)); return t.replace(a, b)
f = os.path.join(W, 'app.js'); s = open(f, encoding='utf8').read()
if 'async function alberoCoronaricoIA(' not in s:
    s = sost(s, '<span class="chiave"><button class="vai" data-i="${i}" title="${v.pet ?', '<span class="chiave"><button class="vai" data-i="${i}" title="${v.ia ? esc(v.ia) + \': \' : \'\'}${v.pet ?')
    s = sost(s, "}\">◆ ${v.pet ?", "}\">◆ ${v.ia ? '<b class=\"marchio-ia\">IA</b> ' + esc(v.iaBreve || '') + ' · ' : ''}${v.pet ?")
    BLOCCO = r'''
// ---------------------------------------------------------------- albero coronarico con IA (17/12/2026)
// Rete 3D U-Net (MIT) addestrata su ImageCAS (dati CC BY-NC): solo nel sito gratuito e nel visualizzatore scaricabile,
// mai nella versione per le aziende. Tutto nel browser (coronarie-ia.js); il risultato è una segmentazione come le
// altre: si corregge con pennello e gomma e si esporta (STL, DICOM SEG) dal visualizzatore scaricabile.
async function alberoCoronaricoIA() {
  if (AZIENDA()) return;
  const p = P(), img = p.img;
  if (!img || img.modalita !== 'CT' || img.rgb || !img.iop || p.frames.length < 40) { avvisoBreve('Albero coronarico con IA: apri un\'angio-TC coronarica (TC con mezzo di contrasto, almeno 40 immagini)'); return; }
  const si = p.sIdx, M = await import('./coronarie-ia.js'), box = $('#caricamento');
  const mostra = (t) => { box.hidden = false; box.textContent = t; };
  try {
    if (!(await M.giaScaricato())) mostra(`Scarico la rete delle coronarie (${M.DIMENSIONE}, una volta sola)…`);
    const vol = await volumeDi(si, (a, b) => mostra(`Albero coronarico con IA: carico le immagini ${a} / ${b}…`));
    // campo di vista grande (torace, aorta): cubo di 20 cm attorno al centro dell'immagine aperta, che va messa al livello del cuore
    const r = await M.alberoCoronarico(vol, (f, t) => mostra(`Albero coronarico con IA: ${t} (${Math.round(f * 100)}%)`), aPaziente(img, { x: img.cols / 2, y: img.rows / 2 }));
    if (!r.maschere.size) { avvisoBreve('La rete non ha trovato coronarie in questa serie (serve un\'angio-TC coronarica con buon contrasto)'); return; }
    const st = studioDi(V.serie[si]), idxs = [...r.maschere.keys()].sort((a, b) => a - b), mezzo = idxs[idxs.length >> 1], l = r.maschere.get(mezzo);
    const v = { sIdx: si, k: V.attivo, maschere: r.maschere, vol: 0, media: 0, sconfina: false, estensione: 0, unita: unita(img), pet: null, diametro: 0, studio: st.id, data: st.data,
      idx: mezzo, x: l[0] % img.cols, y: (l[0] / img.cols) | 0, _cv: new Map(), manuale: true, ia: 'Coronarie, segmentazione con IA (rete 3D U-Net addestrata su ImageCAS): da controllare', iaBreve: 'coronarie' };
    V.volumi.push(v); SEG.sel = V.volumi.length - 1;
    await ricalcolaSeg(v);
    avvisoBreve(`Albero coronarico con IA: ${Math.round(r.voxel)} mm³ in ${r.finestre} finestre, ${virgola(r.secondi, 0)} s. Contorno arancione sulle immagini: controllalo e correggilo con pennello e gomma; per la stenosi usa la CPR.`);
  } catch (e) { console.error(e); avvisoBreve('Albero coronarico con IA non riuscito: ' + (e?.message || e)); }
  finally { box.hidden = true; }
}
$('#btn-coronarie-ia')?.addEventListener('click', () => alberoCoronaricoIA());
'''
    s = sost(s, "\n// ---------------------------------------------------------------- funzione del VS dalla TC multifase (17/12/2026)\n", BLOCCO + "\n// ---------------------------------------------------------------- funzione del VS dalla TC multifase (17/12/2026)\n")
    open(f, 'w', encoding='utf8').write(s)
f = os.path.join(W, 'index.html'); h = open(f, encoding='utf8').read()
if 'id="btn-coronarie-ia"' not in h:
    i = h.index('<button data-tool="ftc"'); j = h.index('</button>', i) + len('</button>')
    h = h[:j] + ('\n            <button id="btn-coronarie-ia" class="ico solo-gratuito" aria-label="Albero coronarico con IA" title="Albero coronarico con IA (angio-TC coronarica): la rete segmenta le coronarie nel tuo computer; il risultato si corregge con pennello e gomma. Rete addestrata su ImageCAS (dati non commerciali): da controllare, non è un dispositivo medico">'
                 '<b style="font-size:10px;line-height:1">IA<br>♥</b></button>') + h[j:]
    open(f, 'w', encoding='utf8').write(h)
f = os.path.join(W, 'style.css'); c = open(f, encoding='utf8').read()
if 'body.azienda .solo-gratuito' not in c:
    c = c.rstrip('\n') + '\nbody.azienda .solo-gratuito{display:none!important}\n'; open(f, 'w', encoding='utf8').write(c)
f = os.path.join(W, 'client', 'sw.js'); w = open(f, encoding='utf8').read()
if "'/coronarie-ia.js'" not in w:
    w = sost(w, "'/funzione-tc.js', ", "'/funzione-tc.js', '/coronarie-ia.js', '/coronarie-worker.js', "); open(f, 'w', encoding='utf8').write(w)
f = os.path.join(W, 'lingua', 'en.json'); en = json.load(open(f, encoding='utf8'))
for k, v in {
 'Albero coronarico con IA': 'Coronary tree with AI',
 'Albero coronarico con IA (angio-TC coronarica): la rete segmenta le coronarie nel tuo computer; il risultato si corregge con pennello e gomma. Rete addestrata su ImageCAS (dati non commerciali): da controllare, non è un dispositivo medico':
   'Coronary tree with AI (coronary CT angiography): the network segments the coronary arteries on your computer; the result can be corrected with brush and eraser. Network trained on ImageCAS (non-commercial data): to be checked, it is not a medical device',
 "Albero coronarico con IA: apri un'angio-TC coronarica (TC con mezzo di contrasto, almeno 40 immagini)": 'Coronary tree with AI: open a coronary CT angiography (contrast CT, at least 40 images)',
 "La rete non ha trovato coronarie in questa serie (serve un'angio-TC coronarica con buon contrasto)": 'The network found no coronary arteries in this series (it needs a coronary CT angiography with good contrast)',
}.items(): en.setdefault(k, v)
open(f, 'w', encoding='utf8').write(json.dumps(en, ensure_ascii=False))
print('ok')

# licenze e crediti: modello e dati di addestramento
f = os.path.join(W, 'licenze.html'); h = open(f, encoding='utf8').read()
if 'coronarie-v1' not in h:
    i = h.index('<tr><td>Rete per le fratture in radiografia'); j = h.index('</tr>', i) + len('</tr>')
    h = h[:j] + ('\n      <tr><td>Rete per l\'albero coronarico (<code>modelli-ia/coronarie-v1/coronarie.onnx</code>)</td><td>Noah Schuetz, 3D U-Net di MONAI (Apache-2.0), '
                 '<a href="https://huggingface.co/noahschuetz/coronary-segmentation">huggingface.co/noahschuetz/coronary-segmentation</a>; convertita in ONNX e quantizzata da radio-quiz.it</td>'
                 '<td class="lic"><a href="modelli-ia/coronarie-v1/LICENSE-modello-MIT.txt">MIT</a>; dati di addestramento CC BY-NC 4.0 (<a href="modelli-ia/coronarie-v1/LICENSE-dati-addestramento.txt">dettagli</a>)</td>'
                 '<td>solo sito gratuito e visualizzatore scaricabile, non nella versione per le aziende; codice in <code>strumenti_claude/coronarie</code>; strumento didattico</td></tr>') + h[j:]
    i = h.index('<tr><td>FracAtlas</td>'); j = h.index('</tr>', i) + len('</tr>')
    h = h[:j] + ('\n      <tr><td>ImageCAS</td><td>Zeng A. et al. (2023). ImageCAS: A large-scale dataset and benchmark for coronary artery segmentation based on computed tomography angiography images. '
                 'Computerized Medical Imaging and Graphics. <a href="https://doi.org/10.48550/arXiv.2211.01607">arXiv:2211.01607</a>. Dati su <a href="https://www.kaggle.com/datasets/xiaoweixumedicalai/imagecas">Kaggle</a>.</td>'
                 '<td class="lic">CC BY-NC 4.0</td><td>addestramento della rete dell\'albero coronarico (non da radio-quiz.it); casi del sito gratuito</td></tr>') + h[j:]
    open(f, 'w', encoding='utf8').write(h)
# pubblicazione per le aziende: niente rete delle coronarie (dati non commerciali)
f = os.path.join(W, '..', 'pubblica.command'); c = open(f, encoding='utf8').read()
if 'modelli-ia/coronarie-' not in c:
    a = '[ "${MODO}" = "azienda" ] && NOPUB+=(--exclude "eta-ossea/*" --exclude "lib/eta-ossea/*")'
    i = c.index(a); j = c.index('\n', i)
    c = c[:j] + '\n[ "${MODO}" = "azienda" ] && NOPUB+=(--exclude "modelli-ia/coronarie-*" --exclude "coronarie-ia.js" --exclude "coronarie-worker.js")   # 17/12: albero coronarico, dati ImageCAS non commerciali: solo sito gratuito' + c[j:]
    open(f, 'w', encoding='utf8').write(c)
print('ok 2')
