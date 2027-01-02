// Strumenti clinici del 5/12/2026: costole srotolate (TC del trauma), perfusione TC (ictus), curve intensità-tempo con
// giudizio (surrene, fegato, dinamica RM), anca (indice acetabolare, angolo CE, Graf), dismetria degli arti, età ossea
// con atlante di confronto. I calcoli sono in clinici-calcoli.js (provati in node); qui l'interfaccia.
// Si carica solo quando serve (app.js, caricaClinici), con i nomi di app.js letti come A.nome (ponte PONTE_CL).
import * as C from './clinici-calcoli.js';
import * as D from './doppler.js';
import * as S from './fratture-sede.js';
import * as MI from './marchio-ia.js';   // marcatura dei risultati dell'IA (AI Act art. 50.2)
let A = null;
export const collega = (p) => { A = p; D.collega(p, (t, c) => { CL.aperto = 'doppler'; return pannello(t, c); }); };
const CL = { spessore: 12, perf: null, anca: { modo: 'ai', punti: [], chiave: null, mesi: null, settimane: null }, curve: null };
const v1 = (x, d = 1) => (x == null || !Number.isFinite(x) ? '—' : A.virgola(x, d));
const box = () => A.$('#clin-pannello');
function caricamento(t) { const b = A.$('#caricamento'); if (!b) return; if (t == null) { b.hidden = true; return; } b.hidden = false; b.textContent = t; }
// 5/12/2026: collegamento ai riferimenti scientifici dello strumento (riferimenti.html)
const RIF_CLIN = [[/Perfusione/, 'perfusione'], [/Curve/, 'surrene'], [/Anca/, 'anca'], [/Costole/, 'costole'], [/Doppler/, 'doppler'], [/Età ossea/, 'eta-ossea']];
function pannello(titolo, corpo) {
  const b = box(); b.hidden = false; if (!/Costole/.test(titolo) && b._finOss) import('./finestra-strumento.js').then((m) => m.lascia(b));
  const rif = RIF_CLIN.find(([re]) => re.test(titolo))?.[1];
  b.innerHTML = `<div class="riga eco-testa"><b>${titolo}</b><span class="spacer"></span>${rif ? `<a class="small" href="/riferimenti.html#${rif}" target="_blank" rel="noopener" title="Formule e articoli di riferimento">📚 Riferimenti</a>` : ''}<button class="ghost piccolo" id="clin-chiudi" title="Chiudi" aria-label="Chiudi">✕</button></div><div class="clin-corpo">${corpo}</div>`;
  A.$('#clin-chiudi').addEventListener('click', () => { b.hidden = true; CL.aperto = null; if (A.V.tool === 'anca' || A.V.tool === 'doppler') A.$('#barra-2d [data-tool="scroll"]')?.click(); });
  return b;
}
// riquadro dove mostrare un risultato accanto alla serie di partenza: con un solo riquadro se ne apre un secondo
async function riquadroAccanto(k) {
  if ((A.V.n || 1) < 2) await A.impostaRiquadri(2);
  return k === 0 ? 1 : 0;
}
async function mettiFrames(kk, si, frames, wc, ww) {
  const q = A.P(kk); A.stopCine();
  q.sIdx = si; q.piano = null; q.cache.clear(); q.img = null; q.frames = frames; q.idx = 0;
  q.zoom = 1; q.panX = q.panY = 0; q.rot = 0; q.fl = false; q.wl0 = true; q.wc = wc; q.ww = ww; q.token = (q.token || 0) + 1;
  A.V.attivo = kk;
  const sl = A.$('#slider'); if (sl) { sl.max = frames.length - 1; sl.value = 0; A.posSlider(); }
  await A.mostraDi(kk, 0, { sincro: false }); q.wc = wc; q.ww = ww; A.evidenziaSerie(); A.disegna(); A.aggiornaPulsantiPiani?.();
}

// =====================================================================================================================
// COSTOLE SROTOLATE
export async function apriCostole(daRiquadro) {
  const k = daRiquadro ?? A.V.attivo, p = A.P(k);
  if (A.MPR.attivo) { A.avvisoBreve('Torna al 2D per le costole srotolate'); return; }
  if (!p?.img || p.img.modalita !== 'CT' || !p.img.iop || p.img.costole) { A.avvisoBreve('Le costole srotolate si fanno su una TC del torace: apri prima la serie assiale (meglio con strato sottile).'); return; }
  const si = p.sIdx, s = A.V.serie[si];
  if (s.files.length < 40) { A.avvisoBreve('Servono più immagini: scegli la serie assiale completa del torace (strato sottile).'); return; }
  let vol, r;
  try {
    vol = await A.volumeDi(si, (a, b, fase) => caricamento(`Costole srotolate: ${fase === 'decodifica' ? 'decodifica' : 'lettura'} ${a} / ${b} immagini`));
    r = await C.costoleSrotolate(vol, { spessore: CL.spessore, avanza: (a, b) => caricamento(`Costole srotolate: calcolo ${Math.round((100 * a) / b)}%`) });
  } catch (e) { caricamento(null); A.avvisoBreve('Costole srotolate non riuscite: ' + e.message); return; }
  caricamento(null);
  const id = Date.now().toString(36);
  const img = { ...vol.meta, rows: r.rows, cols: r.cols, pix: r.pix, slope: 1, inter: 0, spCol: r.spCol, spRow: r.spRow, spessore: CL.spessore,
    ipp: [0, 0, 0], iop: [1, 0, 0, 0, 1, 0], posizione: 0, parete: null, box: null, proiezione: true, riformattata: 'costole', rgb: null,
    tipoImmagine: 'DERIVED\\SECONDARY\\RIB_UNFOLDING', mappa3d: (pt) => r.punto(pt.x, pt.y), daMappa3d: (q) => r.pixel(q), costole: true };
  const kk = await riquadroAccanto(k);
  // nel primo riquadro resta (o torna) l'assiale di partenza: il clic sulle costole lo porta al punto
  if (A.P(k).sIdx !== si || A.P(k).piano || A.P(k).img?.costole) await A.selezionaSerie(si, k);
  await mettiFrames(kk, si, [{ url: `costole:${si}:${id}`, virt: true, fn: () => img, buf: 1, pos: [0, 0, 0], iop: [1, 0, 0, 0, 1, 0], for: vol.meta.for }], 500, 1800);
  CL.costole = { kk, k, si, r };
  pannelloCostole();
  A.T.costole = (A.T.costole || 0) + 1;
}
function pannelloCostole() {
  CL.aperto = 'costole';
  pannello('🦴 Costole srotolate', `<p class="small">Tutte le costole in un'immagine: in alto la testa, al centro la colonna, ai lati lo sterno
    (a sinistra il lato destro del paziente). Fratture: interruzioni o scalini della corticale, callo (osso in più).</p>
    <p class="small"><b>Clic su un punto</b> dell'immagine: l'altro riquadro va alla stessa costola nell'assiale (punto collegato).</p>
    <label class="small">Spessore dello strato attorno alle costole <select id="clin-cost-sp">${[8, 12, 16, 20].map((x) => `<option value="${x}"${x === CL.spessore ? ' selected' : ''}>${x} mm</option>`).join('')}</select></label>
    <p class="small muted">MIP in uno strato che segue la superficie delle costole (la scapola resta fuori). Le distanze in verticale sono in mm;
    in orizzontale sono approssimate (lunghezza d'arco media). Ricostruzione didattica: le fratture vanno sempre confermate sulle immagini assiali e sulle ricostruzioni.</p>`);
  import('./finestra-strumento.js').then((m) => { if (CL.aperto === 'costole') m.affianca(box(), '430px'); });
  A.$('#clin-cost-sp').addEventListener('change', (e) => { CL.spessore = +e.target.value; apriCostole(CL.costole?.k); });
}

