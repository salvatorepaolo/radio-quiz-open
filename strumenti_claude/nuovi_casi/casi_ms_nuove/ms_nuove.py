# ms_nuove.py (10/12/2026): lesioni nuove in FLAIR tra due controlli di MSValid (CC BY 4.0), per scegliere il caso
# «sostanza bianca e nuove lesioni». Metodo: registrazione rigida del controllo sul basale (SimpleITK, informazione
# mutua di Mattes, 3 livelli), allineamento delle intensità (istogrammi), lesioni = iperintensità > mediana + k·MAD nel
# cervello; nuove = presenti nel controllo, assenti nel basale allargato di 1 voxel, ≥ 20 mm³, con differenza netta.
# Riferimento del metodo: Moraal B et al., Radiology 2009;250:506-514 (sottrazione in RM nella SM).
# uso: python ms_nuove.py P1 T2 T3
import sys, json, numpy as np, SimpleITK as sitk
from scipy import ndimage as ndi
from PIL import Image, ImageDraw
SRC = '/Volumes/Caloggero/strumenti_claude/fonti_casi/msvalid/MSValid'; OUT = '/Volumes/Caloggero/strumenti_claude/nuovi_casi/casi_ms_nuove'
p, a, b = sys.argv[1:4]
fa = sitk.ReadImage(f'{SRC}/{p}/{a}/{p}_{a}_FLAIR.nii.gz', sitk.sitkFloat32); fb = sitk.ReadImage(f'{SRC}/{p}/{b}/{p}_{b}_FLAIR.nii.gz', sitk.sitkFloat32)
R = sitk.ImageRegistrationMethod(); R.SetMetricAsMattesMutualInformation(48); R.SetMetricSamplingStrategy(R.RANDOM); R.SetMetricSamplingPercentage(0.2, 1)
R.SetInterpolator(sitk.sitkLinear); R.SetOptimizerAsRegularStepGradientDescent(2.0, 1e-4, 300, relaxationFactor=0.6); R.SetOptimizerScalesFromPhysicalShift()
R.SetShrinkFactorsPerLevel([4, 2, 1]); R.SetSmoothingSigmasPerLevel([2, 1, 0])
T0 = sitk.CenteredTransformInitializer(fa, fb, sitk.Euler3DTransform(), sitk.CenteredTransformInitializerFilter.MOMENTS); R.SetInitialTransform(T0, inPlace=False)
T = R.Execute(fa, fb); print('registrazione: metrica', round(R.GetMetricValue(), 4), 'iterazioni', R.GetOptimizerIteration())
fbr = sitk.Resample(fb, fa, T, sitk.sitkLinear, 0.0)
A = sitk.GetArrayFromImage(fa); B = sitk.GetArrayFromImage(fbr)   # z, y, x
sp = fa.GetSpacing(); vox = sp[0] * sp[1] * sp[2]
def cervello(X):
    # erosione nel piano (le fette sono spesse): stacca il cervello da scalpo e grasso; componente più grande; poi
    # solo la parte centrale (sostanza bianca profonda e periventricolare), dove i bordi della registrazione pesano meno
    st = np.zeros((1, 3, 3), bool); st[0] = True
    m = X > np.percentile(X[X > 0], 50) * 0.5
    m = ndi.binary_erosion(m, structure=st, iterations=6); l, n = ndi.label(m)
    if n: m = l == (np.argmax(np.bincount(l.ravel())[1:]) + 1)
    m = ndi.binary_dilation(m, structure=st, iterations=3); m = np.stack([ndi.binary_fill_holes(z) for z in m])
    out = np.zeros_like(m)
    for k in range(int(m.shape[0] * 0.45), m.shape[0]):   # solo sopratentoriale (l'indice 0 è in basso)
        if m[k].sum() < 2000: continue
        zz = ndi.binary_erosion(m[k], iterations=14)   # via 14 pixel (circa 13 mm) di corteccia e bordo
        out[k] = zz
    return out
