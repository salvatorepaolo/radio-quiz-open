/* ============================================================
   Quiz Radiologia — freno ai robot sulle iscrizioni (29/11/2026).
   Un'aula o un'università esce spesso su internet con un solo indirizzo IP: per questo non c'è un blocco basso.
   Fino a LIMITI.pow iscrizioni all'ora dallo stesso IP nessun freno; oltre, il browser deve risolvere una «prova di lavoro»
   (stesso formato di ALTCHA, MIT: trovare il numero che dà l'impronta SHA-256 data, ~1-2 s, invisibile per chi compila);
   oltre LIMITI.blocco risposta 429 e un'email all'amministratore. Nessun servizio esterno, nessun cookie, nessun dato in più.
   La prova è firmata dal server (HMAC), scade in 10 minuti e vale una volta sola.
   ============================================================ */
import { createHash, createHmac, randomBytes, randomInt, timingSafeEqual } from 'node:crypto';

export const LIMITI = { pow: 30, blocco: 200, giorno: 20, difficolta: 100000 };
const sha = (s) => createHash('sha256').update(s).digest('hex');
const firma = (segreto, s) => createHmac('sha256', segreto).update('pow.' + s).digest('hex');
const uguali = (a, b) => { const x = Buffer.from(String(a)), y = Buffer.from(String(b)); return x.length === y.length && timingSafeEqual(x, y); };

// indirizzo IP di chi chiede: da CloudFront (CloudFront-Viewer-Address «ip:porta»), altrimenti il primo di X-Forwarded-For.
// IPv6: la rete /64 (un dispositivo cambia spesso l'ultima parte dell'indirizzo). Vuoto se non si sa (simulatore senza intestazione).
export function ipDi(h = {}) {
  let ip = '';
  // CloudFront-Viewer-Address è sempre «indirizzo:porta», anche per IPv6 (senza parentesi): si toglie l'ultima parte
  if (h['cloudfront-viewer-address']) { const v = String(h['cloudfront-viewer-address']).trim(), k = v.lastIndexOf(':'); ip = k > 0 ? v.slice(0, k) : v; }
  else ip = String(h['x-forwarded-for'] || '').split(',')[0].trim();
  if (!ip) return '';
  if (/^[\d.]+$/.test(ip)) return ip;
  if (!/^[0-9a-f:]+$/i.test(ip)) return ip.slice(0, 60);
  return reteIPv6(ip);
}
function reteIPv6(ip) {
  const [a, b = ''] = ip.toLowerCase().split('::');
  const sx = a ? a.split(':') : [], dx = ip.includes('::') && b ? b.split(':') : [];
  const tutti = ip.includes('::') ? [...sx, ...Array(Math.max(0, 8 - sx.length - dx.length)).fill('0'), ...dx] : sx;
  return tutti.slice(0, 4).map((g) => (g || '0').replace(/^0+(?=.)/, '')).join(':') + '::/64';
}

export const oraChiave = (t = Date.now()) => new Date(t).toISOString().slice(0, 13).replace(/[-T]/g, '');   // AAAAMMGGHH (UTC)

// nuova prova: il server sceglie il numero a caso e firma l'impronta; scade in 10 minuti
export function nuovaProva(segreto, adesso = Date.now(), difficolta = LIMITI.difficolta) {
  const scad = Math.floor((adesso + 600000) / 1000);
  const salt = `${randomBytes(12).toString('hex')}?scad=${scad}`, numero = randomInt(0, difficolta + 1), challenge = sha(salt + numero);
  return { algorithm: 'SHA-256', challenge, salt, signature: firma(segreto, challenge), maxnumber: difficolta };
}

// controllo della soluzione mandata dal browser: { algorithm, challenge, salt, signature, number }
export function controllaProva(segreto, x, adesso = Date.now()) {
  if (!x || typeof x !== 'object' || x.algorithm !== 'SHA-256') return { motivo: 'prova mancante' };
  const { challenge, salt, signature } = x, number = Number(x.number);
  if (![challenge, salt, signature].every((v) => typeof v === 'string' && v.length < 200) || !Number.isInteger(number) || number < 0 || number > 10 * LIMITI.difficolta) return { motivo: 'prova non valida' };
  const scad = Number((/[?&]scad=(\d+)/.exec(salt) || [])[1]);
  if (!scad || scad * 1000 < adesso) return { motivo: 'prova scaduta' };
  if (!uguali(firma(segreto, challenge), signature)) return { motivo: 'prova non firmata dal server' };
  if (sha(salt + number) !== challenge) return { motivo: 'soluzione sbagliata' };
  return { ok: true, id: challenge, ora: oraChiave(scad * 1000) };
}
