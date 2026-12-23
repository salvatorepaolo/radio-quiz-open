import pathlib
p = pathlib.Path('cloud/test/esegui.sh'); s = p.read_text()
if 'api-badge' not in s:
    v = '#   api-classifiche.test.mjs  classifiche per paese e università: consenso, minimo 3 persone, nessun nome\n'
    assert s.count(v) == 1; s = s.replace(v, v + '#   api-badge.test.mjs  badge da condividere /b/<codice>: calcolo dai risultati, solo badge ottenuti, codice manomesso\n')
    assert s.count('api-attestati.test.mjs api-classifiche.test.mjs') == 1; s = s.replace('api-attestati.test.mjs api-classifiche.test.mjs', 'api-attestati.test.mjs api-classifiche.test.mjs api-badge.test.mjs')
    p.write_text(s)
print('ok')
