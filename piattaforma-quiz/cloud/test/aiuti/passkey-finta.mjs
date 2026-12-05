// Autenticatore WebAuthn finto per i test (29/11/2026): chiavi vere di node:crypto, dati come quelli di un browser
import { generateKeyPairSync, createHash, sign, randomBytes } from 'node:crypto';
const sha = (b) => createHash('sha256').update(b).digest();
const b64 = (b) => Buffer.from(b).toString('base64url');
// autenticatore finto: ES256 (P-256), Ed25519 o RSA
export function autenticatore(tipo = 'ec', dominio = 'radio-quiz.it', origine = 'https://radio-quiz.it') {
  const kp = tipo === 'ec' ? generateKeyPairSync('ec', { namedCurve: 'P-256' }) : tipo === 'rsa' ? generateKeyPairSync('rsa', { modulusLength: 2048 }) : generateKeyPairSync('ed25519');
  const alg = tipo === 'ec' ? -7 : tipo === 'rsa' ? -257 : -8;
  const id = randomBytes(32); let n = 0;
  const datiAut = (flags, conCred, contatore) => {
    const c = Buffer.alloc(4); c.writeUInt32BE(contatore);
    const base = Buffer.concat([sha(dominio), Buffer.from([flags]), c]);
    if (!conCred) return base;
    const l = Buffer.alloc(2); l.writeUInt16BE(id.length);
    return Buffer.concat([base, Buffer.alloc(16), l, id, Buffer.from([0xa0])]);
  };
  const client = (type, challenge, origin = origine) => Buffer.from(JSON.stringify({ type, challenge, origin, crossOrigin: false }));
  return {
    id: b64(id), alg,
    crea: (sfida, o = {}) => ({ id: b64(id), alg, spki: b64(kp.publicKey.export({ type: 'spki', format: 'der' })), clientDataJSON: b64(client(o.tipo || 'webauthn.create', sfida, o.origin)), authenticatorData: b64(datiAut(o.flags ?? 0x45, true, 0)) }),
    firma: (sfida, o = {}) => {
      if (o.contatore === undefined) n += o.conta ? 1 : 0;
      const ad = datiAut(o.flags ?? 0x05, false, o.contatore ?? n), cd = client(o.tipo || 'webauthn.get', sfida, o.origin);
      const dati = Buffer.concat([ad, sha(cd)]);
      const s = alg === -8 ? sign(null, dati, kp.privateKey) : alg === -7 ? sign('sha256', dati, { key: kp.privateKey, dsaEncoding: 'der' }) : sign('sha256', dati, kp.privateKey);
      return { id: b64(id), clientDataJSON: b64(cd), authenticatorData: b64(ad), signature: b64(s) };
    },
  };
}

