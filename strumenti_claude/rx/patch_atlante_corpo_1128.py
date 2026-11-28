#!/usr/bin/env python3
# 28/11: atlante del corpo nei casi del sito (TC del torace e dell'addome): strutture di TotalSegmentator sopra le
# immagini come l'atlante dell'encefalo; vertebre e coste numerate (con il livello scritto sulle vertebre), polmoni,
# vasi, organi, muscoli e segmenti epatici di Couinaud (.fs.gz); nome sotto il puntatore; solo dopo la risposta.
import json, os, shutil, sys
W = '/Volumes/Caloggero/piattaforma-quiz/cloud/web/'
def bak(p):
    if not os.path.exists(p + '.bak_1128crp'): shutil.copy(p, p + '.bak_1128crp')
def rep(t, o, n, nome, prima=False, dopo=False):
    if n in t: return t
    if t.count(o) != 1: sys.exit(f'{nome}: trovato {t.count(o)} volte: {o[:90]!r}')
    return t.replace(o, (n + o) if prima else (o + n) if dopo else n)
def scrivi(p, t, t0):
    if t != t0: bak(p); open(p, 'w', encoding='utf-8').write(t); print('ok', p)

p = W + 'index.html'; t0 = t = open(p, encoding='utf-8').read()
i = t.index('<button id="btn-atlante"'); j = t.index('</button>', i) + len('</button>')
BTN = ('\n        <button id="btn-corpo" class="ico" type="button" hidden aria-label="Atlante del corpo" title="Atlante del corpo: vertebre e coste numerate, polmoni, vasi, organi e segmenti del fegato sopra le immagini, con il nome sotto il puntatore">'
       '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'
       '<rect x="9" y="2.5" width="6" height="3.6" rx="1.2"/><rect x="8.6" y="7.6" width="6.8" height="3.8" rx="1.2"/><rect x="8.3" y="12.9" width="7.4" height="4" rx="1.3"/><path d="M9.5 18.6 12 21.5l2.5-2.9"/><path d="M8.6 9.5C6 9.8 4.3 11.4 3.8 13.6M15.4 9.5c2.6.3 4.3 1.9 4.8 4.1"/></svg></button>')
if 'id="btn-corpo"' not in t: t = t[:j] + BTN + t[j:]
t = rep(t, '<div id="atl-pannello" class="eco-pannello cfia-pannello nod-pannello atl-pannello" hidden></div>',
        '\n<div id="crp-pannello" class="eco-pannello cfia-pannello nod-pannello atl-pannello crp-pannello" hidden></div>', 'html pannello', dopo=True)
scrivi(p, t, t0)

