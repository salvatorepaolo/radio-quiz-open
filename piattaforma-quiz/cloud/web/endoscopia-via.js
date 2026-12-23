// SPDX-License-Identifier: EUPL-1.2
// «Naso» (23/12/2026), dentro lo strumento CPR dell'MPR: endoscopia virtuale su qualsiasi TC con aria nelle fosse nasali. Due
// punti (narice e rinofaringe), il percorso si calcola da solo in un worker e la vista interna si disegna sulla scheda grafica
// con lo stesso metodo della pagina /endoscopia-naso.html. I piani dell'MPR seguono la punta. Nessun nome automatico delle
// strutture: su un paziente diverso non sarebbero verificati. Uso didattico.
import { EN } from './i18n.js';
import { codificaHU, ritaglia } from './endoscopia-calcoli.js';
const L = (it, en) => (EN ? en : it);
const FOV = Math.tan(46 * Math.PI / 180), n1 = (x) => { const s = x.toFixed(1); return EN ? s : s.replace('.', ','); };
let A = null, S = null;
const sub = (a, b) => a.map((x, k) => x - b[k]), nor = (a) => { const l = Math.hypot(...a) || 1; return a.map((x) => x / l); }, cro = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], piu = (a, b, s) => a.map((x, k) => x + b[k] * s);
const VS=`#version 300 es
in vec2 a;out vec2 q;void main(){q=a;gl_Position=vec4(a,0.,1.);}`;
const FS=`#version 300 es
precision highp float;precision highp sampler3D;in vec2 q;out vec4 o;uniform sampler3D V;uniform vec3 P,F,R,U;uniform float iso;
uniform vec3 B;
vec2 s(vec3 p){return texture(V,p/B).rg;}
vec3 n(vec3 p,float e){vec2 h=vec2(e,0.);return -vec3(s(p+h.xyy).r-s(p-h.xyy).r,s(p+h.yxy).r-s(p-h.yxy).r,s(p+h.yyx).r-s(p-h.yyx).r);}
float ru(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
#define H(c) fract(sin(dot(i+c,vec3(12.99,78.23,37.72)))*43758.5)
return mix(mix(mix(H(vec3(0)),H(vec3(1,0,0)),f.x),mix(H(vec3(0,1,0)),H(vec3(1,1,0)),f.x),f.y),mix(mix(H(vec3(0,0,1)),H(vec3(1,0,1)),f.x),mix(H(vec3(0,1,1)),H(vec3(1,1,1)),f.x),f.y),f.z);}
void main(){float r=length(q);if(r>1.){o=vec4(0.);return;}
 vec3 d=normalize(F+(R*q.x+U*q.y)*${FOV.toFixed(4)}*(1.+.12*r*r)),p;float t=.05,a=.05;bool c=false;
 for(int k=0;k<150;k++){p=P+d*t;if(any(lessThan(p,vec3(0)))||any(greaterThan(p,B)))break;vec2 v=s(p);if(v.r>iso){c=true;break;}a=t;t+=max(.12,v.g*12.75*.85-.35);if(t>95.)break;}
 if(!c){o=vec4(.015,.008,.008,1.);return;}
 for(int k=0;k<6;k++){float m=(a+t)*.5;if(s(P+d*m).r>iso)t=m;else a=m;}
 p=P+d*t;vec3 g=normalize(n(p,.55)+n(p,1.1)*.8);float l=max(dot(g,-d),0.),ao=clamp(s(p+g*1.6).g*12.75/1.5,0.,1.)*.55+clamp(s(p+g*4.).g*12.75/3.5,0.,1.)*.45;
 float at=1./(1.+t*t/420.),m=ru(p*1.3)*.6+ru(p*4.)*.4;
 vec3 b=mix(vec3(.80,.36,.33),vec3(.93,.58,.52),m*.55+.45*ao);b=mix(b*vec3(.8,.5,.5),b,.35+.65*ao);
 vec3 k=b*(.10+.95*pow(l,.8))*at*(.45+.55*ao)*1.45;vec3 g2=normalize(g+(vec3(ru(p*3.),ru(p*3.+7.),ru(p*3.+13.))-.5)*.1);
 k+=vec3(1.,.95,.9)*pow(max(dot(g2,-d),0.),60.)*.45*at;k*=smoothstep(1.,.86,r);o=vec4(pow(k,vec3(.8)),1.);}`;
