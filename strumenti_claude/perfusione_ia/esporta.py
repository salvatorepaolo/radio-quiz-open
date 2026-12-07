# Perfusione TC con IA: esporta la rete addestrata in ONNX per il browser (onnxruntime-web) e scrive il file di metadati.
# Uso: python esporta.py <migliore.pt> <cartella di uscita, es. web/modelli-ia/perfusione-v1>
import sys, os, json, importlib.util, torch, numpy as np
pt, OUT = sys.argv[1], sys.argv[2]; os.makedirs(OUT, exist_ok=True)
os.environ.setdefault('SOLO_RETE', '1')
spec = importlib.util.spec_from_file_location('rete', os.path.join(os.path.dirname(__file__), 'rete.py')); R = importlib.util.module_from_spec(spec); spec.loader.exec_module(R)
st = torch.load(pt, map_location='cpu'); net = R.Rete(tuple(st.get('canali', (32, 64, 128, 256))), st.get('globale', False), st.get('vicini', 0)); net.load_state_dict(st['rete']); net.eval()
V = st.get('vicini', 0); x = torch.zeros(1, R.NT * (2 * V + 1), 256, 256)
torch.onnx.export(net, x, f'{OUT}/perfusione.onnx', input_names=['curve'], output_names=['mappe'], opset_version=17,
                  dynamic_axes={'curve': {0: 'n', 2: 'h', 3: 'w'}, 'mappe': {0: 'n', 2: 'h', 3: 'w'}}, dynamo=False)
json.dump({'versione': 1, 'tempi': R.NT, 'vicini': V, 'dt_s': 0.5, 'lato': 256, 'scala': R.SCALA.tolist(), 'mappe': ['cbf', 'cbv', 'tmax', 'mtt', 'ttp'],
           'unita': ['mL/100 g/min', 'mL/100 g', 's', 's', 's'], 'epoca': st.get('epoca'), 'errore_validazione': st.get('errore'),
           'dati': 'UniToBrain (Perlo et al. 2022), CC BY 4.0, doi:10.5281/zenodo.5109415'}, open(f'{OUT}/perfusione.json', 'w'), indent=1)
print('esportato', os.path.getsize(f'{OUT}/perfusione.onnx') // 1024, 'kB', st.get('epoca'), st.get('errore'))
