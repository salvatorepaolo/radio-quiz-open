/* Quiz Radiologia on premise — accesso con Active Directory (LDAPS), 28/11/2026.
   L'utente scrive le sue credenziali di dominio (utente, DOMINIO\utente o utente@dominio): il server fa il bind su AD
   con quelle credenziali (mai salvate), legge nome, email e identificativo e decide il ruolo dai gruppi AD, anche
   annidati (regola LDAP_MATCHING_RULE_IN_CHAIN). Ruolo: gruppo autori → docente autore dei casi, gruppo docenti → docente,
   gruppo specializzandi → specializzando; in nessun gruppo → non abilitato. Nessuna password vuota (il bind «anonimo»
   di LDAP riuscirebbe senza credenziali). Variabili: vedi LEGGIMI.md (AD_*). */
import fs from 'node:fs';
import { Client } from 'ldapts';

// valore sicuro dentro un filtro LDAP (RFC 4515)
export const escapeFiltro = (v) => String(v).replace(/[\\*()\0]/g, (c) => '\\' + c.charCodeAt(0).toString(16).padStart(2, '0'));
const IN_CATENA = '1.2.840.113556.1.4.1941';
// valore sicuro dentro un DN (RFC 4514), per AD_BIND
export const escapeDN = (v) => String(v).replace(/[,+"\\<>;=]/g, (c) => '\\' + c).replace(/^[ #]/, (c) => '\\' + c).replace(/ $/, '\\ ');

export function creaAD(E = process.env) {
  if (!E.AD_URL) return null;
  const urls = E.AD_URL.split(/[\s,]+/).filter(Boolean);
  for (const u of urls) if (!/^ldaps:\/\//i.test(u) && E.AD_SENZA_TLS !== '1') throw new Error(`AD_URL deve usare ldaps:// (${u}); solo per prove AD_SENZA_TLS=1`);
  const base = E.AD_BASE_DN; if (!base) throw new Error('AD_BASE_DN mancante (es. DC=ospedale,DC=local)');
  const suffisso = String(E.AD_SUFFISSO_UPN || '').replace(/^@/, '');   // es. ospedale.local
  const gruppi = { autore: E.AD_GRUPPO_AUTORI || '', docente: E.AD_GRUPPO_DOCENTI || '', specializzando: E.AD_GRUPPO_SPECIALIZZANDI || '' };
  if (!Object.values(gruppi).some(Boolean)) throw new Error('Serve almeno un gruppo AD (AD_GRUPPO_SPECIALIZZANDI, AD_GRUPPO_DOCENTI, AD_GRUPPO_AUTORI)');
  const tls = { ...(E.AD_CA ? { ca: [fs.readFileSync(E.AD_CA)] } : {}), ...(E.AD_TLS_NON_VERIFICATO === '1' ? { rejectUnauthorized: false } : {}) };
  const timeout = Number(E.AD_TIMEOUT_MS || 8000);

  // «DOMINIO\mario.rossi», «mario.rossi@ospedale.local» o «mario.rossi»
  function nomi(utente) {
    const u = String(utente).trim();
    if (u.includes('@')) return { upn: u, sam: u.split('@')[0] };
    const sam = u.includes('\\') ? u.split('\\').pop() : u;
    return { upn: suffisso ? `${sam}@${suffisso}` : '', sam, netbios: u.includes('\\') ? u : '' };
  }
  async function conClient(fn) {
    let ultimo;
    for (const url of urls) {   // più controller di dominio: si prova il successivo se uno non risponde
      const c = new Client({ url, timeout, connectTimeout: timeout, tlsOptions: tls });
      try { return await fn(c); } catch (e) { if (e?.code === 49 || /InvalidCredentials/i.test(e?.name || '')) throw e; ultimo = e; } finally { await c.unbind().catch(() => {}); }
    }
    throw ultimo || new Error('nessun controller di dominio raggiungibile');
  }
  return {
    etichetta: E.AD_ETICHETTA || 'Account aziendale (dominio)',
    esempio: E.AD_ESEMPIO || (suffisso ? `nome.cognome@${suffisso}` : 'DOMINIO\\nome.cognome'),
    async verifica(utente, password) {
      if (!utente || typeof password !== 'string' || !password.length || password.length > 512) return null;
      const n = nomi(utente);
      if (!/^[\p{L}\p{N}._@\\-]{1,200}$/u.test(String(utente).trim())) return null;
      // AD accetta il bind con UPN o DOMINIO\utente; altri server LDAP (o le prove) vogliono un DN: AD_BIND = modello con {utente}
      const login = E.AD_BIND ? E.AD_BIND.replaceAll('{utente}', escapeDN(n.sam)) : n.upn || n.netbios || n.sam;
      try {
        return await conClient(async (c) => {
          await c.bind(login, password);
          const filtro = `(&(objectCategory=person)(objectClass=user)(|(sAMAccountName=${escapeFiltro(n.sam)})${n.upn ? `(userPrincipalName=${escapeFiltro(n.upn)})` : ''}))`;
          const { searchEntries: [voce] } = await c.search(base, { scope: 'sub', filter: filtro, sizeLimit: 2, attributes: ['userprincipalname', 'samaccountname', 'mail', 'displayname', 'givenname', 'sn', 'distinguishedname'] });
          if (!voce) return null;
          // nomi degli attributi senza distinzione di maiuscole (LDAP); primo valore se multiplo
          const L = {};
          for (const [k, v] of Object.entries(voce)) { const kk = k.toLowerCase(), vuoto = v == null || (Array.isArray(v) && !v.length) || v === ''; if (!vuoto || !(kk in L)) L[kk] = v; }
          const s = (k) => { const v = L[k.toLowerCase()]; return String((Array.isArray(v) ? v[0] : v) ?? ''); };
          const dn = s('distinguishedName') || s('dn');
          if (!dn) return null;
          // ruolo: il gruppo più alto di cui la persona fa parte (anche attraverso gruppi annidati)
          let ruolo = null;
          for (const r of ['autore', 'docente', 'specializzando']) {
            if (!gruppi[r]) continue;
            const { searchEntries } = await c.search(base, { scope: 'sub', sizeLimit: 1, attributes: ['dn'],
              filter: `(&(distinguishedName=${escapeFiltro(dn)})(memberOf:${IN_CATENA}:=${escapeFiltro(gruppi[r])}))` });
            if (searchEntries.length) { ruolo = r; break; }
          }
          const nome = s('displayName') || [s('givenName'), s('sn')].filter(Boolean).join(' ') || s('sAMAccountName');
          return { id: (s('userPrincipalName') || `${s('sAMAccountName') || n.sam}@${suffisso || 'ad'}`).toLowerCase(), nome, email: s('mail').toLowerCase(), ruolo };
        });
      } catch (e) {
        if (e?.code === 49 || /InvalidCredentials/i.test(e?.name || '')) return null;   // credenziali sbagliate, account disabilitato o scaduto
        throw e;
      }
    },
  };
}
