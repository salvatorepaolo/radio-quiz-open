// copione.mjs (31/12/2026): elenco di tutte le battute dette ad alta voce nei giochi (medico e TSRM), con chi parla e come. Lo legge registra.py.
// uso: node copione.mjs <cartella web> <uscita.json>
import fs from 'node:fs'; import path from 'node:path'; import { pathToFileURL } from 'node:url';
const W = path.resolve(process.argv[2]) + '/', dove = (f) => import(pathToFileURL(W + f).href);
globalThis.document ??= { addEventListener() {}, querySelectorAll: () => [], documentElement: { lang: 'it' }, body: { classList: { toggle() {}, remove() {} } } };
globalThis.window ??= { addEventListener() {} };
const [I, T, TT, D, S, V] = await Promise.all(['imprevisti.js', 'tsrm-dati.js', 'turno-tsrm.js', 'turno-dati.js', 'turno-telefono.js', 'voci-chiave.js'].map(dove)); TT.carica();
const righe = new Map(), LING = ['it', 'en'];
// solo le parole dette al telefono: le virgolette dentro la battuta («Ho letto «massa»…») ne fanno parte
const fuori = (t) => { const o = []; let p = 0, s = ''; for (const c of t) { if (c === '«') { if (p++ === 0) s = ''; } else if (c === '»') { if (--p === 0) o.push(s); } else if (p) s += c; } return o; };
const tra = (t, it = t) => { const o = fuori(it); if (/«/.test(t)) return fuori(t).join(' '); if (o.length === 1 && /"/.test(t)) return t.slice(t.indexOf('"') + 1, t.lastIndexOf('"')).replace(/"/g, ''); return [...t.matchAll(/"([^"]+)"/g)].map((x) => x[1]).join(' '); };
const metti = (grezzo, k, x) => { const c = V.chiaveVoce(grezzo, k), p = righe.get(c); if (p && p.testo !== x.testo) throw new Error(`chiave doppia ${c}: ${p.testo} / ${x.testo}`); righe.set(c, { chiave: c, lingua: LING[k], ...x }); };
// imprevisti e conseguenze: parla la figura in scena
for (const x of [...I.IMPREVISTI, ...T.TSRM, ...D.SEGUITI, ...TT.SEGUITI_TSRM]) for (const k of [0, 1]) {
  let t = I.testoDi(x, k); if (/\{evento\}/.test(x.testo[k])) t = x.testo[k].replace(/: [«“"]\{evento\}[»”"]/, '').replace(/[«“"]\{evento\}[»”"]/, k ? 'earlier' : 'prima');
  metti(x.testo[0], k, { testo: t, chi: x.chi || 'tsrm', donna: I.personaDi(x) ? 1 : 0, cat: x.cat || '', fx: x.fx || '', id: x.id });
}
// telefono: si dice solo la battuta tra virgolette; niente voce se non parla nessuno (musica d'attesa)
const tel = (r, donna, id, extra = {}) => { for (const k of [0, 1]) { const g = I.conReparto(r[k], k, r[0]), t = tra(g, r[0]) || ''; if (t) metti(r[0], k, { testo: t, chi: 'telefono', donna: donna ? 1 : 0, cat: '', tel: 1, prefisso: r[1].split(/[:"]/)[0].trim(), id, ...extra }); } };
for (const x of [...D.TELEFONATE_VERE, ...TT.TELEFONATE_TSRM]) { const d = I.voceDonna(x.t[0]); tel(x.t, d, x.id); const s = S.SEGUITI_TELEFONO[x.id]; tel(s.si, I.voceDonna(s.si[0], x.t[0]), x.id + '-si', { umore: 1 }); tel(s.no, I.voceDonna(s.no[0], x.t[0]), x.id + '-no', { umore: -1 }); }
[...I.TELEFONATE, ...TT.BATTUTE_TSRM].forEach((x, i) => tel(x, I.voceDonna(x[0]), 'b' + i, { scherzo: 1 }));
// 31/12, seconda parte: urgenze, storia, guasti e seguiti al telefono (moduli caricati solo dentro il turno)
const [NI, U, GU, SG] = await Promise.all(['turno-urgenze-imprevisti.js', 'turno-urgenze.js', 'turno-guasti.js', 'turno-seguiti.js'].map(dove)), gia = new Set(Object.keys(S.SEGUITI_TELEFONO).filter((id) => !/^st-/.test(id))); void U;
for (const x of [...NI.NUOVI, ...NI.SEGUITI_NUOVI, ...GU.GUASTI_MEDICO, ...GU.RIPARTENZE_MEDICO, ...GU.GUASTI_TSRM, ...GU.RIPARTENZE_TSRM]) for (const k of [0, 1]) metti(x.testo[0], k, { testo: I.testoDi(x, k), chi: x.chi || 'tsrm', donna: I.personaDi(x) ? 1 : 0, cat: x.cat || '', fx: x.fx || '', id: x.id });
GU.registraGuasti(I.titoloImprevisto); SG.registraSeguiti();
for (const [id, s] of Object.entries(S.SEGUITI_TELEFONO)) if (!gia.has(id)) { tel(s.si, I.voceDonna(s.si[0]), id + '-si', { umore: 1 }); if (s.no && s.no !== s.si) tel(s.no, I.voceDonna(s.no[0]), id + '-no', { umore: -1 }); }
const l = [...righe.values()]; fs.writeFileSync(process.argv[3], JSON.stringify(l, null, 1)); console.log(l.length, 'battute', l.reduce((s, x) => s + x.testo.length, 0), 'caratteri');
