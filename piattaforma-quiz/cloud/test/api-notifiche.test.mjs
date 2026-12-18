// Notifiche della campanella (5/12/2026), attraverso il simulatore. Nomi inventati.
// Chi scrive a chi: l'amministratore a tutti, ai docenti, agli iscritti, a una classe, a persone scelte; un docente
// solo a chi lo ha scelto come riferimento (tutti, una sua classe o alcuni). Letto/non letto per ogni account.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { portaLibera } from './porta.mjs';
import { createECDH, randomBytes, hkdfSync, createDecipheriv, createPublicKey, verify } from 'node:crypto';
const QUI = path.dirname(fileURLToPath(import.meta.url));
const PORTA = await portaLibera(), BASE = `http://localhost:${PORTA}`;
let sim; const ck = {}, id = {};
const chiama = async (chi, url, corpo) => {
  const r = await fetch(BASE + url, { method: corpo ? 'POST' : 'GET', headers: { 'content-type': 'application/json', ...(ck[chi] ? { cookie: ck[chi] } : {}) }, body: corpo ? JSON.stringify(corpo) : undefined });
  const t = await r.text(); let j = null; try { j = JSON.parse(t); } catch {}
  return { stato: r.status, j, t };
};
const ok = async (...a) => { const r = await chiama(...a); assert.equal(r.stato, 200, a[1] + ': ' + r.t); return r; };
const posta = async () => (await (await fetch(BASE + '/__posta')).json());
before(async () => {
  sim = spawn(process.execPath, [path.join(QUI, 'simulatore.mjs')], { env: { ...process.env, PORTA: String(PORTA) }, stdio: ['ignore', 'pipe', 'inherit'] });
  await new Promise((ok, ko) => { const t = setTimeout(() => ko(new Error('simulatore non partito')), 90000); sim.stdout.on('data', (d) => { if (/pronto/.test(d)) { clearTimeout(t); ok(); } }); });
  const entra = async (corpo) => (await fetch(BASE + '/api/accesso', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(corpo) })).headers.get('set-cookie')?.split(';')[0] || '';
  ck.admin = await entra({ codice: 'admin-test-0000' });
  for (const [k, nome, ruolo, email] of [['doc', 'Dario Docente', 'docente', ''], ['doc2', 'Diana Altra', 'docente', ''], ['s1', 'Sara Prima', 'specializzando', 's1@esempio.it'],
    ['s2', 'Silvio Secondo', 'specializzando', 's2@esempio.it'], ['s3', 'Sofia Terza', 'specializzando', '']]) {
    const a = (await chiama('admin', '/api/account', { nome, ruolo, ...(email ? { email } : {}) })).j; assert.ok(a?.codice, nome);
    id[k] = a.account.id; ck[k] = await entra({ codice: a.codice });
  }
  // s1 e s2 scelgono Dario come docente; s3 sceglie Diana
  for (const k of ['s1', 's2']) await ok(k, '/api/io/profilo', { docenti: [id.doc] });
  await ok('s3', '/api/io/profilo', { docenti: [id.doc2] });
  // 17/12: le richieste le accoglie il docente (o l'amministratore)
  for (const k of ['s1', 's2']) await ok('doc', '/api/richieste-docenti', { account: id[k], docente: id.doc, azione: 'ammetti' });
  await ok('admin', '/api/richieste-docenti', { account: id.s3, docente: id.doc2, azione: 'ammetti' });
});
after(() => { sim?.kill(); });

