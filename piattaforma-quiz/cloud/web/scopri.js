// 2/1/2027: primi casi di chi non ha un account: che cosa fa scoprire ciascuno (scheda della pagina di benvenuto), lo strumento da provare
// durante la lettura e quello da provare dopo la risposta (atlante, IA e vetrino prima della risposta la suggerirebbero). «senzaNoduli»:
// nell'embolia l'IA dei noduli cerchia le opacità periferiche come noduli 4B, una lettura sbagliata da non mostrare a chi arriva
export const SCOPRI = {
  'caso-tcia-048': { cosa: 'MPR e 3D', senzaNoduli: true, prima: 'Segui le arterie polmonari anche in coronale e sagittale.', dopo: ['btn-corpo', '🫁 Accendi l\'atlante del corpo', 'Polmoni, vasi e vertebre riconosciuti e colorati sulle tue immagini.', 'vasi'] },
  'caso-tcia-062': { cosa: 'MPR, 3D e atlante dell\'encefalo', prima: 'Guarda la lesione nei tre piani.', dopo: ['btn-atlante', '🧠 Accendi l\'atlante dell\'encefalo', 'Lobi, giri e territori arteriosi: in quale si trova la lesione?', 'lobi'] },
  'caso-tcia-094': { cosa: 'Fratture con IA', dopo: ['btn-fratture', '🦴 Confronta la tua lettura con l\'IA', 'La rete segnala le zone sospette: può sbagliare, decidi tu.'] },
  'caso-tcia-128': { cosa: 'Fasi affiancate e segmenti del fegato', prima: 'Guarda la stessa lesione nei tre piani.', dopo: ['btn-corpo', '🫁 Accendi l\'atlante del corpo', 'Organi e segmenti del fegato riconosciuti e colorati sulle tue immagini.', 'fegato'] },
  'caso-tcia-088': { cosa: 'Dalla TC al vetrino', dopo: ['btn-vetrino-esito', '🔬 Apri il vetrino', 'L\'istologia dello stesso paziente, da esplorare allo zoom.'] },
  'caso-tcia-167': { cosa: 'Un caso veloce, anche dal telefono' },
};
// riga del visualizzatore gratuito a fine caso
export const CLIENT_RIGA = '<a class="hv-client-riga scopri-client" href="/client/index.html" target="_blank" rel="noopener"><span class="hv-client-ico" aria-hidden="true">🖥</span><span><b>Visualizzatore DICOM gratuito</b> <span>Apri i tuoi esami, senza iscrizione: le immagini restano sul tuo computer.</span></span></a>';
const PANNELLI = { 'btn-corpo': '#crp-pannello', 'btn-atlante': '#atl-pannello' };
const chiudi = (A) => { for (const x of Object.values(PANNELLI)) { const p = A.$(x); if (p) p.hidden = true; } };
// riga nel pannello delle domande, mai sulle immagini né nella barra degli strumenti (sul telefono non c'è)
export function riga(A) {
  A.$('#q-scopri')?.remove(); chiudi(A);   // il pannello dell'atlante aperto nel caso di prima
  const s = SCOPRI[A.id], b = A.$('#modo-mpr'); if (!s?.prima || !b || b.hidden || A.telefono()) return;
  const p = document.createElement('p'); p.id = 'q-scopri'; p.className = 'q-scopri';
  p.innerHTML = `<button type="button" class="ghost">🧊 Prova MPR e 3D</button> <span class="small">${A.esc(s.prima)}</span>`;
  p.querySelector('button').onclick = () => b.click(); A.$('#q-domanda')?.before(p);
}
// dopo la risposta: il pulsante che accende lo strumento
export function dopo(A) {
  const d = SCOPRI[A.id]?.dopo, b = d && A.$('#' + d[0]);
  return b && !b.hidden ? `<div class="scopri-dopo"><button type="button" class="primary" data-scopri>${A.esc(d[1])}</button> <span>${A.esc(d[2])}</span></div>` : '';
}
export function lega(A, card) {
  const d = SCOPRI[A.id]?.dopo;
  card.querySelector('[data-scopri]')?.addEventListener('click', () => { if (A.telefono()) A.foglio(0); if (d[3]) A.modo(d[0], d[3]); chiudi(A); A.$('#' + d[0])?.click(); });
}
