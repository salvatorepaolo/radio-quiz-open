# Converte in ONNX la 3D U-Net per le coronarie (noahschuetz/coronary-segmentation, licenza MIT; MONAI UNet,
# 5 livelli 32-512, 2 unità residue, InstanceNorm) per l'esecuzione nel browser (onnxruntime-web).
# Ingresso 1×1×96×96×96 (TC a 1 mm isotropico, RAS, finestra −260…760 HU → 0…1), uscita 1×2×96×96×96 (logit).
import sys, torch, numpy as np
from monai.networks.nets import UNet
D = sys.argv[1] if len(sys.argv) > 1 else '/Volumes/Disco_dati/_modelli_coronarie'
m = UNet(spatial_dims=3, in_channels=1, out_channels=2, channels=(32, 64, 128, 256, 512), strides=(2, 2, 2, 2), num_res_units=2, norm='instance')
sd = torch.load(f'{D}/baseline_unet.pth', map_location='cpu', weights_only=True)
if isinstance(sd, dict) and 'state_dict' in sd: sd = sd['state_dict']
if isinstance(sd, dict) and 'model_state_dict' in sd: sd = sd['model_state_dict']
import re
# i pesi usano i nomi «sub0, sub1…» delle sottounità, la versione di MONAI installata «submodule.0…»
sd = {re.sub(r'\.sub(\d+)\.', r'.submodule.\1.', k[7:] if k.startswith('module.') else k): v for k, v in sd.items()}
print(m.load_state_dict(sd, strict=True))
m.eval()
x = torch.rand(1, 1, 96, 96, 96)
with torch.no_grad(): y = m(x)
torch.onnx.export(m, x, f'{D}/coronarie_unet.onnx', input_names=['ct'], output_names=['logit'], opset_version=17, dynamo=False)
import onnxruntime as ort
s = ort.InferenceSession(f'{D}/coronarie_unet.onnx', providers=['CPUExecutionProvider'])
z = s.run(None, {'ct': x.numpy()})[0]
print('parametri', sum(p.numel() for p in m.parameters()), 'differenza massima ONNX/torch', float(np.abs(z - y.numpy()).max()))
