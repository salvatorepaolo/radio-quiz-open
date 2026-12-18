# Versione int8 (QDQ statico per canale) della rete delle coronarie, calibrata su finestre di casi ImageCAS di
# addestramento (92-97), poi provata sui casi di validazione e prova (91, 98, 99) contro la versione intera.
import sys, os, numpy as np, nibabel as nib, onnxruntime as ort
sys.argv = [sys.argv[0]]; exec(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'prova_onnx_imagecas.py')).read().split('for f in sys.argv[1:]:')[0])
from onnxruntime.quantization import quantize_static, QuantFormat, QuantType, CalibrationDataReader, CalibrationMethod
from onnxruntime.quantization.shape_inference import quant_pre_process
D = '/Volumes/Disco_dati/_grezzi_imagecas/1-200/'; MD = '/Volumes/Disco_dati/_modelli_coronarie/'
rng = np.random.default_rng(0); fin = []
for c in (92, 93, 94, 95, 96, 97):
    x, *_ = prepara(nib.load(f'{D}{c}.img.nii.gz'))
    for _ in range(3):
        s = [rng.integers(0, max(1, x.shape[a] - 96 + 1)) for a in range(3)]
        f = np.zeros((96, 96, 96), np.float32); p = x[s[0]:s[0]+96, s[1]:s[1]+96, s[2]:s[2]+96]; f[:p.shape[0], :p.shape[1], :p.shape[2]] = p; fin.append(f[None, None])
class L(CalibrationDataReader):
    def __init__(s): s.it = iter([{'ct': f} for f in fin])
    def get_next(s): return next(s.it, None)
quant_pre_process(MD + 'coronarie_unet.onnx', MD + 'coronarie_pre.onnx', skip_symbolic_shape=True)
quantize_static(MD + 'coronarie_pre.onnx', MD + 'coronarie_int8.onnx', L(), quant_format=QuantFormat.QDQ, per_channel=True,
                activation_type=QuantType.QUInt8, weight_type=QuantType.QInt8, op_types_to_quantize=['Conv', 'ConvTranspose'],
                calibrate_method=CalibrationMethod.MinMax, extra_options={'ActivationSymmetric': False, 'WeightSymmetric': True})
print('int8', os.path.getsize(MD + 'coronarie_int8.onnx') / 1e6, 'MB', flush=True)
Q = ort.InferenceSession(MD + 'coronarie_int8.onnx', o, providers=['CPUExecutionProvider'])
for c in (91, 98, 99):
    img = nib.load(f'{D}{c}.img.nii.gz'); lab = nib.load(f'{D}{c}.label.nii.gz'); x, imr, lo, hi = prepara(img)
    L_ = resample_to_output(nib.as_closest_canonical(lab), (1, 1, 1), order=0).get_fdata()[lo[0]:hi[0], lo[1]:hi[1], lo[2]:hi[2]] > 0.5
    for nome, sess in (('fp32', S), ('int8', Q)):
        globals()['S'] = sess; pr, n = finestre(x); m = pr >= 0.5
        print(c, nome, 'Dice', round(2 * (m & L_).sum() / max(1, m.sum() + L_.sum()), 3), flush=True)
