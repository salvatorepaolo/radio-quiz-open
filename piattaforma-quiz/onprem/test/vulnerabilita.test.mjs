// Vulnerabilità note dei componenti (onprem/vulnerabilita.mjs) con un database OSV finto: inventario, gravità (CVSS v3 e
// bollettino), versioni che correggono, stesso problema con due identificativi, bollettini ritirati, riassunto.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const QUI = path.dirname(fileURLToPath(import.meta.url));
const V = await import(path.join(QUI, '../vulnerabilita.mjs'));

const VULN = {
  'GHSA-aaaa-bbbb-cccc': { id: 'GHSA-aaaa-bbbb-cccc', aliases: ['CVE-2026-1111'], summary: 'Esecuzione di codice in libz', severity: [{ type: 'CVSS_V3', score: 'CVSS:3.1/AV:N/AC:L/PR:N/UI:N/S:U/C:H/I:H/A:H' }],
    affected: [{ package: { name: 'libz', ecosystem: 'npm' }, ranges: [{ type: 'SEMVER', events: [{ introduced: '0' }, { fixed: '2.0.1' }] }] }] },
  'CVE-2026-1111': { id: 'CVE-2026-1111', aliases: ['GHSA-aaaa-bbbb-cccc'], summary: 'stesso problema, altro identificativo', affected: [{ package: { name: 'libz', ecosystem: 'npm' }, ranges: [{ events: [{ fixed: '2.0.1' }] }] }] },
  'GHSA-dddd-eeee-ffff': { id: 'GHSA-dddd-eeee-ffff', summary: 'XSS', database_specific: { severity: 'MODERATE' }, affected: [{ package: { name: 'libz', ecosystem: 'npm' }, ranges: [{ events: [{ introduced: '1.0.0' }, { fixed: '1.9.0' }, { introduced: '2.0.0' }, { fixed: '2.0.3' }] }] }] },
  'GHSA-ritirato': { id: 'GHSA-ritirato', withdrawn: '2026-01-01T00:00:00Z', summary: 'ritirato' },
  'DEBIAN-CVE-2026-2222': { id: 'DEBIAN-CVE-2026-2222', aliases: [], summary: 'openssl', affected: [{ package: { name: 'openssl', ecosystem: 'Debian:12' }, ranges: [{ type: 'ECOSYSTEM', events: [{ introduced: '0' }, { fixed: '3.0.15-1~deb12u1' }] }] }] },
};
async function osvFinto(fn) {
  const chieste = [];
  const s = http.createServer(async (q, r) => {
    let b = ''; for await (const c of q) b += c;
    if (q.method === 'POST' && q.url === '/v1/querybatch') {
      const j = JSON.parse(b); chieste.push(...j.queries);
      const res = j.queries.map((x) => ({ vulns: x.package.name === 'libz' ? [{ id: 'GHSA-aaaa-bbbb-cccc' }, { id: 'CVE-2026-1111' }, { id: 'GHSA-dddd-eeee-ffff' }, { id: 'GHSA-ritirato' }]
        : x.package.name === 'openssl' ? [{ id: 'DEBIAN-CVE-2026-2222' }] : [] }));
      r.writeHead(200, { 'content-type': 'application/json' }); return r.end(JSON.stringify({ results: res }));
    }
    const id = decodeURIComponent(q.url.replace('/v1/vulns/', ''));
    if (VULN[id]) { r.writeHead(200, { 'content-type': 'application/json' }); return r.end(JSON.stringify(VULN[id])); }
    r.writeHead(404); r.end();
  });
  await new Promise((ok) => s.listen(0, ok));
  try { return await fn(`http://localhost:${s.address().port}/v1`, chieste); } finally { s.close(); }
}
const INV = { componenti: [
  { ecosistema: 'npm', nome: 'libz', versione: '2.0.0', dove: 'server' },
  { ecosistema: 'npm', nome: 'sana', versione: '1.0.0', dove: 'browser' },
  { ecosistema: 'Debian:12', nome: 'openssl', versione: '3.0.13-1~deb12u1', dove: 'sistema operativo' },
  { ecosistema: 'runtime', nome: 'node', versione: '22.0.0', dove: 'server' },
] };

