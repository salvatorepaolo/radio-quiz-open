# SynthSeg 1.0 con TensorFlow 2.16: le API vecchie (numpy, keras 2) che il codice originale usa

import os, sys, numpy as np, runpy, importlib
os.environ['TF_USE_LEGACY_KERAS'] = '1'
np.int = int; np.float = float; np.bool = bool; np.object = object
import tf_keras
sys.modules['keras'] = tf_keras
for sub in ['layers', 'backend', 'models', 'initializers', 'activations', 'regularizers', 'callbacks', 'optimizers', 'losses', 'utils', 'constraints', 'engine']:
    try: sys.modules['keras.' + sub] = importlib.import_module('tf_keras.' + sub)
    except Exception: pass
try:
    import tf_keras.src.engine.topology as top; sys.modules['keras.engine.topology'] = top
except Exception: pass
sys.argv = ['SynthSeg_predict.py'] + sys.argv[1:]
runpy.run_path('/Volumes/Caloggero/_modelli/SynthSeg/scripts/commands/SynthSeg_predict.py', run_name='__main__')
