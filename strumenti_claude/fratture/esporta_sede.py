"""esporta_sede.py: rete della sede (sede.py) in ONNX con softmax, prova su test.json, soglia e ingressi di confronto per JS."""
import json, sys, numpy as np, torch, onnxruntime as ort
import sede as S
m = S.rete(); m.load_state_dict(torch.load(S.OUT + 'sede.pt', map_location='cpu')); m.eval()
r = torch.nn.Sequential(m, torch.nn.Softmax(1)).eval(); torch.onnx.export(r, torch.rand(2, 3, S.S, S.S), S.OUT + 'sede.onnx', input_names=['zone'], output_names=['p'], dynamic_axes={'zone': {0: 'n'}, 'p': {0: 'n'}}, opset_version=17, dynamo=False)
s = ort.InferenceSession(S.OUT + 'sede.onnx'); r.eval(); x = torch.rand(3, 3, S.S, S.S); print('onnx/torch', float(np.abs(s.run(None, {'zone': x.numpy()})[0] - r(x).detach().numpy()).max()))
T = .95; ris = {}
for parte in ('val', 'test'):
    v = [q for q in S.voci(parte) if q[2] != -2]; P = S.prova(m, v, 'cpu'); i = 0; c = dict(zone=0, proposte=0, giuste=0, radio=[0, 0], ulna=[0, 0], altro_proposte=0, altro=0)
    for q in v:
        p = P[i:i + len(q[1])]; i += len(q[1]); su = [(int(z.argmax()) if z.max() >= T and z.argmax() < 2 else None) for z in p]; c['zone'] += len(p)
        if q[2] == -1: vero = [0, 1] if p[0, 0] * p[1, 1] >= p[0, 1] * p[1, 0] else [1, 0]   # uno a testa: la combinazione più probabile
        else: vero = [q[2]] * len(p)
        for a, b in zip(su, vero):
            if b == 2: c['altro'] += 1; c['altro_proposte'] += a is not None
            if a is None: continue
            c['proposte'] += 1; c['giuste'] += a == b
            if q[2] in (0, 1): c[S.CL[q[2]]][1] += 1; c[S.CL[q[2]]][0] += a == b
    print(parte, json.dumps(c)); ris[parte] = c
json.dump({'versione': 'sede-v1', 'rete': 'MobileNetV3 small (torchvision, pesi ImageNet)', 'ingresso': S.S, 'classi': ['radio distale', 'ulna distale', ''], 'soglia': T, 'dati': 'GRAZPEDWRI-DX (CC BY 4.0), classificazione AO', 'test': ris['test']}, open(S.OUT + 'sede.json', 'w'), indent=1, ensure_ascii=False)
