// Sede delle zone segnalate da fratture-ia.js e frase per il referto (2/1/2027).
// La rete delle fratture restituisce solo riquadri, non il nome dell'osso. Il distretto e il lato si leggono dall'esame
// (parte del corpo, descrizione, lato); l'osso lo sceglie chi legge da un elenco. Nel polso una seconda rete piccola
// propone radio o ulna distale, solo quando è sicura (fratture-ia.js, proponiSede). Senza un osso scelto la frase dice
// «sede da precisare»: una sede sbagliata nel referto è peggio di una da completare.
// [chiave, distretto it, distretto en, regola sul testo dell'esame, ossa: [nome it, «del/della…», genere, nome en, pari (senza lato)]]
const o = (it, di, g, en, mediano = false) => ({ it, di, g, en, mediano });
export const DISTRETTI = [
  ['polso', 'polso', 'wrist', /pols[oi]\b|wrist|\bwri\b|handgelenk|radio.?carp/i, [
    o('radio distale', 'del', 'm', 'distal radius'), o('ulna distale', 'dell\'', 'f', 'distal ulna'), o('stiloide radiale', 'della', 'f', 'radial styloid'), o('stiloide ulnare', 'della', 'f', 'ulnar styloid'),
    o('scafoide', 'dello', 'm', 'scaphoid'), o('semilunare', 'del', 'm', 'lunate'), o('piramidale', 'del', 'm', 'triquetrum'), o('uncinato', 'dell\'', 'm', 'hamate'), o('base del I metacarpo', 'della', 'f', 'base of the first metacarpal'), o('base dei metacarpi dal II al V', 'della', 'f', 'base of the second to fifth metacarpals')]],
  ['mano', 'mano', 'hand', /\bman[oi]\b|\bhands?\b|\bdit[oa]\b(?! del? pied)|finger|thumb|pollice|metacarp/i, [
    ...['I', 'II', 'III', 'IV', 'V'].map((n, i) => o(`${n} metacarpo`, 'del', 'm', `${['first', 'second', 'third', 'fourth', 'fifth'][i]} metacarpal`)),
    o('falange prossimale', 'della', 'f', 'proximal phalanx'), o('falange intermedia', 'della', 'f', 'middle phalanx'), o('falange distale', 'della', 'f', 'distal phalanx'), o('scafoide', 'dello', 'm', 'scaphoid'), o('radio distale', 'del', 'm', 'distal radius'), o('ulna distale', 'dell\'', 'f', 'distal ulna')]],
  ['avambraccio', 'avambraccio', 'forearm', /avambracci|forearm/i, [
    o('diafisi radiale', 'della', 'f', 'radial shaft'), o('diafisi ulnare', 'della', 'f', 'ulnar shaft'), o('radio distale', 'del', 'm', 'distal radius'), o('ulna distale', 'dell\'', 'f', 'distal ulna'), o('capitello radiale', 'del', 'm', 'radial head'), o('olecrano', 'dell\'', 'm', 'olecranon')]],
  ['gomito', 'gomito', 'elbow', /gomit|elbow/i, [
    o('capitello radiale', 'del', 'm', 'radial head'), o('collo radiale', 'del', 'm', 'radial neck'), o('olecrano', 'dell\'', 'm', 'olecranon'), o('coronoide ulnare', 'della', 'f', 'coronoid process'), o('omero distale', 'dell\'', 'm', 'distal humerus'), o('epicondilo mediale', 'dell\'', 'm', 'medial epicondyle'), o('epicondilo laterale', 'dell\'', 'm', 'lateral epicondyle')]],
  ['spalla', 'spalla e braccio', 'shoulder and arm', /spall|shoulder|clavic|scapol|scapula|\bomer|humer|\bbraccio/i, [
    o('omero prossimale', 'dell\'', 'm', 'proximal humerus'), o('trochite omerale', 'del', 'm', 'greater tuberosity'), o('diafisi omerale', 'della', 'f', 'humeral shaft'), o('clavicola', 'della', 'f', 'clavicle'), o('scapola', 'della', 'f', 'scapula'), o('glena', 'della', 'f', 'glenoid'), o('acromion', 'dell\'', 'm', 'acromion')]],
  ['anca', 'anca e bacino', 'hip and pelvis', /\banc[ah]|\bhips?\b|bacin|pelvi/i, [
    o('collo femorale', 'del', 'm', 'femoral neck'), o('testa femorale', 'della', 'f', 'femoral head'), o('regione trocanterica del femore', 'della', 'f', 'trochanteric region of the femur'), o('regione sottotrocanterica del femore', 'della', 'f', 'subtrochanteric region of the femur'), o('branca ileo-pubica', 'della', 'f', 'superior pubic ramus'), o('branca ischio-pubica', 'della', 'f', 'inferior pubic ramus'), o('acetabolo', 'dell\'', 'm', 'acetabulum'), o('ala iliaca', 'dell\'', 'f', 'iliac wing'), o('sacro', 'del', 'm', 'sacrum', true)]],
  ['ginocchio', 'femore e ginocchio', 'femur and knee', /ginocch|knee|femor|femur|cosci|thigh|rotul|patell/i, [
    o('diafisi femorale', 'della', 'f', 'femoral shaft'), o('femore distale', 'del', 'm', 'distal femur'), o('rotula', 'della', 'f', 'patella'), o('piatto tibiale mediale', 'del', 'm', 'medial tibial plateau'), o('piatto tibiale laterale', 'del', 'm', 'lateral tibial plateau'), o('spina tibiale', 'della', 'f', 'tibial spine'), o('perone prossimale', 'del', 'm', 'proximal fibula')]],
  ['caviglia', 'gamba e caviglia', 'leg and ankle', /cavigl|ankle|gamb|\bleg\b|tibi|peron|fibul|malleol/i, [
    o('malleolo laterale', 'del', 'm', 'lateral malleolus'), o('malleolo mediale', 'del', 'm', 'medial malleolus'), o('malleolo posteriore', 'del', 'm', 'posterior malleolus'), o('tibia distale', 'della', 'f', 'distal tibia'), o('diafisi tibiale', 'della', 'f', 'tibial shaft'), o('diafisi peroneale', 'della', 'f', 'fibular shaft'), o('astragalo', 'dell\'', 'm', 'talus')]],
  ['piede', 'piede', 'foot', /pied|\bfoot\b|\bfeet\b|calcagn|calcane|metatars|\btoes?\b|alluc/i, [
    ...['I', 'II', 'III', 'IV', 'V'].map((n, i) => o(`${n} metatarso`, 'del', 'm', `${['first', 'second', 'third', 'fourth', 'fifth'][i]} metatarsal`)),
    o('calcagno', 'del', 'm', 'calcaneus'), o('astragalo', 'dell\'', 'm', 'talus'), o('navicolare', 'del', 'm', 'navicular'), o('cuboide', 'del', 'm', 'cuboid'), o('falange prossimale', 'della', 'f', 'proximal phalanx'), o('falange distale', 'della', 'f', 'distal phalanx')]],
].map(([k, it, en, re, ossa]) => ({ k, it, en, re, ossa }));
export const distretto = (k) => DISTRETTI.find((d) => d.k === k) || null;
export const osso = (k, nome) => distretto(k)?.ossa.find((x) => x.it === nome) || null;
// distretto dal testo dell'esame: prima le descrizioni, poi la parte del corpo (spesso generica: HAND anche per il polso);
// se un testo ne nomina più d'uno non si sceglie
export function distrettoDaEsame(e) {
  for (const t of [e?.serie, e?.studio, e?.parte]) {
    const s = String(t || '').replace(/[_^]+/g, ' ').trim(); if (!s) continue;
    const d = DISTRETTI.filter((x) => x.re.test(s)); if (d.length === 1) return d[0].k;
  }
  return '';
}
// lato: prima il campo apposito (R, L), poi le parole della descrizione; se compaiono tutti e due non si sceglie
export function latoDaEsame(e) {
  const c = String(e?.lato || '').trim().toUpperCase(); if (c === 'R' || c === 'L') return c === 'R' ? 'dx' : 'sx';
  for (const t of [e?.serie, e?.studio]) {
    const s = String(t || '').replace(/[_^]+/g, ' ');
    const r = /\b(dx|dxt|ds|destr[oa]|right|rt)\b/i.test(s), l = /\b(sx|sin|sinistr[oa]|left|lt)\b/i.test(s);
    if (r !== l) return r ? 'dx' : 'sx'; if (r && l) return '';
  }
  return '';
}
const LATO_IT = { dx: { m: 'destro', f: 'destra' }, sx: { m: 'sinistro', f: 'sinistra' } }, LATO_EN = { dx: 'right', sx: 'left' };
const unisci = (di, n) => (di.endsWith('\'') ? di + n : `${di} ${n}`);
/** una sede in parole, per l'elenco e la frase: «del radio distale destro», «of the right distal radius»; '' se l'osso manca */
export function sedeInParole(z, { distr = '', lato = '', en = false } = {}) {
  const x = z.osso && osso(distr, z.osso); if (!x) return '';
  const l = x.mediano ? '' : lato;
  if (en) return `of the ${l ? LATO_EN[l] + ' ' : ''}${x.en}`;
  return unisci(x.di, x.it) + (l ? ' ' + LATO_IT[l][x.g] : '');
}
/** frase per il referto dalle zone scelte: [{ osso, nel, manuale (aggiunta da chi legge), corretta (spostata o con l'osso cambiato) }].
 *  '' se non c'è nessuna zona scelta. L'IA si cita solo se almeno una zona scelta viene da lei. */
