// novita.js (16/12/2026): pagina delle novità (novita.html), legge novita.json scritto da cloud/novita.mjs
(() => {
  const q = new URLSearchParams(location.search);
  let en = q.has('en') || q.get('lang') === 'en';
  if (!q.has('it') && !en) { try { en = localStorage.getItem('rq-lingua') === 'en'; } catch {} }
  const T = en ? { titolo: 'What\'s new', kicker: 'Updates · versions', b: 'What\'s new', intro: 'Every release of Quiz Radiologia has a version number. Here you find, newest first, what each release introduced: new features, cases, fixes. The list updates itself at every release.',
      torna: '← Back to Quiz Radiologia', lingua: 'Italiano', vers: 'Version', del: '', altro: 'Show older releases', vuoto: 'No updates listed yet.', errore: 'The list could not be loaded.',
      storico: 'Updates before version 1.533 are grouped by day.', soloIt: 'in Italian', giorno: 'Updates of' }
    : { titolo: 'Novità', kicker: 'Aggiornamenti · versioni', b: 'Novità', intro: null, torna: null, lingua: 'English', vers: 'Versione', del: 'del', altro: 'Mostra le precedenti', vuoto: 'Ancora nessuna novità in elenco.', errore: 'Non è stato possibile caricare l\'elenco.',
      storico: 'Le novità precedenti alla versione 1.533 sono raggruppate per giorno.', soloIt: '', giorno: 'Aggiornamenti del' };
  const $ = (id) => document.getElementById(id);
  if (en) { document.documentElement.lang = 'en'; document.title = 'What\'s new — Quiz Radiologia'; $('titolo').textContent = T.titolo; $('kicker').textContent = T.kicker; $('b-qui').textContent = T.b; $('intro').textContent = T.intro; $('torna').textContent = T.torna; $('altro').textContent = T.altro; document.querySelectorAll('a[href="/"],a[href="./"]').forEach((a) => { a.href = '/?lang=en'; }); }
  $('lingua').textContent = T.lingua;
  $('lingua').addEventListener('click', (e) => { e.preventDefault(); try { localStorage.setItem('rq-lingua', en ? 'it' : 'en'); } catch {} location.search = en ? '?it' : '?en'; });
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const data = (d) => { const [g, o] = String(d || '').split(' '); const p = g.split('-'); if (p.length !== 3) return esc(d || ''); const t = en ? new Date(g + 'T12:00').toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' }) : `${+p[2]}/${+p[1]}/${p[0]}`; return t + (o ? (en ? ', ' : ' alle ') + o : ''); };
  const voce = (v) => en && v.en ? `<li>${esc(v.en)}</li>` : en ? `<li>${esc(v.it)} <span class="muto small">(${T.soloIt})</span></li>` : `<li>${esc(v.it)}</li>`;
  const pub = (p) => `<section class="pub" id="v${esc(p.versione || p.data)}"><h2>${p.versione ? `<span class="ver">${T.vers} ${esc(p.versione)}</span><span class="quando">${T.del} ${data(p.data)}</span>` : `<span class="ver">${T.giorno} ${data(p.data)}</span>`}</h2><ul>${(p.voci || []).map(voce).join('')}</ul></section>`;
  fetch('novita.json', { cache: 'no-cache' }).then((r) => (r.ok ? r.json() : Promise.reject())).then((d) => {
    const l = Array.isArray(d.pubblicazioni) ? d.pubblicazioni : [];
    if (!l.length) { $('elenco').innerHTML = `<p class="muto">${T.vuoto}</p>`; return; }
    const N = 15; $('elenco').innerHTML = l.slice(0, N).map(pub).join('');
    if (l.length > N) { $('altro').hidden = false; $('altro').onclick = () => { $('elenco').innerHTML = l.map(pub).join(''); $('altro').hidden = true; }; }
    if (l.some((p) => !p.versione)) $('nota-storico').textContent = T.storico;
  }).catch(() => { $('elenco').innerHTML = `<p class="muto">${T.errore}</p>`; });
})();
