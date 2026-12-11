# certificato_esr.py (10/12): certificato del curriculum europeo ESR nel Programma, in PDF (stampa / salva in PDF),
# quando tutti i capitoli con casi sono completati. Modifica programma.js, en.json e il test.
import json
W = '/Volumes/Caloggero/piattaforma-quiz/cloud/web/'; T = '/Volumes/Caloggero/piattaforma-quiz/cloud/test/'
def sost(s, a, b):
    assert s.count(a) == 1, a[:70]; return s.replace(a, b)
p = open(W + 'programma.js').read()
p = sost(p, """    const conCasi = miei.filter(({ st }) => st.casi.length);
    return { c, temi: miei.length, casi: casi.size, conCasi: conCasi.length, coperti: conCasi.filter(({ st }) => st.coperto).length };
  });
}""", """    const conCasi = miei.filter(({ st }) => st.casi.length), coperti = conCasi.filter(({ st }) => st.coperto).length;
    const superati = new Set(conCasi.flatMap(({ st }) => st.superati));
    return { c, temi: miei.length, casi: casi.size, conCasi: conCasi.length, coperti, superati: superati.size, completo: conCasi.length > 0 && coperti === conCasi.length, argomenti: conCasi.map(({ t }) => t.nome) };
  });
}
// 10/12: curriculum ESR completato = tutti i capitoli che hanno casi con tutti i loro argomenti coperti (i capitoli
// ancora senza casi non contano: non si possono allenare). Dà il certificato scaricabile in PDF
export function statoEsr(capitoli) {
  const conCasi = capitoli.filter((x) => x.conCasi), completi = conCasi.filter((x) => x.completo);
  return { capitoli: conCasi.length, completi: completi.length, completo: conCasi.length > 0 && completi.length === conCasi.length };
}""")
p = sost(p, """      ${VISTA.esr ? `<p class="riga"><button type="button" class="ghost piccolo" data-esr="">Mostra tutti i capitoli</button></p>` : ''}""",
"""      ${VISTA.esr ? `<p class="riga"><button type="button" class="ghost piccolo" data-esr="">Mostra tutti i capitoli</button></p>` : ''}
      ${giochi && !altro ? (() => { const s = statoEsr(capitoli);
        return s.completo ? `<p class="riga prg-esr-cert"><b>🎓 Hai completato il curriculum: tutti i ${s.capitoli} capitoli con casi.</b> <button type="button" class="primary piccolo" data-cert-esr>Scarica il certificato (PDF)</button></p>`
          : `<p class="muted small prg-esr-cert">🎓 Capitoli completati: ${s.completi}/${s.capitoli}. Quando tutti i capitoli con casi hanno tutti gli argomenti coperti, qui scarichi il certificato del curriculum in PDF.</p>`; })() : ''}""")
p = sost(p, """  box.querySelectorAll('button[data-attestato]').forEach((b) => { b.onclick = () => stampaAttestato(P, b.dataset.attestato); });""",
"""  box.querySelectorAll('button[data-attestato]').forEach((b) => { b.onclick = () => stampaAttestato(P, b.dataset.attestato); });
  box.querySelector('[data-cert-esr]')?.addEventListener('click', () => stampaCertificatoEsr(P));""")
