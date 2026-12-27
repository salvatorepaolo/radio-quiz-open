// SPDX-License-Identifier: EUPL-1.2
// Compressione senza perdita dei DICOM nel browser di chi carica (27/12/2026): JPEG Lossless, processo 14, predittore 1 (SV1),
// 1.2.840.10008.1.2.4.70, la stessa sintassi di strumenti/comprimi.py e di molti PACS. Metodo: ITU-T T.81 (ISO/IEC 10918-1), allegato H per
// la predizione e K.2 per le tabelle di Huffman, calcolate su ogni immagine; incapsulamento secondo DICOM PS3.5, A.4.
// Ogni immagine compressa si decodifica di nuovo e si confronta byte per byte: se qualcosa non torna, il file resta com'era.
// Usa dicomParser (globale), come anonimizza.js. Lavora sul file già anonimo: l'intestazione non guadagna campi.
import { Decoder } from './lib/lossless-min.js';
export const TS_SV1 = '1.2.840.10008.1.2.4.70';
const NATIVE = { '1.2.840.10008.1.2': false, '1.2.840.10008.1.2.1': true };   // valore: VR esplicito
const VR_LUNGHI = new Set(['OB', 'OD', 'OF', 'OL', 'OV', 'OW', 'SQ', 'SV', 'UC', 'UN', 'UR', 'UT', 'UV']);
// VR dei campi che restano nel file anonimo, per i file a VR implicito (il JPEG chiede il VR esplicito). Un campo che non è qui: niente compressione
// (dal dizionario di pydicom, PS3.6; XS = US oppure SS, secondo i pixel)
const VR = {};
for (const [vr, l] of Object.entries({
  AS: '00101010',
  AT: '00280009 0028000a 00280066 00280404 00280702 00280721',
  CS: '00080005 00080008 00080060 00080068 00100040 00120062 00180015 00180020 00180021 00180022 00180023 00185100 00185101 00200020 00200060 00200062 00280004 00280040 00280051 00280060 00280065 00280090 00280300 00280301 00280302 00280303 00280701 00280a02 00281040 00281056 00281080 00281090 00281300 00281350 0028135a 00281402 00281405 0028140d 0028140e 0028140f 00281410 00282002 00282110 00282114 00286023 00286101 00287006 00287013 00287014 00287019 00287021 00287025 00287026 00287029 0028702b 00289003 00289108 00289235 00289444 00289446 00289454 00289474 00289537',
  DA: '00080020 00080021 00080022 00080023 00100030',
  DS: '00180050 00180060 00180080 00180081 00180082 00180083 00180084 00180087 00180088 00180095 00181164 00181314 00200032 00200037 00201041 00280030 00280031 00280032 00281050 00281051 00281052 00281053 00282112 00289520',
  DT: '0008002a',
  FD: '00280123 00280125 00281231 00281232 00281406',
  FL: '00280122 00280124 00286114 00287018 0028701a 0028701d 0028701e 0028701f 00289411 00289445 00289478',
  IS: '00180086 00180091 00181150 00181151 00181152 00200011 00200012 00200013 00280008 00280034',
  LO: '00081030 0008103e 00100020 00120063 00180010 00201040 00280050 0028005f 00280062 00280400 00280401 00280403 00280700 00280a04 00281054 00281055 00283003 00283004 00286022 00287005 00287007 0028700d 00287020 0028702a',
  LT: '00204000 00284000',
  OB: '00280020 00282000',
  OW: '00281201 00281202 00281203 00281204 00281211 00281212 00281213 00281221 00281222 00281223 00281224 00281408',
  PN: '00100010',
  SH: '00181210 00280061 00280063 00287004 0028700c',
  SS: '00281041 00286120 00289503',
  ST: '00082111 00281351 00286190',
  TM: '00080030 00080031 00080032 00080033',
  UI: '00080016 00080018 0020000d 0020000e 00200052 00280304 00281199 00281214',
  UL: '00289001 00289002',
  UR: '00287fe0',
  US: '00280002 00280003 00280005 00280006 00280010 00280011 00280012 00280014 00280068 00280069 00280070 00280080 00280081 00280082 00280091 00280092 00280093 00280094 00280100 00280101 00280102 00280103 00280200 00280402 00280710 00280720 00280722 00280730 00280740 00281104 00281403 00281407 00286010 00286020 00286030 00286040 00286102 00286110 00286112 00287001 00287002 00287003 00287009 0028700b 0028700e 00287017 0028701b 00289099 00289416 00289506 00289507',
  XS: '00280071 00280104 00280105 00280106 00280107 00280108 00280109 00280110 00280111 00280120 00280121 00281100 00281101 00281102 00281103 00281111 00281112 00281113 00283002',
})) for (const t of l.split(' ')) VR['x' + t] = vr;