export function frasePerReferto(zone, { distr = '', lato = '', en = false } = {}) {
  const scelte = zone.filter((z) => z.nel); if (!scelte.length) return '';
  const nomi = [], ia = scelte.some((z) => !z.manuale), mano = scelte.some((z) => z.manuale || z.corretta); let senza = 0;
  for (const z of scelte) { const s = sedeInParole(z, { distr, lato, en }); if (!s) senza++; else if (!nomi.includes(s)) nomi.push(s); }
  const d = distretto(distr), elenco = (v, e) => (v.length < 2 ? v.join('') : v.slice(0, -1).join(', ') + e + v[v.length - 1]), r = [];
  if (en) {
    if (nomi.length) r.push(`Possible fracture ${elenco(nomi, ' and ')}.`);
    if (senza) r.push(`${senza === 1 ? (nomi.length ? 'Another possible fracture' : 'Possible fracture') : `${senza} ${nomi.length ? 'other ' : ''}possible fractures`}${d ? `, ${lato ? LATO_EN[lato] + ' ' : ''}${d.en} radiograph` : ''}, site to be specified: […].`);
    r.push(ia ? `Finding flagged by automatic AI analysis${mano ? ' and revised by the reader' : ''}, to be confirmed on the images and with the clinical picture.` : 'To be confirmed on the images and with the clinical picture.');
    return r.join(' ');
  }
  if (nomi.length) r.push(`Possibile frattura ${elenco(nomi, ' e ')}.`);
  if (senza) r.push(`${senza === 1 ? (nomi.length ? 'Altra possibile frattura' : 'Possibile frattura') : `${senza} ${nomi.length ? 'altre ' : ''}possibili fratture`}${d ? ` nella radiografia (${d.it}${lato ? ', lato ' + LATO_IT[lato].m : ''})` : ''}, sede da precisare: […].`);
  r.push(ia ? `Reperto segnalato dall'analisi automatica con IA${mano ? ' e rivisto da chi legge' : ''}, da confermare sulle immagini e con la clinica.` : 'Da confermare sulle immagini e con la clinica.');
  return r.join(' ');
}
