#!/usr/bin/env python3
# 28/11: atlante del corpo anche nel visualizzatore gratuito, calcolato su richiesta su questo computer
# (TotalSegmentator «veloce 6 mm» o «preciso 3 mm» in ONNX int8, più processi in parallelo).
import json, os, shutil, sys
W = '/Volumes/Caloggero/piattaforma-quiz/cloud/web/'; M = '/Volumes/Caloggero/_modelli/corpo/'
def bak(p):
    if not os.path.exists(p + '.bak_1128crpcl'): shutil.copy(p, p + '.bak_1128crpcl')
def rep(t, o, n, nome):
    if n in t: return t
    if t.count(o) != 1: sys.exit(f'{nome}: trovato {t.count(o)} volte: {o[:90]!r}')
    return t.replace(o, n)

# ---- client con etichette e dimensioni dei modelli
modello = open('/Volumes/Caloggero/strumenti_claude/corpo/corpo-client.modello.js', encoding='utf-8').read()
info = json.load(open(M + 'ts6mm.json'))
et = [''] * 118
for k, v in info['etichette'].items():
    if int(k) > 0: et[int(k)] = v
mb = lambda f: round(os.path.getsize(M + f) / 1e6 + 29)   # modello + motore onnxruntime-web (circa 29 MB)
cl = modello.replace('__ETICHETTE__', json.dumps(et)).replace('__MB6__', str(mb('ts6mm_int8.onnx'))).replace('__MB3__', str(mb('ts3mm_int8.onnx')))
open(W + 'corpo-client.js', 'w', encoding='utf-8').write(cl); print('ok corpo-client.js')

# ---- cartella dei modelli (fuori da git: .onnx, .wasm, .mjs), licenze e LEGGIMI
C = W + 'modelli-ia/corpo-ts-v1/'; os.makedirs(C, exist_ok=True)
N = W + 'modelli-ia/noduli-v2/'
for f in ['ort.webgpu.min.mjs', 'ort-wasm-simd-threaded.asyncify.mjs', 'ort-wasm-simd-threaded.asyncify.wasm', 'LICENSE-onnxruntime-web.txt']: shutil.copy(N + f, C + f)
shutil.copy(M + 'ts6mm_int8.onnx', C + 'ts6mm.onnx'); shutil.copy(M + 'ts3mm_int8.onnx', C + 'ts3mm.onnx')
open(C + 'LEGGIMI.txt', 'w', encoding='utf-8').write(
    'Atlante del corpo nel visualizzatore gratuito di radio-quiz.it\n\n'
    'ts6mm.onnx, ts3mm.onnx: modelli TotalSegmentator (compito «total», Dataset297 3 mm e Dataset298 6 mm, nnU-Net 3d_fullres),\n'
    'Wasserthal J. et al., TotalSegmentator: Robust Segmentation of 104 Anatomic Structures in CT Images, Radiology: Artificial\n'
    'Intelligence 2023; https://github.com/wasserth/TotalSegmentator, licenza Apache-2.0 (codice e pesi di questo compito).\n'
    'Modifiche: esportati in ONNX con l\'argmax dentro il modello (uscita: etichetta uint8 per voxel) e compressi in int8\n'
    '(QDQ statico per canale, solo le convoluzioni). Script: strumenti_claude/corpo/esporta_corpo_onnx.py e quantizza_corpo.py.\n'
    'Motore: onnxruntime-web (MIT). Le immagini restano sul computer di chi usa il visualizzatore.\n')
open(C + 'LICENSE-TotalSegmentator.txt', 'w', encoding='utf-8').write(
    'TotalSegmentator — Copyright Jakob Wasserthal, University Hospital Basel. Licensed under the Apache License, Version 2.0\n'
    '(https://www.apache.org/licenses/LICENSE-2.0). The «total» task weights are released under the same license.\n')
print('ok cartella modelli')

