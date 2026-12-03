#!/usr/bin/env python3
"""Prova per il visualizzatore gratuito (28/11/2026): il modello «veloce 3 mm» di TotalSegmentator
(Dataset297, nnU-Net 3d_fullres, licenza Apache-2.0) esportato in ONNX, per misurare dimensione, tempi e memoria.

    ~/.radioquiz-ia/venv/bin/python esporta_ts3mm_onnx.py <uscita.onnx>
"""
import os, sys, json, time
import torch
from nnunetv2.inference.predict_from_raw_data import nnUNetPredictor

D = os.path.expanduser("~/.totalsegmentator/nnunet/results/Dataset297_TotalSegmentator_total_3mm_1559subj/"
                       "nnUNetTrainer_4000epochs_NoMirroring__nnUNetPlans__3d_fullres")
usc = sys.argv[1]
pr = nnUNetPredictor(tile_step_size=0.5, use_gaussian=True, use_mirroring=False, device=torch.device("cpu"), verbose=False)
pr.initialize_from_trained_model_folder(D, use_folds=(0,), checkpoint_name="checkpoint_final.pth")
net = pr.network.eval()
cfg = json.load(open(os.path.join(D, "plans.json")))["configurations"]["3d_fullres"]
ps = cfg["patch_size"]
x = torch.zeros(1, 1, *ps)
n_par = sum(p.numel() for p in net.parameters())
t = time.time()
print(f"parametri {n_par/1e6:.1f} M, patch {ps}", flush=True)


class ConArgmax(torch.nn.Module):
    """argmax dentro il modello: esce un volume di etichette (int64) invece di 118 canali float"""
    def __init__(self, n):
        super().__init__(); self.n = n
    def forward(self, x):
        y = self.n(x); y = y[0] if isinstance(y, (list, tuple)) else y
        return y   # logit: nel browser serve la media pesata sulle finestre sovrapposte, poi argmax


torch.onnx.export(ConArgmax(net), x, usc, input_names=["ct"], output_names=["logit"], opset_version=17, do_constant_folding=True, dynamo=False)
print(f"ONNX {os.path.getsize(usc)/1e6:.1f} MB → {usc}", flush=True)
