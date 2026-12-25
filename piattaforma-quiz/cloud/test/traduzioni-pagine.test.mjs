// 25/12/2026: le pagine disegnate dal codice (benvenuto e sfida a stagioni) non devono avere testi senza inglese.
// traduzioni.test.mjs guarda solo index.html: per questo la pagina di benvenuto era rimasta in italiano. Qui il modulo
// disegna davvero la pagina, senza browser (un riquadro finto raccoglie l'HTML), per ospiti e iscritti di ogni profilo.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const QUI = path.dirname(fileURLToPath(import.meta.url)), WEB = path.join(QUI, '../web');
const leggi = (f) => JSON.parse(fs.readFileSync(path.join(WEB, f), 'utf8'));
const EN = leggi('lingua/en.json'), PERCORSI = leggi('percorsi.json');
// stesse regole di web/i18n.js: una voce con {x} vale se comincia o finisce con almeno 3 caratteri fissi. In più, qui, ciò che
// prende il posto di {x} deve essere un numero, una data inglese, un contenuto o un testo noto: altrimenti «uomo di 44 anni»
// passerebbe con «{x} anni» e nella pagina uscirebbe metà italiano e metà inglese.
const reg = Object.keys(EN).filter((k) => k.includes('{x}')).map((k) => k.split('{x}')).filter((p) => p[0].length >= 3 || p.at(-1).length >= 3)
  .map((p) => new RegExp('^' + p.map((s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('([\\s\\S]*?)') + '$'));
const DATA = /^(Mon|Tue|Wed|Thu|Fri|Sat|Sun)?,? ?\d{1,2} (Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sept?|Oct|Nov|Dec)[a-z]*$/;
const libero = (s) => !/[a-zà-ù]{3}/i.test(s) || s.split(/ [–·] ?/).every((x) => !x || DATA.test(x)) || LIBERI.has(s) || /^CONTENUTO/.test(s);
const nota = (s) => { s = s.trim(); if (s in EN || libero(s)) return true; for (const r of reg) { const m = s.match(r); if (m && m.slice(1).every((g) => nota(g))) return true; } return false; };
// testi che non si traducono (nomi, sigle) o che arrivano già tradotti con i contenuti
const LIBERI = new Set(['WhatsApp', '💬 WhatsApp', 'Telegram', 'Nickname', 'Prova', 'Mario', 'The winter challenge', '❄️ The winter challenge', ...PERCORSI.map((p) => p.titolo)]);   // i percorsi hanno il loro file inglese
const dec = (s) => s.replace(/&nbsp;/g, ' ').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim();
function testi(h) {
  const t = new Set();
  for (const m of `>${h}<`.matchAll(/>([^<>]+)</g)) t.add(dec(m[1]));
  for (const m of h.matchAll(/(?:title|placeholder|aria-label|alt)="([^"]+)"/g)) t.add(dec(m[1]));
  return [...t].filter((s) => /[a-zà-ù]{3}/i.test(s) && !libero(s));
}
const mancanti = (h) => testi(h).filter((s) => !nota(s) && !(s.includes(' · ') && s.split(' · ').every((x) => nota(x))));
const finto = () => new Proxy({}, { get: (t, k) => (k in t ? t[k] : k === 'querySelectorAll' ? () => [] : k === 'querySelector' ? () => finto() : k === 'addEventListener' ? () => {} : ''), set: (t, k, v) => { t[k] = v; return true; } });
const esc = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
globalThis.document ??= { documentElement: { lang: 'en' } };
globalThis.location ??= { origin: 'https://radio-quiz.it', hash: '' };
const memo = {}; Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: { getItem: (k) => memo[k] ?? null, setItem: (k, v) => { memo[k] = v; } } });
globalThis.fetch = async () => ({ json: async () => PERCORSI });

