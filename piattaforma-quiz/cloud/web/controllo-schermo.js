// Controllo dello schermo (29/12/2026): prova a occhio, non una calibrazione DICOM GSDF.
// Un quadratino poco più chiaro o più scuro del fondo compare in uno dei quattro angoli e va trovato: così si misura ciò che si
// vede davvero, non ciò che si crede di vedere. Tre fondi (nero, grigio, bianco) e due differenze: 13 livelli su 255 (5%, come
// i quadratini 0/5% e 95/100% dei disegni SMPTE e TG18-QC) e 8 livelli (3%, scelta didattica di radio-quiz).
// Riferimenti: Samei 2005 (AAPM TG18), Bevins 2020 (AAPM 270), Liukkonen 2016. In riferimenti.html#schermo.
// Modulo caricato solo quando serve; niente viene salvato né inviato.
export const PROVE = [
  { fondo: 0, segno: 13 }, { fondo: 128, segno: 141 }, { fondo: 255, segno: 242 },
  { fondo: 0, segno: 8 }, { fondo: 128, segno: 136 }, { fondo: 255, segno: 247 }];
export const sottile = (p) => Math.abs(p.segno - p.fondo) < 13;
export const zona = (p) => (p.fondo < 64 ? 'scuri' : p.fondo > 191 ? 'chiari' : 'medi');
/** risposte: [{ prova, giusta }] → { livello: 'ok' | 'sottili' | 'grossi', zone: zone in cui qualcosa è sfuggito } */
export function valuta(risposte) {
  const male = risposte.filter((r) => !r.giusta), zone = ['scuri', 'medi', 'chiari'].filter((z) => male.some((r) => zona(r.prova) === z));
  return { livello: male.some((r) => !sottile(r.prova)) ? 'grossi' : male.length ? 'sottili' : 'ok', zone };
}
export function mescola(v, caso = Math.random) {
  const a = [...v]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(caso() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a;
}
const ANGOLI = ['in alto a sinistra', 'in alto a destra', 'in basso a sinistra', 'in basso a destra'];
const grigio = (v) => `rgb(${v},${v},${v})`;
function disegnaScala(cv) {   // 18 gradini di grigio dal nero al bianco
  const c = cv.getContext('2d'), n = 18, l = cv.width / n;
  for (let i = 0; i < n; i++) { c.fillStyle = grigio(Math.round((i * 255) / (n - 1))); c.fillRect(Math.round(i * l), 0, Math.ceil(l), cv.height); }
}
function disegnaProva(cv, p, angolo) {
  const c = cv.getContext('2d'), L = cv.width, q = L / 2, s = Math.round(L * 0.12);
  c.fillStyle = grigio(p.fondo); c.fillRect(0, 0, L, L);
  c.fillStyle = grigio(p.segno); c.fillRect(Math.round((angolo % 2) * q + (q - s) / 2), Math.round((angolo >> 1) * q + (q - s) / 2), s, s);
}
const ESITI = {
  ok: ['Bene: hai trovato tutti i quadratini', 'Con questo schermo e questa luce le differenze di grigio provate si vedono.'],
  sottili: ['Quasi: ti sfuggono le differenze più sottili', 'Reperti poco contrastati, come un piccolo pneumotorace o una lieve opacità, potrebbero sfuggirti.'],
  grossi: ['Attenzione: ti sfuggono anche differenze evidenti', 'Con questo schermo e questa luce puoi perdere reperti. Prima di leggere i casi sistema la luce o lo schermo e rifai la prova.'] };
const ZONE = { scuri: 'Difficoltà nelle zone scure', medi: 'Difficoltà nei grigi intermedi', chiari: 'Difficoltà nelle zone chiare' };
export function apri() {
  document.getElementById('dlg-schermo')?.remove();
  const d = document.createElement('dialog'); d.id = 'dlg-schermo'; d.className = 'dlg-schermo'; d.setAttribute('aria-labelledby', 'cs-tit');
  document.body.append(d);
  d.addEventListener('keydown', (e) => e.stopPropagation());   // i tasti rapidi del visualizzatore restano fermi
  d.addEventListener('close', () => d.remove());
  let coda = [], fatte = [], angolo = 0;
  const testa = '<button type="button" class="cs-chiudi" aria-label="Chiudi">×</button><h3 id="cs-tit">Controllo dello schermo</h3>';
  const lega = () => { d.querySelector('.cs-chiudi').onclick = () => d.close(); };
  function inizio() {
    d.innerHTML = `${testa}<p>In questa scala devi distinguere ogni gradino, dal nero al bianco.</p>
      <canvas class="cs-scala" width="720" height="60" role="img" aria-label="Scala di 18 grigi"></canvas>
      <p>Poi cerca un quadratino appena visibile, per sei volte. Bastano 30 secondi.</p>
      <ul><li>Abbassa la luce della stanza ed evita riflessi sullo schermo.</li><li>Alza la luminosità e spegni luce notturna, risparmio energetico e filtri di colore.</li><li>Guarda lo schermo di fronte, non di lato.</li></ul>
      <button type="button" class="primary cs-via">Inizia la prova</button>
      <p class="cs-nota">È un controllo a occhio, non una calibrazione DICOM. Non rende lo schermo adatto alla diagnosi. Niente viene salvato o inviato.</p>
      <p class="cs-nota"><a href="/riferimenti.html#schermo" target="_blank" rel="noopener">📚 Metodo e riferimenti</a></p>`;
    disegnaScala(d.querySelector('.cs-scala')); lega();
    d.querySelector('.cs-via').onclick = () => { coda = mescola(PROVE); fatte = []; prossima(); };
  }
  function prossima() {
    const p = coda[fatte.length]; if (!p) { fine(); return; }
    angolo = Math.floor(Math.random() * 4);
    d.innerHTML = `${testa}<p class="cs-conta"><span>Dove vedi il quadratino?</span> <b>${fatte.length + 1} / ${coda.length}</b></p>
      <div class="cs-campo"><canvas width="480" height="480" aria-hidden="true"></canvas>${ANGOLI.map((a, i) => `<button type="button" data-angolo="${i}" aria-label="${a}"></button>`).join('')}</div>
      <button type="button" class="cs-no">Non lo vedo</button><p class="cs-nota">Non tirare a indovinare: falserebbe il risultato.</p>`;
    disegnaProva(d.querySelector('canvas'), p, angolo); lega();
    const rispondi = (giusta) => { fatte.push({ prova: p, giusta }); prossima(); };
    d.querySelectorAll('[data-angolo]').forEach((b) => { b.onclick = () => rispondi(+b.dataset.angolo === angolo); });
    d.querySelector('.cs-no').onclick = () => rispondi(false);
    d.querySelector('.cs-no').focus({ preventScroll: true });
  }
  function fine() {
    const r = valuta(fatte), [tit, testo] = ESITI[r.livello];
    d.innerHTML = `${testa}<div role="status"><p class="cs-esito cs-${r.livello}">${tit}</p><p>${testo}</p>${r.zone.length ? `<ul>${r.zone.map((z) => `<li>${ZONE[z]}</li>`).join('')}</ul>` : ''}</div>
      ${r.livello === 'ok' ? '' : '<p>Prova così: meno luce nella stanza, più luminosità, schermo pulito e visto di fronte. Poi ripeti.</p>'}
      <div class="riga"><button type="button" class="primary cs-via">Ripeti la prova</button><button type="button" class="cs-fine">Chiudi</button></div>
      <p class="cs-nota">È un controllo a occhio, non una calibrazione DICOM. Non rende lo schermo adatto alla diagnosi. Niente viene salvato o inviato.</p>`;
    lega(); d.querySelector('.cs-via').onclick = inizio; d.querySelector('.cs-fine').onclick = () => d.close();
  }
  inizio(); d.showModal();
}
