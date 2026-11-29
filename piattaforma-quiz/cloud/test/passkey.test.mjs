// Test delle passkey (WebAuthn) senza browser: un autenticatore finto fatto con node:crypto (29/11/2026)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { generateKeyPairSync, createHash, sign, randomBytes } from 'node:crypto';
import { verificaCreazione, verificaAccesso, dominioDi, nuovaSfida } from '../api/passkey.mjs';

const sha = (b) => createHash('sha256').update(b).digest();
const b64 = (b) => Buffer.from(b).toString('base64url');
const { rpId, origine } = dominioDi('https://radio-quiz.it');

// autenticatore finto: ES256 (P-256), Ed25519 o RSA
export function autenticatore(tipo = 'ec', dominio = rpId) {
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

for (const tipo of ['ec', 'ed25519', 'rsa']) {
  test(`creazione e accesso (${tipo})`, () => {
    const a = autenticatore(tipo), s1 = nuovaSfida();
    const r = verificaCreazione(a.crea(s1), { sfida: s1, rpId, origine });
    assert.equal(r.ok, true, r.motivo);
    const pk = { id: r.id, spki: r.spki, alg: r.alg, n: r.contatore };
    const s2 = nuovaSfida();
    assert.equal(verificaAccesso(a.firma(s2), pk, { sfida: s2, rpId, origine }).ok, true);
  });
}

test('creazione rifiutata: sfida, origine, dominio, tipo, presenza, id, chiave', () => {
  const a = autenticatore(), s = nuovaSfida(), opz = { sfida: s, rpId, origine };
  assert.match(verificaCreazione(a.crea(nuovaSfida()), opz).motivo, /sfida/);
  assert.match(verificaCreazione(a.crea(s, { origin: 'https://radio-quiz.it.esempio.com' }), opz).motivo, /origine/);
  assert.match(verificaCreazione(a.crea(s, { tipo: 'webauthn.get' }), opz).motivo, /operazione/);
  assert.match(verificaCreazione(a.crea(s, { flags: 0x44 }), opz).motivo, /presenza/);
  assert.match(verificaCreazione(autenticatore('ec', 'altro.it').crea(s), opz).motivo, /dominio/);
  assert.match(verificaCreazione({ ...a.crea(s), id: autenticatore().id }, opz).motivo, /credenziale/);
  assert.match(verificaCreazione({ ...a.crea(s), alg: -257 }, opz).motivo, /chiave/);
  assert.match(verificaCreazione({ ...a.crea(s), alg: -65535 }, opz).motivo, /algoritmo/);
  assert.match(verificaCreazione({ ...a.crea(s), spki: 'AAAA' }, opz).motivo, /chiave/);
});

test('accesso rifiutato: firma di un\'altra chiave, sfida vecchia, origine, dominio, contatore che torna indietro', () => {
  const a = autenticatore(), s1 = nuovaSfida(), r = verificaCreazione(a.crea(s1), { sfida: s1, rpId, origine });
  const pk = { id: r.id, spki: r.spki, alg: r.alg, n: 0 }, s = nuovaSfida(), opz = { sfida: s, rpId, origine };
  const altro = autenticatore();
  assert.match(verificaAccesso({ ...altro.firma(s), id: a.id }, pk, opz).motivo, /firma/);
  assert.match(verificaAccesso(a.firma(nuovaSfida()), pk, opz).motivo, /sfida/);
  assert.match(verificaAccesso(a.firma(s, { origin: 'https://evil.example' }), pk, opz).motivo, /origine/);
  assert.match(verificaAccesso(a.firma(s, { flags: 0x04 }), pk, opz).motivo, /presenza/);
  assert.match(verificaAccesso(a.firma(s, { tipo: 'webauthn.create' }), pk, opz).motivo, /operazione/);
  const x = a.firma(s); assert.match(verificaAccesso({ ...x, clientDataJSON: x.clientDataJSON.slice(0, -2) + 'AA' }, pk, opz).motivo, /./);
  // contatore: 5 poi 3 → rifiutato; 0 (passkey sincronizzate) sempre ammesso
  assert.equal(verificaAccesso(a.firma(s, { contatore: 5 }), { ...pk, n: 4 }, opz).ok, true);
  assert.match(verificaAccesso(a.firma(s, { contatore: 3 }), { ...pk, n: 5 }, opz).motivo, /contatore/);
  assert.equal(verificaAccesso(a.firma(s, { contatore: 0 }), { ...pk, n: 0 }, opz).ok, true);
  assert.match(verificaAccesso(a.firma(s), { ...pk, id: 'x'.repeat(20) }, opz).motivo, /sconosciuta/);
});
