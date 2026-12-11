# Perfusione TC con IA (6/12/2026): rete U-Net 2D che dalle 89 immagini nel tempo di uno strato (aumento di densità in HU)
# stima le mappe CBF, CBV, Delay (Tmax), MTT e TTP, imparando dalle mappe di riferimento di UniToBrain (Perlo et al. 2022,
# CC BY 4.0). Il tempo entra come canali (come in Gava et al., UniToBrain 2022). Pochi pesi, perché giri nel browser.
# Uso: python addestra.py <cartella npz> <uscita> [epoche]   (ambiente: VALIDA=MOL-002,MOL-003,..., RIPRENDI=<.pt>, LR)
import sys, os, glob, time, random, numpy as np, torch
from rete import Rete, NT, SCALA
D, O = sys.argv[1], sys.argv[2]; EP = int(sys.argv[3]) if len(sys.argv) > 3 else 40; os.makedirs(O, exist_ok=True)
dev = 'mps' if torch.backends.mps.is_available() else 'cpu'; torch.manual_seed(0); random.seed(0); np.random.seed(0)
VAL = set((os.environ.get('VALIDA') or 'MOL-002,MOL-003,MOL-004,MOL-005,MOL-059,MOL-141,MOL-142,MOL-163,MOL-164,MOL-165,MOL-175,MOL-190,MOL-207,MOL-260').split(','))
VIC = int(os.environ.get('VICINI', 0)); PROT = float(os.environ.get('PROTOCOLLO', 0))   # 7/12: strati vicini; probabilità di simulare un altro protocollo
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
                S.append((x, s, y[s], m[s], rit))
    return S
STR = strati(tr); SVA = strati(va); STR_RIT = [t for t in STR if len(t[4]) > 20]; print('strati', len(STR), len(SVA), 'con ritardo', len(STR_RIT), flush=True)
LATO = int(os.environ.get('LATO', 128))
def pila(x, s):   # strato s con i vicini (ai bordi si ripete l'ultimo): (NT·(2·VIC+1), 256, 256), viste mmap
    return [x[min(max(s + d, 0), x.shape[0] - 1)] for d in range(-VIC, VIC + 1)]
GRIGLIA = np.arange(NT) * 0.5
def protocollo(c, y):
    """7/12: simula un'acquisizione diversa da 89 immagini in 45 s (intervallo 0,8-3 s, durata 25-44 s, inizio ritardato
    fino a 3 s), poi la riporta sulla griglia di 0,5 s come fa il browser (perfusione-ia.js, ingresso: interpolazione lineare,
    ultimo valore ripetuto, base = media dei primi 3 tempi). c: lista di (NT, L, L). Il TTP si misura dall'inizio: si sposta."""
    dt = random.uniform(0.8, 3.0); t0 = random.uniform(0, 3.0); dur = random.uniform(25, 44.0 - t0)
    t = np.arange(t0, t0 + dur + 1e-6, dt); t = t[t <= 44.0]
    if len(t) < 8: return c, y
    j = np.minimum((t / 0.5).astype(int), NT - 2); f = (t / 0.5 - j)[:, None, None]
    tt = t - t[0]; k = np.minimum(np.searchsorted(tt, GRIGLIA, side='right') - 1, len(t) - 2); k = np.maximum(k, 0)
    g = np.clip((GRIGLIA - tt[k]) / (tt[k + 1] - tt[k]), 0, 1)[:, None, None]; fuori = GRIGLIA >= tt[-1]
    out = []
    for a in c:
        cam = a[j] * (1 - f) + a[j + 1] * f                       # immagini del protocollo simulato
        r = cam[k] * (1 - g) + cam[k + 1] * g; r[fuori] = cam[-1]
        r = r - r[:3].mean(0, keepdims=True); out.append(np.clip(r, -50, 400).astype(np.float32))
    y = y.copy(); y[4] = np.maximum(y[4] - t0 / SCALA[4], 0)
    return out, y
