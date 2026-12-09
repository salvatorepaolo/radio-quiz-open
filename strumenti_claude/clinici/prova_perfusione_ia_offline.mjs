// prova: rete della perfusione nel visualizzatore client (/client/) prima con la rete, poi SENZA connessione
// (service worker client/sw.js + cache rq-modelli-perfusione-v2). Strati sintetici: 4 × 89 tempi 256×256.
process.env.PORTA_CL = '19815'; process.env.WEB_CL = '/Volumes/Caloggero/piattaforma-quiz/cloud/web';
const { avvia, chromium, B } = await import('./comune_cl.mjs');
const sim = await avvia(), b = await chromium.launch(); let ok = 0, ko = 0; const es = (c, m, d = '') => { c ? ok++ : ko++; console.log((c ? 'OK ' : 'KO ') + m + (d ? ' → ' + d : '')); };
const prova = (p) => p.evaluate(async () => {
  const M = await import('/perfusione-ia.js'), W = 256, H = 256, T = 89;
  const strati = Array.from({ length: 4 }, () => ({ tempi: Array.from({ length: T }, (_, t) => t * 0.5),
    frames: Array.from({ length: T }, (_, t) => { const f = new Float32Array(W * H); const g = 60 * Math.exp(-((t * 0.5 - 15) ** 2) / 30);
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const d = Math.hypot(x - 128, y - 128); f[y * W + x] = d < 90 ? 35 + g * (x < 128 ? 0.4 : 1) : d < 100 ? 600 : -1000; } return f; }) }));
  const t0 = performance.now(), r = await M.perfusioneIA(strati, W, H, { sp: [0.9, 0.9], spessore: 5 });
  return { ms: Math.round(performance.now() - t0), core: r.volumi.core, ipo: r.volumi.ipoperfusione, n: r.mappe.length };
});
try {
  const ctx = await b.newContext(); const p = await ctx.newPage();
  await p.goto(B + '/client/'); await p.waitForFunction(() => navigator.serviceWorker?.controller, null, { timeout: 60000 }).catch(async () => { await p.reload(); await p.waitForFunction(() => navigator.serviceWorker?.controller, null, { timeout: 60000 }); });
  await p.waitForTimeout(2500);   // il client può ricaricarsi quando il service worker nuovo prende il controllo
  const a = await prova(p); es(a.n === 4, 'con la rete: mappe calcolate', JSON.stringify(a));
  await ctx.setOffline(true);
  await p.reload(); await p.waitForTimeout(3000);
  const off = await prova(p).catch((e) => ({ errore: String(e.message || e).slice(0, 200) }));
  es(off.n === 4, 'SENZA rete: mappe calcolate dalla cache', JSON.stringify(off));
  es(off.n === 4 && Math.abs(off.ipo - a.ipo) < 1e-6, 'stesso risultato con e senza rete');
} finally { await b.close(); sim.kill(); }
console.log(ok + ' ok, ' + ko + ' ko');
