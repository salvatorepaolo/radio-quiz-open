// Active Directory finto per i test (ldapjs): utenti, gruppi annidati e le due ricerche che fa ad.mjs (utente per
// sAMAccountName/UPN; appartenenza a un gruppo con LDAP_MATCHING_RULE_IN_CHAIN). Bind con DN (AD_BIND), password in chiaro
// solo qui. Dati INVENTATI.
import ldap from 'ldapjs';
export const BASE = 'DC=ospedale,DC=test';
const G = (n) => `CN=${n},OU=Gruppi,${BASE}`;
export const GRUPPI = { specializzandi: G('Quiz-Specializzandi'), docenti: G('Quiz-Docenti'), autori: G('Quiz-Autori'), radiologia: G('Radiologia') };
// Radiologia è dentro Quiz-Docenti: chi sta in Radiologia è docente per annidamento
const DENTRO = { [GRUPPI.radiologia]: [GRUPPI.docenti] };
export const UTENTI = {
  'mario.rossi': { pw: 'Password-Mario-1', nome: 'Mario Rossi', mail: 'mario.rossi@ospedale.test', gruppi: [GRUPPI.specializzandi] },
  'anna.bianchi': { pw: 'Password-Anna-1', nome: 'Anna Bianchi', mail: 'anna.bianchi@ospedale.test', gruppi: [GRUPPI.radiologia] },
  'carlo.verdi': { pw: 'Password-Carlo-1', nome: 'Carlo Verdi', mail: 'carlo.verdi@ospedale.test', gruppi: [GRUPPI.autori, GRUPPI.specializzandi] },
  'luca.neri': { pw: 'Password-Luca-1', nome: 'Luca Neri', mail: 'luca.neri@ospedale.test', gruppi: [] },
};
const dnDi = (sam) => `CN=${sam},OU=Utenti,${BASE}`;
function tuttiIGruppi(dirette) {
  const out = new Set(dirette), coda = [...dirette];
  while (coda.length) for (const g of DENTRO[coda.pop()] || []) if (!out.has(g)) { out.add(g); coda.push(g); }
  return out;
}
const togliEscape = (v) => v.replace(/\\([0-9a-f]{2})/gi, (_, h) => String.fromCharCode(parseInt(h, 16)));
export function avviaADFinto() {
  const s = ldap.createServer(), registro = { bind: [], ricerche: [] };
  s.bind(`OU=Utenti,${BASE}`, (req, res, next) => {
    const dn = String(req.dn), sam = Object.keys(UTENTI).find((k) => dn.toLowerCase() === dnDi(k).toLowerCase());
    registro.bind.push(dn);
    if (!sam || req.credentials !== UTENTI[sam].pw) return next(new ldap.InvalidCredentialsError());
    res.end(); return next();
  });
  s.search(BASE, (req, res, next) => {
    const f = req.filter.toString(); registro.ricerche.push(f);
    const g = /memberOf:1\.2\.840\.113556\.1\.4\.1941:=([^)]*)\)/i.exec(f), d = /\(distinguishedname=([^)]*)\)/i.exec(f);
    if (g && d) {   // appartenenza (anche annidata)
      const dn = togliEscape(d[1]), gruppo = togliEscape(g[1]), sam = Object.keys(UTENTI).find((k) => dnDi(k).toLowerCase() === dn.toLowerCase());
      if (sam && [...tuttiIGruppi(UTENTI[sam].gruppi)].some((x) => x.toLowerCase() === gruppo.toLowerCase())) res.send({ dn, attributes: { cn: sam } });
      res.end(); return next();
    }
    const m = /\(samaccountname=([^)]*)\)/i.exec(f), sam = m && togliEscape(m[1]).toLowerCase();
    if (sam && UTENTI[sam]) { const u = UTENTI[sam];
      res.send({ dn: dnDi(sam), attributes: { samaccountname: sam, userprincipalname: `${sam}@ospedale.test`, mail: u.mail, displayname: u.nome, distinguishedname: dnDi(sam) } }); }   // ldapjs confronta i nomi in minuscolo
    res.end(); return next();
  });
  return new Promise((ok) => s.listen(0, '127.0.0.1', () => ok({ url: `ldap://127.0.0.1:${s.address().port}`, registro, chiudi: () => s.close() })));
}
export const ENV_AD = (url) => ({ AD_URL: url, AD_SENZA_TLS: '1', AD_BASE_DN: BASE, AD_SUFFISSO_UPN: 'ospedale.test', AD_BIND: 'CN={utente},OU=Utenti,DC=ospedale,DC=test',
  AD_GRUPPO_SPECIALIZZANDI: GRUPPI.specializzandi, AD_GRUPPO_DOCENTI: GRUPPI.docenti, AD_GRUPPO_AUTORI: GRUPPI.autori, AD_ETICHETTA: 'Account dell\'ospedale' });
