// SPDX-License-Identifier: EUPL-1.2
// Barra in alto sempre dentro lo schermo (24/12/2026): invece di contare solo i pixel della finestra, misura se le voci ci stanno
// (nome, livello, lingua e ruolo cambiano la larghezza) e si compatta a gradini s1…s6, definiti in style.css.
const barra = document.querySelector('header.top'), GRADINI = 6;
let chiesto = false;
let attiva = '';
function mostraAttiva() {
  const n = barra.querySelector('#nav-principale'), a = n?.querySelector('a.on'); if (!a || n.hidden || attiva === a.dataset.nav) return;
  attiva = a.dataset.nav; n.scrollLeft += a.getBoundingClientRect().left - n.getBoundingClientRect().left - (n.clientWidth - a.offsetWidth) / 2;
}
function adatta() {
  chiesto = false;
  for (let i = 1; i <= GRADINI; i++) barra.classList.remove('s' + i);
  if (innerWidth <= 700) { mostraAttiva(); return; }   // sul telefono le voci scorrono di lato: quella aperta resta in vista
  for (let i = 1; i <= GRADINI && barra.scrollWidth > barra.clientWidth + 1; i++) barra.classList.add('s' + i);
}
const chiedi = () => { if (!chiesto) { chiesto = true; requestAnimationFrame(adatta); } };
if (barra) {
  new ResizeObserver(chiedi).observe(barra);
  // voci che compaiono, spariscono o cambiano testo; non le classi, che cambia questo modulo
  new MutationObserver(chiedi).observe(barra, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ['hidden', 'aria-current'] });
  document.fonts?.ready.then(chiedi); chiedi();
}
