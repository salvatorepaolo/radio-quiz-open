// SPDX-License-Identifier: EUPL-1.2
// «Radiografie in serie»: scelta delle immagini e punteggi, senza interfaccia (24/12/2026)
const mescola = (l, c) => { const a = [...l]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(c() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
// n immagini, prima quelle mai viste, poi le viste da più tempo
const pesca = (l, n, visti, c) => { const m = mescola(l, c), nuove = m.filter((x) => !visti.includes(x.f)), gia = m.filter((x) => visti.includes(x.f)).sort((a, b) => visti.indexOf(a.f) - visti.indexOf(b.f)); return [...nuove, ...gia].slice(0, n); };
// 20 radiografie; le fratture variano da 8 a 12, così non si possono contare
export function serieRapida(A, visti = [], c = Math.random) { const f = 8 + Math.floor(c() * 5); return mescola([...pesca(A.filter((x) => x.b.length), f, visti, c), ...pesca(A.filter((x) => !x.b.length), 20 - f, visti, c)], c); }
// 12 radiografie: l'IA sbaglia da 3 a 5 volte (fratture mancate e falsi allarmi); normali e fratture restano circa a metà
export function serieIA(B, visti = [], c = Math.random) {
  const fn = 1 + Math.floor(c() * 2), fp = 2 + Math.floor(c() * 2), f = 5 + Math.floor(c() * 3), p = (k, n) => pesca(B.filter((x) => x.k === k), n, visti, c);
  return mescola([...p('FN', fn), ...p('VP', f - fn), ...p('FP', fp), ...p('VN', 12 - f - fp)], c);
}
// punto giusto se cade in un riquadro, allargato del 4% del lato lungo (il dito non è un puntatore)
export function giudica(x, p) { if (!x.b.length) return p ? 'fp' : 'vn'; if (!p) return 'fn'; const m = 0.04 * Math.max(x.w, x.h), mx = m / x.w, my = m / x.h; return x.b.some((b) => p[0] >= b[0] - mx && p[0] <= b[2] + mx && p[1] >= b[1] - my && p[1] <= b[3] + my) ? 'vp' : 'altrove'; }
giudica.giusto = (g) => g === 'vp' || g === 'vn';
export function riassumi(d) { const n = (k) => d.filter((r) => r.g === k).length; return { n: d.length, f: d.filter((r) => r.x.b.length).length, vp: n('vp'), vn: n('vn'), fp: n('fp'), fn: n('fn'), altrove: n('altrove') }; }
export function riassumiIA(d) { const g = giudica.giusto, sb = d.filter((r) => r.x.k === 'FP' || r.x.k === 'FN'); return { n: d.length, prima: d.filter((r) => g(r.g0)).length, dopo: d.filter((r) => g(r.g)).length, aiuti: d.filter((r) => !g(r.g0) && g(r.g)).length, inganni: d.filter((r) => g(r.g0) && !g(r.g)).length, iaSbaglia: sb.length, resisti: sb.filter((r) => !(g(r.g0) && !g(r.g))).length }; }
// codici AO pediatrici della raccolta (Slongo e Audigé, AO PCCF) in parole
export function spiegaAO(c, en) {
  const m = /^(22|23)([ru]?)-([EMD])\/(\d)/.exec(c); if (!m) return /^72/.test(c) ? (en ? 'scaphoid fracture' : 'frattura dello scafoide') : (en ? 'fracture ' : 'frattura ') + c;
  const [, , o, s, t] = m, osso = en ? { r: 'radius', u: 'ulna', '': 'radius and ulna' }[o] : { r: 'radio', u: 'ulna', '': 'radio e ulna' }[o], dove = en ? { E: 'distal ', M: 'distal metaphysis of the ', D: 'shaft of the ' }[s] : null;
  const it = { r: 'del radio', u: "dell'ulna", '': 'di radio e ulna' }[o];
  if (s === 'E') { if (t === '7') return en ? `avulsion of the ${o === 'u' ? 'ulnar styloid' : 'distal epiphysis of the ' + osso}` : `avulsione ${o === 'u' ? 'dello stiloide ulnare' : "dell'epifisi distale " + it}`; const sh = { 1: 'I', 2: 'II', 3: 'III', 4: 'IV' }[t]; return en ? `${dove}${osso}, growth plate injury${sh ? ', Salter-Harris ' + sh : ''}` : `distacco epifisario distale ${it}${sh ? ', Salter-Harris ' + sh : ''}`; }
  if (s === 'M') return en ? `${{ 2: 'incomplete fracture (torus or greenstick)', 3: 'complete fracture' }[t] || 'fracture'} of the ${dove}${osso}` : `frattura ${{ 2: 'incompleta (a toro o a legno verde)', 3: 'completa' }[t] || ''} della metafisi distale ${it}`.replace('  ', ' ');
  return en ? `${{ 1: 'bowing', 2: 'greenstick fracture', 4: 'complete transverse fracture', 5: 'complete oblique or spiral fracture' }[t] || 'fracture'} of the ${dove}${osso}` : `${{ 1: 'incurvamento', 2: 'frattura a legno verde', 4: 'frattura completa trasversa', 5: 'frattura completa obliqua o spiroide' }[t] || 'frattura'} della diafisi ${it}`;
}
