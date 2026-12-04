// prova_volumi_lidc.mjs (3/12/2026): volume dei noduli del visualizzatore confrontato con un riferimento indipendente,
// la mediana dei radiologi di LIDC-IDRI (riferimento.json di scarica.py). Per ogni nodulo: volume geometrico (volumeDa,
// come il clic dello studente) e riquadro della rete MONAI (secondoParere). Scrive risultati_lidc.json.
// Uso: node prova_volumi_lidc.mjs
import { spawn } from 'node:child_process'; import { createRequire } from 'node:module'; import fs from 'node:fs';
const QUI = '/Volumes/Caloggero/strumenti_claude/lidc', T = '/Volumes/Caloggero/piattaforma-quiz/cloud/test/';
const { chromium } = createRequire(T + 'package.json')('playwright');
const RIF = JSON.parse(fs.readFileSync(QUI + '/riferimento.json', 'utf8'));
const PORTA = 24200 + Math.floor(Math.random() * 90), B = `http://localhost:${PORTA}`;
const sim = spawn(process.execPath, [T + 'simulatore.mjs'], { env: { ...process.env, PORTA: String(PORTA), CASI: QUI + '/casi' }, stdio: ['ignore', 'pipe', 'inherit'] });
await new Promise((r) => sim.stdout.on('data', (d) => { if (/pronto/.test(d)) r(); }));
const b = await chromium.launch(), p = await (await b.newContext({ viewport: { width: 1400, height: 900 } })).newPage();
p.on('pageerror', (e) => console.log('  errore JS:', e.message));
await p.goto(B + '/?prova#/'); await p.waitForSelector('[data-vai="codice"]'); await p.click('[data-vai="codice"]'); await p.fill('#codice', 'admin-test-0000'); await p.press('#codice', 'Enter');
await p.waitForSelector('#vista-elenco:not([hidden])', { timeout: 20000 });
await p.evaluate(async () => { const M = await import('/noduli-client.js'); if (!(await M.giaScaricato())) await M.scarica(); });
const righe = (() => { try { return JSON.parse(fs.readFileSync(QUI + '/risultati_lidc.json', 'utf8')).filter((r) => !r.errore || r.errore.startsWith('centro')); } catch { return []; } })(); let n = 0;
const fatto = (caso, nod) => righe.some((r) => r.caso === caso && r.x === nod.x && r.y === nod.y && r.idx === nod.idx);
try {
  for (const [caso, R] of Object.entries(RIF)) {
    if (process.env.MAXCASI && n >= +process.env.MAXCASI) break;
    if (process.env.CASO && caso !== process.env.CASO) continue;
    await p.goto(B + `/?prova&n=${n++}#/caso/${caso}`);
    await p.waitForFunction((id) => window.__dbg?.V?.caso?.id === id && window.__dbg.P(0)?.img, caso, { timeout: 90000 }).catch(() => {});
    if (R.noduli.every((nod) => fatto(caso, nod))) continue;
    for (const nod of R.noduli) {
      if (fatto(caso, nod)) continue;
      if (nod.hu < -500) { righe.push({ caso, x: nod.x, y: nod.y, idx: nod.idx, ref: nod.volume, errore: 'centro non denso (posizione dubbia)' }); continue; }
      const scade = new Promise((ok) => setTimeout(() => ok({ errore: 'tempo scaduto (150 s)' }), 150000));
      const r = await Promise.race([scade, p.evaluate(async ([nod]) => {
        const d = window.__dbg, k = d.V.attivo, pn = d.P(k);
        if (!pn?.frames?.[nod.idx]) return { errore: `fetta ${nod.idx} su ${pn?.frames?.length} (riquadro ${k}, serie ${d.V.serie.length})` };
        let passo = 'mostra';
        try {
        await d.mostraDi(k, nod.idx); passo = 'immagine'; var im = await d.immagineDi(d.P(k), nod.idx);
        passo = 'volumeDa'; const prima = d.V.volumi.length; await d.volumeDa(k, { x: nod.x, y: nod.y }, nod.idx);
        var v = d.V.volumi.length > prima ? d.V.volumi.at(-1) : null;
        passo = 'volumeDi'; window.__vol ||= await d.volumeDi(d.P(k).sIdx);
        } catch (e) { return { errore: passo + ': ' + e.message + ' ' + (e.stack || '').split('\n').slice(1, 4).join(' | ') }; }
        const M = await import('/noduli-client.js');
        const q = [0, 1, 2].map((i) => im.ipp[i] + im.iop[i] * nod.x * im.spCol + im.iop[3 + i] * nod.y * im.spRow);
        const ia = await M.secondoParere(window.__vol, q).catch((e) => ({ errore: e.message }));
        return { geo: v ? v.vol * 1000 : null, sconfina: !!v?.sconfina, metodo: v?.metodo || '', ia, sp: [im.spCol, im.spRow, im.spessore] };
      }, [nod]).catch((e) => ({ errore: e.message.slice(0, 160) }))]);
      if (r.errore?.startsWith('tempo')) { await p.goto(B + `/?prova&n=${n++}#/caso/${caso}`); await p.waitForFunction((id) => window.__dbg?.V?.caso?.id === id && window.__dbg.P(0)?.img, caso, { timeout: 90000 }).catch(() => {}); }
      const riga = { caso, x: nod.x, y: nod.y, idx: nod.idx, ref: nod.volume, dref: nod.diametro, hu: nod.hu, ...r };
      righe.push(riga); fs.writeFileSync(QUI + '/risultati_lidc.json', JSON.stringify(righe, null, 1));
      const l2 = (x) => (x ? Math.log2(x / nod.volume).toFixed(2).padStart(6) : '     —');
      console.log(`${caso} rif ${String(Math.round(nod.volume)).padStart(6)} mm³  geo ${l2(r.geo)}${r.sconfina ? '!' : ' '} IA ${r.ia?.trovato ? l2(Math.PI / 6 * r.ia.lati[0] * r.ia.lati[1] * r.ia.lati[2]) + ' s ' + r.ia.score.toFixed(2) : r.ia?.errore || r.errore || 'non trovato'}`);
    }
    await p.evaluate(() => { window.__vol = null; });
  }
} catch (e) { console.log('INTERROTTO', e.stack); } finally { await b.close(); sim.kill(); }
