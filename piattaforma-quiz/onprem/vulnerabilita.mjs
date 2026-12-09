// SPDX-License-Identifier: EUPL-1.2
// vulnerabilita.mjs (9/12/2026): vulnerabilità note dei componenti della piattaforma, dal database pubblico OSV
// (https://osv.dev, Google, dati CC-BY 4.0: GitHub Advisory, Debian, npm…). Nessuna libreria: solo fetch di Node.
//
// Componenti controllati (l'«inventario», scritto nell'immagine on premise quando si costruisce):
//  - le librerie del server (onprem/package-lock.json, solo quelle di produzione);
//  - le librerie che girano nel browser (cloud/web/lib/componenti.json: motore 3D con le sue dipendenze, lettori DICOM,
//    vetrini, IA…);
//  - i pacchetti del sistema operativo dell'immagine (Debian), letti con dpkg-query.
// Per ogni vulnerabilità: gravità (CVSS v3 o quella del bollettino), identificativi (CVE, GHSA), versione che la corregge.
//
// Uso da riga di comando:
//   node vulnerabilita.mjs --inventario > inventario.json        (nel Dockerfile)
//   node vulnerabilita.mjs --componenti-web                      (rigenera cloud/web/lib/componenti.json dal motore 3D)
//   node vulnerabilita.mjs --controlla [inventario.json] [--md]  (rapporto; uscita 2 se ci sono vulnerabilità critiche)
// Nel server: controlla(inventario) una volta al giorno (onprem/server.mjs, GET /vulnerabilita).
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const QUI = path.dirname(fileURLToPath(import.meta.url));
export const OSV = 'https://api.osv.dev/v1';

// ---------------------------------------------------------------- inventario
// pacchetti di produzione di un package-lock.json (lockfileVersion 2 o 3)
export function daLock(lock, dove) {
  const out = [];
  for (const [k, v] of Object.entries(lock.packages || {})) {
    if (!k || v.dev || v.devOptional || v.link || !v.version) continue;
    const nome = v.name || k.slice(k.lastIndexOf('node_modules/') + 'node_modules/'.length);
    out.push({ ecosistema: 'npm', nome, versione: v.version, dove });
  }
  return out;
}
// pacchetti del sistema (Debian/Ubuntu): pacchetti sorgente, come li indicizza OSV («Debian:12»)
export function daDpkg(testo, ecosistema, dove = 'sistema operativo') {
  const visti = new Map();
  for (const riga of testo.split('\n')) {
    const [bin, ver, src, srcVer] = riga.split('\t'); if (!bin || !ver) continue;
    const nome = (src || bin).replace(/\s*\(.*\)$/, ''), versione = srcVer || ver;
    visti.set(nome + '@' + versione, { ecosistema, nome, versione, dove });
  }
  return [...visti.values()];
}
function sistemaOperativo() {
  try {
    const os = fs.readFileSync('/etc/os-release', 'utf8'), id = (os.match(/^ID=(.*)$/m) || [])[1]?.replace(/"/g, ''), v = (os.match(/^VERSION_ID=(.*)$/m) || [])[1]?.replace(/"/g, '');
    if (!id || !v) return [];
    const eco = id === 'debian' ? `Debian:${v.split('.')[0]}` : id === 'ubuntu' ? `Ubuntu:${v}` : null; if (!eco) return [];
    const t = execFileSync('dpkg-query', ['-W', '-f=${Package}\t${Version}\t${source:Package}\t${source:Version}\n'], { encoding: 'utf8', maxBuffer: 20e6 });
    return daDpkg(t, eco);
  } catch { return []; }
}
export function inventario({ radice = path.join(QUI, '..'), sistema = true } = {}) {
  const lista = [];
  const lock = path.join(radice, 'onprem/package-lock.json');
  if (fs.existsSync(lock)) lista.push(...daLock(JSON.parse(fs.readFileSync(lock, 'utf8')), 'server'));
  const web = path.join(radice, 'cloud/web/lib/componenti.json');
  if (fs.existsSync(web)) for (const c of JSON.parse(fs.readFileSync(web, 'utf8')).componenti) lista.push({ ...c, dove: c.dove || 'browser' });
  if (sistema) lista.push(...sistemaOperativo());
  lista.push({ ecosistema: 'runtime', nome: 'node', versione: process.versions.node, dove: 'server', nota: 'non nel database OSV: si aggiorna con l\'immagine (node:22)' });
  return { creato: new Date().toISOString(), componenti: lista };
}
// componenti del browser: dipendenze di produzione del motore 3D (mpr3d/package-lock.json) + librerie copiate in web/lib
export const LIBRERIE_WEB = [
  { ecosistema: 'npm', nome: 'dicom-parser', versione: '1.8.12', dove: 'browser (lib/dicomParser.min.js)' },
  { ecosistema: 'npm', nome: 'openseadragon', versione: '6.1.1', dove: 'browser (lib/openseadragon.min.js, vetrini)' },
  { ecosistema: 'npm', nome: 'onnxruntime-web', versione: '1.31.1', dove: 'browser (lib/ort, modelli di IA)' },
  { ecosistema: 'npm', nome: '@cornerstonejs/dicom-image-loader', versione: '4.15.3', dove: 'browser (lib/codec/jpegimage.js)' },
  { ecosistema: 'npm', nome: 'qrcode-generator', versione: '2.0.4', dove: 'browser (lib/qrcode.mjs)' },
  { ecosistema: 'npm', nome: '@mlc-ai/web-llm', versione: '0.2.85', dove: 'browser (lib/webllm.js, referto con IA)' },
  { ecosistema: 'npm', nome: 'jpegxr', versione: '0.3.0', dove: 'browser (lib/jpegxr.mjs, vetrini)' },
];
// Del motore 3D contano solo i pacchetti che esbuild mette davvero nella pagina (metafile della costruzione): gli altri del
// package-lock (shelljs, glob…) servono solo a installare o costruire. L'elenco resta in componenti.json («nelMotore») e si
// aggiorna passando il metafile: node vulnerabilita.mjs --componenti-web meta.json
export function pacchettiDaMetafile(meta) {
  const s = new Set();
  for (const f of Object.keys(meta.inputs || {})) { const i = f.lastIndexOf('node_modules/'); if (i < 0) continue; const r = f.slice(i + 13).split('/'); s.add(r[0].startsWith('@') ? r[0] + '/' + r[1] : r[0]); }
  return [...s].sort();
}
export function componentiWeb(radice = path.join(QUI, '..'), { nelMotore = null } = {}) {
  const lock = JSON.parse(fs.readFileSync(path.join(radice, 'cloud/mpr3d/package-lock.json'), 'utf8'));
  if (!nelMotore) try { nelMotore = JSON.parse(fs.readFileSync(path.join(radice, 'cloud/web/lib/componenti.json'), 'utf8')).nelMotore || null; } catch {}
  let motore = daLock(lock, 'browser (motore 3D, lib/mpr3d.js)').filter((c) => !/^(@esbuild\/|esbuild$)/.test(c.nome));
  if (nelMotore) motore = motore.filter((c) => nelMotore.includes(c.nome));
  const visti = new Set(), out = [];
  for (const c of [...LIBRERIE_WEB, ...motore]) { const k = c.nome + '@' + c.versione; if (!visti.has(k)) { visti.add(k); out.push(c); } }
  return { nota: 'Componenti che girano nel browser. Si rigenera con: node onprem/vulnerabilita.mjs --componenti-web [metafile del motore 3D]', nelMotore, componenti: out };
}

