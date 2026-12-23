#!/usr/bin/env python3
"""Confronto SynthSeg fp32 / int8 su tasselli 128³, un thread (come nel browser). Uso: file.nii.gz[:ct] ..."""
import sys, time, numpy as np, onnxruntime as ort, resource
sys.path.insert(0, '/Volumes/Caloggero/strumenti_claude/encefalo'); from synthseg_quantizza import prepara, tasselli
M = '/Volumes/Caloggero/_modelli/'
def sess(f):
    o = ort.SessionOptions(); o.intra_op_num_threads = 1; return ort.InferenceSession(M + f, o, providers=['CPUExecutionProvider'])
A, B = sess('synthseg_1.0.onnx'), sess('synthseg_1.0_int8.onnx'); nm = A.get_inputs()[0].name
for a in sys.argv[1:]:
    x = prepara(a.split(':')[0], a.endswith(':ct')); tA = tB = 0; acc = []; D = {c: [0, 0] for c in (2, 3, 4, 10, 17, 41, 42)}
    for t in tasselli(x, 2):
        s = time.time(); la = A.run(None, {nm: t})[0][0].argmax(-1); tA += time.time() - s
        s = time.time(); lb = B.run(None, {nm: t})[0][0].argmax(-1); tB += time.time() - s
        m = (la > 0) | (lb > 0); acc.append((la == lb)[m].mean())
        for c in D: D[c][0] += 2 * ((la == c) & (lb == c)).sum(); D[c][1] += (la == c).sum() + (lb == c).sum()
    print(a, 'accordo', round(float(np.mean(acc)), 4), 'fp32', round(tA / 2, 1), 's', 'int8', round(tB / 2, 1), 's',
          {c: round(v[0] / max(1, v[1]), 3) for c, v in D.items()})
print('memoria max', round(resource.getrusage(resource.RUSAGE_SELF).ru_maxrss / 1e9, 2), 'GB')