test('notifiche: chi può scrivere a chi, campanella con letto/non letto, eliminazione', async () => {
  // gli iscritti non scrivono; titolo obbligatorio; niente collegamenti esterni
  assert.equal((await chiama('s1', '/api/notifiche', { titolo: 'Ciao', a: 'tutti' })).stato, 403);
  assert.equal((await chiama('admin', '/api/notifiche', { titolo: '', a: 'tutti' })).stato, 400);
  assert.equal((await chiama('admin', '/api/notifiche', { titolo: 'Truffa', a: 'tutti', link: 'https://altro.example/x' })).stato, 400);
  assert.equal((await chiama('admin', '/api/notifiche', { titolo: 'Truffa', a: 'tutti', link: '//altro.example/x' })).stato, 400);
  // un docente non scrive a tutti né a chi non lo ha scelto
  assert.equal((await chiama('doc', '/api/notifiche', { titolo: 'A tutti', a: 'tutti' })).stato, 400);
  const fuori = await chiama('doc', '/api/notifiche', { titolo: 'Solo Sofia', a: 'persone', persone: [id.s3] });
  assert.equal(fuori.stato, 400, 'Sofia non ha scelto Dario: nessun destinatario');

  // amministratore a tutti, con testo su più righe e un collegamento interno; il testo resta testo
  const t = await chiama('admin', '/api/notifiche', { titolo: 'Nuovi casi di TC', testo: 'Riga uno\nRiga due <script>', a: 'tutti', link: '#/allenamento' });
  assert.equal(t.stato, 200, t.t);
  // docente a chi lo ha scelto, e a una sua classe con solo Sara
  await ok('doc', '/api/notifiche', { titolo: 'Lezione di giovedì', testo: 'Ripassate il torace.', a: 'miei' });
  const cl = await ok('doc', '/api/classi', { nome: 'Gruppo A', membri: [id.s1], compiti: [], avvisa: false });
  await ok('doc', '/api/notifiche', { titolo: 'Solo gruppo A', a: 'classe', classe: cl.j.id });
  // un altro docente non usa la classe di Dario
  assert.equal((await chiama('doc2', '/api/notifiche', { titolo: 'Intruso', a: 'classe', classe: cl.j.id })).stato, 404);

  const di = async (k) => (await chiama(k, '/api/notifiche')).j;
  const s1 = await di('s1'), s2 = await di('s2'), s3 = await di('s3'), d2 = await di('doc2'), d1 = await di('doc');
  assert.deepEqual(s1.elenco.map((n) => n.titolo).sort(), ['Lezione di giovedì', 'Nuovi casi di TC', 'Solo gruppo A']);
  assert.equal(s1.nonLette, 3); assert.equal(s2.nonLette, 2); assert.equal(s3.nonLette, 1); assert.equal(d2.nonLette, 1, 'anche i docenti ricevono gli avvisi a tutti');
  assert.ok(!s2.elenco.some((n) => n.titolo === 'Solo gruppo A'), 'Silvio non è nel gruppo A');
  assert.ok(!s3.elenco.some((n) => /Lezione/.test(n.titolo)), 'Sofia non segue Dario');
  assert.equal(d1.nonLette, 1, 'chi scrive non riceve le proprie, ma riceve quella dell\'amministratore');
  const a = s1.elenco.find((n) => /TC/.test(n.titolo));
  assert.equal(a.testo, 'Riga uno\nRiga due <script>'); assert.equal(a.link, '#/allenamento'); assert.equal(a.da, 'Amministratore');
  assert.equal(s1.inviate, undefined, 'gli iscritti non vedono l\'elenco delle inviate');

  // segnare letta una notifica, poi tutte
  let r = await chiama('s1', '/api/notifiche/letto', { ids: [a.id, 'inesistente'] }); assert.equal(r.j.nonLette, 2);
  assert.equal((await di('s1')).elenco.find((n) => n.id === a.id).letta, true);
  assert.equal((await di('s2')).nonLette, 2, 'la lettura è di ciascuno');
  r = await chiama('s1', '/api/notifiche/letto', { tutte: true }); assert.equal(r.j.nonLette, 0);
  // una notifica d'altri non si segna «letta» per sbaglio
  r = await chiama('s3', '/api/notifiche/letto', { ids: [s1.elenco.find((n) => n.titolo === 'Solo gruppo A').id] }); assert.equal(r.j.nonLette, 1);

  // inviate: il docente vede le sue, con destinatari e letture; l'amministratore tutte
  const inv = d1.inviate; assert.equal(inv.length, 2);
  const g = (await di('doc')).inviate.find((n) => n.titolo === 'Solo gruppo A'); assert.equal(g.destinatari, 1); assert.equal(g.lette, 1); assert.equal(g.classe, 'Gruppo A');
  const tutti = (await di('admin')).inviate; assert.equal(tutti.length, 3);
  assert.equal(tutti.find((n) => /TC/.test(n.titolo)).destinatari, 5);

  // eliminazione: solo chi l'ha scritta o l'amministratore
  const lez = tutti.find((n) => /Lezione/.test(n.titolo));
  assert.equal((await chiama('doc2', `/api/notifiche/${lez.id}/elimina`, {})).stato, 404);
  assert.equal((await chiama('s1', `/api/notifiche/${lez.id}/elimina`, {})).stato, 403);
  await ok('doc', `/api/notifiche/${lez.id}/elimina`, {});
  assert.ok(!(await di('s2')).elenco.some((n) => n.id === lez.id));

  // anche per email: solo a chi ha un indirizzo e accetta gli avvisi
  const prima = (await posta()).length;
  const e = await chiama('doc', '/api/notifiche', { titolo: 'Esame rinviato', testo: 'Ci vediamo lunedì.', a: 'miei', email: true });
  assert.equal(e.stato, 200, e.t); assert.equal(e.j.email, 2);
  const nuove = (await posta()).slice(prima); assert.deepEqual(nuove.map((m) => m.a).sort(), ['s1@esempio.it', 's2@esempio.it']);
  assert.equal(nuove[0].o, 'Esame rinviato');
  // senza accesso: 401
  assert.equal((await fetch(BASE + '/api/notifiche')).status, 401);
});

