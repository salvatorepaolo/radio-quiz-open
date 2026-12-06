import fs from 'node:fs';
const { fotografia } = await import(process.argv[2] + '/casi-fotografia.mjs');
const p = process.argv[2] + '/fixture/casi-fotografia.json', t = fs.readFileSync(p, 'utf8'), a = JSON.parse(t), o = fotografia(); let n = 0;
for (const k of Object.keys(a).filter((k) => k.startsWith('caso-scr-'))) delete a[k];
for (const k of Object.keys(o).filter((k) => k.startsWith('caso-scr-'))) { a[k] = o[k]; n++; }
fs.writeFileSync(p, JSON.stringify(a, null, 1) + (t.endsWith('\n') ? '\n' : '')); console.log('aggiunti', n);
