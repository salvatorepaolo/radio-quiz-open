# revisore_sirm_editor.py (18/12/2026): il revisore SIRM (profilo SIRM) modifica tutto dei casi SIRM dall'editor
# e conferma la revisione («revisione_sirm», la scrive il server); pulsante «Modifica» nel caso e nell'elenco SIRM.
Q = '/Volumes/Caloggero/piattaforma-quiz/cloud/web/'
def sost(f, a, b):
    s = open(Q + f).read(); assert s.count(a) == 1, (f, a[:70], s.count(a)); open(Q + f, 'w').write(s.replace(a, b))
sost('app.js', "  { const imp = AUTORE && (VISTA_INCORPORATA",
 "  $('#btn-editor').hidden = !(AUTORE || (UTENTE?.sirm && V.caso?.sirm));   // 18/12: anche il revisore SIRM, sui casi SIRM\n  { const imp = (AUTORE || (UTENTE?.sirm && V.caso?.sirm)) && (VISTA_INCORPORATA")
sost('app.js', "const PONTE_CC = { get $() { return $; },", "const PONTE_CC = { puoModificareSirm: () => ADMIN || !!UTENTE?.sirm, get $() { return $; },")
sost('app.js', "sirm: $('#ed-sirm')?.checked || undefined,", "sirm: $('#ed-sirm')?.checked || undefined, revisione_sirm_ok: edCaso?.sirm ? !!$('#ed-rev-sirm')?.checked : undefined,")
# editor: riquadro della revisione SIRM
sost('index.html', '  <label class="spunta"><input type="checkbox" id="ed-visibile">',
 '  <div id="ed-sirm-rev" class="ed-sirm-rev" hidden><label class="spunta"><input type="checkbox" id="ed-rev-sirm"> <span><b>Revisionato dal revisore SIRM</b> — spunta quando hai controllato immagini, domande, risposte, spiegazione e riferimenti: il bollino «Non ancora revisionato» sparisce. <span id="ed-rev-sirm-stato" class="muted small"></span></span></label></div>\n  <label class="spunta"><input type="checkbox" id="ed-visibile">')
sost('app.js', "  statoVistaEditor(); chiudiVistaEditor();",
 """  statoVistaEditor(); chiudiVistaEditor();
  { const box = $('#ed-sirm-rev'), r = edCaso.revisione_sirm; if (box) { box.hidden = !edCaso.sirm; box.classList.toggle('ok', !!r?.data); $('#ed-rev-sirm').checked = !!r?.data; $('#ed-rev-sirm').disabled = !(ADMIN || UTENTE?.sirm);
    $('#ed-rev-sirm-stato').textContent = r?.data ? `(revisionato da ${r.da || '—'} il ${r.data.slice(0, 10).split('-').reverse().join('/')})` : '(non ancora revisionato)'; } }""")
sost('sirm.js', "    <p class=\"small\"><a href=\"#/sirm\">🗓 ${L('Calendario delle uscite', 'Release calendar')}</a></p></div>`;\n}",
 "    <p class=\"small\"><a href=\"#/sirm\">🗓 ${L('Calendario delle uscite', 'Release calendar')}</a></p></div>`;\n  corpo.querySelectorAll('.sirm-modifica').forEach((x) => { x.onclick = (e) => { e.preventDefault(); e.stopPropagation(); location.hash = x.dataset.href; }; });\n}")
import json
e = open(Q + 'lingua/en.json').read(); anc = '"RX polso AP":"Wrist X-ray AP",'
for k, v in {"Revisionato dal revisore SIRM": "Reviewed by the SIRM reviewer", "— spunta quando hai controllato immagini, domande, risposte, spiegazione e riferimenti: il bollino «Non ancora revisionato» sparisce.": "— tick when you have checked images, questions, answers, explanation and references: the «Not yet reviewed» badge disappears."}.items():
    if json.dumps(k, ensure_ascii=False) + ':' not in e: e = e.replace(anc, anc + json.dumps(k, ensure_ascii=False) + ':' + json.dumps(v, ensure_ascii=False) + ',', 1)
json.loads(e); open(Q + 'lingua/en.json', 'w').write(e)
print('ok')
