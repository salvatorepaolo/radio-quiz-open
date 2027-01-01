// SPDX-License-Identifier: EUPL-1.2
// Traduzioni inglesi dei casi (23/12/2026). Prima erano file del sito (/lingua/casi/<id>.json) con dentro anche le risposte
// giuste e le spiegazioni: si scaricavano senza accesso e prima di rispondere. Ora stanno qui, e alla pagina in inglese
// (intestazione x-lingua: en) arrivano, insieme a una risposta dell'API, solo le coppie il cui testo italiano è GIÀ in
// quella risposta: una traduzione non può dire niente che la persona non stia già leggendo.
// Formato: { _d: risposta originale, _en: { testo italiano: testo inglese } }; i18n.js la riapre.
import fs from 'node:fs/promises';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
const QUI = path.dirname(fileURLToPath(import.meta.url)), memo = new Map();
// 25/12: anche /api/prova e /api/stagione (titoli dei casi aperti a tutti e della sfida); 1/1/2027: anche i casi commentati
const CON_CASI = /^\/api\/(?:casi|esame|errori|percorsi|ripasso|consigli|prova|stagione|commentati)(?:\/|$)/;
const norm = (s) => s.replace(/\s+/g, ' ').trim();
function leggi(id) {
  if (!memo.has(id)) {
    const da = (d) => fs.readFile(path.join(QUI, d, `${id}.json`), 'utf8');
    memo.set(id, da('lingua/casi').then((t) => Object.entries(JSON.parse(t)).filter(([a, b]) => a && b).map(([a, b]) => [norm(a), b])).catch(() => []));
    if (memo.size > 400) memo.delete(memo.keys().next().value);
  }
  return memo.get(id);
}
function testi(x, out) {
  if (typeof x === 'string') { if (x) out.push(norm(x)); } else if (Array.isArray(x)) for (const y of x) testi(y, out); else if (x && typeof x === 'object') for (const y of Object.values(x)) testi(y, out);
  return out;
}
export async function conTraduzioni(req, r) {
  if (r?.stato !== 200 || req.headers?.['x-lingua'] !== 'en' || !CON_CASI.test(req.percorso || '') || !/json/.test(r.headers?.['content-type'] || '') || typeof r.corpo !== 'string') return r;
  const id = req.percorso.match(/^\/api\/casi\/([\w-]{1,80})/)?.[1];
  const coppie = [...(id ? await leggi(id) : []), ...await leggi('_titoli')];
  if (!coppie.length) return r;
  const tutto = '\u0001' + testi(JSON.parse(r.corpo), []).join('\u0001') + '\u0001', en = {};
  for (const [a, b] of coppie) if (!(a in en) && tutto.includes(a)) en[a] = b;
  return Object.keys(en).length ? { ...r, corpo: `{"_d":${r.corpo},"_en":${JSON.stringify(en)}}` } : r;
}
// 31/12/2026: notizie cliniche per la lista di lavoro, come le scrive il medico richiedente: senza tecnica d'esame né note sulla collezione (richiesta dell'utente).
// Dati in lingua/casi/_notizie.json: { id: { h: impronta del testo del caso, t: [italiano, inglese] } }. Si aggiungono alla risposta di GET /api/casi/<id> solo se il
// testo è ancora quello da cui sono state scritte: se un autore lo cambia, la lista torna a mostrare il testo del caso. Testi preparati con l'IA, da far rivedere.
let NOTIZIE;
export const improntaTesto = (s) => createHash('sha256').update(norm(String(s || ''))).digest('hex').slice(0, 12);
export async function conNotizie(req, r) {
  const id = req.metodo === 'GET' && r?.stato === 200 && typeof r.corpo === 'string' && (req.percorso || '').match(/^\/api\/casi\/([\w-]{1,80})$/)?.[1];
  if (!id) return r;
  NOTIZIE ||= fs.readFile(path.join(QUI, 'lingua/casi/_notizie.json'), 'utf8').then(JSON.parse).catch(() => ({}));
  const T = await NOTIZIE, n = Object.hasOwn(T, id) && T[id]; if (!n) return r;
  let c; try { c = JSON.parse(r.corpo); } catch { return r; }
  return c && c.id === id && improntaTesto(c.anamnesi) === n.h ? { ...r, corpo: JSON.stringify({ ...c, notizie: n.t }) } : r;
}
