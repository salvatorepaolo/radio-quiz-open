import fs from 'node:fs'; import * as M from '/Volumes/Caloggero/piattaforma-quiz/cloud/web/eta-ossea-ia.js';
const ort = await import('/Volumes/Caloggero/piattaforma-quiz/cloud/web/lib/ort/ort.wasm.min.mjs');
ort.env.wasm.numThreads = 1; ort.env.wasm.wasmPaths = '/Volumes/Caloggero/piattaforma-quiz/cloud/web/lib/ort/';
const s = await ort.InferenceSession.create(fs.readFileSync('/Volumes/Caloggero/piattaforma-quiz/cloud/web/lib/eta-ossea/eta-ossea.onnx'));
const py = JSON.parse(fs.readFileSync('py.json')); let max = 0;
for (const r of py) {
  const g = new Uint8Array(fs.readFileSync(`g${r.k}.u8`));
  // come nel browser: pixelVisti su un'immagine 8 bit con finestra 0-255 (127.5/255) → stessi valori
  const img = { rows: r.H, cols: r.W, pix: g, slope: 1, inter: 0, mono1: false };
  const v = M.pixelVisti(img, 127.5, 255), x = M.ingresso(v, r.W, r.H);
  const o = await s.run({ immagine: new ort.Tensor('float32', x, [1, 1, 512, 512]), sesso: new ort.Tensor('float32', new Float32Array([r.sesso]), [1, 1]) });
  const d = o.eta_ossea_mesi.data[0] - r.mesi; max = Math.max(max, Math.abs(d)); console.log(r.k, r.sesso, r.mesi.toFixed(2), o.eta_ossea_mesi.data[0].toFixed(2), d.toFixed(2));
}
console.log('differenza massima', max.toFixed(2), 'mesi');
