"""sede.py (2/1/2027): piccola rete che propone l'osso di un riquadro di frattura nel polso (radio distale, ulna distale,
altro). Etichette dalla classificazione AO di GRAZPEDWRI-DX (CC BY 4.0): 23r = radio distale, 23u = ulna distale, 22 =
diafisi, 7x = carpo e mano. Immagini con un solo osso fratturato: etichetta certa. Immagini con radio e ulna e due
riquadri: uno a testa, senza sapere quale (perdita invariante allo scambio). Stessa divisione per paziente di prepara.py.
Ingresso 3×160×160: ritaglio attorno al riquadro (2,5 volte il lato), immagine intera, maschera del riquadro."""
import os, re, csv, json, sys, random, numpy as np, torch, torch.nn as nn, torch.nn.functional as F
from PIL import Image
import torchvision
D = '/Volumes/Disco_dati/_fratture/dati/'; OUT = '/Volumes/Disco_dati/_fratture/sede/'; S = 160
CL = ['radio', 'ulna', 'altro']
R = {x['filestem']: x for x in csv.DictReader(open('/Volumes/Caloggero/_tcia_grezzi/grazpedwri/dataset.csv', encoding='utf-8-sig'))}

def etichetta(ao):
    """insieme delle sedi dell'immagine: r, u (segmento 23), a (tutto il resto); None se l'osso non è scritto"""
    s = set()
    for c in [x.strip() for x in ao.split(';') if x.strip()]:
        if c.startswith('23r'): s.add('r')
        elif c.startswith('23u'): s.add('u')
        elif c.startswith('23-'): s |= {'r', 'u'}
        else: s.add('a')
    return s or None

def voci(parte):
    out = []
    for x in json.load(open(D + parte + '.json')):
        if x['fonte'] != 'grazpedwri' or not x['box']: continue
        r = R[os.path.basename(x['file'])[:-4]]; s = etichetta(r['ao_classification'])
        if s is None: continue
        if len(s) == 1:
            k = 'rua'.index(next(iter(s)))
            for b in x['box']: out.append((x['file'], [b], k, r['projection'], r['laterality']))
        elif s == {'r', 'u'} and len(x['box']) == 2: out.append((x['file'], x['box'], -1, r['projection'], r['laterality']))
        elif s == {'r', 'u'} and len(x['box']) == 1: out.append((x['file'], x['box'], -2, r['projection'], r['laterality']))
    return out

def ingresso(im, b):
    W, H = im.size; cx, cy = (b[0] + b[2]) / 2, (b[1] + b[3]) / 2; l = max(2.5 * max(b[2] - b[0], b[3] - b[1]), 0.2 * max(W, H)) / 2
    c = np.asarray(im.transform((S, S), Image.EXTENT, (cx - l, cy - l, cx + l, cy + l), Image.BILINEAR), np.float32)
    L = max(W, H); x0, y0 = (L - W) / 2, (L - H) / 2
    w = np.asarray(im.transform((S, S), Image.EXTENT, (-x0, -y0, L - x0, L - y0), Image.BILINEAR), np.float32)
    m = np.zeros((S, S), np.float32); f = S / L
    m[max(0, int((b[1] + y0) * f)):int((b[3] + y0) * f) + 1, max(0, int((b[0] + x0) * f)):int((b[2] + x0) * f) + 1] = 255
    return np.stack([c, w, m]) / 255

def carica(v, aug, rnd):
    im = Image.open(D + v[0]).convert('L'); im.thumbnail((640, 640), Image.BILINEAR)
    o = Image.open(D + v[0]).size; f = im.size[0] / o[0]; bb = [[z * f for z in b] for b in v[1]]
    if aug:
        if rnd.random() < .5: im = im.transpose(Image.FLIP_LEFT_RIGHT); bb = [[im.size[0] - b[2], b[1], im.size[0] - b[0], b[3]] for b in bb]
        if rnd.random() < .6:
            a = rnd.uniform(-20, 20); t = np.deg2rad(a); cx, cy = im.size[0] / 2, im.size[1] / 2; im = im.rotate(a, Image.BILINEAR); n = []
            for b in bb:
                p = [((x - cx) * np.cos(t) + (y - cy) * np.sin(t) + cx, -(x - cx) * np.sin(t) + (y - cy) * np.cos(t) + cy) for x in (b[0], b[2]) for y in (b[1], b[3])]
                mx, my = np.mean([q[0] for q in p]), np.mean([q[1] for q in p]); w, h = b[2] - b[0], b[3] - b[1]; n.append([mx - w / 2, my - h / 2, mx + w / 2, my + h / 2])
            bb = n
        g = rnd.uniform(.7, 1.4); im = im.point([int(255 * (i / 255) ** g) for i in range(256)])
        bb = [[b[0] + rnd.gauss(0, .08) * (b[2] - b[0]), b[1] + rnd.gauss(0, .08) * (b[3] - b[1]), b[2] + rnd.gauss(0, .08) * (b[2] - b[0]), b[3] + rnd.gauss(0, .08) * (b[3] - b[1])] for b in bb]
        bb = [[min(b[0], b[2] - 4), min(b[1], b[3] - 4), b[2], b[3]] for b in bb]
    return np.stack([ingresso(im, b) for b in bb])