p = W + 'app.js'; t0 = t = open(p, encoding='utf-8').read()
JS = r'''// ---- atlante del corpo (28/11): nelle TC del torace e dell'addome dei casi del sito, le strutture riconosciute da
// TotalSegmentator (calcolate sul Mac prima della pubblicazione, licenza Apache-2.0) sopra le immagini, come l'atlante
// dell'encefalo: vertebre e coste numerate, polmoni, vasi, organi, muscoli e segmenti epatici di Couinaud
// (compito «liver_segments», file <serie>.fs.gz); nome sotto il puntatore; agli studenti solo dopo la risposta.
const CRP = { on: false, modo: (() => { try { return localStorage.getItem('rq-crp-modo') || 'scheletro'; } catch { return 'scheletro'; } })(),
  nomi: true, scritte: true, opac: 0.4, contorni: false, dati: new Map(), pronti: new Map(), sotto: null, raf: 0, colori: new WeakMap() };
const CRP_MODI = { scheletro: 'Vertebre e coste', polmoni: 'Polmoni e vie aeree', vasi: 'Vasi', organi: 'Organi', muscoli: 'Muscoli', fegato: 'Segmenti del fegato', tutto: 'Tutto insieme' };
const CRP_RE = { scheletro: /^(vertebrae_|rib_|sacrum$|sternum$|costal_cartilages$|hip_|femur_|humerus_|scapula_|clavicula_|skull$)/,
  polmoni: /^(lung_(upper|middle|lower)_lobe|trachea$)/,
  vasi: /^(aorta$|pulmonary_(artery|vein)|brachiocephalic|subclavian|common_carotid|superior_vena|inferior_vena|portal_vein|iliac_|atrial_appendage)/,
  organi: /^(spleen$|kidney_(left|right)$|liver$|gallbladder$|stomach$|pancreas$|adrenal_gland|esophagus$|small_bowel$|duodenum$|colon$|urinary_bladder$|prostate$|thyroid_gland|heart$)/,
  muscoli: /^(gluteus_|autochthon|iliopsoas)/ };
const CRP_REPERTI = /cyst|nodul|lesion|effusion|hemorrhage|bleed/;
const SEG_FEGATO = ['', 'I (lobo caudato)', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII'];
const COL_SEG_FEGATO = [null, [204, 121, 167], [86, 180, 233], [0, 158, 115], [240, 228, 66], [0, 114, 178], [213, 94, 0], [230, 159, 0], [120, 200, 80]];
const COL_COSTE = [[230, 25, 75], [60, 180, 75], [255, 225, 25], [0, 130, 200], [245, 130, 48], [145, 30, 180], [70, 240, 240], [240, 50, 230], [210, 245, 60], [250, 190, 212], [0, 128, 128], [170, 110, 40]];
const COL_RACHIDE = { C: [86, 180, 233], T: [0, 170, 120], L: [240, 160, 0], S: [204, 121, 167] };
function coloreScheletro(n) {
  let m;
  // vertebre: un colore per tratto (cervicale, dorsale, lombare, sacro), più chiaro e più scuro alternati per contarle
  if ((m = n.match(/^vertebrae_([CTLS])(\d+)$/))) { const b = COL_RACHIDE[m[1]], f = +m[2] % 2 ? 1 : 0.6; return b.map((x) => Math.round(x * f + 30 * (1 - f))); }
  if ((m = n.match(/^rib_(left|right)_(\d+)$/))) return COL_COSTE[(+m[2] - 1) % 12];   // stessa costa: stesso colore a destra e a sinistra
  if (n === 'sacrum') return COL_RACHIDE.S;
  return [226, 219, 200];
}
const kCrp = (si) => { const s = V.serie[si]; return s ? `${V.caso?.id}:${studioDi(s).id}:${si}` : '-'; };
const corpoConsentito = () => !CLIENT && !!V.caso && V.caso.ia !== false && !bloccoEsame() && !funzioneSpenta('anatomia') && repertiIAConsentiti();
const eCorpo = (geo) => !!geo && geo.atlante !== 'encefalo' && Object.values(geo.etichette || {}).filter((n) => Object.values(CRP_RE).some((r) => r.test(n))).length >= 8;
async function scaricaGz(url) {
  const r = await fetch(url, { credentials: 'same-origin' }); if (!r.ok) return null;
  return new Uint8Array(await new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer());
}
async function caricaCorpo(si) {
  if (CLIENT || !V.caso || V.caso.ia === false || !(await impostazioniIA())) return null;
  const st = studioDi(V.serie[si]).id;
  const cand = [si, ...V.serie.map((_, q) => q).filter((q) => q !== si && studioDi(V.serie[q]).id === st && V.serie[q].files.length >= 40)];
  for (const q of cand) {
    const cart = V.serie[q].files[0].split('/')[1];
    try {
      const geo = await geoIA(cart); if (!eCorpo(geo)) continue;
      const lab = await scaricaGz(`/casi/${V.caso.id}/ia/${cart}.lab.gz`); if (!lab) continue;
      const fs = geo.segmenti_fegato ? await scaricaGz(`/casi/${V.caso.id}/ia/${geo.segmenti_fegato}`).catch(() => null) : null;
      const n = new Uint32Array(256); for (let i = 0; i < lab.length; i++) n[lab[i]]++;
      return { geo, lab, fs: fs && fs.length === lab.length ? { geo, lab: fs } : null, conta: n, lut: {} };
    } catch { /* nessuna segmentazione del corpo per questa serie */ }
  }
  return null;
}
function corpoDi(si) {
  const k = kCrp(si);
  if (CRP.pronti.has(k)) return CRP.pronti.get(k);
  if (!CLIENT && V.caso && V.caso.ia !== false && !CRP.dati.has(k)) {
    CRP.dati.set(k, caricaCorpo(si).catch(() => null).then((d) => { CRP.pronti.set(k, d); aggiornaBottoneCorpo(); if (d && CRP.on) disegna(); return d; }));
  }
  return null;
}
function lutCorpo(d, modo) {
  if (d.lut[modo]) return d.lut[modo];
  const l = new Array(256).fill(null);
  if (modo === 'fegato') for (let v = 1; v <= 8; v++) l[v] = COL_SEG_FEGATO[v];
  else for (const [k, n] of Object.entries(d.geo.etichette)) {
    if (CRP_REPERTI.test(n) || (modo !== 'tutto' && !CRP_RE[modo]?.test(n))) continue;
    if (modo === 'tutto' && !Object.values(CRP_RE).some((r) => r.test(n))) continue;
    l[+k] = CRP_RE.scheletro.test(n) ? coloreScheletro(n) : coloreIANome(+k, n);
  }
  return (d.lut[modo] = l);
}
const stratoCorpo = (d) => (CRP.modo === 'fegato' ? d.fs : d);
const sigla = (n) => (n === 'sacrum' ? 'S' : n.replace('vertebrae_', ''));
function disegnaCorpo(k, g, img) {
  if (!CRP.on || !corpoConsentito()) return;
  const p = P(k), d = corpoDi(p.sIdx), o = d && stratoCorpo(d); if (!o) return;
  const dpr = window.devicePixelRatio || 1, lato = Math.max(img.cols, img.rows);
  const f = Math.max(1, Math.min(4, Math.round(Math.abs(g.sx) * dpr), Math.floor(1600 / lato)));
  const m = lato > 1024 ? etichetteImmagine(o, img, 2) : etichetteLisce(o, img, f);
  const chiave = `${CRP.modo}|${CRP.opac}|${CRP.contorni ? 1 : 0}`;
  let c = CRP.colori.get(m);
  if (c?.chiave !== chiave) {
    const cv = document.createElement('canvas'); cv.width = m.w; cv.height = m.h;
    const cx = cv.getContext('2d'), id = cx.createImageData(m.w, m.h), lut = lutCorpo(d, CRP.modo), a = Math.round(255 * CRP.opac);
    const L = m.l, Wm = m.w, s = m.passo < 1 ? Math.max(1, Math.round(0.5 / m.passo)) : 1;
    const bordo = (i, v) => { const x = i % Wm; for (let q = 1; q <= s; q++) if ((x >= q && L[i - q] !== v) || (x < Wm - q && L[i + q] !== v) || (i >= q * Wm && L[i - q * Wm] !== v) || (i + q * Wm < L.length && L[i + q * Wm] !== v)) return true; return false; };
    // baricentro di ogni vertebra in questa immagine, per scriverci il livello
    const vert = CRP.modo === 'scheletro' || CRP.modo === 'tutto' ? new Map() : null, et = d.geo.etichette;
    for (let i = 0; i < L.length; i++) {
      const v = L[i], col = lut[v]; if (!col) continue;
      if (vert && /^vertebrae_|^sacrum$/.test(et[v] || '')) { const b = vert.get(v) || { x: 0, y: 0, n: 0 }; b.x += i % Wm; b.y += (i / Wm) | 0; b.n++; vert.set(v, b); }
      if (CRP.contorni && !bordo(i, v)) continue;
      const j = i * 4; id.data[j] = col[0]; id.data[j + 1] = col[1]; id.data[j + 2] = col[2]; id.data[j + 3] = CRP.contorni ? 240 : a;
    }
    cx.putImageData(id, 0, 0);
    const min = 60 / (m.passo * m.passo);   // almeno ~60 pixel dell'immagine: niente scritte sui frammenti
    c = { chiave, cv, vert: vert ? [...vert].filter(([, b]) => b.n >= min).map(([v, b]) => ({ t: sigla(et[v]), x: b.x / b.n, y: b.y / b.n })) : [] };
    CRP.colori.set(m, c);
  }
  ctx.save(); ruotaCtx(g); ctx.imageSmoothingEnabled = m.passo < 1;
  ctx.drawImage(c.cv, g.x, g.y, m.w * m.passo * g.sx, m.h * m.passo * g.sy); ctx.restore();
  if (CRP.scritte && c.vert.length) {
    ctx.save(); ctx.font = 'bold 12px system-ui, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    for (const e of c.vert) { const q = aSchermo(g, { x: (e.x + 0.5) * m.passo - 0.5, y: (e.y + 0.5) * m.passo - 0.5 }); testoContorno(e.t, q.x, q.y, '#fff'); }
    ctx.restore();
  }
  const t = CRP.sotto;
  if (t && t.k === k && t.nome) { ctx.save(); ctx.font = 'bold 13px system-ui, sans-serif'; testoContorno(t.nome, t.x + 14, t.y - 10, '#fff'); ctx.restore(); }
}
function nomeCorpo(d, q) {
  if (CRP.modo === 'fegato') { const v = d.fs ? etichettaIn(d.fs, q) : 0; return v ? `segmento ${SEG_FEGATO[v]} del fegato` : ''; }
  const v = etichettaIn(d, q), n = d.geo.etichette[v];
  if (!v || !n || CRP_REPERTI.test(n) || !lutCorpo(d, CRP.modo)[v]) return '';
  return nomeIA(n);
}
canvas.addEventListener('pointermove', (e) => {
  if (!CRP.on || !CRP.nomi || e.buttons || e.pointerType === 'touch') { if (CRP.sotto) { CRP.sotto = null; disegna(); } return; }
  const r = canvas.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top, k = pannelloSotto(x, y), p = P(k);
  const d = p?.img?.ipp && corpoConsentito() ? corpoDi(p.sIdx) : null;
  const nome = d ? nomeCorpo(d, aPaziente(p.img, aImmagine(geometriaDi(k), x, y))) : '';
  if ((CRP.sotto?.nome || '') === nome && !nome) return;
  CRP.sotto = nome ? { k, x, y, nome } : null;
  CRP.raf ||= requestAnimationFrame(() => { CRP.raf = 0; disegna(); });
});
canvas.addEventListener('pointerleave', () => { if (CRP.sotto) { CRP.sotto = null; disegna(); } });
function aggiornaBottoneCorpo() {
  const b = $('#btn-corpo'); if (!b) return;
  const si = P()?.sIdx, d = si != null ? corpoDi(si) : null;
  b.hidden = CLIENT || !V.caso || !visibili().some(([q]) => corpoDi(q.sIdx));
  b.classList.toggle('on', CRP.on && !!d);
  if (!$('#crp-pannello').hidden) pannelloCorpo();
}
function legendaCorpo(d) {
  const voce = (c, t) => `<span class="atl-voce"><i style="background:rgb(${c.join(',')})"></i>${esc(t)}</span>`;
  if (CRP.modo === 'fegato') return SEG_FEGATO.slice(1).map((t, i) => voce(COL_SEG_FEGATO[i + 1], 'segmento ' + t)).join('');
  if (CRP.modo === 'scheletro') {
    const tratti = [['C', 'vertebre cervicali'], ['T', 'vertebre dorsali'], ['L', 'vertebre lombari'], ['S', 'sacro']]
      .filter(([x]) => Object.entries(d.geo.etichette).some(([k, n]) => d.conta[+k] && (x === 'S' ? /^vertebrae_S|^sacrum$/ : new RegExp(`^vertebrae_${x}\\d`)).test(n)));
    return tratti.map(([x, tt]) => voce(COL_RACHIDE[x], tt)).join('') + (Object.values(d.geo.etichette).some((n) => /^rib_/.test(n)) ? `<span class="atl-voce">coste: un colore per numero, uguale a destra e a sinistra</span>` : '');
  }
  const lut = lutCorpo(d, CRP.modo), visti = new Map();
  for (const [k, n] of Object.entries(d.geo.etichette)) { if (!lut[+k] || !d.conta[+k]) continue; const b = nomeIA(n).replace(/ (sin\.|dx)$/, ''); if (!visti.has(b)) visti.set(b, lut[+k]); }
  return [...visti].slice(0, 40).map(([t, c]) => voce(c, t)).join('');
}
function pannelloCorpo() {
  const box = $('#crp-pannello'), si = P()?.sIdx, d = si != null ? corpoDi(si) : null;
  box.hidden = false;
  const testa = `<div class="riga eco-testa" title="Trascina per spostare il pannello"><b>🦴 Atlante del corpo</b><span class="spacer"></span><button type="button" class="ghost piccolo" id="crp-chiudi" title="Chiudi">✕</button></div>`;
  let corpo;
  if (!corpoConsentito()) corpo = '<p class="small muted">L\'atlante si vede dopo la risposta: prima guarda le immagini da solo.</p>';
  else if (!d) corpo = '<p class="small muted">Per questa serie l\'atlante del corpo non è disponibile: c\'è solo nelle TC del torace e dell\'addome segmentate prima della pubblicazione.</p>';
  else {
    const modi = Object.entries(CRP_MODI).map(([m, tt]) => `<button type="button" class="ghost piccolo${CRP.modo === m ? ' on' : ''}" data-crp-modo="${m}"${m === 'fegato' && !d.fs ? ' disabled title="Segmenti del fegato non disponibili in questo esame"' : ''}>${tt}</button>`).join('');
    corpo = `<div class="atl-modi">${modi}</div>
      <label class="small"><input type="checkbox" id="crp-on"${CRP.on ? ' checked' : ''}> Mostra sulle immagini</label>
      <label class="small"><input type="checkbox" id="crp-nomi"${CRP.nomi ? ' checked' : ''}> Nome sotto il puntatore</label>
      ${CRP.modo === 'scheletro' || CRP.modo === 'tutto' ? `<label class="small"><input type="checkbox" id="crp-scritte"${CRP.scritte ? ' checked' : ''}> Scrivi il livello sulle vertebre</label>` : ''}
      <label class="small"><input type="checkbox" id="crp-contorni"${CRP.contorni ? ' checked' : ''}> Solo i contorni</label>
      <label class="small">Opacità <input type="range" id="crp-opac" min="0.15" max="0.85" step="0.05" value="${CRP.opac}"></label>
      <div class="atl-legenda">${legendaCorpo(d)}</div>
      <p class="small muted">${CRP.modo === 'scheletro' ? 'Per contare i livelli parti da un punto sicuro (C2, la prima vertebra con le coste, L5-S1) e verifica: vertebre di transizione e coste in più o in meno ingannano anche il modello. ' : ''}${CRP.modo === 'fegato' ? 'Segmenti di Couinaud riconosciuti sull\'esame (TotalSegmentator, compito «liver_segments»): i confini tra i segmenti sono convenzionali e qui sono stimati. ' : ''}Strutture riconosciute da TotalSegmentator (licenza Apache-2.0), calcolate prima della pubblicazione: possono sbagliare ai bordi e nelle anatomie insolite.</p>`;
  }
  box.innerHTML = testa + corpo;
  $('#crp-chiudi').onclick = () => { box.hidden = true; };
  box.querySelectorAll('[data-crp-modo]').forEach((b) => { b.onclick = () => { CRP.modo = b.dataset.crpModo; CRP.on = true; CRP.sotto = null; try { localStorage.setItem('rq-crp-modo', CRP.modo); } catch {} pannelloCorpo(); aggiornaBottoneCorpo(); disegna(); }; });
  if ($('#crp-on')) $('#crp-on').onchange = (e) => { CRP.on = e.target.checked; aggiornaBottoneCorpo(); disegna(); };
  if ($('#crp-nomi')) $('#crp-nomi').onchange = (e) => { CRP.nomi = e.target.checked; CRP.sotto = null; disegna(); };
  if ($('#crp-scritte')) $('#crp-scritte').onchange = (e) => { CRP.scritte = e.target.checked; disegna(); };
  if ($('#crp-contorni')) $('#crp-contorni').onchange = (e) => { CRP.contorni = e.target.checked; disegna(); };
  if ($('#crp-opac')) $('#crp-opac').oninput = (e) => { CRP.opac = +e.target.value; disegna(); };
  legaTrascinaPannello(box);
}
$('#btn-corpo')?.addEventListener('click', () => {
  const box = $('#crp-pannello');
  if (!box.hidden) { box.hidden = true; return; }
  if (!corpoConsentito()) anatomiaConsentita();
  if (corpoDi(P().sIdx)) { CRP.on = true; disegna(); }
  pannelloCorpo(); aggiornaBottoneCorpo();
});
if (new URLSearchParams(location.search).has('prova')) window.__crp = { CRP, corpoDi, nomeCorpo };   // solo per le prove automatiche
'''
t = rep(t, 'function legaTrascinaPannello(box) {', JS, 'js corpo', prima=True)
t = rep(t, "  b.hidden = !visibile; b.classList.toggle('on', ATL.on && !!d);\n",
        "  aggiornaBottoneCorpo();\n", 'js aggiorna', dopo=True)