# ---- app.js: il CRP anche nel visualizzatore gratuito
p = W + 'app.js'; t0 = t = open(p, encoding='utf-8').read()
t = rep(t, "const kCrp = (si) => { const s = V.serie[si]; return s ? `${V.caso?.id}:${studioDi(s).id}:${si}` : '-'; };\nconst corpoConsentito = () => !CLIENT && !!V.caso",
        "const kCrp = (si) => { const s = V.serie[si]; return !s ? '-' : CLIENT ? `cl:${studioDi(s).id}` : `${V.caso?.id}:${studioDi(s).id}:${si}`; };\nconst corpoConsentito = () => CLIENT || !!V.caso", 'kCrp')
t = rep(t, "  if (CRP.pronti.has(k)) return CRP.pronti.get(k);\n  if (!CLIENT && V.caso && V.caso.ia !== false && !CRP.dati.has(k)) {",
        "  if (CRP.pronti.has(k)) return CRP.pronti.get(k);\n  if (CLIENT) return null;\n  if (V.caso && V.caso.ia !== false && !CRP.dati.has(k)) {", 'corpoDi')
t = rep(t, "  b.hidden = CLIENT || !V.caso || !visibili().some(([q]) => corpoDi(q.sIdx));",
        "  b.hidden = CLIENT ? !(d || CRP.stato || visibili().some(([q]) => candidatiCorpo(q.sIdx).length)) : (!V.caso || !visibili().some(([q]) => corpoDi(q.sIdx)));", 'bottone')
t = rep(t, "  else if (!d) corpo = '<p class=\"small muted\">Per questa serie l\\'atlante del corpo non è disponibile: c\\'è solo nelle TC del torace e dell\\'addome segmentate prima della pubblicazione.</p>';",
        "  else if (CLIENT && CRP.stato) corpo = CRP.stato.f != null ? `<p class=\"small\"><progress max=\"1\" value=\"${CRP.stato.f}\"></progress> ${esc(CRP.stato.msg || '')}</p><p class=\"small muted\">Il calcolo gira su questo computer: le immagini non escono.</p>` : `<p class=\"small ko\">${esc(CRP.stato.msg || '')}</p>` + sceltaCorpoClient(si);\n"
        "  else if (!d) corpo = CLIENT ? sceltaCorpoClient(si) : '<p class=\"small muted\">Per questa serie l\\'atlante del corpo non è disponibile: c\\'è solo nelle TC del torace e dell\\'addome segmentate prima della pubblicazione.</p>';", 'pannello')
t = rep(t, "Strutture riconosciute da TotalSegmentator (licenza Apache-2.0), calcolate prima della pubblicazione: possono sbagliare ai bordi e nelle anatomie insolite.</p>`;",
        "${d.cl ? `Calcolato su questo computer con TotalSegmentator ${esc(d.cl.nome.toLowerCase())} (licenza Apache-2.0) in ${Math.max(1, Math.round(d.cl.ms / 1000))} s, ${d.cl.parti} ${d.cl.parti === 1 ? 'parte' : 'parti'} su ${d.cl.quanti} ${d.cl.quanti === 1 ? 'processo' : 'processi'}: può sbagliare ai bordi e nelle anatomie insolite. <button type=\"button\" class=\"ghost piccolo\" id=\"crp-rifai\">Ricalcola</button>` : 'Strutture riconosciute da TotalSegmentator (licenza Apache-2.0), calcolate prima della pubblicazione: possono sbagliare ai bordi e nelle anatomie insolite.'}</p>`;", 'fonte')
t = rep(t, "  if ($('#crp-opac')) $('#crp-opac').oninput = (e) => { CRP.opac = +e.target.value; disegna(); };\n  legaTrascinaPannello(box);",
        "  if ($('#crp-opac')) $('#crp-opac').oninput = (e) => { CRP.opac = +e.target.value; disegna(); };\n"
        "  if ($('#crp-avvia')) $('#crp-avvia').onclick = () => { const q = box.querySelector('input[name=\"crp-mod\"]:checked')?.value || 'veloce'; try { localStorage.setItem('rq-crp-modello', q); } catch {} calcolaCorpoClient(+$('#crp-serie').value, q); };\n"
        "  if ($('#crp-rifai')) $('#crp-rifai').onclick = () => { CRP.pronti.delete(kCrp(P().sIdx)); CRP.on = false; pannelloCorpo(); aggiornaBottoneCorpo(); disegna(); };\n"
        "  legaTrascinaPannello(box);", 'handler')
