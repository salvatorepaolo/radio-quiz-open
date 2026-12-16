# patch.py (16/12/2026): accesso con Microsoft (account personali e di lavoro/scuola, Microsoft Entra ID, endpoint «common»)
# accanto a Google e LinkedIn. Richiesta dell'utente: «Microsoft: utile perché molti ospedali e università usano Microsoft 365».
import json, os, re
C = os.environ.get('CLOUD') or os.path.expanduser('~/mnt/Caloggero/piattaforma-quiz/cloud/')
def rep(f, old, new, n=1):
    p = C + f; s = open(p).read(); k = s.count(old)
    assert k == n, f'{f}: trovato {k} volte, attese {n}: {old[:80]}'
    open(p, 'w').write(s.replace(old, new))
MS_SVG = '<svg class="g-logo ms-logo" viewBox="0 0 23 23" width="18" height="18" aria-hidden="true"><path fill="#F25022" d="M1 1h10v10H1z"/><path fill="#7FBA00" d="M12 1h10v10H12z"/><path fill="#00A4EF" d="M1 12h10v10H1z"/><path fill="#FFB900" d="M12 12h10v10H12z"/></svg>'

# --- server: fornitore
rep('api/google.mjs', """    extra: {} },
};""", """    extra: {} },
  // 16/12/2026: Microsoft (account personali e di lavoro o scuola: Microsoft 365 di ospedali e università), endpoint «common».
  // L'emittente contiene il tenant dell'account (https://login.microsoftonline.com/<tid>/v2.0): si controlla con lo schema
  // e con la corrispondenza al campo tid. Microsoft non manda email_verified: vedi emailMicrosoftVerificata.
  microsoft: { nome: 'Microsoft', autorizza: 'https://login.microsoftonline.com/common/oauth2/v2.0/authorize', gettone: 'https://login.microsoftonline.com/common/oauth2/v2.0/token',
    emittenti: [], emittente: /^https:\\/\\/login\\.microsoftonline\\.com\\/([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})\\/v2\\.0$/,
    scope: 'openid email profile', pkce: true, nonce: true, extra: { prompt: 'select_account' } },
};
// tenant degli account Microsoft personali (Outlook, Hotmail, Live): l'email è quella dell'account, verificata da Microsoft
export const TENANT_PERSONALI = '9188040d-6c67-4c5b-b112-36a304b66dad';
// Microsoft non dichiara se l'email è verificata. Si accetta l'email di un account personale, oppure di un account di lavoro
// o scuola quando il tenant è proprietario verificato del dominio (affermazione facoltativa xms_edov, da attivare nella
// registrazione dell'app). Negli altri casi la piattaforma chiede di iscriversi con email e password.
export const emailMicrosoftVerificata = (c) => c?.tid === TENANT_PERSONALI || c?.xms_edov === true || c?.xms_edov === 1 || c?.xms_edov === '1' || c?.xms_edov === 'true';""")
rep('api/google.mjs', """  if (!F.emittenti.includes(c.iss)) return 'emittente';""",
"""  if (F.emittente) { const m = F.emittente.exec(String(c.iss || '')); if (!m || m[1] !== c.tid) return 'emittente'; }
  else if (!F.emittenti.includes(c.iss)) return 'emittente';""")
rep('api/google.mjs', """  if (c.email_verified !== true && c.email_verified !== 'true') return 'email';""",
"""  if (prov === 'microsoft' ? !emailMicrosoftVerificata(c) : (c.email_verified !== true && c.email_verified !== 'true')) return 'email';""")
rep('api/google.mjs', "   Quiz Radiologia — accesso con Google e LinkedIn (OpenID Connect).", "   Quiz Radiologia — accesso con Google, LinkedIn e Microsoft (OpenID Connect).")
# account Microsoft: l'email non collega da sola un account esistente (emailAutorevole vale solo per Google): già così

# --- server: configurazione
rep('api/lambda.mjs', "const { GOOGLE_ID, GOOGLE_SEGRETO, LINKEDIN_ID, LINKEDIN_SEGRETO } = process.env;",
    "const { GOOGLE_ID, GOOGLE_SEGRETO, LINKEDIN_ID, LINKEDIN_SEGRETO, MICROSOFT_ID, MICROSOFT_SEGRETO } = process.env;")
rep('api/lambda.mjs', "      linkedin: LINKEDIN_ID && LINKEDIN_SEGRETO ? { id: LINKEDIN_ID, segreto: LINKEDIN_SEGRETO } : null });",
    "      linkedin: LINKEDIN_ID && LINKEDIN_SEGRETO ? { id: LINKEDIN_ID, segreto: LINKEDIN_SEGRETO } : null,\n      microsoft: MICROSOFT_ID && MICROSOFT_SEGRETO ? { id: MICROSOFT_ID, segreto: MICROSOFT_SEGRETO } : null });")
