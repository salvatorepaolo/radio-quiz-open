// webpush.mjs (5/12/2026): notifiche push «a sito chiuso» con il protocollo Web Push standard, senza librerie esterne.
//   · cifratura del messaggio: RFC 8291 (aes128gcm, RFC 8188) — il servizio push del browser non può leggerlo;
//   · firma del mittente: VAPID, RFC 8292 (JWT ES256 sulla chiave P-256 del sito).
// Le chiavi VAPID si generano una volta (nuoveChiavi) e stanno in .segreti (VAPID_PUBBLICA, VAPID_PRIVATA).
// Gli indirizzi di consegna si accettano solo dai servizi push dei browser (niente richieste verso altri server).
import { createECDH, createPrivateKey, createPublicKey, generateKeyPairSync, hkdfSync, createCipheriv, randomBytes, sign } from 'node:crypto';

const b64u = (b) => Buffer.from(b).toString('base64url');
const daB64u = (s) => Buffer.from(String(s || ''), 'base64url');

// servizi push dei browser: Chrome/Edge/Android (Google), Firefox (Mozilla), Safari e iPhone (Apple), Edge vecchio (Microsoft)
const SERVIZI = [/^fcm\.googleapis\.com$/, /^android\.googleapis\.com$/, /^updates\.push\.services\.mozilla\.com$/, /(^|\.)push\.services\.mozilla\.com$/,
  /(^|\.)push\.apple\.com$/, /(^|\.)notify\.windows\.com$/];
export function iscrizioneValida(x, extra = []) {
  try {
    const u = new URL(x?.endpoint);
    const host = u.hostname.toLowerCase();
    if (u.protocol !== 'https:' && !extra.some((r) => r.test(u.origin))) return false;
    if (u.protocol === 'https:' && !SERVIZI.some((r) => r.test(host)) && !extra.some((r) => r.test(u.origin))) return false;
    return daB64u(x?.keys?.p256dh).length === 65 && daB64u(x?.keys?.auth).length === 16 && String(x.endpoint).length <= 1000;
  } catch { return false; }
}

/** Coppia di chiavi VAPID: { pubblica (65 byte, base64url), privata (32 byte, base64url) }. */
export function nuoveChiavi() {
  const { privateKey, publicKey } = generateKeyPairSync('ec', { namedCurve: 'P-256' });
  const j = privateKey.export({ format: 'jwk' }), p = publicKey.export({ format: 'jwk' });
  return { pubblica: b64u(Buffer.concat([Buffer.from([4]), daB64u(p.x), daB64u(p.y)])), privata: j.d };
}
function chiavePrivata(pubblica, privata) {
  const pub = daB64u(pubblica);
  return createPrivateKey({ key: { kty: 'EC', crv: 'P-256', d: privata, x: b64u(pub.subarray(1, 33)), y: b64u(pub.subarray(33, 65)) }, format: 'jwk' });
}

/** Intestazione Authorization VAPID per l'indirizzo di consegna (valida 12 ore). */
export function vapid(endpoint, { pubblica, privata, contatto = 'mailto:info@radio-quiz.it' }, ora = Date.now()) {
  const aud = new URL(endpoint).origin;
  const testa = b64u(JSON.stringify({ typ: 'JWT', alg: 'ES256' })), corpo = b64u(JSON.stringify({ aud, exp: Math.floor(ora / 1000) + 12 * 3600, sub: contatto }));
  const firma = sign('sha256', Buffer.from(`${testa}.${corpo}`), { key: chiavePrivata(pubblica, privata), dsaEncoding: 'ieee-p1363' });
  return `vapid t=${testa}.${corpo}.${b64u(firma)}, k=${pubblica}`;
}

/** Cifra il messaggio per un'iscrizione (RFC 8291): restituisce il corpo da mandare con Content-Encoding: aes128gcm. */
export function cifra(testo, { p256dh, auth }, { sale = randomBytes(16), effimera = null } = {}) {
  const ua = daB64u(p256dh), segreto = daB64u(auth);
  const as = effimera || createECDH('prime256v1'); if (!effimera) as.generateKeys();
  const asPub = as.getPublicKey(), ecdh = as.computeSecret(ua);
  const ikm = Buffer.from(hkdfSync('sha256', ecdh, segreto, Buffer.concat([Buffer.from('WebPush: info\0'), ua, asPub]), 32));
  const cek = Buffer.from(hkdfSync('sha256', ikm, sale, Buffer.from('Content-Encoding: aes128gcm\0'), 16));
  const nonce = Buffer.from(hkdfSync('sha256', ikm, sale, Buffer.from('Content-Encoding: nonce\0'), 12));
  const c = createCipheriv('aes-128-gcm', cek, nonce);
  const cifrato = Buffer.concat([c.update(Buffer.concat([Buffer.from(testo, 'utf8'), Buffer.from([2])])), c.final(), c.getAuthTag()]);
  const rs = Buffer.alloc(4); rs.writeUInt32BE(4096);
  return Buffer.concat([sale, rs, Buffer.from([asPub.length]), asPub, cifrato]);
}

/** Manda un messaggio a un'iscrizione. Esito: 'ok', 'scaduta' (da togliere: 404/410) o 'errore'. */
export async function manda(iscrizione, messaggio, chiavi, { ttl = 86400, attesa = 10000 } = {}) {
  const corpo = cifra(typeof messaggio === 'string' ? messaggio : JSON.stringify(messaggio), iscrizione.keys);
  try {
    const r = await fetch(iscrizione.endpoint, { method: 'POST', signal: AbortSignal.timeout(attesa),
      headers: { Authorization: vapid(iscrizione.endpoint, chiavi), 'Content-Encoding': 'aes128gcm', 'Content-Type': 'application/octet-stream', TTL: String(ttl), Urgency: 'normal' }, body: corpo });
    if (r.status === 404 || r.status === 410) return 'scaduta';
    return r.ok ? 'ok' : 'errore';
  } catch { return 'errore'; }
}

/** Manda a molte iscrizioni, al più `insieme` alla volta. Restituisce { ok, scadute: [endpoint] }. */
export async function mandaTutti(lista, messaggio, chiavi, insieme = 10) {
  let ok = 0; const scadute = [], coda = [...lista];
  await Promise.all(Array.from({ length: Math.min(insieme, coda.length) }, async () => {
    while (coda.length) { const x = coda.shift(); const e = await manda(x, messaggio, chiavi); if (e === 'ok') ok++; else if (e === 'scaduta') scadute.push(x.endpoint); }
  }));
  return { ok, scadute };
}