// ---- tabella di Huffman ottima, codici di al più 16 bit e mai tutti a uno (T.81, K.2)
function tabella(freq17) {
  const freq = [...freq17, 1], n = freq.length, dim = new Array(n).fill(0), altri = new Array(n).fill(-1);
  for (;;) {
    let a = -1, b = -1;
    for (let i = 0; i < n; i++) if (freq[i] && (a < 0 || freq[i] <= freq[a])) a = i;
    for (let i = 0; i < n; i++) if (freq[i] && i !== a && (b < 0 || freq[i] <= freq[b])) b = i;
    if (b < 0) break;
    freq[a] += freq[b]; freq[b] = 0;
    for (dim[a]++; altri[a] >= 0; dim[a]++) a = altri[a];
    altri[a] = b;
    for (dim[b]++; altri[b] >= 0; dim[b]++) b = altri[b];
  }
  const bits = new Array(33).fill(0); for (const d of dim) if (d) bits[d]++;
  for (let i = 32; i > 16; i--) while (bits[i] > 0) { let j = i - 2; while (!bits[j]) j--; bits[i] -= 2; bits[i - 1]++; bits[j + 1] += 2; bits[j]--; }
  let u = 16; while (!bits[u]) u--; bits[u]--;
  const valori = []; for (let l = 1; l <= 32; l++) for (let i = 0; i < n - 1; i++) if (dim[i] === l) valori.push(i);
  const codice = new Uint32Array(17), lung = new Uint8Array(17);
  let c = 0, k = 0; for (let l = 1; l <= 16; l++) { for (let i = 0; i < bits[l]; i++) { codice[valori[k]] = c++; lung[valori[k++]] = l; } c <<= 1; }
  return { bits: bits.slice(1, 17), valori, codice, lung };
}

/** Flusso JPEG Lossless SV1. pix: Uint8Array o Uint16Array (canali interlacciati); prec: 8 o 16. */
export function codificaSV1(pix, cols, rows, canali = 1, prec = 16, giro = 0) {
  const n = cols * rows * canali, riga = cols * canali, primo = 1 << (prec - 1), diff = new Int32Array(n), freq = new Array(17).fill(0);
  for (let y = 0, i = 0; y < rows; y++) for (let x = 0; x < riga; x++, i++) {
    const p = x >= canali ? pix[i - canali] : y ? pix[i - riga] : primo;
    let d = (pix[i] - p) & 0xffff; if (d > 32768) d -= 65536;          // differenza modulo 65536, tra -32767 e 32768
    diff[i] = d; freq[32 - Math.clz32(d < 0 ? -d : d)]++;
  }
  if (giro) for (let s = 0; s < 17; s++) freq[s] += Math.ceil(giro * giro * n / 200);   // tabella un po' diversa (vedi comprimiPixel)
  const t = tabella(freq);
  let bit = 0; for (let s = 0; s < 17; s++) bit += freq[s] * (t.lung[s] + (s === 16 ? 0 : s));
  const out = new Uint8Array(Math.ceil(bit / 8) * 2 + 200); let o = 0;
  const b = (...v) => { for (const x of v) out[o++] = x; }, w = (v) => b(v >> 8, v & 255);
  b(0xff, 0xd8, 0xff, 0xc3); w(8 + 3 * canali); b(prec); w(rows); w(cols); b(canali);
  const id = canali === 3 ? [82, 71, 66] : [1];                          // «R», «G», «B»: nessuna trasformazione del colore
  for (const k of id) b(k, 0x11, 0);
  b(0xff, 0xc4); w(19 + t.valori.length); b(0, ...t.bits, ...t.valori);
  b(0xff, 0xda); w(6 + 2 * canali); b(canali); for (const k of id) b(k, 0); b(1, 0, 0);
  let acc = 0, na = 0;
  const metti = (v, l) => { acc = (acc << l) | v; na += l; while (na >= 8) { const x = (acc >>> (na - 8)) & 255; out[o++] = x; if (x === 255) out[o++] = 0; na -= 8; } acc &= (1 << na) - 1; };
  for (let i = 0; i < n; i++) {
    const d = diff[i], s = 32 - Math.clz32(d < 0 ? -d : d);
    metti(t.codice[s], t.lung[s]);
    if (s && s < 16) metti(d < 0 ? d + (1 << s) - 1 : d, s);
  }
  if (na) metti((1 << (8 - na)) - 1, 8 - na);
  b(0xff, 0xd9);
  return out.subarray(0, o);
}

/** Come sopra, ma riletto con il decodificatore del visualizzatore: torna solo se è identico. A colori quel decodificatore perde a volte
 *  l'ultimo pixel (dipende da quanti bit restano in coda): si riprova con tabelle leggermente diverse, sempre valide. */
