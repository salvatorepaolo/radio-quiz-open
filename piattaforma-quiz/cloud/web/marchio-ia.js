// Marcatura dei contenuti generati o stimati dall'IA (AI Act, Reg. UE 2024/1689, art. 50 par. 2), dal 7/12/2026.
// Ogni riquadro con un risultato di un modello di IA porta:
//  - attributi leggibili da macchina: data-ai-generated="true", data-ai-model (modello), data-ai-kind (testo, stima,
//    mappa, rilevamento), data-ai-date (ora della generazione, ISO 8601), data-ai-schema (versione di questa marcatura);
//  - un'etichetta visibile «Generato dall'IA · <modello>»;
//  - quando si copia del testo dal riquadro, una riga finale che dice che il testo è stato generato dall'IA.
// Il testo che i pulsanti «Copia nel referto» inseriscono nel referto finisce con la stessa riga (rigaIA), così il
// segno resta anche fuori dal sito. Nessun dato esce dal browser: è solo marcatura della pagina.
// lingua della pagina (i18n.js imposta <html lang>); niente import di i18n.js, così il modulo si prova anche in node
export const inglese = () => typeof document !== 'undefined' && document.documentElement?.lang === 'en';
export const SCHEMA = 'radio-quiz/ai-marking/1';
export const TIPI = ['testo', 'stima', 'mappa', 'rilevamento'];
const escA = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
/** attributi HTML per un elemento scritto come testo (es. in un template) */
export function attributi(modello, tipo = 'testo', data = new Date()) {
  return `data-ai-generated="true" data-ai-model="${escA(modello)}" data-ai-kind="${TIPI.includes(tipo) ? tipo : 'testo'}" data-ai-date="${data.toISOString()}" data-ai-schema="${SCHEMA}"`;
}
/** etichetta visibile */
export function etichetta(modello) {
  return `<span class="marchio-ia" title="Contenuto generato da un modello di intelligenza artificiale: può contenere errori">🤖 <span>Generato dall'IA</span> · ${escA(modello)}</span>`;
}
/** riga che accompagna il testo generato quando esce dal riquadro (copia, «Copia nel referto») */
export const rigaIA = (modello, en = inglese()) => (en ? `[AI-generated (${modello}) — radio-quiz.it]` : `[Generato dall'IA (${modello}) — radio-quiz.it]`);
/** testo generato con la sua riga in fondo (una sola volta) */
export function testoIA(testo, modello) {
  const t = String(testo ?? '').replace(/\s+$/, ''), r = rigaIA(modello);
  return t.endsWith(r) || t.endsWith(rigaIA(modello, !inglese())) ? t : `${t}\n${r}`;
}
/** marca un elemento già nella pagina; di nuovo sullo stesso elemento aggiorna modello e ora */
export function marca(el, modello, tipo = 'testo', { visibile = true } = {}) {
  if (!el) return el;
  el.setAttribute('data-ai-generated', 'true'); el.setAttribute('data-ai-model', String(modello));
  el.setAttribute('data-ai-kind', TIPI.includes(tipo) ? tipo : 'testo'); el.setAttribute('data-ai-date', new Date().toISOString());
  el.setAttribute('data-ai-schema', SCHEMA);
  if (visibile && !el.querySelector(':scope > .marchio-ia')) el.insertAdjacentHTML('afterbegin', etichetta(modello));
  if (!el.__marchioCopia) {
    el.__marchioCopia = true;
    el.addEventListener('copy', (e) => {
      if (el.getAttribute('data-ai-generated') !== 'true') return;
      const s = globalThis.getSelection?.()?.toString() || '';
      if (!s.trim() || !e.clipboardData) return;
      e.clipboardData.setData('text/plain', testoIA(s, el.getAttribute('data-ai-model')));
      e.preventDefault();
    });
  }
  return el;
}
/** toglie la marcatura quando il riquadro torna a mostrare contenuti non generati (avvisi, pulsanti) */
export function smarca(el) {
  if (!el) return el;
  for (const a of ['data-ai-generated', 'data-ai-model', 'data-ai-kind', 'data-ai-date', 'data-ai-schema']) el.removeAttribute(a);
  el.querySelector(':scope > .marchio-ia')?.remove();
  return el;
}