p = sost(p, """function stampaRiepilogo(P) {""", """// 10/12: certificato del curriculum europeo ESR, in italiano e in inglese (si stampa o si salva in PDF dalla finestra).
// Lo rilascia Quiz Radiologia, non l'ESR: lo dice il certificato stesso
function stampaCertificatoEsr(P) {
  const esc = A.esc, E = P.esr, cap = perCapitolo(P, A.ELENCO, A.GIOCO, A.SOGLIA_SUPERATO), s = statoEsr(cap); if (!E || !s.completo) return;
  const righe = cap.filter((x) => x.conCasi), sup = new Set(P.aree.flatMap((a) => a.temi).flatMap((t) => statoTema(t, A.ELENCO, A.GIOCO, A.SOGLIA_SUPERATO).superati)).size;
  const fine = fineArea(P.aree.flatMap((a) => a.temi).map((t) => ({ st: statoTema(t, A.ELENCO, A.GIOCO, A.SOGLIA_SUPERATO) }))), nome = nomeUtente();
  const codice = A.codiceAttestato(nome, 'curriculum-esr', fine, sup);
  A.stampa('Certificato curriculum ESR', `<style>.att.esr{max-width:820px;padding:34px 46px}.att.esr h1{font-size:26px}.att .en{color:#555;font-size:12.5px;font-style:italic}
    .att table{margin:16px 0 4px;font-size:11.5px;text-align:left}.att td.n{text-align:right}.att .nota{font-size:10.5px;color:#555;margin-top:14px;text-align:left}</style>
    <div class="att esr"><div class="muted">Quiz Radiologia · formazione in diagnostica per immagini</div>
    <h1>CERTIFICATO DI COMPLETAMENTO</h1><div class="en">Certificate of completion</div>
    <div>si attesta che <span class="en">· this is to certify that</span></div><div class="nome">${esc(nome)}</div>
    <div>ha coperto tutti gli argomenti del programma collegati ai capitoli del</div><div class="perc">${esc(E.titolo)}<br><small>${esc(E.ente)} · ${esc(E.edizione)}</small></div>
    <div class="en">has covered all programme topics mapped to the chapters of the ESR European Training Curriculum for Radiology (2025 update)</div>
    <div>${s.capitoli} capitoli, ${sup} casi clinici superati (punteggio ≥ ${A.SOGLIA_SUPERATO}%)${fine ? `, completato il ${esc(dataIt(fine))}` : ''}.</div>
    <table><thead><tr><th>Capitolo / Chapter</th><th class="n">Argomenti coperti</th><th class="n">Casi superati</th></tr></thead><tbody>
    ${righe.map((x) => `<tr><td><b>${esc(x.c.codice)}</b> ${esc(x.c.nome)}${x.c.en ? ` <span class="en">· ${esc(x.c.en)}</span>` : ''}</td><td class="n">${x.coperti}/${x.conCasi}</td><td class="n">${x.superati}</td></tr>`).join('')}</tbody></table>
    <div class="firma"><span>Data: ${A.oggi()} · codice ${codice}</span><span>Il responsabile della formazione</span></div>
    <div class="nota">Certificato rilasciato da Quiz Radiologia (radio-quiz.it), strumento di formazione: non è rilasciato né riconosciuto dalla European Society of Radiology e non è un titolo. La corrispondenza tra argomenti e capitoli del curriculum è di Quiz Radiologia. Un argomento è coperto con ${MIN_COPERTO} casi superati (o tutti, se ne ha meno).<br>
    <i>Issued by Quiz Radiologia (radio-quiz.it), a training tool: it is neither issued nor endorsed by the European Society of Radiology and is not a qualification. The mapping between topics and curriculum chapters is Quiz Radiologia's own.</i></div></div>
    ${A.bottoneLinkedIn('Programma mappato sul curriculum europeo ESR – Quiz Radiologia', fine, codice)}`);
}
function stampaRiepilogo(P) {""")
open(W + 'programma.js', 'w').write(p)

# test
t = open(T + 'programma.test.mjs').read()
t = sost(t, """  assert.deepEqual(r.map(({ c, temi: n, casi, conCasi, coperti }) => [c.codice, n, casi, conCasi, coperti]), [['B-I-4', 2, 2, 2, 2], ['B-I-8', 2, 1, 1, 1]]);
""", """  assert.deepEqual(r.map(({ c, temi: n, casi, conCasi, coperti }) => [c.codice, n, casi, conCasi, coperti]), [['B-I-4', 2, 2, 2, 2], ['B-I-8', 2, 1, 1, 1]]);
  // certificato del curriculum (10/12): tutti i capitoli con casi completati; un capitolo senza casi non conta
  assert.deepEqual(m.statoEsr(r), { capitoli: 2, completi: 2, completo: true });
  assert.deepEqual(r.map((x) => x.superati), [2, 1]);
  const r2 = m.perCapitolo(Pp, [{ id: 'a' }, { id: 'b' }], { casi: { a: 90, b: 20 } }, 60);
  assert.deepEqual(m.statoEsr(r2), { capitoli: 2, completi: 0, completo: false });
  assert.equal(m.statoEsr(m.perCapitolo(Pp, [], {}, 60)).completo, false, 'senza casi niente certificato');
""")
open(T + 'programma.test.mjs', 'w').write(t)

# inglese
e = W + 'lingua/en.json'; s = open(e).read().rstrip(); d = json.loads(s)
agg = {
 "🎓 Hai completato il curriculum: tutti i {x} capitoli con casi.": "🎓 You have completed the curriculum: all {x} chapters with cases.",
 "Scarica il certificato (PDF)": "Download the certificate (PDF)",
 "🎓 Capitoli completati: {x}/{x}. Quando tutti i capitoli con casi hanno tutti gli argomenti coperti, qui scarichi il certificato del curriculum in PDF.": "🎓 Chapters completed: {x}/{x}. When every chapter with cases has all its topics covered, you can download the curriculum certificate as a PDF here.",
}
agg = {k: v for k, v in agg.items() if k not in d}
s = s[:-1] + ''.join(', ' + json.dumps(k, ensure_ascii=False) + ': ' + json.dumps(v, ensure_ascii=False) for k, v in agg.items()) + '}\n'
json.loads(s); open(e, 'w').write(s); print('ok', list(agg))