def lotto(n, L=None):
    L = L or LATO
    X = np.empty((n, NT * (2 * VIC + 1), L, L), np.float32); Y = np.empty((n, 5, L, L), np.float32); M = np.empty((n, 1, L, L), np.float32)
    for i in range(n):
        # metà dei ritagli centrati su zone con ritardo (le ischemie sono poche: senza questo la rete le «media» via)
        if random.random() < 0.5:
            x, s, y, m, rit = STR_RIT[random.randrange(len(STR_RIT))]; cy, cx = rit[random.randrange(len(rit))]
        else:
            x, s, y, m, rit = STR[random.randrange(len(STR))]; zz, xx = np.nonzero(m); c = random.randrange(len(zz)); cy, cx = zz[c], xx[c]
        y0 = int(np.clip(cy - L // 2 + random.randint(-32, 32), 0, 256 - L)); x0 = int(np.clip(cx - L // 2 + random.randint(-32, 32), 0, 256 - L))
        c = [np.asarray(v[:, y0:y0 + L, x0:x0 + L], np.float32) for v in pila(x, s)]
        b, k = y[:, y0:y0 + L, x0:x0 + L].astype(np.float32) / SCALA[:, None, None], m[y0:y0 + L, x0:x0 + L].astype(np.float32)
        if PROT and random.random() < PROT: c, b = protocollo(c, b)
        a = np.concatenate(c, 0)
        if random.random() < 0.5: a, b, k = a[:, :, ::-1], b[:, :, ::-1], k[:, ::-1]
        r = random.randrange(4); a, b, k = np.rot90(a, r, (1, 2)), np.rot90(b, r, (1, 2)), np.rot90(k, r)
        a = a * random.uniform(0.8, 1.25)   # contrasto diverso: le mappe di flusso relative cambiano poco
        if RUMORE: a = a + np.random.normal(0, random.uniform(0, RUMORE), a.shape).astype(np.float32)   # apparecchi e dosi diversi
        X[i], Y[i], M[i, 0] = a, b, k
    return torch.from_numpy(X).to(dev), torch.from_numpy(Y).to(dev), torch.from_numpy(M).to(dev)
PESO = float(os.environ.get('PESO_RITARDO', 4)); RUMORE = float(os.environ.get('RUMORE', 0))
DICE = float(os.environ.get('DICE', 0)); TAU_D, TAU_C = 0.3, 0.05   # 11/12 (modello 7): termine Dice morbido
def zone(p, y, m, morbide=True):
    """Zona ipoperfusa (delay ≥ 3 s) e core (rCBF ≤ 30% del tessuto sano, dentro l'ipoperfusa), come in valuta.py (Lin et al.
    2016). Tessuto sano = mediana del CBF dove il delay di riferimento è < 2 s, per ogni strato, staccata dal gradiente."""
    d, f = p[:, 2] * SCALA[2], p[:, 0] * SCALA[0]; k = m[:, 0] > 0
    sano = torch.stack([f[i][k[i] & (y[i, 2] * SCALA[2] < 2)].median() if (k[i] & (y[i, 2] * SCALA[2] < 2)).sum() > 50 else f[i][k[i]].median() for i in range(len(f))]).detach().clamp(min=5)[:, None, None]
    if not morbide: ipo = (d >= 3) & k; return ipo, ipo & (f <= 0.3 * sano)
    ipo = torch.sigmoid((d - 3) / TAU_D) * m[:, 0]; return ipo, ipo * torch.sigmoid((0.3 - f / sano) / TAU_C)
def perdita(p, y, m):   # L1 sull'encefalo, con più peso dove il ritardo di riferimento è ≥ 2 s; + Dice morbido (DICE=λ)
    w = m * (1 + PESO * (y[:, 2:3] * SCALA[2] >= 2).float())
    l = ((p - y).abs() * w).sum() / (w.sum() * 5 + 1)
    if DICE:
        ip, cp = zone(p, y, m); ir, cr = zone(y, y, m, False); ir, cr = ir.float(), cr.float()
        dz = lambda a, b: 1 - (2 * (a * b).sum() + 1) / (a.sum() + b.sum() + 1)   # sul lotto intero: niente strati vuoti
        l = l + DICE * (dz(ip, ir) + dz(cp, cr)) / 2
    return l
CAN = tuple(int(v) for v in os.environ.get('CANALI', '32,64,128,256').split(','))
GLOB = os.environ.get('GLOBALE') == '1'
net = Rete(CAN, GLOB, VIC).to(dev); print('pesi', sum(p.numel() for p in net.parameters()), flush=True)
opt = torch.optim.AdamW(net.parameters(), lr=float(os.environ.get('LR', 1e-3)), weight_decay=1e-4)
inizio = 0; migliore = 1e9; migliore_d = -1
if os.environ.get('RIPRENDI'):
    st = torch.load(os.environ['RIPRENDI'], map_location=dev); net.load_state_dict(st['rete']); inizio = st.get('epoca', 0); migliore = st.get('mae', 1e9); migliore_d = st.get('dice_max', -1); print('ripreso da', inizio, migliore, migliore_d)
elif os.environ.get('PARTI_DA'):   # 11/12: solo i pesi di un modello già addestrato (affinamento), epoche e LR da capo
    net.load_state_dict(torch.load(os.environ['PARTI_DA'], map_location=dev)['rete']); print('pesi da', os.environ['PARTI_DA'])
ITER = int(os.environ.get('ITER', 300)); BS = int(os.environ.get('BS', 8))
sched = torch.optim.lr_scheduler.CosineAnnealingLR(opt, EP * ITER, eta_min=2e-5)
for _ in range(inizio * ITER): sched.step()
@torch.no_grad()
def valida():
    net.eval(); err = np.zeros(5); n = 0; inter = np.zeros(2); som = np.zeros(2)
    for x, s, y, m, _ in SVA:
        pt = net(torch.from_numpy(np.concatenate([np.asarray(v, np.float32) for v in pila(x, s)], 0))[None].to(dev)); p = pt[0].cpu().numpy() * SCALA[:, None, None]
        k = m > 0; err += np.array([np.abs(p[c][k] - y[c].astype(np.float32)[k]).mean() for c in range(5)]); n += 1
        yt = torch.from_numpy(y.astype(np.float32) / SCALA[:, None, None])[None].to(dev); mt = torch.from_numpy(m.astype(np.float32))[None, None].to(dev)
        a, b = zone(pt, yt, mt, False), zone(yt, yt, mt, False)
        for j in range(2): inter[j] += (a[j] & b[j]).sum().item(); som[j] += a[j].sum().item() + b[j].sum().item()
    net.train(); return err / max(n, 1), 2 * inter / np.maximum(som, 1)   # Dice su tutti i voxel di validazione (ipo, core)
for ep in range(inizio, EP):
    t0 = time.time(); tot = 0
    for it in range(ITER):
        x, y, m = lotto(BS); p = net(x); l = perdita(p, y, m)
        opt.zero_grad(); l.backward(); opt.step(); sched.step(); tot += l.item()
    e, dz = valida(); mae = float((e / SCALA).mean()); dm = float(dz.mean())
    print(f'epoca {ep + 1}/{EP} perdita {tot / ITER:.4f} errore medio CBF {e[0]:.2f} CBV {e[1]:.3f} Delay {e[2]:.3f} MTT {e[3]:.3f} TTP {e[4]:.3f} (relativo {mae:.4f}) Dice ipo {dz[0]:.3f} core {dz[1]:.3f} {time.time() - t0:.0f} s', flush=True)
    st = {'rete': net.state_dict(), 'canali': CAN, 'globale': GLOB, 'vicini': VIC, 'protocollo': PROT, 'dice': DICE, 'epoca': ep + 1, 'mae': min(mae, migliore), 'dice_max': max(dm, migliore_d), 'errore': e.tolist(), 'dice_val': dz.tolist()}
    torch.save(st, f'{O}/ultimo.pt')
    if mae < migliore: migliore = mae; torch.save(st, f'{O}/migliore.pt'); print('  migliore (errore)', flush=True)
    if dm > migliore_d: migliore_d = dm; torch.save(st, f'{O}/migliore_dice.pt'); print('  migliore (Dice)', flush=True)
print('fine', migliore)
