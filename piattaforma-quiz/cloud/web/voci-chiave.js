// voci-chiave.js (31/12/2026): nome del file audio di una battuta = impronta del testo italiano com'è nei dati. Lo usano il gioco e chi registra le voci.
export const impronta = (s) => { let a = 2166136261; for (const c of s) a = Math.imul(a ^ c.codePointAt(0), 16777619); a ^= a >>> 15; a = Math.imul(a, 0x85ebca6b); a ^= a >>> 13; return a >>> 0; };
export const chiaveVoce = (grezzo, k) => `${k ? 'en' : 'it'}/${impronta(grezzo).toString(36).padStart(7, '0')}`;
