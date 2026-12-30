// tsrm-gioco.js (30/12/2026): «Imprevisti! TSRM», la sezione di gioco dei tecnici di radiologia (#/giochi/tsrm). Stesso motore di
// «Imprevisti!» (imprevisti-gioco.js), con i suoi ambienti e i suoi imprevisti (tsrm-dati.js): qui chi decide è il TSRM.
import { apriGioco } from './imprevisti-gioco.js';
import { RIF } from './imprevisti.js';
import { TSRM, RIF_TSRM } from './tsrm-dati.js';
export const GIOCO_TSRM = {
  rotta: 'tsrm', record: 'rq-tsrm', visti: 'rq-tsrm-visti', ricorda: 34, libero: true, ripassa: true, gruppo: ['tsrm', 'chirurgo', 'genitore'],
  scenari: {
    rx: { ico: '🩻', it: 'Radiologia tradizionale', en: 'General radiography', dit: 'Lati scambiati, bambini che scappano, collari, compressioni e trecce misteriose.', den: 'Swapped sides, runaway children, collars, compression and mysterious braids.' },
    tc: { ico: '🌀', it: 'TC', en: 'CT', dit: 'Contrasto, aghi troppo piccoli, protocolli sbagliati e pazienti fuori centro.', den: 'Contrast, cannulas too small, wrong protocols and patients off centre.' },
    rm: { ico: '🧲', it: 'Risonanza magnetica', en: 'MRI', dit: 'Il magnete è sempre acceso: cerotti, schegge, campanelli e nebbia bianca.', den: 'The magnet is always on: patches, splinters, alarms and white fog.' },
    sala: { ico: '🛏️', it: 'Sala operatoria e letto', en: 'Theatre and bedside', dit: 'Chirurghi di fretta, scopia, isolamenti, ventilatori e neonati.', den: 'Surgeons in a hurry, fluoroscopy, isolation rooms, ventilators and newborns.' },
    jolly: { ico: '🃏', it: 'Jolly', en: 'Floater', dit: 'Oggi copri tu i buchi: ti può capitare di tutto, ovunque.', den: 'Today you fill the gaps: anything can happen, anywhere.' },
  },
  lista: (s) => TSRM.filter((x) => s === 'jolly' || x.solo.includes(s)),
  rif: (x) => [].concat(x.rif).map((r) => RIF_TSRM[r] || RIF[r]),
  titolo: ['Imprevisti! TSRM', 'Unexpected! Radiographers'],
  sotto: ['Oggi il tecnico di radiologia sei tu. Otto imprevisti, 45 secondi l\'uno: conta la scelta giusta, e un po\' anche la velocità.', 'Today you are the radiographer. Eight unexpected events, 45 seconds each: the right choice counts, and speed a little too.'],
  nome: ['Imprevisti! TSRM', 'Unexpected! Radiographers'],
  avviso: ['Alla fine puoi mandare la sfida a un collega: giocherà gli stessi imprevisti. Esercizio didattico: testi preparati con l\'intelligenza artificiale, non ancora verificati da un TSRM o da un medico. Valgono sempre le procedure della tua azienda.', 'At the end you can challenge a colleague, who will play the same events. Teaching exercise: texts prepared with artificial intelligence, not yet verified by a radiographer or a physician. Your own hospital\'s procedures always apply.'],
};
export const apri = (box, id, x) => apriGioco(box, id, x, GIOCO_TSRM);