JS = r'''// visualizzatore gratuito: serie TC adatte (almeno 40 immagini, strato fino a 5 mm), la più lunga per prima
function candidatiCorpo(si) {
  const s0 = V.serie[si]; if (!CLIENT || !s0) return [];
  const st = studioDi(s0).id;
  return V.serie.map((s, q) => ({ s, q, img: V.pannelli.find((x) => x.sIdx === q && x.img)?.img })).filter(({ s, img }) => studioDi(s).id === st && (s.files?.length || 0) >= 40
    && (img ? img.modalita === 'CT' && !img.rgb && (img.spessore || 1) <= 5.5 : modalitaStudio(st) === 'CT') && !/\b(scout|topo|localizer|dose|mip|3d|vr)\b/i.test(studioDi(s).nome || ''))
    .sort((a, b) => (b.s.files.length - a.s.files.length) || a.q - b.q).map(({ s, q }) => ({ q, nome: studioDi(s).nome || `serie ${q + 1}`, n: s.files.length }));
}
let CC = null;
const caricaCC = async () => (CC ||= await import('./corpo-client.js'));
function sceltaCorpoClient(si) {
  if (!CC) caricaCC().then(() => { if (!$('#crp-pannello').hidden) pannelloCorpo(); }).catch(() => {});
  const c = candidatiCorpo(si);
  if (!c.length) return '<p class="small muted">Serve una TC del torace o dell\'addome (almeno 40 immagini, strato fino a 5 mm): in questo esame non la trovo.</p>';
  const scelto = (() => { try { return localStorage.getItem('rq-crp-modello') || 'veloce'; } catch { return 'veloce'; } })();
  const mem = navigator.deviceMemory, cpu = navigator.hardwareConcurrency;
  const MODI = CC?.MODELLI || { veloce: { nome: 'Veloce (6 mm)', mb: 46, pro: 'pochi secondi', contro: 'strutture sottili approssimative', memoria: 0.4 }, preciso: { nome: 'Preciso (3 mm)', mb: 46, pro: 'più preciso', contro: 'qualche minuto', memoria: 1.8 } };
  const proc = (q) => (CC ? CC.quantiWorker(q) : 1);
  return `<p class="small">Riconosce vertebre e coste numerate, polmoni, vasi, organi e muscoli della TC, <b>su questo computer</b>: le immagini non escono. Scegli il modello secondo il tuo computer.</p>
    <label class="small">Serie <select id="crp-serie">${c.map((x, i) => `<option value="${x.q}"${x.q === si ? ' selected' : ''}>${esc(x.nome)} (${x.n} immagini)${i === 0 ? ' · consigliata' : ''}</option>`).join('')}</select></label>
    <div class="crp-modelli">${Object.entries(MODI).map(([q, m]) => `<label class="crp-modello"><input type="radio" name="crp-mod" value="${q}"${q === scelto ? ' checked' : ''}> <b>${esc(m.nome)}</b> <span class="muted">· ${m.mb} MB da scaricare una volta · ${proc(q)} ${proc(q) === 1 ? 'processo' : 'processi'} in parallelo</span><br><span class="small">✓ ${esc(m.pro)}</span><br><span class="small muted">✗ ${esc(m.contro)}</span></label>`).join('')}</div>
    <button type="button" class="primary piccolo" id="crp-avvia">Calcola l'atlante del corpo</button>
    <p class="small muted">${mem ? `Questo computer: circa ${mem >= 8 ? 'almeno 8' : mem} GB di memoria` : 'Memoria del computer non nota'}${cpu ? `, ${cpu} processori` : ''}. Modelli TotalSegmentator (Wasserthal et al., licenza Apache-2.0), compressi per il browser.</p>`;
}
async function calcolaCorpoClient(si, q) {
  const k = kCrp(si), mostra = () => { if (!$('#crp-pannello').hidden) pannelloCorpo(); aggiornaBottoneCorpo(); };
  try {
    CRP.stato = { f: 0, msg: 'Preparo…' }; mostra();
    const C = await caricaCC();
    if (!(await C.giaScaricato(q))) await C.scarica(q, (f, msg) => { CRP.stato = { f: 0.3 * f, msg }; mostra(); });
    const vol = await volumeDi(si, (a, b) => { CRP.stato = { f: 0.3 + 0.05 * a / b, msg: `Carico le immagini (${a}/${b})…` }; mostra(); });
    const r = await C.segmenta(vol, { qualita: q, avanza: (f, msg) => { CRP.stato = { f: 0.35 + 0.65 * f, msg }; mostra(); } });
    const conta = new Uint32Array(256); for (let i = 0; i < r.lab.length; i++) conta[r.lab[i]]++;
    CRP.pronti.set(k, { geo: r.geo, lab: r.lab, fs: null, conta, lut: {}, cl: { nome: C.MODELLI[q].nome, ms: r.ms, parti: r.parti, quanti: r.quanti } });
    CRP.stato = null; CRP.on = true; if (CRP.modo === 'fegato') CRP.modo = 'scheletro';
    mostra(); disegna();
  } catch (e) { CRP.stato = { msg: 'Calcolo non riuscito: ' + (e?.message || e) + '. Prova il modello veloce o chiudi altre schede.' }; mostra(); }
}
'''
t = rep(t, "function nomeCorpo(d, q) {", JS + "function nomeCorpo(d, q) {", 'js client')
if t != t0: bak(p); open(p, 'w', encoding='utf-8').write(t); print('ok app.js')

