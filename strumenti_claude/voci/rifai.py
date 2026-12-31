import sys, json, os, shutil, subprocess
C, D, E, F = sys.argv[1:5]; k = open(F).read().strip(); T = 'tent' + os.environ['TENTATIVO']; py = sys.executable
subprocess.run([py, 'registra.py', C, T, '--solo', k], check=False); subprocess.run([py, 'controlla.py', C, T, T + '.json', F], check=False)
v = json.load(open(E)); n = json.load(open(T + '.json')); ok = lambda y: y['s'] >= .9 and 7 <= y['cps'] <= 24; voto = lambda y: y['s'] - (0 if 7 <= y['cps'] <= 24 else .3)
for x, y in n.items():
    if voto(y) > voto(v[x]): shutil.copy(f'{T}/{x}.mp3', f'{D}/{x}.mp3'); v[x] = y
json.dump(v, open(E, 'w'), ensure_ascii=False, indent=0); m = [x for x, y in v.items() if not ok(y)]; open(E + '.rifare', 'w').write(','.join(m)); print('ancora da rifare', len(m))
