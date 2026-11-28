#!/usr/bin/env python3
"""SynthSeg 1.0 in int8 (QDQ statico per canale, come quantizza.py dei noduli) per il visualizzatore scaricabile.
Taratura su tasselli 128³ di esami NON usati nella verifica. Uso: synthseg_quantizza.py taratura1.nii.gz[:ct] ..."""
import sys, os, numpy as np, nibabel as nib
from nibabel.processing import resample_from_to
from onnxruntime.quantization import quantize_static, QuantFormat, QuantType, CalibrationDataReader, CalibrationMethod
from onnxruntime.quantization.shape_inference import quant_pre_process
import onnx
MOD = '/Volumes/Caloggero/_modelli'; SRC = MOD + '/synthseg_1.0.onnx'; PRE = MOD + '/synthseg_pre.onnx'; DST = MOD + '/synthseg_1.0_int8.onnx'
def prepara(path, ct):
    im = nib.load(path); d = im.get_fdata().astype(np.float32)
    corn = np.array([[i, j, k, 1] for i in (0, d.shape[0] - 1) for j in (0, d.shape[1] - 1) for k in (0, d.shape[2] - 1)]) @ im.affine.T
    lo, hi = corn[:, :3].min(0), corn[:, :3].max(0); dim = np.ceil(hi - lo).astype(int) + 1; A = np.eye(4); A[:3, 3] = lo
    r = resample_from_to(im, (tuple(dim), A), order=1, cval=0).get_fdata().astype(np.float32)
    if ct: r = np.clip(r, 0, 80)
    p0, p1 = np.percentile(r, [0.5, 99.5]); return np.clip((r - p0) / (p1 - p0), 0, 1)
def tasselli(x, n=4, P=128):
    c = np.array(x.shape) // 2; out = []
    for a in range(n):
        s = [int(np.clip(c[i] - P // 2 + (32 if (a >> i) & 1 else -32), 0, max(0, x.shape[i] - P))) for i in range(3)]
        t = np.zeros((P, P, P), np.float32); p = x[s[0]:s[0] + P, s[1]:s[1] + P, s[2]:s[2] + P]; t[:p.shape[0], :p.shape[1], :p.shape[2]] = p
        out.append(t[None, ..., None])
    return out
if __name__ == '__main__':
    nome = onnx.load(SRC, load_external_data=False).graph.input[0].name
    dati = [t for a in sys.argv[1:] for t in tasselli(prepara(a.split(':')[0], a.endswith(':ct')))]
    class L(CalibrationDataReader):
        def __init__(s): s.it = iter([{nome: t} for t in dati])
        def get_next(s): return next(s.it, None)
    quant_pre_process(SRC, PRE, skip_symbolic_shape=True)
    quantize_static(PRE, DST, L(), quant_format=QuantFormat.QDQ, per_channel=True, activation_type=QuantType.QUInt8, weight_type=QuantType.QInt8,
                    op_types_to_quantize=['Conv'], calibrate_method=CalibrationMethod.MinMax, extra_options={'ActivationSymmetric': False, 'WeightSymmetric': True})
    print('fatto', round(os.path.getsize(DST) / 1e6, 1), 'MB da', round(os.path.getsize(SRC) / 1e6, 1))
