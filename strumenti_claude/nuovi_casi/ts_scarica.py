#!/usr/bin/env python3
"""Lacune del Programma (4/12/2026): cerca nel dataset TotalSegmentator v2.0.1 (Zenodo 10047292, CC BY 4.0, 1228 TC
di routine dell'Ospedale universitario di Basilea) i casi per gli argomenti senza casi.
Legge dallo zip remoto solo i file che servono (remotezip, richieste a intervalli), senza scaricare 24 GB.

  ts_scarica.py addome  → TC addome con «inflammation/other»: ct + maschere di reni, aorta, pancreas, intestino tenue,
                          colon, duodeno, colecisti; misure di screening in screening.csv
  ts_scarica.py angio   → angio-TC dell'encefalo «vascular»: ct; MIP assiali spessi 20 mm sul poligono di Willis (png)

Uscita: /Volumes/Caloggero/_tcia_grezzi/totalseg/<id>/, screening in totalseg/screening_<modo>.csv e totalseg/mip/.
Lo screening serve solo a scegliere cosa guardare: diagnosi e reperti vanno confermati a vista e poi dal medico revisore.
"""
import csv, io, os, sys
import numpy as np, nibabel as nib
from remotezip import RemoteZip
from scipy import ndimage

URL = 'https://zenodo.org/records/10047292/files/Totalsegmentator_dataset_v201.zip?download=1'
RAD = '/Volumes/Caloggero/_tcia_grezzi/totalseg'
META = '/tmp/ts_meta.csv'
MASCHERE = ['kidney_left', 'kidney_right', 'aorta', 'pancreas', 'small_bowel', 'colon', 'duodenum', 'gallbladder', 'urinary_bladder']


def candidati(modo):
    r = list(csv.DictReader(open(META, encoding='utf-8-sig'), delimiter=';'))
    if modo == 'addome':
        return [x for x in r if x['pathology'] in ('inflammation', 'other') and any(k in x['pathology_location'] for k in ('abdomen', 'pelvis')) and 'abdomen' in x['study_type']]
    return [x for x in r if x['pathology'] == 'vascular' and 'head' in x['pathology_location'] and 'angio' in x['study_type']]


def _salva(z, nome):
    dest = os.path.join(RAD, nome)
    if not os.path.exists(dest):
        os.makedirs(os.path.dirname(dest), exist_ok=True)
        with open(dest + '.tmp', 'wb') as f: f.write(z.read(nome))
        os.replace(dest + '.tmp', dest)
    return dest


def screening_addome(d, x):
    ct = nib.load(f'{d}/ct.nii.gz'); a = np.asanyarray(ct.dataobj).astype(np.int16); vox = np.prod(ct.header.get_zooms()[:3])
    m = lambda n: np.asanyarray(nib.load(f'{d}/segmentations/{n}.nii.gz').dataobj) > 0
    aorta = m('aorta'); hu_aorta = float(np.median(a[aorta])) if aorta.any() else np.nan
    rene = m('kidney_left') | m('kidney_right'); rene_d = ndimage.binary_dilation(rene, iterations=3)
    calcoli = (a > 350) & rene_d; lab, n = ndimage.label(calcoli)
    dimens = ndimage.sum(calcoli, lab, range(1, n + 1)) * vox if n else []
    tenue = m('small_bowel'); dist = ndimage.distance_transform_edt(tenue, sampling=ct.header.get_zooms()[:3]) if tenue.any() else np.zeros(1)
    panc = m('pancreas')
    return {'id': x['image_id'], 'eta': x['age'], 'sesso': x['gender'], 'esame': x['study_type'], 'patologia': x['pathology'], 'sede': x['pathology_location'],
            'hu_aorta': round(hu_aorta), 'contrasto': 'no' if hu_aorta < 80 else 'si',
            'calcoli_rene_n': int(sum(1 for v in dimens if v >= 5)), 'calcolo_max_mm3': round(max(dimens)) if len(dimens) else 0,
            'tenue_vol_ml': round(tenue.sum() * vox / 1000), 'tenue_diam_max_mm': round(2 * float(dist.max())),
            'pancreas_ml': round(panc.sum() * vox / 1000), 'pancreas_hu': round(float(np.median(a[panc]))) if panc.any() else 0}


def mip_angio(d, x):
    import imageio.v2 as iio
    ct = nib.load(f'{d}/ct.nii.gz'); ct = nib.as_closest_canonical(ct); a = np.asanyarray(ct.dataobj).astype(np.float32); z = ct.header.get_zooms()
    # poligono di Willis: la fetta assiale con più vasi contrastati (150-600 HU) nella metà superiore del volume
    vasi = ((a > 150) & (a < 600)).sum(axis=(0, 1)); cand = np.arange(a.shape[2] // 3, a.shape[2])
    k = int(cand[np.argmax(vasi[cand])]) if len(cand) else a.shape[2] // 2; s = max(1, int(round(10 / z[2])))
    mip = a[:, :, max(0, k - s):k + s].max(axis=2)
    img = np.clip((mip - 0) / 500, 0, 1) * 255
    img = np.rot90(img.astype(np.uint8))
    os.makedirs(f'{RAD}/mip', exist_ok=True); iio.imwrite(f'{RAD}/mip/{x["image_id"]}.png', img)
    return {'id': x['image_id'], 'eta': x['age'], 'sesso': x['gender'], 'esame': x['study_type'], 'fetta_willis': k, 'fette': a.shape[2], 'mm': '/'.join(f'{v:.2f}' for v in z)}


def main():
    modo = sys.argv[1]; lista = candidati(modo)
    if len(sys.argv) > 2: lista = [x for x in lista if x['image_id'] in sys.argv[2:]]
    out = f'{RAD}/screening_{modo}.csv'; os.makedirs(RAD, exist_ok=True)
    fatti = {r['id'] for r in csv.DictReader(open(out))} if os.path.exists(out) else set()
    with RemoteZip(URL) as z:
        nomi = set(i.filename for i in z.infolist())
        for x in lista:
            sid = x['image_id']
            if sid in fatti: continue
            base = sid
            try:
                _salva(z, f'{base}/ct.nii.gz')
                if modo == 'addome':
                    for n in MASCHERE:
                        if f'{base}/segmentations/{n}.nii.gz' in nomi: _salva(z, f'{base}/segmentations/{n}.nii.gz')
                    riga = screening_addome(f'{RAD}/{sid}', x)
                else:
                    riga = mip_angio(f'{RAD}/{sid}', x)
            except Exception as e:
                print('ERRORE', sid, e, flush=True); continue
            nuovo = not os.path.exists(out)
            with open(out, 'a', newline='') as f:
                w = csv.DictWriter(f, fieldnames=list(riga)); (w.writeheader() if nuovo else None); w.writerow(riga)
            print(riga, flush=True)
    print('FINE', modo, flush=True)


if __name__ == '__main__':
    main()