# ---- stile e inglese
p = W + 'style.css'; s0 = s = open(p, encoding='utf-8').read()
if '.crp-modelli' not in s: s += '\n/* 28/11: scelta del modello dell\'atlante del corpo (visualizzatore gratuito) */\n.crp-modelli{display:grid;gap:.4rem;margin:.4rem 0}.crp-modello{display:block;padding:.45rem .6rem;border:1px solid var(--bord);border-radius:10px;cursor:pointer}.crp-modello:has(input:checked){border-color:var(--acc);background:color-mix(in srgb,var(--acc) 8%,transparent)}\n'
if s != s0: bak(p); open(p, 'w', encoding='utf-8').write(s); print('ok css')
p = W + 'lingua/en.json'; s = open(p, encoding='utf-8').read().rstrip(); d = json.loads(s)
EN = {"Riconosce vertebre e coste numerate, polmoni, vasi, organi e muscoli della TC, ": 'Recognises numbered vertebrae and ribs, lungs, vessels, organs and muscles in the CT, ',
      'su questo computer': 'on this computer', ': le immagini non escono. Scegli il modello secondo il tuo computer.': ': the images never leave it. Choose the model that suits your computer.',
      "Calcola l'atlante del corpo": 'Compute the body atlas', 'Ricalcola': 'Recompute', 'Veloce (6 mm)': 'Fast (6 mm)', 'Preciso (3 mm)': 'Accurate (3 mm)',
      "Serve una TC del torace o dell'addome (almeno 40 immagini, strato fino a 5 mm): in questo esame non la trovo.": 'A chest or abdominal CT is needed (at least 40 images, slices up to 5 mm): none found in this exam.',
      'pochi secondi su qualunque computer recente; poca memoria (circa 0,4 GB per processo)': 'a few seconds on any recent computer; little memory (about 0.4 GB per process)',
      'griglia di 6 mm: organi, vertebre e vasi grandi bene, coste e strutture sottili approssimative': '6 mm grid: organs, vertebrae and large vessels are fine, ribs and thin structures approximate',
      'come nei casi del sito: coste, vasi e vertebre più precisi': 'as in the site cases: more accurate ribs, vessels and vertebrae',
      'da 1 a 5 minuti secondo il computer; circa 1,8 GB di memoria per processo': '1 to 5 minutes depending on the computer; about 1.8 GB of memory per process'}
nuove = {k: v for k, v in EN.items() if k not in d}
if nuove:
    s = s[:-1] + ''.join(', ' + json.dumps(k, ensure_ascii=False) + ': ' + json.dumps(v, ensure_ascii=False) for k, v in nuove.items()) + '}\n'
    json.loads(s); bak(p); open(p, 'w', encoding='utf-8').write(s); print('ok en', len(nuove))
