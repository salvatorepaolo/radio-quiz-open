# bollino_sirm.py (18/12/2026): bollino «Non ancora revisionato dal revisore SIRM» (elenco SIRM e pagina del caso),
# e nell'editor la conferma della revisione SIRM per il revisore (che può modificare tutto il caso SIRM).
Q = '/Volumes/Caloggero/piattaforma-quiz/cloud/'
def sost(f, a, b):
    s = open(Q + f).read(); assert s.count(a) == 1, (f, a[:70], s.count(a)); open(Q + f, 'w').write(s.replace(a, b))
sost('api/sirm.mjs', "sirm: !!c.sirm, esportabile: casoEsportabile(c), archivio: c.fonte?.archivio || '' } : null);",
 "sirm: !!c.sirm, esportabile: casoEsportabile(c), archivio: c.fonte?.archivio || '',\n  ...(c.sirm ? { revisioneSirm: c.revisione_sirm?.data ? { da: c.revisione_sirm.da || '', data: c.revisione_sirm.data } : null } : {}) } : null);   // 18/12: revisione del revisore SIRM")
sost('web/sirm.js', "      ${v.uscita ? `<small class=\"muted\">${L('Uscita', 'Release')}: ${esc(leggibile(v.uscita))}</small>` : ''}</span>",
 "      ${v.uscita ? `<small class=\"muted\">${L('Uscita', 'Release')}: ${esc(leggibile(v.uscita))}</small>` : ''}\n      ${c.sirm ? (c.revisioneSirm ? `<span class=\"sirm-bollino ok\">✓ ${L('Revisionato dal revisore SIRM', 'Reviewed by the SIRM reviewer')}</span>` : `<span class=\"sirm-bollino\">⚠ ${L('Non ancora revisionato dal revisore SIRM', 'Not yet reviewed by the SIRM reviewer')}</span>`) : ''}\n      ${A.puoModificareSirm?.() ? `<span class=\"sirm-modifica\" data-href=\"#/editor/${encodeURIComponent(c.id)}\">✏️ ${L('Modifica', 'Edit')}</span>` : ''}</span>")
sost('web/app.js', "    rv.hidden = !c.rivistoDa; if (c.rivistoDa) rv.textContent = `✓ Caso rivisto da un revisore ${c.rivistoDa}`; }",
"""    rv.hidden = !c.rivistoDa; if (c.rivistoDa) rv.textContent = `✓ Caso rivisto da un revisore ${c.rivistoDa}`;
    // 18/12/2026: casi SIRM: bollino finché il revisore SIRM non li ha revisionati
    rv.classList.remove('sirm-da-rivedere');
    if (c.sirm) { const ok = !!c.revisione_sirm?.data || /SIRM/i.test(c.rivistoDa || ''); rv.hidden = false; rv.classList.toggle('sirm-da-rivedere', !ok);
      rv.textContent = ok ? `✓ Revisionato dal revisore SIRM${c.revisione_sirm?.data ? ` (${c.revisione_sirm.data.slice(0, 10).split('-').reverse().join('/')})` : ''}` : '⚠ Non ancora revisionato dal revisore SIRM: il caso può contenere errori'; } }""")
open(Q + 'web/style.css', 'a').write("""
/* 18/12: bollino della revisione SIRM */
.sirm-bollino{display:inline-block;margin-top:4px;font-size:.72rem;font-weight:700;padding:2px 8px;border-radius:999px;background:#fde68a;color:#78350f;width:max-content}
.sirm-bollino.ok{background:#bbf7d0;color:#14532d}
.sirm-modifica{display:inline-block;margin-top:4px;font-size:.78rem;text-decoration:underline;cursor:pointer}
.q-rivisto.sirm-da-rivedere{background:#fef3c7;color:#78350f;border:1px solid #f59e0b;border-radius:8px;padding:4px 8px;font-weight:600}
.ed-sirm-rev{margin:.6rem 0;padding:.6rem .8rem;border:2px solid #f59e0b;border-radius:10px;background:#fffbeb}.ed-sirm-rev.ok{border-color:#16a34a;background:#f0fdf4}
""")
print('ok')
