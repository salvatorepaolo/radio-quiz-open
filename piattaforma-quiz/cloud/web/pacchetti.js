// Casi su disco (14/12/2026): esportazione di un caso in una cartella (anche su chiavetta USB) e importazione di una o più
// cartelle di casi, anche dentro un concorso (web/concorsi.js). Regole sul server: api/pacchetti.mjs.
// Pacchetto = cartella <id>/ con radio-quiz-caso.json (caso, serie, elenco dei file con byte e impronta SHA-256) e le
// immagini con i loro percorsi (serie/…/*.dcm, vetrini). I vetrini pesano anche alcuni GB: i file passano a flussi, mai
// interi in memoria (cartella scelta con showDirectoryPicker: Chrome ed Edge). Senza quella funzione (Firefox, Safari):
// esportazione in un file .zip non compresso (fino a 2 GB) e importazione da cartella scelta con il selettore dei file.
// Niente import './app.js': le funzioni della pagina arrivano con collega().
import { EN } from './i18n.js';
let A = null;
export const collega = (p) => { A = p; };
const L = (it, en) => (EN ? en : it);
export const MANIFESTO = 'radio-quiz-caso.json';

// ---- SHA-256 a pezzi (WebCrypto non lo fa a flusso): FIPS 180-4
const K256 = new Uint32Array([0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5, 0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3,
  0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174, 0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da, 0x983e5152, 0xa831c66d,
  0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967, 0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
  0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070, 0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a,
  0x5b9cca4f, 0x682e6ff3, 0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2]);
export class Sha256 {
  constructor() { this.h = new Uint32Array([0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a, 0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19]); this.buf = new Uint8Array(64); this.n = 0; this.tot = 0; this.w = new Uint32Array(64); }
  blocco(b, o) {
    const w = this.w, h = this.h;
    for (let i = 0; i < 16; i++) w[i] = (b[o + 4 * i] << 24) | (b[o + 4 * i + 1] << 16) | (b[o + 4 * i + 2] << 8) | b[o + 4 * i + 3];
    for (let i = 16; i < 64; i++) { const x = w[i - 15], y = w[i - 2];
      w[i] = (((x >>> 7) | (x << 25)) ^ ((x >>> 18) | (x << 14)) ^ (x >>> 3)) + w[i - 7] + (((y >>> 17) | (y << 15)) ^ ((y >>> 19) | (y << 13)) ^ (y >>> 10)) + w[i - 16] | 0; }
    let a = h[0], bb = h[1], c = h[2], d = h[3], e = h[4], f = h[5], g = h[6], hh = h[7];
    for (let i = 0; i < 64; i++) {
      const t1 = hh + (((e >>> 6) | (e << 26)) ^ ((e >>> 11) | (e << 21)) ^ ((e >>> 25) | (e << 7))) + ((e & f) ^ (~e & g)) + K256[i] + w[i] | 0;
      const t2 = (((a >>> 2) | (a << 30)) ^ ((a >>> 13) | (a << 19)) ^ ((a >>> 22) | (a << 10))) + ((a & bb) ^ (a & c) ^ (bb & c)) | 0;
      hh = g; g = f; f = e; e = d + t1 | 0; d = c; c = bb; bb = a; a = t1 + t2 | 0;
    }
    h[0] += a; h[1] += bb; h[2] += c; h[3] += d; h[4] += e; h[5] += f; h[6] += g; h[7] += hh;
  }
  aggiorna(u8) {
    let i = 0; this.tot += u8.length;
    if (this.n) { const k = Math.min(64 - this.n, u8.length); this.buf.set(u8.subarray(0, k), this.n); this.n += k; i = k; if (this.n === 64) { this.blocco(this.buf, 0); this.n = 0; } }
    for (; i + 64 <= u8.length; i += 64) this.blocco(u8, i);
    if (i < u8.length) { this.buf.set(u8.subarray(i), 0); this.n = u8.length - i; }
    return this;
  }
  esadecimale() {
    const bit = this.tot * 8, coda = new Uint8Array(((this.n + 9 + 63) >> 6) << 6); coda.set(this.buf.subarray(0, this.n)); coda[this.n] = 0x80;
    const dv = new DataView(coda.buffer); dv.setUint32(coda.length - 8, Math.floor(bit / 2 ** 32)); dv.setUint32(coda.length - 4, bit >>> 0);
    for (let o = 0; o < coda.length; o += 64) this.blocco(coda, o);
    return [...this.h].map((x) => x.toString(16).padStart(8, '0')).join('');
  }
}
const CRC = new Uint32Array(256).map((_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c >>> 0; });
const crcAgg = (c, u8) => { for (let i = 0; i < u8.length; i++) c = CRC[(c ^ u8[i]) & 0xff] ^ (c >>> 8); return c; };
export const shaTesto = (t) => new Sha256().aggiorna(new TextEncoder().encode(t)).esadecimale();
const mb = (b) => (b >= 1e9 ? `${(b / 1e9).toFixed(2).replace('.', ',')} GB` : `${Math.max(0.1, b / 1e6).toFixed(1).replace('.', ',')} MB`);
async function leggiFlusso(stream, ogni) { const r = stream.getReader(); for (;;) { const { done, value } = await r.read(); if (done) return; await ogni(value); } }

