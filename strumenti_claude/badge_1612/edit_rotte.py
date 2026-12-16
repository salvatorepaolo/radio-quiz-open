import pathlib
R = pathlib.Path('.')
def cambia(f, vecchio, nuovo, chiave):
    p = R / f; s = p.read_text()
    if chiave in s: return
    assert s.count(vecchio) == 1, (f, vecchio[:60]); p.write_text(s.replace(vecchio, nuovo))
for f in ['onprem/server.mjs', 'cloud/test/simulatore.mjs']:
    cambia(f, r"/^\/[sca]\/[^/]+$/", r"/^\/[scab]\/[^/]+$/", "[scab]")
    p = R / f; s = p.read_text()
    if 'programmaFisso' not in s:
        v = "percorsiFissi: () => { try { return JSON.parse(fs.readFileSync(path.join(WEB, 'percorsi.json'), 'utf8')); } catch { return []; } },"
        assert s.count(v) == 1, f
        s = s.replace(v, v + "\n  programmaFisso: () => { try { return JSON.parse(fs.readFileSync(path.join(WEB, 'programma.json'), 'utf8')); } catch { return null; } },")
        p.write_text(s)
blocco = """        // 11/12/2026: attestati condivisi (radio-quiz.it/a/<codice>): pagina di verifica con l'anteprima per i social
        '/a/*': {
          origin: origineApi,
          viewerProtocolPolicy: cloudfront.ViewerProtocolPolicy.REDIRECT_TO_HTTPS,
          allowedMethods: cloudfront.AllowedMethods.ALLOW_GET_HEAD,
          cachePolicy: cloudfront.CachePolicy.CACHING_DISABLED,
          originRequestPolicy: cloudfront.OriginRequestPolicy.ALL_VIEWER_EXCEPT_HOST_HEADER,
          functionAssociations: [risposta],
        },
"""
cambia('cloud/lib/stack.mjs', blocco, blocco + blocco.replace("11/12/2026: attestati condivisi (radio-quiz.it/a/<codice>)", "16/12/2026: badge condivisi (radio-quiz.it/b/<codice>)").replace("'/a/*'", "'/b/*'"), "'/b/*'")
print('ok')
