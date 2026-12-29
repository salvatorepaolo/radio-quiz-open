// Barra del visualizzatore (29/12/2026): strumenti di tutti i giorni in vista, il resto in quattro menù con il nome scritto
import { test } from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs';
const t = fs.readFileSync(new URL('../web/index.html', import.meta.url), 'utf8'), barra = t.slice(t.indexOf('id="barra-2d"'), t.indexOf('id="barra-mpr"'));
const menu = (id) => { const i = barra.indexOf(`id="${id}"`); assert.ok(i > 0, id); return barra.slice(i, barra.indexOf('</details>', i)); };
test('gli strumenti comuni restano fuori dai menù', () => {
  const fuori = barra.replace(/<details class="menu-barra[\s\S]*?<\/details>/g, '');
  for (const x of ['data-tool="scroll"', 'data-tool="wl"', 'data-tool="pan"', 'data-tool="zoom"', 'id="preset"', 'data-tool="misura"', 'data-tool="roi"', 'data-tool="nota"', 'id="btn-inverti"', 'id="btn-cine"', 'id="btn-reset"', 'id="btn-annulla"', 'id="btn-cancella"']) assert.ok(fuori.includes(x), x);
});
test('ogni strumento avanzato sta in un solo menù', () => {
  const dove = { 'menu-misure': ['volume', 'recist', 'cobb', 'doppler', 'anca'], 'menu-immagine': ['btn-ruota', 'btn-nitid', 'lente', 'btn-prova-schermo'], 'menu-altro': ['btn-noduli', 'btn-fratture', 'btn-corpo', 'calcio', 'btn-perfusione', 'btn-radiomica'], 'menu-referto': ['mr-referto', 'btn-scale', 'btn-aspects', 'btn-sr'] };
  for (const [m, l] of Object.entries(dove)) for (const x of l) { assert.match(menu(m), new RegExp(`(id|data-tool)="${x}"`), `${x} in ${m}`); assert.equal(barra.split(new RegExp(`(?:id|data-tool)="${x}"`)).length, 2, `${x} una volta sola`); }
});
test('ogni menù ha il nome scritto', () => { for (const [m, n] of [['menu-misure', 'Misure'], ['menu-immagine', 'Immagine'], ['menu-altro', 'Analisi e IA'], ['menu-referto', 'Referto']]) assert.ok(menu(m).includes(`<span class="mb-nome">${n}</span>`), n); });
test('concorso senza aiuti: via tutto «Analisi e IA» tranne le due misure del cuore, anche gli strumenti che si aggiungeranno', () => {
  const c = fs.readFileSync(new URL('../web/concorsi.js', import.meta.url), 'utf8');
  assert.match(c, /via\('aiuti', '[^']*#menu-altro button:not\(\[data-tool=calcio\]\):not\(\[data-tool=ftc\]\)/); assert.match(c, /via\('misure', '[^']*\[data-tool=calcio\],\[data-tool=ftc\]/);
  assert.match(c, /via\('aiuti', '[^']*#btn-guida-cardio,#gcar,#menu-referto/);
});
