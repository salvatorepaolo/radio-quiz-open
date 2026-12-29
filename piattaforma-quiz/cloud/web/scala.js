// Misure di base e scala vera dell'immagine (29/12/2026). Se il file non dice quanto è grande un pixel, i millimetri non si
// inventano: si scrivono i pixel. Nelle ecografie la scala viene dalle zone calibrate del file; dentro un tracciato (Doppler, M-mode)
// una distanza in millimetri non ha senso. In più: le lettere di lato sull'immagine, dalla geometria DICOM.
// usato anche nel processo di decodifica, dove la pagina non c'è: niente i18n.js
const inglese = () => globalThis.document?.documentElement?.lang === 'en';
/** spaziatura [riga, colonna] in mm e da dove viene: '' = non nota */
export function scalaDi({ ps, rivelatore, zone }) {
  const buona = (s) => s?.[0] > 0 && s[1] > 0;
  if (buona(ps)) return { sp: ps, cal: 'file' };
  if (buona(rivelatore)) return { sp: rivelatore, cal: 'riv' };
  const Z = (zone || []).filter((z) => z.formato === 1 && z.ux === 3 && z.uy === 3 && z.dx && z.dy).map((z) => [Math.abs(z.dy) * 10, Math.abs(z.dx) * 10]);
  if (Z.length && Z.every((s) => Math.abs(s[0] / Z[0][0] - 1) < 0.01 && Math.abs(s[1] / Z[0][1] - 1) < 0.01)) return { sp: Z[0], cal: 'eco' };
  return { sp: [1, 1], cal: '' };
}
/** i millimetri tra questi punti sono veri? */
export function calibrata(img, ...pt) {
  if (!img || img.cal === '') return false;
  return !img.zone || !pt.some((p) => p && img.zone.some((z) => z.formato !== 1 && p.x >= z.x0 && p.x <= z.x1 && p.y >= z.y0 && p.y <= z.y1));
}
export const lung = (img, a, b) => Math.hypot((b.x - a.x) * img.spCol, (b.y - a.y) * img.spRow);
const pixel = (img, mm) => Math.round(img.cal === '' ? mm : mm / Math.sqrt(img.spCol * img.spRow));
/** testo di una distanza: «40.0 mm», «40.0 mm sul rivelatore» (radiografia: la proiezione ingrandisce), oppure in pixel */
export const testoMm = (img, mm, ...pt) => (calibrata(img, ...pt) ? `${mm.toFixed(1)} mm${img.cal === 'riv' && img.modalita !== 'MG' ? (inglese() ? ' at the detector' : ' sul rivelatore') : ''}` : `${pixel(img, mm)} px (${inglese() ? 'scale unknown' : 'scala non nota'})`);
export const testoArea = (img, cm2, m, cifre = 2) => (calibrata(img, m?.a, m?.b) ? `${cm2.toFixed(cifre)} cm²` : `${Math.round(img.cal === '' ? cm2 * 100 : cm2 * 100 / (img.spCol * img.spRow))} px²`);
export const unitaMm = (img, m) => (calibrata(img, m.a, m.b) ? ['mm', 'millimeter'] : ['{pixels}', 'pixels']);
/** ultima distanza tracciata, da riportare nelle scale: solo se è in millimetri veri */
export const ultimaDi = (img, m) => (calibrata(img, m.a, m.b) ? lung(img, m.a, m.b) : null);

// ---- lettere di lato: R destra, L sinistra, A davanti, P dietro, S testa, I piedi (del paziente)
const NOMI = [['L', 'R'], ['P', 'A'], ['S', 'I']], OPP = { L: 'R', R: 'L', A: 'P', P: 'A', S: 'I', I: 'S', H: 'I', F: 'S' };
function versoNome(v) {
  const n = Math.hypot(...v) || 1;
  return v.map((x, k) => [Math.abs(x) / n, NOMI[k][x > 0 ? 0 : 1]]).filter(([q]) => q > 0.25).sort((a, b) => b[0] - a[0]).slice(0, 2).map(([, l]) => l).join('');
}
const opposto = (t) => [...t].map((l) => OPP[l] || l).join('');
/** [destra, sotto, sinistra, sopra] dello schermo, tenendo conto di rotazione e speculare; null se il file non lo dice */
export function lettere(img, rot = 0, fl = false) {
  let d, s;
  if (img?.iop?.length === 6 && img.iop.every(Number.isFinite)) { d = versoNome(img.iop.slice(0, 3)); s = versoNome(img.iop.slice(3)); }
  else if (/^[LRAPHF]+\\[LRAPHF]+$/.test(img?.verso || '')) [d, s] = img.verso.split('\\').map((t) => t.replace(/H/g, 'S').replace(/F/g, 'I').slice(0, 2));
  if (!d || !s) return null;
  const q = [d, s, opposto(d), opposto(s)];   // destra, sotto, sinistra, sopra
  if (fl) [q[0], q[2]] = [q[2], q[0]];
  for (let i = 0; i < (rot & 3); i++) q.unshift(q.pop());   // un quarto di giro orario: quello che era sopra va a destra
  return q;
}
export function disegnaLettere(ctx, testo, img, p, R) {
  if (!img || img.modalita === 'MG' || R.w < 170 || R.h < 150) return;
  const l = lettere(img, p.rot, p.fl); if (!l) return;
  ctx.save(); ctx.font = '600 14px ui-monospace, Menlo, monospace'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  // riquadro stretto: la lettera in alto sta sotto il nome della serie
  const cx = R.x + R.w / 2, cy = R.y + R.h / 2;
  [[R.x + R.w - 16, cy], [cx, R.y + R.h - 14], [R.x + 16, cy], [cx, R.y + (R.w < 520 ? 50 : 14)]].forEach(([x, y], i) => testo(l[i], x, y, '#ffe08a'));
  ctx.restore();
}

