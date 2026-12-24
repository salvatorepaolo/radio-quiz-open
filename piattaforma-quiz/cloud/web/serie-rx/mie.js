// SPDX-License-Identifier: EUPL-1.2
// «Radiografie in serie»: risultati salvati nell'account, mostrati nella pagina delle serie e in «Le mie statistiche» (24/12/2026)
const el = (tag, stile = {}, ...figli) => { const e = document.createElement(tag); Object.assign(e.style, stile); e.append(...figli); return e; };
const pct = (a, b) => (b ? Math.round(100 * a / b) + '%' : '—');
// colonne con le risposte giuste delle ultime serie
function andamento(l, en) {
  const box = el('div', { display: 'flex', gap: '6px', alignItems: 'flex-end', overflowX: 'auto', margin: '4px 0 14px' }), ora = new Intl.DateTimeFormat(en ? 'en-GB' : 'it-IT', { day: 'numeric', month: 'numeric', timeZone: 'Europe/Rome' });
  box.setAttribute('role', 'img'); box.setAttribute('aria-label', (en ? 'Correct answers in the latest series: ' : 'Risposte giuste nelle ultime serie: ') + l.map((x) => `${x.giuste}/${x.n}`).join(', '));
  for (const x of l) box.append(el('div', { flex: '0 0 44px', textAlign: 'center', fontSize: '12px', lineHeight: '1.3' }, el('b', { display: 'block' }, `${x.giuste}/${x.n}`), el('div', { height: Math.max(3, Math.round(56 * x.giuste / x.n)) + 'px', background: 'var(--menta,var(--ok))', borderRadius: '4px 4px 0 0', margin: '2px 6px' }), ora.format(new Date(x.data))));
  return box;
}
export function risultati(d, en) {
  const out = [], a = d?.a, b = d?.b, s = (n) => (en ? `${n} series` : `${n} serie`), v = (n) => (en ? (n === 1 ? 'once' : `${n} times`) : (n === 1 ? '1 volta' : `${n} volte`));
  if (a) { out.push(el('p', { margin: '0 0 6px' }, el('b', {}, en ? 'Quick series' : 'Serie rapida'), en ? `: ${s(a.serie)}, ${a.n} radiographs. Fractures found ${a.vp} out of ${a.f} (${pct(a.vp, a.f)}), normals recognised ${a.vn} out of ${a.n - a.f} (${pct(a.vn, a.n - a.f)}).` : `: ${s(a.serie)}, ${a.n} radiografie. Fratture trovate ${a.vp} su ${a.f} (${pct(a.vp, a.f)}), normali riconosciute ${a.vn} su ${a.n - a.f} (${pct(a.vn, a.n - a.f)}).`)); if (a.ultime.length > 1) out.push(andamento(a.ultime, en)); }
  if (b) { out.push(el('p', { margin: '0 0 6px' }, el('b', {}, en ? 'You first, then the AI' : 'Prima tu, poi l’IA'), en ? `: ${s(b.serie)}, ${b.n} radiographs. Correct answers: ${b.prima} before the AI, ${b.giuste} after. The AI helped you ${v(b.aiuti)} and misled you ${v(b.inganni)}; ${b.resisti} of its ${b.iaSbaglia} errors did not drag you along.` : `: ${s(b.serie)}, ${b.n} radiografie. Risposte giuste: ${b.prima} prima dell’IA, ${b.giuste} dopo. L’IA ti ha aiutato ${v(b.aiuti)} e ingannato ${v(b.inganni)}; ${b.resisti} dei suoi ${b.iaSbaglia} errori non ti hanno trascinato.`)); if (b.ultime.length > 1) out.push(andamento(b.ultime, en)); }
  return out;
}
export async function leggiMie() { try { const r = await fetch('/api/io/serie', { credentials: 'same-origin' }), d = r.ok ? await r.json() : null; return d?.accesso ? d : null; } catch { return null; } }
// riquadro in fondo a «Le mie statistiche»: solo se c'è almeno una serie
export async function mostra(box) {
  const d = await leggiMie(); if (!d || !(d.a || d.b) || !location.hash.startsWith('#/mie-statistiche')) return;
  const en = document.documentElement.lang === 'en', link = el('a', {}, en ? 'Do another series' : 'Fai un’altra serie'); link.href = en ? '/radiografie-in-serie.en.html' : '/radiografie-in-serie.html';
  const sez = el('section', {}, el('h2', {}, en ? '🦴 Radiographs in series' : '🦴 Radiografie in serie'), ...risultati(d, en), el('p', { fontSize: '14px' }, en ? 'Only you see these results: they do not count for points, badges, leaderboards or certificates. ' : 'Questi risultati li vedi solo tu: non valgono per punti, badge, classifiche o attestati. ', link)); sez.id = 'st-serie-rx'; sez.setAttribute('translate', 'no');
  box.querySelector('#st-serie-rx')?.remove(); const fine = box.lastElementChild; if (fine && box.querySelector('.st-sintesi')) fine.before(sez); else box.append(sez);
}
