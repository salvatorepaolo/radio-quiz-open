// turno-tsrm-sala.js (31/12/2026): la sala del TSRM. L'esame non è già fatto: si identifica il paziente, lo si prepara, si sceglie il protocollo, si
// acquisisce; l'immagine compare solo allora, si sistema la finestra, si giudica (la tengo, la rifaccio, chiamo il medico) e alla fine si manda al
// PACS. Le serie del caso restano chiuse (QZ.chiuse) finché non sono state prodotte. Contenuti in turno-tsrm-sala-dati.js, stato nella sessione.
import { MODELLI, casoSala, FINESTRE } from './turno-tsrm-sala-dati.js';
export { casoSala };
const IDENT = [
  [['Chi ho davanti? Come lo controllo?', 'Who is in front of me? How do I check?'], ['«Mi dice nome e data di nascita?», e guardo il braccialetto', '"Can you tell me your name and date of birth?", and I check the wristband'],
    ['«È lei il signor {n}?»', '"Are you {n}?"', 'A una domanda così tanti dicono sì, anche se non hanno capito. Chiedi, non suggerire.', 'Many people say yes to that, even if they did not catch it. Ask, do not suggest.'], ['Guardo la richiesta: il nome è scritto lì', 'I look at the request: the name is written there', 'La richiesta dice chi aspetti, non chi è entrato.', 'The request says who you expect, not who has walked in.']],
  [['Prima di cominciare: è la persona giusta?', 'Before starting: is this the right person?'], ['Nome e data di nascita detti da chi ho davanti, poi richiesta e braccialetto', 'Name and date of birth told by the person, then request and wristband'],
    ['È sceso dal reparto giusto, all\'ora giusta: basta', 'Right ward, right time: that is enough', 'Dallo stesso reparto oggi ne scendono sei.', 'Six people are coming down from that ward today.'], ['Il numero del letto scritto sulla cartella', 'The bed number written on the chart', 'I letti si cambiano, le persone no.', 'Beds change, people do not.']],
  [['Il paziente è entrato. Che cosa controlli?', 'The patient has come in. What do you check?'], ['Due identificativi e l\'esame richiesto, parte e lato compresi', 'Two identifiers and the exam requested, including part and side'],
    ['Il cognome: di così ce n\'è uno solo', 'The surname: there is only one like that', 'È quello che si pensa sempre, prima dell\'omonimo.', 'That is what everyone thinks, before the namesake turns up.'], ['Niente: l\'ha già controllato l\'accettazione', 'Nothing: the front desk has already checked', 'Chi fa partire i raggi controlla di persona.', 'Whoever starts the X-rays checks in person.']],
];
const STILI = ['mossa', 'rumore', 'scura', 'piatta', 'tagliata', 'storta', 'metallo', 'oggetto', 'granelli', 'strie', 'spessa', 'ombra'];
const FASI = ['bas', 'art', 'por', 'tar', 'ven'];
export const num = (s) => { let a = 2166136261; for (const c of s) a = Math.imul(a ^ c.charCodeAt(0), 16777619); a ^= a >>> 13; a = Math.imul(a, 0x5bd1e995); return (a ^ (a >>> 15)) >>> 0; };
export const ordine = (n, seme) => Array.from({ length: n }, (_, i) => [num(`${seme}|${i}`), i]).sort((a, b) => a[0] - b[0]).map((x) => x[1]);
export const nuovoStato = () => ({ a: 0, f: 'id', no: {}, sc: {}, fatte: [], voti: [], rip: 0, inutili: 0, voci: [], idv: null });
// punti di un'acquisizione: preparazione 35, protocollo 35, giudizio sull'immagine 30 (con la finestra: 25 + 5)
const perTentativi = (n) => (n ? (n === 1 ? 0.4 : 0) : 1);
export function votoAcq(v) { return Math.round(35 * perTentativi(v.p) + 35 * perTentativi(v.k) + (v.fin == null ? 30 * v.g : 20 * v.g + 10 * v.fin)); }
export function votoEsame(st) {
  const m = st.voti.length ? st.voti.reduce((s, v) => s + votoAcq(v), 0) / st.voti.length : 0;
  return Math.max(0, Math.min(100, Math.round(m * 0.9 + (st.idv === 1 ? 10 : 0) - 5 * st.inutili - (st.pacs === 0 ? 10 : 0))));
}
// ---- disegno della sala
function scena(mod, L) {
  const p = (x) => `<g class="sl-paz"${x || ''}>`, letto = '<rect x="70" y="150" width="230" height="12" rx="6" fill="#8fe3c0"/><rect x="150" y="162" width="70" height="38" rx="6" fill="#31565f"/>', steso = '<circle cx="104" cy="132" r="17" fill="#f0c39c"/><path d="M122 124h118c16 0 22 10 22 24H122z" fill="#7fb6d9"/><path d="M87 128c0-20 34-22 34-2-10-6-24-6-34 2z" fill="#4a2f1d"/>';
  if (mod === 'RX') return `<svg viewBox="0 0 400 220" aria-hidden="true"><rect y="200" width="400" height="20" fill="#17333c"/><rect x="286" y="34" width="16" height="166" fill="#31565f"/><rect x="262" y="52" width="26" height="104" rx="6" fill="#dff1ee"/><rect x="60" y="20" width="10" height="180" fill="#31565f"/><rect x="58" y="74" width="66" height="42" rx="8" fill="#9fb8bb"/><path d="M124 84h16v22h-16z" fill="#647d82"/><path class="sl-raggio" d="M140 95 262 56v96z" fill="#ffe08a"/>${p()}<circle cx="224" cy="58" r="17" fill="#f0c39c"/><path d="M207 54c0-22 34-22 34 0-10-7-24-7-34 0z" fill="#4a2f1d"/><path d="M198 200v-94c0-30 52-30 52 0v94z" fill="#7fb6d9"/></g></svg>`;
  if (mod === 'MG') return `<svg viewBox="0 0 400 220" aria-hidden="true"><rect y="200" width="400" height="20" fill="#17333c"/><rect x="228" y="18" width="46" height="182" rx="12" fill="#dff1ee"/><rect x="176" y="26" width="70" height="30" rx="10" fill="#9fb8bb"/><path class="sl-raggio" d="M206 56l-26 62h62z" fill="#ffe08a"/><rect x="160" y="100" width="74" height="7" rx="3" fill="#8fd0ea"/><rect x="156" y="122" width="82" height="16" rx="6" fill="#c3dcd8"/>${p()}<circle cx="128" cy="58" r="17" fill="#f0c39c"/><path d="M109 74c-6-46 44-46 38-6 0-14-28-18-30-2z" fill="#4a2f1d"/><path d="M102 200v-94c0-30 52-30 52 0v94z" fill="#d59ab4"/></g></svg>`;
  if (mod === 'TC') return `<svg viewBox="0 0 400 220" aria-hidden="true"><rect y="200" width="400" height="20" fill="#17333c"/><rect x="262" y="22" width="96" height="180" rx="22" fill="#dff1ee"/>${p()}${letto}${steso}</g><ellipse cx="292" cy="120" rx="22" ry="52" fill="#0b2a30"/><ellipse class="sl-giro" cx="292" cy="120" rx="26" ry="57" fill="none" stroke="#ffc66b" stroke-width="5" stroke-dasharray="26 40"/><path d="M314 22h22a22 22 0 0 1 22 22v136a22 22 0 0 1-22 22h-22z" fill="#c3dcd8"/></svg>`;
  return `<svg viewBox="0 0 400 220" aria-hidden="true"><rect y="200" width="400" height="20" fill="#17333c"/><rect x="232" y="18" width="150" height="184" rx="30" fill="#dfe7f5"/>${p()}${letto}${steso}</g><ellipse cx="268" cy="122" rx="26" ry="54" fill="#0f1f3d"/><g class="sl-onde" fill="none" stroke="#8fb8ff" stroke-width="4"><ellipse cx="268" cy="122" rx="34" ry="64"/><ellipse cx="268" cy="122" rx="42" ry="74"/></g><path d="M296 18h56a30 30 0 0 1 30 30v124a30 30 0 0 1-30 30h-56z" fill="#c5d2ea"/><text x="339" y="118" text-anchor="middle" font-family="system-ui,sans-serif" font-weight="800" font-size="15" fill="#33456b">${L('ALT', 'STOP')}</text></svg>`;
}
let viva = 0;
// H: { A (ponte con app.js), T, esc, suona, nome, leggi() → stato, salva(stato), finito(esito) }
export function mostraSala(dove, id, H) {
  const S = casoSala(id); if (!S) return false; const gia = dove.querySelector('#sala'), dopo = (x) => { const m = dove.querySelector('#tm-medico'); if (m && m.nextElementSibling !== x) m.after(x); }; if (gia?.dataset.caso === id) { dopo(gia); return true; }
  const { A, T, esc } = H, L = (x) => T(x[0], x[1]), k = T(0, 1), el = gia || document.createElement('section'), V = A.V, mia = ++viva; el.id = 'sala'; el.className = 'sala no-tr'; el.dataset.caso = id;
  if (!gia) dove.querySelector('#q-domanda').before(el); dopo(el);
  const st = H.leggi() || nuovoStato(), acq = () => S.a[st.a], mod = () => MODELLI[acq().m], modo = () => (acq().rx || S.mod === 'RX' ? 'RX' : S.mod), stage = document.querySelector('#stage');
  document.querySelector('#sala-scena')?.remove(); const sc = document.createElement('div'); sc.id = 'sala-scena'; sc.className = 'no-tr'; stage.append(sc);
  const salva = () => H.salva(st), qui = () => mia === viva && document.contains(el) && location.hash.includes(id);
  const indice = (s) => V.serie.findIndex((x) => x._i === s);
  const apriSerie = async (l) => { for (const s of l) A.QZ.chiuse.delete(s); document.querySelectorAll('#lista-serie .s').forEach((b) => { b.hidden = A.QZ.chiuse.has(V.serie[+b.dataset.i]?._i); b.disabled = false; b.classList.remove('chiusa'); }); if (V.n > 1) await A.impostaRiquadri(1); const i = indice(l[0]), due = modo() === 'MG' && l.length === 2 && !matchMedia('(max-width:700px)').matches; if (due) { await A.impostaRiquadri(2); await A.selezionaSerie(indice(l[1]), 1, { idx: 0 }); } if (i >= 0) await A.selezionaSerie(i, 0, V.serie[i].files.length > 1 ? {} : { idx: 0 }); };
  const mostraScena = (testo, via = false) => { sc.hidden = false; stage.removeAttribute('data-dif'); sc.className = `no-tr mod-${modo()}${via ? ' via' : st.f === 'id' ? ' vuota' : ''}`; sc.innerHTML = `${scena(modo(), T)}<p>${testo}</p>${via ? '<div class="sl-barra"><i></i></div>' : ''}`; };
  const finito = () => ['pacs', 'fine'].includes(st.f);
  const passi = () => `<ol class="sl-passi">${S.a.map((x, i) => `<li class="${i < st.a || finito() ? 'ok' : i === st.a ? 'ora' : ''}">${i < st.a || finito() ? '✓ ' : ''}${esc(L(x.n))}</li>`).join('')}<li class="${st.f === 'pacs' ? 'ora' : st.f === 'fine' ? 'ok' : ''}">${st.f === 'fine' ? '✓ ' : ''}PACS</li></ol>`;
  const testa = () => `<p class="sl-rich"><b>${T('Richiesta', 'Request')}:</b> ${esc(L(S.r))}</p>${passi()}`;
  const dose = () => { const n = st.fatte.length; return n ? `<p class="muted small sl-conto">${S.mod === 'RM' ? T('Sequenze acquisite', 'Sequences acquired') : T('Acquisizioni', 'Acquisitions')}: ${n}${st.rip + st.inutili ? ` · ${T('ripetute', 'repeated')}: ${st.rip + st.inutili}` : ''}</p>` : ''; };
  const disegna = (html) => { el.dataset.f = st.f; el.innerHTML = testa() + html + dose(); };
  const nota = (ok, t) => `<p class="sl-nota ${ok}" role="status">${esc(t)}</p>`;
  const su = () => { if (matchMedia('(max-width:1100px)').matches) el.scrollIntoView({ block: 'start', behavior: 'smooth' }); };
  // ---- 1. identificazione
  const passoId = (msg = '') => {
    const v = IDENT[num(id) % IDENT.length], o = ordine(3, id + 'id'), nome = H.nome || T('Rossi', 'Rossi'); mostraScena(T('Il paziente è sulla porta. Il monitor è ancora vuoto: le immagini le fai tu.', 'The patient is at the door. The monitor is still empty: you will make the images.'));
    disegna(`${msg}<fieldset><legend>${esc(v[0][k])}</legend>${o.map((i) => { const x = v[i + 1]; return `<button type="button" class="sl-opz" data-i="${i}"${st.no.id?.includes(i) ? ' disabled' : ''}>${esc(x[k].replace('{n}', nome))}</button>`; }).join('')}</fieldset>`);
    el.querySelectorAll('.sl-opz').forEach((b) => { b.onclick = () => { const i = +b.dataset.i; if (!i) { st.idv ??= 1; st.f = 'prep'; salva(); H.suona('rispondi'); preparo(); su(); return; } st.idv = 0; (st.no.id ||= []).push(i); st.voci.push({ t: `${v[i + 1][k].replace('{n}', nome)}. ${v[i + 1][2 + k]}`, s: 'errata' }); salva(); H.suona('sbagliato'); passoId(nota('ko', v[i + 1][2 + k])); }; });
  };
  // ---- 2. paziente e protocollo, poi si acquisisce
  const preparo = (msg = '') => {
    const m = mod(), dom = ['p', 'k']; mostraScena(`${esc(L(acq().n))}: ${T('pronto quando vuoi', 'ready when you are')}`);
    disegna(`${msg}<h3 class="sl-tit">${st.a + 1}. ${esc(L(acq().n))}</h3><form>${dom.map((z) => `<fieldset><legend>${esc(m[z][k])}</legend>${ordine(3, `${id}${st.a}${z}`).map((i) => { const no = (st.no[z] || []).includes(i); return `<label class="tm-voce${no ? ' no' : ''}"><input type="radio" name="sl-${z}" value="${i}"${no ? ' disabled' : st.sc[z] === i ? ' checked' : ''}><span>${esc(m[z][2][i][k])}</span></label>`; }).join('')}</fieldset>`).join('')}
      <button type="submit" class="primary sl-via">${['RX', 'MG'].includes(modo()) ? T('☢ Scatta', '☢ Expose') : modo() === 'TC' ? T('▶ Avvia la scansione', '▶ Start the scan') : T('▶ Avvia la sequenza', '▶ Start the sequence')}</button> <span class="tm-manca" role="status"></span></form>`);
    el.querySelectorAll('input').forEach((x) => { x.onchange = () => { st.sc[x.name.slice(3)] = +x.value; salva(); }; });
    el.querySelector('form').onsubmit = (e) => { e.preventDefault(); if (st.sc.p == null || st.sc.k == null) { el.querySelector('.tm-manca').textContent = T('Scegli come preparare il paziente e quale protocollo usare.', 'Choose how to prepare the patient and which protocol to use.'); return; } acquisisco(); };
  };
  const errori = () => ['p', 'k'].filter((z) => st.sc[z]).map((z) => ({ z, i: st.sc[z], o: mod()[z][2][st.sc[z]] }));
  const segnaErrori = (l) => { for (const x of l) { (st.no[x.z] ||= []).push(x.i); { const t = `${x.o[k]}. ${x.o[2 + k]}`; if (!st.voci.some((y) => y.t === t)) st.voci.push({ t, s: 'errata' }); } st.sc[x.z] = null; } };
  const acquisisco = async () => {
    const er = errori(), fermo = er.find((x) => x.o[4] === 'stop' || (FASI.includes(x.o[4]) && (acq().f?.[x.o[4]] == null)));
    if (fermo) { segnaErrori([fermo]); salva(); H.suona('sbagliato'); preparo(nota('ko', `${T('Fermo, prima dell\'acquisizione.', 'Stop, before acquiring.')} ${fermo.o[2 + k]}`)); su(); return; }
    st.f = 'img'; st.dif = er[0]?.o[4] || ''; st.vista = st.dif ? 0 : 1; st.win = null; st.fatte.push({ a: st.a, ok: er.length ? 0 : 1 }); salva();
    mostraScena(modo() === 'MG' ? T('Ferma così, un respiro e via…', 'Hold still, just one breath…') : modo() === 'RX' ? T('Fermo così, non respiri…', 'Hold still, do not breathe…') : modo() === 'TC' ? T('Il lettino si muove, il gantry gira…', 'The table moves, the gantry spins…') : T('Rumore di martelli: la sequenza è partita…', 'Hammering noises: the sequence has started…'), true);
    el.querySelectorAll('input,button').forEach((x) => { x.disabled = true; }); H.suona(modo() === 'RX' ? 'rispondi' : 'avviso');
    await new Promise((r) => setTimeout(r, matchMedia('(prefers-reduced-motion: reduce)').matches ? 300 : ['RX', 'MG'].includes(modo()) ? 1500 : 2600)); if (!qui()) return;
    await mostroImmagine(true); su();
  };
  // ---- 3. l'immagine: finestra e giudizio
  const mostroImmagine = async (nuova = false) => {
    const d = st.dif, fase = FASI.includes(d), l = fase ? [acq().f[d]] : acq().s; await apriSerie(l); if (!qui()) return; sc.hidden = true;
    if (d && !fase) stage.dataset.dif = STILI.includes(d) ? d : 'mossa'; else stage.removeAttribute('data-dif'); stage.toggleAttribute('data-due', V.n === 2);
    const p = A.P(0), fin = modo() === 'RX' ? 'rx' : mod().fin || '';
    if (fin === 'rx' && p.img && !p.img.rgb && !d) { p._giusta = [p.wc, p.ww]; const alto = num(id + st.a) % 2, s = st.win || [p.wc + (alto ? 0.36 : -0.34) * p.ww, p.ww * (alto ? 0.62 : 1.5)]; [p.wc, p.ww] = s; p.wl0 = true; A.disegna(); }
    else if (fin && nuova && !d) { const y = FINESTRE[fin === 'polmone' ? 'osso' : 'polmone']; p.wc = y[0]; p.ww = y[1]; p.wl0 = true; A.disegna(); }
    giudico(fin);
  };
  const okFinestra = (fin) => { const p = A.P(0); if (!fin || !p.img) return true; if (fin === 'rx') { const [c, w] = p._giusta || [p.wc, p.ww]; return Math.abs(p.wc - c) / w < 0.2 && Math.abs(Math.log(p.ww / w)) < 0.42; } const f = FINESTRE[fin]; return Math.abs(p.wc - f[0]) < f[1] * 0.35 && Math.abs(Math.log(p.ww / f[1])) < 0.75; };
  const giudico = (fin, msg = '') => {
    const barra = fin === 'rx' ? `<fieldset><legend>${T('Sistema l\'immagine', 'Adjust the image')}</legend><div class="sl-fin"><button type="button" data-w="l1">${T('☀ Più chiara', '☀ Lighter')}</button><button type="button" data-w="l-1">${T('🌑 Più scura', '🌑 Darker')}</button><button type="button" data-w="c1">${T('◐ Più contrasto', '◐ More contrast')}</button><button type="button" data-w="c-1">${T('○ Meno contrasto', '○ Less contrast')}</button></div><p class="muted small">${T('Oppure trascina sull\'immagine con lo strumento Finestra.', 'Or drag on the image with the Window tool.')}</p></fieldset>`
      : fin ? `<fieldset><legend>${T('Con quale finestra la guardi?', 'Which window do you use to check it?')}</legend><div class="sl-fin">${Object.entries(FINESTRE).map(([c, f]) => `<button type="button" data-f="${c}">${T(f[2], f[3])}</button>`).join('')}</div></fieldset>` : '';
    disegna(`${msg}<h3 class="sl-tit">${st.a + 1}. ${esc(L(acq().n))}</h3>${barra}<fieldset><legend>${T('Guardala bene: com\'è venuta?', 'Look carefully: how did it come out?')}</legend><button type="button" class="sl-opz" data-g="tengo">${T('✓ Va bene, la tengo', '✓ It is fine, I keep it')}</button><button type="button" class="sl-opz" data-g="rifare">${T('↻ Non va bene, la rifaccio', '↻ Not good enough, I repeat it')}</button><button type="button" class="sl-opz" data-g="medico">${T('☎ Chiamo il medico prima di decidere', '☎ I call the doctor before deciding')}</button></fieldset>`);
    const applica = (wc, ww) => { const p = A.P(0); p.wc = wc; p.ww = Math.max(1, ww); p.wl0 = true; st.win = [p.wc, p.ww]; salva(); A.disegna(); };
    el.querySelectorAll('[data-w]').forEach((b) => { b.onclick = () => { const p = A.P(0), [c, ...n] = b.dataset.w, s = +n.join(''), inv = p.img?.mono1 ? -1 : 1; if (c === 'l') applica(p.wc - inv * s * p.ww * 0.15, p.ww); else applica(p.wc, p.ww * (s > 0 ? 0.85 : 1.18)); }; });
    el.querySelectorAll('[data-f]').forEach((b) => { b.onclick = () => { const f = FINESTRE[b.dataset.f]; applica(f[0], f[1]); el.querySelectorAll('[data-f]').forEach((x) => x.classList.toggle('on', x === b)); }; });
    el.querySelectorAll('[data-g]').forEach((b) => { b.onclick = () => decido(b.dataset.g, fin); });
  };
  const chiudiAcq = (g, finOk, testo, ok = 'ok') => {   // acquisizione finita: voto e avanti
    const no = st.no, v = { p: (no.p || []).length, k: (no.k || []).length, g: Math.min(g, st.gmax ?? 1), fin: finOk }; st.voti.push(v); st.gmax = null;
    st.voci.push({ t: `${L(acq().n)}: ${v.p + v.k ? T('buona, dopo una correzione', 'good, after a correction') : T('buona al primo colpo', 'good at the first attempt')}`, s: 'corretta' });
    st.a++; st.no = {}; st.sc = {}; st.dif = ''; st.win = null; st.finKo = 0; if (st.a >= S.a.length) { st.f = 'pacs'; st.a = S.a.length - 1; } else st.f = 'prep'; salva(); H.suona('giusto');
    if (st.f === 'pacs') pacs(nota(ok, testo)); else preparo(nota(ok, testo)); su();
  };
  const decido = (c, fin) => {
    const vero = acq().vero, er = errori();
    if (st.dif) {   // l'immagine è da rifare, per una scelta di prima
      const perche = er.map((x) => x.o[2 + k]).join(' '); st.rip++; if (c === 'tengo') { st.gmax = 0; st.voci.push({ t: T('Tenuta un\'immagine da rifare', 'Kept an image that had to be repeated'), s: 'errata' }); }
      segnaErrori(er); st.dif = ''; st.f = 'prep'; salva(); H.suona(c === 'tengo' ? 'sbagliato' : 'giusto'); preparo(nota(c === 'tengo' ? 'ko' : 'ok', `${c === 'tengo' ? T('Il radiologo te la rimanda indietro.', 'The radiologist sends it back.') : c === 'medico' ? T('Il medico: «Rifalla, per favore».', 'The doctor: "Repeat it, please".') : T('Giusto, era da rifare.', 'Right, it had to be repeated.')} ${perche}`)); su(); return;
    }
    if (vero) { const giusto = c === vero[0]; if (!giusto) st.voci.push({ t: `${L(acq().n)}: ${T('un difetto non riconosciuto', 'a defect not recognised')}`, s: 'errata' }); if (vero[0] === 'rifare') st.rip++; chiudiAcq(giusto ? 1 : c === 'tengo' ? 0 : 0.5, fin ? (okFinestra(fin) ? 1 : 0) : null, vero[1 + k], giusto ? 'ok' : 'mezza'); return; }
    if (c === 'rifare') { st.inutili++; st.gmax = 0.5; st.voci.push({ t: T('Ripetuta un\'immagine che andava bene', 'Repeated an image that was fine'), s: 'errata' }); salva(); H.suona('sbagliato'); giudico(fin, nota('ko', S.mod === 'RM' ? T('Era buona: hai solo allungato l\'esame.', 'It was fine: you have only made the exam longer.') : T('Era buona: una ripetizione è dose in più per niente.', 'It was fine: a repeat is extra dose for nothing.'))); return; }
    if (c === 'medico') { st.gmax = Math.min(st.gmax ?? 1, 0.7); salva(); giudico(fin, nota('mezza', T('Il medico: «A me sembra buona. Fidati dei tuoi occhi».', 'The doctor: "Looks fine to me. Trust your eyes".'))); return; }
    if (!okFinestra(fin) && !st.finKo) { st.finKo = 1; salva(); giudico(fin, nota('mezza', fin === 'rx' ? T('L\'immagine è buona, ma così non si legge: prima sistema chiaro e contrasto.', 'The image is good, but it cannot be read like this: adjust brightness and contrast first.') : T('Con questa finestra non puoi giudicare ciò che chiede il quesito: cambiala.', 'With this window you cannot judge what the question asks: change it.'))); return; }
    chiudiAcq(1, fin ? (okFinestra(fin) ? (st.finKo ? 0.5 : 1) : 0) : null, T('Immagine buona. Avanti.', 'Good image. Next.'));
  };
  // ---- 4. invio al PACS
  const pacs = async (msg = '') => {
    sc.hidden = true; stage.removeAttribute('data-dif');
    const l = []; for (const [i, x] of S.a.entries()) { const n = st.fatte.filter((y) => y.a === i), male = n.filter((y) => !y.ok).length; for (let j = 0; j < male; j++) l.push({ t: `${L(x.n)} · ${T('scartata', 'rejected')} ${male > 1 ? j + 1 : ''}`.trim(), ok: 0 }); l.push({ t: L(x.n), ok: x.vero?.[0] === 'rifare' ? 0 : 1, m: x.vero?.[0] === 'rifare' ? T(' · mossa', ' · blurred') : '' }); }
    disegna(`${msg}<h3 class="sl-tit">${T('Che cosa mandi al PACS?', 'What do you send to the PACS?')}</h3><form><fieldset><legend class="sr-only">PACS</legend>${l.map((x, i) => `<label class="tm-voce"><input type="checkbox" value="${i}"><span>${esc(x.t + (x.m || ''))}</span></label>`).join('')}</fieldset><p class="muted small">${T('Le immagini scartate restano nel registro degli scarti, con il motivo. La dose è già registrata nel RIS.', 'Rejected images stay in the reject log, with the reason. The dose is already recorded in the RIS.')}</p><button type="submit" class="primary sl-via">${T('📤 Invia al PACS', '📤 Send to PACS')}</button> <span class="tm-manca" role="status"></span></form>`);
    el.querySelector('form').onsubmit = (e) => {
      e.preventDefault(); const s = [...el.querySelectorAll('input:checked')].map((x) => +x.value), man = el.querySelector('.tm-manca'); if (!s.length) { man.textContent = T('Non hai scelto niente da inviare.', 'You have not chosen anything to send.'); return; }
      const giusto = l.every((x, i) => !!x.ok === s.includes(i)); if (!giusto && st.pacs == null) { st.pacs = 0; st.voci.push({ t: T('Invio al PACS da correggere', 'PACS selection to correct'), s: 'errata' }); salva(); H.suona('sbagliato'); man.textContent = T('Controlla: vanno tutte le immagini buone, e solo quelle.', 'Check: send all the good images, and only those.'); return; }
      st.pacs ??= 1; salva(); el.querySelector('.sl-via').disabled = true; el.querySelector('.sl-via').textContent = T('Invio in corso…', 'Sending…'); const v = votoEsame(st);
      setTimeout(() => { if (!qui()) return; st.f = 'fine'; salva(); H.finito({ punteggio: v, perfetta: v >= 95, voci: st.voci, rip: st.rip, inutili: st.inutili }); }, 900);
    };
    const buone = S.a.map((x) => x.s).flat().filter((s) => indice(s) >= 0); await apriSerie(buone);
  };
  // stato di partenza (anche dopo aver ricaricato la pagina): le serie già fatte tornano visibili
  (async () => {
    A.QZ.chiuse = new Set(V.serie.map((s) => s._i)); document.querySelectorAll('#lista-serie .s').forEach((b) => { b.hidden = true; });
    const fatte = S.a.slice(0, ['pacs', 'fine'].includes(st.f) ? S.a.length : st.a).flatMap((x) => x.s); for (const s of fatte) A.QZ.chiuse.delete(s);
    document.querySelectorAll('#lista-serie .s').forEach((b) => { b.hidden = A.QZ.chiuse.has(V.serie[+b.dataset.i]?._i); });
    if (st.f === 'fine') { sc.hidden = true; disegna(nota('ok', T('Esame già inviato al PACS. Le immagini restano qui da guardare.', 'Exam already sent to the PACS. The images stay here to look at.'))); await apriSerie(S.a.flatMap((x) => x.s).filter((s) => indice(s) >= 0)); } else if (st.f === 'id') passoId(); else if (st.f === 'img') await mostroImmagine(); else if (st.f === 'pacs') await pacs(); else preparo();
  })();
  return true;
}
export function chiudiSala() { viva++; document.querySelector('#sala')?.remove(); document.querySelector('#sala-scena')?.remove(); document.querySelector('#stage')?.removeAttribute('data-dif'); }
