// Pagina e moduli (web/index.html, app.js, client/sw.js): controlli statici, senza browser.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const WEB = path.join(path.dirname(fileURLToPath(import.meta.url)), '../web');
const leggi = (f) => fs.readFileSync(path.join(WEB, f), 'utf8');
// import statici di un modulo, risolti rispetto alla sua cartella
const importi = (f) => [...leggi(f).matchAll(/^(?:import|export) [^'"\n]*?(?:from )?'(\.\/[^']+\.js)'/gm)].map((m) => path.posix.normalize(path.posix.join(path.posix.dirname(f), m[1])));
function grafo(radice) { const visti = new Set(); const giro = (f) => { if (visti.has(f)) return; visti.add(f); importi(f).forEach(giro); }; giro(radice); return visti; }

test('index.html: modulepreload per app.js e per tutti i moduli che importa (anche indirettamente)', () => {
  const html = leggi('index.html'), pre = new Set([...html.matchAll(/<link rel="modulepreload" href="([^"]+)">/g)].map((m) => m[1]));
  const servono = grafo('app.js');
  for (const f of servono) assert.ok(pre.has(f), `manca <link rel="modulepreload" href="${f}">`);
  for (const f of pre) assert.ok(servono.has(f), `${f} è precaricato ma app.js non lo importa più`);
});
// moduli caricati a richiesta e nome del ponte con cui ricevono i nomi di app.js
const A_RICHIESTA = { 'notifiche.js': 'PONTE_NT', 'scale.js': 'PONTE_SCALE', 'cmr-ui.js': 'PONTE_CMR', 'gestione-sito.js': 'PONTE_GS', 'docenti.js': 'PONTE_DOC', 'client.js': 'PONTE_CL', 'strumenti-extra.js': 'PONTE_EX', 'programma.js': 'PONTE_PRG', 'esami.js': 'PONTE_ES', 'traccia.js': 'PONTE_TR' };
test('i moduli caricati a richiesta non sono precaricati né importati all\'avvio', () => {
  const html = leggi('index.html'), servono = grafo('app.js'), app = leggi('app.js');
  for (const f of [...Object.keys(A_RICHIESTA), 'scale-dati.js']) { assert.ok(!servono.has(f), f); assert.ok(!html.includes(`href="${f}"`), f); }
  for (const f of Object.keys(A_RICHIESTA)) assert.match(app, new RegExp(`import\\('\\./${f.replace('.', '\\.')}'\\)`), `app.js non carica ${f}`);
});
test('moduli a richiesta: niente import di app.js, ponte completo, niente istruzioni al caricamento', () => {
  const app = leggi('app.js');
  for (const [f, nome] of Object.entries(A_RICHIESTA)) {
    const js = leggi(f);
    assert.doesNotMatch(js, /from '\.\/app\.js'|import\('\.\/app\.js'\)/, `${f} importa app.js`);
    const ponte = app.match(new RegExp(`const ${nome} = \\{(.*)\\};`))[1];
    for (const n of JSON.parse(js.match(/export const NOMI_APP = (\[.*\]);/)[1])) assert.ok(ponte.includes(`get ${n}() { return ${n}; }`), `${nome} non passa ${n}`);
    const strane = js.split('\n').map((l, i) => [i + 1, l]).filter(([, l]) => l && !/^(\s|\/\/|import |export |const |let |function |async function |[}\])])/.test(l));
    assert.deepEqual(strane, [], `${f}: istruzioni eseguite al caricamento`);
  }
});
test('client offline: ogni file della pagina e ogni modulo è nella cache del service worker', () => {
  const sw = leggi('client/sw.js'), tutti = new Set([...grafo('app.js'), ...Object.keys(A_RICHIESTA).flatMap((f) => [...grafo(f)]), 'prima.js', 'rotta.js', 'barra-alta.js', 'testate.js', 'aiuto.js', 'lib/dicomParser.min.js', 'style.css']);
  for (const f of tutti) assert.ok(sw.includes(`'/${f}'`), `${f} non è in client/sw.js`);
});
test('nessuno script scritto dentro la pagina (la Content Security Policy li blocca)', () => {
  const html = leggi('index.html');
  const inline = [...html.matchAll(/<script(?![^>]*\bsrc=)[^>]*>([\s\S]*?)<\/script>/g)].filter((m) => m[1].trim());
  assert.equal(inline.length, 0, inline.map((m) => m[0].slice(0, 80)).join('\n'));
});
test('prima.js non fa richieste nel visualizzatore scaricabile', () => {
  const js = leggi('prima.js');
  assert.match(js, /indexOf\('\/client\/'\) === 0/); assert.match(js, /client\\b/);
  // la condizione di uscita viene prima di ogni fetch
  assert.ok(js.indexOf('return;') < js.indexOf('fetch('));
});
test('motore MPR/3D: indirizzo con l\'hash del file (si riscarica solo quando cambia)', () => {
  const app = leggi('app.js');
  assert.doesNotMatch(app, /mpr3d\.js' \+ \(VERSIONE\.numero/, 'resta un indirizzo con il numero di versione del sito');
  assert.equal((app.match(/'\.\/lib\/mpr3d\.js' \+ versioneMpr3d\(\)/g) || []).length, 2);
  assert.match(app, /const versioneMpr3d = \(\) => \(VERSIONE\.mpr3d \? '\?h=' \+ VERSIONE\.mpr3d/);
});
test('comprimi.mjs: il file compresso si decomprime identico e si riusa finché il contenuto non cambia', async () => {
  const { execFileSync } = await import('node:child_process'); const zlib = await import('node:zlib'); const os = await import('node:os');
  const f = path.join(os.tmpdir(), `prova-comprimi-${process.pid}.js`); fs.writeFileSync(f, 'export const x = ' + JSON.stringify('radio-quiz '.repeat(5000)) + ';\n');
  const esegui = () => execFileSync(process.execPath, [path.join(WEB, '../comprimi.mjs'), f], { encoding: 'utf8' }).trim().split(' ');
  const [br, h] = esegui(), t1 = fs.statSync(br).mtimeMs;
  try {
    assert.equal(zlib.brotliDecompressSync(fs.readFileSync(br)).toString(), fs.readFileSync(f, 'utf8'));
    assert.ok(fs.statSync(br).size < fs.statSync(f).size / 10);
    const [br2, h2] = esegui(); assert.equal(br2, br); assert.equal(h2, h); assert.equal(fs.statSync(br2).mtimeMs, t1, 'ricompresso senza motivo');
  } finally { fs.rmSync(br, { force: true }); fs.rmSync(f, { force: true }); }
});
test('peso: ciò che si scarica all\'apertura resta sotto le soglie (non regressione delle prestazioni)', async () => {
  // stesse operazioni della pubblicazione (minifica.mjs + brotli): se si supera una soglia, si è appesantita la pagina
  const { createRequire } = await import('node:module'); const zlib = await import('node:zlib');
  // esbuild del motore 3D (sul Mac) oppure quello di qualita/ (stessa versione: così gira anche su GitHub)
  const esbuild = createRequire(import.meta.url)([path.join(WEB, '../mpr3d/node_modules/esbuild'), path.join(WEB, '../../qualita/node_modules/esbuild')].find((p) => fs.existsSync(p)) || 'esbuild');
  const peso = (f, min = true) => { let s = leggi(f); if (min) s = esbuild.transformSync(s, { loader: 'js', format: 'esm', minify: true }).code;
    return Math.round(zlib.brotliCompressSync(Buffer.from(s), { params: { [zlib.constants.BROTLI_PARAM_QUALITY]: 11 } }).length / 1024); };
  const app = peso('app.js'); assert.ok(app <= 230, `app.js ${app} kB compressi: soglia 230 kB (era 218 al 15/11/2026)`);
  const statici = [...grafo('app.js')].filter((f) => f !== 'app.js'), pesi = statici.map((f) => [f, peso(f, !f.startsWith('lib/'))]);
  for (const [f, k] of pesi) assert.ok(k <= 15, `${f}: ${k} kB, un modulo caricato all'avvio non dovrebbe superare 15 kB`);
  const tot = app + pesi.reduce((a, [, k]) => a + k, 0); assert.ok(tot <= 290, `totale all'avvio ${tot} kB: soglia 290 kB`);
});

// ---- pagina «Qualità e sicurezza del software» (italiano e inglese)
test('qualità del software: pagina italiana e inglese con la stessa struttura, senza script, collegate tra loro e dal piede del sito', () => {
  const it = fs.readFileSync(path.join(WEB, 'qualita.html'), 'utf8'), en = fs.readFileSync(path.join(WEB, 'qualita.en.html'), 'utf8');
  const conta = (s, re) => (s.match(re) || []).length;
  for (const re of [/<h2/g, /<h3/g, /<li>/g, /<tr>/g, /<table/g, /class="num"/g]) assert.equal(conta(en, re), conta(it, re), `struttura diversa: ${re}`);
  for (const [s, lingua] of [[it, 'it'], [en, 'en']]) {
    assert.ok(!/<script/i.test(s), 'niente script (CSP)'); assert.ok(s.includes(`<html lang="${lingua}">`));
    const id = new Set([...s.matchAll(/ id="([^"]+)"/g)].map((m) => m[1]));
    for (const [, a] of s.matchAll(/href="#([^"]+)"/g)) assert.ok(id.has(a), `ancora #${a} senza destinazione (${lingua})`);
    for (const [, f] of s.matchAll(/href="([^"#:]+\.(?:html|svg))"/g)) assert.ok(fs.existsSync(path.join(WEB, f)), `collegamento a ${f} inesistente`);
    assert.ok(/strumento didattico|educational tool/i.test(s) && /dispositivo medico|medical device/.test(s), 'avvertenza: non è un dispositivo medico');
  }
  assert.ok(it.includes('href="qualita.en.html"') && en.includes('href="qualita.html"'));
  const index = fs.readFileSync(path.join(WEB, 'index.html'), 'utf8');
  assert.ok(index.includes('href="/qualita.html"'), 'collegamento nel piede del sito');
  assert.ok(fs.readFileSync(path.join(WEB, 'i18n.js'), 'utf8').includes("a.href = '/qualita.en.html'"), 'in inglese il piede porta alla pagina inglese');
});

// ---- pagina «Installazione on premise» (7/12/2026): link al rilascio pubblico su GitHub, istruzioni e avvertenze
test('installazione on premise: pagine italiana e inglese con avvertenze, link al rilascio su GitHub e dal piede del sito', () => {
  const it = fs.readFileSync(path.join(WEB, 'installa.html'), 'utf8'), en = fs.readFileSync(path.join(WEB, 'installa.en.html'), 'utf8');
  const conta = (s, re) => (s.match(re) || []).length;
  for (const re of [/<h2/g, /<h3/g, /<li>/g, /<pre>/g, /<ol>/g]) assert.equal(conta(en, re), conta(it, re), `struttura diversa: ${re}`);
  for (const [s, lingua] of [[it, 'it'], [en, 'en']]) {
    assert.ok(!/<script/i.test(s), 'niente script (CSP)'); assert.ok(s.includes(`<html lang="${lingua}">`));
    for (const [, f] of s.matchAll(/href="([^"#:/][^"#:]*\.(?:html|svg))"/g)) assert.ok(fs.existsSync(path.join(WEB, f)), `collegamento a ${f} inesistente`);
    assert.ok(s.includes('https://github.com/salvatorepaolo/radio-quiz-open/releases/latest'), 'link all\'ultima versione');
    assert.ok(/dispositivo medico|medical device/.test(s) && /EUPL/.test(s) && /GDPR/.test(s), 'avvertenze: dispositivo medico, garanzia, GDPR');
    assert.ok(/class="avviso"/.test(s) && s.indexOf('class="avviso"') < s.indexOf('releases/latest'), 'le avvertenze vengono prima del download');
    assert.ok(!/CODICE_ADMIN=\S/.test(s), 'nessun codice reale nella pagina');
  }
  assert.ok(it.includes('href="installa.en.html"') && en.includes('href="installa.html"'));
  assert.ok(fs.readFileSync(path.join(WEB, 'index.html'), 'utf8').includes('href="/installa.html"'), 'collegamento nel piede del sito');
  const home = fs.readFileSync(path.join(WEB, 'index.html'), 'utf8');
  assert.ok(home.includes('id="hv-onprem"') && home.includes('hv-onprem-riga') && (home.match(/href="\/installa\.html"/g) || []).length >= 3, 'in evidenza nella pagina iniziale: striscia, riquadro e piede');
  assert.ok(fs.readFileSync(path.join(WEB, 'i18n.js'), 'utf8').includes("a.href = '/installa.en.html'"), 'in inglese il piede porta alla pagina inglese');
});

// open source (21/11): ogni libreria o modello distribuito con il sito ha accanto il testo della sua licenza,
// e i collegamenti della pagina Licenze e crediti a file del sito non sono rotti
test('librerie e modelli distribuiti: ognuno con il testo della sua licenza', () => {
  const LICENZA = {
    'lib/dicomParser.min.js': 'lib/LICENSE-dicomParser', 'lib/lossless-min.js': 'lib/LICENSE-jpeg-lossless-decoder',
    'lib/mp4-muxer.js': 'lib/LICENSE-mp4-muxer', 'lib/mpr3d.js': 'lib/LICENSE-mpr3d.txt', 'lib/openseadragon.min.js': 'lib/LICENSE-openseadragon',
    'lib/webllm.js': 'lib/LICENSE-web-llm', 'lib/codec/jpegimage.js': 'lib/codec/LICENSE-jpegimage',
    'lib/codec/charlswasm_decode': 'lib/codec/LICENSE-codec-charls', 'lib/codec/libjpegturbowasm_decode': 'lib/codec/LICENSE-codec-libjpeg-turbo',
    'lib/codec/openjpegwasm_decode': 'lib/codec/LICENSE-codec-openjpeg',
    'lib/jpegxr.mjs': 'lib/LICENSE-jpegxr', 'lib/fzstd.mjs': 'lib/LICENSE-fzstd', 'lib/qrcode.mjs': 'lib/LICENSE-qrcode-generator', 'lib/isyntax.mjs': 'lib/LICENSE-libisyntax',
    'modelli-ia/noduli-v2/ort': 'modelli-ia/noduli-v2/LICENSE-onnxruntime-web.txt', 'modelli-ia/noduli-v2/noduli.onnx': 'modelli-ia/noduli-v2/LICENSE-MONAI-lung_nodule_ct_detection.txt',
  };
  const file = [];
  for (const d of ['lib', 'lib/codec', 'modelli-ia/noduli-v2']) {
    if (!fs.existsSync(path.join(WEB, d))) continue;
    for (const f of fs.readdirSync(path.join(WEB, d))) if (/\.(js|mjs|wasm|onnx)$/.test(f)) file.push(`${d}/${f}`);
  }
  const senza = file.filter((f) => { const k = Object.keys(LICENZA).find((p) => f.startsWith(p)); return !k || !fs.existsSync(path.join(WEB, LICENZA[k])); });
  assert.deepEqual(senza, [], 'aggiungi accanto il testo della licenza (LICENSE-…) e la riga in questa prova e in licenze.html');
  const rotti = [...leggi('licenze.html').matchAll(/href="((?:lib|modelli-ia)\/[^"#?]+)"/g)].map((m) => m[1]).filter((f) => !fs.existsSync(path.join(WEB, f)));
  assert.deepEqual(rotti, [], 'collegamenti a file che non esistono in licenze.html');
});
// 7/12/2026: marcatura dei contenuti generati o stimati dall'IA (AI Act art. 50 par. 2, marchio-ia.js)
test('marcatura IA: funzioni di marchio-ia.js (attributi, etichetta, riga nel testo copiato)', async () => {
  // senza pagina (node) la lingua è l'italiano
  const MI = await import('../web/marchio-ia.js');
  const a = MI.attributi('Qwen3-4B', 'testo', new Date('2026-12-07T18:00:00Z'));
  for (const x of ['data-ai-generated="true"', 'data-ai-model="Qwen3-4B"', 'data-ai-kind="testo"', 'data-ai-date="2026-12-07T18:00:00.000Z"', `data-ai-schema="${MI.SCHEMA}"`]) assert.ok(a.includes(x), x);
  assert.match(MI.attributi('x"<y', 'altro'), /data-ai-model="x&quot;&lt;y" data-ai-kind="testo"/);
  assert.match(MI.etichetta('U-Net'), /class="marchio-ia"[^>]*>🤖 <span>Generato dall'IA<\/span> · U-Net</);
  const t = MI.testoIA('Età ossea circa 9 anni.  ', 'Deeplasia (RSNA)');
  assert.equal(t, "Età ossea circa 9 anni.\n[Generato dall'IA (Deeplasia (RSNA)) — radio-quiz.it]");
  assert.equal(MI.testoIA(t, 'Deeplasia (RSNA)'), t, 'la riga non si ripete');
  assert.equal(MI.rigaIA('M', true), '[AI-generated (M) — radio-quiz.it]');
});
test('marcatura IA: ogni risultato dei modelli di IA porta il marchio', () => {
  const app = leggi('app.js'), cl = leggi('strumenti-clinici.js'), ex = leggi('strumenti-extra.js');
  // correzione del referto (Qwen3-4B): marcata dopo il risultato, smarcata quando il riquadro torna ai pulsanti
  const f = app.slice(app.indexOf('async function offriCorrezioneLocale('), app.indexOf('async function apriVistaReperto('));
  assert.match(f, /MI\.smarca\(box\)/); assert.match(f, /MI\.marca\(box, 'Qwen3-4B', 'testo'\)/);
  assert.ok(f.indexOf("MI.marca(box, 'Qwen3-4B'") > f.lastIndexOf('box.innerHTML ='), 'il marchio va messo dopo aver scritto il risultato');
  // misure e analisi automatiche, noduli polmonari
  assert.match(app, /return `<span \$\{ATTR_IA\('TotalSegmentator, MONAI', 'stima'\)\}><b>Misure automatiche \(IA\)<\/b>/);
  const nod = app.slice(app.indexOf('function pannelloNoduli('), app.indexOf('legaTrascinaPannello(box);', app.indexOf('function pannelloNoduli(')));
  assert.match(nod, /box\.setAttribute\('data-ai-' \+ a, v\)/);
  // età ossea, perfusione (anche sull'immagine), confronto con il precedente
  const et = leggi('eta-ossea-finestra.js'); assert.match(et, /const MODELLO = 'Deeplasia \(RSNA\)'/);   // 2/1/2027: in una finestra propria
  assert.match(et, /MI\.marca\(el, MODELLO, 'stima'\)/); assert.match(et, /copiaNelReferto\(E\.fonte === 'ia' \? MI\.testoIA\(t, MODELLO\)/);
  assert.match(cl, /r\.ia \? MI\.attributi\('U-Net \(UniToBrain\)', 'mappa'\)/); assert.match(cl, /CL\.perf\.r\.ia \? MI\.testoIA\(testoPerfusione\(\)/);
  assert.match(cl, /if \(CL\.perf\.r\.ia\) A\.testoContorno\(MI\.inglese\(\) \? 'AI-generated map/);
  assert.match(ex, /MI\.marca\(box, 'TotalSegmentator, MONAI', 'rilevamento'/); assert.match(ex, /frase = MI\.testoIA\(testoConfrontoIA\(d\)/);
  assert.match(ex, /function pannelloAssistito\(\) \{\n[^\n]*\n\s*box\.hidden = false; MI\.smarca\(box\)/);
  assert.ok(leggi('client/sw.js').includes("'/marchio-ia.js'"), 'marchio-ia.js nella cache del client');
  assert.match(leggi('style.css'), /\.marchio-ia\{/);
  const en = JSON.parse(leggi('lingua/en.json')); assert.equal(en["Generato dall'IA"], 'AI-generated');
});
// 7/12/2026: segnalazione delle vulnerabilità (security.txt, RFC 9116), SBOM e firma dei rilasci, accessibilità
test('security.txt valido e non in scadenza, pagina delle vulnerabilità e dell\'accessibilità in italiano e inglese', () => {
  const st = leggi('.well-known/security.txt'), campi = {};
  for (const r of st.split('\n')) { const m = r.match(/^([A-Za-z-]+): (.+)$/); if (m) (campi[m[1]] ||= []).push(m[2]); }
  assert.ok(campi.Contact?.includes('mailto:security@radio-quiz.it'), 'Contact');
  assert.equal(campi.Expires?.length, 1, 'un solo Expires');
  const scade = Date.parse(campi.Expires[0]), giorni = (scade - Date.now()) / 864e5;
  assert.ok(giorni > 30, `security.txt scade il ${campi.Expires[0]}: rinnova la data (Expires, al più un anno avanti)`);
  assert.ok(giorni <= 366, 'Expires al più un anno avanti (RFC 9116)');
  assert.equal(campi.Canonical?.[0], 'https://radio-quiz.it/.well-known/security.txt');
  for (const f of ['qualita.html', 'qualita.en.html']) {
    const h = leggi(f);
    for (const id of ['vulnerabilita', 'accessibilita']) { assert.ok(h.includes(`id="${id}"`), `${f}: sezione ${id}`); assert.ok(h.includes(`href="#${id}"`), `${f}: ${id} nell'indice`); }
    assert.ok(h.includes('mailto:security@radio-quiz.it') && h.includes('/.well-known/security.txt') && h.includes('cosign verify'), f);
  }
  const radice = path.join(WEB, '../../..');
  assert.match(fs.readFileSync(path.join(radice, 'SECURITY.md'), 'utf8'), /security@radio-quiz\.it/);
  assert.match(fs.readFileSync(path.join(radice, '.gitignore'), 'utf8'), /^!\/SECURITY\.md$/m);
  assert.match(fs.readFileSync(path.join(WEB, '../lib/stack.mjs'), 'utf8'), /recipients: \[[^\]]*`security@\$\{zona\}`/, 'la posta di security@ arriva');
  const wf = fs.readFileSync(path.join(radice, '.github/workflows/onpremise.yml'), 'utf8');
  for (const x of ['id-token: write', 'sbom: true', 'provenance: mode=max', 'cosign sign --yes', 'format: spdx-json', 'format: cyclonedx-json', '.sbom.spdx.json" "radio-quiz-onpremise-$V.sbom.cdx.json"']) assert.ok(wf.includes(x), `onpremise.yml: ${x}`);
});
test('barra in alto: ogni gradino di barra-alta.js ha la sua regola in style.css (24/12/2026)', () => {
  const n = +/GRADINI = (\d+)/.exec(leggi('barra-alta.js'))[1], css = leggi('style.css'); assert.ok(n >= 6);
  for (let i = 1; i <= n; i++) assert.ok(css.includes(`header.top.s${i}`), 's' + i);
  assert.match(leggi('index.html'), /src="barra-alta\.js"/);
});
