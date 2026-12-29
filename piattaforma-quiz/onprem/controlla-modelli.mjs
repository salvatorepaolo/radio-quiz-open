// Controllo del rilascio on premise (7/12/2026): ogni modello di IA del sito deve essere nell'immagine.
// Le cartelle dei modelli stanno in git solo con le licenze e i LEGGIMI (i pesi no, per le dimensioni): ogni cartella di
// cloud/web/modelli-ia presente in git deve avere i suoi pesi (.onnx) dopo onprem/scarica-modelli.sh. Così un modello
// nuovo aggiunto al sito senza aggiornare il rilascio «modelli-ia-N» ferma la pubblicazione on premise.
// Con un indirizzo prova anche che il server installato li serva:  node onprem/controlla-modelli.mjs [http://localhost:8080]
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const QUI = path.dirname(fileURLToPath(import.meta.url)), WEB = path.join(QUI, '../cloud/web');
// 29/12/2026: l'albero coronarico non sta nell'immagine (dati di addestramento non commerciali): si aggiunge con scarica-coronarie.mjs
const FACOLTATIVI = new Set(['coronarie-v1']);
const inGit = execFileSync('git', ['ls-files', 'modelli-ia'], { cwd: WEB, encoding: 'utf8' }).split('\n').filter(Boolean);
// arterie-collo-v1 (28/12): pesi CC BY-NC 4.0, solo sul sito gratuito e nel client, mai nell'immagine on premise
const cartelle = [...new Set(inGit.map((f) => f.split('/')[1]))].filter((c) => c !== 'arterie-collo-v1').sort();
let errori = 0; const pesi = [];
for (const c of cartelle) {
  const dir = path.join(WEB, 'modelli-ia', c), onnx = fs.existsSync(dir) ? fs.readdirSync(dir).filter((f) => f.endsWith('.onnx')) : [];
  if (!onnx.length && FACOLTATIVI.has(c)) console.log(`· ${c}: facoltativo, lo aggiunge l'amministratore`);
  else if (!onnx.length) { console.log(`✖ ${c}: nessun file .onnx (aggiungerlo a un nuovo rilascio modelli-ia e a scarica-modelli.sh)`); errori++; }
  else { console.log(`✓ ${c}: ${onnx.join(', ')}`); pesi.push(...onnx.map((f) => `modelli-ia/${c}/${f}`)); }
  for (const f of inGit.filter((x) => x.startsWith(`modelli-ia/${c}/`) && x.endsWith('.json')))
    try { JSON.parse(fs.readFileSync(path.join(WEB, f), 'utf8')); } catch { console.log(`✖ ${f} non valido`); errori++; }
}
if (!cartelle.length) { console.log('✖ nessuna cartella di modelli in git'); errori++; }
const base = process.argv[2];
if (base) for (const f of pesi) {
  const r = await fetch(`${base.replace(/\/$/, '')}/${f}`, { headers: { range: 'bytes=0-15' } }); await r.arrayBuffer();
  console.log(`${r.ok ? '✓' : '✖'} servito ${f}: ${r.status}`); if (!r.ok) errori++;
}
if (errori) { console.log(`✖ ${errori} problemi`); process.exit(1); }
console.log(`✓ ${cartelle.length} modelli presenti${base ? ' e serviti' : ''}`);
