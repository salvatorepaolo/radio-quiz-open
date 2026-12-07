// Età ossea con IA (facoltativa) per la piattaforma on premise. LICENZA NON COMMERCIALE:
//  - rete addestrata da radio-quiz.it sul dataset RSNA Pediatric Bone Age (Halabi et al., Radiology 2019), che si può
//    usare «per ricerca accademica, formazione e altri scopi non commerciali»;
//  - metodo Deeplasia (Rassmann et al., Pediatr Radiol 2024), codice con licenza CC BY-NC 4.0.
// Per questo non è nell'immagine Docker (licenza EUPL-1.2, che ammette anche usi commerciali): la aggiunge
// l'amministratore, solo se l'uso dell'ente è non commerciale (formazione, ricerca), accettando la licenza:
//   docker compose exec app node onprem/scarica-eta-ossea.mjs --accetto-licenza-non-commerciale
// Senza questi file la piattaforma funziona lo stesso: l'età ossea resta con il solo atlante di confronto.
import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';

const VER = 'eta-ossea-nc-1';
const FILE = {     // nome → SHA-256 (rilascio «eta-ossea-nc-1» del repository pubblico)
  'eta-ossea.onnx': '4bdf30503d4c79d66e2b5ddbe8160e94ebd477e2c850b8f7d0bf7ffb2223bef9',
  'eta-ossea.json': 'ad9a1430f37ee6cf91a37969b70f38bc5dc89d6d0def3618c4ca7b135fc18062',
  'LICENZA-eta-ossea.txt': '3695eda27ef4fc79fed955f1fa09c59cbbd7e7b01433cddb49dda4320a4846a4',
};
const DEST = path.join(path.resolve(process.env.DATI || '/dati'), 'eta-ossea');
const LICENZA = `
  ETÀ OSSEA CON IA — LICENZA NON COMMERCIALE
  Il modello deriva dal dataset RSNA Pediatric Bone Age (uso consentito per ricerca accademica, formazione e altri
  scopi non commerciali, con attribuzione) e dal metodo Deeplasia (CC BY-NC 4.0). Si può usare solo per scopi non
  commerciali. Non è un dispositivo medico: solo per la formazione, mai per la diagnosi.
  Testo completo: LICENZA-eta-ossea.txt nella cartella /dati/eta-ossea dopo l'installazione.
`;
console.log(LICENZA);
if (!process.argv.includes('--accetto-licenza-non-commerciale')) {
  console.log('Per installarlo, se l\'uso del vostro ente è non commerciale, rilanciare con --accetto-licenza-non-commerciale');
  process.exit(2);
}
fs.mkdirSync(DEST, { recursive: true });
for (const [nome, sha] of Object.entries(FILE)) {
  const r = await fetch(`https://github.com/salvatorepaolo/radio-quiz-open/releases/download/${VER}/${nome}`, { redirect: 'follow' });
  if (!r.ok) throw new Error(`${r.status} scaricando ${nome}`);
  const buf = Buffer.from(await r.arrayBuffer()), h = createHash('sha256').update(buf).digest('hex');
  if (h !== sha) throw new Error(`SHA-256 diverso per ${nome}: atteso ${sha}, trovato ${h}`);
  fs.writeFileSync(path.join(DEST, nome), buf); console.log(`  ${nome}: ${(buf.length / 2 ** 20).toFixed(1)} MB ✓`);
}
fs.writeFileSync(path.join(DEST, 'ACCETTATA.txt'), `Licenza non commerciale accettata il ${new Date().toISOString()}\n`);
console.log(`✓ età ossea con IA installata in ${DEST}: compare nello strumento «Età ossea» del visualizzatore`);