M = cervello(A) & cervello(B)
def norm(X): v = X[M]; med = np.median(v); mad = np.median(np.abs(v - med)) * 1.4826; return (X - med) / mad
An, Bn = norm(A), norm(B)
k = 3.5
LA = (An > k) & M; LB = (Bn > k) & M
LAd = ndi.binary_dilation(LA, iterations=1)
nuove = LB & ~LAd & ((Bn - An) > 2.5)
l, n = ndi.label(nuove); comp = []
for i in range(1, n + 1):
    q = l == i; v = q.sum() * vox
    if v < 20: continue
    if len(set(np.nonzero(q)[0])) > 5: continue   # più di 5 fette: è un bordo, non una lesione
    zz, yy, xx = np.nonzero(q); c = [int(np.mean(zz)), int(np.mean(yy)), int(np.mean(xx))]
    comp.append({'vol_mm3': round(float(v)), 'centro_zyx_basale': c, 'diff_media': round(float((Bn - An)[q].mean()), 1), 'fette': int(len(set(zz)))})
comp.sort(key=lambda x: -x['vol_mm3'])
print(p, a, b, 'lesioni basale', ndi.label(LA)[1], 'controllo', ndi.label(LB)[1], 'nuove ≥20 mm³', len(comp))
for x in comp[:12]: print(' ', x)
# ritagli 64×64 attorno alle prime 8: basale | controllo registrato | differenza
def png(X, v): return (np.clip(X / v, 0, 1) * 255).astype(np.uint8)
va, vb = np.percentile(A[M], 99.5), np.percentile(B[M], 99.5); righe = []
for x in comp[:8]:
    z, y, xx = x['centro_zyx_basale']; y0, x0 = max(0, y - 32), max(0, xx - 32)
    ca = png(A[z, y0:y0 + 64, x0:x0 + 64], va); cb = png(B[z, y0:y0 + 64, x0:x0 + 64], vb); cd = png(np.clip(Bn - An, 0, None)[z, y0:y0 + 64, x0:x0 + 64], 8)
    r = np.hstack([np.pad(c, ((0, 64 - c.shape[0]), (0, 64 - c.shape[1]))) for c in (ca, cb, cd)]); righe.append(r)
if righe:
    im = Image.fromarray(np.vstack(righe)).resize((3 * 160, 160 * len(righe)), Image.NEAREST); d = ImageDraw.Draw(im)
    for j, x in enumerate(comp[:8]): d.text((4, j * 160 + 2), f"{j+1}: {x['vol_mm3']} mm3 z{x['centro_zyx_basale'][0]}", fill=255)
    im.save(f'{OUT}/{p}_{a}_{b}_nuove.png')
# fette intere al livello delle prime 3, per vedere la sede
intere = []
for x in comp[:3]:
    z, y, xx = x['centro_zyx_basale']; ia = png(A[z], va); ib = png(B[z], vb)
    im = Image.fromarray(np.hstack([ia, ib])).convert('RGB'); d = ImageDraw.Draw(im)
    for o in (0, A.shape[2]): d.ellipse([o + xx - 9, y - 9, o + xx + 9, y + 9], outline=(255, 60, 60), width=1)
    intere.append(np.array(im))
if intere: Image.fromarray(np.vstack(intere)).save(f'{OUT}/{p}_{a}_{b}_sede.png')
json.dump({'p': p, 'a': a, 'b': b, 'trasformazione': list(T.GetParameters()) if hasattr(T, 'GetParameters') else None, 'nuove': comp}, open(f'{OUT}/{p}_{a}_{b}.json', 'w'), indent=1)

# 10/12: fette intere registrate (basale | controllo) ai livelli sopratentoriali, per la verifica a vista
zs = [k for k in range(A.shape[0]) if M[k].sum() > 500]
if zs:
    sel = zs[::max(1, len(zs) // 6)][:6]
    tav = [np.hstack([png(A[k], va), png(B[k], vb)]) for k in sel]
    im = Image.fromarray(np.vstack(tav)).convert('RGB'); d = ImageDraw.Draw(im)
    for j, k in enumerate(sel):
        d.text((4, j * A.shape[1] + 2), f'z{k}', fill=(255, 255, 0))
        for x in comp:
            if x['centro_zyx_basale'][0] == k:
                _, y, xx = x['centro_zyx_basale']; d.ellipse([A.shape[2] + xx - 8, j * A.shape[1] + y - 8, A.shape[2] + xx + 8, j * A.shape[1] + y + 8], outline=(255, 60, 60))
    im.save(f'{OUT}/{p}_{a}_{b}_tavola.png')