// ---- forma e valori di una ROI, angoli
// forma della ROI: ellisse (a, b = angoli del rettangolo) oppure poligono / mano libera (pts, in pixel dell'immagine).
// Restituisce il riquadro che la contiene, il test «pixel dentro» e l'area in pixel.
export function formaROI(m) {
  if (m.pts?.length >= 3) {
    const P = m.pts, xs = P.map((t) => t.x), ys = P.map((t) => t.y);
    let area = 0; for (let i = 0; i < P.length; i++) { const a = P[i], b = P[(i + 1) % P.length]; area += a.x * b.y - b.x * a.y; }
    const dentro = (x, y) => { let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const a = P[i], b = P[j];
      if ((a.y > y) !== (b.y > y) && x < (b.x - a.x) * (y - a.y) / (b.y - a.y) + a.x) c = !c; } return c; };
    return { x0: Math.min(...xs), x1: Math.max(...xs), y0: Math.min(...ys), y1: Math.max(...ys), dentro, areaPx: Math.abs(area) / 2, ok: Math.abs(area) / 2 >= 1 };
  }
  const cx = (m.a.x + m.b.x) / 2, cy = (m.a.y + m.b.y) / 2, rx = Math.abs(m.b.x - m.a.x) / 2, ry = Math.abs(m.b.y - m.a.y) / 2;
  return { x0: cx - rx, x1: cx + rx, y0: cy - ry, y1: cy + ry, dentro: (x, y) => ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 <= 1, areaPx: Math.PI * rx * ry, ok: rx >= 0.5 && ry >= 0.5, rx, ry };
}
export function statisticheROI(img, m) {
  const F = formaROI(m); if (!F.ok) return null;
  const cx = (F.x0 + F.x1) / 2, cy = (F.y0 + F.y1) / 2, rx = (F.x1 - F.x0) / 2, ry = (F.y1 - F.y0) / 2;
  let n = 0, s = 0, s2 = 0, mi = Infinity, ma = -Infinity, xm = 0, ym = 0;
  for (let y = Math.max(0, Math.floor(cy - ry)); y <= Math.min(img.rows - 1, Math.ceil(cy + ry)); y++) {
    for (let x = Math.max(0, Math.floor(cx - rx)); x <= Math.min(img.cols - 1, Math.ceil(cx + rx)); x++) {
      if (!F.dentro(x, y)) continue;
      const hu = img.pix[y * img.cols + x] * img.slope + img.inter;
      n++; s += hu; s2 += hu * hu; if (hu < mi) mi = hu; if (hu > ma) { ma = hu; xm = x; ym = y; }
    }
  }
  if (!n) return null;
  const media = s / n;
  // PET: SUVpeak = media in un cerchio di 1 cm² (raggio 5,6 mm) centrato sul massimo, nello strato
  let picco = null;
  if (img.suv) {
    const r = 5.64; let sp = 0, np = 0;
    for (let y = Math.max(0, Math.floor(ym - r / img.spRow)); y <= Math.min(img.rows - 1, Math.ceil(ym + r / img.spRow)); y++)
      for (let x = Math.max(0, Math.floor(xm - r / img.spCol)); x <= Math.min(img.cols - 1, Math.ceil(xm + r / img.spCol)); x++)
        if (((x - xm) * img.spCol) ** 2 + ((y - ym) * img.spRow) ** 2 <= r * r) { sp += img.pix[y * img.cols + x] * img.slope + img.inter; np++; }
    if (np) picco = sp / np;
  }
  return { n, media, ds: Math.sqrt(Math.max(0, s2 / n - media * media)), min: mi, max: ma, picco,
    area: F.areaPx * img.spCol * img.spRow / 100 };   // cm²
}
export function angoloDi(img, m) {
  const v1 = [(m.a.x - m.b.x) * img.spCol, (m.a.y - m.b.y) * img.spRow], v2 = [(m.c.x - m.b.x) * img.spCol, (m.c.y - m.b.y) * img.spRow];
  const c = (v1[0] * v2[0] + v1[1] * v2[1]) / (Math.hypot(...v1) * Math.hypot(...v2) || 1);
  return Math.acos(Math.max(-1, Math.min(1, c))) * 180 / Math.PI;
}
