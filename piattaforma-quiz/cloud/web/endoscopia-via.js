// SPDX-License-Identifier: EUPL-1.2
// «🔭 Endoscopia» (23/12/2026), dentro lo strumento CPR dell'MPR: vista interna di un lume pieno d'aria in qualsiasi TC (naso,
// trachea e bronchi, colon e stomaco distesi dal gas). Si danno due o più punti, il percorso si calcola in un worker e la vista si
// disegna sulla scheda grafica (endoscopia-ombre.js, lo stesso della pagina /endoscopia-naso.html). I piani dell'MPR seguono la
// punta. Nessun nome automatico delle strutture: su un paziente diverso non sarebbero verificati. Uso didattico.
import { EN } from './i18n.js';
import { codificaHU, TIPI, riquadro, campiona, davanti, blocchi } from './endoscopia-calcoli.js';
import { VS, FS } from './endoscopia-ombre.js';
const L = (it, en) => (EN ? en : it);
const n1 = (x) => { const s = x.toFixed(1); return EN ? s : s.replace('.', ','); };
let A = null, S = null;
const sub = (a, b) => a.map((x, k) => x - b[k]), nor = (a) => { const l = Math.hypot(...a) || 1; return a.map((x) => x / l); }, cro = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], piu = (a, b, s) => a.map((x, k) => x + b[k] * s);
const NOMI = () => ({ naso: ['👃', L('Naso', 'Nose')], aereo: ['🫁', L('Trachea e bronchi', 'Trachea and bronchi')], cavo: ['🎈', L('Colon o stomaco', 'Colon or stomach')] });
const TESTI = () => ({
  naso: [L("Clicca nell'aria della narice, o nella parte davanti della fossa nasale.", 'Click in the air of the nostril, or in the front part of the nasal cavity.'), L("Ora clicca nell'aria del rinofaringe, dietro alle fosse nasali.", 'Now click in the air of the nasopharynx, behind the nasal cavities.'), L('Serve una TC con strati sottili (meglio 1 mm o meno) e aria nelle fosse nasali.', 'You need a CT with thin slices (1 mm or less is best) and air in the nasal cavities.')],
  aereo: [L('Clicca nella trachea, in alto.', 'Click in the trachea, at the top.'), L('Ora clicca più in basso: nella trachea, in un bronco principale o lobare.', 'Now click further down: in the trachea, a main bronchus or a lobar bronchus.'), L('Serve una TC del torace con strati sottili. I bronchi piccoli non si seguono: attorno hanno il polmone, pieno d’aria.', 'You need a thin-slice chest CT. Small bronchi cannot be followed: the lung around them is full of air.')],
  cavo: [L("Clicca nell'aria, dove vuoi cominciare.", 'Click in the air, where you want to start.'), L("Clicca il punto successivo nell'aria. Nelle curve del colon aggiungi punti intermedi.", 'Click the next point in the air. Along the bends of the colon, add intermediate points.'), L('Il colon o lo stomaco devono essere distesi dal gas, come nella colon-TC. Se la parete è collassata o c’è liquido, il passaggio non si trova.', 'The colon or stomach must be distended by gas, as in CT colonography. Where the wall is collapsed or there is fluid, no passage can be found.')],
});
export function apri(ponte) {
  if (S) { chiudi(); return; }
  A = ponte; const p = document.createElement('div'); p.id = 'naso-pannello'; p.className = 'rami-pannello naso-pannello'; p.setAttribute('role', 'region'); p.setAttribute('aria-label', L('Endoscopia virtuale', 'Virtual endoscopy'));
  const gia = A.MPR.modulo.puntiCPR?.() || [];   // punti già segnati nella CPR, per esempio con «↧ Trachea»
  A.$('#mpr').append(p); A.$('#mpr').classList.add('con-rami'); S = { p, tipo: gia.length > 1 ? 'aereo' : 'naso', gia: gia.length > 1 ? gia.map((w) => [...w]) : null, punti: [], i: 0, yaw: 0, pit: 0 };
  A.MPR.modulo.modoRami({ suClic: punto, marcatori: () => (S && !S.via ? S.punti.map((w, i) => ({ w, t: String(i + 1), sel: true })) : []), chiuso: () => chiudi(true) });
  domanda();
}
const spegni = (s) => { clearInterval(s.volo); s.volo = 0; s.w?.terminate(); s.w = null; s.gl?.getExtension('WEBGL_lose_context')?.loseContext(); s.gl = null; s.tex = null; };
export function chiudi(daMotore) {
  if (!S) return; const s = S; S = null; spegni(s); s.p.remove(); A.$('#mpr').classList.remove('con-rami'); if (!daMotore) A.MPR.modulo.modoRami(null);
}
const testa = () => `<div class="rami-testa"><b>🔭 ${L('Endoscopia', 'Endoscopy')}${S.via ? ` · ${NOMI()[S.tipo][1]}` : ''}</b><button type="button" class="ghost piccolo" data-az="chiudi" title="${L('Chiudi', 'Close')}" aria-label="${L('Chiudi', 'Close')}">✕</button></div>`;
function domanda(avviso = '') {
  const t = TESTI()[S.tipo], n = S.punti.length;
  // nosemgrep: react-unsanitized-property -- solo testi fissi e numeri calcolati qui
  S.p.innerHTML = `${testa()}<div class="naso-tipi" role="group" aria-label="${L('Che cosa esplorare', 'What to explore')}">${Object.entries(NOMI()).map(([k, [e, x]]) => `<button type="button" class="ghost piccolo${k === S.tipo ? ' on' : ''}" data-az="tipo" data-k="${k}" aria-pressed="${k === S.tipo}">${e} ${x}</button>`).join('')}</div>
    ${avviso ? `<p class="rami-avviso">⚠ ${avviso}</p>` : ''}<p class="rami-msg" aria-live="polite"><b>${n + 1}.</b> ${t[Math.min(n, 1)]}</p>
    <div class="rami-az">${n > 1 ? `<button type="button" class="primary piccolo" data-az="parti">▶ ${L('Calcola il percorso', 'Compute the path')} (${n} ${L('punti', 'points')})</button>` : ''}<button type="button" class="ghost piccolo" data-az="mirino">📍 ${L('Usa il centro del mirino', 'Use the crosshair centre')}</button>${n ? `<button type="button" class="ghost piccolo" data-az="ricomincia">↶ ${L('Ricomincia', 'Start again')}</button>` : S.gia && S.tipo !== 'naso' ? `<button type="button" class="ghost piccolo" data-az="gia">${L('Usa i punti già segnati', 'Use the points already set')} (${S.gia.length})</button>` : ''}</div>
    <p class="small">${t[2]}</p>`;
  S.p.onclick = azioni; A.MPR.modulo.ridisegnaRami();
}
function azioni(e) {
  const b = e.target.closest('[data-az]'), az = b?.dataset.az; if (!az || !S) return;
  if (az === 'chiudi') chiudi(); else if (az === 'tipo') { S.tipo = b.dataset.k; S.punti = []; domanda(); } else if (az === 'mirino') { const c = A.MPR.modulo.centroMirino(); if (c) punto(c); }
  else if (az === 'gia') { S.punti = S.gia; prepara(); } else if (az === 'parti') prepara();
  else if (az === 'ricomincia') { spegni(S); Object.assign(S, { punti: [], via: null, i: 0, yaw: 0, pit: 0 }); domanda(); }
  else if (az === 'prima') { ferma(); vai(S.i - S.verso * passo()); } else if (az === 'dopo') { ferma(); vai(S.i + S.verso * passo()); } else if (az === 'vola') vola(); else if (az === 'verso') { ferma(); S.verso = -S.verso; S.yaw = S.pit = 0; const b2 = S.p.querySelector('[data-az="verso"]'); b2.setAttribute('aria-pressed', S.verso < 0); b2.classList.toggle('on', S.verso < 0); vai(S.i); } else if (az === 'grande') { S.p.classList.toggle('grande'); chiedi(); }
}
const passo = () => (S.tipo === 'naso' ? 6 : 20);   // 3 mm nel naso, 1 cm altrove (il percorso ha un punto ogni 0,5 mm)
// aria vera entro 5 mm dal punto?
const aria = (w) => { const M = A.MPR.modulo, lim = S.tipo === 'naso' ? -400 : S.tipo === 'aereo' ? -880 : -650; for (let r = 0; r <= 5; r++) for (const d of [[r, 0, 0], [-r, 0, 0], [0, r, 0], [0, -r, 0], [0, 0, r], [0, 0, -r]]) { const h = M.valoreIn(piu(w, d, 1)); if (h != null && h < lim) return true; } return false; };
function punto(w) {
  if (!S || S.via || S.w || S.attesa) return;
  if (!aria(w)) { domanda(L("Qui non c'è aria: clicca sul nero, dentro il lume.", 'There is no air here: click on the black area, inside the lumen.')); return; }
  if (S.punti.length && Math.hypot(...sub(w, S.punti.at(-1))) < 15) { domanda(L('I due punti sono troppo vicini: servono almeno 15 mm.', 'The two points are too close: at least 15 mm are needed.')); return; }
  S.punti.push([...w]); if (S.punti.length === 2 && S.tipo === 'naso') prepara(); else domanda();
}
const chiama = (dati, trasferiti) => new Promise((ok) => { const io = S, id = (io.id = (io.id || 0) + 1), w = io.w; const f = (e) => { if (e.data.id !== id) return; w.removeEventListener('message', f); ok(e.data); }; w.addEventListener('message', f); w.addEventListener('error', () => ok({ ok: false, motivo: 'errore' }), { once: true }); w.postMessage({ ...dati, id, tipo: io.tipo }, trasferiti); });
async function prepara() {
  const io = S, M = A.MPR.modulo, T = TIPI[io.tipo], fermo = () => S !== io; io.attesa = true;
  // nosemgrep: react-unsanitized-property -- testo fisso
  io.p.innerHTML = `${testa()}<p class="rami-msg" aria-live="polite">⏳ ${L("Cerco la strada nell'aria…", 'Finding the way through the air…')}</p>`; M.ridisegnaRami();
  const no = (t) => { io.attesa = false; spegni(io); io.punti = []; domanda(t); };
  if (M.inAnteprima?.()) { no(L('Le immagini si stanno ancora caricando: riprova tra poco.', 'The images are still loading: try again shortly.')); return; }
  await new Promise((r) => setTimeout(r, 40)); if (fermo()) return;
  const g = await campiona(M.valoreIn, riquadro(M.valoreIn, io.punti, T.m0, T.m1), 5e6, fermo); if (!g || fermo()) return;
  const fronte = io.tipo === 'naso' ? davanti(M.valoreIn, g, io.punti[0]) : null;
  io.w = new Worker(new URL('./endoscopia-worker.js', import.meta.url), { type: 'module' });
  const r = await chiama({ v: g.v, dim: g.dim, s: g.s, punti: io.punti.map((p) => sub(p, g.lo)), fronte }, fronte ? [g.v.buffer, fronte.buffer] : [g.v.buffer]); if (fermo()) return;
  if (!r.ok) { no(r.motivo === 'errore' ? L('Il calcolo non è riuscito su questo dispositivo.', 'The calculation failed on this device.') : r.motivo !== 'chiuso' ? L("Un punto non è nell'aria del lume: rimettili.", 'One point is not in the air of the lumen: place them again.')
    : io.tipo === 'naso' ? L("Non trovo un passaggio d'aria tra i due punti: la fossa nasale può essere chiusa (mucosa gonfia, polipi, secrezioni) o gli strati troppo spessi. Prova dall'altro lato, o parti più avanti.", 'No air passage between the two points: the nasal cavity may be blocked (swollen mucosa, polyps, secretions) or the slices too thick. Try the other side, or start further in.')
    : io.tipo === 'aereo' ? L("Non trovo un passaggio d'aria continuo: il bronco può essere troppo piccolo, chiuso da secrezioni o fuori strada. Prova con un punto più vicino.", 'No continuous air passage: the bronchus may be too small or blocked by secretions. Try a closer point.')
    : L("Non trovo un passaggio d'aria continuo: il lume è collassato, c'è liquido, oppure servono punti intermedi nelle curve.", 'No continuous air passage: the lumen is collapsed, there is fluid, or intermediate points are needed along the bends.')); return; }
  io.attesa = false; Object.assign(io, { verso: 1, via: r.via.map((p) => piu(g.lo, p, 1)), soglia: r.soglia, minimo: r.minimo });   // percorso in coordinate del paziente
  io.rov = [...io.via].reverse(); io.fini = g.s > 0.8 ? blocchi(r.via) : null; io.tex = new Map(); io.primo = { dati: r.g, dim: g.dim, s: g.s, lo: g.lo }; mostra();
}
// tutto quello che la vista mostra ma la TC non dice: colore, luce, parete, percorso (richiesta del 24/12: «tutto chiaro e trasparente»)
const spiega = (sp) => `<details class="small naso-spiega"><summary>ⓘ ${L('Perché è verde? Come leggere questa vista', 'Why is it green? How to read this view')}</summary><ul>${[
  L("Verde: è scelto apposta. La TC misura la densità, non il colore dei tessuti: arrossamenti e sangue qui non si vedono.", 'Green: it is deliberate. CT measures density, not tissue colour: redness and blood cannot be seen here.'),
  L('Chiaro e scuro: dipendono dalla luce simulata e dalla distanza, non dal tipo di tessuto.', 'Light and dark: they come from the simulated light and the distance, not from the type of tissue.'),
  L('Nero: è oltre il tratto calcolato o oltre la fine della TC. Non è un reperto.', 'Black: it is beyond the computed stretch or the end of the CT. It is not a finding.'),
  L(`Parete: è disegnata dove la densità supera ${S.soglia} HU. Un valore diverso la sposterebbe un po', quindi qui non si prendono misure.`, `Wall: it is drawn where the density exceeds ${S.soglia} HU. A different value would shift it slightly, so do not measure here.`),
  L(`Dettaglio: i punti dell'immagine usati qui distano fino a ${n1(sp)} mm (su telefono il volume viene ridotto). Ciò che è più piccolo può mancare o apparire deformato.`, `Detail: the image points used here are up to ${n1(sp)} mm apart (on phones the volume is reduced). Anything smaller may be missing or look distorted.`),
  L("Percorso: lo calcola il programma nell'aria tra i tuoi punti. Un endoscopio vero può non passare da lì.", 'Path: the software computes it through the air between your points. A real endoscope may not pass there.'),
  L("Verifica: strumento e testi sono preparati con l'intelligenza artificiale e non ancora verificati da un medico.", 'Checks: the tool and its texts were prepared with artificial intelligence and are not yet verified by a physician.'),
].map((t) => { const k = t.indexOf(':'); return `<li><b>${t.slice(0, k)}:</b>${t.slice(k + 1)}</li>`; }).join('')}</ul></details>`;
function mostra() {
  const sp = Math.max(...(A.MPR.modulo.passoVolume?.() || [1])), av = [];
  if (sp > 1.05 && S.tipo === 'naso') av.push(L(`Dettaglio fino a ${n1(sp)} mm: le pareti ossee sottili possono sembrare bucate.`, `Detail down to ${n1(sp)} mm: thin bony walls may look perforated.`));
  if (sp > 1.55 && S.tipo !== 'naso') av.push(L(`Dettaglio fino a ${n1(sp)} mm: le pareti appaiono a gradini e i particolari piccoli si perdono.`, `Detail down to ${n1(sp)} mm: walls look stepped and small features are lost.`));
  if (S.soglia > TIPI[S.tipo].soglie[0]) av.push(L('Passaggio molto stretto: ho allargato la soglia dell\'aria, quindi la parete appare più sottile del vero.', 'Very narrow passage: the air threshold was widened, so the wall looks thinner than it is.'));
  else if (S.minimo < 0.6) av.push(L('In un punto il passaggio è quasi chiuso: lì la vista è a contatto con la parete.', 'At one point the passage is almost closed: there the view touches the wall.'));
  // nosemgrep: react-unsanitized-property -- solo testi fissi e numeri calcolati qui
  S.p.innerHTML = `${testa()}<div class="naso-vista"><canvas tabindex="0" aria-label="${L("Vista dell'endoscopio: trascina o usa le frecce per guardarti intorno", 'Endoscope view: drag or use the arrow keys to look around')}"></canvas></div>
    <div class="naso-com"><button type="button" class="ghost piccolo" data-az="prima" aria-label="${L('Indietro', 'Back')}">− ${S.tipo === 'naso' ? '3 mm' : '1 cm'}</button><button type="button" class="ghost piccolo" data-az="vola">▶ ${L('Vola', 'Fly')}</button><button type="button" class="ghost piccolo" data-az="dopo" aria-label="${L('Avanti', 'Forward')}">+ ${S.tipo === 'naso' ? '3 mm' : '1 cm'}</button><button type="button" class="ghost piccolo" data-az="verso" aria-pressed="false" title="${L('Girati e torna indietro: si vede il lato nascosto delle pieghe', 'Turn round and go back: you see the hidden side of the folds')}">⇄ ${L('Al contrario', 'Backwards')}</button><button type="button" class="ghost piccolo" data-az="grande" title="${L('Ingrandisci o riduci', 'Enlarge or reduce')}" aria-label="${L('Ingrandisci o riduci', 'Enlarge or reduce')}">⛶</button></div>
    <input type="range" min="0" max="${S.via.length - 1}" value="0" aria-label="${L('Posizione lungo il percorso', 'Position along the path')}"><p class="naso-mm small"></p>
    ${av.map((t) => `<p class="rami-avviso">⚠ ${t}</p>`).join('')}
    <p class="small">${S.tipo === 'cavo' ? L("Vista calcolata, colori non reali. Residui, liquido e pieghe possono sembrare lesioni: ogni reperto si verifica sulle immagini 2D. Non sostituisce l'endoscopia. Uso didattico.", 'Computed view, colours are not real. Residue, fluid and folds may look like lesions: check every finding on the 2D images. It does not replace endoscopy. For learning only.') : L("Vista calcolata, colori non reali. Non distingue il muco dalla mucosa e non sostituisce l'endoscopia. Uso didattico.", 'Computed view, colours are not real. It cannot tell mucus from mucosa and does not replace endoscopy. For learning only.')}${S.tipo === 'naso' ? ` <a href="/endoscopia-naso${EN ? '.en' : ''}.html" target="_blank" rel="noopener">${L('Esempio con i nomi', 'Example with names')}</a>` : ''}</p>${spiega(sp)}
    <div class="rami-az"><button type="button" class="ghost piccolo" data-az="ricomincia">↶ ${L('Altro percorso', 'Another path')}</button></div>`;
  const c = S.p.querySelector('canvas'); if (!avviaGL(c)) { S.punti = []; S.via = null; domanda(L('Questo browser non mostra il 3D (serve WebGL 2).', 'This browser cannot show 3D (WebGL 2 needed).')); return; }
  S.p.querySelector('input').oninput = (e) => { ferma(); vai(+e.target.value); };
  let giu = null; const gira = (y, p) => { S.yaw = Math.max(-1.5, Math.min(1.5, y)); S.pit = Math.max(-1.2, Math.min(1.2, p)); chiedi(); };
  c.onpointerdown = (e) => { giu = [e.clientX, e.clientY, S.yaw, S.pit]; c.setPointerCapture(e.pointerId); }; c.onpointermove = (e) => { if (giu) { const k = 1.6 / c.clientWidth; gira(giu[2] - (e.clientX - giu[0]) * k, giu[3] + (e.clientY - giu[1]) * k); } }; c.onpointerup = c.onpointercancel = () => { giu = null; };
  c.ondblclick = () => gira(0, 0); c.onkeydown = (e) => { const k = { ArrowLeft: [-0.12, 0], ArrowRight: [0.12, 0], ArrowUp: [0, 0.12], ArrowDown: [0, -0.12] }[e.key]; if (k) { e.preventDefault(); e.stopPropagation(); gira(S.yaw + k[0], S.pit + k[1]); } };
  c.addEventListener('wheel', (e) => { e.preventDefault(); ferma(); vai(S.i + Math.sign(e.deltaY) * 2); }, { passive: false });
  A.MPR.modulo.ridisegnaRami(); vai(Math.round(S.via.length * 0.1));
}
function avviaGL(c) {
  const gl = c.getContext('webgl2', { antialias: false, alpha: false, preserveDrawingBuffer: true }); if (!gl) return false;
  const pr = gl.createProgram(); for (const [t, s] of [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, FS]]) { const h = gl.createShader(t); gl.shaderSource(h, s); gl.compileShader(h); gl.attachShader(pr, h); }
  gl.linkProgram(pr); if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) return false; gl.useProgram(pr);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); const l = gl.getAttribLocation(pr, 'a'); gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, 2, gl.FLOAT, false, 0, 0);
  S.gl = gl; S.U = Object.fromEntries(['P', 'F', 'R', 'U', 'B', 'K', 'Q', 'iso'].map((k) => [k, gl.getUniformLocation(pr, k)])); gl.uniform1f(S.U.K, TIPI[S.tipo].K); gl.uniform1f(S.U.Q, TIPI[S.tipo].Q);
  S.tex.set(-1, tessuto(S.primo)); S.primo = null; return true;
}
function tessuto({ dati, dim, s, lo }) {
  const { gl } = S, t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_3D, t); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1); gl.texImage3D(gl.TEXTURE_3D, 0, gl.RG8, ...dim, 0, gl.RG, gl.UNSIGNED_BYTE, dati);
  for (const k of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_3D, k, gl.LINEAR); for (const k of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T, gl.TEXTURE_WRAP_R]) gl.texParameteri(gl.TEXTURE_3D, k, gl.CLAMP_TO_EDGE);
  return { t, lo, B: dim.map((x) => x * s) };
}
// percorsi lunghi: blocco fine del tratto in cui si trova la camera, poi il successivo; intanto si vede il volume grossolano
const tratto = (i) => (S.fini ? Math.max(0, S.fini.findIndex(([, b]) => i <= b)) : -1);
async function carica() {
  const io = S; if (!io?.fini || io.carico) return; const k = tratto(io.i), q = !io.tex.has(k) ? k : k + 1 < io.fini.length && !io.tex.has(k + 1) ? k + 1 : -1; if (q < 0) return; io.carico = true;
  const [a, b] = io.fini[q], m = TIPI[io.tipo].m0.map((x) => Math.min(x, 45)), g = await campiona(A.MPR.modulo.valoreIn, riquadro(A.MPR.modulo.valoreIn, io.via.slice(a, b + 1), m, m), 4e6, () => S !== io || !io.gl);
  const r = g && S === io && io.w ? await chiama({ blocco: true, v: g.v, dim: g.dim, s: g.s, soglia: io.soglia }, [g.v.buffer]) : null; if (S !== io) return; io.carico = false; if (!r?.ok || !io.gl) return;
  io.tex.set(q, tessuto({ ...g, dati: r.g })); for (const x of [...io.tex.keys()]) if (x >= 0 && Math.abs(x - tratto(io.i)) > 1) { io.gl.deleteTexture(io.tex.get(x).t); io.tex.delete(x); }
  chiedi(); carica();
}
function camera() {
  const c = S.verso < 0 ? S.rov : S.via, i = S.verso < 0 ? c.length - 1 - S.i : S.i, p = c[i], a = c[Math.max(0, i - 6)], b = c[Math.min(c.length - 1, i + 2 * TIPI[S.tipo].avanti)], f = nor(sub(b, i > c.length - 12 ? a : p)), z = Math.abs(f[2]) < 0.95 ? [0, 0, 1] : [0, -1, 0];
  const su = nor(piu(z, f, -(z[0] * f[0] + z[1] * f[1] + z[2] * f[2]))), r = cro(f, su), g = piu(f.map((x) => x * Math.cos(S.yaw)), r, Math.sin(S.yaw)), r2 = nor(cro(g, su)), h = nor(piu(g.map((x) => x * Math.cos(S.pit)), su, Math.sin(S.pit)));
  return { p, f: h, r: r2, u: cro(r2, h) };
}
let raf = 0, piani = 0;
const chiedi = () => { if (!raf) raf = requestAnimationFrame(() => { raf = 0; disegna(); }); };
function disegna() {
  if (!S?.gl) return; const { gl, U } = S, c = gl.canvas, C = camera(), px = Math.max(64, Math.min(720, Math.round(c.clientWidth * Math.min(1.5, devicePixelRatio || 1)))); if (c.width !== px) c.width = c.height = px;
  gl.viewport(0, 0, px, px); const X = S.tex.get(tratto(S.i)) || S.tex.get(-1); gl.bindTexture(gl.TEXTURE_3D, X.t); gl.uniform3fv(U.P, sub(C.p, X.lo)); gl.uniform3fv(U.F, C.f); gl.uniform3fv(U.R, C.r); gl.uniform3fv(U.U, C.u); gl.uniform3fv(U.B, X.B); gl.uniform1f(U.iso, codificaHU(S.soglia)); gl.drawArrays(gl.TRIANGLES, 0, 3);
  S.p.querySelector('input').value = S.i; S.p.querySelector('.naso-mm').textContent = `${Math.round(S.i * 0.5)} mm ${L('di', 'of')} ${Math.round((S.via.length - 1) * 0.5)}${S.tipo !== 'cavo' ? '' : S.verso > 0 && S.i >= S.via.length - 1 ? ` · ${L('Ora premi «⇄ Al contrario» e torna indietro: dietro le pieghe può esserci altro', 'Now press “⇄ Backwards” and return: there may be more behind the folds')}` : S.verso < 0 ? ` · ${L('verso opposto', 'opposite direction')}` : ''}`;
}
function vai(i) {
  S.i = Math.max(0, Math.min(S.via.length - 1, Math.round(i))); chiedi(); carica();
  if (!piani) piani = setTimeout(() => { piani = 0; if (S?.via) A.MPR.modulo.vaiAlPunto([...S.via[S.i]]); }, 90);   // i piani dell'MPR seguono la punta
}
function ferma() { clearInterval(S.volo); S.volo = 0; const b = S.p.querySelector('[data-az="vola"]'); if (b) b.textContent = `▶ ${L('Vola', 'Fly')}`; }
function vola() { if (S.volo) { ferma(); return; } const fine = () => (S.verso < 0 ? S.i <= 0 : S.i >= S.via.length - 1); if (fine()) S.i = S.verso < 0 ? S.via.length - 1 : 0; S.yaw = S.pit = 0; S.p.querySelector('[data-az="vola"]').textContent = `■ ${L('Ferma', 'Stop')}`; S.volo = setInterval(() => { if (!S?.via || fine()) { if (S) ferma(); return; } vai(S.i + S.verso * (S.tipo === 'naso' ? 1 : 2)); }, 70); }
export const _stato = () => S && { via: S.via, i: S.i, soglia: S.soglia, minimo: S.minimo, tipo: S.tipo, verso: S.verso, fini: S.fini?.length || 0, blocchi: S.tex && [...S.tex.keys()], tratto: S.via && tratto(S.i), vai: (i, y = 0, p = 0) => { S.yaw = y; S.pit = p; vai(i); disegna(); } };   // prove automatiche
