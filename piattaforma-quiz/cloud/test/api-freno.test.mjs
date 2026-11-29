// Freno ai robot sulle iscrizioni (29/11/2026) attraverso il simulatore: soglie dell'amministratore, verifica anti-robot
// (prova di lavoro) oltre la prima soglia, blocco oltre la seconda, reti diverse indipendenti, prova valida una volta sola.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { createHash } from 'node:crypto';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { portaLibera } from './porta.mjs';
const QUI = path.dirname(fileURLToPath(import.meta.url));
const PL = await import(pathToFileURL(path.join(QUI, '../api/prova-lavoro.mjs')).href);
const PORTA = await portaLibera(), BASE = `http://localhost:${PORTA}`;
let sim;
before(async () => {
  sim = spawn(process.execPath, [path.join(QUI, 'simulatore.mjs')], { env: { ...process.env, PORTA: String(PORTA) }, stdio: ['ignore', 'pipe', 'inherit'] });
  await new Promise((ok, ko) => { const t = setTimeout(() => ko(new Error('simulatore non partito')), 90000); sim.stdout.on('data', (d) => { if (/pronto/.test(d)) { clearTimeout(t); ok(); } }); });
});
after(() => { sim?.kill(); });

const chiama = async (url, corpo, h = {}) => {
  const r = await fetch(BASE + url, { method: corpo ? 'POST' : 'GET', headers: { 'content-type': 'application/json', ...h }, body: corpo ? JSON.stringify(corpo) : undefined });
  const t = await r.text(); let j = null; try { j = JSON.parse(t); } catch {}
  return { stato: r.status, j, cookie: (r.headers.get('set-cookie') || '').split(';')[0] };
};
let n = 0;
const modulo = (extra = {}) => ({ nome: 'Rita Levi Montalcini', email: `rita${++n}@esempio.test`, password: 'Radiologia2026!', privacy: true, maggiorenne: true, categoria: 'specializzando', ...extra });
const daIP = (ip, extra) => chiama('/api/iscrizione', modulo(extra), { 'x-forwarded-for': ip });
const risolvi = (s) => { for (let k = 0; k <= s.maxnumber; k++) if (createHash('sha256').update(s.salt + k).digest('hex') === s.challenge) return { ...s, number: k }; return null; };

test('indirizzo IP: CloudFront (anche IPv6, rete /64) e X-Forwarded-For', () => {
  assert.equal(PL.ipDi({ 'cloudfront-viewer-address': '198.51.100.10:46532' }), '198.51.100.10');
  assert.equal(PL.ipDi({ 'cloudfront-viewer-address': '2001:db8:85a3::8a2e:370:7334:46532' }), '2001:db8:85a3:0::/64');
  assert.equal(PL.ipDi({ 'cloudfront-viewer-address': '2001:db8:85a3:0:1:2:3:4:443' }), PL.ipDi({ 'cloudfront-viewer-address': '2001:db8:85a3::9:443' }), 'stessa rete /64');
  assert.equal(PL.ipDi({ 'x-forwarded-for': '203.0.113.5, 10.0.0.1' }), '203.0.113.5');
  assert.equal(PL.ipDi({}), '');
});

test('prova di lavoro: firmata, con scadenza, soluzione esatta', () => {
  const s = PL.nuovaProva('segreto', Date.now(), 2000), x = risolvi(s);
  assert.equal(PL.controllaProva('segreto', x).ok, true);
  assert.match(PL.controllaProva('altro', x).motivo, /firmata/);
  assert.match(PL.controllaProva('segreto', { ...x, number: x.number + 1 }).motivo, /sbagliata/);
  assert.match(PL.controllaProva('segreto', x, Date.now() + 11 * 60000).motivo, /scaduta/);
  assert.match(PL.controllaProva('segreto', null).motivo, /mancante/);
});

test('soglie dell\'amministratore: solo lui le vede e le cambia; valori non validi rifiutati', async () => {
  assert.equal((await chiama('/api/impostazioni')).j.freno, undefined, 'un anonimo non vede le soglie');
  const a = await chiama('/api/accesso', { codice: 'admin-test-0000' }), h = { cookie: a.cookie };
  assert.deepEqual((await chiama('/api/impostazioni', null, h)).j.freno, { pow: PL.LIMITI.pow, blocco: PL.LIMITI.blocco, giorno: PL.LIMITI.giorno });
  assert.equal((await chiama('/api/impostazioni', { freno: { pow: 5, blocco: 5, giorno: 10 } }, h)).stato, 400, 'blocco non più alto della verifica');
  assert.equal((await chiama('/api/impostazioni', { freno: { pow: '3', blocco: 6, giorno: 10 } }, h)).stato, 400, 'non numeri');
  assert.equal((await chiama('/api/impostazioni', { freno: { pow: 3, blocco: 6, giorno: 100 } })).stato, 401);
  const r = await chiama('/api/impostazioni', { freno: { pow: 3, blocco: 6, giorno: 100 } }, h);
  assert.equal(r.stato, 200); assert.deepEqual(r.j.freno, { pow: 3, blocco: 6, giorno: 100 });
});

test('stessa rete: libere fino alla prima soglia, poi verifica anti-robot, poi blocco; un\'altra rete non è toccata', async () => {
  const ip = '198.51.100.20';
  for (let i = 0; i < 3; i++) assert.equal((await daIP(ip)).stato, 200, `iscrizione ${i + 1} senza freno`);
  const r = await daIP(ip); assert.equal(r.stato, 428); assert.ok(r.j.sfida?.challenge, 'arriva la sfida');
  const prova = risolvi(r.j.sfida);
  assert.equal((await daIP(ip, { prova })).stato, 200, 'con la prova risolta passa');
  assert.equal((await daIP(ip, { prova })).stato, 428, 'la stessa prova non vale due volte');
  assert.equal((await daIP(ip, { prova: { ...prova, number: prova.number + 1 } })).stato, 428, 'soluzione sbagliata');
  for (let i = 0; i < 2; i++) { const s = (await daIP(ip)).j.sfida; assert.equal((await daIP(ip, { prova: risolvi(s) })).stato, 200); }
  const b = await daIP(ip, { prova: risolvi((await daIP(ip)).j?.sfida || PL.nuovaProva('x')) });
  assert.equal(b.stato, 429); assert.match(b.j.errore, /Troppe iscrizioni/);
  // altra rete, e il nuovo invio dell'email di conferma conta nello stesso freno
  assert.equal((await daIP('203.0.113.77')).stato, 200, 'un\'altra rete è libera');
  assert.equal((await chiama('/api/conferma/invia', { email: 'x@esempio.test' }, { 'x-forwarded-for': ip })).stato, 429);
  // senza indirizzo noto (solo nel simulatore) nessun freno
  assert.equal((await chiama('/api/iscrizione', modulo())).stato, 200);
});
