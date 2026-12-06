# addestra.py (5/12/2026): rete per l'età ossea con il metodo di Deeplasia (Rassmann et al., Pediatr Radiol 2024;54:82-95):
# EfficientNet (ImageNet) + sesso «gonfiato» in un vettore, regressione dell'età ossea in mesi con perdita L1. Riaddestrata da
# radio-quiz sul dataset RSNA Pediatric Bone Age (Halabi et al., Radiology 2019), che usa le età ossee di Greulich e Pyle.
# Differenze da Deeplasia: niente maschera della mano (deve girare nel browser), EfficientNet-B0 invece di B4, 512 px.
# Uso: python addestra.py <cartella di prepara.py> <uscita> [epoche]   (LAVORATORI, RIPRENDI=<.pt>, LR nell'ambiente)
# Copia di lavoro su Disco_dati/_eta_ossea (prima su Z Slim); l'originale è in strumenti_claude/eta_ossea.
import sys, os, csv, time, math, random, numpy as np, torch, torch.nn as nn, torchvision
from PIL import Image
D, O = sys.argv[1], sys.argv[2]; EP = int(sys.argv[3]) if len(sys.argv) > 3 else 30; os.makedirs(O, exist_ok=True)
dev = 'mps' if torch.backends.mps.is_available() else 'cpu'; torch.manual_seed(0); random.seed(0); L = 512
def leggi(p, cid, cm, csx):
    r = list(csv.DictReader(open(p, encoding='utf-8-sig')))
    return [(x[cid], float(x[cm]), 1.0 if str(x[csx]).strip().lower() in ('true', '1', 'm') else 0.0) for x in r if os.path.exists(f'{D}/img/{x[cid]}.png')]
tr = leggi(f'{D}/train.csv', 'id', 'boneage', 'male')
va = leggi(f'{D}/Validation Dataset.csv', 'Image ID', 'Bone Age (months)', 'male')
MU, SD = float(np.mean([m for _, m, _ in tr])), float(np.std([m for _, m, _ in tr]))
# 1000 immagini dell'addestramento per scegliere l'epoca migliore; il set di validazione RSNA resta solo per la verifica finale
random.Random(1).shuffle(tr); sel, tr = tr[:1000], tr[1000:]
if __name__ == '__main__': print('addestramento', len(tr), 'scelta', len(sel), 'verifica', len(va), dev, flush=True)
def carica(nome, aug):
    im = Image.open(f'{D}/img/{nome}.png')
    if aug:
        im = im.rotate(random.uniform(-20, 20), resample=Image.BILINEAR, expand=True)
        s = random.uniform(0.85, 1.15); im = im.resize((max(1, int(im.size[0] * s)), max(1, int(im.size[1] * s))), Image.BILINEAR)
        if random.random() < 0.5: im = im.transpose(Image.FLIP_LEFT_RIGHT)
    s = L / max(im.size); im = im.resize((max(1, round(im.size[0] * s)), max(1, round(im.size[1] * s))), Image.BILINEAR)
    a = np.zeros((L, L), np.float32); w, h = im.size; x0 = (L - w) // 2; y0 = (L - h) // 2
    if aug: x0 = random.randint(0, L - w); y0 = random.randint(0, L - h)
    a[y0:y0 + h, x0:x0 + w] = np.asarray(im, np.float32)
    if aug: a = a * random.uniform(0.8, 1.2) + random.uniform(-20, 20)
    m = a[a > 0]; a = (a - (m.mean() if m.size else 0)) / ((m.std() if m.size else 1) + 1e-6)   # z-score sui pixel della radiografia
    return a
class Rete(nn.Module):
    def __init__(s):
        super().__init__(); b = torchvision.models.efficientnet_b0(weights='IMAGENET1K_V1'); s.f = b.features; s.pool = nn.AdaptiveAvgPool2d(1)
        s.sesso = nn.Sequential(nn.Linear(1, 32), nn.ReLU())                      # «inflated» come in Deeplasia
        s.testa = nn.Sequential(nn.Dropout(0.2), nn.Linear(1280 + 32, 512), nn.ReLU(), nn.Dropout(0.2), nn.Linear(512, 1))
    def forward(s, x, sx):                                                       # x: [B,1,512,512] z-score; sx: [B,1] 1 = maschio
        z = s.pool(s.f(x.repeat(1, 3, 1, 1))).flatten(1)
        return s.testa(torch.cat([z, s.sesso(sx)], 1)).squeeze(1)              # età ossea normalizzata
class Insieme(torch.utils.data.Dataset):
    def __init__(s, dati, aug): s.d = dati; s.aug = aug
    def __len__(s): return len(s.d)
    def __getitem__(s, i):
        n, m, sx = s.d[i]; return torch.from_numpy(carica(n, s.aug))[None], torch.tensor([sx], dtype=torch.float32), torch.tensor((m - MU) / SD, dtype=torch.float32)
NW = int(os.environ.get('LAVORATORI', '4'))
def lotti(dati, aug):
    for x, sx, y in torch.utils.data.DataLoader(Insieme(dati, aug), batch_size=BS, shuffle=aug, num_workers=NW, persistent_workers=False):
        yield x.to(dev), sx.to(dev), y.to(dev)
BS = 16
if __name__ == '__main__':
    net = Rete().to(dev)
    if os.environ.get('RIPRENDI'):
        ck = torch.load(os.environ['RIPRENDI'], map_location='cpu'); net.load_state_dict(ck['stato']); print('ripreso da', os.environ['RIPRENDI'], 'epoca', ck['epoca'], 'errore', round(ck['mae'], 2), flush=True)
    LR = float(os.environ.get('LR', '1e-3'))
    opt = torch.optim.AdamW(net.parameters(), lr=LR, weight_decay=1e-4)
    passi = max(1, EP * math.ceil(len(tr) / BS)); sched = torch.optim.lr_scheduler.OneCycleLR(opt, max_lr=LR, total_steps=passi, pct_start=0.1)
    def valuta():
        net.eval(); err = []
        with torch.no_grad():
            for x, sx, y in lotti(sel, False):
                p = (net(x, sx) + net(torch.flip(x, [3]), sx)) / 2                # anche l'immagine specchiata
                err += (torch.abs(p - y) * SD).cpu().tolist()
        net.train(); return float(np.mean(err))
    best = 1e9
    for ep in range(EP):
        t0 = time.time(); tot = 0; n = 0
        for b_, (x, sx, y) in enumerate(lotti(tr, True)):
            l = torch.nn.functional.l1_loss(net(x, sx), y); opt.zero_grad(); l.backward(); opt.step(); sched.step(); tot += l.item() * len(y); n += len(y)
            if b_ % 100 == 99: print(f'  lotto {b_ + 1} · {n / (time.time() - t0):.1f} immagini/s · perdita {tot / n * SD:.1f} mesi', flush=True)
        mae = valuta(); print(f'epoca {ep + 1}/{EP} perdita {tot / n * SD:.2f} mesi · errore medio sulle 1000 di scelta {mae:.2f} mesi · {time.time() - t0:.0f} s', flush=True)
        if mae < best: best = mae; torch.save({'stato': net.state_dict(), 'mu': MU, 'sd': SD, 'mae': mae, 'epoca': ep + 1}, f'{O}/migliore.pt')
        torch.save({'stato': net.state_dict(), 'mu': MU, 'sd': SD, 'mae': mae, 'epoca': ep + 1}, f'{O}/ultimo.pt')   # per riprendere dopo un'interruzione
    print('FINE migliore', best)
