# esporta.py (5/12/2026): dalla rete addestrata (addestra.py) al modello ONNX per il browser (onnxruntime-web), con la
# verifica sulle immagini di validazione RSNA: errore medio assoluto, quota entro 12 mesi, per sesso e fasce d'età.
# Uso: python esporta.py <cartella di prepara.py> <cartella di addestra.py> <file .onnx>
import sys, os, json, numpy as np, torch, onnxruntime as ort
sys.argv_ = sys.argv; D, M, OUT = sys.argv[1:4]
sys.argv = [sys.argv[0], D, M, '0']; os.environ['LAVORATORI'] = '0'                         # importa addestra.py senza addestrare (0 epoche)
import importlib.util; sp = importlib.util.spec_from_file_location('ad', __file__.replace('esporta.py', 'addestra.py')); ad = importlib.util.module_from_spec(sp)
import builtins; _p = builtins.print; builtins.print = lambda *a, **k: None; sp.loader.exec_module(ad); builtins.print = _p
ck = torch.load(f'{M}/migliore.pt', map_location='cpu'); net = ad.Rete(); net.load_state_dict(ck['stato']); net.eval()
class Mesi(torch.nn.Module):
    def __init__(s, n, mu, sd): super().__init__(); s.n = n; s.mu = mu; s.sd = sd
    def forward(s, x, sesso): return (s.n(x, sesso) + s.n(torch.flip(x, [3]), sesso)) / 2 * s.sd + s.mu
m = Mesi(net, ck['mu'], ck['sd']).eval()
torch.onnx.export(m, (torch.zeros(1, 1, 512, 512), torch.ones(1, 1)), OUT, input_names=['immagine', 'sesso'], output_names=['eta_ossea_mesi'], opset_version=17, dynamo=False)
s = ort.InferenceSession(OUT); err = []; rig = []
for n, mesi, sx in ad.va:
    x = ad.carica(n, False)[None, None].astype(np.float32)
    p = float(s.run(None, {'immagine': x, 'sesso': np.array([[sx]], np.float32)})[0].reshape(-1)[0]); err.append(abs(p - mesi)); rig.append((mesi, sx, p))
e = np.array(err); r = np.array(rig)
fasce = {f'{a}-{b} anni': [float(e[(r[:, 0] >= a * 12) & (r[:, 0] < b * 12)].mean()), int(((r[:, 0] >= a * 12) & (r[:, 0] < b * 12)).sum())] for a, b in ((0, 5), (5, 10), (10, 15), (15, 20))}
ris = {'immagini': len(e), 'errore_medio_mesi': round(float(e.mean()), 2), 'entro_12_mesi': round(float((e <= 12).mean()) * 100, 1),
       'maschi': round(float(e[r[:, 1] == 1].mean()), 2), 'femmine': round(float(e[r[:, 1] == 0].mean()), 2), 'fasce': fasce, 'epoca': ck['epoca'], 'errore_sulle_1000_di_scelta': round(ck['mae'], 2)}
json.dump(ris, open(OUT.replace('.onnx', '.json'), 'w'), ensure_ascii=False, indent=1); print(json.dumps(ris, ensure_ascii=False))
