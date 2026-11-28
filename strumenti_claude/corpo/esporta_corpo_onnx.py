#!/usr/bin/env python3
"""Atlante del corpo nel visualizzatore gratuito (28/11/2026): i modelli «veloce 6 mm» e «preciso 3 mm» di
TotalSegmentator (nnU-Net 3d_fullres, licenza Apache-2.0, compito «total») esportati in ONNX con l'argmax
dentro: l'uscita è direttamente l'etichetta (uint8) di ogni voxel della finestra.

    ~/.radioquiz-ia/venv/bin/python esporta_corpo_onnx.py 6mm|3mm <uscita.onnx>
"""
import os, sys, json
import torch
from nnunetv2.inference.predict_from_raw_data import nnUNetPredictor

NOMI = {"6mm": "Dataset298_TotalSegmentator_total_6mm_1559subj", "3mm": "Dataset297_TotalSegmentator_total_3mm_1559subj"}
qual, usc = sys.argv[1], sys.argv[2]
base = os.path.expanduser(f"~/.totalsegmentator/nnunet/results/{NOMI[qual]}")
D = os.path.join(base, os.listdir(base)[0]) if not os.path.exists(os.path.join(base, "plans.json")) else base
D = [os.path.join(base, x) for x in os.listdir(base) if x.startswith("nnUNetTrainer")][0]
pr = nnUNetPredictor(tile_step_size=0.5, use_gaussian=True, use_mirroring=False, device=torch.device("cpu"), verbose=False)
pr.initialize_from_trained_model_folder(D, use_folds=(0,), checkpoint_name="checkpoint_final.pth")
net = pr.network.eval()
plans = json.load(open(os.path.join(D, "plans.json"))); cfg = plans["configurations"]["3d_fullres"]
ps = cfg["patch_size"]


class ConArgmax(torch.nn.Module):
    def __init__(self, n):
        super().__init__(); self.n = n
    def forward(self, x):
        y = self.n(x); y = y[0] if isinstance(y, (list, tuple)) else y
        return torch.argmax(y, dim=1).to(torch.uint8)


x = torch.zeros(1, 1, *ps)
torch.onnx.export(ConArgmax(net), x, usc, input_names=["ct"], output_names=["etichette"], opset_version=17, do_constant_folding=True, dynamo=False)
info = {"modello": NOMI[qual], "patch": ps, "spacing": cfg["spacing"], "intensita": plans["foreground_intensity_properties_per_channel"]["0"],
        "etichette": {str(v): k for k, v in json.load(open(os.path.join(D, "dataset.json")))["labels"].items()}}
json.dump(info, open(usc.replace(".onnx", ".json"), "w"), ensure_ascii=False)
print(f"{qual}: patch {ps}, ONNX {os.path.getsize(usc)/1e6:.1f} MB → {usc}", flush=True)
