# Estrae da un solo pezzo di un archivio zip diviso (l'ultimo, con la directory centrale) i file che stanno per
# intero in quel pezzo. Uso: estrai_segmento_zip.py archivio.zip [cartella] [--elenco]
import struct, sys, zlib, os
f = sys.argv[1]; dest = sys.argv[2] if len(sys.argv) > 2 and not sys.argv[2].startswith('--') else '.'
d = open(f, 'rb').read(); n = len(d)
e = d.rfind(b'PK\x05\x06'); assert e >= 0, 'fine della directory centrale non trovata'
disco, disco_cd, n_qui, n_tot, cd_size, cd_off = struct.unpack('<HHHHII', d[e + 4:e + 20])
if cd_off == 0xFFFFFFFF or n_tot == 0xFFFF or disco == 0xFFFF:
    l = d.rfind(b'PK\x06\x07', 0, e); disco_z64, z64_off, tot_dischi = struct.unpack('<IQI', d[l + 4:l + 20])
    z = d.rfind(b'PK\x06\x06', 0, l)
    (_, _, _, disco, disco_cd, n_qui, n_tot, cd_size, cd_off) = struct.unpack('<QHHIIQQQQ', d[z + 4:z + 56])
print('disco', disco, 'directory sul disco', disco_cd, 'voci', n_tot, 'dimensione directory', cd_size)
assert disco_cd == disco, 'la directory centrale non sta in questo pezzo'
p = cd_off; voci = []
for _ in range(n_tot):
    assert d[p:p + 4] == b'PK\x01\x02', p
    (_, _, _, metodo, _, _, crc, csz, usz, ln, le, lc, dsk, _, _, off) = struct.unpack('<HHHHHHIIIHHHHHII', d[p + 4:p + 46])
    nome = d[p + 46:p + 46 + ln].decode('utf8', 'replace'); ex = d[p + 46 + ln:p + 46 + ln + le]
    q = 0
    while q + 4 <= len(ex):
        tid, tl = struct.unpack('<HH', ex[q:q + 4]); body = ex[q + 4:q + 4 + tl]
        if tid == 1:
            k = 0
            if usz == 0xFFFFFFFF: usz = struct.unpack('<Q', body[k:k + 8])[0]; k += 8
            if csz == 0xFFFFFFFF: csz = struct.unpack('<Q', body[k:k + 8])[0]; k += 8
            if off == 0xFFFFFFFF: off = struct.unpack('<Q', body[k:k + 8])[0]; k += 8
            if dsk == 0xFFFF: dsk = struct.unpack('<I', body[k:k + 4])[0]
        q += 4 + tl
    voci.append((nome, metodo, crc, csz, usz, dsk, off)); p += 46 + ln + le + lc
qui = [v for v in voci if v[5] == disco]
print('voci che iniziano in questo pezzo:', len(qui))
for nome, metodo, crc, csz, usz, dsk, off in qui:
    ln, le = struct.unpack('<HH', d[off + 26:off + 30]); a = off + 30 + ln + le
    intero = a + csz <= n
    print(('ok ' if intero else 'NO ') + nome, csz, usz)
    if '--elenco' in sys.argv or not intero or nome.endswith('/'): continue
    raw = d[a:a + csz]; out = raw if metodo == 0 else zlib.decompress(raw, -15)
    assert zlib.crc32(out) & 0xFFFFFFFF == crc, 'CRC errato ' + nome
    dst = os.path.join(dest, nome); os.makedirs(os.path.dirname(dst) or '.', exist_ok=True); open(dst, 'wb').write(out)
