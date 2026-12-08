// node rivaluta.mjs <regole.mjs> risultati-*.json : rifà la ripulitura (ripulisciVoci) sulle risposte grezze salvate e
// calcola i punteggi, per confrontare versioni delle regole senza rifare girare i modelli
import fs from 'node:fs';
import path from 'node:path';
const [modulo, ...file] = process.argv.slice(2);
const RL = await import(path.resolve(modulo));
const prove = JSON.parse(fs.readFileSync(new URL('./prove.json', import.meta.url))).prove;
const casi = JSON.parse(fs.readFileSync(new URL('./voci.json', import.meta.url)));
const NONP = new Set(['assente', 'contraddetta']);
for (const f of file) {
  const r = JSON.parse(fs.readFileSync(f, 'utf8')).filter((x) => x.grezzo);
  let voci = 0, giuste = 0, fp = 0, fm = 0, contr = 0, contrOk = 0, err = 0, errOk = 0, errFalsi = 0; const scarti = [];
  for (const x of r) {
    const p = prove[x.i], c = casi.find((y) => y.id === p.caso);
    const o = RL.ripulisciVoci(x.grezzo, c.voci, c.sbagliate, p.testo), es = o.voci.map((v) => v.esito);
    p.atteso.forEach((acc, k) => {
      const e = es[k]; voci++;
      if (acc.includes(e)) giuste++; else scarti.push(`${p.caso} ${p.tipo} v${k + 1}: atteso ${acc.join('/')}, dato ${e} (modello: ${x.grezzo.voci?.find((v) => Number(v.n) === k + 1)?.esito})`);
      if (acc.every((a) => NONP.has(a)) && e === 'presente') fp++;
      if (acc.every((a) => a === 'presente') && NONP.has(e)) fm++;
      if (acc[0] === 'contraddetta') { contr++; if (e === 'contraddetta') contrOk++; }
    });
    for (const a of p.errori) { err++; if (o.errori.some((y) => y.toLowerCase().includes(a.toLowerCase()))) errOk++; }
    if (!p.errori.length) errFalsi += o.errori.length;
  }
  console.log(`${path.basename(f)} con ${path.basename(modulo)}: giuste ${giuste}/${voci} (${(100 * giuste / voci).toFixed(0)}%) · presenti invece di mancanti ${fp} · mancanti invece di presenti ${fm} · contraddizioni ${contrOk}/${contr} · inventati ${errOk}/${err} (+${errFalsi})`);
  if (process.env.DETTAGLI) console.log(scarti.join('\n'));
}