export function comprimiPixel(pix, cols, rows, canali, prec) {
  const orig = new Uint8Array(pix.buffer, pix.byteOffset, pix.byteLength);
  for (let giro = 0; giro < 8; giro++) {
    const jpg = codificaSV1(pix, cols, rows, canali, prec, giro), r = new Decoder().decompress(jpg.slice().buffer, 0, jpg.length);
    const v = r.buffer ? new Uint8Array(r.buffer, r.byteOffset, r.byteLength) : new Uint8Array(r);
    let i = 0; while (i < orig.length && v[i] === orig[i]) i++;
    if (i === orig.length) return jpg;
  }
  return null;
}
const testo = (ds, t) => (ds.string(t) || '').replace(/\0/g, '').trim();
/** File DICOM non compresso → lo stesso file in JPEG Lossless SV1. Restituisce il file di partenza se non si può o non conviene. */
export function comprimiDicom(u8) {
  try { return prova(u8) || u8; } catch { return u8; }
}
function prova(u8) {
  const ds = dicomParser.parseDicom(u8), ts = testo(ds, 'x00020010'), el = ds.elements.x7fe00010;
  if (!(ts in NATIVE) || !el || el.encapsulatedPixelData || (parseInt(testo(ds, 'x00280008')) || 1) > 1) return null;
  const rows = ds.uint16('x00280010'), cols = ds.uint16('x00280011'), canali = ds.uint16('x00280002') || 1, bit = ds.uint16('x00280100'), fot = testo(ds, 'x00280004').toUpperCase();
  if (!(canali === 1 && /^MONOCHROME[12]$/.test(fot) && (bit === 8 || bit === 16)) && !(canali === 3 && fot === 'RGB' && bit === 8 && !ds.uint16('x00280006'))) return null;
  const nb = rows * cols * canali * (bit / 8); if (!nb || el.length < nb) return null;
  const grezzi = u8.slice(el.dataOffset, el.dataOffset + nb), pix = bit === 8 ? grezzi : new Uint16Array(grezzi.buffer);
  const jpg = comprimiPixel(pix, cols, rows, canali, bit);
  if (!jpg || jpg.length >= nb * 0.95) return null;                        // non torna identica, o non conviene
  // stesso file, campo per campo, con VR esplicito e pixel incapsulati
  const esplicito = NATIVE[ts], segno = ds.uint16('x00280103') === 1, parti = [new Uint8Array(128), Uint8Array.of(68, 73, 67, 77)], meta = [], corpo = [];
  const campo = (tag, vr, val) => {
    const lungo = VR_LUNGHI.has(vr), h = new DataView(new ArrayBuffer(lungo ? 12 : 8));
    h.setUint16(0, parseInt(tag.slice(1, 5), 16), true); h.setUint16(2, parseInt(tag.slice(5, 9), 16), true); h.setUint8(4, vr.charCodeAt(0)); h.setUint8(5, vr.charCodeAt(1));
    if (lungo) h.setUint32(8, val === null ? 0xffffffff : val.length, true); else { if (val.length > 65534) throw new Error('campo troppo lungo'); h.setUint16(6, val.length, true); }
    return val === null ? [new Uint8Array(h.buffer)] : [new Uint8Array(h.buffer), val];
  };
  for (const tag of Object.keys(ds.elements).sort()) {
    const e = ds.elements[tag]; if (tag === 'x00020000' || tag === 'x7fe00010') continue;
    if (e.items || e.vr === 'SQ' || tag > 'x7fe00010') return null;
    const val = u8.subarray(e.dataOffset, e.dataOffset + e.length);
    if (tag.startsWith('x0002')) { meta.push(...(tag === 'x00020010' ? campo(tag, 'UI', new TextEncoder().encode(TS_SV1 + (TS_SV1.length % 2 ? '\0' : ''))) : campo(tag, e.vr, val))); continue; }
    let vr = esplicito ? e.vr : VR[tag]; if (!vr) return null; if (vr === 'XS') vr = segno ? 'SS' : 'US';
    corpo.push(...campo(tag, vr, val));
  }
  const pari = jpg.length + (jpg.length % 2), voce = new Uint8Array(16), d = new DataView(voce.buffer);
  d.setUint32(0, 0xe000fffe, true); d.setUint32(8, 0xe000fffe, true); d.setUint32(12, pari, true);   // tabella degli offset vuota, poi il fotogramma
  corpo.push(...campo('x7fe00010', 'OB', null), voce, jpg, ...(pari > jpg.length ? [new Uint8Array(1)] : []), Uint8Array.of(0xfe, 0xff, 0xdd, 0xe0, 0, 0, 0, 0));
  const lm = new Uint8Array(4); new DataView(lm.buffer).setUint32(0, meta.reduce((s, x) => s + x.length, 0), true);
  parti.push(...campo('x00020000', 'UL', lm), ...meta, ...corpo);
  const out = new Uint8Array(parti.reduce((s, x) => s + x.length, 0)); let o = 0; for (const x of parti) { out.set(x, o); o += x.length; }
  return out;
}
