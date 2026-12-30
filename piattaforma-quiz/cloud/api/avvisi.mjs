// SPDX-License-Identifier: EUPL-1.2
// 30/12/2026: notifiche pronte da mandare (scheda «Da mandare» della campanella). La piattaforma prepara il testo quando esce un
// caso della sfida, un caso commentato (una lezione), un esame del docente o una novità del sito; NIENTE parte da solo: decide
// sempre chi scrive, cioè l'amministratore (a tutti) e il docente (solo a chi lo segue). Ognuna si manda o si scarta una volta:
// la «chiave» resta nella notifica mandata, oppure in una riga scartata che nessuno riceve.
import { chiHaCaricato, commentatoPubblico } from './commentati.mjs';
import { casiUsciti, giornoRiga, inCorso } from './stagione.mjs';

export const CHIAVE_AVVISO = /^(sfida|lezione|esame|novita):[A-Za-z0-9._:-]{1,90}$/;
// Che cosa arriva sul telefono lo sceglie chi riceve (dal riquadro delle notifiche); nella campanella resta tutto.
// Gli avvisi scritti a mano dall'amministratore (comunicazioni della piattaforma) non hanno un tipo e arrivano sempre.
export const TIPI_PUSH = ['sfida', 'lezione', 'novita', 'docente'];
export const tipoPush = (n) => (n.da?.id !== 'admin' ? 'docente' : TIPI_PUSH.find((t) => String(n.chiave || '').startsWith(t + ':')) || '');
export const vuolePush = (account, n) => !(Array.isArray(account.pushSpenti) && account.pushSpenti.includes(tipoPush(n)));
const GIORNI = { sfida: 3, lezione: 14, esame: 14 };
const prima = (oggi, n) => new Date(Date.parse(oggi + 'T12:00:00Z') - n * 86400000).toISOString().slice(0, 10);
const nomeCaso = (c) => [c.modalita, c.distretto].filter(Boolean).join(' · ');
/** Proposte per chi scrive. oggi: giorno in ora italiana; gestite: chiavi già mandate o scartate da questa persona. */
export function proposteAvvisi({ admin, io, casi = [], sfide = [], stagione = null, oggi, gestite = new Set() }) {
  const out = [], per = new Map(casi.map((c) => [c.id, c]));
  if (admin && inCorso(stagione, oggi)) {
    // i casi usciti lo stesso giorno in una notifica sola; mai il titolo, solo metodica e distretto
    const giorni = Map.groupBy ? Map.groupBy(casiUsciti(stagione, oggi), (x) => x.da) : casiUsciti(stagione, oggi).reduce((m, x) => m.set(x.da, [...(m.get(x.da) || []), x]), new Map());
    for (const [da, l] of giorni) {
      if (da <= prima(oggi, GIORNI.sfida)) continue;
      const vivi = l.map((x) => per.get(x.id)).filter((c) => c && c.visibile !== false); if (!vivi.length) continue;
      out.push({ chiave: `sfida:${stagione.id}:${da}`, tipo: 'sfida', data: da, a: 'tutti', link: '#/stagione',
        titolo: vivi.length === 1 ? `${stagione.titolo}: è uscito un nuovo caso` : `${stagione.titolo}: sono usciti ${vivi.length} nuovi casi`,
        testo: `${vivi.map(nomeCaso).filter(Boolean).join('; ')}. Rispondi a scelta multipla ed entra in classifica.` });
    }
  }
  for (const c of casi) {
    if (!commentatoPubblico(c)) continue;
    const suo = c.condiviso === io.id || chiHaCaricato(c) === io.id;
    if (!admin && !suo) continue;
    const data = giornoRiga(String((c.anonimato?.registro || [])[0]?.data || c.proposta?.data || '').slice(0, 16)); if (!data || data <= prima(oggi, GIORNI.lezione)) continue;
    out.push({ chiave: `lezione:${c.id}`, tipo: 'lezione', data, a: admin ? 'tutti' : 'miei', link: `#/caso/${c.id}`,
      titolo: 'Nuova lezione: un caso commentato', testo: `${c.titolo || nomeCaso(c)}${c.titolo && nomeCaso(c) ? ` (${nomeCaso(c)})` : ''}. Guarda le immagini, poi apri la spiegazione.` });
  }
  if (!admin) for (const s of sfide) {
    if (s.creatore !== io.id || s.chiusa || s.doppia) continue;
    const data = giornoRiga(s.creata); if (!data || data <= prima(oggi, GIORNI.esame)) continue;
    out.push({ chiave: `${s.esame ? 'esame' : 'sfida'}:${s.codice}`, tipo: s.esame ? 'esame' : 'sfida', data, a: 'miei', link: `/s/${s.codice}`,
      titolo: `${s.esame ? 'Nuovo esame' : 'Nuova sfida'}: ${s.titolo}`.slice(0, 120), testo: `${s.casi.length} ${s.casi.length === 1 ? 'caso' : 'casi'}${s.esame ? `, ${s.esame.minuti} minuti dal momento in cui cominci` : ''}.` });
  }
  return out.filter((p) => !gestite.has(p.chiave)).sort((a, b) => b.data.localeCompare(a.data)).slice(0, 20);
}
