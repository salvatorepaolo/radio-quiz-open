// node prompt_prove.mjs > prompt.jsonl : i messaggi che refertolocale.js (confrontaVoci) manda al modello per ogni prova
import fs from 'node:fs';
const RL = fs.readFileSync('/Volumes/Caloggero/piattaforma-quiz/cloud/web/refertolocale.js', 'utf8');
const SISTEMA = /const SISTEMA_VOCI = `([\s\S]*?)`;/.exec(RL)[1];
const prove = JSON.parse(fs.readFileSync(new URL('./prove.json', import.meta.url))).prove, casi = JSON.parse(fs.readFileSync(new URL('./voci.json', import.meta.url)));
for (const [i, p] of prove.entries()) {
  const c = casi.find((x) => x.id === p.caso), contesto = c.titolo || '';
  const elenco = c.voci.map((v, k) => `${k + 1}. ${v.sezione ? `[${v.sezione}] ` : ''}${v.testo}${v.principale ? ' (reperto principale)' : ''}`).join('\n');
  const user = `${contesto ? `<esame>\n${contesto.slice(0, 600)}\n</esame>\n\n` : ''}<referto_del_docente>\n${elenco}\n</referto_del_docente>\n\n<affermazioni_sbagliate_del_caso>\n${c.sbagliate.map((x) => '- ' + x).join('\n')}\n</affermazioni_sbagliate_del_caso>\n\n<referto_dello_studente>\n${p.testo.slice(0, 3000)}\n</referto_dello_studente>`;
  console.log(JSON.stringify({ i, messages: [{ role: 'system', content: SISTEMA }, { role: 'user', content: user }] }));
}
