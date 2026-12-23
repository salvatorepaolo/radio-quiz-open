// Albero coronarico con IA (facoltativo) per la piattaforma on premise. DATI DI ADDESTRAMENTO NON COMMERCIALI:
//  - pesi della rete (3D U-Net di MONAI, noahschuetz/coronary-segmentation) con licenza MIT;
//  - rete addestrata su ImageCAS (Zeng A. et al., 2023), dati con licenza CC BY-NC 4.0.
// Per questo il file della rete non è nell'immagine Docker: lo aggiunge l'amministratore, se l'uso dell'ente è non
// commerciale o se ha verificato che è ammesso, accettando l'avviso; poi accende la funzione in Gestione casi →
// Funzioni con IA («Albero coronarico con IA»):
//   docker compose exec app node onprem/scarica-coronarie.mjs --accetto-dati-non-commerciali
// Senza questi file la piattaforma funziona lo stesso: resta l'analisi del vaso sulla CPR con i punti messi a mano.
import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';

const VER = 'coronarie-nc-1';
const FILE = {     // nome → SHA-256 (rilascio «coronarie-nc-1» del repository pubblico)
  'coronarie.onnx': 'a8f8d470409116f985ff1737869abb98b8dd540d423ed497f87f58ec7566aeb7',
  'LEGGIMI.txt': '441ea9dfe29a86d77eb959f40756062556bcf9f839c05c3db71a43786154be2b',
  'LICENSE-dati-addestramento.txt': '7372162168cf5052c790ffdeb62d0c2cb9b2172e4304a4adca0308591e7e6e30',
  'LICENSE-modello-MIT.txt': 'ab0692f3233ef02144e7d1bd7f39a9778d920eb5d8c964e00ea574dadbfe7ead',
  'LICENSE-onnxruntime-web.txt': '6a0f7722adbc101a62067b993b1abbd0185e8e8819572dc5ee1d10d7d9048164',
};
const DEST = path.join(path.resolve(process.env.DATI || '/dati'), 'coronarie');
const AVVISO = `
  ALBERO CORONARICO CON IA — DATI DI ADDESTRAMENTO NON COMMERCIALI
  I pesi della rete hanno licenza MIT, ma la rete è addestrata su ImageCAS, dati con licenza Creative Commons
  Attribution-NonCommercial 4.0 (CC BY-NC 4.0). Installatela solo se l'uso del vostro ente è senza scopo di lucro
  (formazione, ricerca) o se avete verificato che è ammesso. Non è un dispositivo medico: solo per la formazione.
  Testi completi: LEGGIMI.txt e LICENSE-*.txt nella cartella /dati/coronarie dopo l'installazione.
`;
console.log(AVVISO);
if (!process.argv.includes('--accetto-dati-non-commerciali')) {
  console.log('Per installarla rilanciare con --accetto-dati-non-commerciali');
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
fs.writeFileSync(path.join(DEST, 'ACCETTATO.txt'), `Avviso sui dati non commerciali accettato il ${new Date().toISOString()}\n`);
console.log(`✓ rete in ${DEST}. Ora l'amministratore la accende in Gestione casi → Funzioni con IA.`);
