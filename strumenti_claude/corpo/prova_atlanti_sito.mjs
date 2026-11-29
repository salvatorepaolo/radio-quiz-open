// 29/11: prove approfondite dell'atlante del corpo nei casi del sito (simulatore, casi di casi-free).
// Per ogni caso: pulsante, ogni vista (nomi sotto il puntatore coerenti con la vista), livelli scritti sulle vertebre
// in sagittale, segmenti del fegato; poi studente prima della risposta e pannello in inglese. Nessun dato vero.
import { spawn } from 'node:child_process'; import { createRequire } from 'node:module';
const T = '/Volumes/Caloggero/piattaforma-quiz/cloud/test/';
const { chromium } = createRequire(T + 'package.json')('playwright');
const PORTA = 18500 + Math.floor(Math.random() * 400), BASE = `http://localhost:${PORTA}`;
const sim = spawn(process.execPath, [T + 'simulatore.mjs'], { env: { ...process.env, PORTA: String(PORTA), CASI: '/Volumes/Caloggero/piattaforma-quiz/casi-free' }, stdio: ['ignore', 'pipe', 'inherit'] });
await new Promise((ok) => sim.stdout.on('data', (d) => { if (/pronto/.test(d)) ok(); }));
const entra = async (corpo) => (await fetch(BASE + '/api/accesso', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(corpo) })).headers.get('set-cookie').split(';')[0];
const adm = await entra({ codice: 'admin-test-0000' });
const spe = await (await fetch(BASE + '/api/account', { method: 'POST', headers: { 'content-type': 'application/json', cookie: adm }, body: JSON.stringify({ nome: 'Sara Prova', ruolo: 'specializzando' }) })).json();
const stu = await entra({ codice: spe.codice });
const b = await chromium.launch(); const errori = []; let ko = 0;
const esito = (ok, msg) => { if (!ok) ko++; console.log(`${ok ? '✓' : '✗'} ${msg}`); };
const GRUPPI = { scheletro: /vertebra|costa|sacro|sterno|cartilagin|anca|femore|omero|scapola|clavicola|cranio/i, polmoni: /lobo|trachea/i,
  vasi: /aorta|vena|arteri|iliac|porta|brachiocefalic|succlavi|carotid|auricol|polmonar/i, muscoli: /gluteo|ileopsoas|paravertebral/i, fegato: /^segmento .* del fegato$/ };
async function pagina(ck, lingua) {
  const ctx = await b.newContext({ viewport: { width: 1440, height: 900 }, locale: lingua === 'en' ? 'en-US' : 'it-IT' });
  const [n, v] = ck.split('='); await ctx.addCookies([{ name: n, value: v, url: BASE }]);
  const p = await ctx.newPage(); p.on('pageerror', (e) => errori.push(e.message)); return [ctx, p];
}
const apri = async (p, caso, extra = '') => { await p.goto(BASE + `/?prova=1${extra}#/caso/${caso}`); await p.waitForSelector('#vista-caso:not([hidden]) #canvas', { timeout: 30000 }); await p.waitForTimeout(4500); };
// nomi sotto il puntatore su una griglia del riquadro attivo
const nomi = (p) => p.evaluate(() => {
  const c = document.querySelector('#canvas'), r = c.getBoundingClientRect(), s = new Set();
  for (let y = r.top + 40; y < r.bottom - 40; y += 9) for (let x = r.left + 40; x < r.right - 40; x += 9) {
    c.dispatchEvent(new PointerEvent('pointermove', { clientX: x, clientY: y, bubbles: true, pointerType: 'mouse' }));
    const n = window.__crp.CRP.sotto?.nome; if (n) s.add(n);
  }
  return [...s];
});
const modo = async (p, m) => { await p.click(`[data-crp-modo="${m}"]`); await p.waitForTimeout(500); };
const scritte = (p) => p.evaluate(() => { const C = window.__crp.CRP; let n = []; for (const k of [0]) { void k; } return C; }).then(() => 0);

