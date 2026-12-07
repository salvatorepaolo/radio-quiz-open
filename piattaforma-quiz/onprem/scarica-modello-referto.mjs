// Modello per la correzione del referto con IA (Qwen3-4B, Apache-2.0, in formato WebLLM/MLC) sul server dell'ospedale.
// Facoltativo: senza, la piattaforma on premise non offre la correzione con IA (le pagine non possono scaricare il
// modello da Hugging Face, perché il server permette solo collegamenti verso sé stesso).
// Si lancia una volta, dalla cartella del pacchetto, su un server che può raggiungere Internet:
//   docker compose exec app node onprem/scarica-modello-referto.mjs
// Scarica circa 2,3 GB in /dati/modello-referto e controlla lo SHA-256 di ogni file di pesi. Senza Internet sul server:
// lanciarlo su un altro computer con DATI=/una/cartella e copiare la cartella «modello-referto» nel volume /dati.
import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';

const QUI = path.dirname(fileURLToPath(import.meta.url));
const MODELLO = 'Qwen3-4B-q4f16_1-MLC';          // lo stesso di cloud/web/refertolocale.js
const DATI = path.resolve(process.env.DATI || '/dati');
const DEST = path.join(DATI, 'modello-referto');
const web = fs.readFileSync(path.join(QUI, '../cloud/web/lib/webllm.js'), 'utf8');
// indirizzo della libreria WebGPU del modello, come in prebuiltAppConfig della libreria WebLLM usata dal sito
const prefisso = /var \w+="(v\d+_\d+_\d+\/base)",\w+="(https:\/\/raw\.githubusercontent\.com\/[^"]+\/)"/.exec(web);
const libNome = new RegExp(`model_id:"${MODELLO.replace(/\./g, '\\.')}",model_lib:\\w+\\+\\w+\\+"/([^"]+\\.wasm)"`).exec(web);
if (!prefisso || !libNome) throw new Error('non trovo il modello nella libreria WebLLM: aggiornare questo script');
const LIB_URL = prefisso[2] + prefisso[1] + '/' + libNome[1];

async function scarica(url, file, sha) {
  if (fs.existsSync(file) && sha && createHash('sha256').update(fs.readFileSync(file)).digest('hex') === sha) return 'già presente';
  for (let prova = 1; ; prova++) {
    try {
      const r = await fetch(url, { redirect: 'follow' });
      if (!r.ok) throw new Error(`${r.status} ${url}`);
      const buf = Buffer.from(await r.arrayBuffer());
      if (sha) { const h = createHash('sha256').update(buf).digest('hex'); if (h !== sha) throw new Error(`SHA-256 diverso per ${path.basename(file)}`); }
      fs.mkdirSync(path.dirname(file), { recursive: true });
      fs.writeFileSync(file + '.parziale', buf); fs.renameSync(file + '.parziale', file);
      return `${(buf.length / 2 ** 20).toFixed(1)} MB`;
    } catch (e) { if (prova >= 4) throw e; console.log(`  riprovo (${e.message})`); await new Promise((ok) => setTimeout(ok, 3000 * prova)); }
  }
}

console.log(`Modello ${MODELLO} → ${DEST}`);
const info = await (await fetch(`https://huggingface.co/api/models/mlc-ai/${MODELLO}?blobs=true`)).json();
if (!info?.siblings?.length) throw new Error('elenco dei file del modello non disponibile su Hugging Face');
const cartella = path.join(DEST, MODELLO, 'resolve/main');   // WebLLM aggiunge «resolve/main/» all'indirizzo del modello
for (const f of info.siblings) {
  if (/^\.|\/\.|README|\.md$|\.gitattributes$/.test(f.rfilename)) continue;
  const esito = await scarica(`https://huggingface.co/mlc-ai/${MODELLO}/resolve/main/${f.rfilename}`, path.join(cartella, f.rfilename), f.lfs?.sha256);
  console.log(`  ${f.rfilename}: ${esito}`);
}
console.log(`  libreria ${path.basename(LIB_URL)}: ${await scarica(LIB_URL, path.join(DEST, 'libs', path.basename(LIB_URL)))}`);
fs.writeFileSync(path.join(DEST, 'LEGGIMI.txt'), `Modello ${MODELLO} (Qwen3-4B, licenza Apache-2.0, https://huggingface.co/Qwen/Qwen3-4B),
convertito per WebLLM da MLC (https://huggingface.co/mlc-ai/${MODELLO}). Libreria: ${LIB_URL}
Scaricato il ${new Date().toISOString()} con onprem/scarica-modello-referto.mjs. Lo usa la correzione del referto con IA.
`);
if (!fs.existsSync(path.join(cartella, 'mlc-chat-config.json'))) throw new Error('mlc-chat-config.json mancante');
console.log('✓ pronto: la correzione del referto con IA compare a docenti e autori (e agli iscritti, se attivata nelle impostazioni)');
