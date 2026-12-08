# SynthSeg 1.0 (Apache 2.0) → ONNX: solo la U-Net (ingresso 1 mm normalizzato 0-1, uscita 33 probabilità)
import os, sys, numpy as np, importlib
os.environ['TF_USE_LEGACY_KERAS'] = '1'; os.environ['TF_CPP_MIN_LOG_LEVEL'] = '2'
np.int = int; np.float = float; np.bool = bool; np.object = object
import tf_keras; sys.modules['keras'] = tf_keras
for sub in ['layers', 'backend', 'models', 'initializers', 'activations', 'regularizers', 'callbacks', 'optimizers', 'losses', 'utils', 'constraints', 'engine']:
    try: sys.modules['keras.' + sub] = importlib.import_module('tf_keras.' + sub)
    except Exception: pass
sys.path.insert(0, '/Volumes/Caloggero/_modelli/SynthSeg')
import tensorflow as tf, tf2onnx
from ext.neuron import models as nrn_models
net = nrn_models.unet(input_shape=[None, None, None, 1], nb_labels=32, nb_levels=5, nb_conv_per_level=2, conv_size=3, nb_features=24, feat_mult=2, activation='elu', batch_norm=-1, name='unet')
net.load_weights('/Volumes/Caloggero/_modelli/SynthSeg/models/synthseg_1.0.h5', by_name=True)
print('parametri', net.count_params())
spec = (tf.TensorSpec((1, None, None, None, 1), tf.float32, name='immagine'),)
m, _ = tf2onnx.convert.from_keras(net, input_signature=spec, opset=17, output_path='/Volumes/Caloggero/_modelli/synthseg_1.0.onnx')
print('ok', os.path.getsize('/Volumes/Caloggero/_modelli/synthseg_1.0.onnx'))
