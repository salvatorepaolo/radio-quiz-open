// node prova.mjs <modello> : apre valuta.html in Chrome (WebGPU) con un profilo persistente, aspetta la fine e salva
// i risultati in risultati-<modello>.json. Il primo giro scarica il modello (2-3 GB) nella cache del profilo.
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
const QUI = path.dirname(fileURLToPath(import.meta.url)), WEB = '/Volumes/Caloggero/piattaforma-quiz/cloud/web';
const { chromium } = createRequire('/Volumes/Caloggero/piattaforma-quiz/cloud/test/package.json')('playwright');
const MODELLO = process.argv[2] || 'Qwen3-4B-q4f16_1-MLC';
const SOLO = process.argv[3];   // un solo referto (indice), con frasi e note: risultati-<modello>-solo<i>.json
const FILE = path.join(QUI, `risultati-${MODELLO}${SOLO ? '-solo' + SOLO : ''}.json`);
const gia = fs.existsSync(FILE) ? JSON.parse(fs.readFileSync(FILE, 'utf8')) : [];   // si riprende da dove era arrivato
const TIPI = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json', '.wasm': 'application/wasm' };
const srv = http.createServer((q, s) => {
  const u = decodeURIComponent(new URL(q.url, 'http://x').pathname);
  const f = u.startsWith('/prove/') ? path.join(QUI, u.slice(7)) : u === '/' ? path.join(QUI, 'valuta.html') : path.join(WEB, u);
  fs.readFile(f, (e, d) => { if (e) { s.writeHead(404); s.end(); return; } s.writeHead(200, { 'content-type': TIPI[path.extname(f)] || 'application/octet-stream' }); s.end(d); });
}).listen(0);
const porta = srv.address().port;
const ctx = await chromium.launchPersistentContext('/Volumes/Disco_dati/_referto_ia/profilo', { channel: 'chrome', headless: false,
  args: ['--enable-unsafe-webgpu', '--enable-features=WebGPU', '--disable-background-timer-throttling', '--disable-renderer-backgrounding'], viewport: { width: 900, height: 700 } });
const p = ctx.pages()[0] || await ctx.newPage();
p.on('console', (m) => { if (m.type() === 'error') console.log('console:', m.text().slice(0, 200)); });
await p.goto(`http://localhost:${porta}/?modello=${encodeURIComponent(MODELLO)}&da=${gia.length}${SOLO ? '&solo=' + SOLO : ''}`);
console.log('WebGPU:', await p.evaluate(() => !!navigator.gpu));
let visti = 0;
const salva = (r) => fs.writeFileSync(FILE, JSON.stringify([...gia, ...r], null, 1));
for (;;) {
  await new Promise((ok) => setTimeout(ok, 15000));
  const st = await p.evaluate(() => ({ n: window.risultati?.length || 0, fine: window.fine, titolo: document.title, errore: window.errore }));
  if (st.n !== visti || !st.n) { console.log(new Date().toISOString().slice(11, 19), gia.length + st.n, st.titolo); visti = st.n; salva(await p.evaluate(() => window.risultati)); }
  if (st.fine) break;
}
const r = await p.evaluate(() => window.risultati); salva(r);
console.log('salvati', gia.length + r.length);
await ctx.close(); srv.close();