rep('api/lambda.mjs', "'google', 'linkedin', 'sfide',", "'google', 'linkedin', 'microsoft', 'sfide',")
rep('api/logica.mjs', "...(cfg.linkedin?.id ? { linkedin: true } : {}),", "...(cfg.linkedin?.id ? { linkedin: true } : {}), ...(cfg.microsoft?.id ? { microsoft: true } : {}),")
rep('api/logica.mjs', "conLinkedin: !!a.linkedin,", "conLinkedin: !!a.linkedin, conMicrosoft: !!a.microsoft,")
rep('lib/stack.mjs', "        LINKEDIN_SEGRETO: props.linkedinSegreto || '',", "        LINKEDIN_SEGRETO: props.linkedinSegreto || '',\n        MICROSOFT_ID: props.microsoftId || '',\n        MICROSOFT_SEGRETO: props.microsoftSegreto || '',")
rep('bin/app.mjs', "  linkedinSegreto: process.env.LINKEDIN_SEGRETO || '',", "  linkedinSegreto: process.env.LINKEDIN_SEGRETO || '',\n  microsoftId: process.env.MICROSOFT_ID || '',   // 16/12/2026: accesso con Microsoft (registrazione dell'app in Microsoft Entra)\n  microsoftSegreto: process.env.MICROSOFT_SEGRETO || '',")
rep('pubblica.command', "if [ \"${MODO}\" = \"vetrina\" ]; then export GOOGLE_ID GOOGLE_SEGRETO LINKEDIN_ID LINKEDIN_SEGRETO; else unset GOOGLE_ID GOOGLE_SEGRETO LINKEDIN_ID LINKEDIN_SEGRETO; fi",
    "# accesso con Microsoft, solo nella vetrina (16/12/2026): MICROSOFT_ID e MICROSOFT_SEGRETO in .segreti (registrazione dell'app in Microsoft Entra)\nif [ \"${MODO}\" = \"vetrina\" ]; then export GOOGLE_ID GOOGLE_SEGRETO LINKEDIN_ID LINKEDIN_SEGRETO MICROSOFT_ID MICROSOFT_SEGRETO; else unset GOOGLE_ID GOOGLE_SEGRETO LINKEDIN_ID LINKEDIN_SEGRETO MICROSOFT_ID MICROSOFT_SEGRETO; fi")

# --- pagina
idx = open(C + 'web/index.html').read()
righe = idx.split('\n')
I = [i for i, r in enumerate(righe) if 'data-esterno="linkedin"' in r]; assert len(I) == 2, I
for i in I:   # i due pulsanti LinkedIn (accesso e iscrizione) → aggiungo Microsoft dopo
    r = righe[i]
    m = re.search(r'(<a class="btn btn-google solo-linkedin".*?<span>(.*?)</span></a>)', r); assert m
    testo = m.group(2).replace('LinkedIn', 'Microsoft')
    ms = f'<a class="btn btn-google solo-microsoft" href="/api/microsoft/inizia" data-esterno="microsoft" hidden>{MS_SVG}<span>{testo}</span></a>'
    righe[i] = r.replace(m.group(1), m.group(1) + '\n        ' + ms, 1)
idx = '\n'.join(righe)
m = re.search(r'<span data-logo="linkedin"([^>]*)>.*?</span>', idx); assert m
idx = idx.replace(m.group(0), m.group(0) + f'<span data-logo="microsoft"{m.group(1)}>{MS_SVG}</span>', 1)
r_li = re.search(r'    <p class="riga solo-linkedin" hidden>.*?</p>', idx).group(0)
idx = idx.replace(r_li, r_li + '\n' + f'    <p class="riga solo-microsoft" hidden>{MS_SVG}<span class="pr-esterno-stato" data-per="microsoft"></span> <a class="btn ghost" href="/api/microsoft/inizia?collega=1" data-collega="microsoft">Collega Microsoft</a></p>', 1)
for a, b in [('<h2>Accesso con Google e LinkedIn</h2>', '<h2>Accesso con Google, LinkedIn e Microsoft</h2>'),
             ('Collega il tuo account Google o LinkedIn per entrare', 'Collega il tuo account Google, LinkedIn o Microsoft per entrare')]:
    assert idx.count(a) == 1, a; idx = idx.replace(a, b)
open(C + 'web/index.html', 'w').write(idx)

