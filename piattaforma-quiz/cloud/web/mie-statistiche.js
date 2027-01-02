// SPDX-License-Identifier: EUPL-1.2
// «Le mie statistiche»: punteggi, punti deboli, ripasso mirato, andamento. Da app.js (2/1/2027), si scarica quando si apre la pagina.
export async function apriStatistiche({ $, ELENCO, esc, getJSON, iniziaGiro }) {
  const box = $('#confronto-corpo'); box.innerHTML = '<h1>Le mie statistiche</h1><p class="muted">Calcolo…</p>';
  let d; try { d = await getJSON('/api/io/statistiche'); } catch (e) { box.innerHTML = `<h1>Le mie statistiche</h1><p class="stato ko">${esc(e.message)}</p>`; return; }
  const tit = Object.fromEntries(ELENCO.map((c) => [c.id, c.titolo || c.id]));
  const col = (p) => (p == null ? 'var(--mut)' : p >= 75 ? 'var(--ok)' : p >= 50 ? 'var(--warn)' : 'var(--ko)');
  const colErr = (p) => (p >= 50 ? 'var(--ko)' : p >= 30 ? 'var(--warn)' : 'var(--ok)');
  const barra = (v, c) => `<span class="st-barra"><span style="width:${Math.max(2, v || 0)}%;background:${c}"></span></span>`;
  if (!d.casi) { box.innerHTML = `<h1>Le mie statistiche</h1><div class="vuoto">Non hai ancora risposto a nessun caso a scelta multipla: le statistiche compaiono dopo le prime risposte.</div><p><a href="#/">Torna all'elenco</a></p>`; return; }
  const RIP = {};   // id → casi del ripasso
  const btnRip = (id, casi, testo = 'Ripasso mirato') => { if (!casi?.length) return '<span class="muted small">nessun caso da proporre</span>'; RIP[id] = casi; return `<button class="primary piccolo" data-rip="${esc(id)}">${esc(testo)} · ${casi.length} ${casi.length === 1 ? 'caso' : 'casi'}</button>`; };
  // tutti i punti deboli insieme, a rotazione
  const insieme = []; { const code = d.deboli.map((x) => [...x.casi]); while (insieme.length < 12 && code.some((q) => q.length)) for (const q of code) { const id = q.shift(); if (id && !insieme.includes(id) && insieme.length < 12) insieme.push(id); } }
  const mesi = d.andamento, maxN = Math.max(1, ...mesi.map((m) => m.casi));
  const nomeMese = (m) => { const [y, mm] = m.split('-'); return `${['gen', 'feb', 'mar', 'apr', 'mag', 'giu', 'lug', 'ago', 'set', 'ott', 'nov', 'dic'][+mm - 1]} ${y.slice(2)}`; };
  const zone = [...new Set(d.matrice.map((x) => x.zona))], temiM = [...new Set(d.matrice.map((x) => x.nome))];
  const cella = (t, z) => { const x = d.matrice.find((m) => m.nome === t && m.zona === z); if (!x) return '<td class="st-vuota"></td>';
    return `<td class="st-cella" style="background:color-mix(in srgb,${colErr(x.perc)} ${Math.round(18 + x.perc * 0.6)}%,transparent)" title="${esc(t)} · ${esc(z)}: ${x.errori} errori su ${x.prove}">${x.prove >= 2 ? x.perc + '%' : '·'}</td>`; };
  box.innerHTML = `<h1>Le mie statistiche</h1>
    <p class="muted">${d.casi} casi a scelta multipla (primo tentativo di ogni caso; ${d.risposte} risposte in tutto). Gli errori sono le affermazioni corrette non scelte (<b>reperti persi</b>) e quelle sbagliate scelte (<b>reperti inventati</b>); le domande sulla tecnica dell'esame non contano.</p>
    <div class="esame-sintesi st-sintesi">
      <div><div class="grande" style="color:${col(d.media)}">${d.media}%</div><small>punteggio medio</small></div>
      <div><div class="grande" style="color:${col(d.sens)}">${d.sens ?? '—'}${d.sens != null ? '%' : ''}</div><small>sensibilità: reperti trovati</small></div>
      <div><div class="grande" style="color:${col(d.spec)}">${d.spec ?? '—'}${d.spec != null ? '%' : ''}</div><small>specificità: errori evitati</small></div>
      <div><div class="grande">${d.mancati} / ${d.inventati}</div><small>reperti persi / inventati</small></div>
    </div>
    <h2>🎯 Punti deboli e ripasso mirato</h2>
    ${d.deboli.length ? `<p>${btnRip('insieme', insieme, 'Ripasso su tutti i punti deboli')} <span class="muted small">prima i casi che hai sbagliato, poi casi nuovi che allenano gli stessi reperti</span></p>
      <div class="st-deboli">${d.deboli.map((x, i) => `<div class="st-debole"><div class="st-d-tit"><div><b>${esc(x.nome)}</b><div class="muted small">${esc(x.zona)}</div></div><span class="st-d-perc" style="color:${colErr(x.perc)}">${x.perc}%</span></div>
        <div class="small">${x.errori} errori su ${x.prove}: ${x.mancati ? `${x.mancati} ${x.mancati === 1 ? 'reperto perso' : 'reperti persi'}` : ''}${x.mancati && x.sbagliati ? ', ' : ''}${x.sbagliati ? `${x.sbagliati} ${x.sbagliati === 1 ? 'reperto inventato' : 'reperti inventati'}` : ''}</div>
        ${x.esempi.length ? `<ul class="st-esempi small">${x.esempi.map((e) => `<li><span class="st-tipo ${e.tipo}">${e.tipo === 'mancato' ? 'perso' : 'inventato'}</span> «${esc(e.testo)}» <a href="#/caso/${encodeURIComponent(e.caso)}">${esc(tit[e.caso] || 'caso')}</a></li>`).join('')}</ul>` : ''}
        <div>${btnRip('d' + i, x.casi)}</div></div>`).join('')}</div>`
      : '<div class="vuoto">Nessun punto debole evidente: servono almeno 3 prove dello stesso tipo di reperto nello stesso esame, con il 30% di errori.</div>'}
    <h2>Per esame</h2>
    <table class="tab st-tab"><thead><tr><th>Esame</th><th>Casi</th><th>Punteggio medio</th><th title="Reperti presenti che hai indicato">Sensibilità</th><th title="Affermazioni sbagliate che hai evitato">Specificità</th><th>Persi / inventati</th><th></th></tr></thead><tbody>
    ${d.perEsame.map((x, i) => `<tr><td><b>${esc(x.zona)}</b></td><td class="num">${x.casi}</td><td>${barra(x.media, col(x.media))} ${x.media}%</td><td>${x.sens ?? '—'}${x.sens != null ? '%' : ''}</td><td>${x.spec ?? '—'}${x.spec != null ? '%' : ''}</td><td class="num">${x.mancati} / ${x.inventati}</td><td>${x.media < 90 ? btnRip('e' + i, x.ripasso, 'Ripassa') : ''}</td></tr>`).join('')}</tbody></table>
    <h2>Per tipo di reperto</h2>
    <table class="tab st-tab"><thead><tr><th>Tipo di reperto</th><th>Prove</th><th>Errori</th><th>Persi / inventati</th><th>Dove sbagli di più</th></tr></thead><tbody>
    ${d.perTema.map((x) => `<tr><td><b>${esc(x.nome)}</b></td><td class="num">${x.prove}</td><td>${barra(x.perc, colErr(x.perc))} ${x.perc}%</td><td class="num">${x.mancati} / ${x.sbagliati}</td><td class="small">${x.zone.map((z) => `${esc(z.zona)} <span class="muted">${z.perc}%</span>`).join(' · ') || '—'}</td></tr>`).join('')}</tbody></table>
    ${zone.length > 1 && temiM.length > 1 ? `<details class="st-matrice-box"><summary>Incrocio tipo di reperto × esame (percentuale di errori)</summary><div class="st-scorri"><table class="st-matrice"><thead><tr><th></th>${zone.map((z) => `<th>${esc(z)}</th>`).join('')}</tr></thead><tbody>${temiM.map((t) => `<tr><th>${esc(t)}</th>${zone.map((z) => cella(t, z)).join('')}</tr>`).join('')}</tbody></table></div></details>` : ''}
    ${mesi.length > 1 ? `<h2>Andamento</h2><div class="st-mesi">${mesi.map((m) => `<div class="st-mese" title="${m.casi} casi, media ${m.media}%"><div class="st-col"><span style="height:${m.media}%;background:${col(m.media)}"></span></div><b>${m.media}%</b><small>${nomeMese(m.mese)} · ${m.casi}</small></div>`).join('')}</div>` : ''}
    <p class="muted small">Le statistiche sono solo tue: nessun altro le vede in questa forma. <a href="#/confronto">Confronto anonimo con i colleghi</a> · <a href="#/">Torna all'elenco</a></p>`;
  box.querySelectorAll('[data-rip]').forEach((b) => b.onclick = () => {
    const casi = RIP[b.dataset.rip]; if (!casi?.length) return;
    const x = b.dataset.rip.startsWith('d') ? d.deboli[+b.dataset.rip.slice(1)] : b.dataset.rip.startsWith('e') ? d.perEsame[+b.dataset.rip.slice(1)] : null;
    const titolo = x?.nome ? `Ripasso mirato: ${x.nome.toLowerCase()} (${x.zona})` : x?.zona ? `Ripasso: ${x.zona}` : 'Ripasso sui punti deboli';
    iniziaGiro({ tipo: 'ripasso', id: 'mirato-' + b.dataset.rip, titolo, casi }, casi[0]);
  });
}
