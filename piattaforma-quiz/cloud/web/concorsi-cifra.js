// Buste dei candidati dei concorsi (14/12/2026): i dati anagrafici si cifrano nel browser con la chiave pubblica del
// concorso, il server conserva solo la busta. ECDH P-256 con una chiave effimera per busta, HKDF-SHA256 (info
// «radio-quiz-concorso-v1», sale vuoto) e AES-256-GCM (IV di 12 byte, etichetta in coda). Il server apre le buste
// (api/concorsi.mjs, apriBusta) solo con la chiave privata «d» (43 caratteri), dopo la chiusura della correzione.
// Nessuna dipendenza: WebCrypto del browser (o di Node, per i test).
const C = globalThis.crypto, S = C.subtle;
const b64u = (b) => { let s = ''; for (const x of new Uint8Array(b)) s += String.fromCharCode(x); return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); };
const da64u = (s) => Uint8Array.from(atob(String(s).replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((String(s).length + 3) % 4)), (c) => c.charCodeAt(0));
export const INFO = 'radio-quiz-concorso-v1';
// nuova coppia di chiavi del concorso: { pubblica: { x, y } (va al server), privata: d (chiave di apertura, al presidente) }
export async function generaChiavi() {
  const k = await S.generateKey({ name: 'ECDH', namedCurve: 'P-256' }, true, ['deriveBits']);
  const j = await S.exportKey('jwk', k.privateKey);
  return { pubblica: { x: j.x, y: j.y }, privata: j.d };
}
// chiave di apertura leggibile: 43 caratteri a gruppi di 4 (si stampa e si custodisce in busta chiusa)
export const formattaChiave = (d) => String(d).match(/.{1,4}/g).join(' ');
export const pulisciChiave = (t) => String(t || '').replace(/\s/g, '');   // solo gli spazi: «-» fa parte del base64url
// la chiave di apertura corrisponde alla chiave pubblica del concorso? Prova vera: una busta sigillata con la chiave
// pubblica si deve aprire con questa chiave privata (alcuni browser accettano una «d» che non corrisponde a x e y)
export async function chiaveValida(d, pub) {
  try { const b = await sigilla(pub, { prova: 1 }); return (await apri(d, pub, b))?.prova === 1; } catch { return false; }
}
async function chiaveAes(segreto, uso) {
  const base = await S.importKey('raw', segreto, 'HKDF', false, ['deriveKey']);
  return S.deriveKey({ name: 'HKDF', hash: 'SHA-256', salt: new Uint8Array(0), info: new TextEncoder().encode(INFO) }, base, { name: 'AES-GCM', length: 256 }, false, [uso]);
}
export async function apri(d, pub, busta) {
  const priv = await S.importKey('jwk', { kty: 'EC', crv: 'P-256', x: pub.x, y: pub.y, d: pulisciChiave(d), ext: true }, { name: 'ECDH', namedCurve: 'P-256' }, false, ['deriveBits']);
  const eff = await S.importKey('raw', da64u(busta.e), { name: 'ECDH', namedCurve: 'P-256' }, false, []);
  const chiave = await chiaveAes(await S.deriveBits({ name: 'ECDH', public: eff }, priv, 256), 'decrypt');
  return JSON.parse(new TextDecoder().decode(await S.decrypt({ name: 'AES-GCM', iv: da64u(busta.iv) }, chiave, da64u(busta.ct))));
}
export async function sigilla(pub, dati) {
  const destinatario = await S.importKey('jwk', { kty: 'EC', crv: 'P-256', x: pub.x, y: pub.y, ext: true }, { name: 'ECDH', namedCurve: 'P-256' }, false, []);
  const eff = await S.generateKey({ name: 'ECDH', namedCurve: 'P-256' }, true, ['deriveBits']);
  const segreto = await S.deriveBits({ name: 'ECDH', public: destinatario }, eff.privateKey, 256);
  const chiave = await chiaveAes(segreto, 'encrypt');
  const iv = C.getRandomValues(new Uint8Array(12));
  const ct = await S.encrypt({ name: 'AES-GCM', iv }, chiave, new TextEncoder().encode(JSON.stringify(dati)));
  return { e: b64u(await S.exportKey('raw', eff.publicKey)), iv: b64u(iv), ct: b64u(ct) };
}
export { b64u, da64u };
