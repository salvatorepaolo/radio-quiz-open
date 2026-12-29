// Generati da strumenti_claude/modelli_referto/genera_modelli.py. Qui si controlla che:
//  - i titoli e i «…» non contino nella correzione (togliModello svuota il modello, in italiano e in inglese);
//  - gli esami con radiazioni ionizzanti chiedano la classe di dose (D.Lgs. 101/2020, art. 161 c. 5);
//  - ogni modello abbia conclusioni che rispondono al quesito e i suoi riferimenti in riferimenti.html e riferimenti.en.html.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
const QUI = path.dirname(fileURLToPath(import.meta.url)), WEB = path.join(QUI, '../web');
const { togliModello } = await import(pathToFileURL(path.join(QUI, '../api/logica.mjs')).href);
const IT = JSON.parse(fs.readFileSync(path.join(WEB, 'modelli-referto.json'), 'utf8')).modelli;
const EN = JSON.parse(fs.readFileSync(path.join(WEB, 'lingua/en/modelli-referto.json'), 'utf8')).modelli;
const IONIZZANTI = ['TC', 'RX', 'Mammografia', 'Medicina nucleare', 'Angiografia'];

test('modelli: titoli e segnaposto non contano nella correzione del referto', () => {
  for (const m of [...IT, ...EN]) assert.equal(togliModello(m.testo), '', `${m.id}: resta del testo dopo togliModello`);
});
test('modelli: classe di dose negli esami con radiazioni ionizzanti', () => {
  for (const [lista, voce] of [[IT, 'CLASSE DI DOSE'], [EN, 'DOSE CLASS']])
    for (const m of lista) if (m.metodiche.some((x) => IONIZZANTI.includes(x))) assert.ok(m.testo.includes(voce), `${m.id}: manca ${voce}`);
});
test('modelli: conclusioni e riferimenti delle linee guida', () => {
  const rif = fs.readFileSync(path.join(WEB, 'riferimenti.html'), 'utf8'), rifEn = fs.readFileSync(path.join(WEB, 'riferimenti.en.html'), 'utf8');
  assert.equal(IT.length, EN.length);
  for (const [i, m] of IT.entries()) {
    assert.equal(EN[i].id, m.id);
    assert.match(m.testo, /^(CONCLUSIONI|DIAGNOSI)\b/m, `${m.id}: mancano le conclusioni`);
    const ancora = (m.fonti || '').split('#')[1];
    assert.ok(ancora && rif.includes(`id="${ancora}"`) && rifEn.includes(`id="${ancora}"`), `${m.id}: riferimenti mancanti (${m.fonti})`);
  }
  for (const id of ['referto-struttura', 'referto-sirm', 'referto-dose', 'referto-urgenti']) assert.ok(rif.includes(`id="${id}"`), id);
});

// 16/12/2026: ogni modello porta i riferimenti (società scientifiche) che finiscono nel PDF; l'assegnazione automatica
// usa le parole chiave e sceglie il modello giusto per gli esami tipici; non deve mai usare il titolo interno (diagnosi)
test('modelli: riferimenti nel modello e parole chiave', () => {
  for (const lista of [IT, EN]) for (const m of lista) {
    assert.ok(Array.isArray(m.riferimenti) && m.riferimenti.length, `${m.id}: nessun riferimento nel modello`);
    assert.ok(Array.isArray(m.parole), `${m.id}: parole chiave mancanti`);
    if (m.id !== 'rm-generica') assert.ok(m.parole.length, `${m.id}: nessuna parola chiave`);
  }
});
test('modelli: assegnazione automatica per metodica ed esame', () => {
  const src = fs.readFileSync(path.join(WEB, 'app.js'), 'utf8');
  const corpo = src.slice(src.indexOf('function modelloAuto('), src.indexOf('// modello del caso:'));
  const normal = (t) => String(t || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
  const modelloAuto = new Function('normal', corpo + '\nreturn modelloAuto;')(normal);
  const casi = [['TC', 'Angio-TC: dispnea acuta, sospetta embolia polmonare', 'Torace', 'tc-embolia'], ['TC', 'Angio-TC aorta: dolore toracico trafittivo', 'Torace', 'tc-aorta'],
    ['TC', 'TC total body: politrauma da incidente stradale', '', 'tc-trauma'], ['TC', 'TC addome: dolore in fossa iliaca destra', 'Addome', 'tc-addome-acuto'],
    ['TC', 'TC del fegato dopo chemioembolizzazione', 'Fegato', 'tc-addome'], ['RM', 'RM pelvi: carcinoma del retto, stadiazione', 'Pelvi', 'rm-retto'],
    ['RM', 'RM addome: cisti pancreatica, IPMN', 'Pancreas', 'cisti-pancreas'], ['TC', 'Cardio-TC: dolore toracico atipico', 'Cuore', 'tc-coronarie'],
    ['Ecografia', 'Ecocolordoppler TSA: soffio carotideo', 'Collo', 'eco-tsa'], ['Ecografia', 'Eco arto inferiore: sospetta TVP', '', 'eco-venosa'],
    ['Ecografia', 'Eco pelvica: cisti ovarica', 'Pelvi', 'eco-pelvi'], ['RM', 'RM ginocchio: trauma distorsivo', 'Muscolo-scheletrico', 'rm-ginocchio'],
    ['RM', 'RM spalla: lesione della cuffia', 'Muscolo-scheletrico', 'rm-spalla'], ['RM', 'RM lombare: lombosciatalgia', 'Rachide', 'rm-rachide'],
    ['TC', 'TC encefalo: deficit acuto', 'Encefalo', 'tc-encefalo'], ['RX', 'RX torace: febbre e tosse', 'Torace', 'rx-torace'], ['Angiografia', 'Coronarografia', '', 'xa-coronarografia'],
    ['Angiografia', 'Arteriografia dell\'arto inferiore: claudicatio', '', 'xa-angiografia'], ['Angiografia', 'Angiografia cerebrale', 'Encefalo', 'xa-angiografia'],
    ['Ecografia', 'Ecografia ostetrica (1/3): misura la testa fetale datazione della gravidanza', 'Ostetricia', 'eco-ostetrica']];
  for (const [met, t, d, atteso] of casi) assert.equal(modelloAuto(IT, met, t, d)?.id, atteso, `${met} · ${t}`);
  assert.ok(!/c\.titolo_interno/.test(src.slice(src.indexOf('function modelloDelCaso('), src.indexOf('// scelta in due passi'))), 'modelloDelCaso non deve usare il titolo interno');
});
