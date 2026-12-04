// Lesione seguita nel tempo (volume negli esami precedenti, RECIST, tempo di raddoppio) e radiomica didattica
// Estratto da app.js il 4/12/2026 (strumenti_claude/divisione/dividi2.mjs) senza modifiche al contenuto, salvo i nomi di
// app.js letti come A.nome (ponte PONTE_TR) e le istruzioni che app.js eseguiva al caricamento, ora in avvio().
// Si carica solo quando serve (app.js, caricaTraccia): chi non lo usa non lo scarica. Niente import './app.js'.
let A = null;
export const collega = (p) => { A = p; };
export const NOMI_APP = ["$","MPR","T","V","aPaziente","applica","avvisoBreve","bloccoEsame","caricaRaw","cedi","coregistra","crescitaVolume","daPaziente","decodificaDicom","disegna","disegnaVolumiLista","esc","etichettaStudio","fettaVicina","formaROI","immagineDi","inversa","modo2D","normaleDi","offsetDi","pannelloDi","pannelloTemp","ruota","scegliStrumento","selezionaSerie","sincronizzaDa","studioDi","tempiTraccia","vdtGiorni"];

let OSSO_POLMONE;   // valore in avvio()
// serie dello studio studioId con lo stesso piano e la stessa metodica della serie di partenza
async function serieSimile(si0, img0, studioId) {
  const s0 = A.V.serie[si0], n0 = A.normaleDi(img0.iop), nome0 = A.studioDi(s0).nome, filtro0 = OSSO_POLMONE.test(nome0);
  const parole = (t) => new Set(String(t).toLowerCase().replace(/[^a-z0-9àèéìòù]+/g, ' ').split(' ').filter((w) => w.length > 1));
  const pa = parole(nome0);
  let best = null;
  for (const [i, s] of A.V.serie.entries()) {
    if (A.studioDi(s).id !== studioId || s.files.length < 8) continue;
    let im;
    try { im = A.decodificaDicom(await A.caricaRaw({ url: `/casi/${A.V.caso.id}/${s.files[Math.floor(s.files.length / 2)]}` })); } catch { continue; }
    if (!im.iop || !im.ipp || im.rgb || im.modalita !== img0.modalita) continue;
    const n = A.normaleDi(im.iop), cos = Math.abs(n[0] * n0[0] + n[1] * n0[1] + n[2] * n0[2]);
    if (cos < 0.9) continue;
    const nome = A.studioDi(s).nome, pb = parole(nome), comuni = [...pa].filter((w) => pb.has(w)).length;
    let punti = 30 * comuni / Math.max(1, new Set([...pa, ...pb]).size) + 10 * cos;
    if (OSSO_POLMONE.test(nome) !== filtro0) punti -= 40;                    // filtro per osso o polmone diverso
    punti -= 6 * Math.abs(Math.log(((im.spessore || 2) + 0.5) / ((img0.spessore || 2) + 0.5)));   // spessore simile
    punti += Math.min(8, s.files.length / 20);
    if (!best || punti > best.punti) best = { i, punti };
  }
  return best?.i ?? null;
}
// fette della serie (pannello p) entro ±mezzo mm dal punto q (spazio comune): campionatore in coordinate paziente
async function bloccoDi(p, qComune, mezzo) {
  const t = await A.fettaVicina(p.frames, qComune, null);
  if (!t) return null;
  const sp = Math.max(0.5, t.spessore || 1), k = Math.ceil(mezzo / sp) + 1, fette = [];
  for (let j = Math.max(0, t.i - k); j <= Math.min(p.frames.length - 1, t.i + k); j++) {
    const im = await A.immagineDi(p, j); if (im.ipp && im.iop) fette.push(im);
  }
  if (!fette.length) return null;
  const nn = A.normaleDi(fette[0].iop), dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  fette.forEach((f) => { f._d = dot(f.ipp, nn); }); fette.sort((a, b) => a._d - b._d);
  const r = fette[0].iop.slice(0, 3), c = fette[0].iop.slice(3, 6), tc = fette[0].modalita === 'CT';
  const valore = (q) => {
    const d = dot(q, nn); let a = 0, b = fette.length - 1;
    if (d < fette[0]._d - sp * 0.6 || d > fette[b]._d + sp * 0.6) return null;
    while (b - a > 1) { const m = (a + b) >> 1; if (fette[m]._d < d) a = m; else b = m; }
    const f = Math.abs(fette[a]._d - d) <= Math.abs(fette[b]._d - d) ? fette[a] : fette[b];
    const e = [q[0] - f.ipp[0], q[1] - f.ipp[1], q[2] - f.ipp[2]];
    const x = Math.round(dot(e, r) / f.spCol), y = Math.round(dot(e, c) / f.spRow);
    if (x < 0 || y < 0 || x >= f.cols || y >= f.rows) return null;
    const v = f.pix[y * f.cols + x] * f.slope + f.inter;
    // TC: finestra dei tessuti molli, così l'osso non domina la somiglianza (contano ventricoli, vasi, lesione)
    return tc ? Math.max(-150, Math.min(250, v)) : v;
  };
  return { valore, fette, nn, r, c, sp };
}
// centro della lesione (coordinate paziente dello studio di partenza), pesato sui pixel della maschera
async function centroVolume(p, v) {
  let n = 0; const s = [0, 0, 0];
  for (const [j, lista] of v.maschere) {
    const im = await A.immagineDi(p, j); let sx = 0, sy = 0;
    for (const i of lista) { sx += i % im.cols; sy += (i / im.cols) | 0; }
    const q = A.aPaziente(im, { x: sx / lista.length, y: sy / lista.length });
    for (let a = 0; a < 3; a++) s[a] += q[a] * lista.length; n += lista.length;
  }
  return s.map((x) => x / n);
}
// matrice di rotazione (riga per riga, come «ruota») di g gradi attorno all'asse unitario u
function rodrigues(u, g) {
  const t = g * Math.PI / 180, c = Math.cos(t), s_ = Math.sin(t), C = 1 - c, [x, y, z] = u;
  return [c + x * x * C, x * y * C - z * s_, x * z * C + y * s_, y * x * C + z * s_, c + y * y * C, y * z * C - x * s_, z * x * C - y * s_, z * y * C + x * s_, c + z * z * C];
}
// correlazione normalizzata tra il blocco di partenza (punti già campionati) e quello di arrivo spostato di sh
function nccBlocco(punti, valT, sh) {
  let n = 0, sa = 0, sb = 0, saa = 0, sbb = 0, sab = 0;
  for (const pt of punti) {
    const b = valT([pt.q[0] + sh[0], pt.q[1] + sh[1], pt.q[2] + sh[2]]); if (b == null) continue;
    const a = pt.v; n++; sa += a; sb += b; saa += a * a; sbb += b * b; sab += a * b;
  }
  if (n < punti.length * 0.6) return -1;
  const va = saa - sa * sa / n, vb = sbb - sb * sb / n;
  return va > 0 && vb > 0 ? (sab - sa * sb / n) / Math.sqrt(va * vb) : -1;
}
async function seguiNelTempo(v) {
  if (!v || v.pet) return;
  if (v.sconfina) { alert('Questa misura sconfina nei tessuti vicini: rifai il volume cliccando al centro della lesione, poi «Segui nel tempo».'); return; }
  if (A.MPR.attivo) A.modo2D();
  const st0 = A.studioDi(A.V.serie[v.sIdx]), studi = A.V.studi.filter((x) => x.regione === st0.regione && x.id !== st0.id);
  if (!studi.length) { alert('In questo caso c\'è un solo esame di questo distretto.'); return; }
  const box = A.$('#caricamento'); box.hidden = false; const stato = (t) => { box.textContent = t; };
  // 29/11: con la disposizione automatica il precedente è già affiancato e allineato per la lettura (coregistrazione
  // globale con rotazione). Per ritrovare la lesione serve la coregistrazione propria di «Segui nel tempo» (traslazione
  // vicino alla lesione, poi ricerca locale con rotazioni): si fa da zero e alla fine si rimette l'allineamento della lettura.
  const offsetLettura = Object.values(A.V.offset).some((T) => T?.ruotato) ? { ...A.V.offset } : null;
  if (offsetLettura) A.V.offset = {};
  try {
    stato('Segui nel tempo: preparo la lesione…');
    const p0 = await A.pannelloDi(v.sIdx), img0 = await A.immagineDi(p0, v.idx);
    const q0 = await centroVolume(p0, v), q0c = A.applica(A.offsetDi(img0.for), q0);
    // blocco attorno alla lesione: lato proporzionale alla lesione (da 5 a 9 cm), punti ogni 3 mm, 5 piani
    const raggio = Math.cbrt(v.vol * 1000 * 3 / (4 * Math.PI)), mezzo = Math.max(24, Math.min(45, raggio * 2.2));
    const B0 = await bloccoDi(p0, q0c, 8);
    const r0 = img0.iop.slice(0, 3), c0 = img0.iop.slice(3, 6), n0 = A.normaleDi(img0.iop), punti0 = [];
    for (let w = -6; w <= 6; w += 3) for (let b = -mezzo; b <= mezzo; b += 3) for (let a = -mezzo; a <= mezzo; a += 3) {
      const q = [0, 1, 2].map((i) => q0[i] + r0[i] * a + c0[i] * b + n0[i] * w), val = B0?.valore(q);
      if (val != null) punti0.push({ q, v: val });
    }
    A.V.traccia = { regione: st0.regione, punti: [], attesa: null, serie0: v.sIdx };
    let VR0 = null;   // volume ridotto dell'esame di partenza: si legge una volta sola per tutte le coregistrazioni
    aggiungiPuntoTraccia(v, 'partenza');
    for (const [ns, st] of studi.entries()) {
      const etich = `Segui nel tempo: ${A.etichettaStudio(st.id) || st.data} (${ns + 1}/${studi.length})`;
      stato(etich + ' — scelgo la serie…');
      const si = await serieSimile(v.sIdx, img0, st.id);
      if (si == null) { A.V.traccia.punti.push({ studio: st.id, data: st.data, ore: st.ore, n: st.n, stato: 'nessuna serie' }); continue; }
      const p1 = await A.pannelloTemp(si);
      // coregistrazione: se i due studi non sono già allineati (stesso sistema di riferimento o allineamento fatto)
      if (p1.img.for && img0.for && p1.img.for !== img0.for && !(A.V.offset[p1.img.for] && A.V.offset[img0.for])) {
        A.V.offset[img0.for] = A.offsetDi(img0.for);
        const r = await A.coregistra(p0, p1, (t) => stato(etich + ' — ' + t.replace(/^Coregistrazione: /, 'coregistrazione: ')), VR0);
        VR0 = r.VR;
        const T0 = A.offsetDi(p1.img.for);
        A.V.offset[p1.img.for] = { R: T0.R, t: [T0.t[0] + r.t[0], T0.t[1] + r.t[1], T0.t[2] + r.t[2]] };
      }
      stato(etich + ' — cerco la lesione…'); await A.cedi();
      const T1 = A.offsetDi(p1.img.for), qT = A.inversa(T1, q0c);   // centro previsto, coordinate paziente dello studio
      const B1 = await bloccoDi(p1, q0c, 6 + 20 + 3);
      // i punti del blocco di partenza nelle coordinate di questo studio
      // i punti del blocco di partenza, ruotati attorno al centro della lesione (la testa o il paziente non stanno mai
      // nella stessa posizione: fino a ±30° nel piano e ±14° attorno all'asse destra-sinistra), nelle coordinate di questo studio
      const T0 = A.offsetDi(img0.for);
      // la matrice locale si chiamava «A» in app.js: rinominata «Am» perché qui A è il ponte con app.js
      const ruotati = (gNorm, gRiga) => { const Am = rodrigues(n0, gNorm), Bm = rodrigues(r0, gRiga);
        return punti0.map((pt) => { const o = [pt.q[0] - q0[0], pt.q[1] - q0[1], pt.q[2] - q0[2]], r = A.ruota(Bm, A.ruota(Am, o));
          return { q: A.inversa(T1, A.applica(T0, [q0[0] + r[0], q0[1] + r[1], q0[2] + r[2]])), v: pt.v }; }); };
      let best = { sh: [0, 0, 0], ncc: -1 };
      if (B1) {
        const r1 = B1.r, c1 = B1.c, n1 = B1.nn, passoZ = Math.max(2, Math.min(5, B1.sp));
        const prova = (pts, a, b, w, rot) => { const sh = [0, 1, 2].map((i) => r1[i] * a + c1[i] * b + n1[i] * w); const x = nccBlocco(pts, B1.valore, sh); if (x > best.ncc) best = { sh, ncc: x, a, b, w, rot, pts }; };
        // ricerca grossolana con metà dei punti del blocco e passi di 4 mm, poi affinamento con tutti i punti
        const pzG = Math.max(3, passoZ);
        for (const gN of [0, -10, 10, -20, 20, -30, 30]) for (const gR of [0, -14, 14]) {
          const pts = ruotati(gN, gR), meta = pts.filter((_, i) => i % 2 === 0);
          for (let w = -18; w <= 18; w += pzG) for (let b = -20; b <= 20; b += 4) for (let a = -20; a <= 20; a += 4) prova(meta, a, b, w, [gN, gR]);
          await A.cedi();
        }
        // il punteggio della ricerca grossolana è su metà punti: si ricalcola con tutti attorno al migliore
        { const [gN, gR] = best.rot || [0, 0], c0_ = { a: best.a || 0, b: best.b || 0, w: best.w || 0 }, pts = ruotati(gN, gR); best = { sh: [0, 0, 0], ncc: -1 };
          for (let w = c0_.w - pzG / 2; w <= c0_.w + pzG / 2 + 1e-6; w += pzG / 2) for (let b = c0_.b - 2; b <= c0_.b + 2; b += 2) for (let a = c0_.a - 2; a <= c0_.a + 2; a += 2) prova(pts, a, b, w, [gN, gR]); }
        // affinamento: angoli di 5° attorno al migliore e spostamenti di 1 mm
        const c = { a: best.a || 0, b: best.b || 0, w: best.w || 0 }, [gN0, gR0] = best.rot || [0, 0];
        for (const dN of [-5, 0, 5]) for (const dR of [-5, 0, 5]) {
          const pts = dN || dR ? ruotati(gN0 + dN, gR0 + dR) : best.pts;
          for (let w = -passoZ / 2; w <= passoZ / 2; w += passoZ / 2) for (let b = -2; b <= 2; b++) for (let a = -2; a <= 2; a++) prova(pts, c.a + a, c.b + b, c.w + w, [gN0 + dN, gR0 + dR]);
        }
      }
      const qL = [qT[0] + best.sh[0], qT[1] + best.sh[1], qT[2] + best.sh[2]];
      const t = await A.fettaVicina(p1.frames, A.applica(T1, qL), null);
      const punto = { studio: st.id, data: st.data, ore: st.ore, n: st.n, sIdx: si, idx: t?.i, ncc: best.ncc, rot: best.rot };
      if (!t || t.scarto > Math.max(5, 1.5 * t.spessore)) { A.V.traccia.punti.push({ ...punto, stato: 'fuori dal volume' }); continue; }
      const im = await A.immagineDi(p1, t.i), c = A.daPaziente(im, qL);
      punto.x = Math.round(c.x); punto.y = Math.round(c.y);
      // seme: vicino al centro previsto (anche nelle immagini accanto), con la densità più simile alla lesione di partenza;
      // per le lesioni piccole l'effetto di volume parziale cambia la densità con lo spessore: basta lo stesso contrasto
      // (almeno il 40%) rispetto al tessuto attorno
      const rS = Math.max(5, raggio * 0.5), rp = Math.ceil(rS / Math.min(im.spCol, im.spRow));
      const tol = im.modalita === 'CT' ? Math.max(45, Math.abs(v.media) * 0.25) : Math.abs(v.media) * 0.3;
      const fondo = punti0.reduce((s_, x) => s_ + x.v, 0) / Math.max(1, punti0.length), contrasto = v.media - fondo;
      const kz = Math.min(3, Math.ceil(rS / Math.max(0.5, t.spessore || 1)));
      let seme = null;
      for (let j = Math.max(0, t.i - kz); j <= Math.min(p1.frames.length - 1, t.i + kz); j++) {
        const imj = await A.immagineDi(p1, j); if (imj.cols !== im.cols || imj.rows !== im.rows) continue;
        const dz = Math.abs(j - t.i) * (t.spessore || 1);
        const mediaIn = (x, y) => { let s_ = 0; for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) s_ += imj.pix[(y + dy) * imj.cols + x + dx] * imj.slope + imj.inter; return s_ / 9; };
        for (let dy = -rp; dy <= rp; dy++) for (let dx = -rp; dx <= rp; dx++) {
          const x = punto.x + dx, y = punto.y + dy, d = Math.hypot(dx * im.spCol, dy * im.spRow, dz);
          if (d > rS || x < 2 || y < 2 || x >= im.cols - 2 || y >= im.rows - 2) continue;
          const m_ = mediaIn(x, y), scarto = Math.abs(m_ - v.media);
          const stessoContrasto = Math.abs(contrasto) > 2 * tol / 3 && Math.sign(m_ - fondo) === Math.sign(contrasto) && Math.abs(m_ - fondo) >= 0.4 * Math.abs(contrasto);
          if (scarto > tol && !stessoContrasto) continue;
          const pen = Math.min(scarto / tol, 2) + d / rS * 0.7;
          if (!seme || pen < seme.pen) seme = { x, y, j, pen };
        }
      }
      if (seme) { punto.idx = seme.j; }
      if (!seme) { A.V.traccia.punti.push({ ...punto, stato: 'non trovata' }); continue; }
      const r = await A.crescitaVolume(p1, seme.j, seme.x, seme.y);
      if (!r || r.errore) { A.V.traccia.punti.push({ ...punto, stato: 'non trovata' }); continue; }
      const nv = { sIdx: si, k: A.V.attivo, ...r, studio: st.id, data: st.data, idx: seme.j, x: seme.x, y: seme.y, _cv: new Map(), traccia: true };
      A.V.volumi.push(nv);
      const dubbio = best.ncc < 0.4 || r.sconfina || r.vol > v.vol * 15 || r.vol < v.vol / 15;
      aggiungiPuntoTraccia(nv, dubbio ? 'da verificare' : 'auto', best.ncc);
      A.disegnaVolumiLista(); disegnaTraccia(); await A.cedi();
    }
    A.T.misure++;
    A.disegnaVolumiLista(); disegnaTraccia(); A.sincronizzaDa(A.V.attivo); A.disegna();
  } catch (e) { console.error(e); alert('Segui nel tempo non riuscito: ' + e.message); }
  finally { box.hidden = true; if (offsetLettura) A.V.offset = offsetLettura; }
}
function aggiungiPuntoTraccia(v, stato, ncc) {
  const tr = A.V.traccia; if (!tr) return;
  const st = A.studioDi(A.V.serie[v.sIdx]);
  tr.punti = tr.punti.filter((x) => x.studio !== st.id);
  tr.punti.push({ studio: st.id, data: st.data, ore: st.ore, n: st.n, sIdx: v.sIdx, idx: v.idx, x: v.x, y: v.y, vol: v.vol, diam: v.diametro, media: v.media, stato, ncc, v });
  disegnaTraccia();
}
function disegnaTraccia() {
  const box = A.$('#traccia'); if (!box) return;
  const tr = A.V.traccia;
  if (!tr) { box.hidden = true; box.innerHTML = ''; return; }
  box.hidden = false;
  const tutti = [...tr.punti].sort((a, b) => a.n - b.n), misurati = tutti.filter((p) => p.vol != null);
  const T_ = A.tempiTraccia(misurati);
  // RECIST 1.1 su una sola lesione bersaglio: basale = primo esame misurato, nadir = minimo precedente
  const base = misurati[0];
  let nadir = base?.diam ?? null;
  for (const [i, p] of misurati.entries()) {
    if (i === 0) { p.recist = 'basale'; continue; }
    const dB = (p.diam - base.diam) / base.diam, dN = p.diam - nadir;
    p.recist = p.diam < 1 ? 'RC' : nadir > 0 && dN / nadir >= 0.2 && dN >= 5 ? 'PD' : dB <= -0.3 ? 'RP' : 'SD';
    p.varBase = dB * 100; p.varNadir = nadir ? dN / nadir * 100 : null;
    const prec = misurati[i - 1], gg = T_.noti ? (T_.t[i] - T_.t[i - 1]) * T_.giorniPer : null;
    p.vdt = gg ? A.vdtGiorni(prec.vol, p.vol, gg) : null;
    nadir = Math.min(nadir, p.diam);
  }
  const NOMI_R = { basale: 'basale', SD: 'malattia stabile (SD)', RP: 'risposta parziale (PR)', PD: 'progressione (PD)', RC: 'risposta completa (CR)' };
  // tempo di raddoppio complessivo (primo → ultimo esame misurato)
  let vdtTot = '';
  if (misurati.length >= 2 && T_.noti) {
    const a = misurati[0], b = misurati[misurati.length - 1], gg = (T_.t[T_.t.length - 1] - T_.t[0]) * T_.giorniPer, x = A.vdtGiorni(a.vol, b.vol, gg);
    vdtTot = x == null || Math.abs(x) > 3650 ? (gg > 0 ? 'volume stabile (variazione minima nel periodo)' : '') : x > 0 ? `tempo di raddoppio del volume ≈ <b>${Math.round(x)} giorni</b>${x > 400 ? ' (> 400: crescita lenta)' : x < 20 ? ' (< 20: tipico di processi infiammatori)' : ''}` : `volume dimezzato in ≈ <b>${Math.round(-x)} giorni</b>`;
  }
  const svg = graficoTraccia(misurati, T_);
  const fmt = (x, d = 0) => (x == null || !Number.isFinite(x) ? '—' : x.toFixed(d));
  const righe = tutti.map((p) => {
    const i = tr.punti.indexOf(p), et = A.esc(A.etichettaStudio(p.studio) || p.data || '');
    if (p.vol == null) return `<tr class="manca"><td>${et}</td><td colspan="5">${A.esc(p.stato)}</td><td>${p.sIdx != null ? `<button class="ghost tr-mano" data-i="${i}" title="Apri la serie nel punto previsto: clicca dentro la lesione con lo strumento Volume">misura a mano</button>` : ''}</td></tr>`;
    return `<tr${p.stato === 'da verificare' ? ' class="dubbio"' : ''}><td>${et}</td><td>${fmt(p.diam)} mm</td><td>${p.vol < 0.1 ? `${fmt(p.vol * 1000)} mm³` : `${fmt(p.vol, 2)} cm³`}</td><td>${p.recist === 'basale' ? '' : `${p.varBase >= 0 ? '+' : ''}${fmt(p.varBase)}%`}</td><td title="${A.esc(NOMI_R[p.recist] || '')}">${p.recist === 'RP' ? 'PR' : p.recist === 'RC' ? 'CR' : p.recist === 'basale' ? 'basale' : p.recist}</td><td>${p.vdt == null || Math.abs(p.vdt) > 3650 ? '' : p.vdt > 0 ? `${Math.round(p.vdt)} g` : `½ ${Math.round(-p.vdt)} g`}</td>`
      + `<td><button class="ghost tr-vai" data-i="${i}" title="Apri questa serie sulla lesione">vai</button>${p.stato === 'partenza' ? '' : `<button class="ghost tr-mano" data-i="${i}" title="Togli la misura automatica e misura a mano">rifai</button>`}${p.stato === 'da verificare' ? ' <span class="tr-avviso" title="Somiglianza bassa con l\'esame di partenza o regione che sconfina: controlla">⚠</span>' : ''}</td></tr>`;
  }).join('');
  const ultimo = misurati[misurati.length - 1];
  box.innerHTML = `<div class="tr-testa"><b>Lesione seguita nel tempo</b> <span class="muted small">${misurati.length}/${tutti.length} esami misurati · diametro massimo nel piano e volume semiautomatico</span><button class="ghost tr-chiudi" title="Chiudi">✕</button></div>`
    + `<div class="tr-corpo">${svg}<div><table class="tr-tab"><thead><tr><th>Esame</th><th>Diametro</th><th>Volume</th><th>vs basale</th><th>RECIST</th><th title="Tempo di raddoppio del volume rispetto all'esame precedente">TD</th><th></th></tr></thead><tbody>${righe}</tbody></table>`
    + `<p class="small">${ultimo && ultimo !== base ? `Ultimo controllo: <b>${A.esc(NOMI_R[ultimo.recist] || '')}</b> (RECIST 1.1 su una sola lesione bersaglio: PR = −30% dal basale, PD = +20% e almeno +5 mm dal nadir). ` : ''}${vdtTot.charAt(0).toUpperCase() + vdtTot.slice(1)}</p>`
    + `<p class="muted small">Misure automatiche da controllare: apri ogni esame con «vai». Il diametro è il più lungo nel piano delle immagini, non sempre coincide con quello misurato a mano.</p></div></div>`;
  box.querySelector('.tr-chiudi').onclick = () => { A.V.traccia = null; disegnaTraccia(); };
  box.querySelectorAll('.tr-vai').forEach((b) => { b.onclick = () => vaiPuntoTraccia(tr.punti[+b.dataset.i]); });
  box.querySelectorAll('.tr-mano').forEach((b) => { b.onclick = async () => {
    const p = tr.punti[+b.dataset.i];
    if (p.v) { const j = A.V.volumi.indexOf(p.v); if (j >= 0) A.V.volumi.splice(j, 1); }
    tr.punti[+b.dataset.i] = { studio: p.studio, data: p.data, ore: p.ore, n: p.n, sIdx: p.sIdx, idx: p.idx, stato: 'da misurare a mano' };
    tr.attesa = p.studio; A.disegnaVolumiLista(); disegnaTraccia();
    await vaiPuntoTraccia(p); A.scegliStrumento('volume');
    A.avvisoBreve('Clicca dentro la lesione: il volume entra nel grafico');
  }; });
}
async function vaiPuntoTraccia(p) {
  if (p?.sIdx == null) return;
  if (A.MPR.attivo) A.modo2D();
  await A.selezionaSerie(p.sIdx, A.V.attivo, { idx: p.idx });
  A.disegna();
}
function graficoTraccia(punti, T_) {
  const W = 340, H = 190, m = { l: 42, r: 46, t: 14, b: 34 };
  if (punti.length < 1) return '';
  const xs = T_.noti ? T_.t.map((t, i) => t + i * 1e-3) : punti.map((_, i) => i);
  // esami nello stesso mese: un po' distanziati per non sovrapporli
  for (let i = 1; i < xs.length; i++) if (xs[i] - xs[i - 1] < (xs[xs.length - 1] - xs[0] || 1) * 0.03) xs[i] = xs[i - 1] + (xs[xs.length - 1] - xs[0] || 1) * 0.03;
  const x0 = Math.min(...xs), x1 = Math.max(...xs), sx = (x) => m.l + (x1 > x0 ? (x - x0) / (x1 - x0) : 0.5) * (W - m.l - m.r);
  const dMax = Math.max(...punti.map((p) => p.diam)) * 1.15 || 1, vMax = Math.max(...punti.map((p) => p.vol)) * 1.15 || 1;
  const yd = (d) => H - m.b - d / dMax * (H - m.t - m.b), yv = (v) => H - m.b - v / vMax * (H - m.t - m.b);
  const linea = (f) => punti.map((p, i) => `${i ? 'L' : 'M'}${sx(xs[i]).toFixed(1)},${f(p).toFixed(1)}`).join('');
  const tacche = (max) => { const e = 10 ** Math.floor(Math.log10(max / 4)), passo = [1, 2, 5, 10].map((k) => k * e).find((k) => max / k <= 5); const out = []; for (let v = 0; v <= max; v += passo) out.push(v); return out; };
  let s = `<svg class="tr-graf" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="Diametro e volume nel tempo">`;
  for (const v of tacche(dMax)) s += `<line x1="${m.l}" x2="${W - m.r}" y1="${yd(v)}" y2="${yd(v)}" class="tr-griglia"/><text x="${m.l - 4}" y="${yd(v) + 3}" text-anchor="end" class="tr-d">${+v.toFixed(1)}</text>`;
  for (const v of tacche(vMax)) s += `<text x="${W - m.r + 4}" y="${yv(v) + 3}" class="tr-v">${+v.toPrecision(3)}</text>`;
  s += `<text x="${m.l - 4}" y="10" text-anchor="end" class="tr-d">mm</text><text x="${W - m.r + 4}" y="10" class="tr-v">cm³</text>`;
  s += `<path d="${linea((p) => yd(p.diam))}" class="tr-ld"/><path d="${linea((p) => yv(p.vol))}" class="tr-lv"/>`;
  punti.forEach((p, i) => {
    const x = sx(xs[i]);
    s += `<circle cx="${x}" cy="${yd(p.diam)}" r="3.5" class="tr-pd${p.recist === 'PD' ? ' pd' : ''}"><title>${A.esc(p.data || '')}: ${p.diam.toFixed(0)} mm</title></circle><rect x="${x - 3}" y="${yv(p.vol) - 3}" width="6" height="6" class="tr-pv"><title>${A.esc(p.data || '')}: ${p.vol.toFixed(2)} cm³</title></rect>`;
    s += `<text x="${x}" y="${H - m.b + 13 + (i % 2) * 11}" text-anchor="middle" class="tr-x">${A.esc((p.data || '').replace(/^(\w{3}) \d\d(\d\d)$/, '$1 $2') || `#${p.n}`)}</text>`;
  });
  s += `<text x="${m.l}" y="${H - 2}" class="tr-d">● diametro</text><text x="${m.l + 70}" y="${H - 2}" class="tr-v">■ volume</text></svg>`;
  return s;
}
// ---------------------------------------------------------------- radiomica didattica
// Caratteristiche di primo ordine (istogramma) e di tessitura (matrice di co-occorrenza dei livelli di grigio, GLCM)
// delle ROI ellittiche e dei volumi semiautomatici: due lesioni simili a occhio possono avere numeri diversi.
function caratteristiche(valori, griglie, tc) {
  const n = valori.length; if (n < 10) return null;
  const v = Float64Array.from(valori).sort();
  const q = (p) => v[Math.min(n - 1, Math.floor(p * n))];
  let s = 0; for (const x of v) s += x; const m = s / n;
  let s2 = 0, s3 = 0, s4 = 0; for (const x of v) { const d = x - m; s2 += d * d; s3 += d * d * d; s4 += d * d * d * d; }
  const sd = Math.sqrt(s2 / n), skew = sd ? s3 / n / sd ** 3 : 0, kurt = sd ? s4 / n / sd ** 4 - 3 : 0;
  // istogramma: in TC classi di 10 HU (confrontabili tra lesioni), altrimenti 32 classi tra il 1° e il 99° percentile
  const lo = tc ? Math.floor(q(0.005) / 10) * 10 : q(0.01), hi = tc ? Math.ceil(q(0.995) / 10) * 10 + 10 : q(0.99) + 1e-6;
  const larg = tc ? 10 : (hi - lo) / 32, nb = Math.max(1, Math.min(200, Math.round((hi - lo) / larg)));
  const isto = new Array(nb).fill(0); for (const x of v) isto[Math.max(0, Math.min(nb - 1, Math.floor((x - lo) / larg)))]++;
  let ent = 0, uni = 0; for (const c of isto) if (c) { const p = c / n; ent -= p * Math.log2(p); uni += p * p; }
  // GLCM: 32 livelli tra il 1° e il 99° percentile, 4 direzioni a distanza 1, simmetrica
  const L = 32, a = q(0.01), b = q(0.99), G = new Float64Array(L * L); let tot = 0;
  const liv = (x) => Math.max(0, Math.min(L - 1, Math.floor((x - a) / Math.max(1e-6, b - a) * L)));
  for (const g of griglie) {
    const { w, h, val } = g;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const i = y * w + x, vi = val[i]; if (Number.isNaN(vi)) continue;
      for (const [dx, dy] of [[1, 0], [0, 1], [1, 1], [1, -1]]) {
        const xx = x + dx, yy = y + dy; if (xx >= w || yy < 0 || yy >= h) continue;
        const vj = val[yy * w + xx]; if (Number.isNaN(vj)) continue;
        const p_ = liv(vi), r_ = liv(vj); G[p_ * L + r_]++; G[r_ * L + p_]++; tot += 2;
      }
    }
  }
  let con = 0, omo = 0, ene = 0, entG = 0, mu = 0, cor = null;
  if (tot) {
    for (let i = 0; i < L; i++) for (let j = 0; j < L; j++) { const p = G[i * L + j] / tot; if (!p) continue; con += (i - j) ** 2 * p; omo += p / (1 + (i - j) ** 2); ene += p * p; entG -= p * Math.log2(p); mu += i * p; }
    let vr = 0, cv = 0; for (let i = 0; i < L; i++) for (let j = 0; j < L; j++) { const p = G[i * L + j] / tot; if (p) { vr += (i - mu) ** 2 * p; cv += (i - mu) * (j - mu) * p; } }
    cor = vr ? cv / vr : null;
  }
  return { n, media: m, sd, min: v[0], max: v[n - 1], p10: q(0.1), p90: q(0.9), skew, kurt, ent, uni, isto, lo, larg, glcm: tot ? { con, omo, ene, ent: entG, cor } : null };
}
async function datiRadiomica() {
  const out = [];
  // ROI ellittiche (una per immagine)
  for (const [key, lista] of Object.entries(A.V.misure || {})) for (const m of key.split(':').length > 2 ? [] : lista) {
    if (m.tipo !== 'roi' || m.copia) continue;
    const [si, idx] = key.split(':').map(Number), p = await A.pannelloDi(si), img = await A.immagineDi(p, idx);
    const F = A.formaROI(m); if (F.x1 - F.x0 < 4 || F.y1 - F.y0 < 4) continue;
    const x0 = Math.max(0, Math.floor(F.x0)), x1 = Math.min(img.cols - 1, Math.ceil(F.x1)), y0 = Math.max(0, Math.floor(F.y0)), y1 = Math.min(img.rows - 1, Math.ceil(F.y1));
    const w = x1 - x0 + 1, h = y1 - y0 + 1, val = new Float32Array(w * h).fill(NaN), valori = [];
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { if (!F.dentro(x, y)) continue; const u = img.pix[y * img.cols + x] * img.slope + img.inter; val[(y - y0) * w + x - x0] = u; valori.push(u); }
    out.push({ nome: `ROI · ${A.studioDi(A.V.serie[si]).nome || ''} img ${idx + 1}`, tc: img.modalita === 'CT' && !img.suv, f: caratteristiche(valori, [{ w, h, val }], img.modalita === 'CT' && !img.suv) });
  }
  // volumi semiautomatici
  for (const v of A.V.volumi || []) {
    const p = await A.pannelloDi(v.sIdx), valori = [], griglie = [];
    let tc = true;
    for (const [j, lista] of v.maschere) {
      const img = await A.immagineDi(p, j); tc = img.modalita === 'CT' && !img.suv;
      let x0 = 1e9, y0 = 1e9, x1 = -1, y1 = -1; for (const i of lista) { const x = i % img.cols, y = (i / img.cols) | 0; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
      const w = x1 - x0 + 1, h = y1 - y0 + 1, val = new Float32Array(w * h).fill(NaN);
      for (const i of lista) { const x = i % img.cols, y = (i / img.cols) | 0, u = img.pix[i] * img.slope + img.inter; val[(y - y0) * w + x - x0] = u; valori.push(u); }
      griglie.push({ w, h, val });
    }
    out.push({ nome: `Volume ${v.vol.toFixed(2)} cm³ · ${v.data || A.studioDi(A.V.serie[v.sIdx]).nome || ''}`, tc, f: caratteristiche(valori, griglie, tc) });
  }
  return out.filter((x) => x.f);
}
let COLORI_RAD;   // valore in avvio()
async function mostraRadiomica() {
  if (A.bloccoEsame()) return;
  const box = A.$('#radiomica'); box.hidden = false; box.innerHTML = '<span class="muted small">Calcolo…</span>';
  const d = await datiRadiomica();
  if (!d.length) { box.innerHTML = '<b>Radiomica</b> <span class="muted small">Disegna una o più ROI ellittiche o misura un volume (cubo), poi premi di nuovo «Rad». Due lesioni a confronto: una ROI su ciascuna.</span> <button class="ghost rad-chiudi">✕</button>'; box.querySelector('.rad-chiudi').onclick = () => { box.hidden = true; }; return; }
  const u = d.every((x) => x.tc) ? ' HU' : '';
  const f2 = (x, k = 1) => (x == null || !Number.isFinite(x) ? '—' : x.toFixed(k).replace('.', ','));
  // istogrammi normalizzati sovrapposti
  const W = 360, H = 150, m = { l: 34, r: 8, t: 8, b: 22 };
  const xmin = Math.min(...d.map((x) => x.f.lo)), xmax = Math.max(...d.map((x) => x.f.lo + x.f.larg * x.f.isto.length));
  const ymax = Math.max(...d.map((x) => Math.max(...x.f.isto) / x.f.n));
  const sx = (v) => m.l + (v - xmin) / Math.max(1e-6, xmax - xmin) * (W - m.l - m.r), sy = (p) => H - m.b - p / ymax * (H - m.t - m.b);
  let svg = `<svg class="rad-graf" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="Istogrammi"><line x1="${m.l}" y1="${H - m.b}" x2="${W - m.r}" y2="${H - m.b}" class="tr-griglia"/>`;
  for (const t of [xmin, (xmin + xmax) / 2, xmax]) svg += `<text x="${sx(t)}" y="${H - 6}" text-anchor="middle" class="tr-x">${Math.round(t)}${u}</text>`;
  d.forEach((x, k) => { const pts = x.f.isto.map((c, i) => `${sx(x.f.lo + (i + 0.5) * x.f.larg).toFixed(1)},${sy(c / x.f.n).toFixed(1)}`).join(' '); svg += `<polyline points="${pts}" fill="none" stroke="${COLORI_RAD[k % 6]}" stroke-width="2"/>`; });
  svg += '</svg>';
  const righe = [
    ['Pixel/voxel', (f) => f.n], ['Media', (f) => f2(f.media) + u], ['Deviazione standard', (f) => f2(f.sd) + u], ['10° – 90° percentile', (f) => `${f2(f.p10, 0)} – ${f2(f.p90, 0)}${u}`],
    ['Asimmetria (skewness)', (f) => f2(f.skew, 2)], ['Curtosi (eccesso)', (f) => f2(f.kurt, 2)], ['Entropia dell\'istogramma (bit)', (f) => f2(f.ent, 2)], ['Uniformità', (f) => f2(f.uni, 3)],
    ['GLCM contrasto', (f) => f2(f.glcm?.con, 2)], ['GLCM omogeneità', (f) => f2(f.glcm?.omo, 3)], ['GLCM energia', (f) => f2(f.glcm?.ene, 4)], ['GLCM entropia (bit)', (f) => f2(f.glcm?.ent, 2)], ['GLCM correlazione', (f) => f2(f.glcm?.cor, 3)],
  ];
  box.innerHTML = `<div class="tr-testa"><b>Radiomica didattica</b> <span class="muted small">primo ordine e tessitura (GLCM, 32 livelli, 4 direzioni)</span><button class="ghost rad-chiudi" title="Chiudi">✕</button></div>
    <div class="tr-corpo">${svg}<div><table class="tr-tab"><thead><tr><th></th>${d.map((x, k) => `<th><span style="color:${COLORI_RAD[k % 6]}">■</span> ${A.esc(x.nome)}</th>`).join('')}</tr></thead><tbody>
    ${righe.map(([t, f]) => `<tr><td>${t}</td>${d.map((x) => `<td>${f(x.f)}</td>`).join('')}</tr>`).join('')}</tbody></table>
    <p class="muted small">Entropia alta e omogeneità bassa = lesione eterogenea (necrosi, emorragia, componenti diverse); skewness negativa = coda verso i valori bassi (per es. aree necrotiche o adipose). I valori dipendono da spessore, filtro di ricostruzione e mdc: si confrontano lesioni nella stessa serie. Strumento didattico, non diagnostico.</p></div></div>`;
  box.querySelector('.rad-chiudi').onclick = () => { box.hidden = true; };
  A.T.radiomica = (A.T.radiomica || 0) + 1;
}
// istruzioni che app.js eseguiva al caricamento (pulsanti e moduli di queste pagine): ora una volta, al primo uso
export function avvio() {
  OSSO_POLMONE = /\b(oss[oa]|bone|teca|polmon\w*|lung|parenchima)\b|\b[bhi]([5-9]\d)[fs]?\b/i;
  COLORI_RAD = ['#ff9a5a', '#4ea1ff', '#3ccf8e', '#e05ad1', '#f5d742', '#9b8cff'];
}
export { seguiNelTempo, aggiungiPuntoTraccia, disegnaTraccia, mostraRadiomica };