// ---- esportazione
export const cartelleSupportate = () => typeof window.showDirectoryPicker === 'function';
export async function esportaCaso(id, stato = () => {}, { radice: dest = null } = {}) {   // 17/12: radice già scelta (casi riservati: tutti i casi nella stessa cartella)
  stato(L('Preparo il pacchetto…', 'Preparing the package…'));
  const p = await A.getJSON(`/api/casi/${encodeURIComponent(id)}/esporta`);
  const tot = p.file.reduce((a, f) => a + f.byte, 0);
  let fatto = 0; const avanza = (n, i) => { fatto += n; stato(L(`Copia del caso ${id}: ${mb(fatto)} di ${mb(tot)} · file ${i + 1} di ${p.file.length}`, `Copying case ${id}: ${mb(fatto)} of ${mb(tot)} · file ${i + 1} of ${p.file.length}`)); };
  const elenco = [];
  if (dest || cartelleSupportate()) {
    const radice = dest || await window.showDirectoryPicker({ id: 'rq-casi', mode: 'readwrite' });
    let nome = id; for (let n = 2; ; n++) { try { await radice.getDirectoryHandle(nome); nome = `${id}-${n}`; } catch { break; } }
    const dir = await radice.getDirectoryHandle(nome, { create: true });
    for (const [i, f] of p.file.entries()) {
      const parti = f.percorso.split('/'); let d = dir; for (const x of parti.slice(0, -1)) d = await d.getDirectoryHandle(x, { create: true });
      const w = await (await d.getFileHandle(parti.at(-1), { create: true })).createWritable();
      const r = await fetch(`/casi/${encodeURIComponent(id)}/${f.percorso}`, { credentials: 'same-origin' });
      if (!r.ok) { await w.abort(); throw new Error(L(`file non scaricato: ${f.percorso} (${r.status})`, `file not downloaded: ${f.percorso} (${r.status})`)); }
      const h = new Sha256(); let n = 0;
      await leggiFlusso(r.body, async (u8) => { h.aggiorna(u8); n += u8.length; await w.write(u8); avanza(u8.length, i); });
      await w.close(); elenco.push({ percorso: f.percorso, byte: n, sha256: h.esadecimale() });
    }
    const man = manifesto(p, elenco);
    const wm = await (await dir.getFileHandle(MANIFESTO, { create: true })).createWritable(); await wm.write(man); await wm.close();
    const wl = await (await dir.getFileHandle('LEGGIMI.txt', { create: true })).createWritable(); await wl.write(leggimi(p)); await wl.close();
    return { cartella: nome, file: elenco.length, byte: fatto, impronta: shaTesto(man) };
  }
  // senza scelta della cartella: zip «stored» (niente compressione: i DICOM lo sono già), costruito a pezzi in un Blob
  if (tot > 2e9) throw new Error(L('Caso troppo grande per il file zip: usa Chrome o Edge, che scrivono direttamente in una cartella.', 'Case too large for a zip file: use Chrome or Edge, which write straight to a folder.'));
  const pezzi = [], centrale = []; let off = 0;
  const aggiungi = (nome, dati, crc) => {
    const n = new TextEncoder().encode(`${id}/${nome}`), lh = new DataView(new ArrayBuffer(30));
    lh.setUint32(0, 0x04034b50, true); lh.setUint16(4, 20, true); lh.setUint16(6, 0x800, true); lh.setUint32(14, crc, true); lh.setUint32(18, dati.size, true); lh.setUint32(22, dati.size, true); lh.setUint16(26, n.length, true);
    pezzi.push(lh.buffer, n, dati); centrale.push({ n, crc, size: dati.size, off }); off += 30 + n.length + dati.size;
  };
  for (const [i, f] of p.file.entries()) {
    const r = await fetch(`/casi/${encodeURIComponent(id)}/${f.percorso}`, { credentials: 'same-origin' });
    if (!r.ok) throw new Error(L(`file non scaricato: ${f.percorso} (${r.status})`, `file not downloaded: ${f.percorso} (${r.status})`));
    const h = new Sha256(), parti = []; let c = 0xffffffff, n = 0;
    await leggiFlusso(r.body, (u8) => { h.aggiorna(u8); c = crcAgg(c, u8); parti.push(u8); n += u8.length; avanza(u8.length, i); });
    aggiungi(f.percorso, new Blob(parti), (c ^ 0xffffffff) >>> 0); elenco.push({ percorso: f.percorso, byte: n, sha256: h.esadecimale() });
  }
  const man = manifesto(p, elenco);
  for (const [nome, t] of [[MANIFESTO, man], ['LEGGIMI.txt', leggimi(p)]]) { const u8 = new TextEncoder().encode(t); aggiungi(nome, new Blob([u8]), (crcAgg(0xffffffff, u8) ^ 0xffffffff) >>> 0); }
  const inizio = off;
  for (const e of centrale) {
    const d = new DataView(new ArrayBuffer(46)); d.setUint32(0, 0x02014b50, true); d.setUint16(4, 20, true); d.setUint16(6, 20, true); d.setUint16(8, 0x800, true);
    d.setUint32(16, e.crc, true); d.setUint32(20, e.size, true); d.setUint32(24, e.size, true); d.setUint16(28, e.n.length, true); d.setUint32(42, e.off, true);
    pezzi.push(d.buffer, e.n); off += 46 + e.n.length;
  }
  const fine = new DataView(new ArrayBuffer(22)); fine.setUint32(0, 0x06054b50, true); fine.setUint16(8, centrale.length, true); fine.setUint16(10, centrale.length, true);
  fine.setUint32(12, off - inizio, true); fine.setUint32(16, inizio, true); pezzi.push(fine.buffer);
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob(pezzi, { type: 'application/zip' })); a.download = `${id}.zip`; document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 60e3);
  return { zip: `${id}.zip`, file: elenco.length, byte: fatto, impronta: shaTesto(man) };
}
function manifesto(p, elenco) {
  return JSON.stringify({ formato: p.formato, versione: p.versione, id: p.id, esportato: p.esportato, da: location.host, caso: p.caso, serie: p.serie, file: elenco }, null, 1);
}
function leggimi(p) {
  return `${L('Caso clinico esportato da', 'Clinical case exported from')} ${location.host} (radio-quiz) — ${p.esportato}\n${L('Codice', 'Code')}: ${p.id}\n\n`
    + L('Questa cartella si reimporta sulla piattaforma (Gestione → Importa casi da disco, oppure nella sezione Concorsi).\n'
      + 'radio-quiz-caso.json contiene il caso con le soluzioni e l\'impronta SHA-256 di ogni file: all\'importazione i file\n'
      + 'vengono ricontrollati e un file cambiato blocca l\'importazione. Contiene le risposte corrette: custodiscila.\n',
    'Re-import this folder on the platform (Management → Import cases from disk, or in the Competitions section).\n'
      + 'radio-quiz-caso.json holds the case with its answers and the SHA-256 of every file: on import every file is\n'
      + 'checked again and a changed file stops the import. It contains the correct answers: keep it safe.\n');
}

