#!/usr/bin/env python3
"""Versione compressa (int8, QDQ statico per canale, solo le Conv) dei modelli del corpo, come per i noduli.
Calibrazione sulle finestre salvate da corpo_riferimento.py --salva-finestre (casi 008, 042, 100, 128), diverse
dal caso di verifica (021).    venv-synthseg/bin/python quantizza_corpo.py 6mm|3mm
"""
import sys, os, glob, numpy as np, onnx
from onnxruntime.quantization import quantize_static, QuantFormat, QuantType, CalibrationDataReader, CalibrationMethod
from onnxruntime.quantization.shape_inference import quant_pre_process
q = sys.argv[1]; C = "/Volumes/Caloggero/_modelli/corpo"
src, pre, dst = f"{C}/ts{q}.onnx", f"{C}/ts{q}_pre.onnx", f"{C}/ts{q}_int8.onnx"
fin = [f for p in sorted(glob.glob(f"{C}/cal/{q}_*.npz")) for f in np.load(p)["x"]]
print(q, "finestre di calibrazione", len(fin), flush=True)
nome = onnx.load(src, load_external_data=False).graph.input[0].name
class L(CalibrationDataReader):
    def __init__(s): s.d = iter([{nome: f[None]} for f in fin])
    def get_next(s): return next(s.d, None)
quant_pre_process(src, pre, skip_symbolic_shape=True)
quantize_static(pre, dst, L(), quant_format=QuantFormat.QDQ, per_channel=True, activation_type=QuantType.QUInt8, weight_type=QuantType.QInt8,
                op_types_to_quantize=["Conv"], calibrate_method=CalibrationMethod.MinMax, extra_options={"ActivationSymmetric": False, "WeightSymmetric": True})
os.remove(pre)
print(q, "int8", round(os.path.getsize(dst) / 1e6, 1), "MB", flush=True)