const CASI = PERCORSI.flatMap((p) => p.casi || []).slice(0, 60).map((id) => ({ id, titolo: 'CONTENUTO ' + id, modalita: 'RX', distretto: 'Torace' }));
const STAG = (n, inCorso = true) => ({ stagione: { titolo: "La sfida d'inverno", titolo_en: 'The winter challenge', dal: '2026-12-20', al: '2027-01-31', inCorso, totale: 13 },
  usciti: CASI.slice(0, n).map((c) => ({ ...c, da: '2026-12-21' })), prossimi: ['2026-12-28', '2027-01-04'].slice(0, n), giocatori: n, partecipanti: n === 1 ? 0 : 2,
  classifica: n === 1 ? [] : [{ pos: 1, nickname: 'Mario', casi: 2, media: 90, punti: 1.8 }], atenei: n === 1 ? [] : [{ pos: 1, ateneo: 'CONTENUTO', partecipanti: 3, media: 80, punti: 5 }] });
class NonAutorizzato extends Error {}

test('pagina di benvenuto: tutti i testi hanno la traduzione inglese', async () => {
  const m = await import('../web/benvenuto.js'), fuori = new Set();
  const CATEGORIE = Object.fromEntries(['specializzando', 'studente', 'radiologo', 'medico', 'tsrm'].map((k) => [k, 'Studente di medicina']));
  for (const cat of ['', ...Object.keys(CATEGORIE)]) for (const nUsciti of [1, 3]) for (const chi of ['ospite', 'nuovo', 'torna', 'torna-uno', 'docente']) {
    const box = finto(), ospite = chi === 'ospite', U = ospite ? null : { nome: 'Prova', categoria: cat };
    memo['rq-profilo-ospite'] = cat;
    const fatti = chi === 'torna' ? PERCORSI[0].casi.slice(0, 2) : chi === 'torna-uno' ? ['caso-inesistente'] : [];
    m.collega({ $: () => box, esc, UTENTE: U, NonAutorizzato, elencoProva: async () => ({ casi: CASI }), prepara: async () => {}, PERCORSI, ELENCO: CASI, CATEGORIE,
      mioProfilo: () => ({ studente: 'studente', tsrm: 'tsrm', medico: 'clinico' }[cat] || 'medico'), percorsoDiPartenza: () => [PERCORSI[0].id], provaFatti: () => (nUsciti === 1 ? [] : [PERCORSI[0].casi[0]]),
      GIOCO: { casi: Object.fromEntries(fatti.map((x) => [x, 80])) }, profiliDi: (p) => p.profili || [], percorsoPerProfilo: () => true, titoloBreve: (c) => c.titolo || '',
      statoPercorso: (p) => ({ casi: p.casi || [], fatti: (p.casi || []).filter((x) => fatti.includes(x)) }), stagione: async () => STAG(nUsciti), haScreening: () => true, haVetrini: () => true,
      riservato: () => false, DOCENTE: chi === 'docente', numeroCasi: () => 356, sostieni: () => true });
    await m.apri();
    for (const s of mancanti(box.innerHTML)) fuori.add(s);
  }
  assert.deepEqual([...fuori], [], 'aggiungi la traduzione in web/lingua/en.json');
});
test('sfida a stagioni: tutti i testi hanno la traduzione inglese', async () => {
  const m = await import('../web/stagione.js'), fuori = new Set();
  const io = [null, { casi: 0, fatti: {}, nickname: '' }, { casi: 1, punti: 0.9, posizione: 1, fatti: { [CASI[0].id]: 90 }, nickname: 'Mario', classificaSfida: true, giocatori: 4, rango: 1 }, { casi: 2, punti: 1, rango: 3, giocatori: 4, fatti: {}, nickname: 'Mario' }];
  for (const mia of io) for (const st of [STAG(1), STAG(2), STAG(2, false), { ...STAG(0), usciti: [] }, { stagione: null }]) {
    const box = finto();
    m.collega({ $: () => box, esc, UTENTE: mia ? { nome: 'Prova' } : null, NonAutorizzato, getJSON: async (u) => (u.includes('/io/') ? mia : st) });
    await m.apri(); for (const s of mancanti(box.innerHTML)) fuori.add(s);
  }
  assert.deepEqual([...fuori], [], 'aggiungi la traduzione in web/lingua/en.json');
});
