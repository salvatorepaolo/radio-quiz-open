# Coronarie (17/12/2026): placca e CAD-RADS 2.0 nell'analisi del vaso (CPR) del visualizzatore
import json, os, sys
W = os.path.normpath(sys.argv[1]) if len(sys.argv) > 1 else os.path.normpath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'piattaforma-quiz', 'cloud', 'web'))

def sost(t, a, b, n=1):
    assert t.count(a) == n, (a[:80], t.count(a)); return t.replace(a, b)

f = os.path.join(W, 'app.js'); s = open(f, encoding='utf8').read()
if 'function htmlPlacca(' not in s:
    s = sost(s, "import * as MM from './maschere-modifica.js';",
     "import * as MM from './maschere-modifica.js';\nimport * as CORO from './coronarie.js';   // 17/12: placca coronarica e CAD-RADS 2.0")
    VECCHIO = """    t.value = (t.value.trim() ? t.value.trim() + '\\n' : '') + `Analisi del vaso (linea centrale automatica, ${mm(r.lunghezza / 10)} cm): restringimento massimo a ${mm(r.minimo.s / 10)} cm dall'inizio del tratto, diametro ${mm(r.minimo.deq)} mm contro ${mm(r.minimo.rif)} mm attesi: stenosi del ${r.stenosi}% in diametro (${r.gradoStenosi}).`;
    t.closest('details')?.setAttribute('open', ''); };
}
"""
    NUOVO = """    t.value = (t.value.trim() ? t.value.trim() + '\\n' : '') + `Analisi del vaso (linea centrale automatica, ${mm(r.lunghezza / 10)} cm): restringimento massimo a ${mm(r.minimo.s / 10)} cm dall'inizio del tratto, diametro ${mm(r.minimo.deq)} mm contro ${mm(r.minimo.rif)} mm attesi: stenosi del ${r.stenosi}% in diametro (${r.gradoStenosi}).` + (r.placca ? ' ' + testoPlacca(r.placca) : '');
    t.closest('details')?.setAttribute('open', ''); };
  // 17/12: placca e CAD-RADS 2.0 (coronarie.js), solo in TC con il lume opacizzato
  if (r.placca) {
    // nosemgrep: react-unsanitized-method -- solo numeri calcolati dal visualizzatore e testi fissi
    $('#cpr-esito').insertAdjacentHTML('beforeend', htmlPlacca(r.placca));
    $('#coro-vaso').value = CORO_STATO.ultimo || 'IVA';
    $('#coro-salva').onclick = () => { const v = $('#coro-vaso').value; CORO_STATO.ultimo = v;
      CORO_STATO.vasi[v] = { vaso: v, stenosi: r.stenosi ?? 0, placca: (r.placca.volumi.placca || 0) >= 1, hrp: r.placca.hrp, caratteristiche: r.placca.caratteristiche, caso: V.caso?.id };
      pannelloCadrads(); };
  }
  pannelloCadrads();
}
// ---------------------------------------------------------------- coronarie: placca e CAD-RADS 2.0 (17/12/2026)
// Soglie e definizioni standard (coronarie.js): componenti −30…30 / 31…130 / 131…350 / > 350 HU, parete esterna
// all'interfaccia con il grasso (−30 HU), rimodellamento ≥ 1,1, HRP con almeno due caratteristiche, CAD-RADS 2.0.
const CORO_STATO = { vasi: {}, ultimo: null, caso: null };
const pct = (x) => `${Math.round((x || 0) * 100)}%`;
function htmlPlacca(p) {
  const v = p.volumi, mm3 = (x) => virgola(x, x < 10 ? 1 : 0);
  const comp = p.composizione ? Object.entries(CORO.NOMI_COMPONENTI).map(([k, n]) => `<tr><td>${n}</td><td>${mm3(v[k])} mm³</td><td>${pct(p.composizione[k])}</td></tr>`).join('') : '';
  const vasi = Object.entries(CORO.VASI).map(([k, n]) => `<option value="${k}">${n}</option>`).join('');
  return `<div class="coro-placca"><b>Placca</b> <a class="small" href="/riferimenti.html#coronarie" target="_blank" rel="noopener" title="Metodi e articoli di riferimento">📚</a>
    <span class="small muted">volume ${mm3(v.placca)} mm³ · carico di placca nel tratto ${pct(p.caricoTotale)}${p.caricoLesione != null ? `, nella lesione ${pct(p.caricoLesione)}` : ''}${p.indiceRimodellamento ? ` · indice di rimodellamento ${virgola(p.indiceRimodellamento, 2)}` : ''}</span>
    ${comp ? `<table class="small coro-comp">${comp}</table>` : '<p class="small muted">Nessuna placca misurabile nel tratto.</p>'}
    <p class="small">${p.caratteristiche.length ? `Caratteristiche ad alto rischio: <b>${p.caratteristiche.join(', ')}</b>${p.hrp ? ' → <b>HRP</b> (almeno due)' : ' (ne serve almeno un\\'altra per HRP)'}.` : 'Nessuna caratteristica ad alto rischio misurata.'} Il segno dell'anello (napkin ring) va valutato a vista.</p>
    <div class="riga"><select id="coro-vaso" class="compatto" title="Vaso analizzato">${vasi}</select><button type="button" class="ghost piccolo" id="coro-salva" title="Aggiunge la stenosi e la placca di questo vaso al CAD-RADS dell'esame">Aggiungi al CAD-RADS</button></div></div>
    <div id="coro-cadrads" class="coro-cadrads"></div>`;
}
function testoPlacca(p) {
  const v = p.volumi;
  return `Placca nel tratto: ${virgola(v.placca, 0)} mm³ (carico ${pct(p.caricoTotale)}${p.caricoLesione != null ? `, ${pct(p.caricoLesione)} nella lesione` : ''}), ${p.composizione ? Object.entries(CORO.NOMI_COMPONENTI).map(([k, n]) => `${n} ${pct(p.composizione[k])}`).join(', ') : 'nessuna componente misurabile'}${p.indiceRimodellamento ? `; indice di rimodellamento ${virgola(p.indiceRimodellamento, 2)}` : ''}${p.caratteristiche.length ? `; caratteristiche ad alto rischio: ${p.caratteristiche.join(', ')}${p.hrp ? ' (HRP)' : ''}` : ''}.`;
}
function cacTotale() { const l = CAC.lesioni || []; return l.length ? l.reduce((a, x) => a + (x.agatston || 0), 0) : null; }
function pannelloCadrads() {
  const box = $('#coro-cadrads'); if (!box) return;
  if (CORO_STATO.caso !== V.caso?.id) { CORO_STATO.caso = V.caso?.id; CORO_STATO.vasi = {}; }
  const l = Object.values(CORO_STATO.vasi);
  if (!l.length) { box.innerHTML = ''; return; }
  const c = CORO.cadrads(l, { cac: cacTotale() });
  box.innerHTML = `<b>${esc(c.sigla)}</b> <span class="small">— ${esc(c.descrizione)}. ${esc(c.gestione)}.</span>
    <div class="small muted">${l.map((x) => `${esc(CORO.VASI[x.vaso])} ${x.stenosi}%${x.hrp ? ' (HRP)' : ''} <button type="button" class="ghost piccolo coro-via" data-v="${esc(x.vaso)}" title="Togli">✕</button>`).join(' · ')}${c.nota ? `<br>${esc(c.nota)}` : ''}</div>
    <div class="small muted">Categoria dalla stenosi più grave tra i vasi analizzati: i vasi non analizzati non contano. Modificatori N, S, G, I ed E restano al radiologo.</div>
    <button type="button" class="ghost piccolo" id="coro-referto">Copia il CAD-RADS nel referto</button>`;
  box.querySelectorAll('.coro-via').forEach((b) => { b.onclick = () => { delete CORO_STATO.vasi[b.dataset.v]; pannelloCadrads(); }; });
  $('#coro-referto').onclick = () => { const t = $('#q-referto'); if (!t) return;
    t.value = (t.value.trim() ? t.value.trim() + '\\n' : '') + `${c.sigla}: ${c.descrizione} (${l.map((x) => `${CORO.VASI[x.vaso]} ${x.stenosi}%`).join(', ')}${c.cacUsato ? `; calcio coronarico ${Math.round(cacTotale())} Agatston` : ''}). ${c.gestione}.`;
    t.closest('details')?.setAttribute('open', ''); };
}
"""
    s = sost(s, VECCHIO, NUOVO)
    open(f, 'w', encoding='utf8').write(s)

