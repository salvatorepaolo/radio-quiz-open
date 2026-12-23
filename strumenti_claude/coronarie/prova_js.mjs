// Prova in node della pipeline del browser (web/coronarie-ia.js) sui casi ImageCAS: stessa preparazione, rete ONNX
// int8, maschera riportata sulla griglia della serie; Dice con la segmentazione degli autori (raw da nifti_a_raw.py).
// uso: (cd ~/tmp-rq/ortnode && npm i onnxruntime-node); node prova_js.mjs 91 99
import fs from 'fs'; import { createRequire } from 'module';
const ort = createRequire(process.env.HOME + '/tmp-rq/ortnode/x.js')('onnxruntime-node');
const C = await import('/Volumes/Caloggero/piattaforma-quiz/cloud/web/coronarie-ia.js');
const s = await ort.InferenceSession.create('/Volumes/Disco_dati/_modelli_coronarie/coronarie_int8.onnx', { intraOpNumThreads: 6 });
const esegui = async (f) => (await s.run({ [s.inputNames[0]]: new ort.Tensor('float32', f, [1, 1, 96, 96, 96]) }))[s.outputNames[0]].data;
for (const c of process.argv.slice(2)) {
  const D = `/tmp/imagecas_raw/${c}`, meta = JSON.parse(fs.readFileSync(D + '.json'));
  const b = fs.readFileSync(D + '.img.raw'), dati = new Int16Array(b.buffer, b.byteOffset, b.length / 2);
  const lb = fs.readFileSync(D + '.label.raw');
  const vol = { ...meta, dati };
  const t0 = Date.now(), prep = C.prepara(vol), t1 = Date.now();
  const { m, finestre } = await C.segmenta(prep.x, prep.d, esegui); C.togliPiccole(m, prep.d);
  const mas = C.aMaschereSerie(vol, prep, m), t2 = Date.now();
  // Dice sulla griglia della serie (0,35 mm): maschera riportata contro l'etichetta originale
  let inter = 0, nm = 0, nl = 0; const WH = meta.W * meta.H;
  for (let q = 0; q < lb.length; q++) if (lb[q]) nl++;
  for (const [k, l] of mas) { nm += l.length; for (const i of l) if (lb[k * WH + i]) inter++; }
  console.log(c, 'preparazione', ((t1 - t0) / 1000).toFixed(1), 's, rete+mappa', ((t2 - t1) / 1000).toFixed(1), 's, finestre', finestre, 'Dice (griglia originale)', (2 * inter / (nm + nl)).toFixed(3));
}
