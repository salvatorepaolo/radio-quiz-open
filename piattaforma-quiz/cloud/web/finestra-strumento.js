// Finestra grande per gli strumenti che si usano cliccando sull'immagine: calcio coronarico, funzione del VS, costole (2/1/2027).
// Immagine a sinistra e strumento a destra, a tutto schermo: il pannello non copre più l'immagine. L'immagine resta quella del
// visualizzatore (clic, scorrimento, finestra, serie), quindi non c'è niente da riaprire. «Riduci» torna al pannello piccolo.
// Sotto i 1101 px resta il pannello di sempre.
const LARGHI = matchMedia('(min-width:1101px)'), IDS = ['calcio-pannello', 'ftc-pannello', 'clin-pannello'];
const STILE = `@media (min-width:1101px){
body.con-finestra{overflow:hidden}
body.con-finestra #vista-caso{position:fixed;inset:0;z-index:54;height:100vh;height:100dvh;margin:0;padding:0;background:var(--bg);grid-template-columns:minmax(0,1fr) var(--fin-str)!important;grid-template-areas:"viewer quiz" "serie quiz"!important}
body.con-finestra #vista-caso>.quiz,body.con-finestra #vista-caso .btn-pannello,body.con-finestra #gcar.gc-invito,body.con-finestra #ws-fasi{display:none!important}
body.con-finestra .avviso-breve{left:calc((100vw - var(--fin-str))/2);max-width:calc(90vw - var(--fin-str))}
body.con-finestra .eco-pannello.fin-grande{left:auto!important;right:0!important;top:0!important;bottom:0!important;width:var(--fin-str);min-width:0;max-width:none;max-height:none;box-sizing:border-box;border:0;border-left:1px solid var(--bord);border-radius:0;box-shadow:none;padding:0 20px 20px;font-size:1rem;line-height:1.5}
.fin-grande .eco-testa{position:sticky;top:0;z-index:1;cursor:default;background:var(--pan);margin:0 -20px 8px;padding:12px 20px;border-bottom:1px solid var(--bord);font-size:1.05rem}
.fin-grande .eco-testa button{white-space:nowrap}.fin-grande .eco-breve{display:none}
.fin-grande .small{font-size:.92rem}
.fin-grande button,.fin-grande select,.fin-grande input{min-height:36px;font-size:.95rem}
.fin-grande table{width:100%;font-size:.95rem}.fin-grande .eco-tab td,.fin-grande .eco-tab th{font-size:.95rem;padding:6px 8px}
.fin-grande .cac-esito{font-size:1.1rem;padding:12px 14px}.fin-grande .cac-vis{min-width:40px;margin-right:6px}
.fin-grande .cac-vasi button{flex:1;min-height:44px}
}
@media (max-width:1100px){.fin-cambia{display:none!important}}`;
let box = null, ridotta = false;
function applica() {
  const on = !!box && !box.hidden && !ridotta && LARGHI.matches, prima = document.body.classList.contains('con-finestra');
  if (on) document.body.style.setProperty('--fin-str', box._finStr);
  document.body.classList.toggle('con-finestra', on);
  for (const id of IDS) { const b = document.getElementById(id); b?.classList.toggle('fin-grande', on && b === box); }
  if (on !== prima) dispatchEvent(new Event('resize'));
  if (!box || box.hidden) return;
  const t = box.querySelector('.eco-testa'); if (!t) return;
  let c = t.querySelector('.fin-cambia');
  if (!c) { c = document.createElement('button'); c.type = 'button'; c.className = 'ghost piccolo fin-cambia'; c.onclick = () => { ridotta = !ridotta; applica(); }; t.insertBefore(c, t.lastElementChild); }
  const nome = ridotta ? 'Ingrandisci' : 'Riduci'; if (c.dataset.nome === nome) return;
  c.dataset.nome = nome; c.textContent = `${ridotta ? '⤢' : '⤡'} ${nome}`; c.title = ridotta ? 'Immagine e strumento affiancati, a tutto schermo' : 'Torna al pannello piccolo sopra l\'immagine';
}
// b: pannello già aperto; larghezza: spazio dato allo strumento (il resto va all'immagine). Si può chiamare a ogni ridisegno
export function affianca(b, larghezza = 'clamp(400px,34vw,600px)') {
  if (!b) return;
  if (!document.getElementById('stile-finestra-str')) document.head.append(Object.assign(document.createElement('style'), { id: 'stile-finestra-str', textContent: STILE }));
  b._finStr = larghezza;
  if (box !== b) { if (box && !box.hidden) box.hidden = true; box = b; }
  if (!b._finOss) {
    // il contenuto si riscrive a ogni misura e il pannello si chiude da più punti: si guarda il risultato, non chi lo fa
    b._finOss = new MutationObserver(() => { if (b === box) applica(); });
    b._finOss.observe(b, { childList: true, attributes: true, attributeFilter: ['hidden'] });
    // il testo copiato finisce nel referto, che sta sotto: la finestra si chiude per farlo vedere
    b.addEventListener('click', (e) => { if (b === box && b.classList.contains('fin-grande') && e.target.closest('#cac-referto,#ftc-referto')) b.querySelector('#cac-chiudi,#ftc-chiudi')?.click(); });
  }
  applica();
}
// quando lo stesso pannello passa a un altro strumento (strumenti clinici), torna piccolo
export function lascia(b) { if (b === box) { box = null; b.querySelector('.fin-cambia')?.remove(); applica(); } }
LARGHI.addEventListener('change', applica);
addEventListener('hashchange', () => { if (box && document.body.classList.contains('con-finestra')) box.hidden = true; });