// ---------------------------------------------------------------- gravità
// punteggio base CVSS v3.x dal vettore (FIRST, CVSS v3.1 Specification, §7.1)
export function cvss3(vettore) {
  const m = Object.fromEntries(String(vettore).split('/').slice(1).map((x) => x.split(':')));
  const W = { AV: { N: 0.85, A: 0.62, L: 0.55, P: 0.2 }, AC: { L: 0.77, H: 0.44 }, UI: { N: 0.85, R: 0.62 }, CIA: { H: 0.56, L: 0.22, N: 0 } };
  if (!W.AV[m.AV] || !W.AC[m.AC] || !m.PR || !W.UI[m.UI] || !m.S || !(m.C in W.CIA) || !(m.I in W.CIA) || !(m.A in W.CIA)) return null;
  const cambia = m.S === 'C', PR = { N: 0.85, L: cambia ? 0.68 : 0.62, H: cambia ? 0.5 : 0.27 }[m.PR];
  const iss = 1 - (1 - W.CIA[m.C]) * (1 - W.CIA[m.I]) * (1 - W.CIA[m.A]);
  const imp = cambia ? 7.52 * (iss - 0.029) - 3.25 * (iss - 0.02) ** 15 : 6.42 * iss;
  const sfr = 8.22 * W.AV[m.AV] * W.AC[m.AC] * PR * W.UI[m.UI];
  if (imp <= 0) return 0;
  const su = (x) => { const i = Math.round(x * 100000); return i % 10000 === 0 ? i / 100000 : (Math.floor(i / 10000) + 1) / 10; };
  return su(Math.min(cambia ? 1.08 * (imp + sfr) : imp + sfr, 10));
}
export const GRAVITA = ['critica', 'alta', 'media', 'bassa', 'non indicata'];
const daPunteggio = (s) => (s == null ? null : s >= 9 ? 'critica' : s >= 7 ? 'alta' : s >= 4 ? 'media' : s > 0 ? 'bassa' : null);
// Debian: urgenza della distribuzione per quel rilascio («unimportant» = secondo il team di sicurezza Debian non riguarda
// l'uso normale del pacchetto, per esempio un problema solo in un programma non installato): conta come bassa
const debianUrgenza = (v, c) => (/:/.test(c?.ecosistema || '') ? (v.affected || []).find((a) => a.package?.name === c.nome && a.package?.ecosystem === c.ecosistema)?.ecosystem_specific?.urgency : null);
export function gravita(v, c = null) {
  const urg = debianUrgenza(v, c);
  if (urg === 'unimportant') return { gravita: 'bassa', punteggio: null, debian: urg };
  let s = null;
  for (const x of v.severity || []) if (/^CVSS_V3/.test(x.type)) { const p = cvss3(x.score); if (p != null) s = Math.max(s ?? 0, p); }
  const g = daPunteggio(s);
  if (g) return { gravita: g, punteggio: s };
  const t = String(v.database_specific?.severity || v.affected?.[0]?.database_specific?.severity || '').toUpperCase();
  const m = { CRITICAL: 'critica', HIGH: 'alta', MODERATE: 'media', MEDIUM: 'media', LOW: 'bassa' }[t] || (/HIGH/.test(t) ? 'alta' : /MEDIUM/.test(t) ? 'media' : /LOW|UNIMPORTANT/.test(t) ? 'bassa' : null);
  return { gravita: m || 'non indicata', punteggio: null };
}
// versioni che correggono la vulnerabilità per quel pacchetto (eventi «fixed» degli intervalli)
export function corretta(v, c) {
  const fix = new Set();
  for (const a of v.affected || []) {
    // stesso rilascio della distribuzione (Debian:12 non si corregge con una versione di Debian:13)
    const eco = String(a.package?.ecosystem || '');
    if (a.package?.name !== c.nome || (c.ecosistema.includes(':') ? eco !== c.ecosistema : eco.split(':')[0] !== c.ecosistema)) continue;
    for (const r of a.ranges || []) for (const e of r.events || []) if (e.fixed) fix.add(e.fixed);
  }
  return [...fix];
}

