// Doppler spettrale (29/12/2026): due clic sul tracciato (picco sistolico, fine diastole) danno PSV, EDV, indice di resistenza e S/D;
// con le misure della carotide comune e dell'interna, il rapporto ICA/CCA e le fasce SRU (Grant 2003). La scala viene dalle zone
// ecografiche dell'intestazione (0018,6011). In alto i calcoli (provati in node), in basso l'interfaccia (strumenti-clinici.js).
// Le velocità sono quelle dell'ecografo, già corrette per l'angolo scelto durante l'esame: qui l'angolo non si può cambiare.

// Valvole e efflusso (30/12/2026): un solo clic sul picco dà velocità massima e gradiente (4·V², Bernoulli semplificata); con efflusso e
// valvola aortica anche il loro rapporto, con le fasce della stenosi aortica EACVI/ASE (Baumgartner 2017).

// tracciato misurabile: formato 3 (spettro), tempo in secondi in orizzontale, cm/s in verticale, linea dello zero nota
export const misurabile = (z) => z.formato === 3 && z.ux === 4 && z.uy === 7 && Number.isFinite(z.dy) && z.dy !== 0 && Number.isFinite(z.rifY);
export const spettri = (zone) => (zone || []).filter(misurabile);
export const zonaDi = (zone, pt) => spettri(zone).find((z) => pt.x >= z.x0 && pt.x <= z.x1 + 1 && pt.y >= z.y0 && pt.y <= z.y1 + 1) || null;
export const lineaZero = (z) => z.y0 + z.rifY;
// velocità in cm/s con il segno: positiva sopra la linea dello zero
export const velocita = (z, y) => (lineaZero(z) - y) * Math.abs(z.dy) + (Number.isFinite(z.v0) ? z.v0 : 0);
// dai due punti: il picco è quello più veloce, in qualunque ordine si clicchi; EDV negativa = flusso invertito in diastole
export function misura(z, a, b) {
  let va = velocita(z, a.y), vb = velocita(z, b.y);
  if (Math.abs(vb) > Math.abs(va)) [va, vb] = [vb, va];
  const psv = Math.abs(va); if (!(psv > 0)) return null;
  const edv = vb * Math.sign(va);
  return { psv, edv, ir: (psv - edv) / psv, sd: edv > 0 ? psv / edv : null, sotto: va < 0 };
}
// cuore: basta il picco, sopra o sotto la linea dello zero
export const CUORE = { av: 1, lvot: 1, tr: 1 };
export const cardiaco = (vaso) => vaso in CUORE;
export function misuraPicco(z, a) { const x = velocita(z, a.y), psv = Math.abs(x); return psv > 0 ? { psv, grad: 4 * (psv / 100) ** 2, sotto: x < 0 } : null; }
// efflusso diviso valvola aortica, con il picco più alto di ciascuno
export function rapportoAo(M) {
  const alto = (x) => Math.max(0, ...M.filter((m) => m.vaso === x).map((m) => m.psv)), v = alto('av'), e = alto('lvot');
  return v && e ? e / v : null;
}
// fasce EACVI/ASE 2017 (Eur Heart J Cardiovasc Imaging 2017;18:254-275): velocità in cm/s; rapporto efflusso/valvola
export const FASCE_AO = ['nessuna stenosi o sclerosi', 'lieve', 'moderata', 'severa'];
export const fasciaAo = (v) => (v >= 400 ? 3 : v >= 300 ? 2 : v > 250 ? 1 : 0);
export const fasciaRapportoAo = (r) => (r < 0.25 ? 3 : r <= 0.5 ? 2 : 1);
// rapporto ICA/CCA di un lato: picco più alto dell'interna diviso quello della comune (distale, se c'è)
export function rapporto(M, lato) {
  const ica = M.filter((m) => m.vaso === 'ica' && m.lato === lato), cca = M.filter((m) => m.vaso === 'cca' && m.lato === lato);
  if (!ica.length || !cca.length) return null;
  const c = cca.find((m) => m.tratto === 'dist') || cca[cca.length - 1], i = ica.reduce((p, q) => (q.psv > p.psv ? q : p));
  return { valore: i.psv / c.psv, ica: i, cca: c };
}
// fasce del consenso SRU (Radiology 2003;229:340-346, tabella 3): 0 = normale o < 50%, 1 = 50-69%, 2 = almeno 70%
export const FASCE = ['normale o < 50%', '50-69%', '≥ 70%'];
export const fasciaPsv = (v) => (v > 230 ? 2 : v >= 125 ? 1 : 0);
export const fasciaEdv = (v) => (v > 100 ? 2 : v >= 40 ? 1 : 0);
export const fasciaRapporto = (v) => (v > 4 ? 2 : v >= 2 ? 1 : 0);
export function giudizioSRU(m, r) {
  const f = { psv: fasciaPsv(m.psv), edv: fasciaEdv(m.edv), rapporto: r ? fasciaRapporto(r.valore) : null };
  const v = [f.psv, f.edv, f.rapporto].filter((x) => x != null);
  return { ...f, concordi: v.every((x) => x === v[0]) };
}
export const VASI = { cca: ['Carotide comune', 'common carotid artery'], ica: ['Carotide interna', 'internal carotid artery'], eca: ['Carotide esterna', 'external carotid artery'], vert: ['Arteria vertebrale', 'vertebral artery'], av: ['Valvola aortica', 'aortic valve'], lvot: ['Efflusso del ventricolo sinistro', 'left ventricular outflow tract'], tr: ['Rigurgito tricuspidale', 'tricuspid regurgitation'], altro: ['Altro vaso', 'other vessel'] };
const senzaLato = (x) => x === 'altro' || cardiaco(x);
export const LATI = { dx: ['destra', 'right'], sx: ['sinistra', 'left'] };
export const TRATTI = { '': ['—', ''], pross: ['tratto prossimale', 'proximal'], medio: ['tratto medio', 'mid'], dist: ['tratto distale', 'distal'] };
const num = (x, d, en) => { const t = x.toFixed(d); return en ? t : t.replace('.', ','); };
// nome del vaso: «altro» non ha lato né tratto
export function nomeVaso(m, en = false) {
  const i = en ? 1 : 0; if (senzaLato(m.vaso)) return VASI[m.vaso][i];
  const t = TRATTI[m.tratto || ''][i], l = LATI[m.lato][i];
  return en ? `${l} ${t && t + ' '}${VASI[m.vaso][1]}` : `${VASI[m.vaso][0]} ${l}${m.tratto ? ', tratto ' + { pross: 'prossimale', medio: 'medio', dist: 'distale' }[m.tratto] : ''}`;
}
// nome breve per la tabella: «Interna destra, distale», «Right distal internal»
export function nomeBreve(m, en = false) {
  const n = nomeVaso(m, en).replace(/^(Carotide|Arteria) /, '').replace(/ (carotid )?artery$/, '').replace('tratto ', '');
  return n[0].toUpperCase() + n.slice(1);
}
// testo per il referto: numeri e basta, il grado di stenosi lo scrive chi referta
export function testoReferto(M, en = false) {
  const mai = (t) => t[0].toUpperCase() + t.slice(1);
  const righe = M.map((m) => cardiaco(m.vaso) ? `${mai(nomeVaso(m, en))}: ${en ? 'peak velocity' : 'velocità massima'} ${num(m.psv / 100, 1, en)} m/s${m.vaso === 'lvot' ? '' : `, ${en ? 'peak gradient' : 'gradiente massimo'} ${num(m.grad, 0, en)} mmHg`}.` : `${mai(nomeVaso(m, en))}: PSV ${num(m.psv, 0, en)} cm/s, EDV ${num(m.edv, 0, en)} cm/s, ${en ? 'RI' : 'IR'} ${num(m.ir, 2, en)}.`);
  for (const l of ['dx', 'sx']) { const r = rapporto(M, l); if (r) righe.push(en ? `${mai(LATI[l][1])} ICA/CCA ratio ${num(r.valore, 1, en)}.` : `Rapporto ICA/CCA ${l === 'dx' ? 'destro' : 'sinistro'} ${num(r.valore, 1, en)}.`); }
  const ra = rapportoAo(M); if (ra) righe.push(en ? `Outflow tract/aortic valve velocity ratio ${num(ra, 2, en)}.` : `Rapporto tra velocità dell'efflusso e della valvola aortica ${num(ra, 2, en)}.`);
  return righe.join(' ');
}

