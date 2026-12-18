// 17/12: copia di algoritmi_1207/prova_vaso_118.mjs che stampa anche la placca (coronarie.js) nei vasi piccoli.
// Prova nel browser (simulatore su PORTA) dell'analisi del vaso (7/12: Frangi + fast marching + bordo FWHM) su un'angio-TC
// vera, il caso 118 (aorta toraco-addominale). Riferimento: la linea centrale dell'aorta dalla segmentazione IA
// (TotalSegmentator). Si scelgono tratti di 6-10 cm, si spostano i due punti di 3 mm dal centro (clic imprecisi) e si
// confrontano la linea trovata con quella dell'IA (distanza media e massima) e i diametri del lume con quelli della parete.
// uso: PORTA=8197 node prova_vaso_118.mjs
import { createRequire } from 'node:module';
const require = createRequire('/Volumes/Caloggero/piattaforma-quiz/cloud/test/package.json');
const { chromium } = require('playwright');
const B = `http://localhost:${process.env.PORTA || 8197}/?prova`, CASO = process.env.CASO || 'caso-tcia-118';
const log = (...a) => console.log(new Date().toISOString().slice(11, 19), ...a);
const browser = await chromium.launch({ args: ['--enable-unsafe-swiftshader'] });
const ctx = await browser.newContext({ locale: 'it-IT', viewport: { width: 1500, height: 950 } });
const p = await ctx.newPage(), errori = [];
p.on('pageerror', (e) => errori.push(e.message));
p.on('console', (m) => { if (m.type() === 'error' || /Frangi/.test(m.text())) errori.push('console: ' + m.text()); });
await p.addInitScript(() => { setInterval(() => { const d = document.querySelector('#dlg-ann'); if (d?.open) d.close('no'); }, 50); });
await p.goto(B + '#/'); await p.click('[data-vai="codice"]'); await p.fill('#codice', 'admin-test-0000'); await p.press('#codice', 'Enter');
await p.waitForSelector('#vista-elenco:not([hidden])', { timeout: 20000 });
const esito = { tratti: [] };
try {
  await p.goto(B + '#/caso/' + CASO); await p.waitForSelector('#vista-caso:not([hidden])', { timeout: 20000 });
  await p.waitForFunction(() => window.__dbg?.P(0)?.img, null, { timeout: 60000 });
  await p.click('#modo-mpr');
  await p.waitForFunction(() => window.__dbg?.MPR?.attivo && window.__dbg.MPR.modulo?.puntiCPR && document.querySelectorAll('#mpr canvas').length >= 3, null, { timeout: 170000 });
  await p.waitForFunction(() => document.querySelector('#mpr-stato').hidden, null, { timeout: 170000 }); await p.waitForTimeout(1500);
  log('MPR pronto');
  await p.evaluate(() => document.querySelector('#btn-cpr').click()); await p.waitForSelector('#cpr-aorta:not([hidden])', { state: 'attached', timeout: 60000 });
  await p.evaluate(() => document.querySelector('#cpr-aorta').click());
  await p.waitForFunction(() => (window.__dbg.MPR.modulo.puntiCPR() || []).length > 5 && document.querySelector('#mpr-stato').hidden, null, { timeout: 120000 });
  const ia = await p.evaluate(() => window.__dbg.MPR.modulo.puntiCPR());
  // linea dell'IA ricampionata ogni 1 mm
  const d3 = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
  const fine = [ia[0]]; for (let i = 1; i < ia.length; i++) { const L = d3(ia[i - 1], ia[i]); for (let t = 1; t <= Math.ceil(L); t++) fine.push(ia[i - 1].map((x, q) => x + (ia[i][q] - x) * t / Math.ceil(L))); }
  log(`linea centrale IA: ${ia.length} punti, ${fine.length} mm`);
  const distDaIA = (w) => { let m = 1e9; for (const f of fine) m = Math.min(m, d3(w, f)); return m; };
  // tratti: [inizio, lunghezza] in mm lungo la linea dell'IA (dall'alto: discendente toracica, poi addominale)
  const tratti = [[40, 80], [140, 100], [260, 60], [fine.length - 90, 70]].filter(([a, l]) => a >= 0 && a + l < fine.length);
  for (const [a, l] of tratti) {
    const A = fine[a], Bp = fine[a + l];
    const spost = (w, s) => [w[0] + 3 * s, w[1] - 3 * s, w[2]];   // 3 mm fuori centro, in direzioni opposte
    await p.evaluate(([x, y]) => window.__dbg.MPR.modulo.puntiCPR([x, y]), [spost(A, 1), spost(Bp, -1)]);
    const t0 = Date.now();
    const r = await p.evaluate(async () => { const r = await window.__dbg.MPR.modulo.analisiVaso(); return { ...r, punti: window.__dbg.MPR.modulo.puntiCPR() }; });
    const ms = Date.now() - t0;
    if (!r.ok) { esito.tratti.push({ da: a, mm: l, ok: false, motivo: r.motivo, ms }); log('tratto', a, l, 'NO', r.motivo); continue; }
    const dd = r.punti.slice(2, -2).map(distDaIA), media = dd.reduce((s, x) => s + x, 0) / dd.length, max = Math.max(...dd);
    const val = r.profilo.filter(Boolean).map((x) => x.deq).sort((x, y) => x - y), mediana = val[val.length >> 1];
    // parete esterna dalla segmentazione IA sulla stessa linea
    const par = await p.evaluate(() => { const m = window.__dbg.MPR.modulo; return m.diametriVaso ? m.diametriVaso() : null; });
    const vp = (par?.profilo || []).filter(Boolean).map((x) => Math.sqrt(4 * x.area / Math.PI)).filter((x) => x > 0).sort((x, y) => x - y);
    const fc = r.profilo.filter(Boolean).map((x) => x.fuoriCentro).sort((x, y) => x - y);
    const t = { da: a, mm: l, metodo: r.metodo, ms, lunghezza: r.lunghezza, distMediaIA: +media.toFixed(2), distMaxIA: +max.toFixed(2),
      fuoriCentroMed: +fc[fc.length >> 1].toFixed(2), fuoriCentro90: +fc[Math.floor(fc.length * 0.9)].toFixed(2), deqLumeMediano: +mediana.toFixed(1), deqParete: vp.length ? +vp[vp.length >> 1].toFixed(1) : null, parete: par?.parete, stenosi: r.stenosi, grado: r.gradoStenosi };
    esito.tratti.push(t); log('tratto', JSON.stringify(t));
  }
  // vasi più piccoli: linea dell'IA del vaso, tratto centrale (dal 20% all'80%), punti spostati di 1,5 mm
  for (const nome of ['iliac_artery_left', 'iliac_artery_right', 'common_carotid_artery_left', 'common_carotid_artery_right', 'subclavian_artery_left', 'brachiocephalic_trunk']) {
    const ok = await p.evaluate(async (nome) => { const s = document.querySelector('#cpr-ia-vaso'); if (![...s.options].some((o) => o.value === nome)) return false; s.value = nome; window.__dbg.MPR.modulo.puntiCPR([]); document.querySelector('#cpr-aorta').click(); return true; }, nome);
    if (!ok) { log(nome, 'non nella lista'); continue; }
    await p.waitForFunction(() => (window.__dbg.MPR.modulo.puntiCPR() || []).length >= 2 && document.querySelector('#mpr-stato').hidden, null, { timeout: 60000 }).catch(() => {});
    await p.waitForTimeout(800);
    const lv = await p.evaluate(() => window.__dbg.MPR.modulo.puntiCPR());
    if (lv.length < 2) { esito.tratti.push({ vaso: nome, ok: false, motivo: 'linea IA mancante' }); continue; }
    const f2 = [lv[0]]; for (let i = 1; i < lv.length; i++) { const L = d3(lv[i - 1], lv[i]); for (let t = 1; t <= Math.ceil(L); t++) f2.push(lv[i - 1].map((x, q) => x + (lv[i][q] - x) * t / Math.ceil(L))); }
    const A = f2[Math.floor(f2.length * 0.2)], Bp = f2[Math.floor(f2.length * 0.8)];
    await p.evaluate(([x, y]) => window.__dbg.MPR.modulo.puntiCPR([x, y]), [[A[0] + 1.5, A[1], A[2]], [Bp[0] - 1.5, Bp[1], Bp[2]]]);
    const t0 = Date.now();
    const r = await p.evaluate(async () => { const r = await window.__dbg.MPR.modulo.analisiVaso(); return { ...r, punti: window.__dbg.MPR.modulo.puntiCPR() }; });
    const ms = Date.now() - t0;
    if (!r.ok) { esito.tratti.push({ vaso: nome, ok: false, motivo: r.motivo, ms }); log(nome, 'NO', r.motivo); continue; }
    const dist = (w) => { let m = 1e9; for (const f of f2) m = Math.min(m, d3(w, f)); return m; };
    const dd = r.punti.slice(2, -2).map(dist), fc = r.profilo.filter(Boolean).map((x) => x.fuoriCentro).sort((x, y) => x - y), dq = r.profilo.filter(Boolean).map((x) => x.deq).sort((x, y) => x - y);
    const t = { vaso: nome, metodo: r.metodo, ms, lunghezza: r.lunghezza, distMediaIA: +(dd.reduce((s, x) => s + x, 0) / dd.length).toFixed(2), distMaxIA: +Math.max(...dd).toFixed(2),
      fuoriCentroMed: +fc[fc.length >> 1].toFixed(2), fuoriCentro90: +fc[Math.floor(fc.length * 0.9)].toFixed(2), deqLumeMediano: +dq[dq.length >> 1].toFixed(1), stenosi: r.stenosi, placca: r.placca && { vol: Math.round(r.placca.volumi.placca), comp: r.placca.composizione, ir: r.placca.indiceRimodellamento, carico: r.placca.caricoTotale, hrp: r.placca.hrp, car: r.placca.caratteristiche } };
    esito.tratti.push(t); log('vaso', JSON.stringify(t));
  }
  await p.click('#cpr-crea').catch(() => {}); await p.waitForTimeout(2500);
  await p.screenshot({ path: '/tmp/prova_placca_118.png' });
} catch (e) { esito.errore = e.message; log('ERRORE', e.message); await p.screenshot({ path: '/tmp/prova_vaso_errore.png' }).catch(() => {}); }
esito.erroriJS = errori;
console.log('ESITO ' + JSON.stringify(esito));
await browser.close();