test('CVSS v3.1: punteggi di riferimento', () => {
  assert.equal(V.cvss3('CVSS:3.1/AV:N/AC:L/PR:N/UI:N/S:U/C:H/I:H/A:H'), 9.8);
  assert.equal(V.cvss3('CVSS:3.1/AV:N/AC:L/PR:N/UI:R/S:C/C:L/I:L/A:N'), 6.1);
  assert.equal(V.cvss3('CVSS:3.1/AV:L/AC:H/PR:H/UI:R/S:U/C:N/I:N/A:L'), 1.8);
  assert.equal(V.cvss3('CVSS:3.1/AV:N/AC:L/PR:N/UI:N/S:U/C:N/I:N/A:N'), 0);
  assert.equal(V.cvss3('non è un vettore'), null);
});
test('controllo con OSV: gravità, versioni che correggono, doppioni e bollettini ritirati', async () => {
  await osvFinto(async (url, chieste) => {
    const r = await V.controlla(INV, { url });
    assert.equal(chieste.length, 3, 'il runtime node non si chiede a OSV');
    assert.equal(r.componenti, 3);
    assert.equal(r.totale, 3, 'GHSA e CVE dello stesso problema contano una volta; il ritirato non conta');
    assert.deepEqual(r.conta, { critica: 1, alta: 0, media: 1, bassa: 0, 'non indicata': 1 });
    const crit = r.vulnerabilita.find((x) => x.gravita === 'critica');
    assert.equal(crit.pacchetto, 'libz'); assert.equal(crit.punteggio, 9.8); assert.deepEqual(crit.corretta, ['2.0.1']); assert.deepEqual(crit.alias, ['CVE-2026-1111']);
    assert.equal(r.vulnerabilita.find((x) => x.pacchetto === 'openssl').corretta[0], '3.0.15-1~deb12u1', 'Debian: ecosistema «Debian:12»');
    const pp = V.perPacchetto(r), libz = pp.find((e) => e.pacchetto === 'libz');
    assert.equal(libz.gravita, 'critica'); assert.equal(libz.corretta, '2.0.3', 'per pacchetto: la versione che le corregge tutte');
    assert.equal(V.riassunto(r), '3 vulnerabilità note in 3 componenti: 1 critica, 1 media, 1 senza gravità indicata');
    assert.match(V.testo(r), /\[critica\] libz 2\.0\.0 \(server\) → corretta in 2\.0\.3/);
    assert.match(V.testo(r, { md: true }), /\| critica \| libz \| 2\.0\.0 \| server \| 2\.0\.3 \|/);
  });
});
test('nessuna vulnerabilità; OSV che non risponde dà un errore (il server lo annota)', async () => {
  await osvFinto(async (url) => {
    const r = await V.controlla({ componenti: [{ ecosistema: 'npm', nome: 'sana', versione: '1.0.0', dove: 'x' }] }, { url });
    assert.equal(r.totale, 0); assert.equal(V.riassunto(r), 'nessuna vulnerabilità nota in 1 componenti');
  });
  await assert.rejects(V.controlla(INV, { url: 'http://localhost:1/v1', timeout: 2000 }));
});
test('inventario: solo librerie di produzione dai package-lock, pacchetti Debian per sorgente', () => {
  const lock = { packages: { '': { name: 'x' }, 'node_modules/pg': { version: '8.16.0' }, 'node_modules/embedded-postgres': { version: '17', dev: true },
    'node_modules/@a/b': { version: '1.2.3' }, 'node_modules/x/node_modules/pg': { version: '7.0.0' }, 'node_modules/locale': { link: true } } };
  assert.deepEqual(V.daLock(lock, 'server').map((c) => `${c.nome}@${c.versione}`), ['pg@8.16.0', '@a/b@1.2.3', 'pg@7.0.0']);
  const deb = V.daDpkg('libssl3\t3.0.13-1~deb12u1\topenssl\t3.0.13-1~deb12u1\nopenssl\t3.0.13-1~deb12u1\topenssl\t3.0.13-1~deb12u1\nbash\t5.2.15-2+b2\tbash (5.2.15-2)\t5.2.15-2\n', 'Debian:12');
  assert.deepEqual(deb.map((c) => `${c.nome}@${c.versione}`), ['openssl@3.0.13-1~deb12u1', 'bash@5.2.15-2']);
  const inv = V.inventario({ sistema: false });
  assert.ok(inv.componenti.some((c) => c.dove === 'server' && c.nome === 'pg'), 'librerie del server');
  assert.ok(inv.componenti.some((c) => /browser/.test(c.dove) && c.nome === '@cornerstonejs/core'), 'librerie del browser (motore 3D)');
  assert.ok(!inv.componenti.some((c) => c.nome === 'embedded-postgres'), 'niente librerie di sviluppo');
});
test('componenti del browser allineati al motore 3D (rigenerare con --componenti-web)', async () => {
  const fs = await import('node:fs');
  const salvato = JSON.parse(fs.readFileSync(path.join(QUI, '../../cloud/web/lib/componenti.json'), 'utf8')).componenti.map((c) => `${c.nome}@${c.versione}`).sort();
  const attuale = V.componentiWeb().componenti.map((c) => `${c.nome}@${c.versione}`).sort();
  assert.deepEqual(salvato, attuale);
});
test('Debian: correzioni solo dello stesso rilascio, «unimportant» conta come bassa', () => {
  const c = { ecosistema: 'Debian:12', nome: 'glibc', versione: '2.36-9' };
  const v = { id: 'DEBIAN-CVE-1', severity: [{ type: 'CVSS_V3', score: 'CVSS:3.1/AV:N/AC:L/PR:N/UI:N/S:U/C:H/I:H/A:H' }],
    affected: [{ package: { name: 'glibc', ecosystem: 'Debian:12' }, ecosystem_specific: { urgency: 'unimportant' }, ranges: [{ events: [{ introduced: '0' }] }] },
      { package: { name: 'glibc', ecosystem: 'Debian:13' }, ranges: [{ events: [{ introduced: '0' }, { fixed: '2.41-12+deb13u4' }] }] }] };
  assert.deepEqual(V.corretta(v, c), [], 'la correzione di Debian 13 non vale per Debian 12');
  assert.equal(V.gravita(v, c).gravita, 'bassa');
  assert.equal(V.gravita({ ...v, affected: [{ ...v.affected[0], ecosystem_specific: {} }] }, c).gravita, 'critica', 'senza urgenza Debian: dal CVSS');
});
