# 23/12/2026: placca sovrastimata su coronarie quasi normali (ImageCAS 98: 360-780 mm³ e HRP). Il bordo FWHM del lume
# e l'interfaccia con il grasso sono sfumati dall'effetto di volume parziale: tra i due ci sono sempre campioni tra
# −30 e 130 HU anche senza placca, e la parete normale (< 1 mm) non si risolve in TC. Ora: margine di volume parziale
# di 0,5 mm dopo il lume e prima del grasso (esclusi dalla composizione, tranne il calcio); un raggio con parete fino
# a 1 mm e senza calcio non ha placca (parete normale: vaso = lume).
P = '/Volumes/Caloggero/piattaforma-quiz/cloud/web/coronarie.js'
s = open(P, encoding='utf-8').read()
def sost(a, b):
    global s
    assert s.count(a) == 1, a[:70]; s = s.replace(a, b)
sost("""//     la parete esterna; placca = vaso − lume; carico di placca = placca / vaso.""",
"""//     la parete esterna; placca = vaso − lume; carico di placca = placca / vaso.
//     Volume parziale (23/12): i bordi del lume e del grasso sono sfumati (risoluzione della TC ~0,5 mm), quindi tra i
//     due ci sono sempre campioni tra −30 e 130 HU anche in un vaso sano. Un raggio con parete fino a 1 mm senza calcio
//     è parete normale (non risolvibile in TC: vaso = lume); nella composizione si escludono 0,5 mm dopo il lume e
//     prima del grasso, tranne il calcio (Achenbach S et al., Circulation 2004;109:14-17: la TC non misura spessori
//     di parete sotto ~1 mm; Kolossváry M et al., Radiology 2017 sull'effetto di volume parziale nella placca).""")
sost("""export function sezionePlacca(profili, ds, rLume, { ic, sd = 20, spessoreMax = 5 } = {}) {""",
"""export const PARETE_NORMALE = 1.0, MARGINE_VP = 0.5;
export function sezionePlacca(profili, ds, rLume, { ic, sd = 20, spessoreMax = 5, pareteNormale = PARETE_NORMALE, margine = MARGINE_VP } = {}) {""")
sost("""    if (!trovato) rv = r + Math.min(spessoreMax, 0.5);   // parete non distinta dal grasso: parete sottile normale
    rv = Math.max(rv, r);
    rL.push(r); rV.push(rv);
    // composizione: anello tra lume e parete esterna, area di ogni campione = d·dθ·ds
    let calc = false;
    for (let k = Math.ceil(r / ds); k * ds < rv; k++) {
      const x = v[k]; if (x == null) break;
      const a = k * ds * dth * ds;
      if (x > SOGLIE.calcio) { aree.calcio += a; calc = true; }
      else if (x > SOGLIE.fibroadiposa[1]) aree.fibrosa += a;""",
"""    if (!trovato) rv = r + Math.min(spessoreMax, 0.5);   // parete non distinta dal grasso: parete sottile normale
    rv = Math.max(rv, r);
    // parete fino a 1 mm senza calcio: parete normale, non placca (volume parziale dei due bordi)
    let conCalcio = false;
    for (let k = Math.ceil(r / ds); k * ds < rv; k++) if (v[k] != null && v[k] > SOGLIE.calcio) { conCalcio = true; break; }
    if (!conCalcio && rv - r <= pareteNormale) rv = r;
    rL.push(r); rV.push(rv);
    // composizione: anello tra lume e parete esterna, area di ogni campione = d·dθ·ds; senza i margini di volume
    // parziale (tranne il calcio, sempre placca)
    let calc = false;
    for (let k = Math.ceil(r / ds); k * ds < rv; k++) {
      const x = v[k]; if (x == null) break;
      const a = k * ds * dth * ds, bordo = k * ds < r + margine || k * ds > rv - margine;
      if (x > SOGLIE.calcio) { aree.calcio += a; calc = true; }
      else if (bordo) continue;
      else if (x > SOGLIE.fibroadiposa[1]) aree.fibrosa += a;""")
open(P, 'w', encoding='utf-8').write(s)
T = '/Volumes/Caloggero/piattaforma-quiz/cloud/test/coronarie.test.mjs'
t = open(T, encoding='utf-8').read()
a = """  const s = sezione(1.5, 2.5, 60);
  const aL = Math.PI * 1.5 ** 2, aV = Math.PI * 2.5 ** 2;"""
assert t.count(a) == 1
t = t.replace(a, """  const s = sezione(1.5, 3.0, 60);
  const aL = Math.PI * 1.5 ** 2, aV = Math.PI * 3.0 ** 2;""")
a = """  const t = sezione(1.5, 2.5, 10); assert.ok(t.aree.lap > 0.95 * t.aree.placca, 'sotto 30 HU: bassa attenuazione');
  const f = sezione(1.5, 2.5, 200); assert.ok(f.aree.fibrosa > 0.95 * f.aree.placca, '131-350 HU: fibrosa');
});"""
assert t.count(a) == 1
t = t.replace(a, """  const t = sezione(1.5, 3.0, 10); assert.ok(t.aree.lap > 0.95 * t.aree.placca, 'sotto 30 HU: bassa attenuazione');
  const f = sezione(1.5, 3.0, 200); assert.ok(f.aree.fibrosa > 0.95 * f.aree.placca, '131-350 HU: fibrosa');
});

test('parete normale (fino a 1 mm) e volume parziale: nessuna placca in un vaso sano', () => {
  const s = sezione(1.5, 2.3, 60);
  assert.equal(s.aree.placca, 0); assert.ok(Math.abs(s.deqVaso - s.deqLume) < 0.01);
  // bordo sfumato come nella TC: lume 400 → grasso −100 in 1 mm, nessuna placca vera
  const profili = [], rLume = [];
  for (let t = 0; t < N; t++) { const v = []; for (let k = 0; k * DS <= 12; k++) { const d = k * DS; v.push(d < 1.0 ? 400 : d < 2.0 ? 400 - 500 * (d - 1.0) : -100); } profili.push(v); rLume.push(1.5); }
  const b = C.sezionePlacca(profili, DS, rLume, { ic: 400, sd: 20 });
  assert.equal(b.aree.lap, 0, 'la sfumatura del bordo non è placca a bassa attenuazione');
  const a = C.analisiPlacca(Array.from({ length: 31 }, () => C.sezionePlacca(profili, DS, rLume, { ic: 400, sd: 20 })), { passo: 1 });
  assert.equal(a.hrp, false); assert.equal(a.lap, false);
});""")
open(T, 'w', encoding='utf-8').write(t); print('ok')
