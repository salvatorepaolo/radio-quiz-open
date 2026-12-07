# Perfusione TC con IA (6/12/2026): rete U-Net 2D che dalle 89 immagini nel tempo di uno strato (aumento di densità in HU)
# stima le mappe CBF, CBV, Delay (Tmax), MTT e TTP, imparando dalle mappe di riferimento di UniToBrain (Perlo et al. 2022,
# CC BY 4.0). Il tempo entra come canali (come in Gava et al., UniToBrain 2022). Pochi pesi, perché giri nel browser.
# Uso: python addestra.py <cartella npz> <uscita> [epoche]   (ambiente: VALIDA=MOL-002,MOL-003,..., RIPRENDI=<.pt>, LR)
import sys, os, glob, time, random, numpy as np, torch
from rete import Rete, NT, SCALA
D, O = sys.argv[1], sys.argv[2]; EP = int(sys.argv[3]) if len(sys.argv) > 3 else 40; os.makedirs(O, exist_ok=True)
dev = 'mps' if torch.backends.mps.is_available() else 'cpu'; torch.manual_seed(0); random.seed(0); np.random.seed(0)
VAL = set((os.environ.get('VALIDA') or 'MOL-002,MOL-003,MOL-004,MOL-005,MOL-059,MOL-141,MOL-142,MOL-163,MOL-164,MOL-165,MOL-175,MOL-190,MOL-207,MOL-260').split(','))
def carica(p): return np.load(f'{p}/x.npy', mmap_mode='r'), np.load(f'{p}/y.npy'), np.load(f'{p}/m.npy')
file = sorted(d for d in glob.glob(f'{D}/MOL-*') if os.path.exists(f'{d}/m.npy'))
tr = [f for f in file if os.path.basename(f)[:7] not in VAL]; va = [f for f in file if os.path.basename(f)[:7] in VAL]
print('addestramento', len(tr), 'pazienti, validazione', len(va), dev, flush=True)
# immagini lette dal disco a richiesta (mmap), mappe e maschere in memoria
def strati(lista):
    S = []
    for f in lista:
        x, y, m = carica(f)
        for s in range(x.shape[0]):
            if m[s].sum() > 500:   # x[s] resta una vista mmap; rit: pixel con ritardo ≥ 2,5 s (zone ischemiche, rare)
                rit = np.argwhere((m[s] > 0) & (y[s][2].astype(np.float32) >= 2.5))
                S.append((x[s], y[s], m[s], rit))
    return S
STR = strati(tr); SVA = strati(va); STR_RIT = [t for t in STR if len(t[3]) > 20]; print('strati', len(STR), len(SVA), 'con ritardo', len(STR_RIT), flush=True)
LATO = int(os.environ.get('LATO', 128))
def lotto(n, L=None):
    L = L or LATO
    X = np.empty((n, NT, L, L), np.float32); Y = np.empty((n, 5, L, L), np.float32); M = np.empty((n, 1, L, L), np.float32)
    for i in range(n):
        # metà dei ritagli centrati su zone con ritardo (le ischemie sono poche: senza questo la rete le «media» via)
        if random.random() < 0.5:
            x, y, m, rit = STR_RIT[random.randrange(len(STR_RIT))]; cy, cx = rit[random.randrange(len(rit))]
        else:
            x, y, m, rit = STR[random.randrange(len(STR))]; zz, xx = np.nonzero(m); c = random.randrange(len(zz)); cy, cx = zz[c], xx[c]
        y0 = int(np.clip(cy - L // 2 + random.randint(-32, 32), 0, 256 - L)); x0 = int(np.clip(cx - L // 2 + random.randint(-32, 32), 0, 256 - L))
        a, b, k = np.asarray(x[:, y0:y0 + L, x0:x0 + L], np.float32), y[:, y0:y0 + L, x0:x0 + L].astype(np.float32) / SCALA[:, None, None], m[y0:y0 + L, x0:x0 + L].astype(np.float32)
        if random.random() < 0.5: a, b, k = a[:, :, ::-1], b[:, :, ::-1], k[:, ::-1]
        r = random.randrange(4); a, b, k = np.rot90(a, r, (1, 2)), np.rot90(b, r, (1, 2)), np.rot90(k, r)
        a = a * random.uniform(0.8, 1.25)   # contrasto diverso: le mappe di flusso relative cambiano poco
        if RUMORE: a = a + np.random.normal(0, random.uniform(0, RUMORE), a.shape).astype(np.float32)   # apparecchi e dosi diversi
        X[i], Y[i], M[i, 0] = a, b, k
    return torch.from_numpy(X).to(dev), torch.from_numpy(Y).to(dev), torch.from_numpy(M).to(dev)
PESO = float(os.environ.get('PESO_RITARDO', 4)); RUMORE = float(os.environ.get('RUMORE', 0))
def perdita(p, y, m):   # L1 sull'encefalo, con più peso dove il ritardo di riferimento è ≥ 2 s
    w = m * (1 + PESO * (y[:, 2:3] * SCALA[2] >= 2).float())
    return ((p - y).abs() * w).sum() / (w.sum() * 5 + 1)
CAN = tuple(int(v) for v in os.environ.get('CANALI', '32,64,128,256').split(','))
GLOB = os.environ.get('GLOBALE') == '1'
net = Rete(CAN, GLOB).to(dev); print('pesi', sum(p.numel() for p in net.parameters()), flush=True)
opt = torch.optim.AdamW(net.parameters(), lr=float(os.environ.get('LR', 1e-3)), weight_decay=1e-4)
inizio = 0; migliore = 1e9
if os.environ.get('RIPRENDI'):
    st = torch.load(os.environ['RIPRENDI'], map_location=dev); net.load_state_dict(st['rete']); inizio = st.get('epoca', 0); migliore = st.get('mae', 1e9); print('ripreso da', inizio, migliore)
ITER = int(os.environ.get('ITER', 300)); BS = int(os.environ.get('BS', 8))
sched = torch.optim.lr_scheduler.CosineAnnealingLR(opt, EP * ITER, eta_min=2e-5)
for _ in range(inizio * ITER): sched.step()
@torch.no_grad()
def valida():
    net.eval(); err = np.zeros(5); n = 0
    for x, y, m, _ in SVA:
        p = net(torch.from_numpy(x.astype(np.float32))[None].to(dev))[0].cpu().numpy() * SCALA[:, None, None]
        k = m > 0; err += np.array([np.abs(p[c][k] - y[c].astype(np.float32)[k]).mean() for c in range(5)]); n += 1
    net.train(); return err / max(n, 1)
for ep in range(inizio, EP):
    t0 = time.time(); tot = 0
    for it in range(ITER):
        x, y, m = lotto(BS); p = net(x); l = perdita(p, y, m)
        opt.zero_grad(); l.backward(); opt.step(); sched.step(); tot += l.item()
    e = valida(); mae = float((e / SCALA).mean())
    print(f'epoca {ep + 1}/{EP} perdita {tot / ITER:.4f} errore medio CBF {e[0]:.2f} CBV {e[1]:.3f} Delay {e[2]:.3f} MTT {e[3]:.3f} TTP {e[4]:.3f} (relativo {mae:.4f}) {time.time() - t0:.0f} s', flush=True)
    st = {'rete': net.state_dict(), 'canali': CAN, 'globale': GLOB, 'epoca': ep + 1, 'mae': min(mae, migliore), 'errore': e.tolist()}
    torch.save(st, f'{O}/ultimo.pt')
    if mae < migliore: migliore = mae; torch.save(st, f'{O}/migliore.pt'); print('  migliore', flush=True)
print('fine', migliore)
