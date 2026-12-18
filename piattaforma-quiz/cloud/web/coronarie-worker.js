// Processo di coronarie-ia.js: una copia della rete delle coronarie (onnxruntime-web, WebAssembly, un thread)
let ort = null, s = null;
self.onmessage = async (e) => {
  const m = e.data;
  try {
    if (m.modello) {
      ort = await import('/lib/ort/ort.wasm.min.mjs');
      ort.env.wasm.wasmPaths = '/lib/ort/'; ort.env.wasm.numThreads = 1;
      s = await ort.InferenceSession.create(new Uint8Array(m.modello), { executionProviders: ['wasm'], graphOptimizationLevel: 'all' });
      self.postMessage({ pronto: true }); return;
    }
    const out = await s.run({ [s.inputNames[0]]: new ort.Tensor('float32', m.dati, [1, 1, 96, 96, 96]) });
    const u = out[s.outputNames[0]].data;
    self.postMessage({ uscita: u }, [u.buffer]);
  } catch (err) { self.postMessage({ errore: String(err?.message || err) }); }
};
