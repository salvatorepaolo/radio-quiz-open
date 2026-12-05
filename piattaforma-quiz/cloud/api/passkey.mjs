/* ============================================================
   Quiz Radiologia — accesso con passkey (WebAuthn, 29/11/2026).
   Niente librerie: solo node:crypto. La pagina manda la chiave pubblica già in formato SPKI
   (AuthenticatorAttestationResponse.getPublicKey(), Chrome 85+, Safari 16+, Firefox 119+), quindi il server non legge CBOR.
   Attestazione «none»: la passkey si crea solo da un account già entrato, che è la garanzia di chi la registra.
   All'accesso si controllano: tipo, sfida e origine nel clientDataJSON, impronta del dominio (rpId) e presenza
   dell'utente nei dati dell'autenticatore, firma su authenticatorData || SHA-256(clientDataJSON), contatore.
   La sfida sta in un cookie firmato «qp» (Path=/api/passkey, 5 minuti), come lo stato di Google e LinkedIn.
   ============================================================ */
import { createHash, createPublicKey, verify, randomBytes, timingSafeEqual } from 'node:crypto';

export const ALGORITMI = { [-7]: 'ES256', [-8]: 'EdDSA', [-257]: 'RS256' };
const b64u = (s) => Buffer.from(String(s || ''), 'base64url');
const sha256 = (b) => createHash('sha256').update(b).digest();
const uguali = (a, b) => { const x = Buffer.from(String(a)), y = Buffer.from(String(b)); return x.length === y.length && timingSafeEqual(x, y); };
const ID_VALIDO = /^[A-Za-z0-9_-]{16,700}$/;

export const nuovaSfida = () => randomBytes(32).toString('base64url');

// dominio (rpId) e origine dal indirizzo del sito: https://radio-quiz.it → radio-quiz.it, https://radio-quiz.it
export function dominioDi(indirizzo) {
  const u = new URL(String(indirizzo || 'http://localhost'));
  return { rpId: u.hostname, origine: u.origin };
}

// clientDataJSON: tipo dell'operazione, sfida data dal server, origine del sito (mai da un altro sito o da un iframe)
export function controllaClient(clientDataB64, tipo, sfida, origine) {
  let c;
  try { c = JSON.parse(b64u(clientDataB64).toString('utf8')); } catch { return { motivo: 'dati del browser illeggibili' }; }
  if (!c || c.type !== tipo) return { motivo: 'operazione sbagliata' };
  if (!sfida || !uguali(c.challenge || '', sfida)) return { motivo: 'sfida non valida o scaduta' };
  if (c.origin !== origine) return { motivo: 'origine non ammessa' };
  if (c.crossOrigin === true) return { motivo: 'richiesta da un altro sito' };
  return { ok: true };
}

// authenticatorData: impronta del dominio (32 byte), indicatori (1), contatore (4), poi i dati della credenziale (solo alla creazione)
export function leggiDatiAutenticatore(b64) {
  const d = b64u(b64);
  if (d.length < 37) return null;
  const flags = d[32], r = { d, rpHash: d.subarray(0, 32), presente: !!(flags & 0x01), verificato: !!(flags & 0x04), credenziale: !!(flags & 0x40), contatore: d.readUInt32BE(33) };
  if (r.credenziale && d.length >= 55) {
    const n = d.readUInt16BE(53);
    if (d.length >= 55 + n) r.idCredenziale = d.subarray(55, 55 + n).toString('base64url');
  }
  return r;
}

// chiave pubblica SPKI coerente con l'algoritmo dichiarato (curva P-256 per ES256, RSA da 2048 bit, Ed25519)
export function chiaveDa(spkiB64, alg) {
  let k;
  try { k = createPublicKey({ key: b64u(spkiB64), format: 'der', type: 'spki' }); } catch { return null; }
  const t = k.asymmetricKeyType, det = k.asymmetricKeyDetails || {};
  if (alg === -7 && t === 'ec' && det.namedCurve === 'prime256v1') return k;
  if (alg === -257 && t === 'rsa' && (det.modulusLength || 0) >= 2048) return k;
  if (alg === -8 && t === 'ed25519') return k;
  return null;
}

// creazione: tutto quello che arriva dalla pagina dopo navigator.credentials.create()
export function verificaCreazione(x, { sfida, rpId, origine }) {
  const id = String(x?.id || '');
  if (!ID_VALIDO.test(id)) return { motivo: 'identificativo non valido' };
  const alg = Number(x?.alg);
  if (!ALGORITMI[alg]) return { motivo: 'algoritmo non ammesso' };
  const c = controllaClient(x.clientDataJSON, 'webauthn.create', sfida, origine); if (!c.ok) return c;
  const ad = leggiDatiAutenticatore(x.authenticatorData);
  if (!ad) return { motivo: 'dati dell\'autenticatore mancanti' };
  if (!ad.rpHash.equals(sha256(rpId))) return { motivo: 'dominio sbagliato' };
  if (!ad.presente) return { motivo: 'presenza dell\'utente non confermata' };
  if (!ad.credenziale || ad.idCredenziale !== id) return { motivo: 'credenziale non corrispondente' };
  const spki = String(x?.spki || '');
  if (spki.length > 1200 || !chiaveDa(spki, alg)) return { motivo: 'chiave pubblica non valida' };
  return { ok: true, id, alg, spki, contatore: ad.contatore };
}

// accesso: firma dell'autenticatore con la chiave salvata alla creazione
export function verificaAccesso(x, passkey, { sfida, rpId, origine }) {
  if (!passkey || String(x?.id || '') !== passkey.id) return { motivo: 'passkey sconosciuta' };
  const c = controllaClient(x.clientDataJSON, 'webauthn.get', sfida, origine); if (!c.ok) return c;
  const ad = leggiDatiAutenticatore(x.authenticatorData);
  if (!ad) return { motivo: 'dati dell\'autenticatore mancanti' };
  if (!ad.rpHash.equals(sha256(rpId))) return { motivo: 'dominio sbagliato' };
  if (!ad.presente) return { motivo: 'presenza dell\'utente non confermata' };
  const k = chiaveDa(passkey.spki, passkey.alg); if (!k) return { motivo: 'chiave salvata non valida' };
  const firma = b64u(x.signature); if (!firma.length || firma.length > 1024) return { motivo: 'firma mancante' };
  const dati = Buffer.concat([ad.d, sha256(b64u(x.clientDataJSON))]);
  let ok = false;
  try {
    ok = passkey.alg === -8 ? verify(null, dati, k, firma)
      : passkey.alg === -7 ? verify('sha256', dati, { key: k, dsaEncoding: 'der' }, firma)
        : verify('sha256', dati, k, firma);
  } catch { ok = false; }
  if (!ok) return { motivo: 'firma non valida' };
  // contatore: le passkey sincronizzate (iCloud, Google) danno 0; se l'autenticatore lo usa, deve sempre crescere (copia clonata)
  if (ad.contatore > 0 && (passkey.n || 0) > 0 && ad.contatore <= passkey.n) return { motivo: 'contatore non valido' };
  return { ok: true, contatore: ad.contatore, verificato: ad.verificato };
}
