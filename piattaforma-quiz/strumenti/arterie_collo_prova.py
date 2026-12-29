"""Prove di arterie_collo_ia.py senza rete e senza immagini vere: python3 strumenti/arterie_collo_prova.py"""
import os, sys, unittest
import numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import arterie_collo_ia as A


class Finta:   # «rete» che dichiara arteria ciò che è sopra la media normalizzata + 2 deviazioni standard
    def run(self, _, d): return [(d["x"] > 2).astype(np.float32)]


class Prove(unittest.TestCase):
    def setUp(self):
        self.ct = np.full((260, 200, 200), 40, np.int16); self.sp = [0.8, 0.8, 1.0]
        self.ct[10:240, 96:104, 50:58] = 400

    def test_posizione(self):
        p, passo = A.calcola(self.ct, self.sp, Finta()); k, j, i = np.nonzero(p > 0.5)
        self.assertAlmostEqual(float(i.mean() * passo[0]), 53.5 * 0.8, delta=1); self.assertAlmostEqual(float(j.mean() * passo[1]), 99.5 * 0.8, delta=1)
        self.assertAlmostEqual(float(k.mean() * passo[2]), 124.5, delta=1.5)
        self.assertEqual(A.controlla(p, passo, self.ct, self.sp)[0], [])

    def test_occlusione_tiene_i_due_pezzi(self):
        p = np.zeros((100, 60, 60), np.float32); p[5:40, 20:26, 20:26] = 1; p[60:95, 20:26, 20:26] = 1; p[50, 50, 50] = 1
        q, pezzi = A.pulisci(p, [1.2, 1.2, 1.2]); self.assertEqual(len(pezzi), 2); self.assertEqual(q[50, 50, 50], 0); self.assertEqual(q[70, 22, 22], 1)

    def test_senza_contrasto_o_vuota(self):
        p, passo = A.calcola(self.ct, self.sp, Finta()); basso = np.where(self.ct > 300, 90, self.ct).astype(np.int16)
        self.assertTrue(A.controlla(p, passo, basso, self.sp)[0]); self.assertTrue(A.controlla(p * 0, passo, self.ct, self.sp)[0])

    def test_serie_piccola(self):
        p, passo = A.calcola(self.ct[:60], self.sp, Finta()); self.assertLess(p.shape[0], A.FINESTRA[1]); self.assertGreater((p > 0.5).sum(), 0)


if __name__ == "__main__":
    unittest.main()