// un «browser» finto: chiavi dell'iscrizione push e decifratura del messaggio (RFC 8291, lato ricevente)
function browserFinto(nome) {
  const ua = createECDH('prime256v1'); ua.generateKeys(); const auth = randomBytes(16);
  const iscrizione = { endpoint: `${BASE}/__push/${nome}`, keys: { p256dh: ua.getPublicKey().toString('base64url'), auth: auth.toString('base64url') } };
  const leggi = (corpoB64) => {
    const b = Buffer.from(corpoB64, 'base64url'), sale = b.subarray(0, 16), n = b[20], asPub = b.subarray(21, 21 + n), cifrato = b.subarray(21 + n);
    const ikm = Buffer.from(hkdfSync('sha256', ua.computeSecret(asPub), auth, Buffer.concat([Buffer.from('WebPush: info\0'), ua.getPublicKey(), asPub]), 32));
    const cek = Buffer.from(hkdfSync('sha256', ikm, sale, Buffer.from('Content-Encoding: aes128gcm\0'), 16)), nonce = Buffer.from(hkdfSync('sha256', ikm, sale, Buffer.from('Content-Encoding: nonce\0'), 12));
    const d = createDecipheriv('aes-128-gcm', cek, nonce); d.setAuthTag(cifrato.subarray(-16));
    const chiaro = Buffer.concat([d.update(cifrato.subarray(0, -16)), d.final()]); assert.equal(chiaro.at(-1), 2, 'delimitatore dell\'ultimo blocco');
    return JSON.parse(chiaro.subarray(0, -1).toString('utf8'));
  };
  return { iscrizione, leggi };
}
test('notifiche push: iscrizione del dispositivo, messaggio cifrato e firmato, iscrizioni scadute tolte', async () => {
  const k = (await chiama('s2', '/api/notifiche/push')).j; assert.match(k.chiave, /^B[A-Za-z0-9_-]{86}$/, 'chiave pubblica VAPID'); assert.equal(k.dispositivi, 0);
  const b2 = browserFinto('silvio'), morto = browserFinto('scaduta');
  // solo i servizi push dei browser: niente indirizzi qualsiasi (il server non deve chiamare siti a caso)
  assert.equal((await chiama('s2', '/api/notifiche/push', { iscrizione: { ...b2.iscrizione, endpoint: 'https://sito-qualsiasi.example/x' } })).stato, 400);
  assert.equal((await chiama('s2', '/api/notifiche/push', { iscrizione: { ...b2.iscrizione, keys: { p256dh: 'corta', auth: 'x' } } })).stato, 400);
  assert.equal((await chiama('admin', '/api/notifiche/push', { iscrizione: b2.iscrizione })).stato, 400, 'l\'amministratore non ha un account personale');
  await ok('s2', '/api/notifiche/push', { iscrizione: b2.iscrizione });
  assert.equal((await ok('s1', '/api/notifiche/push', { iscrizione: morto.iscrizione })).j.dispositivi, 1);
  assert.equal((await chiama('s2', '/api/notifiche/push')).j.dispositivi, 1);
  const prima = (await (await fetch(BASE + '/__pushricevuti')).json()).messaggi.length;
  const r = await ok('doc', '/api/notifiche', { titolo: 'Aula cambiata', testo: 'Ci vediamo in aula 3.', a: 'miei', link: '#/allenamento' });
  assert.equal(r.j.push, 1, 'arriva a Silvio; quella di Sara è scaduta');
  const { chiave, messaggi } = await (await fetch(BASE + '/__pushricevuti')).json(); const nuovi = messaggi.slice(prima);
  assert.deepEqual(nuovi.map((m) => m.nome).sort(), ['scaduta', 'silvio']);
  const m = nuovi.find((x) => x.nome === 'silvio'); assert.equal(m.enc, 'aes128gcm'); assert.ok(+m.ttl > 0);
  assert.ok(!Buffer.from(m.corpo, 'base64url').toString('latin1').includes('Aula cambiata'), 'il testo non viaggia in chiaro');
  const d = b2.leggi(m.corpo); assert.equal(d.titolo, 'Aula cambiata'); assert.equal(d.testo, 'Ci vediamo in aula 3.'); assert.equal(d.link, '#/allenamento'); assert.equal(d.da, 'Dario Docente');
  // firma VAPID: JWT ES256 per l'origine del servizio push, verificabile con la chiave pubblica del sito
  const [, t, kk] = m.auth.match(/^vapid t=([^,]+), k=(\S+)$/); assert.equal(kk, chiave);
  const [h, c, f] = t.split('.'), pub = Buffer.from(chiave, 'base64url');
  const key = createPublicKey({ key: { kty: 'EC', crv: 'P-256', x: pub.subarray(1, 33).toString('base64url'), y: pub.subarray(33).toString('base64url') }, format: 'jwk' });
  assert.ok(verify('sha256', Buffer.from(`${h}.${c}`), { key, dsaEncoding: 'ieee-p1363' }, Buffer.from(f, 'base64url')), 'firma VAPID valida');
  assert.equal(JSON.parse(Buffer.from(c, 'base64url')).aud, BASE);
  // l'iscrizione scaduta (410) sparisce dall'account; disattivare toglie il dispositivo
  assert.equal((await chiama('s1', '/api/notifiche/push')).j.dispositivi, 0);
  assert.equal((await ok('s2', '/api/notifiche/push/togli', { endpoint: b2.iscrizione.endpoint })).j.dispositivi, 0);
  assert.equal((await chiama('doc', '/api/notifiche', { titolo: 'Dopo', a: 'miei' })).j.push, 0);
});