const DOMANDE = () => [L("1 di 2 · Clicca nell'aria della narice, o nella parte davanti della fossa nasale.", '1 of 2 · Click in the air of the nostril, or in the front part of the nasal cavity.'),
  L("2 di 2 · Ora clicca nell'aria del rinofaringe, dietro alle fosse nasali.", '2 of 2 · Now click in the air of the nasopharynx, behind the nasal cavities.')];
export function apri(ponte) {
  if (S) { chiudi(); return; }
  A = ponte; const p = document.createElement('div'); p.id = 'naso-pannello'; p.className = 'rami-pannello naso-pannello'; p.setAttribute('role', 'region'); p.setAttribute('aria-label', L('Endoscopia del naso', 'Nasal endoscopy'));
  A.$('#mpr').append(p); A.$('#mpr').classList.add('con-rami'); S = { p, punti: [], i: 0, yaw: 0, pit: 0 };
  A.MPR.modulo.modoRami({ suClic: punto, marcatori: () => (S && !S.via ? S.punti.map((w, i) => ({ w, t: String(i + 1), sel: true })) : []), chiuso: () => chiudi(true) });
  domanda();
}
export function chiudi(daMotore) {
  if (!S) return; const { p, volo, w, gl } = S; S = null; clearInterval(volo); w?.terminate(); gl?.getExtension('WEBGL_lose_context')?.loseContext(); p.remove(); A.$('#mpr').classList.remove('con-rami'); if (!daMotore) A.MPR.modulo.modoRami(null);
}
const testa = () => `<div class="rami-testa"><b>👃 ${L('Endoscopia del naso', 'Nasal endoscopy')}</b><button type="button" class="ghost piccolo" data-az="chiudi" title="${L('Chiudi', 'Close')}" aria-label="${L('Chiudi', 'Close')}">✕</button></div>`;
function domanda(avviso = '') {
  // nosemgrep: react-unsanitized-property -- solo testi fissi e numeri calcolati qui
  S.p.innerHTML = `${testa()}${avviso ? `<p class="rami-avviso">⚠ ${avviso}</p>` : ''}<p class="rami-msg" aria-live="polite">${DOMANDE()[S.punti.length]}</p>
    <div class="rami-az"><button type="button" class="ghost piccolo" data-az="mirino">📍 ${L('Usa il centro del mirino', 'Use the crosshair centre')}</button>${S.punti.length ? `<button type="button" class="ghost piccolo" data-az="ricomincia">↶ ${L('Ricomincia', 'Start again')}</button>` : ''}</div>
    <p class="small">${L('Serve una TC con strati sottili (meglio 1 mm o meno) e aria nelle fosse nasali. I piani si scorrono e si ingrandiscono come sempre.', 'You need a CT with thin slices (1 mm or less is best) and air in the nasal cavities. Scroll and zoom the planes as usual.')}</p>`;
  S.p.onclick = azioni; A.MPR.modulo.ridisegnaRami();
}
function azioni(e) {
  const az = e.target.closest('[data-az]')?.dataset.az; if (!az || !S) return;
  if (az === 'chiudi') chiudi(); else if (az === 'mirino') { const c = A.MPR.modulo.centroMirino(); if (c) punto(c); }
  else if (az === 'ricomincia') { clearInterval(S.volo); S.volo = 0; S.gl?.getExtension('WEBGL_lose_context')?.loseContext(); Object.assign(S, { punti: [], via: null, gl: null, i: 0, yaw: 0, pit: 0 }); domanda(); }
  else if (az === 'prima') { ferma(); vai(S.i - 6); } else if (az === 'dopo') { ferma(); vai(S.i + 6); } else if (az === 'vola') vola(); else if (az === 'grande') { S.p.classList.toggle('grande'); chiedi(); }
}
// aria vera entro 5 mm dal punto?
const aria = (w) => { const M = A.MPR.modulo; for (let r = 0; r <= 5; r++) for (const d of [[r, 0, 0], [-r, 0, 0], [0, r, 0], [0, -r, 0], [0, 0, r], [0, 0, -r]]) { const h = M.valoreIn(piu(w, d, 1)); if (h != null && h < -400) return true; } return false; };
function punto(w) {
  if (!S || S.via || S.w) return;
  if (!aria(w)) { domanda(L("Qui non c'è aria: clicca sul nero, dentro il naso.", 'There is no air here: click on the black area, inside the nose.')); return; }
  S.punti.push([...w]); if (S.punti.length === 2 && Math.hypot(...sub(S.punti[1], S.punti[0])) < 15) { S.punti.pop(); domanda(L('I due punti sono troppo vicini: servono almeno 15 mm.', 'The two points are too close: at least 15 mm are needed.')); return; }
  if (S.punti.length < 2) domanda(); else prepara();
}
async function prepara() {
  const io = S, M = A.MPR.modulo;
  // nosemgrep: react-unsanitized-property -- testo fisso
  io.p.innerHTML = `${testa()}<p class="rami-msg" aria-live="polite">⏳ ${L('Cerco la strada nell\'aria…', 'Finding the way through the air…')}</p>`; M.ridisegnaRami();
  if (M.inAnteprima?.()) { S.punti = []; domanda(L('Le immagini si stanno ancora caricando: riprova tra poco.', 'The images are still loading: try again shortly.')); return; }
  await new Promise((r) => setTimeout(r, 40)); if (S !== io) return;
  const g = ritaglia(M.valoreIn, ...io.punti), w = io.w = new Worker(new URL('./endoscopia-worker.js', import.meta.url), { type: 'module' });
  const r = await new Promise((ok) => { w.onmessage = (e) => ok(e.data); w.onerror = () => ok({ ok: false, motivo: 'errore' }); w.postMessage({ v: g.v, dim: g.dim, s: g.s, a: g.a, b: g.b, fronte: g.fronte }, [g.v.buffer, g.fronte.buffer]); });
  w.terminate(); if (S !== io) return; io.w = null;
  if (!r.ok) { io.punti = []; domanda(r.motivo === 'chiuso' ? L("Non trovo un passaggio d'aria tra i due punti: la fossa nasale può essere chiusa (mucosa gonfia, polipi, secrezioni) o gli strati troppo spessi. Prova dall'altro lato, o parti più avanti.", 'No air passage between the two points: the nasal cavity may be blocked (swollen mucosa, polyps, secretions) or the slices too thick. Try the other side, or start further in.')
    : r.motivo === 'errore' ? L('Il calcolo non è riuscito su questo dispositivo.', 'The calculation failed on this device.') : L("Un punto non è nell'aria del naso: rimettili.", 'One point is not in the nasal air: place them again.')); return; }
  Object.assign(io, { via: r.via, lo: g.lo, dim: g.dim, s: g.s, soglia: r.soglia, minimo: r.minimo }); mostra(r.g);
}
function mostra(g) {
  const sp = Math.max(...(A.MPR.modulo.passoVolume?.() || [1])), av = [];
  if (sp > 1.05) av.push(L(`Strati di ${n1(sp)} mm: le pareti ossee sottili possono sembrare bucate.`, `${n1(sp)} mm slices: thin bony walls may look perforated.`));
  if (S.soglia > -450) av.push(L('Passaggio molto stretto: ho allargato la soglia dell\'aria, quindi la mucosa appare più sottile del vero.', 'Very narrow passage: the air threshold was widened, so the mucosa looks thinner than it is.'));
  else if (S.minimo < 0.6) av.push(L('In un punto il passaggio è quasi chiuso: lì la vista è a contatto con la parete.', 'At one point the passage is almost closed: there the view touches the wall.'));
  // nosemgrep: react-unsanitized-property -- solo testi fissi e numeri calcolati qui
  S.p.innerHTML = `${testa()}<div class="naso-vista"><canvas tabindex="0" aria-label="${L("Vista dell'endoscopio: trascina o usa le frecce per guardarti intorno", 'Endoscope view: drag or use the arrow keys to look around')}"></canvas></div>
    <div class="naso-com"><button type="button" class="ghost piccolo" data-az="prima" aria-label="${L('Indietro di 3 mm', 'Back 3 mm')}">− 3 mm</button><button type="button" class="ghost piccolo" data-az="vola">▶ ${L('Vola', 'Fly')}</button><button type="button" class="ghost piccolo" data-az="dopo" aria-label="${L('Avanti di 3 mm', 'Forward 3 mm')}">+ 3 mm</button><button type="button" class="ghost piccolo" data-az="grande" title="${L('Ingrandisci o riduci', 'Enlarge or reduce')}" aria-label="${L('Ingrandisci o riduci', 'Enlarge or reduce')}">⛶</button></div>
    <input type="range" min="0" max="${S.via.length - 1}" value="0" aria-label="${L('Posizione lungo il percorso', 'Position along the path')}"><p class="naso-mm small"></p>
    ${av.map((t) => `<p class="rami-avviso">⚠ ${t}</p>`).join('')}
    <p class="small">${L('Vista calcolata, colori non reali. Non distingue il muco dalla mucosa e non sostituisce l\'endoscopia. Uso didattico.', 'Computed view, colours are not real. It cannot tell mucus from mucosa and does not replace endoscopy. For learning only.')} <a href="/endoscopia-naso${EN ? '.en' : ''}.html" target="_blank" rel="noopener">${L('Esempio con i nomi', 'Example with names')}</a></p>
    <div class="rami-az"><button type="button" class="ghost piccolo" data-az="ricomincia">↶ ${L('Altro percorso', 'Another path')}</button></div>`;
  const c = S.p.querySelector('canvas'); if (!avviaGL(c, g)) { S.punti = []; S.via = null; domanda(L('Questo browser non mostra il 3D (serve WebGL 2).', 'This browser cannot show 3D (WebGL 2 needed).')); return; }
  S.p.querySelector('input').oninput = (e) => { ferma(); vai(+e.target.value); };
  let giu = null; const gira = (y, p) => { S.yaw = Math.max(-1.5, Math.min(1.5, y)); S.pit = Math.max(-1.2, Math.min(1.2, p)); chiedi(); };
  c.onpointerdown = (e) => { giu = [e.clientX, e.clientY, S.yaw, S.pit]; c.setPointerCapture(e.pointerId); }; c.onpointermove = (e) => { if (giu) { const k = 1.6 / c.clientWidth; gira(giu[2] - (e.clientX - giu[0]) * k, giu[3] + (e.clientY - giu[1]) * k); } }; c.onpointerup = c.onpointercancel = () => { giu = null; };
  c.ondblclick = () => gira(0, 0); c.onkeydown = (e) => { const k = { ArrowLeft: [-0.12, 0], ArrowRight: [0.12, 0], ArrowUp: [0, 0.12], ArrowDown: [0, -0.12] }[e.key]; if (k) { e.preventDefault(); e.stopPropagation(); gira(S.yaw + k[0], S.pit + k[1]); } };
  c.addEventListener('wheel', (e) => { e.preventDefault(); ferma(); vai(S.i + Math.sign(e.deltaY) * 2); }, { passive: false });
  A.MPR.modulo.ridisegnaRami(); vai(Math.round(S.via.length * 0.1));
}
function avviaGL(c, dati) {
  const gl = c.getContext('webgl2', { antialias: false, alpha: false, preserveDrawingBuffer: true }); if (!gl) return false;
  const pr = gl.createProgram(); for (const [t, s] of [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, FS]]) { const h = gl.createShader(t); gl.shaderSource(h, s); gl.compileShader(h); gl.attachShader(pr, h); }
  gl.linkProgram(pr); if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) return false; gl.useProgram(pr);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); const l = gl.getAttribLocation(pr, 'a'); gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, 2, gl.FLOAT, false, 0, 0);
  gl.bindTexture(gl.TEXTURE_3D, gl.createTexture()); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1); gl.texImage3D(gl.TEXTURE_3D, 0, gl.RG8, ...S.dim, 0, gl.RG, gl.UNSIGNED_BYTE, dati);
  for (const k of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_3D, k, gl.LINEAR); for (const k of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T, gl.TEXTURE_WRAP_R]) gl.texParameteri(gl.TEXTURE_3D, k, gl.CLAMP_TO_EDGE);
  S.gl = gl; S.U = Object.fromEntries(['P', 'F', 'R', 'U', 'B', 'iso'].map((k) => [k, gl.getUniformLocation(pr, k)])); return true;
}
function camera() {
  const c = S.via, i = S.i, p = c[i], a = c[Math.max(0, i - 6)], b = c[Math.min(c.length - 1, i + 22)], f = nor(sub(b, i > c.length - 12 ? a : p)), z = Math.abs(f[2]) < 0.95 ? [0, 0, 1] : [0, -1, 0];
  const su = nor(piu(z, f, -(z[0] * f[0] + z[1] * f[1] + z[2] * f[2]))), r = cro(f, su), g = piu(f.map((x) => x * Math.cos(S.yaw)), r, Math.sin(S.yaw)), r2 = nor(cro(g, su)), h = nor(piu(g.map((x) => x * Math.cos(S.pit)), su, Math.sin(S.pit)));
  return { p, f: h, r: r2, u: cro(r2, h) };
}
let raf = 0, piani = 0;
const chiedi = () => { if (!raf) raf = requestAnimationFrame(() => { raf = 0; disegna(); }); };
function disegna() {
  if (!S?.gl) return; const { gl, U } = S, c = gl.canvas, C = camera(), px = Math.max(64, Math.min(720, Math.round(c.clientWidth * Math.min(1.5, devicePixelRatio || 1)))); if (c.width !== px) c.width = c.height = px;
  gl.viewport(0, 0, px, px); gl.uniform3fv(U.P, C.p); gl.uniform3fv(U.F, C.f); gl.uniform3fv(U.R, C.r); gl.uniform3fv(U.U, C.u); gl.uniform3fv(U.B, S.dim.map((x) => x * S.s)); gl.uniform1f(U.iso, codificaHU(S.soglia)); gl.drawArrays(gl.TRIANGLES, 0, 3);
  S.p.querySelector('input').value = S.i; S.p.querySelector('.naso-mm').textContent = `${Math.round(S.i * 0.5)} mm ${L('di', 'of')} ${Math.round((S.via.length - 1) * 0.5)}`;
}
function vai(i) {
  S.i = Math.max(0, Math.min(S.via.length - 1, Math.round(i))); chiedi();
  if (!piani) piani = setTimeout(() => { piani = 0; if (S?.via) A.MPR.modulo.vaiAlPunto(piu(S.lo, S.via[S.i], 1)); }, 90);   // i piani dell'MPR seguono la punta
}
function ferma() { clearInterval(S.volo); S.volo = 0; const b = S.p.querySelector('[data-az="vola"]'); if (b) b.textContent = `▶ ${L('Vola', 'Fly')}`; }
function vola() { if (S.volo) { ferma(); return; } if (S.i >= S.via.length - 1) S.i = 0; S.yaw = S.pit = 0; S.p.querySelector('[data-az="vola"]').textContent = `■ ${L('Ferma', 'Stop')}`; S.volo = setInterval(() => { if (!S?.via || S.i >= S.via.length - 1) { if (S) ferma(); return; } vai(S.i + 1); }, 70); }
export const _stato = () => S && { via: S.via, i: S.i, soglia: S.soglia, minimo: S.minimo, dim: S.dim, s: S.s, vai: (i, y = 0, p = 0) => { S.yaw = y; S.pit = p; vai(i); disegna(); } };   // prove automatiche