// ---- importazione: scelta della cartella (una cartella di caso o una che ne contiene più d'una, per es. la chiavetta)
// voci: Map percorso relativo → { size, apri(): Promise<File> }
async function vociDaCartella(dir, pref = '', out = new Map(), prof = 0) {
  for await (const [nome, h] of dir.entries()) {
    if (nome.startsWith('.')) continue;
    const rel = pref + nome;
    if (h.kind === 'directory') { if (prof < 8) await vociDaCartella(h, rel + '/', out, prof + 1); }
    else { const f = await h.getFile(); out.set(rel, { size: f.size, apri: async () => f }); }
  }
  return out;
}
const vociDaFile = (files) => new Map([...files].map((f) => [f.webkitRelativePath || f.name, { size: f.size, apri: async () => f }]));
export async function scegliOrigine() {
  if (cartelleSupportate()) return vociDaCartella(await window.showDirectoryPicker({ id: 'rq-casi', mode: 'read' }));
  return new Promise((ok, ko) => {
    const i = document.createElement('input'); i.type = 'file'; i.webkitdirectory = true; i.multiple = true;
    i.onchange = () => (i.files.length ? ok(vociDaFile(i.files)) : ko(new Error(L('nessuna cartella scelta', 'no folder chosen')))); i.click();
  });
}
// pacchetti trovati nella cartella scelta (anche annidati, per es. CHIAVETTA/concorso/caso-…/radio-quiz-caso.json)
export async function trovaPacchetti(voci) {
  const out = [];
  for (const [rel, v] of voci) {
    if (rel.split('/').pop() !== MANIFESTO) continue;
    const base = rel.slice(0, -MANIFESTO.length), testo = await (await v.apri()).text();
    let m; try { m = JSON.parse(testo); } catch { out.push({ base, errore: L('manifesto illeggibile', 'unreadable manifest') }); continue; }
    if (m.formato !== 'radio-quiz-caso' || !Array.isArray(m.file) || !m.caso) { out.push({ base, errore: L('non è un caso di radio-quiz', 'not a radio-quiz case') }); continue; }
    out.push({ base, m, impronta: shaTesto(testo), titolo: m.caso.titolo || m.id, byte: m.file.reduce((a, f) => a + (f.byte || 0), 0), vetrino: (m.serie || []).some((s) => s.tipo === 'vetrino') });
  }
  return out.sort((a, b) => a.base.localeCompare(b.base));
}
// controllo di un pacchetto: ogni file presente, stessa dimensione, stessa impronta; intestazioni DICOM pulite
export async function controllaPacchetto(pk, voci, stato = () => {}) {
  const tot = pk.byte; let fatto = 0;
  const anon = await A.modAnon().catch(() => null);
  for (const [i, f] of pk.m.file.entries()) {
    const v = voci.get(pk.base + f.percorso);
    if (!v) throw new Error(L(`manca il file ${f.percorso}`, `missing file ${f.percorso}`));
    if (v.size !== f.byte) throw new Error(L(`${f.percorso}: dimensione diversa da quella esportata (file alterato o incompleto)`, `${f.percorso}: size differs from the export (altered or incomplete file)`));
    const file = await v.apri(), h = new Sha256(), dicom = /\.dcm$/i.test(f.percorso) && file.size <= 80e6, pezzi = [];
    await leggiFlusso(file.stream(), (u8) => { h.aggiorna(u8); if (dicom) pezzi.push(u8); fatto += u8.length;
      stato(L(`Controllo dei file di «${pk.titolo}»: ${mb(fatto)} di ${mb(tot)} · file ${i + 1} di ${pk.m.file.length}`, `Checking the files of «${pk.titolo}»: ${mb(fatto)} of ${mb(tot)} · file ${i + 1} of ${pk.m.file.length}`)); });
    if (h.esadecimale() !== f.sha256) throw new Error(L(`${f.percorso}: impronta SHA-256 diversa (file alterato)`, `${f.percorso}: SHA-256 differs (altered file)`));
    if (dicom && anon?.verifica) {
      let p = null; try { p = anon.verifica(new Uint8Array(await new Blob(pezzi).arrayBuffer()), new Set()); } catch {}
      if (p) throw new Error(L(`${f.percorso}: intestazione non anonima (${p})`, `${f.percorso}: header not anonymous (${p})`));
    }
  }
}
const inviaFile = (url, corpo, avanza) => new Promise((ok, ko) => {
  const x = new XMLHttpRequest(); x.open('PUT', url); x.setRequestHeader('Content-Type', 'application/octet-stream');
  x.upload.onprogress = (e) => { if (e.lengthComputable) avanza(e.loaded); };
  x.onload = () => (x.status >= 200 && x.status < 300 ? ok() : ko(new Error(`HTTP ${x.status}`))); x.onerror = () => ko(new Error(L('connessione interrotta', 'connection lost'))); x.send(corpo);
});
// importa un pacchetto già controllato: il server dà il codice (nei concorsi conc-<codice>-NN) e gli URL per i file
export async function importaPacchetto(pk, voci, { concorso = '' } = {}, stato = () => {}) {
  const prep = await A.postJSON('/api/importa/prepara', { id: pk.m.id, titolo: pk.titolo, ...(concorso ? { concorso } : {}) });
  const id = prep.id, percorsi = pk.m.file.map((f) => f.percorso), tot = pk.byte;
  try {
    let fatto = 0;
    for (let i = 0; i < percorsi.length; i += 300) {
      const { urls } = await A.postJSON(`/api/importa/${encodeURIComponent(id)}/url`, { files: percorsi.slice(i, i + 300) });
      for (const [j, f] of percorsi.slice(i, i + 300).entries()) {
        const file = await voci.get(pk.base + f).apri();
        for (let t = 1; ; t++) {
          try { await inviaFile(urls[f], file, (n) => stato(L(`Caricamento di «${pk.titolo}»: ${mb(fatto + n)} di ${mb(tot)} · file ${i + j + 1} di ${percorsi.length}`, `Uploading «${pk.titolo}»: ${mb(fatto + n)} of ${mb(tot)} · file ${i + j + 1} of ${percorsi.length}`))); break; }
          catch (e) { if (t >= 3) throw e; await new Promise((r) => setTimeout(r, 1500 * t)); }
        }
        fatto += file.size;
      }
    }
    stato(L(`Il server ricontrolla «${pk.titolo}»…`, `The server is checking «${pk.titolo}»…`));
    const r = await A.postJSON(`/api/importa/${encodeURIComponent(id)}/fine`, { caso: pk.m.caso, serie: pk.m.serie, file: pk.m.file.map(({ percorso, byte }) => ({ percorso, byte })), impronta: pk.impronta, ...(concorso ? { concorso } : {}) });
    return { id, ...r };
  } catch (e) {
    await A.postJSON(`/api/importa/${encodeURIComponent(id)}/annulla`, { serie: pk.m.serie }).catch(() => {});
    throw e;
  }
}
const esc = (s) => A.esc(s);
// pagina «Importa casi da disco» (Gestione): sceglie la cartella, elenca i pacchetti, controlla e importa
export async function apriImporta(corpo) {
  corpo.innerHTML = `<div class="pk"><h2>${L('Importa casi da disco', 'Import cases from disk')}</h2>
    <p class="muted">${L('Scegli la cartella di un caso esportato o una cartella che ne contiene più d\'uno (per esempio la chiavetta USB). Ogni file viene ricontrollato con la sua impronta SHA-256; i casi importati restano in bozza, «da controllare», finché non li pubblichi.',
      'Choose the folder of an exported case or a folder holding several (for example the USB drive). Every file is checked against its SHA-256; imported cases stay in draft, «to be checked», until you publish them.')}</p>
    <p><button type="button" class="primary" id="pk-scegli">📂 ${L('Scegli la cartella', 'Choose the folder')}</button></p><div id="pk-lista"></div><p id="pk-stato" class="small" aria-live="polite"></p></div>`;
  const st = corpo.querySelector('#pk-stato'), stato = (t, cl = '') => { st.innerHTML = t; st.className = 'small ' + cl; };
  corpo.querySelector('#pk-scegli').onclick = async () => {
    try {
      const voci = await scegliOrigine(), pk = await trovaPacchetti(voci);
      const lista = corpo.querySelector('#pk-lista');
      if (!pk.length) { lista.innerHTML = `<p>${L('Nessun caso esportato in questa cartella (manca radio-quiz-caso.json).', 'No exported case in this folder (radio-quiz-caso.json missing).')}</p>`; return; }
      lista.innerHTML = `<ul class="pk-casi">${pk.map((p, i) => `<li><label><input type="checkbox" data-i="${i}" ${p.errore ? 'disabled' : 'checked'}> <b>${esc(p.titolo || p.base)}</b> <span class="muted small">${esc(p.base || '')} · ${p.errore ? esc(p.errore) : `${p.m.file.length} file, ${mb(p.byte)}${p.vetrino ? L(', con vetrino', ', with slide') : ''}`}</span></label></li>`).join('')}</ul>
        <p><button type="button" class="primary" id="pk-importa">${L('Controlla e importa', 'Check and import')}</button></p>`;
      lista.querySelector('#pk-importa').onclick = async (ev) => {
        ev.target.disabled = true; const fatti = [];
        try {
          for (const el of lista.querySelectorAll('input:checked')) { const p = pk[+el.dataset.i]; await controllaPacchetto(p, voci, stato); const r = await importaPacchetto(p, voci, {}, stato); fatti.push([p, r]); el.disabled = true; el.checked = false; }
          stato(`✓ ${L('Importati', 'Imported')}: ${fatti.map(([p, r]) => `<a href="#/editor/${encodeURIComponent(r.id)}">${esc(p.titolo)}</a>`).join(', ')}. ${L('Restano in bozza, da controllare.', 'They stay in draft, to be checked.')}`, 'ok');
        } catch (e) { if (!(e instanceof A.NonAutorizzato)) stato(`${L('Importazione interrotta', 'Import stopped')}: ${esc(e.message)}${fatti.length ? ` · ${L('già importati', 'already imported')}: ${fatti.length}` : ''}`, 'errore'); }
        finally { ev.target.disabled = false; }
      };
    } catch (e) { if (e?.name !== 'AbortError') stato(esc(e.message), 'errore'); }
  };
}
