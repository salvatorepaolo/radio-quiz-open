// copione.mjs (31/12/2026): elenco di tutte le battute dette ad alta voce nei giochi (medico e TSRM), con chi parla e come. Lo legge registra.py.
// uso: node copione.mjs <cartella web> <uscita.json>
import fs from 'node:fs'; import path from 'node:path'; import { pathToFileURL } from 'node:url';
const W = path.resolve(process.argv[2]) + '/', dove = (f) => import(pathToFileURL(W + f).href);
globalThis.document ??= { documentElement: { lang: 'it' }, body: { classList: { toggle() {}, remove() {} } } };
const [I, T, TT, D, S, V] = await Promise.all(['imprevisti.js', 'tsrm-dati.js', 'turno-tsrm.js', 'turno-dati.js', 'turno-telefono.js', 'voci-chiave.js'].map(dove)); TT.carica();
const righe = new Map(), LING = ['it', 'en'], tra = (t) => { const m = [...t.matchAll(/[«"]([^«»"]+)[»"]/g)].map((x) => x[1]); return m.join(' '); };
const metti = (grezzo, k, x) => { const c = V.chiaveVoce(grezzo, k), p = righe.get(c); if (p && p.testo !== x.testo) throw new Error(`chiave doppia ${c}: ${p.testo} / ${x.testo}`); righe.set(c, { chiave: c, lingua: LING[k], ...x }); };
// imprevisti e conseguenze: parla la figura in scena
for (const x of [...I.IMPREVISTI, ...T.TSRM, ...D.SEGUITI, ...TT.SEGUITI_TSRM]) for (const k of [0, 1]) {
  let t = I.testoDi(x, k); if (/\{evento\}/.test(x.testo[k])) t = x.testo[k].replace(/: [«“"]\{evento\}[»”"]/, '').replace(/[«“"]\{evento\}[»”"]/, k ? 'earlier' : 'prima');
  metti(x.testo[0], k, { testo: t, chi: x.chi || 'tsrm', donna: I.personaDi(x) ? 1 : 0, cat: x.cat || '', fx: x.fx || '', id: x.id });
}
// telefono: si dice solo la battuta tra virgolette; niente voce se non parla nessuno (musica d'attesa)
const tel = (r, donna, id, extra = {}) => { for (const k of [0, 1]) { const g = I.conReparto(r[k], k, r[0]), t = tra(g) || ''; if (t) metti(r[0], k, { testo: t, chi: 'telefono', donna: donna ? 1 : 0, cat: '', tel: 1, prefisso: r[1].split(/[:"]/)[0].trim(), id, ...extra }); } };
for (const x of [...D.TELEFONATE_VERE, ...TT.TELEFONATE_TSRM]) { const d = I.voceDonna(x.t[0]); tel(x.t, d, x.id); const s = S.SEGUITI_TELEFONO[x.id]; tel(s.si, I.voceDonna(s.si[0], x.t[0]), x.id + '-si', { umore: 1 }); tel(s.no, I.voceDonna(s.no[0], x.t[0]), x.id + '-no', { umore: -1 }); }
[...I.TELEFONATE, ...TT.BATTUTE_TSRM].forEach((x, i) => tel(x, I.voceDonna(x[0]), 'b' + i, { scherzo: 1 }));
const l = [...righe.values()]; fs.writeFileSync(process.argv[3], JSON.stringify(l, null, 1)); console.log(l.length, 'battute', l.reduce((s, x) => s + x.testo.length, 0), 'caratteri');
