# tutte le fette (basale | controllo registrato sul basale) di un paziente MSValid, in tavole da 10 coppie
import sys, numpy as np, SimpleITK as sitk
from PIL import Image, ImageDraw
SRC = '/Volumes/Caloggero/strumenti_claude/fonti_casi/msvalid/MSValid'; p, a, b = sys.argv[1:4]
fa = sitk.ReadImage(f'{SRC}/{p}/{a}/{p}_{a}_FLAIR.nii.gz', sitk.sitkFloat32); fb = sitk.ReadImage(f'{SRC}/{p}/{b}/{p}_{b}_FLAIR.nii.gz', sitk.sitkFloat32)
R = sitk.ImageRegistrationMethod(); R.SetMetricAsMattesMutualInformation(48); R.SetMetricSamplingStrategy(R.RANDOM); R.SetMetricSamplingPercentage(0.2, 1)
R.SetInterpolator(sitk.sitkLinear); R.SetOptimizerAsRegularStepGradientDescent(2.0, 1e-4, 300, relaxationFactor=0.6); R.SetOptimizerScalesFromPhysicalShift()
R.SetShrinkFactorsPerLevel([4, 2, 1]); R.SetSmoothingSigmasPerLevel([2, 1, 0])
R.SetInitialTransform(sitk.CenteredTransformInitializer(fa, fb, sitk.Euler3DTransform(), sitk.CenteredTransformInitializerFilter.MOMENTS), inPlace=False)
T = R.Execute(fa, fb); B = sitk.GetArrayFromImage(sitk.Resample(fb, fa, T, sitk.sitkLinear, 0.0)); A = sitk.GetArrayFromImage(fa)
va, vb = np.percentile(A[A > 0], 99.5), np.percentile(B[B > 0], 99.5)
png = lambda X, v: (np.clip(X / v, 0, 1) * 255).astype(np.uint8)
zs = list(range(int(A.shape[0] * 0.25), A.shape[0] - 1))
for t in range(0, len(zs), 10):
    gr = zs[t:t + 10]; righe = []
    for i in range(0, len(gr), 2):
        coppia = [np.hstack([png(A[k], va), png(B[k], vb)]) for k in gr[i:i + 2]]
        if len(coppia) == 1: coppia.append(np.zeros_like(coppia[0]))
        righe.append(np.hstack(coppia))
    im = Image.fromarray(np.vstack(righe)).resize((1024, 256 * len(righe) // 2)); d = ImageDraw.Draw(im)
    for i, k in enumerate(gr): d.text(((i % 2) * 512 + 3, (i // 2) * 128 + 2), f'z{k}', fill=255)
    im.save(f'{p}_{a}_{b}_tutte_{t // 10}.png'); print(f'{p}_{a}_{b}_tutte_{t // 10}.png', gr)
