// Worker di synthseg-client.js: una copia della rete SynthSeg (onnxruntime-web, WebAssembly, un thread).
// Riceve un tassello 128×128×128 (assi R, A, S; valori 0-1) e restituisce l'etichetta più probabile di ogni voxel.
let ort = null, s = null;
self.onmessage = async (e) => {
  const m = e.data;
  try {
    if (m.modello) {
      ort = await import(m.cartella + 'ort.webgpu.min.mjs');
      ort.env.wasm.wasmPaths = m.cartella; ort.env.wasm.numThreads = 1;
      s = await ort.InferenceSession.create(m.modello, { executionProviders: ['wasm'], graphOptimizationLevel: 'all' });
      self.postMessage({ pronto: true }); return;
    }
    const [X, Y, Z] = m.forma, out = await s.run({ [s.inputNames[0]]: new ort.Tensor('float32', m.dati, [1, X, Y, Z, 1]) });
    const p = out[s.outputNames[0]].data, C = p.length / (X * Y * Z), lab = new Uint8Array(X * Y * Z);
    for (let v = 0, o = 0; v < lab.length; v++, o += C) { let b = 0, mx = p[o]; for (let c = 1; c < C; c++) if (p[o + c] > mx) { mx = p[o + c]; b = c; } lab[v] = b; }
    self.postMessage({ uscite: [lab] }, [lab.buffer]);
  } catch (err) { self.postMessage({ errore: String(err?.message || err) }); }
};