// ---------------------------------------------------------------- interrogazione di OSV
export async function controlla(inv, { url = OSV, fetch: f = globalThis.fetch, paralleli = 8, timeout = 30000 } = {}) {
  const comp = inv.componenti.filter((c) => c.ecosistema !== 'runtime' && c.versione);
  const ids = comp.map(() => []);
  for (let i = 0; i < comp.length; i += 500) {
    const parte = comp.slice(i, i + 500);
    const r = await f(`${url}/querybatch`, { method: 'POST', headers: { 'content-type': 'application/json' }, signal: AbortSignal.timeout(timeout),
      body: JSON.stringify({ queries: parte.map((c) => ({ package: { name: c.nome, ecosystem: c.ecosistema }, version: c.versione })) }) });
    if (!r.ok) throw new Error(`OSV querybatch: HTTP ${r.status}`);
    const j = await r.json();
    (j.results || []).forEach((x, k) => { ids[i + k] = (x.vulns || []).map((v) => v.id); });
  }
  const tutti = [...new Set(ids.flat())], dettagli = new Map();
  let p = 0;
  await Promise.all(Array.from({ length: Math.min(paralleli, tutti.length) }, async () => {
    while (p < tutti.length) { const id = tutti[p++];
      try { const r = await f(`${url}/vulns/${encodeURIComponent(id)}`, { signal: AbortSignal.timeout(timeout) }); if (r.ok) dettagli.set(id, await r.json()); } catch {} }
  }));
  const voci = [];
  comp.forEach((c, k) => {
    for (const id of ids[k]) {
      const v = dettagli.get(id) || { id };
      // un bollettino «ritirato» non è più una vulnerabilità
      if (v.withdrawn) continue;
      const g = gravita(v, c), alias = (v.aliases || []).filter((a) => /^(CVE|GHSA)-/.test(a));
      voci.push({ pacchetto: c.nome, versione: c.versione, ecosistema: c.ecosistema, dove: c.dove, id, alias, ...g,
        titolo: String(v.summary || v.details || '').split('\n')[0].slice(0, 200), corretta: corretta(v, c), url: `https://osv.dev/vulnerability/${encodeURIComponent(id)}` });
    }
  });
  // stessa vulnerabilità sotto due identificativi (GHSA e CVE, o DEBIAN-CVE): una volta sola per pacchetto
  const uniche = [], visti = new Set();
  for (const x of voci.sort((a, b) => GRAVITA.indexOf(a.gravita) - GRAVITA.indexOf(b.gravita))) {
    const chiavi = [x.id, ...x.alias].map((a) => x.pacchetto + '|' + a.replace(/^DEBIAN-/, ''));
    if (chiavi.some((k) => visti.has(k))) continue; chiavi.forEach((k) => visti.add(k)); uniche.push(x);
  }
  const conta = Object.fromEntries(GRAVITA.map((g) => [g, uniche.filter((x) => x.gravita === g).length]));
  return { controllato: new Date().toISOString(), componenti: comp.length, vulnerabilita: uniche, conta, totale: uniche.length };
}
// riassunto in una riga, come nel controllo quotidiano
export function riassunto(r) {
  if (!r.totale) return `nessuna vulnerabilità nota in ${r.componenti} componenti`;
  const parti = [['critica', 'critiche', 'critica'], ['alta', 'gravi', 'grave'], ['media', 'medie', 'media'], ['bassa', 'basse', 'bassa'], ['non indicata', 'senza gravità indicata', 'senza gravità indicata']]
    .filter(([g]) => r.conta[g]).map(([g, pl, sg]) => `${r.conta[g]} ${r.conta[g] === 1 ? sg : pl}`);
  return `${r.totale} ${r.totale === 1 ? 'vulnerabilità nota' : 'vulnerabilità note'} in ${r.componenti} componenti: ${parti.join(', ')}`;
}
// per pacchetto: la versione più alta tra quelle che correggono, da usare nel prossimo aggiornamento
export function perPacchetto(r) {
  const m = new Map();
  for (const x of r.vulnerabilita) {
    const k = `${x.ecosistema}|${x.pacchetto}|${x.versione}`;
    if (!m.has(k)) m.set(k, { pacchetto: x.pacchetto, versione: x.versione, ecosistema: x.ecosistema, dove: x.dove, gravita: x.gravita, ids: [], corretta: new Set() });
    const e = m.get(k); e.ids.push(x.alias.find((a) => a.startsWith('CVE-')) || x.id); x.corretta.forEach((v) => e.corretta.add(v));
    if (GRAVITA.indexOf(x.gravita) < GRAVITA.indexOf(e.gravita)) e.gravita = x.gravita;
  }
  const ver = (s) => String(s).split(/[.+~:-]/).map((x) => (/^\d+$/.test(x) ? x.padStart(8, '0') : x)).join('.');
  return [...m.values()].map((e) => ({ ...e, corretta: [...e.corretta].sort((a, b) => (ver(a) < ver(b) ? -1 : 1)).at(-1) || null }))
    .sort((a, b) => GRAVITA.indexOf(a.gravita) - GRAVITA.indexOf(b.gravita) || a.pacchetto.localeCompare(b.pacchetto));
}
export function testo(r, { md = false } = {}) {
  const righe = [md ? `### Vulnerabilità note (OSV)\n\n${riassunto(r)}\n` : riassunto(r)];
  const pp = perPacchetto(r);
  if (pp.length) {
    if (md) righe.push('| Gravità | Pacchetto | Versione | Dove | Corretta in | Identificativi |', '|---|---|---|---|---|---|');
    for (const e of pp) righe.push(md ? `| ${e.gravita} | ${e.pacchetto} | ${e.versione} | ${e.dove} | ${e.corretta || '—'} | ${e.ids.slice(0, 4).join(', ')}${e.ids.length > 4 ? ' …' : ''} |`
      : `  - [${e.gravita}] ${e.pacchetto} ${e.versione} (${e.dove}) → ${e.corretta ? 'corretta in ' + e.corretta : 'correzione non ancora disponibile'} · ${e.ids.slice(0, 4).join(', ')}`);
  }
  return righe.join('\n');
}

