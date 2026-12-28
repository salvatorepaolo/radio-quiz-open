# imagecas_completo.py (27/12/2026): scarica i pezzi mancanti di ImageCAS (Kaggle, CC BY-NC 4.0, senza account), estrae i pazienti in nuovi/<gruppo>/ e
# cerca gli stent con cerca_stent.py. Riprende da dove era: pezzi fatti in completo.stato, risultati in stent.jsonl. Tiene le immagini, non i pezzi.
import struct, zlib, os, sys, json, subprocess, zipfile, shutil, glob, time
sys.path.insert(0, os.path.dirname(__file__)); from concurrent.futures import ProcessPoolExecutor; from cerca_stent import uno
G = '/Volumes/Disco_dati/_grezzi_imagecas/'; U = 'https://www.kaggle.com/api/v1/datasets/download/xiaoweixumedicalai/imagecas/'
STATO, RIS = G + 'completo.stato', G + 'stent.jsonl'; os.chdir(G)
def indice(R):
    d = open(f'{R}.change2zip', 'rb').read(); e = d.rfind(b'PK\x05\x06'); disco, dcd, nq, nt, cs, co = struct.unpack('<HHHHII', d[e+4:e+20])
    if co == 0xFFFFFFFF or nt == 0xFFFF or disco == 0xFFFF: z = d.rfind(b'PK\x06\x06', 0, d.rfind(b'PK\x06\x07', 0, e)); (_, _, _, disco, dcd, nq, nt, cs, co) = struct.unpack('<QHHIIQQQQ', d[z+4:z+56])
    p, V = co, []
    for _ in range(nt):
        (_, _, _, met, _, _, crc, csz, usz, ln, le, lc, dsk, _, _, off) = struct.unpack('<HHHHHHIIIHHHHHII', d[p+4:p+46]); V.append((d[p+46:p+46+ln].decode(), met, crc, csz, dsk, off)); p += 46 + ln + le + lc
    return V, disco
def scarica(R, k):
    f = f'{R}.z{k:02d}'; t0 = time.time()
    if not os.path.exists(f):
        subprocess.run(['curl', '-sSL', '--fail', '--retry', '8', '--retry-all-errors', '-o', 't.zip', U + f], check=True)
        if zipfile.is_zipfile('t.zip') and len(zipfile.ZipFile('t.zip').infolist()) == 1:   # Kaggle a volte lo impacchetta
            z = zipfile.ZipFile('t.zip'); shutil.copyfileobj(z.open(z.infolist()[0]), open(f, 'wb'), 1 << 24); os.remove('t.zip')
        else: shutil.move('t.zip', f)
    print(time.strftime('%H:%M'), 'scaricato', f, round(os.path.getsize(f) / 1e9, 2), 'GB', round(time.time() - t0), 's', flush=True); return f
def ha(n): return any(os.path.exists(x + n) for x in ('', 'nuovi/'))
def leggi(f, a, n):
    with open(f, 'rb') as h: h.seek(a); return h.read(n)
if __name__ == '__main__':
    fatti = set(open(STATO).read().split('\n')) if os.path.exists(STATO) else set(); visti = {json.loads(x)[0] for x in open(RIS)} if os.path.exists(RIS) else set()
    with ProcessPoolExecutor(5) as ex:
        def esamina(F):
            F = [f for f in F if os.path.exists(f.replace('.img.', '.label.')) and os.path.basename(f).split('.')[0] not in visti]
            with open(RIS, 'a') as h:
                for n, o in ex.map(uno, F): h.write(json.dumps([n, o]) + '\n'); h.flush(); visti.add(n)
        for R in ('1-200', '401-600', '801-1000', '201-400', '601-800'):
            V, ultimo = indice(R); os.makedirs('nuovi/' + R, exist_ok=True)
            for k in range(1, ultimo + 1):
                pezzo = f'{R} {k}'; serve = [v for v in V if v[4] == k - 1 and not v[0].endswith('/') and not ha(v[0])]
                if pezzo in fatti or not serve: print(pezzo, 'gia fatto', flush=True); continue
                f = scarica(R, k); lung = os.path.getsize(f); nuovi = []
                for nome, met, crc, csz, dsk, off in serve:
                    h = leggi(f, off, 30)
                    if h[:4] != b'PK\x03\x04': print('intestazione?', nome); continue
                    ln, le = struct.unpack('<HH', h[26:30]); a = off + 30 + ln + le; b = leggi(f, a, csz)
                    if len(b) < csz:   # continua nel pezzo dopo
                        g = scarica(R, k + 1) if k < ultimo else f'{R}.change2zip'; b += leggi(g, 0, csz - len(b))
                    b = b if met == 0 else zlib.decompress(b, -15)
                    if zlib.crc32(b) & 0xFFFFFFFF != crc: print('CRC errato', nome); continue
                    open('nuovi/' + nome, 'wb').write(b); nuovi.append('nuovi/' + nome)
                os.remove(f); open(STATO, 'a').write(pezzo + '\n')
                esamina(sorted(x for x in glob.glob(f'nuovi/{R}/*.img.nii.gz')))
                print(time.strftime('%H:%M'), pezzo, 'estratti', len(nuovi), 'esaminati in tutto', len(visti), flush=True)
        esamina(sorted(glob.glob('**/*.img.nii.gz', recursive=True)))
    print('FINE', len(visti), flush=True)
