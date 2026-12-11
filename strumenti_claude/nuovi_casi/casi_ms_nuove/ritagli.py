import sys, numpy as np, SimpleITK as sitk
from PIL import Image, ImageDraw
SRC = '/Volumes/Caloggero/strumenti_claude/fonti_casi/msvalid/MSValid'; p, a, b = sys.argv[1:4]; zs = [int(x) for x in sys.argv[4].split(',')]
fa = sitk.ReadImage(f'{SRC}/{p}/{a}/{p}_{a}_FLAIR.nii.gz', sitk.sitkFloat32); fb = sitk.ReadImage(f'{SRC}/{p}/{b}/{p}_{b}_FLAIR.nii.gz', sitk.sitkFloat32)
R = sitk.ImageRegistrationMethod(); R.SetMetricAsMattesMutualInformation(48); R.SetMetricSamplingStrategy(R.RANDOM); R.SetMetricSamplingPercentage(0.2, 1)
R.SetInterpolator(sitk.sitkLinear); R.SetOptimizerAsRegularStepGradientDescent(2.0, 1e-4, 300, relaxationFactor=0.6); R.SetOptimizerScalesFromPhysicalShift()
R.SetShrinkFactorsPerLevel([4, 2, 1]); R.SetSmoothingSigmasPerLevel([2, 1, 0])
R.SetInitialTransform(sitk.CenteredTransformInitializer(fa, fb, sitk.Euler3DTransform(), sitk.CenteredTransformInitializerFilter.MOMENTS), inPlace=False)
T = R.Execute(fa, fb); B = sitk.GetArrayFromImage(sitk.Resample(fb, fa, T, sitk.sitkLinear, 0.0)); A = sitk.GetArrayFromImage(fa)
va, vb = np.percentile(A[A > 0], 99.7), np.percentile(B[B > 0], 99.7)
png = lambda X, v: (np.clip(X / v, 0, 1) * 255).astype(np.uint8)
y0, y1, x0, x1 = 50, 210, 48, 208
righe = []
for k in zs: righe.append(np.hstack([png(A[k, y0:y1, x0:x1], va), np.full((y1 - y0, 4), 255, np.uint8), png(B[k, y0:y1, x0:x1], vb)]))
im = Image.fromarray(np.vstack(righe)); im = im.resize((im.width * 2, im.height * 2), Image.LANCZOS); d = ImageDraw.Draw(im)
for i, k in enumerate(zs): d.text((4, i * (y1 - y0) * 2 + 2), f'z{k} basale', fill=255); d.text(((x1 - x0 + 4) * 2 + 4, i * (y1 - y0) * 2 + 2), 'controllo', fill=255)
im.save(f'{p}_{a}_{b}_zoom_{zs[0]}.png'); print('ok', im.size)