// ---------------------------------------------------------------- riga di comando
if (process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1])) {
  const a = process.argv.slice(2);
  if (a[0] === '--inventario') process.stdout.write(JSON.stringify(inventario(), null, 1) + '\n');
  else if (a[0] === '--componenti-web') {
    const f = path.join(QUI, '../cloud/web/lib/componenti.json'), nelMotore = a[1] ? pacchettiDaMetafile(JSON.parse(fs.readFileSync(a[1], 'utf8'))) : null;
    const c = componentiWeb(undefined, { nelMotore }); fs.writeFileSync(f, JSON.stringify(c, null, 1) + '\n'); console.log(`${f}: ${c.componenti.length} componenti`);
  }
  else if (a[0] === '--controlla') {
    const file = a.find((x, i) => i > 0 && !x.startsWith('--') && a[i - 1] !== '--json');
    const inv = file ? JSON.parse(fs.readFileSync(file, 'utf8')) : inventario({ sistema: false });
    const r = await controlla(inv);
    console.log(testo(r, { md: a.includes('--md') }));
    if (a.includes('--json')) fs.writeFileSync(a[a.indexOf('--json') + 1], JSON.stringify(r, null, 1));
    process.exit(r.conta.critica ? 2 : 0);
  } else { console.error('uso: node vulnerabilita.mjs --inventario | --componenti-web | --controlla [inventario.json] [--md] [--json file]'); process.exit(1); }
}
