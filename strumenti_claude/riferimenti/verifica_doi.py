# verifica_doi.py (7/12/2026): controlla su Crossref ogni DOI di biblioteca_casi.py (titolo, anno, primo autore)
import json,sys,re,urllib.request,difflib,os,concurrent.futures as cf
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from biblioteca_casi import L
def norm(s): return re.sub(r'[^a-z0-9 ]','',s.lower())
CACHE=os.path.join(os.path.dirname(os.path.abspath(__file__)),'crossref_cache.json')
C=json.load(open(CACHE)) if os.path.exists(CACHE) else {}
import time
def prova(k):
    t,cit,doi,url=L[k]
    if not doi: return k,'senza doi',''
    if doi in C: m=C[doi]
    else:
      time.sleep(1.2)
      try:
        r=urllib.request.urlopen(urllib.request.Request('https://api.crossref.org/works/'+urllib.parse.quote(doi),headers={'User-Agent':'radio-quiz/1.0 (mailto:info@radio-quiz.it)'}),timeout=20)
        m=json.load(r)['message']; m={k2:m.get(k2) for k2 in ('title','issued','author','container-title','volume','page')}; C[doi]=m
      except Exception as e: return k,'ERRORE '+str(e)[:60],''
    tit=(m.get('title') or [''])[0]; anno=(m.get('issued',{}).get('date-parts') or [[None]])[0][0]; au=(m.get('author') or [{}])[0].get('family','')
    # titolo della citazione: dopo «Autore, et al. » o «Autore. » fino al nome della rivista
    s=difflib.SequenceMatcher(None,norm(tit),norm(cit)).find_longest_match(0,len(norm(tit)),0,len(norm(cit)))
    quota=s.size/max(1,len(norm(tit)))
    ok_au=norm(au)[:5] in norm(cit) if au else True
    ok_anno=str(anno) in cit if anno else True
    stato='ok' if quota>0.6 and ok_au else 'CONTROLLA'
    return k,stato,f'{quota:.2f} anno={anno}{"" if ok_anno else " (anno diverso)"} autore={au} | {tit[:110]}'
import urllib.parse
with cf.ThreadPoolExecutor(1) as ex:
    for k,stato,info in ex.map(prova,list(L)):
        if stato!='ok' or 'anno diverso' in info: print(stato,k,info)
json.dump(C,open(CACHE,'w'))
print('fine',len(L))
