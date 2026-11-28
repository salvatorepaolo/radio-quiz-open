// 28/11: prova nel browser del modello «veloce 3 mm» di TotalSegmentator (ONNX, 66 MB): una finestra 112×112×128
// con WebGPU e con WebAssembly; tempi e memoria. Server statico su una cartella di prova (non pubblicata).
//   CANALE=chrome node prova_ts3mm_browser.mjs
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path'; import { createRequire } from 'node:module';
const T = '/Volumes/Caloggero/piattaforma-quiz/cloud/test/';
const { chromium } = createRequire(T + 'package.json')('playwright');
const DIR = '/Volumes/Caloggero/_modelli/prova_ts3mm', ORT = '/Volumes/Caloggero/piattaforma-quiz/cloud/web/modelli-ia/noduli-v2/';
fs.mkdirSync(DIR, { recursive: true });
for (const f of ['ort.webgpu.min.mjs', 'ort-wasm-simd-threaded.asyncify.mjs', 'ort-wasm-simd-threaded.asyncify.wasm']) fs.copyFileSync(ORT + f, path.join(DIR, f));
if (!fs.existsSync(path.join(DIR, 'ts3mm.onnx'))) fs.copyFileSync('/Volumes/Caloggero/_modelli/ts3mm.onnx', path.join(DIR, 'ts3mm.onnx'));
fs.writeFileSync(path.join(DIR, 'index.html'), `<!doctype html><meta charset="utf-8"><script type="module">
const ort = await import('./ort.webgpu.min.mjs'); ort.env.wasm.wasmPaths = './'; ort.env.wasm.numThreads = 1;
const modello = new Uint8Array(await (await fetch('ts3mm.onnx')).arrayBuffer());
const esiti = {};
for (const ep of (new URLSearchParams(location.search).get('ep') || 'webgpu,wasm').split(',')) {
  try {
    if (ep === 'webgpu' && !navigator.gpu) { esiti[ep] = 'WebGPU non disponibile'; continue; }
    const t0 = performance.now();
    const s = await ort.InferenceSession.create(modello.slice(0), { executionProviders: [ep], graphOptimizationLevel: 'all' });
    const t1 = performance.now(), x = new Float32Array(112 * 112 * 128).map(() => Math.random() - 0.5);
    const tempi = [];
    for (let i = 0; i < (ep === 'webgpu' ? 3 : 1); i++) { const a = performance.now(); const o = await s.run({ ct: new ort.Tensor('float32', x, [1, 1, 112, 112, 128]) }); tempi.push(Math.round(performance.now() - a)); o.logit.dispose?.(); }
    esiti[ep] = { carica_ms: Math.round(t1 - t0), finestra_ms: tempi, memoria_js_mb: performance.memory ? Math.round(performance.memory.usedJSHeapSize / 1e6) : null };
    await s.release?.();
  } catch (e) { esiti[ep] = 'errore: ' + (e?.message || e); }
}
window.__esiti = esiti; document.title = 'fatto';
</script>`);
const tipi = { '.html': 'text/html', '.mjs': 'text/javascript', '.wasm': 'application/wasm', '.onnx': 'application/octet-stream' };
const srv = http.createServer((q, r) => { const f = path.join(DIR, decodeURIComponent(new URL(q.url, 'http://x').pathname)); if (!f.startsWith(DIR) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': tipi[path.extname(f)] || 'application/octet-stream', 'cross-origin-opener-policy': 'same-origin', 'cross-origin-embedder-policy': 'require-corp' }); fs.createReadStream(f).pipe(r); });
await new Promise((ok) => srv.listen(0, ok)); const P = srv.address().port;
const b = await chromium.launch(process.env.CANALE ? { channel: process.env.CANALE, headless: !process.env.VISIBILE, args: ['--enable-unsafe-webgpu', '--ignore-gpu-blocklist', '--enable-precise-memory-info'] } : { args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist', '--enable-unsafe-webgpu', '--enable-precise-memory-info'] });
const p = await b.newPage(); p.on('console', (m) => { if (m.type() === 'error') console.log('console:', m.text().slice(0, 200)); });
await p.goto(`http://localhost:${P}/index.html?ep=${process.env.EP || 'webgpu,wasm'}`);
await p.waitForFunction(() => document.title === 'fatto', null, { timeout: 15 * 60000 });
console.log(JSON.stringify(await p.evaluate(() => window.__esiti), null, 1));
await b.close(); srv.close();
