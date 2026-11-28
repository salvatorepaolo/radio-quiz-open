// Worker di corpo-client.js: una copia del modello del corpo (onnxruntime-web, WebAssembly, un thread per processo).
// Riceve una finestra (assi S, A, R; valori già normalizzati) e restituisce l'etichetta di ogni voxel (uint8):
// l'argmax è dentro il modello, quindi qui non passano i 118 canali di probabilità.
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
    const out = await s.run({ [s.inputNames[0]]: new ort.Tensor('float32', m.dati, [1, 1, ...m.forma]) });
    const t = out[s.outputNames[0]], lab = new Uint8Array(t.data);
    t.dispose?.();
    self.postMessage({ etichette: lab }, [lab.buffer]);
  } catch (err) { self.postMessage({ errore: String(err?.message || err) }); }
};