class DS(torch.utils.data.Dataset):
    def __init__(s, v, aug): s.v, s.aug = v, aug
    def __len__(s): return len(s.v)
    def __getitem__(s, i): return carica(s.v[i], s.aug, random.Random(random.random() if s.aug else i)), s.v[i][2]
def coll(l): return torch.from_numpy(np.concatenate([a for a, _ in l])), [(len(a), k) for a, k in l]

def rete():
    m = torchvision.models.mobilenet_v3_small(weights='IMAGENET1K_V1'); m.classifier[3] = nn.Linear(1024, 3); return m
def perdita(z, info):
    lp = F.log_softmax(z, 1); i = 0; t = []
    peso = [1.0, 4.0, 4.0]
    for n, k in info:
        q = lp[i:i + n]; i += n
        if k >= 0: t.append(-peso[k] * q[:, k].mean())
        elif k == -1: t.append(-torch.logsumexp(torch.stack([q[0, 0] + q[1, 1], q[0, 1] + q[1, 0]]), 0))
    return torch.stack(t).mean()
def prova(m, v, dev):
    m.eval(); P = []
    with torch.no_grad():
        for x, info in torch.utils.data.DataLoader(DS(v, False), 32, collate_fn=coll, num_workers=0): P.append(F.softmax(m(x.to(dev)), 1).cpu().numpy())
    return np.concatenate(P)
def resoconto(P, v, soglie=(0, .8, .9, .95)):
    K = []; J = []; i = 0
    for j, x in enumerate(v):
        for _ in x[1]: K.append(x[2]); J.append(j)
    K = np.array(K); J = np.array(J); r = {}
    for t in soglie:
        d = {}
        for k in range(3):
            q = P[K == k]; dec = q.max(1) >= t; d[CL[k]] = dict(n=len(q), proposte=int(dec.sum()), giuste=int((q[dec].argmax(1) == k).sum()))
        due = [P[J == j] for j in range(len(v)) if v[j][2] == -1]
        d['coppie radio+ulna'] = dict(n=len(due), proposte=sum(bool((q.max(1) >= t).all()) for q in due), una_a_testa=sum(bool((q.max(1) >= t).all() and set(q.argmax(1)) == {0, 1}) for q in due))
        r[str(t)] = d
    return r

if __name__ == '__main__':
    torch.manual_seed(1); random.seed(1); dev = 'mps'; ep = int(sys.argv[1]) if len(sys.argv) > 1 else 8
    tr = [x for x in voci('train') if x[2] != -2]; va = [x for x in voci('val') if x[2] != -2]; te = [x for x in voci('test') if x[2] != -2]
    print(len(tr), len(va), len(te), flush=True); m = rete().to(dev); o = torch.optim.AdamW(m.parameters(), 6e-4, weight_decay=.02)
    passi = ep * (len(tr) // 32 + 1); sc = torch.optim.lr_scheduler.OneCycleLR(o, 6e-4, total_steps=passi); best = -1
    for e in range(ep):
        m.train(); tot = []
        for x, info in torch.utils.data.DataLoader(DS(tr, True), 32, shuffle=True, collate_fn=coll, num_workers=4):
            l = perdita(m(x.to(dev)), info); o.zero_grad(); l.backward(); o.step(); sc.step(); tot.append(l.item())
        r = resoconto(prova(m, va, dev), va)['0']; acc = np.mean([r[c]['giuste'] / max(1, r[c]['n']) for c in ('radio', 'ulna')]) + r['coppie radio+ulna']['una_a_testa'] / r['coppie radio+ulna']['n']
        print(e, round(float(np.mean(tot)), 3), round(float(acc), 4), json.dumps(r), flush=True)
        if acc > best: best = acc; torch.save(m.state_dict(), OUT + 'sede.pt')
    m.load_state_dict(torch.load(OUT + 'sede.pt')); P = prova(m, te, dev); res = resoconto(P, te); print('TEST', json.dumps(res, indent=1), flush=True)
    json.dump(res, open(OUT + 'test.json', 'w'), indent=1)
