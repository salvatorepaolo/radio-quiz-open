# isles_inventario.py (11/12/2026): inventario di ISLES 2018 (Zenodo 10.5281/zenodo.17736412, CC BY 4.0 / ODbL 1.0).
# Per ogni caso: strati, tempi, spaziatura, intervallo, volume del core (maschera OT dalla diffusione RM), paziente e slab.
# Uso: python isles_inventario.py <cartella TRAINING> <cases.jsonl> > inventario.tsv
import sys, os, glob, json, numpy as np, nibabel as nib
R, J = sys.argv[1], sys.argv[2]
info = {}
for l in open(J):
    d = json.loads(l); info[(d['split'], d['case_id'])] = d
def trova(c, mod):
    f = glob.glob(f'{c}/SMIR.Brain.XX.O.{mod}.*/*.nii') + glob.glob(f'{c}/SMIR.Brain.XX.O.{mod}.*/*.nii.gz'); return f[0] if f else None
print('caso\tpaziente\tslab\tmatrice\tstrati\ttempi\tpixel_mm\tstrato_mm\tdt_s\tcore_mL\tcore_strati\tHU_max_medio')
for c in sorted(glob.glob(f'{R}/case_*'), key=lambda p: int(p.split('_')[-1])):
    cid = os.path.basename(c); d = info.get(('train', cid)) or info.get(('TRAINING', cid)) or {}
    p = nib.load(trova(c, 'CT_4DPWI')); sh = p.shape; z = p.header.get_zooms()
    dt = z[3] if len(z) > 3 else float('nan')
    o = trova(c, 'OT'); core, cs = float('nan'), 0
    if o:
        m = np.asarray(nib.load(o).dataobj) > 0; core = m.sum() * z[0] * z[1] * z[2] / 1000; cs = int((m.reshape(-1, m.shape[-1]).sum(0) > 0).sum()) if m.ndim == 3 else 0
    print(f"{cid}\t{d.get('patient_id','')}\t{d.get('slab','')}\t{sh[0]}x{sh[1]}\t{sh[2]}\t{sh[3] if len(sh)>3 else 1}\t{z[0]:.3f}\t{z[2]:.1f}\t{dt:.2f}\t{core:.1f}\t{cs}\t-", flush=True)
