// comune_prove.mjs (25/12/2026): aiuti per le prove nel browser, secondo le scelte di dicembre dell'interfaccia.
// Dal 12/12 chi è nuovo ha la modalità rapida e dal 17/12 si risponde in un modo alla volta (scelta multipla, reperto,
// referto) con la checklist facoltativa: le prove dicono qui quale impostazione dell'utente controllano.
export async function preferenze(ctx, { modo = '', check = false, rapida = false } = {}) {
  await ctx.addInitScript(([m, c, r]) => { try { localStorage.setItem('quiz-rapida', r ? '1' : '0'); if (!localStorage.getItem('quiz-pref-risposta')) localStorage.setItem('quiz-pref-risposta', JSON.stringify({ modo: m, check: c })); } catch {} }, [modo, check, rapida]);
}
// come fa l'utente: «Cambia» sopra la domanda, poi il modo
export async function scegliModo(p, modo) {
  if (await p.isVisible('#q-modo-cambia')) await p.click('#q-modo-cambia');
  await p.click(`.q-modo button[data-modo="${modo}"]`); await p.waitForTimeout(400);
}
// dopo l'accesso si apre il benvenuto (19/12): l'elenco dei casi si apre dal menu
export async function apriElenco(p) { await p.evaluate(() => { location.hash = '#/'; }); await p.waitForSelector('#vista-elenco:not([hidden])', { timeout: 20000 }); await p.waitForTimeout(600); }
