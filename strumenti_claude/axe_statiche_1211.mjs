import { createRequire } from 'node:module'; import fs from 'node:fs';
const R = createRequire('/Volumes/Caloggero/piattaforma-quiz/cloud/test/package.json');
const { chromium } = R('playwright'); const axe = fs.readFileSync('/Volumes/Caloggero/strumenti_claude/accessibilita/node_modules/axe-core/axe.min.js', 'utf8');
const b = await chromium.launch(); const out = {};
for (const u of ['qualita.html','qualita.en.html','licenze.html','riferimenti.html','riferimenti.en.html','installa.html','installa.en.html','vetrini-aperti.html','vetrini-aperti.en.html']) for (const tema of ['light','dark']) {
  const c = await b.newContext({ colorScheme: tema }); const p = await c.newPage();
  await p.goto('http://127.0.0.1:21990/' + u); await p.addScriptTag({ content: axe });
  const r = await p.evaluate(async () => (await axe.run(document, { runOnly: { type: 'tag', values: ['wcag2a','wcag2aa','wcag21a','wcag21aa','wcag22aa'] } })).violations.map((v) => `${v.id} (${v.nodes.length}): ${v.nodes[0].target}`));
  if (r.length) out[u + ' ' + tema] = r; await c.close();
}
await b.close(); console.log(JSON.stringify(out, null, 1));
