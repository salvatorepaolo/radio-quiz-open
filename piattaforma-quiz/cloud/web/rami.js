// SPDX-License-Identifier: EUPL-1.2
// «Rami della sacca» (23/12/2026), dentro lo strumento CPR dell'MPR: si clicca l'origine di ogni ramo che parte da un
// aneurisma dell'aorta addominale (mesenterica inferiore, lombari); il programma propone la sezione perpendicolare e il
// contorno del lume, che si corregge trascinandolo; tabella con diametri e area di ogni ramo e area totale.
// I calcoli stanno in rami-calcoli.js. Uso didattico: non calcola il rischio di un paziente.
import { EN } from './i18n.js';
import { misuraRamo, misure, tiraContorno, RAGGI } from './rami-calcoli.js';
const L = (it, en) => (EN ? en : it);
const TIPI = () => [['ima', L('Mesenterica inferiore', 'Inferior mesenteric')], ['lomb-dx', L('Lombare destra', 'Right lumbar')], ['lomb-sin', L('Lombare sinistra', 'Left lumbar')], ['altro', L('Altro ramo', 'Other branch')]];
const n1 = (x) => { const s = x.toFixed(1); return EN ? s : s.replace('.', ','); };
const CAMPO = 9;       // mm dal centro al bordo del riquadro
let A = null, S = null;
export function totali(rami) {
  const lomb = rami.filter((r) => r.tipo.startsWith('lomb')), usati = rami.filter((r) => r.tipo !== 'altro');
  return { n: usati.length, area: usati.reduce((a, r) => a + r.area, 0), lombari: lomb.length, lombari2: lomb.filter((r) => r.max >= 2).length, ima: rami.find((r) => r.tipo === 'ima') || null };
}
// spessore vero dei dati: la direzione meno fitta del volume
const spesso = () => Math.max(...(A.MPR.modulo.passoVolume?.() || [1]));
export function apri(ponte) {
  if (S) { chiudi(); return; }
  A = ponte;
  const p = document.createElement('div'); p.id = 'rami-pannello'; p.className = 'rami-pannello'; p.setAttribute('role', 'region'); p.setAttribute('aria-label', L("Rami dell'aneurisma", 'Aneurysm branches'));
  A.$('#mpr').append(p); A.$('#mpr').classList.add('con-rami'); S = { p, rami: [], sel: -1 };
  A.$('#cpr-rami').classList.add('on');
  A.MPR.modulo.modoRami({ suClic: clic, marcatori: () => S?.rami.map((r, i) => ({ w: r.c, t: String(i + 1), sel: i === S.sel })) || [], chiuso: () => chiudi(true) });
  disegna();
}
export function chiudi(daMotore) {
  if (!S) return; const p = S.p; S = null; p.remove(); A.$('#mpr').classList.remove('con-rami'); A.$('#cpr-rami').classList.remove('on');
  if (!daMotore) A.MPR.modulo.modoRami(null);
}
function clic(w) {
  if (!S) return;
  const m = misuraRamo(A.MPR.modulo.valoreIn, w);
  if (!m.ok) { messaggio(m.motivo === 'scuro' ? L('Qui non vedo un vaso opacizzato: ingrandisci e clicca al centro del ramo.', 'No opacified vessel here: zoom in and click the centre of the branch.')
    : m.motivo === 'dentro' ? L('Sei dentro la sacca o un organo opacizzato: clicca il ramo appena fuori dalla parete.', 'You are inside the sac or an enhancing organ: click the branch just outside the wall.')
    : m.motivo === 'corto' ? L('Sembra una calcificazione della parete, non un ramo: un vaso continua oltre questo punto.', 'This looks like a wall calcification, not a branch: a vessel would continue beyond this point.')
    : L('Qui il ramo non si distingue dalla sacca o dai vasi vicini: clicca 2-3 mm più avanti lungo il ramo.', 'The branch cannot be told apart from the sac or nearby vessels here: click 2-3 mm further along the branch.')); return; }
  const gia = S.rami.findIndex((r) => Math.hypot(...r.c.map((x, q) => x - m.c[q])) < 2);
  const r = { ...m, tipo: gia >= 0 ? S.rami[gia].tipo : S.rami.some((x) => x.tipo === 'ima') ? 'lomb-dx' : 'ima', auto: m.r.slice() };
  if (gia >= 0) { S.rami[gia] = r; S.sel = gia; } else { S.rami.push(r); S.sel = S.rami.length - 1; }
  disegna(); A.MPR.modulo.ridisegnaRami();
}
function messaggio(t) { const e = S?.p.querySelector('.rami-msg'); if (e) e.textContent = t; }
function disegna() {
  const t = totali(S.rami), sp = spesso(), tipi = TIPI();
  // nosemgrep: react-unsanitized-property -- solo testi fissi e numeri calcolati qui
  S.p.innerHTML = `<div class="rami-testa"><b>🌿 ${L("Rami dell'aneurisma", 'Aneurysm branches')}</b><button type="button" class="ghost piccolo" data-az="chiudi" title="${L('Chiudi', 'Close')}" aria-label="${L('Chiudi', 'Close')}">✕</button></div>
    <p class="rami-msg" aria-live="polite">${S.rami.length ? L('Clicca un altro ramo, oppure trascina il contorno giallo per correggerlo.', 'Click another branch, or drag the yellow outline to correct it.') : L("Clicca l'origine di un ramo che parte dalla sacca: l'arteria mesenterica inferiore (davanti a sinistra) o una lombare (dietro).", 'Click the origin of a branch arising from the sac: the inferior mesenteric artery (front left) or a lumbar artery (back).')}</p>
    ${sp > 1.3 ? `<p class="rami-avviso">⚠ ${L(`Strati di ${n1(sp)} mm: troppo spessi per rami di 2-4 mm. L'area può sbagliare anche del ${sp > 2 ? 40 : 30}%: usa la misura solo per esercitarti.`, `${n1(sp)} mm slices: too thick for 2-4 mm branches. The area can be off by up to ${sp > 2 ? 40 : 30}%: use the measurement for practice only.`)}</p>` : ''}
    ${S.rami.length ? `<div class="rami-corpo"><canvas width="${2 * 200}" height="${2 * 200}" aria-label="${L('Sezione perpendicolare al ramo', 'Section perpendicular to the branch')}"></canvas><div class="rami-dati"></div></div>
    <table class="rami-tab"><thead><tr><th>#</th><th>${L('Ramo', 'Branch')}</th><th>min</th><th>max</th><th>${L('area', 'area')}</th><th></th></tr></thead><tbody>${S.rami.map((r, i) => `<tr data-i="${i}" class="${i === S.sel ? 'sel' : ''}"><td><button type="button" class="ghost piccolo" data-az="vai" title="${L('Mostra questo ramo', 'Show this branch')}">${i + 1}</button></td>
      <td><select aria-label="${L('Ramo', 'Branch')} ${i + 1}">${tipi.map(([k, x]) => `<option value="${k}" ${k === r.tipo ? 'selected' : ''}>${x}</option>`).join('')}</select></td><td>${n1(r.min)}</td><td>${n1(r.max)}</td><td><b>${n1(r.area)}</b></td>
      <td><button type="button" class="ghost piccolo" data-az="togli" title="${L('Togli', 'Remove')}" aria-label="${L('Togli', 'Remove')} ${i + 1}">🗑</button></td></tr>`).join('')}</tbody></table>
    <p class="rami-tot">${L('Area totale', 'Total area')} (${t.n} ${t.n === 1 ? L('ramo', 'branch') : L('rami', 'branches')}): <b>${n1(t.area)} mm²</b> · ${L('lombari', 'lumbars')} ${t.lombari}, ${L('da 2 mm in su', '2 mm or more')} ${t.lombari2}${t.ima ? ` · ${L('mesenterica inferiore', 'inferior mesenteric')} ${n1(t.ima.max)} mm` : ''}</p>
    <div class="rami-az"><button type="button" class="ghost piccolo" data-az="referto">${L('Copia nel referto', 'Copy to report')}</button></div>` : ''}
    <details class="rami-perche"><summary>${L('Perché si misurano', 'Why they are measured')}</summary><p>${L("Dopo l'endoprotesi questi rami possono riempire di nuovo la sacca (endoleak di tipo II). In uno studio di un solo centro su 216 pazienti l'area totale delle origini lo prevedeva meglio dei diametri e del numero dei rami; la soglia trovata lì era 15,55 mm² e va confermata altrove.", 'After endografting these branches can refill the sac (type II endoleak). In a single-centre study of 216 patients the total ostial area predicted it better than branch diameters and counts; the cut-off found there was 15.55 mm² and needs confirmation elsewhere.')}
      <a href="https://doi.org/10.1148/radiol.260941" target="_blank" rel="noopener">Radiology 2026;321(2)</a>. ${L('Qui serve a imparare la misura: non calcola il rischio di un paziente.', "Here it is for learning the measurement: it does not compute a patient's risk.")}</p></details>`;
  const q = (s) => S.p.querySelector(s);
  S.p.onclick = (e) => { const b = e.target.closest('[data-az]'); if (!b) return; const i = +b.closest('tr')?.dataset.i, az = b.dataset.az;
    if (az === 'chiudi') chiudi(); else if (az === 'togli') { S.rami.splice(i, 1); S.sel = Math.min(S.sel, S.rami.length - 1); disegna(); A.MPR.modulo.ridisegnaRami(); }
    else if (az === 'vai') { S.sel = i; A.MPR.modulo.vaiAlPunto(S.rami[i].c); disegna(); A.MPR.modulo.ridisegnaRami(); } else if (az === 'referto') referto(); };
  S.p.onchange = (e) => { const tr = e.target.closest('tr[data-i]'); if (tr && e.target.matches('select')) { S.rami[+tr.dataset.i].tipo = e.target.value; S.sel = +tr.dataset.i; disegna(); } };
  const tela = q('canvas'); if (tela) { sfondo(S.rami[S.sel]); tratto(tela); trascina(tela); }
}
// immagine della sezione (una volta per ramo), poi contorno e diametri sopra
function sfondo(r) {
  if (!r || r.img) return;
  const lato = 200, c = document.createElement('canvas'); c.width = c.height = lato; const x = c.getContext('2d'), id = x.createImageData(lato, lato), lo = Math.min(-100, r.fondo - 60), hi = r.lume * 1.15;
  for (let j = 0; j < lato; j++) for (let i = 0; i < lato; i++) { const u = (i + 0.5 - lato / 2) * 2 * CAMPO / lato, v = (lato / 2 - j - 0.5) * 2 * CAMPO / lato, k = A.MPR.modulo.valoreIn([0, 1, 2].map((q) => r.c[q] + r.A[q] * u + r.B[q] * v));
    const g = k == null ? 0 : Math.max(0, Math.min(255, 255 * (k - lo) / (hi - lo))), o = (j * lato + i) * 4; id.data[o] = id.data[o + 1] = id.data[o + 2] = g; id.data[o + 3] = 255; }
  x.putImageData(id, 0, 0); r.img = c;
}
function tratto(tela) {
  const r = S.rami[S.sel]; if (!r) return;
  const k = tela.getContext('2d'), w = tela.width, f = w / (2 * CAMPO), P = (x, y) => [w / 2 + x * f, w / 2 - y * f];
  k.imageSmoothingEnabled = true; k.drawImage(r.img, 0, 0, w, w);
  k.strokeStyle = '#ffd23c'; k.lineWidth = 3; k.beginPath(); r.r.forEach((d, t) => { const a = t * 2 * Math.PI / RAGGI, [x, y] = P(d * Math.cos(a), d * Math.sin(a)); t ? k.lineTo(x, y) : k.moveTo(x, y); }); k.closePath(); k.stroke();
  k.fillStyle = '#ffd23c'; for (let t = 0; t < RAGGI; t += 6) { const a = t * 2 * Math.PI / RAGGI, [x, y] = P(r.r[t] * Math.cos(a), r.r[t] * Math.sin(a)); k.beginPath(); k.arc(x, y, 5, 0, 7); k.fill(); }
  k.strokeStyle = '#fff'; k.lineWidth = 3; k.beginPath(); k.moveTo(w - 20 - 5 * f, w - 20); k.lineTo(w - 20, w - 20); k.stroke(); k.fillStyle = '#fff'; k.font = 'bold 22px system-ui'; k.fillText('5 mm', w - 20 - 5 * f, w - 30);
  // nosemgrep: react-unsanitized-property -- solo numeri
  S.p.querySelector('.rami-dati').innerHTML = `<div><span>${L('Diametro minimo', 'Minimum diameter')}</span><b>${n1(r.min)} mm</b></div><div><span>${L('Diametro massimo', 'Maximum diameter')}</span><b>${n1(r.max)} mm</b></div><div><span>${L('Diametro dal perimetro', 'Diameter from perimeter')}</span><b>${n1(r.dPerimetro)} mm</b></div>
    <div><span>${L("Diametro dall'area", 'Diameter from area')}</span><b>${n1(r.dArea)} mm</b></div><div><span>${L('Perimetro', 'Perimeter')}</span><b>${n1(r.perimetro)} mm</b></div><div><span>${L('Area', 'Area')}</span><b>${n1(r.area)} mm²</b></div>
    <small>${r.corretto ? L('contorno corretto a mano', 'outline corrected by hand') : L('contorno proposto: controllalo', 'proposed outline: check it')}</small>`;
}
function trascina(tela) {
  let giu = false;
  const punto = (e) => { const b = tela.getBoundingClientRect(); return [((e.clientX - b.left) / b.width * 2 - 1) * CAMPO, (1 - (e.clientY - b.top) / b.height * 2) * CAMPO]; };
  tela.onpointerdown = (e) => { const [x, y] = punto(e), r = S.rami[S.sel].r, t = Math.round((Math.atan2(y, x) / (2 * Math.PI) * RAGGI + RAGGI)) % RAGGI; if (Math.abs(Math.hypot(x, y) - r[t]) > 1.5) return; giu = true; tela.setPointerCapture(e.pointerId); e.preventDefault(); };
  tela.onpointermove = (e) => { if (!giu) return; const [x, y] = punto(e), r = S.rami[S.sel]; r.r = tiraContorno(r.r, x, y); Object.assign(r, misure(r.r), { corretto: true }); tratto(tela); };
  tela.onpointerup = tela.onpointercancel = () => { if (giu) { giu = false; disegna(); } };
}
function referto() {
  const t = A.$('#q-referto'); if (!t) return; const T = totali(S.rami), nomi = Object.fromEntries(TIPI());
  t.value = (t.value.trim() ? t.value.trim() + '\n' : '') + `${L('Rami pervi della sacca', 'Patent sac branches')}: ${S.rami.map((r) => `${nomi[r.tipo].toLowerCase()} ${n1(r.min)} x ${n1(r.max)} mm (${n1(r.area)} mm²)`).join('; ')}. ${L('Area totale delle origini di mesenterica inferiore e lombari', 'Total ostial area of inferior mesenteric and lumbar arteries')} ${n1(T.area)} mm² (${T.n}).`;
  t.closest('details')?.setAttribute('open', ''); messaggio(L('Copiato nel referto ✓', 'Copied to the report ✓'));
}
