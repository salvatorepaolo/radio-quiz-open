// prova_referto_1216.mjs: 16/12/2026 — referto strutturato per metodica ed esame (client e piattaforma), modello proposto
// dall'autore o automatico, modello inserito nel testo del medico, galleria delle immagini chiave con scelta ed etichette
// [Fig. N], PDF/Word con referto, immagini scelte, riferimenti del modello e «per uso didattico e non diagnostico»
import { spawn, execFileSync } from 'node:child_process'; import fs from 'node:fs'; import path from 'node:path'; import { createRequire } from 'node:module';
const T = '/Volumes/Caloggero/piattaforma-quiz/cloud/test/';
const { chromium } = createRequire(T + 'package.json')('playwright');
const PORTA = +process.env.PORTA_PROVA || (19500 + Math.floor(Math.random() * 90)), B = `http://localhost:${PORTA}`;
const sim = spawn(process.execPath, [T + 'simulatore.mjs'], { env: { ...process.env, PORTA: String(PORTA), CASI: '/Volumes/Caloggero/piattaforma-quiz/casi-free' }, stdio: ['ignore', 'pipe', 'inherit'] });
await new Promise((r) => sim.stdout.on('data', (d) => { if (/pronto/.test(d)) r(); }));
const b = await chromium.launch(); let ko = 0; const errori = [];
const ok = (n, c, x = '') => { console.log(`${c ? 'OK ' : 'KO '} ${n}${x !== '' ? ' → ' + JSON.stringify(x) : ''}`); if (!c) ko++; };
const OUT = '/tmp/prova_referto_1216'; fs.mkdirSync(OUT, { recursive: true });
try {
  // ---------------- client
  const files = []; const giro = (d) => { for (const e of fs.readdirSync(d, { withFileTypes: true })) { const f = path.join(d, e.name); if (e.isDirectory()) giro(f); else if (/\.dcm$/i.test(e.name)) files.push(f); } };
  giro('/Volumes/Caloggero/piattaforma-quiz/casi-free/caso-tcia-048/serie');
  const ctx = await b.newContext({ locale: 'it-IT', viewport: { width: 1500, height: 950 }, acceptDownloads: true });
  await ctx.addInitScript(() => { try { localStorage.setItem('rq-cl-privacy-1', '1'); } catch {} setInterval(() => { const d = document.querySelector('#dlg-ann'); if (d?.open) d.close('no'); }, 50); });
  const c = await ctx.newPage(); c.on('pageerror', (e) => errori.push(e.message)); c.on('dialog', (d) => d.accept());
  await c.goto(B + '/client/index.html'); await c.waitForSelector('#vista-client:not([hidden])', { timeout: 30000 });
  await c.setInputFiles('#cl-file', files);
  await c.waitForFunction(() => window.__dbg?.V?.img && location.hash === '#/caso/locale', null, { timeout: 120000 }); await c.waitForTimeout(1500);
  const D = (f, x) => c.evaluate(f, x);
  await D(() => document.querySelector('#cl-referto').click()); await c.waitForSelector('#dlg-referto[open]', { timeout: 10000 }); await c.waitForTimeout(600);
  const s1 = await D(() => ({ met: document.querySelector('#ref-metodica').value, mets: [...document.querySelector('#ref-metodica').options].map((o) => o.value), mod: document.querySelector('#ref-modello').value,
    gruppi: [...document.querySelectorAll('#ref-modello optgroup')].map((g) => g.label + ':' + g.children.length), testo: document.querySelector('#ref-testo').innerText.slice(0, 80) }));
  ok('1 client: metodica TC letta dalle immagini (descrizione «0»: schema generico, metodica che resta TC)', s1.met === 'TC' && s1.mod === 'rm-generica' && s1.testo.includes('TECNICA') && s1.mets.includes('RM') && s1.mets.includes('Ecografia'), s1);
  ok('2 i modelli TC nuovi ci sono (embolia, aorta, politrauma, addome acuto, coronarie, pancreas)', await D(() => ['tc-embolia', 'tc-aorta', 'tc-trauma', 'tc-addome-acuto', 'tc-coronarie', 'tc-pancreas'].every((id) => document.querySelector(`#ref-modello option[value="${id}"]`))));
  await c.selectOption('#ref-metodica', 'RM'); await c.waitForTimeout(200);
  const s2 = await D(() => ({ g: [...document.querySelectorAll('#ref-modello optgroup')].map((g) => g.label), spalla: !!document.querySelector('#ref-modello option[value="rm-spalla"]'), tcEmb: !!document.querySelector('#ref-modello option[value="tc-embolia"]') }));
  ok('3 cambiando metodica in RM restano solo gli esami RM e lo schema generico', s2.spalla && !s2.tcEmb && s2.g.length === 2, s2);
  // testo del medico, poi il modello nel punto del cursore senza cancellare
  await D(() => { const e = document.querySelector('#ref-testo'); e.innerHTML = '<p>Testo del medico scritto prima.</p>'; e.focus(); const r = document.createRange(); r.selectNodeContents(e); r.collapse(false); const s = getSelection(); s.removeAllRanges(); s.addRange(r); });
  await c.selectOption('#ref-modello', 'rm-spalla'); await c.waitForTimeout(200);
  const s3 = await D(() => ({ t: document.querySelector('#ref-testo').innerText, st: document.querySelector('#ref-stato').textContent }));
  ok('4 con del testo già scritto, scegliere l\'esame non lo sostituisce', s3.t.trim() === 'Testo del medico scritto prima.' && /Inserisci il modello/.test(s3.st), s3);
  await D(() => document.querySelector('#ref-modello-ins').click()); await c.waitForTimeout(300);
  const s4 = await D(() => document.querySelector('#ref-testo').innerText);
  await D(() => { const p = [...document.querySelectorAll('#ref-testo p, #ref-testo div, #ref-testo h3')].find((x) => /^TENDINE SOVRASPINATO:\s*$/.test(x.innerText)); if (p) p.textContent = 'TENDINE SOVRASPINATO: lesione a tutto spessore di 12 mm.'; });
  ok('5 «＋ Inserisci il modello» lo aggiunge e il testo del medico resta', s4.includes('Testo del medico scritto prima.') && s4.includes('TENDINE SOVRASPINATO') && s4.indexOf('Testo del medico') < s4.indexOf('TENDINE'), s4.slice(0, 120));
  // galleria: due viste dal visualizzatore, una esclusa, etichette che si rinumerano
  const g0 = await D(() => ({ box: !document.querySelector('#ref-ic-box').hidden, vuota: document.querySelector('#ref-ic').textContent.includes('Nessuna immagine chiave') }));
  ok('6 galleria visibile anche vuota, con «📸 Aggiungi la vista attuale»', g0.box && g0.vuota, g0);
  await D(() => document.querySelector('#ref-ic-cattura').click()); await c.waitForTimeout(500);
  await D(async () => { const d = window.__dbg; await d.mostraDi(d.V.attivo, Math.floor(d.P().frames.length / 2)); }); await c.waitForTimeout(400);
  await D(() => document.querySelector('#ref-ic-cattura').click()); await c.waitForTimeout(500);
  const g1 = await D(() => ({ n: document.querySelectorAll('#ref-ic .ref-ic').length, lab: [...document.querySelectorAll('#ref-ic .ref-ic-n')].map((x) => x.textContent.trim()), conta: document.querySelector('#ref-n-img').textContent }));
  ok('7 due viste aggiunte dal referto: Fig. 1 e Fig. 2', g1.n === 2 && g1.lab[0] === 'Fig. 1' && g1.lab[1] === 'Fig. 2' && g1.conta === '(2 di 2)', g1);
  // etichetta della seconda immagine nel testo, al cursore
  await D(() => { const e = document.querySelector('#ref-testo'); e.focus(); const r = document.createRange(); r.selectNodeContents(e.firstChild); r.collapse(false); const s = getSelection(); s.removeAllRanges(); s.addRange(r); });
  await D(() => document.querySelectorAll('#ref-ic [data-fig]')[1].dispatchEvent(new MouseEvent('mousedown', { bubbles: true })));
  await D(() => document.querySelectorAll('#ref-ic [data-fig]')[1].click()); await c.waitForTimeout(200);
  const e1 = await D(() => [...document.querySelectorAll('#ref-testo .ref-fig')].map((x) => x.textContent));
  ok('8 «↳ [Fig. 2]» mette l\'etichetta nel testo', JSON.stringify(e1) === '["[Fig. 2]"]', e1);
  await D(() => { const x = document.querySelector('#ref-ic .ref-ic-dentro'); x.checked = false; x.dispatchEvent(new Event('change')); }); await c.waitForTimeout(200);
  const g2 = await D(() => ({ lab: [...document.querySelectorAll('#ref-ic .ref-ic-n')].map((x) => x.textContent.trim()), et: [...document.querySelectorAll('#ref-testo .ref-fig')].map((x) => x.textContent), conta: document.querySelector('#ref-n-img').textContent }));
  ok('9 esclusa la prima: la seconda diventa Fig. 1, anche l\'etichetta nel testo', g2.lab[0] === 'non nel referto' && g2.lab[1] === 'Fig. 1' && g2.et[0] === '[Fig. 1]' && g2.conta === '(1 di 2)', g2);
  // PDF e Word
  await D(() => { document.querySelector('#ref-firma').value = 'Dott. Prova'; });
  const [dl] = await Promise.all([c.waitForEvent('download', { timeout: 30000 }), D(() => document.querySelector('#ref-pdf').click())]);
  const pdf = path.join(OUT, 'referto.pdf'); await dl.saveAs(pdf);
  const pb = fs.readFileSync(pdf, 'latin1');
  const nImg = (pb.match(/\/Subtype \/Image/g) || []).length;
  let testoPdf = ''; try { testoPdf = execFileSync('/opt/homebrew/bin/pdftotext', ['-raw', pdf, '-'], { encoding: 'utf8' }); } catch {}
  fs.writeFileSync(path.join(OUT, 'referto.txt'), testoPdf);
  const tp = testoPdf.replace(/\s+/g, ' ');
  ok('10 PDF: testo del medico, sezione compilata (le vuote no), dicitura didattica, riferimenti, una sola immagine',
    tp.includes('Testo del medico') && tp.includes('lesione a tutto spessore') && !tp.includes('TENDINE SOTTOSPINATO') && tp.includes('PER USO DIDATTICO E NON DIAGNOSTICO') && tp.includes('Modello strutturato: RM spalla') && tp.includes('ACR') && nImg === 1, { nImg, pezzi: ['Testo del medico', 'lesione a tutto spessore', 'PER USO DIDATTICO E NON DIAGNOSTICO', 'Modello strutturato: RM spalla'].map((x) => tp.includes(x)) });
  if (testoPdf) ok('11 pdftotext legge il PDF (referto, [Fig. 1], riferimenti)', /\[Fig\. 1\]/.test(testoPdf) && /Fig\. 1/.test(testoPdf) && /Practice Parameter/.test(testoPdf), testoPdf.slice(0, 200));
  const [dw] = await Promise.all([c.waitForEvent('download', { timeout: 30000 }), D(() => document.querySelector('#ref-word').click())]);
  const docx = path.join(OUT, 'referto.docx'); await dw.saveAs(docx);
  const xml = execFileSync('unzip', ['-p', docx, 'word/document.xml'], { encoding: 'utf8' }), media = execFileSync('unzip', ['-l', docx], { encoding: 'utf8' });
  ok('12 Word: stessi contenuti, una immagine', xml.includes('Testo del medico') && xml.includes('PER USO DIDATTICO E NON DIAGNOSTICO') && xml.includes('Modello strutturato: RM spalla') && (media.match(/word\/media\/img/g) || []).length === 1);
  // bozza: metodica ed esame tornano alla riapertura
  await D(() => document.querySelector('#ref-chiudi').click()); await c.waitForTimeout(300);
  await D(() => document.querySelector('#cl-referto').click()); await c.waitForSelector('#dlg-referto[open]'); await c.waitForTimeout(500);
  const s5 = await D(() => ({ met: document.querySelector('#ref-metodica').value, mod: document.querySelector('#ref-modello').value, t: document.querySelector('#ref-testo').innerText.includes('Testo del medico') }));
  ok('13 riaprendo il referto: testo, metodica ed esame restano', s5.mod === 'rm-spalla' && s5.t && (s5.met === 'RM' || s5.met === ''), s5);
  await c.screenshot({ path: path.join(OUT, 'client-referto.png') });

  // ---------------- piattaforma: modello proposto (automatico e dall'autore), editor dell'autore
  const ctx2 = await b.newContext({ viewport: { width: 1500, height: 950 }, locale: 'it-IT' });
  const a = await ctx2.newPage(); a.on('pageerror', (e) => errori.push(e.message)); a.on('dialog', (d) => d.accept());
  await a.goto(B + '/?prova#/'); await a.click('[data-vai="codice"]'); await a.fill('#codice', 'admin-test-0000'); await a.press('#codice', 'Enter'); await a.waitForSelector('#vista-elenco:not([hidden])');
  await a.goto(B + '/?prova#/caso/caso-tcia-102'); await a.waitForFunction(() => window.__dbg?.V?.img && window.__dbg.V.caso?.id === 'caso-tcia-102', null, { timeout: 60000 }); await a.waitForTimeout(1200);
  const p1 = await a.evaluate(() => ({ gr: document.querySelector('#q-modello optgroup')?.label, st: document.querySelector('#q-modello optgroup option')?.textContent }));
  ok('14 piattaforma: «Proposto per questo esame» dal titolo visibile (TC addome, dolore improvviso → addome acuto, non l\'aorta della diagnosi)', p1.gr === 'Proposto per questo esame' && /addome acuto/i.test(p1.st), p1);
  await a.evaluate(async () => { window.__dbg.V.caso.modello_referto = 'tc-aorta'; await window.__dbg.preparaModelli(); });
  const p2 = await a.evaluate(() => ({ gr: document.querySelector('#q-modello optgroup')?.label, st: document.querySelector('#q-modello optgroup option')?.textContent }));
  ok('15 con il modello scelto dall\'autore: «Proposto dall\'autore»', p2.gr === 'Proposto dall\'autore' && /aorta/i.test(p2.st), p2);
  await a.evaluate(() => { const t = document.querySelector('#q-referto'); document.querySelector('#q-referto-box').open = true; t.value = 'Mio testo.'; t.setSelectionRange(10, 10); });
  await a.selectOption('#q-modello', 'tc-aorta'); await a.waitForTimeout(200);
  const p3 = await a.inputValue('#q-referto');
  ok('16 nel quiz il modello entra dopo il testo dello studente, senza cancellarlo', p3.startsWith('Mio testo.') && p3.includes('DIAMETRI AORTICI'), p3.slice(0, 80));
  // editor: Automatico con il nome del modello, scelta salvata
  await a.goto(B + '/?prova#/editor/caso-tcia-102'); await a.waitForSelector('#vista-editor:not([hidden])'); await a.waitForTimeout(1500);
  const e2 = await a.evaluate(() => ({ prima: document.querySelector('#ed-modello-referto option')?.textContent, n: document.querySelectorAll('#ed-modello-referto option').length, val: document.querySelector('#ed-modello-referto').value }));
  ok('17 editor: «Automatico · TC addome acuto» e tutti i modelli per metodica', /^Automatico · TC addome acuto/.test(e2.prima) && e2.n >= 37 && e2.val === '', e2);
  let corpo = null;
  await a.route(/\/api\/casi\/caso-tcia-102$/, async (r) => { if (r.request().method() !== 'GET') { corpo = r.request().postDataJSON(); await r.fulfill({ status: 500, body: '{"errore":"prova: non salvato"}' }); } else await r.continue(); });
  await a.selectOption('#ed-modello-referto', 'tc-aorta'); await a.click('#ed-salva'); await a.waitForTimeout(1200);
  ok('18 il salvataggio invia modello_referto (intercettato, il caso non cambia)', corpo?.modello_referto === 'tc-aorta', corpo && { modello_referto: corpo.modello_referto });
  await a.screenshot({ path: path.join(OUT, 'editor.png') });
  // inglese
  const en = await (await b.newContext({ viewport: { width: 1500, height: 950 }, locale: 'en-US', acceptDownloads: true })).newPage(); en.on('pageerror', (e) => errori.push(e.message));
  await en.addInitScript(() => { try { localStorage.setItem('rq-cl-privacy-1', '1'); } catch {} });
  await en.goto(B + '/client/index.html?lang=en'); await en.waitForSelector('#vista-client:not([hidden])', { timeout: 30000 });
  await en.setInputFiles('#cl-file', files.slice(0, 40)); await en.waitForFunction(() => window.__dbg?.V?.img, null, { timeout: 120000 }); await en.waitForTimeout(1000);
  await en.evaluate(() => document.querySelector('#cl-referto').click()); await en.waitForSelector('#dlg-referto[open]'); await en.waitForTimeout(500);
  const t = await en.evaluate(() => ({ ins: document.querySelector('#ref-modello-ins').textContent, cat: document.querySelector('#ref-ic-cattura').textContent, prima: document.querySelector('#ref-metodica option')?.textContent }));
  ok('19 interfaccia inglese', t.ins === '＋ Insert template' && t.cat === '📸 Add the current view' && t.prima === 'All', t);
} catch (e) { console.log('ERRORE', e); ko++; }
finally { ok('20 nessun errore JavaScript', !errori.length, errori.slice(0, 5)); await b.close(); sim.kill(); console.log(ko ? `\n${ko} KO` : '\nTUTTO OK'); process.exit(ko ? 1 : 0); }