// =====================================================================================================================
// PERFUSIONE TC
const NOMI_MAPPE = { cbf: ['CBF', 'mL/100 g/min', 0, 80], cbv: ['CBV', 'mL/100 g', 0, 8], mtt: ['MTT', 's', 0, 16], tmax: ['Tmax', 's', 0, 12], ttp: ['TTP', 's', 0, 16], sintesi: ['Sintesi', '', -10, 90] };
// con la rete neurale il «Tmax» è il delay time di riferimento (valori più bassi): nome e scala propri
const nomeMappa = (k) => (CL.perf?.r?.ia && k === 'tmax' ? ['Delay', 's', 0, 6] : NOMI_MAPPE[k]);
function secondiDi(t) {   // 'HHMMSS.ffffff' → s
  const m = /^(\d{2})(\d{2})?(\d{2})?(\.\d+)?/.exec(String(t || '').trim()); if (!m) return null;
  return (+m[1]) * 3600 + (+(m[2] || 0)) * 60 + (+(m[3] || 0)) + (m[4] ? parseFloat(m[4]) : 0);
}
export async function apriPerfusione() {
  const k = A.V.attivo, p = A.P(k);
  if (A.MPR.attivo) { A.avvisoBreve('Torna al 2D per la perfusione'); return; }
  if (!p?.img || p.img.modalita !== 'CT' || p.img.mappaPerf) { A.avvisoBreve('La perfusione si calcola su una TC di perfusione dell\'encefalo: apri prima quella serie.'); return; }
  const si = p.sIdx;
  // le immagini: una serie con più immagini nella stessa posizione (tempi), oppure fasi divise in serie («fase k/N»)
  const gruppo = A.gruppiFasi().find((g) => g.fasi.includes(si));
  const urls = gruppo ? gruppo.fasi.flatMap((s) => A.V.serie[s].files.map((f) => `/casi/${A.V.caso.id}/${f}`)) : A.V.serie[si].files.map((f) => `/casi/${A.V.caso.id}/${f}`);
  const imm = [];
  try {
    for (const [j, url] of urls.entries()) {
      const raw = await A.caricaRaw({ url }), im = A.decodificaDicom(raw);
      if (!im.ipp || !im.iop || im.rgb) continue;
      const n = A.normaleDi(im.iop), pos = im.ipp[0] * n[0] + im.ipp[1] * n[1] + im.ipp[2] * n[2];
      const pix = new Float32Array(im.pix.length); for (let q = 0; q < pix.length; q++) pix[q] = im.pix[q] * im.slope + im.inter;
      imm.push({ pos, t: secondiDi(im.tempo), n: j, pix, im });
      if (j % 20 === 19) caricamento(`Perfusione: lettura ${j + 1} / ${urls.length} immagini`);
    }
  } catch (e) { caricamento(null); A.avvisoBreve('Perfusione: lettura non riuscita: ' + e.message); return; }
  // raggruppamento per posizione (0,5 mm)
  const strati = new Map();
  for (const x of imm) { const c = Math.round(x.pos * 2) / 2; let g = [...strati.keys()].find((y) => Math.abs(y - c) < 0.6); if (g == null) { g = c; strati.set(g, []); } strati.get(g).push(x); }
  const lista = [...strati.entries()].sort((a, b) => a[0] - b[0]).map(([pos, v]) => ({ pos, v }));
  const T = lista.length ? Math.min(...lista.map((x) => x.v.length)) : 0;
  if (!lista.length || T < 8) { caricamento(null); A.avvisoBreve(`Questa serie non sembra una perfusione: servono almeno 8 tempi per posizione (trovati ${T}). Cosa serve all\'esame: una TC di perfusione dell\'encefalo con lo stesso numero di immagini per ogni posizione e l\'ora di acquisizione.`); return; }
  const senzaTempo = lista.some((x) => x.v.some((y) => y.t == null));
  for (const x of lista) { x.v.sort((a, b) => (senzaTempo ? a.n - b.n : a.t - b.t) || a.n - b.n); x.v = x.v.slice(0, T); }
  const t0 = senzaTempo ? 0 : Math.min(...lista.map((x) => x.v[0].t));
  const strP = lista.map((x) => ({ frames: x.v.map((y) => y.pix), tempi: x.v.map((y, i) => (senzaTempo ? i : y.t - t0)), im: x.v[0].im }));
  const avviso = senzaTempo ? 'Le immagini non hanno l\'ora di acquisizione: ho supposto 1 secondo tra un tempo e l\'altro (Tmax e MTT in «tempi», non in secondi).' : '';
  const im0 = strP[0].im, W = im0.cols, H = im0.rows;
  if (strP.some((s) => s.im.cols !== W || s.im.rows !== H)) { caricamento(null); A.avvisoBreve('Le immagini della perfusione non hanno tutte la stessa dimensione'); return; }
  let r;
  try { r = await C.perfusione(strP, W, H, { sp: [im0.spCol, im0.spRow], spessore: im0.spessore || Math.abs((lista[1]?.pos ?? lista[0].pos + 5) - lista[0].pos) || 5, riduzione: Math.max(1, Math.round(1.6 / (im0.spCol || 0.5))),
    avanza: (a, b) => caricamento(`Perfusione: mappe ${a} / ${b} strati`) }); }
  catch (e) { caricamento(null); A.avvisoBreve('Perfusione non riuscita: ' + e.message); return; }
  caricamento(null);
  r.avviso = avviso; r.strati = strP; r.si = si; r.W = W; r.H = H;
  const sp = [im0.spCol, im0.spRow], spessore = im0.spessore || Math.abs((lista[1]?.pos ?? lista[0].pos + 5) - lista[0].pos) || 5;
  CL.perf = { r, rClassico: r, rIA: null, iaDisp: false, ingresso: { strP, W, H, sp, spessore, si, avviso }, mappa: CL.perf?.mappa === 'ttp' ? 'tmax' : CL.perf?.mappa || 'tmax', id: Date.now().toString(36), mostraVasi: false };
  // 6/12/2026: mappe con la rete neurale addestrata su UniToBrain (perfusione-ia.js), se il modello è sul sito
  import('./perfusione-ia.js').then((M) => M.infoModello()).then(() => { if (!CL.perf) return; CL.perf.iaDisp = true; if (CL.aperto === 'perfusione') pannelloPerfusione(); }).catch(() => {});
  const kk = await riquadroAccanto(k);
  if (A.P(k).sIdx !== si) await A.selezionaSerie(si, k);
  CL.perf.kk = kk;
  await mostraMappaPerf();
  pannelloPerfusione();
  A.T.perfusione = (A.T.perfusione || 0) + 1;
}
function immaginePerf(s) {
  const P_ = CL.perf, r = P_.r, st = r.strati[s], im = st.im, rr = r.riduzione, m = r.mappe[s], tipo = P_.mappa;
  const base = new Float32Array(r.w * r.h);
  if (tipo === 'sintesi') { const f = st.frames[0]; for (let y = 0; y < r.h; y++) for (let x = 0; x < r.w; x++) { let a = 0; for (let dy = 0; dy < rr; dy++) for (let dx = 0; dx < rr; dx++) a += f[(y * rr + dy) * r.W + x * rr + dx]; base[y * r.w + x] = a / (rr * rr); } }
  else base.set(m[tipo]);
  const sh = (rr - 1) / 2, ipp = [0, 1, 2].map((q) => im.ipp[q] + sh * (im.iop[q] * im.spCol + im.iop[3 + q] * im.spRow));
  return { ...im, pix: base, rows: r.h, cols: r.w, spCol: im.spCol * rr, spRow: im.spRow * rr, slope: 1, inter: 0, ipp, rgb: null,
    tipoImmagine: 'DERIVED\\SECONDARY\\PERFUSION', mappaPerf: { tipo, s, classe: m.classe, tessuto: m.tessuto } };
}
async function mostraMappaPerf() {
  const P_ = CL.perf, r = P_.r, [, , lo, hi] = nomeMappa(P_.mappa);
  const frames = r.strati.map((st, s) => ({ url: `perf:${P_.id}:${P_.mappa}:${s}`, virt: true, fn: () => immaginePerf(s), buf: 1, pos: st.im.ipp, iop: st.im.iop, for: st.im.for }));
  const q = A.P(P_.kk), idx = q.frames?.[0]?.url?.startsWith('perf:') ? q.idx : Math.floor(frames.length / 2);
  await mettiFrames(P_.kk, r.si, frames, (lo + hi) / 2, hi - lo);
  if (idx) await A.mostraDi(P_.kk, Math.min(idx, frames.length - 1), { sincro: false });
}
// scala di colori «arcobaleno» (blu → ciano → verde → giallo → rosso) come nelle mappe di perfusione
function arcobaleno(t) { const s = Math.max(0, Math.min(1, t)) * 4, i = Math.min(3, Math.floor(s)), f = s - i;
  const P_ = [[0, 0, 140], [0, 170, 255], [0, 220, 70], [255, 230, 0], [230, 20, 20]]; return [0, 1, 2].map((c) => P_[i][c] + (P_[i + 1][c] - P_[i][c]) * f); }
function curvaSvg(serie, W = 300, H = 120, etX = 's', etY = 'HU') {
  const tutti = serie.flatMap((s) => s.punti); if (!tutti.length) return '';
  const xs = tutti.map((p) => p[0]), ys = tutti.map((p) => p[1]), x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(0, ...ys), y1 = Math.max(...ys);
  const X = (x) => 34 + ((x - x0) / Math.max(1e-9, x1 - x0)) * (W - 44), Y = (y) => H - 18 - ((y - y0) / Math.max(1e-9, y1 - y0)) * (H - 28);
  return `<svg class="clin-curva" viewBox="0 0 ${W} ${H}" width="100%" role="img" aria-label="Curve">
    <line x1="34" y1="${H - 18}" x2="${W - 8}" y2="${H - 18}" stroke="currentColor" stroke-opacity=".4"/><line x1="34" y1="8" x2="34" y2="${H - 18}" stroke="currentColor" stroke-opacity=".4"/>
    <text x="${W - 8}" y="${H - 4}" font-size="9" text-anchor="end" fill="currentColor">${A.esc(etX)} (${v1(x1, 0)})</text><text x="2" y="12" font-size="9" fill="currentColor">${v1(y1, 0)}</text><text x="2" y="${H - 20}" font-size="9" fill="currentColor">${v1(y0, 0)} ${A.esc(etY)}</text>
    ${serie.map((s) => `<polyline fill="none" stroke="${s.colore}" stroke-width="1.8" points="${s.punti.map((p) => `${X(p[0]).toFixed(1)},${Y(p[1]).toFixed(1)}`).join(' ')}"/>
      ${s.punti.length <= 30 ? s.punti.map((p) => `<circle cx="${X(p[0]).toFixed(1)}" cy="${Y(p[1]).toFixed(1)}" r="2" fill="${s.colore}"><title>${A.esc(s.nome)}: ${v1(p[1], 0)} a ${v1(p[0], 0)} ${A.esc(etX)}</title></circle>`).join('') : ''}`).join('')}
    ${serie.map((s, i) => `<text x="${40 + i * 80}" y="16" font-size="10" fill="${s.colore}">■ ${A.esc(s.nome)}</text>`).join('')}</svg>`;
}
function testoPerfusione() {
  const v = CL.perf.r.volumi, rap = Number.isFinite(v.rapporto) ? A.virgola(v.rapporto, 1) : 'non calcolabile (core assente)';
  return `TC perfusione (stima didattica${CL.perf.r.ia ? ', mappe da rete neurale' : ''}): core ischemico ${v1(v.core, 0)} mL (${CL.perf.r.ia ? 'rCBF ≤ 30% con delay ≥ 3 s' : 'rCBF < 30% o rCBV < 60% con Tmax > 6 s'}), ipoperfusione (${CL.perf.r.ia ? 'delay ≥ 3 s' : 'Tmax > 6 s'}) ${v1(v.ipoperfusione, 0)} mL, volume di mismatch ${v1(v.mismatch, 0)} mL, rapporto di mismatch ${rap}.`;
}
// 7/12/2026: requisiti dell'esame in evidenza, con il controllo sull'esame aperto
const REQ_PERF = [
  'Una TC di perfusione dell\'encefalo, con lo stesso numero di immagini per ogni posizione: almeno 8 tempi.',
  'Le immagini devono avere l\'ora di acquisizione. Senza, lo strumento suppone 1 secondo tra un tempo e l\'altro e te lo segnala.',
  'Per la rete l\'ideale sono acquisizioni simili a quelle su cui è stata addestrata, circa 89 immagini in 45 secondi. Con altri protocolli interpola i tempi e le mappe sono meno affidabili.'];