# stile del riquadro della placca
f = os.path.join(W, 'style.css'); c = open(f, encoding='utf8').read()
if '.coro-placca' not in c:
    c = c.rstrip('\n') + '\n.coro-placca{margin-top:6px;padding-top:6px;border-top:1px solid var(--bord)}.coro-comp td{padding:1px 8px 1px 0}.coro-cadrads{margin-top:6px}.coro-cadrads b{color:#ffd23c}\n'
    open(f, 'w', encoding='utf8').write(c)

# modulepreload e service worker del visualizzatore scaricabile
f = os.path.join(W, 'index.html'); h = open(f, encoding='utf8').read()
if 'href="coronarie.js"' not in h:
    h = sost(h, '<link rel="modulepreload" href="maschere-modifica.js">', '<link rel="modulepreload" href="maschere-modifica.js">\n<link rel="modulepreload" href="coronarie.js">')
    open(f, 'w', encoding='utf8').write(h)
f = os.path.join(W, 'client', 'sw.js'); w = open(f, encoding='utf8').read()
if "'/coronarie.js'" not in w:
    w = sost(w, "'/maschere-modifica.js', ", "'/maschere-modifica.js', '/coronarie.js', ")
    open(f, 'w', encoding='utf8').write(w)

# traduzioni inglesi dei testi fissi
f = os.path.join(W, 'lingua', 'en.json'); en = json.load(open(f, encoding='utf8'))
nuove = {
 'Placca': 'Plaque', 'Vaso analizzato': 'Analysed vessel', 'Aggiungi al CAD-RADS': 'Add to CAD-RADS',
 "Aggiunge la stenosi e la placca di questo vaso al CAD-RADS dell'esame": "Adds this vessel's stenosis and plaque to the exam's CAD-RADS",
 'Copia il CAD-RADS nel referto': 'Copy CAD-RADS to the report', 'Metodi e articoli di riferimento': 'Methods and reference papers',
 'Nessuna placca misurabile nel tratto.': 'No measurable plaque in the segment.',
 'Nessuna caratteristica ad alto rischio misurata.': 'No high-risk feature measured.',
 "Il segno dell'anello (napkin ring) va valutato a vista.": 'The napkin-ring sign must be assessed visually.',
 'Categoria dalla stenosi più grave tra i vasi analizzati: i vasi non analizzati non contano. Modificatori N, S, G, I ed E restano al radiologo.':
   'Category from the most severe stenosis among the analysed vessels: vessels not analysed do not count. N, S, G, I and E modifiers are left to the radiologist.',
 'tronco comune': 'left main', 'discendente anteriore': 'left anterior descending', 'circonflessa': 'circumflex', 'coronaria destra': 'right coronary artery', 'altro ramo': 'other branch',
 'Carico di placca P non calcolato: serve il calcio coronarico (strumento CAC sulla TC senza mezzo di contrasto) o la stima visiva del radiologo.':
   'Plaque burden P not calculated: it needs the coronary calcium score (CAC tool on the non-contrast CT) or the radiologist\'s visual estimate.',
}
for k, v in nuove.items(): en.setdefault(k, v)
open(f, 'w', encoding='utf8').write(json.dumps(en, ensure_ascii=False))
print('ok')
# mpr3d.src.js (placca nelle sezioni, vasi fino a 6 mm) è stato modificato a mano il 17/12: vedi il commit
