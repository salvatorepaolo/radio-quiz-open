# Perfusione TC con IA: la rete (U-Net 2D, tempo come canali). Usata da addestra.py ed esporta.py.
import numpy as np, torch, torch.nn as nn, torch.nn.functional as F
NT = 89
SCALA = np.array([50, 4, 5, 10, 10], np.float32)        # CBF, CBV, Delay, MTT, TTP → circa 0-2
def blocco(a, b): return nn.Sequential(nn.Conv2d(a, b, 3, padding=1), nn.GroupNorm(8, b), nn.SiLU(), nn.Conv2d(b, b, 3, padding=1), nn.GroupNorm(8, b), nn.SiLU())
class Rete(nn.Module):
    def __init__(s, c=(32, 64, 128, 256), globale=False, vicini=0):
        super().__init__()
        s.vicini = vicini   # 7/12: 2,5D, in ingresso anche gli strati vicini (vicini per lato) → NT·(2·vicini+1) canali
        # globale: al livello più profondo si aggiunge la media su tutta l'immagine (il ritardo si misura rispetto
        # all'arrivo del contrasto nelle arterie, che possono stare lontano dal pixel)
        s.globale = nn.Sequential(nn.Linear(c[-1], c[-1]), nn.SiLU(), nn.Linear(c[-1], c[-1])) if globale else None
        s.tempo = nn.Sequential(nn.Conv2d(NT * (2 * vicini + 1), 64, 1), nn.SiLU(), nn.Conv2d(64, c[0], 1), nn.SiLU())   # curva di ogni pixel → caratteristiche
        s.e = nn.ModuleList([blocco(c[0], c[0])] + [blocco(c[i - 1], c[i]) for i in range(1, len(c))])
        s.u = nn.ModuleList([nn.ConvTranspose2d(c[i], c[i - 1], 2, stride=2) for i in range(len(c) - 1, 0, -1)])
        s.d = nn.ModuleList([blocco(2 * c[i - 1], c[i - 1]) for i in range(len(c) - 1, 0, -1)])
        s.out = nn.Conv2d(c[0], 5, 1)
    def forward(s, x):
        h = s.tempo(x / 100.0); sk = []
        for i, b in enumerate(s.e):
            if i: h = F.max_pool2d(h, 2)
            h = b(h)
            if s.globale is not None and i == len(s.e) - 1: h = h + s.globale(h.mean((2, 3)))[:, :, None, None]
            sk.append(h)
        for u, b, k in zip(s.u, s.d, reversed(sk[:-1])): h = b(torch.cat([u(h), k], 1))
        return F.softplus(s.out(h))