// =====================================================================================================================
// INTERFACCIA
let A = null, pannello = null;
export const collega = (ponte, p) => { A = ponte; pannello = p; };
const S = { punti: [], zona: null, chiave: null, k: 0, M: [], serie: null, visto: null, vaso: 'cca', lato: 'dx', tratto: '' };
const chiaveDi = (k) => { const p = A.P(k); return `${p.sIdx}:${p.idx}`; };
const EN = () => document.documentElement.lang === 'en', v = (x, d = 0) => num(x, d, EN());
function nuovoCaso() { if (S.serie !== A.V.serie) { S.serie = A.V.serie; if (cardiaco(S.vaso) !== (A.V.caso?.distretto === 'Cuore')) S.vaso = A.V.caso?.distretto === 'Cuore' ? 'av' : 'cca'; S.M = []; S.punti = []; S.chiave = null; } }
// punti che servono: uno per il cuore, due per i vasi
const servono = () => (cardiaco(S.vaso) ? 1 : 2), pieno = () => S.punti.length === servono();
// la misura dell'immagine aperta: cambiare vaso per la prossima immagine non deve rinominare le precedenti
const corrente = () => S.M.find((m) => m.chiave === chiaveDi(A.V.attivo) && m.chiave === S.chiave && pieno());
const opz = (O, x) => Object.entries(O).map(([k, n]) => `<option value="${k}"${k === x ? ' selected' : ''}>${n[0]}</option>`).join('');
function esitoCuore(m) {
  const ra = m.vaso === 'tr' ? null : rapportoAo(S.M);
  let t = `<p class="dop-num"><span>Vmax <b>${v(m.psv / 100, 1)}</b> m/s</span>${m.vaso === 'lvot' ? '' : `<span><i>Gradiente massimo</i> <b>${v(m.grad)}</b> mmHg</span>`}${ra ? `<span><i>Efflusso/valvola</i> <b>${v(ra, 2)}</b></span>` : ''}</p>`;
  if (m.vaso === 'tr') return t;
  const f = m.vaso === 'av' ? `<span>Vmax → <i>${FASCE_AO[fasciaAo(m.psv)]}</i></span>` : '', g = ra ? `<span><i>Efflusso/valvola</i> → <i>${FASCE_AO[fasciaRapportoAo(ra)]}</i></span>` : '';
  if (f || g) t += `<p class="small"><span>Fasce EACVI/ASE:</span> ${[f, g].filter(Boolean).join(' · ')}</p>`;
  if (!ra) t += `<p class="small muted">${m.vaso === 'av' ? 'Misura anche l\'efflusso (Doppler pulsato) per avere il rapporto.' : 'Misura anche la valvola aortica (Doppler continuo) per avere il rapporto.'}</p>`;
  return t;
}
function esito(m) {
  if (cardiaco(m.vaso)) return esitoCuore(m);
  const r = m.vaso === 'ica' || m.vaso === 'cca' ? rapporto(S.M, m.lato) : null;
  let t = `<p class="dop-num"><span>PSV <b>${v(m.psv)}</b> cm/s</span><span>EDV <b>${v(m.edv)}</b> cm/s</span><span>IR <b>${v(m.ir, 2)}</b></span>${m.sd ? `<span>S/D <b>${v(m.sd, 1)}</b></span>` : ''}${r ? `<span>ICA/CCA <b>${v(r.valore, 1)}</b></span>` : ''}</p>`;
  if (m.edv < 0) t += '<p class="small">In diastole il flusso si inverte.</p>';
  if (m.vaso === 'ica') {
    const g = giudizioSRU(m, r);
    t += `<p class="small"><span>Fasce SRU:</span> <span>PSV → ${FASCE[g.psv]}</span> · <span>EDV → ${FASCE[g.edv]}</span>${r ? ` · <span>ICA/CCA → ${FASCE[g.rapporto]}</span>` : ''}</p>`;
    if (!g.concordi) t += '<p class="small avviso">I parametri non sono concordi: guarda la placca, il lume al color e l\'altro lato.</p>';
    if (!r) t += '<p class="small muted">Misura anche la carotide comune dello stesso lato per avere il rapporto.</p>';
  }
  return t;
}
export function apri() {
  nuovoCaso();
  const k = A.V.attivo, img = A.P(k)?.img, ch = chiaveDi(k), gia = S.chiave !== ch && S.M.find((x) => x.chiave === ch);
  if (gia) { Object.assign(S, { chiave: ch, k, zona: gia.zona, punti: [...gia.punti], vaso: gia.vaso, lato: gia.lato, tratto: gia.tratto }); queueMicrotask(() => A.disegna()); }   // immagine già misurata: tornano i punti
  const c = S.chiave === ch, n = c ? S.punti.length : 0, m = c ? corrente() : null;
  S.visto = `${k}:${ch}`;
  const c0 = spettri(img?.zone).length > 0;
  const guida = !c0 ? (img?.zone ? 'In questa immagine non c\'è un tracciato Doppler da misurare: scorri fino a un tracciato.' : 'Questa immagine non riporta la scala delle velocità: non si può misurare.')
    : cardiaco(S.vaso) ? (n ? 'Fatto. Un nuovo clic ricomincia.' : 'Un clic sul punto più veloce del tracciato, sul bordo.')
    : n === 0 ? 'Clic 1 di 2: il picco sistolico, sul bordo del tracciato.' : n === 1 ? 'Clic 2 di 2: la fine della diastole, subito prima del picco successivo.' : 'Fatto. Un nuovo clic ricomincia.';
  const righe = S.M.map((x, i) => `<tr><td>${A.esc(nomeBreve(x, EN()))}</td>${cardiaco(x.vaso) ? `<td colspan="3">${v(x.psv / 100, 1)} m/s${x.vaso === 'lvot' ? '' : ` · ${v(x.grad)} mmHg`}</td>` : `<td>${v(x.psv)}</td><td>${v(x.edv)}</td><td>${v(x.ir, 2)}</td>`}<td><button class="ghost piccolo" data-dop-via="${i}" title="Togli la misura" aria-label="Togli la misura">✕</button></td></tr>`).join('');
  const b = pannello('Doppler: velocità', `<div class="riga dop-vaso"><select id="dop-vaso" aria-label="Vaso">${opz(VASI, S.vaso)}</select><select id="dop-lato" aria-label="Lato"${senzaLato(S.vaso) ? ' disabled' : ''}${cardiaco(S.vaso) ? ' hidden' : ''}>${opz(LATI, S.lato)}</select><select id="dop-tratto" aria-label="Tratto"${senzaLato(S.vaso) ? ' disabled' : ''}${cardiaco(S.vaso) ? ' hidden' : ''}>${opz(TRATTI, S.tratto)}</select></div>
    <p class="small" id="dop-guida">${guida}</p>${m ? esito(m) : ''}
    ${righe ? `<div class="dop-scorri"><table class="dop-tab"><thead><tr><th>Vaso</th>${S.M.every((x) => cardiaco(x.vaso)) ? '<th colspan="3">Velocità massima</th>' : '<th>PSV</th><th>EDV</th><th>IR</th>'}<th></th></tr></thead><tbody>${righe}</tbody></table></div>` : ''}
    <div class="riga"><button id="dop-ref" class="piccolo"${S.M.length ? '' : ' disabled'}>Copia nel referto</button><button id="dop-via" class="ghost piccolo"${n ? '' : ' disabled'}>Ricomincia</button></div>
    <p class="small muted">${cardiaco(S.vaso) ? 'Il fascio deve essere allineato al getto: se è inclinato, la velocità vera è più alta.' : 'Le velocità valgono con l\'angolo di correzione impostato durante l\'esame (al massimo 60°).'}</p>`);
  const cambia = (campo) => (e) => { if (campo === 'vaso' && cardiaco(S.vaso) !== cardiaco(e.target.value)) { togliCorrente(); S.punti = []; A.disegna(); } S[campo] = e.target.value; const x = corrente(); if (x) Object.assign(x, { vaso: S.vaso, lato: S.lato, tratto: S.tratto }); apri(); };
  for (const x of ['vaso', 'lato', 'tratto']) b.querySelector('#dop-' + x).addEventListener('change', cambia(x));
  b.querySelector('#dop-via').addEventListener('click', ricomincia);
  b.querySelector('#dop-ref').addEventListener('click', () => { if (A.inserisciNelReferto(testoReferto(S.M, EN())) !== false) A.avvisoBreve('Misure copiate nel referto'); });
  b.querySelectorAll('[data-dop-via]').forEach((t) => t.addEventListener('click', () => { const [x] = S.M.splice(+t.dataset.dopVia, 1); if (x?.chiave === S.chiave) S.punti = []; apri(); A.disegna(); }));
}
function togliCorrente() { if (pieno()) S.M = S.M.filter((m) => m.chiave !== S.chiave); }
function ricomincia() { togliCorrente(); S.punti = []; apri(); A.disegna(); }
export function punto(k, pt) {
  nuovoCaso();
  const z = zonaDi(A.P(k)?.img?.zone, pt), ch = chiaveDi(k);
  if (!z) { apri(); A.avvisoBreve(spettri(A.P(k)?.img?.zone).length ? 'Clicca dentro il tracciato Doppler' : 'In questa immagine non c\'è un tracciato Doppler con la scala'); return; }
  if (S.chiave !== ch || S.k !== k || S.zona !== z || S.punti.length >= servono()) S.punti = [];
  Object.assign(S, { chiave: ch, k, zona: z }); S.punti.push({ x: pt.x, y: pt.y });
  if (pieno()) {
    const m = cardiaco(S.vaso) ? misuraPicco(z, S.punti[0]) : misura(z, ...S.punti);
    S.M = S.M.filter((x) => x.chiave !== ch);
    if (m) S.M.push({ ...m, zona: z, punti: [...S.punti], chiave: ch, vaso: S.vaso, lato: S.lato, tratto: S.tratto }); else S.punti = [];
  }
  apri(); A.disegna();
}
export function tasto(e) {
  if (!S.punti.length) return false;
  if (e.key === 'Backspace' || e.key === 'Delete') { togliCorrente(); S.punti.pop(); apri(); A.disegna(); return true; }
  if (e.key === 'Escape') { ricomincia(); return true; }
  return false;
}
export function disegna(k, g) {
  if (A.V.tool !== 'doppler') return;
  // cambiata immagine o riquadro: il pannello si aggiorna da solo
  if (k === A.V.attivo && S.visto !== `${k}:${chiaveDi(k)}` && A.P(k)?.img) { S.visto = `${k}:${chiaveDi(k)}`; queueMicrotask(() => { if (A.V.tool === 'doppler') apri(); }); }
  if (S.serie !== A.V.serie || !S.punti.length || S.k !== k || S.chiave !== chiaveDi(k)) return;
  const c = A.ctx, z = S.zona, riga = (y, col, tr) => { const a = A.aSchermo(g, { x: z.x0, y }), b = A.aSchermo(g, { x: z.x1, y }); c.save(); c.strokeStyle = col; c.lineWidth = 1.5; c.setLineDash(tr); c.beginPath(); c.moveTo(a.x, a.y); c.lineTo(b.x, b.y); c.stroke(); c.restore(); };
  riga(lineaZero(z), '#41d1ff', [6, 4]);
  const V2 = S.punti.map((p) => Math.abs(velocita(z, p.y))), alto = S.punti.length === 2 && V2[1] > V2[0] ? 1 : 0;
  S.punti.forEach((p, i) => {
    const q = A.aSchermo(g, p), n = cardiaco(S.vaso) ? 'Vmax' : i === alto ? 'PSV' : 'EDV';
    riga(p.y, 'rgba(255,211,77,.55)', [2, 4]);
    c.save(); c.fillStyle = '#fff'; c.strokeStyle = '#000'; c.beginPath(); c.arc(q.x, q.y, 4, 0, 2 * Math.PI); c.fill(); c.stroke(); c.font = 'bold 13px system-ui, sans-serif'; A.testoContorno(cardiaco(S.vaso) ? `${n} ${v(V2[i] / 100, 1)} m/s` : `${n} ${v(V2[i])} cm/s`, q.x + 9, q.y - 8, '#ffd34d'); c.restore();
  });
}