# --- app.js
rep('web/app.js', "  qsAll('.solo-linkedin').forEach((e) => { e.hidden = !ISTANZA.linkedin; });\n  qsAll('.solo-esterni').forEach((e) => { e.hidden = !(ISTANZA.google || ISTANZA.linkedin); });",
    "  qsAll('.solo-linkedin').forEach((e) => { e.hidden = !ISTANZA.linkedin; });\n  qsAll('.solo-microsoft').forEach((e) => { e.hidden = !ISTANZA.microsoft; });   // 16/12/2026\n  qsAll('.solo-esterni').forEach((e) => { e.hidden = !(ISTANZA.google || ISTANZA.linkedin || ISTANZA.microsoft); });")
rep('web/app.js', "const NOMI_ESTERNI = { google: 'Google', linkedin: 'LinkedIn' };", "const NOMI_ESTERNI = { google: 'Google', linkedin: 'LinkedIn', microsoft: 'Microsoft' };")
rep('web/app.js', "  if ((tipo === 'google' || tipo === 'linkedin') && id) return esitoEsterno(tipo, id);", "  if ((tipo === 'google' || tipo === 'linkedin' || tipo === 'microsoft') && id) return esitoEsterno(tipo, id);")
rep('web/app.js', "  for (const [prov, con] of [['google', io.conGoogle], ['linkedin', io.conLinkedin]]) {", "  for (const [prov, con] of [['google', io.conGoogle], ['linkedin', io.conLinkedin], ['microsoft', io.conMicrosoft]]) {")

# --- traduzioni: ogni chiave con «LinkedIn» (senza Google) ha la gemella Microsoft
en = json.load(open(C + 'web/lingua/en.json')); nuove = 0
for k, v in list(en.items()):
    if 'LinkedIn' in k and 'Google' not in k and 'LinkedIn' in v and 'profilo' not in k.lower() and 'post' not in k.lower():
        k2, v2 = k.replace('LinkedIn', 'Microsoft'), v.replace('LinkedIn', 'Microsoft')
        if k2 not in en: en[k2] = v2; nuove += 1
en['Accesso con Google, LinkedIn e Microsoft'] = 'Sign in with Google, LinkedIn and Microsoft'
k = next(x for x in en if x.startswith('Collega il tuo account Google o LinkedIn per entrare'))
en[k.replace('Google o LinkedIn', 'Google, LinkedIn o Microsoft')] = en[k].replace('Google or LinkedIn', 'Google, LinkedIn or Microsoft')
json.dump(en, open(C + 'web/lingua/en.json', 'w'), ensure_ascii=False, separators=(',', ':'))
print('traduzioni Microsoft nuove:', nuove)

# --- aiuto (it ed en)
for f, cop in [('web/aiuto.json', [('«Continua con Google» o «Continua con LinkedIn»', '«Continua con Google», «Continua con LinkedIn» o «Continua con Microsoft»'),
                                  ('si collega Google o LinkedIn dal profilo («Accesso con Google e LinkedIn»)', 'si collega Google, LinkedIn o Microsoft dal profilo («Accesso con Google, LinkedIn e Microsoft»)'),
                                  ('password, accesso con Google e LinkedIn, passkey', 'password, accesso con Google, LinkedIn e Microsoft, passkey'),
                                  ('Accesso con Google o LinkedIn (facoltativo)', 'Accesso con Google, LinkedIn o Microsoft (facoltativo)'),
                                  ('codice di Google o LinkedIn', 'codice di Google, LinkedIn o Microsoft'),
                                  ('linkedin.com/legal/privacy-policy)', 'linkedin.com/legal/privacy-policy, privacy.microsoft.com)')]),
               ('web/lingua/en/aiuto.json', [('“Continue with Google” or “Continue with LinkedIn”', '“Continue with Google”, “Continue with LinkedIn” or “Continue with Microsoft”'),
                                  ('link Google or LinkedIn from your profile (“Sign in with Google and LinkedIn”)', 'link Google, LinkedIn or Microsoft from your profile (“Sign in with Google, LinkedIn and Microsoft”)'),
                                  ('password, Google and LinkedIn sign-in, passkeys', 'password, Google, LinkedIn and Microsoft sign-in, passkeys'),
                                  ('Google or LinkedIn sign-in (optional)', 'Google, LinkedIn or Microsoft sign-in (optional)')])]:
    s = open(C + f).read()
    for a, b in cop:
        n = s.count(a); assert n >= 1, (f, a); s = s.replace(a, b)
    open(C + f, 'w').write(s)
s = open(C + 'web/lingua/en/aiuto.json').read()
for a, b in [('code from Google or LinkedIn', 'code from Google, LinkedIn or Microsoft'), ('linkedin.com/legal/privacy-policy)', 'linkedin.com/legal/privacy-policy, privacy.microsoft.com)')]:
    print('en aiuto', a, s.count(a)); s = s.replace(a, b)
open(C + 'web/lingua/en/aiuto.json', 'w').write(s)
print('ok')
