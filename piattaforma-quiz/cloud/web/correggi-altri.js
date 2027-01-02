// SPDX-License-Identifier: EUPL-1.2
// Correzione a mano dei risultati automatici fuori dall'MPR (2/1/2027): noduli polmonari dell'IA e cavità del ventricolo sinistro in TC
// diventano segmentazioni di «Pennello e gomma» (app.js, maschere-modifica.js). Si scarica al primo uso; i nomi di app.js arrivano con collega().
let A = null;
export const collega = (p) => { A = p; };

// 2/1/2027: cavità di una fase da correggere con pennello e gomma; il volume corretto rientra nella tabella e nella frazione di eiezione
export async function correggiFtc(x) {
  let v = x.v && A.V.volumi.includes(x.v) ? x.v : null;
  if (!v) {
    const st = A.studioDi(A.V.serie[x.sIdx]), idx = [...x.maschere.keys()].reduce((a, j) => (x.maschere.get(j).length > x.maschere.get(a).length ? j : a));
    v = { sIdx: x.sIdx, k: A.V.attivo, maschere: new Map(x.maschere), vol: x.volume, media: x.sangue, sconfina: false, estensione: 0, unita: ' HU', pet: null, diametro: 0, studio: st.id, data: st.data, idx, x: 0, y: 0, _cv: new Map(), cavita: true };
    const auto = x.volume; let prima = true, ris = A.FTC.ris;
    v.dopo = () => { if (prima) { prima = false; x.scarto = auto - v.vol; return; }   // il primo ricalcolo è la stessa maschera: si tiene il volume del metodo
      x.volume = v.vol + x.scarto; x.aMano = true; if (A.FTC.ris === ris) ris.funzione = A.FTC_M.funzione(ris.fasi, { bsa: ris.bsa }); };
    v.ritorno = ['← Torna alla funzione del VS', () => A.scegliStrumento('ftc')];
    A.V.volumi.push(v); x.v = v; await A.selezionaSerie(x.sIdx, A.V.attivo, { idx }); await A.ricalcolaSeg(v);
  } else await A.selezionaSerie(x.sIdx, A.V.attivo, { idx: v.idx });
  A.SEG.sel = A.V.volumi.indexOf(v); A.scegliStrumento('pennello');
}
export async function correggiNodulo(x) {
  if (A.MPR.attivo) A.modo2D();   // il pennello dei noduli lavora sulle immagini originali
  const k = A.V.attivo, p = A.P(k); if (!p.img?.ipp || !x) return;
  if (!x._v || !A.V.volumi.includes(x._v)) {
    const t = await A.fettaVicina(p.frames, A.applica(A.offsetDi(p.img.for), x.centro_lps), A.iopComune(p.img)).catch(() => null); if (!t) { A.avvisoBreve('Nodulo fuori da questa serie'); return; }
    const im = await A.immagineDi(p, t.i), pt = A.daPaziente(im, x.centro_lps), n = A.V.volumi.length; await A.volumeDa(k, pt, t.i);
    const v = A.V.volumi.length > n ? A.V.volumi[A.V.volumi.length - 1] : null;
    if (v) { x._v = v; v.dopo = () => { if (!A.$('#nod-pannello').hidden) A.pannelloNoduli(); }; } else A.avvisoBreve('Contorno automatico non riuscito: disegnalo con il pennello attorno al nodulo.');
    A.SEG.sel = v ? A.V.volumi.indexOf(v) : -1; await A.selezionaSerie(p.sIdx, k, { idx: t.i });
  } else { A.SEG.sel = A.V.volumi.indexOf(x._v); await A.selezionaSerie(x._v.sIdx, k, { idx: x._v.idx }); }
  x._no = false; A.scegliStrumento('pennello'); A.pannelloNoduli(); A.disegna();
  const a = A.$('#seg-pannello'), r = a.getBoundingClientRect(), q = A.$('#nod-pannello').getBoundingClientRect();   // i due riquadri uno accanto all'altro
  if (r.left < q.right && q.left < r.right && r.top < q.bottom && q.top < r.bottom && q.right + r.width + 8 < innerWidth) Object.assign(a.style, { left: Math.round(q.right + 8) + 'px' });
}
