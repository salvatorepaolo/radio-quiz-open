# immagini_255.py: Ar-PlaqSegm1 n. 181 (Mendeley Data 10.17632/8srkpz52dy.2, CC BY 4.0) -> DICOM US del caso 255
import sys, numpy as np; sys.path.insert(0, '/Volumes/Caloggero/strumenti_claude/nuovi_casi/referti_1216'); from img2dcm import crea_caso
from PIL import Image
a = np.array(Image.open('/Volumes/Caloggero/_tcia_grezzi/referti_1216/arplaq/181.png').convert('L'))
crea_caso('caso-tcia-255', [{'descr_studio': 'Ecografia dei tronchi sovraortici', 'serie': [{'nome': 'Carotide_B', 'descr': 'Carotide, scansione longitudinale in B-mode', 'frames': [a]}]}],
  modalita='US', parte='NECK', commento='Immagine Ar-PlaqSegm1 n. 181 (Mendeley Data, DOI 10.17632/8srkpz52dy.2, CC BY 4.0), PNG 800x800 preelaborato dalla collezione, convertito in DICOM: non e un DICOM originale; nessuna calibrazione in mm.')
print('ok', a.shape, a.dtype)
