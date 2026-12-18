// formazione.js (17/12/2026): pagina «Dati sulla formazione» (amministratore e docenti). Dati anonimi e aggregati
// da /api/formazione: dove si sbaglia di più, per distretto, metodica e anno di corso. Esportazione CSV.
// Niente import './app.js': le funzioni della pagina arrivano con il ponte.
let A = null;
const CAT = [['specializzando', 'Specializzandi'], ['studente', 'Studenti di medicina'], ['radiologo', 'Radiologi'], ['medico', 'Medici di altre specialità'], ['tsrm', 'TSRM'], ['', 'Tutti gli iscritti']];
const v = (x, suf = '%') => (x == null ? '—' : `${x}${suf}`);
const barra = (x, inverti = false) => (x == null ? '' : `<span class="fm-barra ${(inverti ? 100 - x : x) >= 70 ? 'ok' : (inverti ? 100 - x : x) >= 50 ? 'medio' : 'ko'}"><i style="width:${Math.max(2, x)}%"></i></span>`);

function tabella(titolo, righe, esc) {
  if (!righe.length) return `<section class="fm-sez"><h2>${titolo}</h2><p class="muted">Ancora pochi dati: ogni gruppo compare con almeno 5 persone.</p></section>`;
  return `<section class="fm-sez"><h2>${titolo}</h2><div class="tab-scorre"><table class="fm-tab"><thead><tr><th>${titolo.replace(/^Per /, '')}</th><th>Persone</th><th>Punteggio medio</th><th>Risposte esatte</th>
    <th title="Risposte a scelta multipla in cui non è stato indicato il reperto principale">Reperto principale mancato</th><th title="«Trova il reperto»: punto sul reperto">Reperto trovato</th><th>Errori più frequenti</th></tr></thead><tbody>
    ${righe.map((r) => `<tr><th scope="row">${esc(r.nome)}</th><td class="num">${r.persone}</td><td>${barra(r.punteggio)} ${v(r.punteggio)}</td><td class="num">${v(r.esatte)}</td>
      <td>${barra(r.principaleMancato, true)} ${v(r.principaleMancato)}</td><td class="num">${v(r.repertoTrovato)}</td>
      <td class="fm-err">${r.errori.length ? r.errori.map((e) => `<span>${esc(e.testo)} <b>${e.quota}%</b></span>`).join('') : '<span class="muted">—</span>'}</td></tr>`).join('')}</tbody></table></div></section>`;
}
function csv(d) {
  const q = (x) => `"${String(x ?? '').replace(/"/g, '""')}"`;
  const righe = [['Gruppo', 'Nome', 'Persone', 'Tentativi', 'Punteggio medio %', 'Risposte esatte %', 'Reperto principale mancato %', 'Reperto trovato %', 'Errori più frequenti']];
  for (const [g, l] of [['Distretto', d.distretti], ['Metodica', d.metodiche], ['Anno di corso', d.anni], ['Totale', [d.totale]]])
    for (const r of l) righe.push([g, r.nome, r.persone, r.tentativi, r.punteggio, r.esatte, r.principaleMancato, r.repertoTrovato, r.errori.map((e) => `${e.testo} (${e.quota}%)`).join('; ')]);
  return '\ufeff' + righe.map((r) => r.map(q).join(';')).join('\r\n');
}
export async function apri(box, ponte, categoria = 'specializzando') {
  A = ponte; const esc = A.esc;
  box.innerHTML = '<p class="muted">Calcolo i dati…</p>';
  let d; try { d = await A.getJSON('/api/formazione?categoria=' + encodeURIComponent(categoria)); } catch (e) { box.innerHTML = `<p class="stato errore">${esc(e.message)}</p>`; return; }
  const t = d.totale;
  box.innerHTML = `<section class="sf-testa"><span class="sf-ico" aria-hidden="true">📊</span><div><h1>Dati sulla formazione</h1>
      <p>Dove si sbaglia di più, per distretto, metodica e anno di corso. Dati anonimi e aggregati: si conta il primo tentativo di ogni persona su ogni caso in ogni modalità, e un gruppo compare solo con almeno ${d.minimo} persone. Nessun nome, sede o data delle singole risposte. Utili per corsi mirati e per il dialogo con le scuole di specializzazione.</p></div></section>
    <div class="fm-barra-comandi"><label>Chi <select id="fm-cat">${CAT.map(([k, n]) => `<option value="${k}"${k === categoria ? ' selected' : ''}>${n}</option>`).join('')}</select></label>
      <button type="button" class="ghost" id="fm-csv">⬇ Scarica CSV</button></div>
    <div class="fm-kpi"><div><b>${t.persone}</b><small>persone</small></div><div><b>${t.tentativi}</b><small>risposte (primo tentativo)</small></div>
      <div><b>${v(t.punteggio)}</b><small>punteggio medio</small></div><div><b>${v(t.principaleMancato)}</b><small>reperto principale mancato</small></div><div><b>${v(t.repertoTrovato)}</b><small>reperto trovato</small></div></div>
    ${tabella('Per distretto', d.distretti, esc)}${tabella('Per metodica', d.metodiche, esc)}${categoria === 'specializzando' ? tabella('Per anno di corso', d.anni, esc) : ''}
    ${d.nascosti ? `<p class="muted small">${d.nascosti} ${d.nascosti === 1 ? 'gruppo non mostrato' : 'gruppi non mostrati'}: meno di ${d.minimo} persone.</p>` : ''}
    <p class="muted small">Ordine: dal punteggio medio più basso. «Errori più frequenti»: affermazioni sbagliate scelte da almeno 3 persone, in percentuale sulle risposte a scelta multipla del gruppo. Piattaforma didattica, non un registro ufficiale: i dati dipendono dai casi disponibili e da chi li svolge.</p>`;
  A.$('#fm-cat').onchange = (e) => apri(box, ponte, e.target.value);
  A.$('#fm-csv').onclick = () => { const u = URL.createObjectURL(new Blob([csv(d)], { type: 'text/csv;charset=utf-8' })), a = document.createElement('a');
    a.href = u; a.download = `radio-quiz-formazione-${categoria || 'tutti'}.csv`; a.click(); setTimeout(() => URL.revokeObjectURL(u), 2000); };
}
