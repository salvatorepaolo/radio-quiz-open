# edit_altri.py (11/12/2026): /a/<codice> (attestati condivisi) instradato come /s/ e /c/: CloudFront, server on premise,
# simulatore dei test; percorsi del sito letti dal disco dove c'è (on premise e simulatore). Uso: python edit_altri.py <tipo> <file>
import sys
tipo, p = sys.argv[1], sys.argv[2]; s = open(p, encoding='utf-8').read()
def rep(a, b):
    global s
    if b in s: return
    assert s.count(a) == 1, (p, a[:80]); s = s.replace(a, b)
if tipo in ('onprem', 'sim'):
    rep(r"/^\/[sc]\/[^/]+$/.test(u.pathname)", r"/^\/[sca]\/[^/]+$/.test(u.pathname)")
if tipo == 'onprem':
    rep("avvisiA: E.RISPONDI_A || '', google: null,",
        "avvisiA: E.RISPONDI_A || '', percorsiFissi: () => { try { return JSON.parse(fs.readFileSync(path.join(WEB, 'percorsi.json'), 'utf8')); } catch { return []; } }, google: null,")
if tipo == 'sim':
    rep("const cfg = { hashAdmin: impronta(CODICE_ADMIN), segreto: SEG, magazzino, sicuro: false, indirizzo: `http://localhost:${PORTA}`,",
        "const cfg = { hashAdmin: impronta(CODICE_ADMIN), segreto: SEG, magazzino, sicuro: false, indirizzo: `http://localhost:${PORTA}`,\n  percorsiFissi: () => { try { return JSON.parse(fs.readFileSync(path.join(WEB, 'percorsi.json'), 'utf8')); } catch { return []; } },")
if tipo == 'stack':
    rep("""        '/api/*': {
          origin: origineApi,""", """        // 11/12/2026: attestati condivisi (radio-quiz.it/a/<codice>): pagina di verifica con l'anteprima per i social
        '/a/*': {
          origin: origineApi,
          viewerProtocolPolicy: cloudfront.ViewerProtocolPolicy.REDIRECT_TO_HTTPS,
          allowedMethods: cloudfront.AllowedMethods.ALLOW_GET_HEAD,
          cachePolicy: cloudfront.CachePolicy.CACHING_DISABLED,
          originRequestPolicy: cloudfront.OriginRequestPolicy.ALL_VIEWER_EXCEPT_HOST_HEADER,
          functionAssociations: [risposta],
        },
        '/api/*': {
          origin: origineApi,""")
open(p, 'w', encoding='utf-8').write(s); print('ok', tipo)
