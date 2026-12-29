// 29/12/2026 «Riquadri e frecce» dell'autore: si disegnano, si spostano e si tolgono i segni sul reperto (campo «segni» della vista del
// reperto e delle corrispondenze con il vetrino; pulisciSegni in api/logica.mjs). Caricato da app.js solo quando l'autore lo apre.
const MAX = 8;
export async function apriSegni(cx) {
  document.querySelector('#segni-autore')?.dispatchEvent(new Event('chiudi'));
  const { V, esc, getJSON, avviso } = cx, id = V.caso.id, url = `/api/casi/${id}`;
  const D = await getJSON(url + '/completo'); if (V.caso?.id !== id) return;
  const vista = D.vista || null, corr = D.correlazioni || [];
  // le modifiche si vedono subito: gli stessi oggetti sono disegnati dal visualizzatore e dal vetrino
  V.vistaReperto = vista; if (corr.length) V.caso.correlazioni = corr;
  // i segni sono coperti anche all'autore finché non risponde (segniCoperti): con il pannello aperto si vedono, chiudendolo si torna a prima
  const scoperti = !!V.mostraZona; V.mostraZona = true;
  const mete = [...(vista ? [{ k: 'vista', o: vista, nome: 'Vista del reperto', rx: true, vai: () => cx.apriVista(vista) }] : []),
    ...corr.flatMap((c, i) => [{ k: 'rx' + i, o: c.rx, nome: `Corrispondenza ${i + 1}: esame`, rx: !c.rx.piano, piano: !!c.rx.piano, vai: () => cx.mostra(c) }, { k: 'vt' + i, o: c.vt, nome: `Corrispondenza ${i + 1}: vetrino`, vt: true, vai: () => cx.mostra(c) }])].filter((m) => !m.piano);
  const el = document.createElement('section'); el.id = 'segni-autore'; el.className = 'segni-autore'; el.setAttribute('aria-label', 'Riquadri e frecce sul reperto');
  el.innerHTML = `<header><b>Riquadri e frecce</b><button type="button" class="ghost piccolo" data-a="riduci" title="Riduci o espandi" aria-label="Riduci o espandi">▾</button><button type="button" class="ghost piccolo" data-a="chiudi" title="Chiudi" aria-label="Chiudi">✕</button></header>
    <div class="sa-corpo">${mete.length ? `<label class="small">Dove <select data-a="dove">${mete.map((m, i) => `<option value="${i}">${esc(m.nome)}</option>`).join('')}</select></label>
      <div class="sa-strum"><button type="button" data-t="r">▭ Riquadro</button><button type="button" data-t="f">➚ Freccia</button></div>
      <p class="muted small sa-aiuto" role="status"></p><ul class="sa-lista"></ul>
      <p class="muted small">Lo studente li vede solo dopo la risposta.</p>`
    : '<p class="small">Prima salva la vista del reperto con «📍 Salva questa vista»: i segni si disegnano su quell\'immagine.</p>'}</div>${mete.length ? '<div class="sa-az"><button type="button" class="primary" data-a="salva">Salva i segni</button></div>' : ''}`;
  document.body.append(el);
  const q = (s) => el.querySelector(s), velo = document.createElement('div'); velo.className = 'sa-velo';
  let meta = null, tipo = null, nuovo = null, sporco = false, vivo = true, occupato = false, giro = 0;
  const aiuto = (t) => { const a = q('.sa-aiuto'); if (a && a.textContent !== t) a.textContent = t; };
  const BASE = 'Trascina i punti bianchi per spostare o ridimensionare.';
  const lista = () => (meta.o.segni ||= []);
  // --- coordinate: riquadro attivo del visualizzatore (canvas) o vetrino aperto
  const piano = () => {
    if (meta.vt) { const vt = cx.vt(), s = vt?.pannelli?.[0]?.svg; if (!s || vt.vista().i !== (meta.o.i || 0)) return null; return { ospite: s.parentElement, el: s, a: (p) => vt.daImg(p[0], p[1]), da: (x, y) => vt.aImg(x, y) }; }
    const k = cx.V.attivo, p = cx.P(k); if (!p?.frames?.length || p.piano || V.serie[p.sIdx]?._i !== meta.o.serie || p.idx !== meta.o.idx) return null;
    const g = cx.geo(k), c = document.querySelector('#canvas'); return { ospite: document.querySelector('#stage'), el: c, a: (z) => { const s = cx.aSchermo(g, { x: z[0], y: z[1] }); return [s.x, s.y]; }, da: (x, y) => { const s = cx.aImmagine(g, x, y); return [s.x, s.y]; } };
  };
  const ridisegna = () => { if (meta?.vt) cx.segniVetrino(); else cx.disegna(); };
  const punto = (e) => { const S = piano(); if (!S) return null; const r = S.el.getBoundingClientRect(); return S.da(e.clientX - r.left, e.clientY - r.top); };
  const cambiato = () => { sporco = true; q('[data-a=salva]').classList.add('da-salvare'); ridisegna(); };
  // --- maniglie: r = due angoli opposti e centro; f = coda, punta e centro
  function maniglie() {
    const S = meta && piano(), L = S ? lista() : [];
    if (!S) { velo.remove(); if (meta && !occupato) aiuto(meta.vt ? 'Il vetrino non è aperto: scegli di nuovo dove.' : 'Sei su un\'altra immagine: scegli di nuovo dove per tornare a quella dei segni.'); return; }
    if (velo.parentElement !== S.ospite) S.ospite.append(velo);
    aiuto(tipo === 'r' ? 'Trascina sull\'immagine da un angolo all\'altro del reperto.' : tipo === 'f' ? 'Trascina sull\'immagine: parti da lontano e finisci con la punta sul reperto.' : L.length ? BASE : 'Nessun segno: scegli riquadro o freccia.');
    const oR = S.ospite.getBoundingClientRect(), eR = S.el.getBoundingClientRect(), dx = eR.left - oR.left, dy = eR.top - oR.top, n = tipo ? 0 : L.length * 3;
    while (velo.children.length > n) velo.lastChild.remove();
    while (velo.children.length < n) { const m = document.createElement('i'); m.dataset.n = velo.children.length; velo.append(m); }
    if (!n) return;
    L.forEach((g, i) => { const v = g.r || g.f, a = S.a([v[0], v[1]]), b = S.a([v[2], v[3]]); [a, b, [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]].forEach((z, j) => { const m = velo.children[i * 3 + j]; m.className = j === 2 ? 'centro' : ''; m.style.transform = `translate(${z[0] + dx}px,${z[1] + dy}px)`; }); });
  }
  const passo = () => { if (!vivo) return; if (V.caso?.id !== id || document.querySelector('#vista-caso')?.hidden) { chiudi(true); return; } maniglie(); giro = requestAnimationFrame(passo); };
  // --- disegno e trascinamento
  let presa = null;
  velo.addEventListener('pointerdown', (e) => {
    const z = punto(e); if (!z || occupato) return; e.preventDefault(); e.stopPropagation(); velo.setPointerCapture(e.pointerId);
    if (tipo) { if (lista().length >= MAX) return; nuovo = { [tipo]: [...z, ...z] }; lista().push(nuovo); presa = { v: nuovo[tipo], j: 1 }; return; }
    const n = +e.target.dataset?.n; if (!Number.isInteger(n)) return; const g = lista()[Math.floor(n / 3)]; presa = { v: g.r || g.f, j: n % 3, z, da: [...(g.r || g.f)] };
  });
  velo.addEventListener('pointermove', (e) => {
    if (!presa) return; e.stopPropagation(); const z = punto(e); if (!z) return; const { v, j } = presa;
    if (j === 2) { const dx = z[0] - presa.z[0], dy = z[1] - presa.z[1]; presa.da.forEach((x, i) => { v[i] = x + (i % 2 ? dy : dx); }); } else { v[j * 2] = z[0]; v[j * 2 + 1] = z[1]; }
    ridisegna();
  });
  const lascia = (e) => {
    if (!presa) return; e.stopPropagation(); presa = null;
    if (nuovo) { const v = nuovo.r || nuovo.f, S = piano(), a = S?.a([v[0], v[1]]), b = S?.a([v[2], v[3]]), corto = !S || Math.hypot(b[0] - a[0], b[1] - a[1]) < 12;
      if (corto) { lista().pop(); nuovo = null; ridisegna(); return; }
      nuovo = null; strumento(null); elenco(); q('.sa-lista li:last-child input')?.focus(); }
    cambiato();
  };
  velo.addEventListener('pointerup', lascia); velo.addEventListener('pointercancel', lascia);
  for (const t of ['click', 'dblclick', 'mousedown', 'touchstart']) velo.addEventListener(t, (e) => e.stopPropagation());
  function strumento(t) { tipo = t; velo.classList.toggle('disegna', !!t); el.querySelectorAll('[data-t]').forEach((b) => { b.classList.toggle('on', b.dataset.t === t); b.setAttribute('aria-pressed', String(b.dataset.t === t)); }); }
  function elenco() {
    const L = lista(); q('.sa-lista').innerHTML = L.map((g, i) => `<li><span aria-hidden="true">${g.r ? '▭' : '➚'}</span><input type="text" maxlength="80" data-i="${i}" value="${esc(g.testo || '')}" placeholder="Etichetta (facoltativa)" aria-label="Etichetta"><button type="button" class="ghost piccolo" data-via="${i}" title="Togli questo segno" aria-label="Togli questo segno">✕</button></li>`).join('');
    el.querySelectorAll('[data-t]').forEach((b) => { b.disabled = L.length >= MAX; });
  }
  async function vai(i) {
    strumento(null); meta = mete[i]; occupato = true; V.mostraZona = true; aiuto('Apro l\'immagine…'); elenco();
    try { await meta.vai(); } catch (e) { avviso('Immagine non aperta: ' + e.message); }
    occupato = false; ridisegna();
  }
  async function salva() {
    const b = q('[data-a=salva]'); b.disabled = true;
    try {
      // si rilegge il caso e si cambiano solo i segni: il resto può essere stato modificato nel frattempo
      const ora = await getJSON(url + '/completo'), stessa = (a, c) => a && c && a.serie === c.serie && a.idx === c.idx;
      if (vista && !stessa(ora.vista, vista) || (ora.correlazioni || []).length !== corr.length) throw new Error('il caso è cambiato: chiudi e riapri «Riquadri e frecce»');
      if (vista) ora.vista = { ...ora.vista, segni: vista.segni || [] };
      if (corr.length) ora.correlazioni = ora.correlazioni.map((c, i) => ({ ...c, rx: { ...c.rx, segni: corr[i].rx.segni || [] }, vt: { ...c.vt, segni: corr[i].vt.segni || [] } }));
      await getJSON(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(ora) });
      sporco = false; b.classList.remove('da-salvare'); if (vista) V.caso.vista = vista; cx.salvato({ vista: ora.vista, correlazioni: ora.correlazioni }); avviso('Segni salvati');
    } catch (e) { avviso('Segni non salvati: ' + e.message); }
    b.disabled = false;
  }
  function chiudi(subito) {
    if (!vivo) return; if (!subito && sporco && !confirm('Ci sono segni non salvati. Chiudere lo stesso?')) return;
    vivo = false; cancelAnimationFrame(giro); velo.remove(); el.remove(); document.removeEventListener('keydown', esci, true);
    if (V.caso?.id === id) { V.mostraZona = scoperti; cx.disegna(); cx.segniVetrino(); }
    if (sporco && V.caso?.id === id) getJSON(url + '/completo').then((x) => { if (V.caso?.id !== id) return; V.vistaReperto = x.vista || null; V.caso.correlazioni = x.correlazioni || []; cx.disegna(); cx.segniVetrino(); }).catch(() => {});
  }
  // il pannello si sposta trascinando la testata, se copre il reperto
  const testa = q('header'); let sp = null;
  testa.addEventListener('pointerdown', (e) => { if (e.target.closest('button')) return; const r = el.getBoundingClientRect(); sp = [e.clientX - r.left, e.clientY - r.top]; testa.setPointerCapture(e.pointerId); e.preventDefault(); });
  testa.addEventListener('pointermove', (e) => { if (!sp) return; const r = el.getBoundingClientRect(); Object.assign(el.style, { left: Math.max(4, Math.min(innerWidth - r.width - 4, e.clientX - sp[0])) + 'px', top: Math.max(4, Math.min(innerHeight - 48, e.clientY - sp[1])) + 'px', right: 'auto', bottom: 'auto', width: r.width + 'px' }); });
  for (const t of ['pointerup', 'pointercancel']) testa.addEventListener(t, () => { sp = null; });
  const esci = (e) => { if (e.key === 'Escape' && tipo) { e.stopPropagation(); e.preventDefault(); strumento(null); } };
  document.addEventListener('keydown', esci, true); el.addEventListener('chiudi', () => chiudi(true));
  el.addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.a === 'chiudi') chiudi(); else if (b.dataset.a === 'riduci') { el.classList.toggle('ridotto'); b.textContent = el.classList.contains('ridotto') ? '▴' : '▾'; }
    else if (b.dataset.a === 'salva') salva(); else if (b.dataset.t) strumento(tipo === b.dataset.t ? null : b.dataset.t);
    else if (b.dataset.via) { lista().splice(+b.dataset.via, 1); elenco(); cambiato(); }
  });
  el.addEventListener('input', (e) => { const i = e.target.dataset.i; if (i == null) return; lista()[+i].testo = e.target.value; cambiato(); });
  q('[data-a=dove]')?.addEventListener('change', (e) => vai(+e.target.value));
  if (mete.length) { await vai(0); passo(); }
}