function requisitiPerf(P_) {
  const g = P_.ingresso, t = g?.strP?.[0]?.tempi || [], T = t.length, durata = T ? t[T - 1] - t[0] : 0, senza = !!g?.avviso;
  const simile = !senza && T >= 60 && T <= 120 && durata >= 35 && durata <= 60;
  const ok = [T >= 8, !senza, simile];
  const esito = [`${T} tempi per posizione`, senza ? 'ora di acquisizione assente' : 'ora di acquisizione presente', senza ? 'durata non nota' : `${T} immagini in ${v1(durata, 0)} s${simile ? '' : ': protocollo diverso, mappe della rete meno affidabili'}`];
  return `<details class="avviso small clin-req" open><summary><b>Cosa serve all'esame</b>${ok.every(Boolean) ? ' ✓' : ' ⚠'}</summary><ul>${REQ_PERF.map((x, i) => `<li>${x}<br><span class="${ok[i] ? 'ok' : 'no'}">${ok[i] ? '✓' : '⚠'} Questo esame: ${esito[i]}</span></li>`).join('')}</ul></details>`;
}
function pannelloPerfusione() {
  CL.aperto = 'perfusione';
  const P_ = CL.perf, r = P_.r, v = r.volumi, dt = r.tempi;
  const aif = r.aif ? Array.from(r.aif, (y, i) => [dt[i], y]) : null, vof = r.vof ? Array.from(r.vof, (y, i) => [dt[i], y]) : null;
  const target = v.core < 70 && Number.isFinite(v.rapporto) && v.rapporto >= 1.8 && v.mismatch >= 15;
  pannello('🧠 Perfusione TC', `${r.avviso ? `<p class="avviso small">${A.esc(r.avviso)}</p>` : ''}
    ${requisitiPerf(P_)}
    ${P_.iaDisp ? `<div class="clin-scelte" role="group" aria-label="Metodo"><button class="${r.ia ? '' : 'on'}" data-metodo="classico" title="Deconvoluzione con la curva arteriosa (AIF) scelta automaticamente">Deconvoluzione</button><button class="${r.ia ? 'on' : ''}" data-metodo="ia" title="Rete neurale addestrata sulle mappe di riferimento del dataset UniToBrain: non sceglie AIF e VOF">🤖 Rete neurale</button></div>` : ''}
    <div class="clin-scelte">${Object.entries(NOMI_MAPPE).filter(([k]) => k === 'sintesi' || r.mappe[0]?.[k]).map(([k, [n]]) => `<button class="${k === P_.mappa ? 'on' : ''}" data-mappa="${k}">${r.ia && k === 'tmax' ? 'Delay' : n}</button>`).join('')}</div>
    <div ${r.ia ? MI.attributi('U-Net (UniToBrain)', 'mappa') : ''}>${r.ia ? MI.etichetta('U-Net (UniToBrain)') : ''}<table class="tab small"><tr><th>Core</th><td><b>${v1(v.core, 0)} mL</b></td><th>${r.ia ? 'Delay ≥ 3 s' : 'Tmax &gt; 6 s'}</th><td><b>${v1(v.ipoperfusione, 0)} mL</b></td></tr>
      <tr><th>Mismatch</th><td>${v1(v.mismatch, 0)} mL</td><th>Rapporto</th><td>${Number.isFinite(v.rapporto) ? v1(v.rapporto, 1) : '—'}</td></tr></table></div>
    <p class="small">${target ? 'Profilo con <b>mismatch</b> nei criteri di tipo DEFUSE 3 (core &lt; 70 mL, rapporto ≥ 1,8, mismatch ≥ 15 mL).' : 'Profilo <b>senza mismatch</b> nei criteri di tipo DEFUSE 3 (core &lt; 70 mL, rapporto ≥ 1,8, mismatch ≥ 15 mL), oppure perfusione normale.'}</p>
    <p class="small muted">${r.ia ? `Soglie per il delay time (Lin et al. 2016): ipoperfusione = delay ≥ 3 s, core = CBF ≤ 30% del tessuto sano dentro il delay ≥ 3 s. CBF del tessuto sano (mediana dove delay &lt; 2 s): ${v1(r.cbfSano, 0)} mL/100 g/min.` : `CBF del tessuto sano (mediana dove Tmax &lt; 4 s): ${v1(r.cbfSano, 0)} mL/100 g/min.`}</p>
    ${r.ia ? `<p class="small muted">Mappe stimate da una rete neurale (U-Net) addestrata da radio-quiz sulle mappe di riferimento del dataset UniToBrain (Perlo et al. 2022, CC BY 4.0), con il metodo di Gava et al. 2023: dalle curve di ogni pixel, senza scegliere AIF e VOF. Errore medio sui pazienti di validazione: ${A.esc(errIA(r.info))}. Funziona al meglio su acquisizioni simili a quelle di addestramento (TC dell'encefalo, 89 tempi in circa 45 s); su altri protocolli i tempi sono interpolati. Strumento didattico: non per decisioni cliniche.</p>` : `<details><summary class="small">Curve arteriosa (AIF) e venosa (VOF)</summary>${curvaSvg([{ nome: 'AIF', colore: '#ff5a5a', punti: aif }, ...(vof ? [{ nome: 'VOF', colore: '#4da3ff', punti: vof }] : [])])}
      <label class="small"><input type="checkbox" id="clin-perf-vasi"${P_.mostraVasi ? ' checked' : ''}> mostra sulla mappa i pixel scelti per AIF (rossi) e VOF (blu)</label>
      ${r.finestra ? `<p class="small muted">Acquisizione lunga: analisi sui primi ${v1(r.finestra, 0)} s (fino a 45 s dopo il picco dell'AIF), prima del ricircolo del contrasto.</p>` : ''}
      ${r.scalaAif !== 1 ? `<p class="small muted">AIF riscalata ×${v1(r.scalaAif, 2)} perché la sua area sia uguale a quella della VOF (effetto di volume parziale).</p>` : ''}</details>
    <p class="small muted">Deconvoluzione circolante (insensibile al ritardo) con regolarizzazione, tarata su un residuo con MTT di 4 s
    (×${v1(r.taratura, 2)}): i valori assoluti restano indicativi e dipendono dall'algoritmo e dall'apparecchio; contano soprattutto i confronti
    tra i due emisferi e i volumi. Soglie come nei software degli studi DEFUSE 3 ed EXTEND. Strumento didattico: non per decisioni cliniche.</p>`}
    <div class="riga"><button id="clin-perf-ref" class="piccolo">Copia nel referto</button></div>`);
  box().querySelectorAll('[data-mappa]').forEach((b) => b.addEventListener('click', async () => { P_.mappa = b.dataset.mappa; await mostraMappaPerf(); pannelloPerfusione(); }));
  A.$('#clin-perf-vasi')?.addEventListener('change', (e) => { P_.mostraVasi = e.target.checked; A.disegna(); });
  box().querySelectorAll('[data-metodo]').forEach((b) => b.addEventListener('click', () => metodoPerfusione(b.dataset.metodo)));
  A.$('#clin-perf-ref').addEventListener('click', () => { A.copiaNelReferto(CL.perf.r.ia ? MI.testoIA(testoPerfusione(), 'U-Net (UniToBrain)') : testoPerfusione(), 'Perfusione copiata nel referto'); });
}
// 6/12/2026: deconvoluzione classica o rete neurale (UniToBrain); le mappe della rete si calcolano una volta e si tengono
const errIA = (I) => { const e = I?.errore_validazione; return e ? `CBF ${v1(e[0], 1)} mL/100 g/min, CBV ${v1(e[1], 2)} mL/100 g, delay ${v1(e[2], 2)} s` : 'non disponibile'; };
async function metodoPerfusione(m) {
  const P_ = CL.perf; if (!P_ || (m === 'ia') === !!P_.r.ia) return;
  if (m === 'ia' && !P_.rIA) {
    const g = P_.ingresso;
    try { const M = await import('./perfusione-ia.js');
      P_.rIA = await M.perfusioneIA(g.strP, g.W, g.H, { sp: g.sp, spessore: g.spessore, avanza: (a, b) => caricamento(`Perfusione con la rete neurale: ${a} / ${b} strati`) });
      Object.assign(P_.rIA, { avviso: g.avviso, strati: g.strP, si: g.si, W: g.W, H: g.H }); }
    catch (e) { caricamento(null); A.avvisoBreve('Rete neurale non disponibile: ' + e.message); return; }
    caricamento(null);
  }
  P_.r = m === 'ia' ? P_.rIA : P_.rClassico; P_.id = Date.now().toString(36);
  if (!P_.r.mappe[0]?.[P_.mappa] && P_.mappa !== 'sintesi') P_.mappa = 'tmax';
  await mostraMappaPerf(); pannelloPerfusione(); A.disegna();
}
function disegnaPerfusione(k, g, img) {
  const mp = img.mappaPerf; if (!mp || !CL.perf) return;
  const p = A.P(k), W = img.cols, H = img.rows, off = (CL._off ||= document.createElement('canvas'));
  if (off.width !== W || off.height !== H) { off.width = W; off.height = H; }
  const oc = off.getContext('2d'), id = oc.createImageData(W, H), d = id.data, px = img.pix, lo = p.wc - p.ww / 2, ww = Math.max(1e-6, p.ww);
  for (let q = 0, j = 0; q < W * H; q++, j += 4) {
    if (mp.tipo === 'sintesi') { const c = mp.classe[q]; if (!c) continue; const col = c === 2 ? [235, 40, 40] : [40, 210, 90]; d[j] = col[0]; d[j + 1] = col[1]; d[j + 2] = col[2]; d[j + 3] = 140; continue; }
    if (!mp.tessuto[q] && px[q] === 0) continue;
    const c = arcobaleno((px[q] - lo) / ww); d[j] = c[0]; d[j + 1] = c[1]; d[j + 2] = c[2]; d[j + 3] = 255;
  }
  oc.putImageData(id, 0, 0);
  A.ctx.save(); A.ruotaCtx(g); A.ctx.imageSmoothingEnabled = true; A.ctx.drawImage(off, g.x, g.y, g.w, g.h); A.ctx.restore();
  // pixel di AIF e VOF
  if (CL.perf.mostraVasi && !CL.perf.r.ia) for (const [lista, col] of [[CL.perf.r.aifVoxel, '#ff3b3b'], [CL.perf.r.vofVoxel, '#3b8bff']]) for (const v of lista) {
    if (v.s !== mp.s) continue; const q = A.aSchermo(g, { x: v.q % W, y: Math.floor(v.q / W) });
    A.ctx.save(); A.ctx.strokeStyle = col; A.ctx.lineWidth = 2; A.ctx.beginPath(); A.ctx.arc(q.x, q.y, 5, 0, 2 * Math.PI); A.ctx.stroke(); A.ctx.restore(); }
  // legenda
  const [nome, un] = nomeMappa(mp.tipo), R = g.R, x0 = R.x + R.w - 34, y0 = R.y + 84, h = Math.min(160, R.h - 80);
  A.ctx.save(); A.ctx.font = '11px system-ui, sans-serif';
  // mappe calcolate dalla rete neurale: immagini generate dall'IA, scritto sull'immagine (AI Act art. 50.2)
  if (CL.perf.r.ia) A.testoContorno(MI.inglese() ? 'AI-generated map (U-Net)' : 'Mappa generata dall\'IA (U-Net)', R.x + R.w - 170, y0 - 18, '#ffd166');
  if (mp.tipo === 'sintesi') {
    A.testoContorno('■ core', R.x + R.w - 170, y0, '#ff5050'); A.testoContorno(`■ ${MI.inglese() ? 'penumbra' : 'penombra'} (${CL.perf.r.ia ? 'delay ≥ 3 s' : 'Tmax > 6 s'})`, R.x + R.w - 170, y0 + 16, '#40d65a');
  } else {
    for (let i = 0; i < h; i++) { const c = arcobaleno(1 - i / h); A.ctx.fillStyle = `rgb(${c.map(Math.round).join(',')})`; A.ctx.fillRect(x0, y0 + i, 12, 1); }
    A.testoContorno(`${v1(p.wc + p.ww / 2, 0)}`, x0 - 22, y0 + 8, '#fff'); A.testoContorno(`${v1(p.wc - p.ww / 2, 0)}`, x0 - 22, y0 + h, '#fff');
    A.testoContorno(`${nome}${un ? ' (' + un + ')' : ''}`, x0 - 80, y0 - 10, '#fff');
  }
  A.ctx.restore();
}

// =====================================================================================================================
// CURVE INTENSITÀ-TEMPO (dalla tabella delle ROI attraverso le fasi)
const COLORI = ['#ffb020', '#4da3ff', '#ff5a8a', '#46d38c', '#c792ff', '#ff7a45'];
// tempo (s) dal nome della serie quando le immagini non hanno l'ora: «(70 s)», «2 min», arteriosa ≈ 30 s, basale 0
function tempoDalNome(d) {
  const t = (d || '').toLowerCase(), s = /(\d+(?:[.,]\d+)?)\s*s\b/.exec(t), m = /(\d+(?:[.,]\d+)?)\s*min/.exec(t), n = (x) => parseFloat(x.replace(',', '.'));
  if (m) return n(m[1]) * 60; if (s) return n(s[1]);
  if (/senza|pre\b|basal|nativ|unenh/.test(t)) return 0; if (/arter/.test(t)) return 30; if (/portal|venos/.test(t)) return 70; if (/tardiv|ritard|delay/.test(t)) return 180;
  return null;
}
export async function apriCurve() {
  const TF = A.TAB_FASI; if (!TF?.righe?.length) { A.avvisoBreve('Disegna prima una ROI su una serie con più fasi'); return; }
  // RM: solo le fasi della dinamica (T1 prima e dopo il contrasto), non T2, DWI, ADC, in/fuori fase né sottrazioni
  let fasi = TF.fasiUsate;
  if (!TF.tc) {
    const nome = (s) => A.V.serie[s].descrizione || '';
    const din = fasi.filter((s) => /mdc|gd|post|arter|portal|venos|tardiv|\bmin\b|dyn|dinam|fase \d+\/\d+|senza|pre\b|basal|nativ/i.test(nome(s)) && !/t2|haste|ssfse|stir|flair|fuori fase|in fase|in-phase|opposed|dwi|adc|diff|trace|sottraz|\bsub\b/i.test(nome(s)));
    if (din.length >= 3) fasi = din;
  }
  // ora di acquisizione della prima immagine di ogni fase
  const tempi = new Map();
  for (const s of fasi) {
    try { const raw = await A.caricaRaw({ url: `/casi/${A.V.caso.id}/${A.V.serie[s].files[0]}` }); tempi.set(s, secondiDi(A.decodificaDicom(raw).tempo)); }
    catch { tempi.set(s, null); }
  }
  let conTempo = fasi.every((s) => tempi.get(s) != null) && new Set(fasi.map((s) => tempi.get(s))).size === fasi.length, dalNome = false;
  if (!conTempo && fasi.every((s) => tempoDalNome(A.V.serie[s].descrizione) != null) && new Set(fasi.map((s) => tempoDalNome(A.V.serie[s].descrizione))).size === fasi.length) {
    fasi.forEach((s) => tempi.set(s, tempoDalNome(A.V.serie[s].descrizione))); conTempo = true; dalNome = true;
  }
  if (conTempo) fasi = [...fasi].sort((a, b) => tempi.get(a) - tempi.get(b));
  const t0 = conTempo ? Math.min(...fasi.map((s) => tempi.get(s))) : 0;
  const tDi = (s) => (conTempo ? tempi.get(s) - t0 : fasi.indexOf(s));
  const testo = `${A.V.caso?.distretto || ''} ${A.V.caso?.titolo || ''} ${A.V.caso?.quesito || ''}`;
  CL.curve = { TF, fasi, tDi, conTempo, dalNome, modo: CL.curve?.modo || (TF.tc ? (/surren|adrenal/i.test(testo) ? 'surrene' : /fegat|epat|liver|cirros/i.test(testo) ? 'fegato' : 'nessuno') : 'dinamica'), lesione: 0, rif: Math.min(1, TF.righe.length - 1) };
  pannelloCurve();
}
function pannelloCurve() {
  CL.aperto = 'curve';
  const C_ = CL.curve, TF = C_.TF, et = (r) => r.m.etichetta;
  const serie = TF.righe.map((r, i) => ({ nome: et(r), colore: COLORI[i % COLORI.length], punti: C_.fasi.map((s) => { const f = r.fasi.find((x) => x.s === s); return f ? [C_.tDi(s), f.media] : null; }).filter(Boolean) }));
  let giudizio = '';
  if (TF.tc && C_.modo === 'surrene') {
    giudizio = TF.righe.map((r) => {
      const per = (tipo) => r.fasi.find((f) => C.tipoFase(A.V.serie[f.s].descrizione) === tipo)?.media;
      let portale = per('portale'); const tard = per('tardiva'), bas = per('basale');
      if (portale == null) { const altre = r.fasi.filter((f) => !['basale', 'tardiva'].includes(C.tipoFase(A.V.serie[f.s].descrizione))); portale = altre.length ? Math.max(...altre.map((f) => f.media)) : null; }
      const w = C.washoutSurrene({ basale: bas, portale, tardiva: tard });
      return `<li><b>${A.esc(et(r))}</b>: basale ${v1(bas, 0)} HU, portale ${v1(portale, 0)}, tardiva ${v1(tard, 0)} → ${w.assoluto != null ? `wash-out assoluto <b>${v1(w.assoluto, 0)}%</b>, ` : ''}${w.relativo != null ? `relativo <b>${v1(w.relativo, 0)}%</b>: ` : ''}${A.esc(w.giudizio)}</li>`;
    }).join('');
    giudizio = `<ul class="small">${giudizio}</ul><p class="small muted">Adenoma: basale ≤ 10 HU, oppure wash-out assoluto ≥ 60% o relativo ≥ 40% con la tardiva a 15 minuti. Le fasi si riconoscono dal nome della serie (basale, portale/venosa, tardiva).</p>`;
  } else if (TF.tc && C_.modo === 'fegato') {
    if (TF.righe.length < 2) giudizio = '<p class="small">Disegna anche una ROI nel parenchima epatico sano (riferimento), alla stessa fase.</p>';
    else {
      const L = TF.righe[C_.lesione], R = TF.righe[C_.rif];
      const fasi = C_.fasi.map((s) => { const a = L.fasi.find((f) => f.s === s), b = R.fasi.find((f) => f.s === s); return a && b ? { nome: A.V.serie[s].descrizione, tipo: C.tipoFase(A.V.serie[s].descrizione), lesione: a.media, rif: b.media } : null; }).filter(Boolean);
      const cr = C.confrontoRiferimento(fasi, TF.tc);
      giudizio = `<div class="riga small">Lesione <select id="clin-cur-les">${TF.righe.map((r, i) => `<option value="${i}"${i === C_.lesione ? ' selected' : ''}>${A.esc(et(r))}</option>`).join('')}</select>
        riferimento <select id="clin-cur-rif">${TF.righe.map((r, i) => `<option value="${i}"${i === C_.rif ? ' selected' : ''}>${A.esc(et(r))}</option>`).join('')}</select></div>
        <table class="tab small"><tr><th>Fase</th><th>Lesione</th><th>Fegato</th><th></th></tr>${cr.fasi.map((f) => `<tr><td>${A.esc(f.nome)}</td><td>${v1(f.lesione, 0)}</td><td>${v1(f.rif, 0)}</td><td>${f.rel}</td></tr>`).join('')}</table>
        <p class="small">Iperenhancement arterioso (APHE): <b>${cr.aphe == null ? 'fase arteriosa non riconosciuta' : cr.aphe ? 'sì' : 'no'}</b> · wash-out: <b>${cr.washout == null ? 'nessuna fase portale o tardiva' : cr.washout ? 'sì' : 'no'}</b></p>
        <p class="small muted">Confronto con il parenchima fase per fase (margine ±10 HU), come nei criteri maggiori LI-RADS. Il giudizio LI-RADS completo (dimensioni, capsula, crescita) è nella scheda Σ.</p>`;
    }
  } else if (!TF.tc) {
    giudizio = `<ul class="small">${TF.righe.map((r) => { const pts = C_.fasi.map((s) => { const f = r.fasi.find((x) => x.s === s); return f ? [C_.tDi(s), f.media] : null; }).filter(Boolean);
      const d = C.analizzaDinamica(pts.map((p) => p[0]), pts.map((p) => p[1])); if (!d) return '';
      return `<li><b>${A.esc(et(r))}</b>: enhancement iniziale ${v1(d.iniziale, 0)}% (${d.velocita}${C_.conTempo ? ` a ${v1(d.tFineIniziale, 0)} s` : ''}), curva di <b>tipo ${d.tipo}</b> (${d.tipo === 'I' ? 'progressiva' : d.tipo === 'II' ? 'plateau' : 'wash-out'}, ${d.variazioneTardiva >= 0 ? '+' : ''}${v1(d.variazioneTardiva, 0)}%), picco ${v1(d.piccoPerc, 0)}%${C_.conTempo ? ` a ${v1(d.ttp, 0)} s, pendenza massima ${v1(d.pendenza, 0)}%/min` : ''}</li>`; }).join('')}</ul>
      <p class="small muted">Enhancement iniziale rispetto alla prima fase (lenta &lt; 50%, media 50-100%, rapida &gt; 100%), al punto più vicino a 2 minuti; tipo di curva dall'ultima fase rispetto a quel punto (±10%).${C_.dalNome ? ' Le immagini non hanno l\'ora di acquisizione: tempi dedotti dai nomi delle serie (arteriosa ≈ 30 s, portale ≈ 70 s se non indicato).' : C_.conTempo ? '' : ' Le immagini non hanno l\'ora di acquisizione: sull\'asse orizzontale c\'è il numero della fase, e «a 2 minuti» diventa la prima fase dopo l\'arrivo del mezzo di contrasto (il salto di segnale più grande).'}</p>`;
  }
  pannello('📈 Curve intensità-tempo', `${curvaSvg(serie, 320, 150, C_.conTempo ? 's' : 'fase', TF.tc ? 'HU' : '')}
    ${TF.tc ? `<div class="clin-scelte small">Giudizio: ${[['nessuno', 'solo curve'], ['surrene', 'surrene'], ['fegato', 'fegato']].map(([k, n]) => `<button class="${k === C_.modo ? 'on' : ''}" data-modo="${k}">${n}</button>`).join('')}</div>` : ''}
    ${giudizio}<div class="riga"><button id="clin-cur-ref" class="piccolo"${giudizio ? '' : ' disabled'}>Copia nel referto</button></div>`);
  box().querySelectorAll('[data-modo]').forEach((b) => b.addEventListener('click', () => { C_.modo = b.dataset.modo; pannelloCurve(); }));
  A.$('#clin-cur-les')?.addEventListener('change', (e) => { C_.lesione = +e.target.value; pannelloCurve(); });
  A.$('#clin-cur-rif')?.addEventListener('change', (e) => { C_.rif = +e.target.value; pannelloCurve(); });
  A.$('#clin-cur-ref').addEventListener('click', () => {
    const el = box().querySelector('.clin-corpo ul') || box().querySelector('.clin-corpo table'), extra = box().querySelector('.clin-corpo table + p');
    const t = [el?.innerText, el?.tagName === 'TABLE' ? extra?.innerText : ''].filter(Boolean).join('\n').replace(/\t/g, ' ').trim();
    if (t) { A.copiaNelReferto(t, 'Curve copiate nel referto'); }
  });
}

// =====================================================================================================================
// ANCA E ARTI: punti cliccati sull'immagine, calcoli in mm
const MODI_ANCA = {
  ai: { nome: 'Indice acetabolare (RX bacino del bambino)', punti: ['cartilagine triradiata (Y) destra', 'cartilagine triradiata (Y) sinistra', 'margine laterale del tetto acetabolare destro', 'margine laterale del tetto acetabolare sinistro'] },
  ce: { nome: 'Angolo centro-margine di Wiberg (RX bacino)', punti: ['centro della testa femorale destra', 'margine laterale del tetto acetabolare destro', 'centro della testa femorale sinistra', 'margine laterale del tetto acetabolare sinistro'] },
  graf: { nome: 'Graf (ecografia dell\'anca del lattante)', punti: ['linea di base: punto in alto sull\'ileo', 'linea di base: punto in basso sull\'ileo', 'tetto osseo: bordo inferiore dell\'ileo', 'tetto osseo: promontorio (margine osseo)', 'tetto cartilagineo: promontorio (margine osseo)', 'tetto cartilagineo: centro del labbro acetabolare'] },
  arti: { nome: 'Lunghezza degli arti e asse meccanico (RX arti inferiori sotto carico)', punti: ['centro della testa femorale destra', 'centro del ginocchio destro (spine tibiali)', 'centro della caviglia destra (pilone tibiale)', 'centro della testa femorale sinistra', 'centro del ginocchio sinistro', 'centro della caviglia sinistra'] },
};
export function pannelloAnca() {
  CL.aperto = 'anca';
  const S = CL.anca, M = MODI_ANCA[S.modo], n = S.punti.length, img = A.P(A.V.attivo)?.img, cal = img && img.spCol && !(img.spCol === 1 && img.spRow === 1);
  const prossimo = n < M.punti.length ? `Clic ${n + 1} di ${M.punti.length}: <b>${M.punti[n]}</b>` : 'Fatto: risultati sotto. Un nuovo clic ricomincia.';
  pannello('📐 Anca e arti', `<select id="clin-anca-modo" aria-label="Misura">${Object.entries(MODI_ANCA).map(([k, x]) => `<option value="${k}"${k === S.modo ? ' selected' : ''}>${x.nome}</option>`).join('')}</select>
    ${S.modo === 'ai' ? `<label class="small">Età <input id="clin-anca-mesi" type="number" min="0" max="216" step="1" value="${S.mesi ?? ''}" style="width:5em"> mesi</label>` : ''}
    ${S.modo === 'graf' ? `<label class="small">Età <input id="clin-anca-sett" type="number" min="0" max="60" step="1" value="${S.settimane ?? ''}" style="width:5em"> settimane</label>` : ''}
    ${cal || S.modo !== 'arti' ? '' : '<p class="avviso small">L\'immagine non ha la calibrazione: le lunghezze non sono in millimetri.</p>'}
    <p class="small">${prossimo}</p><p class="small muted">Il lato destro del paziente è a sinistra nell'immagine. ⌫ toglie l'ultimo punto, Esc ricomincia.</p>
    <div id="clin-anca-ris">${risultatoAnca()}</div>
    <div class="riga"><button id="clin-anca-ref" class="piccolo"${n < M.punti.length ? ' disabled' : ''}>Copia nel referto</button><button id="clin-anca-via" class="ghost piccolo">Ricomincia</button></div>`);
  A.$('#clin-anca-modo').addEventListener('change', (e) => { S.modo = e.target.value; S.punti = []; pannelloAnca(); A.disegna(); });
  A.$('#clin-anca-mesi')?.addEventListener('input', (e) => { S.mesi = e.target.value === '' ? null : +e.target.value; A.$('#clin-anca-ris').innerHTML = risultatoAnca(); });
  A.$('#clin-anca-sett')?.addEventListener('input', (e) => { S.settimane = e.target.value === '' ? null : +e.target.value; A.$('#clin-anca-ris').innerHTML = risultatoAnca(); A.disegna(); });
  A.$('#clin-anca-via').addEventListener('click', () => { S.punti = []; pannelloAnca(); A.disegna(); });
  A.$('#clin-anca-ref').addEventListener('click', () => { const t = testoAnca(false); if (t) { A.copiaNelReferto(t, 'Misura copiata nel referto'); } });
}
function mm(pt) { const img = A.P(CL.anca.k ?? A.V.attivo)?.img; return [pt.x * (img?.spCol || 1), pt.y * (img?.spRow || 1)]; }
function calcolaAnca() {
  const S = CL.anca, M = MODI_ANCA[S.modo]; if (S.punti.length < M.punti.length) return null;
  const q = S.punti.map((x) => mm(x));
  if (S.modo === 'ai') { const r = C.indiceAcetabolare(q[0], q[1], q[2], q[3]); return { ...r, limite: C.limiteIndiceAcetabolare(S.mesi) }; }
  if (S.modo === 'ce') return { dx: C.angoloCE(q[0], q[1], q[2]), sx: C.angoloCE(q[2], q[3], q[0]) };
  if (S.modo === 'graf') return C.graf([q[0], q[1]], [q[2], q[3]], [q[4], q[5]], S.settimane);
  if (S.modo === 'arti') return C.dismetria({ testa: q[0], ginocchio: q[1], caviglia: q[2] }, { testa: q[3], ginocchio: q[4], caviglia: q[5] });
  return null;
}
function risultatoAnca() { const t = testoAnca(true); return t ? `<p class="small">${t}</p>` : ''; }
function testoAnca(html) {
  const S = CL.anca, r = calcolaAnca(); if (!r) return '';
  const b = (x) => (html ? `<b>${x}</b>` : x);
  if (S.modo === 'ai') {
    const g = (v) => (r.limite == null ? '' : v > r.limite ? ' (sopra il valore indicativo per l\'età)' : ' (nei limiti indicativi per l\'età)');
    return `Indice acetabolare: destro ${b(v1(r.dx) + '°')}${g(r.dx)}, sinistro ${b(v1(r.sx) + '°')}${g(r.sx)}.${r.limite != null ? ` Valore indicativo per l'età: fino a circa ${r.limite}° (i limiti esatti dipendono da età, sesso e lato: tabelle di Tönnis).` : ' Inserisci l\'età in mesi per il confronto con i valori indicativi.'}`;
  }
  if (S.modo === 'ce') return `Angolo CE di Wiberg: destro ${b(v1(r.dx.ce) + '°')} (${r.dx.giudizio}), sinistro ${b(v1(r.sx.ce) + '°')} (${r.sx.giudizio}). Soglie dell'adulto; nel bambino i limiti sono più bassi.`;
  if (S.modo === 'graf') return `Graf: α ${b(v1(r.alfa) + '°')}, β ${b(v1(r.beta) + '°')} → tipo ${b(r.tipo)} (${r.nota}).`;
  if (S.modo === 'arti') {
    const l = (x, n) => `${n}: femore ${v1(x.femore, 0)} mm, tibia ${v1(x.tibia, 0)} mm, totale ${b(v1(x.totale, 0) + ' mm')}; asse meccanico ${x.tipo || '—'} (ginocchio a ${v1(x.deviazione, 0)} mm dalla linea anca-caviglia, deviazione angolare ${v1(x.hka)}°)`;
    const d = r.differenza;
    return `${l(r.dx, 'Arto destro')}. ${l(r.sx, 'Arto sinistro')}. Differenza di lunghezza: ${b(v1(Math.abs(d), 0) + ' mm')} (${d > 0 ? 'destro più lungo' : d < 0 ? 'sinistro più lungo' : 'uguali'}; femore ${v1(r.diffFemore, 0)}, tibia ${v1(r.diffTibia, 0)} mm). Misure sulla radiografia: risentono dell'ingrandimento e della rotazione degli arti.`;
  }
  return '';
}
export const pannelloClinico = () => (A.V.tool === 'doppler' ? D.apri() : pannelloAnca());
export function puntoClinico(k, pt) {
  if (A.V.tool === 'doppler') { D.punto(k, pt); return; }
  const S = CL.anca, p = A.P(k), chiave = `${p.sIdx}:${p.idx}`, M = MODI_ANCA[S.modo];
  if (S.chiave !== chiave || S.punti.length >= M.punti.length) { S.punti = []; S.chiave = chiave; S.k = k; }
  S.punti.push({ x: pt.x, y: pt.y }); pannelloAnca(); A.disegna();
}
export function tastoClinico(e) {
  if (A.V.tool === 'doppler') return D.tasto(e);
  if (A.V.tool !== 'anca') return false;
  if (e.key === 'Backspace' || e.key === 'Delete') { CL.anca.punti.pop(); pannelloAnca(); A.disegna(); return true; }
  if (e.key === 'Escape' && CL.anca.punti.length) { CL.anca.punti = []; pannelloAnca(); A.disegna(); return true; }
  return false;
}
function disegnaAnca(k, g) {
  const S = CL.anca, p = A.P(k); if (A.V.tool !== 'anca' || !S.punti.length || S.chiave !== `${p.sIdx}:${p.idx}` || S.k !== k) return;
  const c = A.ctx, P_ = S.punti.map((t) => A.aSchermo(g, t)), seg = (a, b, col, tr = []) => { if (!P_[a] || !P_[b]) return; c.save(); c.strokeStyle = col; c.lineWidth = 2; c.setLineDash(tr); c.beginPath(); c.moveTo(P_[a].x, P_[a].y); c.lineTo(P_[b].x, P_[b].y); c.stroke(); c.restore(); };
  // linee prolungate (Hilgenreiner, linee di Graf)
  const lunga = (a, b, col) => { if (!P_[a] || !P_[b]) return; const dx = P_[b].x - P_[a].x, dy = P_[b].y - P_[a].y, l = Math.hypot(dx, dy) || 1, e = 4000;
    c.save(); c.strokeStyle = col; c.lineWidth = 1.5; c.setLineDash([6, 4]); c.beginPath(); c.moveTo(P_[a].x - dx / l * e, P_[a].y - dy / l * e); c.lineTo(P_[b].x + dx / l * e, P_[b].y + dy / l * e); c.stroke(); c.restore(); };
  if (S.modo === 'ai') { lunga(0, 1, '#41d1ff'); seg(0, 2, '#ffd34d'); seg(1, 3, '#ffd34d'); }
  if (S.modo === 'ce') { seg(0, 1, '#ffd34d'); seg(2, 3, '#ffd34d'); seg(0, 2, '#41d1ff', [6, 4]); }
  if (S.modo === 'graf') { lunga(0, 1, '#41d1ff'); lunga(2, 3, '#ffd34d'); lunga(4, 5, '#ff7ad9'); }
  if (S.modo === 'arti') { seg(0, 1, '#ffd34d'); seg(1, 2, '#ffd34d'); seg(0, 2, '#41d1ff', [6, 4]); seg(3, 4, '#ffd34d'); seg(4, 5, '#ffd34d'); seg(3, 5, '#41d1ff', [6, 4]); }
  P_.forEach((q, i) => { c.save(); c.fillStyle = '#fff'; c.strokeStyle = '#000'; c.beginPath(); c.arc(q.x, q.y, 4, 0, 2 * Math.PI); c.fill(); c.stroke(); c.restore(); c.save(); c.font = 'bold 12px system-ui, sans-serif'; A.testoContorno(String(i + 1), q.x + 7, q.y - 7, '#fff'); c.restore(); });
  const r = calcolaAnca(); if (!r) return;
  c.save(); c.font = '13px system-ui, sans-serif';
  if (S.modo === 'ai') { A.testoContorno(`${v1(r.dx)}°`, P_[2].x - 50, P_[2].y - 8, '#ffd34d'); A.testoContorno(`${v1(r.sx)}°`, P_[3].x + 10, P_[3].y - 8, '#ffd34d'); }
  if (S.modo === 'ce') { A.testoContorno(`CE ${v1(r.dx.ce)}°`, P_[1].x - 70, P_[1].y - 8, '#ffd34d'); A.testoContorno(`CE ${v1(r.sx.ce)}°`, P_[3].x + 10, P_[3].y - 8, '#ffd34d'); }
  if (S.modo === 'graf') A.testoContorno(`α ${v1(r.alfa)}° β ${v1(r.beta)}° · ${r.tipo}`, P_[3].x + 10, P_[3].y + 16, '#ffd34d');
  if (S.modo === 'arti') { A.testoContorno(`${v1(r.dx.totale, 0)} mm`, P_[1].x - 80, P_[1].y, '#ffd34d'); A.testoContorno(`${v1(r.sx.totale, 0)} mm`, P_[4].x + 10, P_[4].y, '#ffd34d'); }
  c.restore();
}

// =====================================================================================================================
// ETÀ OSSEA: dati dall'immagine, giudizio e bibliografia dell'atlante di confronto (radiografie del polso senza fratture, per sesso ed età)
// età anagrafica in anni (con decimali) e sesso dall'immagine: nel client data di nascita e data dell'esame (0010,0030 e
// 0008,0020); altrimenti l'età DICOM (0010,1010, «010Y», «030M») e il sesso (0010,0040), che restano nei casi anonimizzati
export function datiEtaImmagine(img) {
  const p = img?.paziente, e = img?.esame, r = { sesso: '', eta: null, fonte: '' };
  const sx = String(p?.sesso || e?.sesso || '').toUpperCase(); if (sx === 'M' || sx === 'F') r.sesso = sx;
  const data = (s) => (/^\d{8}$/.test(s || '') ? Date.UTC(+s.slice(0, 4), +s.slice(4, 6) - 1, +s.slice(6, 8)) : null);
  const n = data(p?.nascita), d = data(p?.esame || e?.data);
  if (n != null && d != null && d >= n) { r.eta = Math.round((d - n) / (365.25 * 864e5) * 10) / 10; r.fonte = 'data di nascita e data dell\'esame'; return r; }
  const m = /^(\d{1,3})([YMWD])$/i.exec(String(e?.eta || '').trim());
  if (m) { const x = +m[1], u = m[2].toUpperCase(); r.eta = Math.round((u === 'Y' ? x : u === 'M' ? x / 12 : u === 'W' ? x / 52.18 : x / 365.25) * 10) / 10; r.fonte = 'età scritta nell\'immagine'; }
  return r;
}
// stima: un riferimento (il più simile) o la media di due vicini (a metà tra i due); differenza con l'età anagrafica.
// Giudizio indicativo: nell'età scolare una deviazione standard dell'età ossea è di circa 1 anno, quindi sotto 1 anno
// di differenza è nella norma e oltre 2 anni è significativa (oltre 2 deviazioni standard); in mezzo va valutata.
export function stimaEtaOssea(etaRif, etaAnagrafica) {
  const v = etaRif.filter((x) => Number.isFinite(x)); if (!v.length) return null;
  const stima = v.reduce((a, b) => a + b, 0) / v.length;
  const r = { stima: Math.round(stima * 10) / 10, intervallo: v.length > 1 ? Math.abs(v[1] - v[0]) / 2 : null, diff: null, giudizio: '' };
  if (Number.isFinite(etaAnagrafica)) {
    r.diff = Math.round((stima - etaAnagrafica) * 10) / 10; const a = Math.abs(r.diff);
    r.giudizio = a < 1 ? 'concordante con l\'età anagrafica' : a <= 2 ? `${r.diff > 0 ? 'avanzata' : 'ritardata'} di ${String(a).replace('.', ',')} anni: al limite, da valutare con l'atlante completo e la clinica`
      : `${r.diff > 0 ? 'avanzata' : 'ritardata'} di ${String(a).replace('.', ',')} anni: differenza probabilmente significativa (oltre circa 2 deviazioni standard; Zhang et al. 2013)`;
  }
  return r;
}
// bibliografia mostrata nel pannello (testo, DOI): il metodo di riferimento, l'atlante usato, l'uso clinico e i limiti
export const BIBLIO_ETA = [
  ['Greulich W.W., Pyle S.I. Radiographic Atlas of Skeletal Development of the Hand and Wrist. 2ª ed. Stanford University Press, 1959 (metodo di riferimento, mano intera).', ''],
  ['Nagy E. et al. A pediatric wrist trauma X-ray dataset (GRAZPEDWRI-DX) for machine learning. Sci Data 2022;9:222 (immagini dell\'atlante del polso).', '10.1038/s41597-022-01328-z'],
  ['Martin D.D. et al. The use of bone age in clinical practice – part 1. Horm Res Paediatr 2011;76:1-9 (uso clinico, metodi e limiti).', '10.1159/000329372'],
  ['Zhang S.Y. et al. Automated determination of bone age in a modern Chinese population. ISRN Radiol 2013:874570 (deviazione standard tra età ossea di Greulich e Pyle ed età anagrafica: circa 1 anno nell\'età scolare).', '10.5402/2013/874570'],
];
export const METODO_ETA = 'confronto visivo con un atlante di radiografie del polso (GRAZPEDWRI-DX, bambini senza fratture), non l\'atlante di Greulich e Pyle della mano intera';
// la finestra (immagine, stima automatica, atlante, testo per il referto) è in eta-ossea-finestra.js
export async function apriEtaOssea() { const b = box(); if (b) b.hidden = true; CL.aperto = null; await (await import('./eta-ossea-finestra.js')).apri(A); }

// =====================================================================================================================
// FRATTURE IN RADIOGRAFIA (12/12/2026): rete neurale addestrata da radio-quiz su GRAZPEDWRI-DX e FracAtlas (fratture-ia.js).
// Sulla piattaforma gli studenti la vedono solo dopo la risposta (come gli altri reperti dell'IA); nel client sempre.
// 2/1/2027 (Salvatore Buemi): zone dubbie accese subito, «possibile frattura» scritto sul riquadro, sede dell'osso per ogni zona
// (fratture-sede.js) e anteprima della frase che entra nel referto.
const FR = { ris: new WeakMap(), dubbie: true, nascoste: false, info: null, M: null, aggiungi: false, tratto: null };
const MOD_RX = ['CR', 'DX', 'RX', 'RG', 'DR', 'PX', 'OT', 'RF', 'XA', ''];
const MODELLO_FR = 'Fratture radio-quiz (CenterNet)';
const frConsentite = () => A.CLIENT || (!A.bloccoEsame() && A.repertiIAConsentiti());
const pct = (x) => (x == null ? '—' : `${Math.round(x * 100)}%`);
export async function apriFratture() {
  CL.aperto = 'fratture';
  const T = '🦴 Fratture in radiografia (IA)';
  if (!frConsentite()) { pannello(T, '<p class="small">Disponibile dopo la risposta: prima prova a cercarle da solo.</p>'); return; }
  try { FR.M = await import('./fratture-ia.js'); FR.info = await FR.M.infoModello(); }
  catch { pannello(T, '<p class="small">Il modello non è installato su questo server.</p>'); return; }
  const I = FR.info, t = I.test || {}, sf = t.sensibilita_per_fp || {}, pa = t.per_immagine_soglia_alta || {}, pb = t.per_immagine_soglia_bassa || {};
  const metodo = `rete neurale di rilevamento (CenterNet su EfficientNet-B0) addestrata da radio-quiz su ${I.immagini_addestramento} radiografie di GRAZPEDWRI-DX (polso pediatrico) e FracAtlas (arti, anca e spalla di adulti), CC BY 4.0`;
  const risultati = t.immagini ? `<p class="small">Su ${t.immagini} radiografie di verifica mai viste in addestramento trova il ${pct(sf['0.25'])} delle fratture con un riquadro falso ogni 4 immagini e il ${pct(sf['1'])} con un riquadro falso per immagine (zone dubbie comprese).</p>
    <p class="small">Per immagine (c'è almeno una frattura?): sensibilità ${pct(pa.sensibilita)}, specificità ${pct(pa.specificita)}.</p>
    <p class="small">Con le zone dubbie: sensibilità ${v1(pb.sensibilita * 100, 1)}%, specificità ${pct(pb.specificita)}. Una radiografia senza fratture su due ha almeno un riquadro: controlla sempre le zone gialle.</p>` : '';
  pannello(T, `<p class="small">Cerca nella radiografia del riquadro attivo le zone che somigliano a una frattura. Il calcolo si fa nel browser: l'immagine non esce dal computer.</p>
    <div class="riga"><button id="clin-fr-cerca" class="piccolo">🤖 Cerca le fratture</button>
      <label class="small"><input type="checkbox" id="clin-fr-dubbie" ${FR.dubbie ? 'checked' : ''}> anche le zone dubbie</label>
      <label class="small"><input type="checkbox" id="clin-fr-nascondi" ${FR.nascoste ? 'checked' : ''}> nascondi i riquadri</label></div>
    <div class="riga"><button id="clin-fr-piu" class="ghost piccolo" aria-pressed="false">＋ Aggiungi una zona</button></div>
    <p class="small muted">Correzioni a mano: trascina un riquadro per spostarlo, un angolo per cambiarne la misura, ✕ nell'elenco per toglierlo.</p>
    <div id="clin-fr-ris" class="small"></div>
    <div class="clin-metodo small"><p class="small">Metodo: ${A.esc(metodo)}.</p>${risultati}
      <p class="small"><b>Non è stata provata su rachide, torace, cranio e bacino di bambini piccoli: lì il risultato non è affidabile.</b></p>
      <p class="small">Strumento didattico: indica zone da guardare, non fa diagnosi; una frattura non segnalata non è esclusa.</p></div>
    <p class="small">Sede: il distretto e il lato si leggono dall'esame; nel polso una seconda rete propone radio o ulna distale quando è sicura (giusta nel 98% delle 1108 proposte su radiografie di verifica, quasi tutte di bambini). Sono proposte da confermare.</p>
    <details class="small"><summary>Bibliografia</summary><ol>${FR.M.BIBLIO_FR.map(([x, d]) => `<li>${A.esc(x)} <a href="https://doi.org/${d}" target="_blank" rel="noopener">doi:${d}</a></li>`).join('')}</ol></details>`);
  FR.aggiungi = false; ascoltaFr();
  A.$('#clin-fr-piu').addEventListener('click', () => modoAggiungi(!FR.aggiungi));
  A.$('#clin-fr-cerca').addEventListener('click', cercaFr);
  A.$('#clin-fr-dubbie').addEventListener('change', (e) => { FR.dubbie = e.target.checked; const r = FR.ris.get(A.P()?.img); if (r) mostraFr(r); A.disegna(); });
  A.$('#clin-fr-nascondi').addEventListener('change', (e) => { FR.nascoste = e.target.checked; A.disegna(); });
  const r = FR.ris.get(A.P()?.img); if (r) mostraFr(r);
}
async function cercaFr() {
  const el = A.$('#clin-fr-ris'), p = A.P(), img = p?.img;
  if (A.MPR.attivo || !img?.pix) { el.textContent = 'Apri una radiografia nel riquadro attivo (vista 2D).'; return; }
  const mod = String(img.modalita || '').toUpperCase();
  if (!MOD_RX.includes(mod)) { el.textContent = `Funziona sulle radiografie: questa immagine è ${mod}.`; return; }
  MI.smarca(el); el.textContent = 'Ricerca in corso nel browser (l\'immagine non esce dal computer)…';
  try {
    const t0 = performance.now(), I = FR.info, b = (await FR.M.cercaFratture(img)).filter((x) => x.p >= I.soglia_bassa);
    // numeri dall'alto in basso tra le zone sospette, poi le dubbie: gli stessi nel pannello e sull'immagine
    b.forEach((x) => { x.dubbia = x.p < I.soglia_alta; x.nel = !x.dubbia; x.osso = ''; });
    b.sort((x, y) => x.dubbia - y.dubbia || x.y1 - y.y1).forEach((x, i) => { x.n = i + 1; });
    const r = { b, s: (performance.now() - t0) / 1000, distr: S.distrettoDaEsame(img.esame), lato: S.latoDaEsame(img.esame) };
    r.ia = b.map((x) => ({ ...x })); r.cercato = true;
    const prima = FR.ris.get(img); for (const x of prima?.b || []) if (x.manuale) r.b.push({ ...x, n: nuovoNumero(r) });   // le zone aggiunte a mano restano
    proponiSedi(r); FR.ris.set(img, r);
    if (A.$('#clin-fr-ris') && A.P()?.img === img) mostraFr(r); A.disegna();
  } catch (e) { console.error(e); el.textContent = 'Ricerca non disponibile: ' + e.message; }
}
// osso proposto dalla rete della sede, solo nel polso e solo sopra la sua soglia; la scelta di chi legge non si tocca
function proponiSedi(r) { for (const x of r.b) if (!x.scelto) { x.osso = r.distr === 'polso' && x.proposta ? x.proposta : ''; x.proposto = !!x.osso; } }
const visibili = (r) => r.b.filter((x) => FR.dubbie || !x.dubbia);
const nuovoNumero = (r) => Math.max(0, ...r.b.map((x) => x.n), ...(r.ia || []).map((x) => x.n)) + 1;
// ---- correzioni a mano (2/1/2027): spostare, ridimensionare, togliere e aggiungere riquadri sull'immagine
function modoAggiungi(si) {
  FR.aggiungi = si; const b = A.$('#clin-fr-piu'); if (b) { b.setAttribute('aria-pressed', si); b.classList.toggle('on', si); b.textContent = si ? 'Disegna il riquadro sull\'immagine (clic qui per annullare)' : '＋ Aggiungi una zona'; }
}
// riquadro e parte presa dal puntatore: angolo (ridimensiona) o interno (sposta); il più piccolo vince
function presaFr(k, X, Y) {
  const p = A.P(k), r = FR.ris.get(p?.img); if (!r || FR.nascoste) return null;
  const g = A.geometriaDi(k), q = A.aImmagine(g, X, Y), px = q.x + 0.5, py = q.y + 0.5, tx = 9 / g.sx, ty = 9 / g.sy;
  for (const b of visibili(r).slice().sort((u, v) => (u.x2 - u.x1) * (u.y2 - u.y1) - (v.x2 - v.x1) * (v.y2 - v.y1))) {
    const ax = Math.abs(px - b.x1) < tx ? 'x1' : Math.abs(px - b.x2) < tx ? 'x2' : '', ay = Math.abs(py - b.y1) < ty ? 'y1' : Math.abs(py - b.y2) < ty ? 'y2' : '';
    if (ax && ay) return { r, b, ax, ay }; if (px > b.x1 && px < b.x2 && py > b.y1 && py < b.y2) return { r, b, ax: '', ay: '' };
  }
  return null;
}
const frAttivo = () => CL.aperto === 'fratture' && !box().hidden && !A.MPR.attivo && !!FR.info;
function ascoltaFr() {
  const c = A.$('#canvas'); if (!c || c.__fr) return; c.__fr = true;
  const punto = (e) => { const r = c.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
  const ferma = (e) => { e.preventDefault(); e.stopImmediatePropagation(); };
  // in cattura: la presa di un riquadro viene prima degli strumenti del visualizzatore
  c.addEventListener('pointerdown', (e) => {
    if (!frAttivo() || e.button !== 0) return;
    const [X, Y] = punto(e), k = A.pannelloSotto(X, Y), img = A.P(k)?.img; if (!img || (k !== A.V.attivo && (A.V.n || 1) > 1)) return;
    const q = A.aImmagine(A.geometriaDi(k), X, Y), px = q.x + 0.5, py = q.y + 0.5;
    if (FR.aggiungi) {
      if (px < 0 || py < 0 || px > img.cols || py > img.rows) return;
      let r = FR.ris.get(img); if (!r) { r = { b: [], ia: [], s: null, distr: S.distrettoDaEsame(img.esame), lato: S.latoDaEsame(img.esame) }; FR.ris.set(img, r); }
      const b = { x1: px, y1: py, x2: px, y2: py, p: 1, dubbia: false, nel: true, osso: '', manuale: true, n: nuovoNumero(r) }; r.b.push(b);
      FR.tratto = { k, img, r, b, ax: 'x2', ay: 'y2', nuovo: true, da: { px, py, ...b } };
    } else { const t = presaFr(k, X, Y); if (!t) return; FR.tratto = { ...t, k, img, da: { px, py, ...t.b } }; }
    FR.tratto.id = e.pointerId; try { c.setPointerCapture(e.pointerId); } catch {} ferma(e);
  }, true);
  c.addEventListener('pointermove', (e) => {
    const t = FR.tratto;
    if (!t) { if (frAttivo() && e.pointerType !== 'touch') { const [X, Y] = punto(e), h = FR.aggiungi ? null : presaFr(A.pannelloSotto(X, Y), X, Y), cur = FR.aggiungi ? 'crosshair' : h ? (h.ax ? 'nwse-resize' : 'grab') : ''; if (cur) { if (c.__frCur == null) c.__frCur = c.style.cursor; c.style.cursor = cur; } else if (c.__frCur != null) { c.style.cursor = c.__frCur; c.__frCur = null; } } return; }
    if (e.pointerId !== t.id) return; ferma(e);
    const [X, Y] = punto(e), q = A.aImmagine(A.geometriaDi(t.k), X, Y), W = t.img.cols, H = t.img.rows, lim = (v, a, z) => Math.max(a, Math.min(z, v)), px = lim(q.x + 0.5, 0, W), py = lim(q.y + 0.5, 0, H), b = t.b, d = t.da;
    if (t.ax) { b[t.ax] = px; b[t.ay] = py; } else { const dx = lim(px - d.px, -d.x1, W - d.x2), dy = lim(py - d.py, -d.y1, H - d.y2); b.x1 = d.x1 + dx; b.x2 = d.x2 + dx; b.y1 = d.y1 + dy; b.y2 = d.y2 + dy; }
    t.mosso = true; A.disegna();
  }, true);
  const fine = (e) => {
    const t = FR.tratto; if (!t || e.pointerId !== t.id) return; FR.tratto = null; ferma(e);
    const b = t.b; if (b.x1 > b.x2) [b.x1, b.x2] = [b.x2, b.x1]; if (b.y1 > b.y2) [b.y1, b.y2] = [b.y2, b.y1];
    const g = A.geometriaDi(t.k), piccolo = (b.x2 - b.x1) * g.sx < 8 || (b.y2 - b.y1) * g.sy < 8;
    if (e.type === 'pointercancel' || piccolo) { if (t.nuovo) t.r.b = t.r.b.filter((x) => x !== b); else Object.assign(b, { x1: t.da.x1, y1: t.da.y1, x2: t.da.x2, y2: t.da.y2 }); } else if (t.mosso) {
      if (t.nuovo) modoAggiungi(false); else if (!b.manuale) b.corretta = true;
      b.nel = true; if (!b.scelto) { b.osso = ''; b.proposta = ''; b.proposto = false; riproponi(t.img, t.r, b); }
    }
    if (A.P()?.img === t.img) mostraFr(t.r); A.disegna();
  };
  c.addEventListener('pointerup', fine, true); c.addEventListener('pointercancel', fine, true);
}
async function riproponi(img, r, b) {
  if (r.distr !== 'polso') return;
  const pos = [b.x1, b.y1, b.x2, b.y2].join();
  try { const [o] = await FR.M.sedePerRiquadri(img, [b]); if (!r.b.includes(b) || b.scelto || pos !== [b.x1, b.y1, b.x2, b.y2].join()) return; b.proposta = o; proponiSedi(r); if (A.$('#clin-fr-ris') && A.P()?.img === img) mostraFr(r); } catch (e) { console.warn('sede non proposta', e); }
}
function mostraFr(r) {
  const el = A.$('#clin-fr-ris'); if (!el) return;
  const en = MI.inglese(), vis = visibili(r), nf = r.b.filter((x) => !x.dubbia).length, nd = r.b.length - nf, d = S.distretto(r.distr);
  const iaVive = r.b.some((x) => !x.manuale), cambiato = r.b.length !== (r.ia || []).length || r.b.some((x) => x.manuale || x.corretta);
  const nome = (x) => (en ? x.en : x.it), righe = [nf === 1 ? 'Una zona sospetta (riquadro arancione).' : `Zone sospette (riquadro arancione): ${nf}.`];
  if (nd) righe.push(FR.dubbie ? `Zone dubbie (tratteggio giallo): ${nd}.` : `Zone dubbie: ${nd} (spunta «anche le zone dubbie» per vederle).`);
  if (r.s != null) righe.push(`Tempo: ${A.virgola(r.s, 1)} s.`);
  const opz = (v, t, su) => `<option value="${A.esc(v)}"${v === su ? ' selected' : ''}>${A.esc(t)}</option>`;
  el.innerHTML = righe.map((x) => `<p>${A.esc(x)}</p>`).join('') + (vis.length ? `
    <p><b>Sede per il referto</b></p>
    <div class="clin-fr-sede"><label>distretto <select id="clin-fr-distr">${opz('', '— scegli —', r.distr)}${S.DISTRETTI.map((x) => opz(x.k, nome(x), r.distr)).join('')}</select></label>
      <label>lato <select id="clin-fr-lato">${opz('', '—', r.lato)}${opz('dx', 'destro', r.lato)}${opz('sx', 'sinistro', r.lato)}</select></label></div>
    <ul class="clin-fr-zone">${vis.map((x) => `<li class="${x.dubbia ? 'dubbia' : 'forte'}"><label title="Riporta questa zona nel referto"><input type="checkbox" data-fr-nel="${x.n}"${x.nel ? ' checked' : ''} aria-label="Riporta la zona ${x.n} nel referto"> <b>${x.n}</b></label>
      <select data-fr-osso="${x.n}" aria-label="Osso della zona ${x.n}"${d ? '' : ' disabled'}>${opz('', d ? 'osso da precisare' : 'scegli prima il distretto', x.osso)}${(d?.ossa || []).map((y) => opz(y.it, nome(y), x.osso)).join('')}</select>${x.proposto && !x.scelto ? '<span class="muted">proposto, da confermare</span>' : x.manuale ? '<span class="muted">aggiunta a mano</span>' : ''}<button type="button" class="ghost piccolo" data-fr-via="${x.n}" title="Togli la zona ${x.n}" aria-label="Togli la zona ${x.n}">✕</button></li>`).join('')}</ul>` : '')
    + (cambiato && r.cercato ? '<button type="button" id="clin-fr-rip" class="ghost piccolo">↺ Torna ai riquadri dell\'IA</button>' : '')
    + '<p><b>Testo per il referto</b></p><p id="clin-fr-testo" class="clin-fr-testo"></p><button id="clin-fr-ref" class="piccolo">Copia nel referto</button>';
  if (iaVive || r.cercato) MI.marca(el, MODELLO_FR, 'rilevamento'); else MI.smarca(el);
  const testo = () => (r.b.length || !r.cercato || r.ia.length ? S.frasePerReferto(vis, { distr: r.distr, lato: r.lato, en }) : en ? 'Automatic AI analysis: no suspicious fracture area flagged; this does not rule out a fracture.' : 'Analisi automatica con IA: nessuna zona sospetta per frattura segnalata; non esclude una frattura.');
  const aggiorna = () => { const t = testo(); A.$('#clin-fr-testo').textContent = t || 'Spunta almeno una zona da riportare.'; A.$('#clin-fr-ref').disabled = !t; };
  const zona = (n) => r.b.find((x) => x.n === +n);
  el.querySelectorAll('[data-fr-via]').forEach((c) => c.addEventListener('click', () => { r.b = r.b.filter((x) => x.n !== +c.dataset.frVia); mostraFr(r); A.disegna(); }));
  el.querySelector('#clin-fr-rip')?.addEventListener('click', () => { r.b = r.ia.map((x) => ({ ...x })); proponiSedi(r); mostraFr(r); A.disegna(); });
  el.querySelector('#clin-fr-distr')?.addEventListener('change', (e) => { r.distr = e.target.value; r.b.forEach((x) => { x.scelto = false; }); proponiSedi(r); mostraFr(r); });
  el.querySelector('#clin-fr-lato')?.addEventListener('change', (e) => { r.lato = e.target.value; aggiorna(); });
  el.querySelectorAll('[data-fr-nel]').forEach((c) => c.addEventListener('change', () => { zona(c.dataset.frNel).nel = c.checked; aggiorna(); }));
  el.querySelectorAll('[data-fr-osso]').forEach((c) => c.addEventListener('change', () => { const x = zona(c.dataset.frOsso); x.osso = c.value; x.scelto = true; if (!x.manuale && x.osso !== (x.proposta || '')) x.corretta = true; x.nel ||= !!c.value; mostraFr(r); }));
  A.$('#clin-fr-ref').addEventListener('click', () => A.copiaNelReferto(!r.b.length || vis.some((x) => x.nel && !x.manuale) ? MI.testoIA(testo(), MODELLO_FR) : testo(), 'Risultato copiato nel referto'));
  aggiorna();
}
function disegnaFratture(k, g, img) {
  const r = FR.ris.get(img); if (!r || FR.nascoste || !FR.info) return;
  const c = A.ctx, en = MI.inglese();
  for (const b of visibili(r)) {
    const col = b.dubbia ? '#ffd34d' : '#ff8a00';
    const q = [[b.x1, b.y1], [b.x2, b.y1], [b.x2, b.y2], [b.x1, b.y2]].map(([x, y]) => A.aSchermo(g, { x: x - 0.5, y: y - 0.5 }));
    c.save(); c.strokeStyle = col; c.lineWidth = 2; c.setLineDash(b.dubbia ? [6, 4] : []);
    c.beginPath(); q.forEach((v, i) => (i ? c.lineTo(v.x, v.y) : c.moveTo(v.x, v.y))); c.closePath(); c.stroke();
    if (frAttivo() && k === A.V.attivo) { c.fillStyle = col; for (const v of q) c.fillRect(v.x - 3, v.y - 3, 6, 6); }   // maniglie
    c.restore(); c.save(); c.font = '600 13px system-ui, sans-serif';
    const t = `${b.n} · ${en ? 'possible fracture' : 'possibile frattura'}${b.dubbia ? (en ? ' (doubtful)' : ' (dubbia)') : ''}`, w = c.measureText(t).width;
    const su = Math.min(...q.map((v) => v.y)), giu = Math.max(...q.map((v) => v.y));   // dentro il riquadro dell'immagine: se sopra non c'è posto, sotto
    A.testoContorno(t, Math.max(g.R.x + 4, Math.min(Math.min(...q.map((v) => v.x)), g.R.x + g.R.w - w - 4)), su - 6 > g.R.y + 14 ? su - 6 : giu + 16, col); c.restore();
  }
}

// =====================================================================================================================
// disegno sopra le immagini (chiamato da app.js per ogni riquadro)
export function disegnaClinici(k, g) {
  const img = A.P(k)?.img; if (!img) return;
  if (img.mappaPerf) disegnaPerfusione(k, g, img);
  if (img.costole) { A.ctx.save(); A.ctx.font = '12px system-ui, sans-serif'; A.testoContorno(MI.inglese() ? `Unrolled ribs · MIP ${img.spessore} mm · click: go to point` : `Costole srotolate · MIP ${img.spessore} mm · clic: vai al punto`, g.R.x + 8, g.R.y + 82, '#9fd3ff'); A.ctx.restore(); }
  disegnaAnca(k, g); D.disegna(k, g);
  disegnaFratture(k, g, img);
}
export function chiudiClinici() { const b = box(); if (b) b.hidden = true; CL.aperto = null; }
export function apertoClinici() { return CL.aperto; }
