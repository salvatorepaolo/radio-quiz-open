// Allenamento (25/12/2026): fascia colorata in cima a ogni percorso, con un'icona per tema e, dove c'è, un'immagine vera della
// metodica (img/galleria, archivi pubblici con licenza aperta). Solo aspetto: testi e pulsanti restano quelli di app.js.
const T = { base: ['🧩', 'tc', 205], 'rx-primo-anno': ['🩻', 'rx', 200], torace: ['🫁', 'tc', 195], urgenze: ['🚑', '', 8], mammella: ['🎗️', 'mammo', 325], addome: ['🩺', 'eco', 28], pelvi: ['🧍', '', 275], oncologia: ['🔬', 'pet', 255], cervice: ['🌸', '', 335], simulati: ['🧪', '', 160],
  msk: ['🦵', '', 38], neuro: ['🧠', 'rm', 240], microscopio: ['🔬', '', 320], cuore: ['🫀', '', 350], ostetricia: ['🤰', '', 310], normale: ['⚖️', 'rx', 180], visualizzatore: ['🖥️', '', 215], 'ia-critica': ['🤖', '', 265], acquisizioni: ['🔁', '', 45], mancati: ['👀', '', 20],
  'st-leggere': ['👁️', 'rx', 170], 'st-esame': ['🎓', '', 225], 'st-ssm': ['🏛️', '', 250], 'st-torace': ['🫁', 'rx', 200], 'st-urgenze': ['🚨', '', 5], 'st-eco': ['📡', 'eco', 190], 'st-ossa': ['🦴', '', 40],
  'cl-rx-torace': ['🩻', 'rx', 205], 'cl-encefalo': ['🧠', 'rm', 245], 'cl-fratture': ['🩹', '', 30], 'cl-pediatria': ['🧒', '', 145], 'cl-addome': ['🚑', '', 15], 'tsrm-errori': ['🔁', '', 50], 'tsrm-protocolli': ['📋', 'tc', 185], 'tsrm-qualita': ['⚙️', '', 210] };
const SPECIALI = [['su-misura', '🎯', 155], ['ripasso', '🔁', 35], ['cerca-errore', '🔍', 220], ['protocollo-card', '🧾', 190], ['reazione-card', '💉', 355], ['compito', '📌', 285]];
export const tema = (id) => T[id] || ['🧭', '', 165];
export function abbellisci(box) {
  box.querySelectorAll('.percorso').forEach((c) => {
    if (c.querySelector('.p-fascia')) return;
    const s = SPECIALI.find(([k]) => c.classList.contains(k)), [ic, img, h] = s ? [s[1], '', s[2]] : tema(c.dataset.id);
    const f = Object.assign(document.createElement('div'), { className: 'p-fascia' }); f.setAttribute('aria-hidden', 'true'); f.style.setProperty('--h', h);
    f.innerHTML = `<span>${ic}</span>${img ? `<img src="img/galleria/${img}.webp" alt="" loading="lazy" decoding="async" width="480" height="480">` : ''}`; c.prepend(f);
  });
}