async function caso(id, attese) {
  const [ctx, p] = await pagina(adm); await apri(p, id, attese.serie != null ? '' : '');
  const vis = await p.isVisible('#btn-corpo');
  esito(vis === attese.pulsante, `${id}: pulsante dell'atlante del corpo ${vis ? 'visibile' : 'nascosto'}${attese.nota ? ' (' + attese.nota + ')' : ''}`);
  if (!vis) { await ctx.close(); return; }
  await p.click('#btn-corpo'); await p.waitForTimeout(1500);
  const fegatoAttivo = await p.$eval('[data-crp-modo="fegato"]', (x) => !x.disabled).catch(() => false);
  esito(fegatoAttivo === attese.fegato, `${id}: segmenti del fegato ${fegatoAttivo ? 'disponibili' : 'non disponibili'}`);
  for (const m of ['scheletro', 'polmoni', 'vasi', 'organi', 'muscoli', ...(fegatoAttivo ? ['fegato'] : []), 'tutto']) {
    await modo(p, m); const l = await nomi(p);
    const fuori = GRUPPI[m] ? l.filter((n) => !GRUPPI[m].test(n)) : [];
    esito(!fuori.length && (l.length > 0 || m === 'muscoli' || m === 'polmoni'), `${id} · ${m}: ${l.length} nomi${l.length ? ' (' + l.slice(0, 4).join(', ') + (l.length > 4 ? '…' : '') + ')' : ''}${fuori.length ? ' — FUORI VISTA: ' + fuori.join(', ') : ''}`);
  }
  // sagittale: livelli scritti sulle vertebre, in ordine dall'alto in basso
  await modo(p, 'scheletro'); await p.click('[data-piano="sagittale"]'); await p.waitForTimeout(3000);
  const v = await p.evaluate(() => { const out = []; const C = window.__crp.CRP; void C; return out; });
  void v;
  const vert = (await nomi(p)).filter((n) => /^vertebra /.test(n)).map((n) => n.replace('vertebra ', ''));
  const ORD = [...Array.from({ length: 7 }, (_, i) => 'C' + (i + 1)), ...Array.from({ length: 12 }, (_, i) => 'T' + (i + 1)), ...Array.from({ length: 5 }, (_, i) => 'L' + (i + 1)), 'S1'];
  const idx = [...new Set(vert)].map((x) => ORD.indexOf(x)).filter((x) => x >= 0).sort((a, b) => a - b);
  const buchi = idx.length ? ORD.slice(idx[0], idx[idx.length - 1] + 1).filter((x, i) => !idx.includes(idx[0] + i)) : [];
  esito(idx.length >= (attese.vertebre || 3) && !buchi.length, `${id} · sagittale: vertebre ${idx.map((i) => ORD[i]).join(' ')}${buchi.length ? ' — MANCANO ' + buchi.join(' ') : ''}`);
  await p.screenshot({ path: `/Volumes/Caloggero/_viste/atlanti/sito_${id}.png` });
  await ctx.close();
}

if (!process.env.SOLO_FINE) {
await caso('caso-tcia-021', { pulsante: true, fegato: true, vertebre: 5, nota: 'TC addome' });
await caso('caso-tcia-004', { pulsante: true, fegato: true, vertebre: 3, nota: 'quattro fasi, aperta la basale' });
await caso('caso-tcia-041', { pulsante: true, fegato: false, vertebre: 8, nota: 'TC torace: segmenti scartati (copertura 58%)' });
await caso('caso-tcia-104', { pulsante: true, fegato: true, vertebre: 8, nota: 'serie convenzionale + soppressione del calcio' });
await caso('caso-tcia-059', { pulsante: false, fegato: false, nota: 'RM encefalo (non TC)' });
await caso('caso-tcia-062', { pulsante: false, fegato: false, nota: 'RM encefalo' });

// 104: aperta la serie con la soppressione del calcio → vertebre dalla serie convenzionale
{ const [ctx, p] = await pagina(adm); await apri(p, 'caso-tcia-104');
  const q = await p.evaluate(() => window.__dbg?.V?.serie?.findIndex((s) => /soppressione/i.test(s.descrizione || '')));
  if (q >= 0) {
    await p.evaluate((q) => window.__dbg.selezionaSerie(q), q); await p.waitForTimeout(4000);
    const attiva = await p.evaluate(() => window.__dbg.V.serie[window.__dbg.P(window.__dbg.V.attivo).sIdx]?.descrizione || '');
    await p.click('#btn-corpo'); await p.waitForTimeout(1500); await modo(p, 'scheletro'); await p.click('[data-piano="sagittale"]'); await p.waitForTimeout(3000);
    const vert = [...new Set((await nomi(p)).filter((n) => /^vertebra /.test(n)))];
    esito(vert.length >= 8, `caso-tcia-104 · serie attiva «${attiva}»: ${vert.length} vertebre in sagittale (attese dalla serie convenzionale)`);
  } else esito(false, 'caso-tcia-104: serie con soppressione del calcio non trovata');
  await ctx.close(); }

}
// studente prima della risposta: l'atlante non si vede
{ const [ctx, p] = await pagina(stu); await apri(p, 'caso-tcia-021');
  const vis = await p.isVisible('#btn-corpo');
  if (vis) { await p.click('#btn-corpo'); await p.waitForTimeout(1200); }
  const testo = vis ? (await p.textContent('#crp-pannello')).replace(/\s+/g, ' ') : '';
  const on = await p.evaluate(() => window.__crp.CRP.on); const n = await nomi(p);
  esito(!on && !n.length && (!vis || /dopo la risposta/.test(testo)), `studente prima della risposta: pulsante ${vis ? 'visibile' : 'nascosto'}, atlante spento, nessun nome (${testo.slice(0, 90)})`);
  await ctx.close(); }

// inglese
{ const [ctx, p] = await pagina(adm, 'en'); await apri(p, 'caso-tcia-021', '&lang=en');
  await p.click('#btn-corpo'); await p.waitForTimeout(1500);
  const t = (await p.textContent('#crp-pannello')).replace(/\s+/g, ' ');
  esito(/Body atlas/.test(t) && /Vertebrae and ribs/.test(t) && !/Vertebre e coste/.test(t), `inglese: «${t.slice(0, 110)}»`);
  await ctx.close(); }

void scritte;
esito(!errori.length, `errori JavaScript: ${errori.length ? errori.slice(0, 4).join(' | ') : 'nessuno'}`);
console.log(`\nFINE: ${ko} prove non superate`);
await b.close(); sim.kill();
