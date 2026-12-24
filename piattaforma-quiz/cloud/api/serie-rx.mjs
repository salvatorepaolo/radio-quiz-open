// SPDX-License-Identifier: EUPL-1.2
// «Radiografie in serie» (24/12/2026): risultati salvati nell'account, visibili solo a chi li ha fatti.
// Il server non ha le radiografie: riceve l'esito di ogni risposta e rifà i conteggi. Non valgono punti, badge, classifiche o attestati.
export const LUNGHE = { a: 20, b: 12 }, AL_GIORNO = 100;
const ESITI = new Set(['vp', 'vn', 'fp', 'fn', 'altrove']), IA = new Set(['VP', 'VN', 'FP', 'FN']);
const giusto = (g) => g === 'vp' || g === 'vn', normale = (g) => g === 'vn' || g === 'fp';
const conta = (l, f) => l.filter(f).length;
// null se la serie non è valida: lunghezza, codici, radiografie ripetute, esiti che si contraddicono
export function leggiSerie(d) {
  const modo = d?.modo, l = d?.risposte;
  if (!Object.hasOwn(LUNGHE, String(modo)) || !Array.isArray(l) || l.length !== LUNGHE[modo]) return null;
  const visti = new Set(), out = [];
  for (const r of l) {
    if (!r || !/^r\d{3}$/.test(String(r.f)) || visti.has(r.f) || !ESITI.has(r.g)) return null;
    visti.add(r.f);
    if (modo === 'a') { out.push({ f: r.f, g: r.g }); continue; }
    if (!ESITI.has(r.g0) || !IA.has(r.ia)) return null;
    const n = r.ia === 'VN' || r.ia === 'FP';
    if (normale(r.g) !== n || normale(r.g0) !== n) return null;
    out.push({ f: r.f, g: r.g, g0: r.g0, ia: r.ia });
  }
  return { modo, risposte: out };
}
export function conteggi(e) {
  const l = e.risposte, n = l.length, giuste = conta(l, (r) => giusto(r.g));
  if (e.modo === 'a') { const f = conta(l, (r) => !normale(r.g)); return { n, f, vp: conta(l, (r) => r.g === 'vp'), vn: conta(l, (r) => r.g === 'vn'), giuste }; }
  const sb = l.filter((r) => r.ia === 'FP' || r.ia === 'FN'), ingannato = (r) => giusto(r.g0) && !giusto(r.g);
  return { n, prima: conta(l, (r) => giusto(r.g0)), giuste, aiuti: conta(l, (r) => !giusto(r.g0) && giusto(r.g)), inganni: conta(l, ingannato), iaSbaglia: sb.length, resisti: conta(sb, (r) => !ingannato(r)) };
}
export function riassuntoSerie(righe) {
  const ord = [...righe].sort((x, y) => String(x.data).localeCompare(String(y.data))), out = {};
  for (const m of ['a', 'b']) {
    const l = ord.filter((e) => e.modo === m).map((e) => ({ data: e.data, ...conteggi(e) }));
    if (!l.length) { out[m] = null; continue; }
    const t = { serie: l.length }; for (const x of l) for (const [k, v] of Object.entries(x)) if (k !== 'data') t[k] = (t[k] || 0) + v;
    out[m] = { ...t, ultime: l.slice(-12) };
  }
  // le ultime viste, dalla più vecchia: così la serie dopo propone radiografie nuove anche da un altro dispositivo
  out.visti = [...new Set(ord.flatMap((e) => e.risposte.map((r) => r.f)).reverse())].slice(0, 150).reverse();
  return out;
}
export async function gestisciSerie({ metodo, dati, io, M, json }) {
  if (!io) return metodo === 'GET' ? json(200, { accesso: false }) : json(401, { errore: 'accesso richiesto' });
  if (io.id === 'admin' || !M.serieRxDi) return metodo === 'GET' ? json(200, { accesso: false }) : json(400, { errore: 'non disponibile' });
  if (metodo === 'POST' && dati.azione === 'cancella') { await M.eliminaSerieRx(io.id); return json(200, { accesso: true, ...riassuntoSerie([]) }); }
  const mie = await M.serieRxDi(io.id);
  if (metodo === 'GET') return json(200, { accesso: true, ...riassuntoSerie(mie) });
  if (metodo !== 'POST') return json(405, { errore: 'metodo non ammesso' });
  const s = leggiSerie(dati); if (!s) return json(400, { errore: 'serie non valida' });
  const data = new Date().toISOString();
  if (conta(mie, (e) => String(e.data).slice(0, 10) === data.slice(0, 10)) >= AL_GIORNO) return json(429, { errore: 'troppe serie per oggi' });
  const e = { account: io.id, data, ...s }; await M.scriviSerieRx(e);
  return json(200, { accesso: true, ...riassuntoSerie([...mie, e]) });
}
