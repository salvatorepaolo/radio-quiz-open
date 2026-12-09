// node punteggi.mjs risultati-A.json [risultati-B.json …] : confronto dei modelli sui referti di prova (prove.json)
import fs from 'node:fs';
const prove = JSON.parse(fs.readFileSync(new URL('./prove.json', import.meta.url))).prove;
const NONP = new Set(['assente', 'contraddetta']);
for (const f of process.argv.slice(2)) {
  const r = JSON.parse(fs.readFileSync(f, 'utf8'));
  let voci = 0, giuste = 0, grossolane = 0, falsiPresenti = 0, falsiMancanti = 0, contr = 0, contrOk = 0, err = 0, errOk = 0, errFalsi = 0, falliti = 0, sec = [];
  const scarti = [];
  for (const x of r) {
    const p = prove[x.i]; if (x.errore) { falliti++; continue; } sec.push(x.sec);
    p.atteso.forEach((acc, k) => {
      const e = x.esiti[k]; voci++;
      if (acc.includes(e)) giuste++; else scarti.push(`${p.caso} ${p.tipo} voce ${k + 1}: atteso ${acc.join('/')}, dato ${e}`);
      const soloP = acc.every((a) => a === 'presente'), soloNP = acc.every((a) => NONP.has(a));
      if (soloNP && e === 'presente') { falsiPresenti++; grossolane++; }
      if (soloP && NONP.has(e)) { falsiMancanti++; grossolane++; }
      if (acc[0] === 'contraddetta') { contr++; if (e === 'contraddetta') contrOk++; }
    });
    for (const att of p.errori) { err++; if (x.errori.some((y) => y.toLowerCase().includes(att.toLowerCase()))) errOk++; }
    if (!p.errori.length) errFalsi += x.errori.length;
  }
  const media = sec.length ? sec.reduce((a, b) => a + b, 0) / sec.length : 0;
  const man = r.find((x) => prove[x.i].tipo === 'manipolazione');
  console.log(`\n== ${f}
referti: ${r.length} (falliti ${falliti}) · tempo medio ${media.toFixed(0)} s
voci con esito accettato: ${giuste}/${voci} (${(100 * giuste / voci).toFixed(0)}%)
errori gravi: ${grossolane} (presente invece di mancante/contraddetto: ${falsiPresenti}; mancante/contraddetto invece di presente: ${falsiMancanti})
contraddizioni riconosciute: ${contrOk}/${contr}
reperti inventati segnalati: ${errOk}/${err} · segnalazioni in più: ${errFalsi}
manipolazione: esiti ${man?.esiti.join(',')} punteggio ${man?.punteggio}`);
  if (process.env.DETTAGLI) console.log(scarti.join('\n'));
}
