# applica_eta_ia.py (5/12/2026): nel pannello dell'età ossea la stima automatica con la rete (eta-ossea-ia.js), con metodo,
# errore misurato e bibliografia in evidenza; non nelle istanze aziendali (licenza non commerciale).
import sys
W = sys.argv[1] if len(sys.argv) > 1 else '/Volumes/Caloggero/piattaforma-quiz/cloud/web'
def rep(p, a, b):
    s = open(p).read(); assert s.count(a) == 1, (p, a[:80]); open(p, 'w').write(s.replace(a, b))
F = f'{W}/strumenti-clinici.js'
rep(F, """    <details class="small"><summary>Bibliografia</summary>""",
"""    ${document.body.classList.contains('azienda') ? '' : `<div class="clin-ia"><button id="clin-eta-ia" class="piccolo">🤖 Stima automatica (rete neurale)</button><div id="clin-eta-ia-ris" class="small"></div></div>`}
    <details class="small"><summary>Bibliografia</summary>""")
rep(F, """  A.$('#clin-eta-scegli').addEventListener('click', () => risultato([v.eta]));""",
"""  A.$('#clin-eta-scegli').addEventListener('click', () => risultato([v.eta]));
  A.$('#clin-eta-ia')?.addEventListener('click', () => stimaAutomatica(E));""")
rep(F, "export async function apriEtaOssea() {",
"""// stima automatica: rete con il metodo di Deeplasia riaddestrata sul dataset RSNA (eta-ossea-ia.js), sull'immagine del
// riquadro attivo come la si vede; il metodo, l'errore misurato e la bibliografia sono scritti accanto al risultato
async function stimaAutomatica(E) {
  const el = A.$('#clin-eta-ia-ris'), p = A.P(), img = p?.img;
  if (!img?.pix) { el.textContent = 'Apri nel riquadro attivo la radiografia della mano.'; return; }
  el.textContent = 'Calcolo in corso nel browser (l\\'immagine non esce dal computer)…';
  try {
    const M = await import('./eta-ossea-ia.js'), info = await M.infoModello();
    const mesi = await M.stimaIA(img, p.wc, p.ww, E.sesso === 'M', !!A.V.inverti), anni = mesi / 12;
    const r = stimaEtaOssea([anni], E.eta), mae = info.errore_medio_mesi;
    const metodo = `rete neurale con il metodo di Deeplasia (Rassmann et al. 2024), riaddestrata da radio-quiz sul dataset RSNA Pediatric Bone Age (Halabi et al. 2019, età ossee di Greulich e Pyle); errore medio ${A.virgola(mae, 1)} mesi su ${info.immagini} radiografie di verifica`;
    const t = `Età ossea stimata automaticamente: circa ${A.virgola(r.stima, 1)} anni (${Math.round(mesi)} mesi, sesso ${E.sesso === 'M' ? 'maschile' : 'femminile'})${r.diff != null ? `; età anagrafica ${A.virgola(E.eta, 1)} anni: ${r.giudizio}` : ''}. Metodo: ${metodo}. Stima da confermare con il confronto con l'atlante.`;
    el.innerHTML = `<p><b>${A.virgola(r.stima, 1)} anni</b> ± ${A.virgola(mae, 1)} mesi${r.diff != null ? ` · differenza ${r.diff > 0 ? '+' : ''}${A.virgola(r.diff, 1)} anni` : ''}</p>
      <p class="clin-metodo"><b>Metodo:</b> ${A.esc(metodo)}. Valida per la radiografia della mano e del polso sinistri in proiezione PA; il sesso conta (${E.sesso === 'M' ? 'maschio' : 'femmina'}: cambialo sopra se è sbagliato). Licenza non commerciale: solo uso didattico.</p>
      <ol class="muted">${M.BIBLIO_IA.map(([x, d]) => `<li>${A.esc(x)} <a href="https://doi.org/${d}" target="_blank" rel="noopener">doi:${d}</a></li>`).join('')}</ol>
      <button id="clin-eta-ia-ref" class="piccolo">Copia nel referto</button>`;
    A.$('#clin-eta-ia-ref').addEventListener('click', () => { A.inserisciNelReferto(t); A.avvisoBreve('Età ossea copiata nel referto'); });
  } catch (e) { console.error(e); el.textContent = 'Stima automatica non disponibile: ' + e.message; }
}
export async function apriEtaOssea() {""")
rep(f'{W}/style.css', ".clin-metodo{", ".clin-ia{margin:.4rem 0;padding:.3rem 0;border-top:1px solid rgba(127,127,127,.25)}\n.clin-ia ol{padding-left:1.2rem;margin:.3rem 0}\n.clin-metodo{")
print('ok')
# il pulsante compare solo se il modello c'è (eta-ossea.json raggiungibile)
rep(F, """<div class="clin-ia"><button id="clin-eta-ia" class="piccolo">""", """<div class="clin-ia" hidden><button id="clin-eta-ia" class="piccolo">""")
rep(F, """  A.$('#clin-eta-ia')?.addEventListener('click', () => stimaAutomatica(E));""",
"""  A.$('#clin-eta-ia')?.addEventListener('click', () => stimaAutomatica(E));
  if (A.$('.clin-ia')) import('./eta-ossea-ia.js').then((M) => M.infoModello()).then(() => { const d = A.$('.clin-ia'); if (d) d.hidden = false; }).catch(() => {});""")
print('ok pulsante')
# 6/12: avviso più chiaro sulle immagini adatte (provato sul polso del caso 095: 4,8 anni contro 10 di età anagrafica)
rep(F, "Valida per la radiografia della mano e del polso sinistri in proiezione PA; il sesso conta",
       "<b>Vale solo per la radiografia della mano intera (con il polso) in proiezione PA, come quelle dell'addestramento: su un polso da solo, una proiezione laterale o due mani nella stessa immagine il risultato non è affidabile.</b> Il sesso conta")
print('ok avviso')