t = rep(t, "  disegnaAtlante(k, g, img);\n  const p = P(k);\n  const e = ANAT.etichetta;",
        "  disegnaAtlante(k, g, img);\n  disegnaCorpo(k, g, img);\n  const p = P(k);\n  const e = ANAT.etichetta;", 'js disegna')
scrivi(p, t, t0)

p = W + 'lingua/en.json'; s = open(p, encoding='utf-8').read().rstrip(); d = json.loads(s)
EN = {
 'Atlante del corpo': 'Body atlas',
 'Atlante del corpo: vertebre e coste numerate, polmoni, vasi, organi e segmenti del fegato sopra le immagini, con il nome sotto il puntatore':
   'Body atlas: numbered vertebrae and ribs, lungs, vessels, organs and liver segments over the images, with the name under the pointer',
 '🦴 Atlante del corpo': '🦴 Body atlas', 'Vertebre e coste': 'Vertebrae and ribs', 'Polmoni e vie aeree': 'Lungs and airways', 'Vasi': 'Vessels',
 'Organi': 'Organs', 'Muscoli': 'Muscles', 'Segmenti del fegato': 'Liver segments', 'Tutto insieme': 'Everything',
 'Scrivi il livello sulle vertebre': 'Write the level on the vertebrae', 'Solo i contorni': 'Outlines only',
 'Mostra sulle immagini': 'Show on the images', 'Nome sotto il puntatore': 'Name under the pointer', 'Opacità': 'Opacity',
 'vertebre cervicali': 'cervical vertebrae', 'vertebre dorsali': 'thoracic vertebrae', 'vertebre lombari': 'lumbar vertebrae', 'sacro': 'sacrum',
 'coste: un colore per numero, uguale a destra e a sinistra': 'ribs: one colour per number, the same on the right and left',
 "L'atlante si vede dopo la risposta: prima guarda le immagini da solo.": 'The atlas is shown after your answer: first look at the images on your own.',
 "Per questa serie l'atlante del corpo non è disponibile: c'è solo nelle TC del torace e dell'addome segmentate prima della pubblicazione.":
   'The body atlas is not available for this series: it exists only for chest and abdomen CTs segmented before publication.',
 'Segmenti del fegato non disponibili in questo esame': 'Liver segments not available in this exam',
 'Per contare i livelli parti da un punto sicuro (C2, la prima vertebra con le coste, L5-S1) e verifica: vertebre di transizione e coste in più o in meno ingannano anche il modello. ':
   'To count levels, start from a reliable landmark (C2, the first vertebra with ribs, L5-S1) and check: transitional vertebrae and extra or missing ribs can fool the model too. ',
 "Segmenti di Couinaud riconosciuti sull'esame (TotalSegmentator, compito «liver_segments»): i confini tra i segmenti sono convenzionali e qui sono stimati. ":
   'Couinaud segments recognised on the exam (TotalSegmentator, «liver_segments» task): the boundaries between segments are conventional and estimated here. ',
 'Strutture riconosciute da TotalSegmentator (licenza Apache-2.0), calcolate prima della pubblicazione: possono sbagliare ai bordi e nelle anatomie insolite.':
   'Structures recognised by TotalSegmentator (Apache-2.0 licence), computed before publication: they can be wrong at the edges and in unusual anatomy.',
}
nuove = {k: v for k, v in EN.items() if k not in d}
if nuove:
    s = s[:-1] + ''.join(', ' + json.dumps(k, ensure_ascii=False) + ': ' + json.dumps(v, ensure_ascii=False) for k, v in nuove.items()) + '}\n'
    json.loads(s); bak(p); open(p, 'w', encoding='utf-8').write(s); print('ok en', len(nuove))
