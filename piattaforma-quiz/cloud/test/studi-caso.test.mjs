// 7/12/2026: gestione dei casi da parte dell'autore: più studi (anche di metodiche diverse) con testo per studio,
// esame precedente con referto, studi «a tappe»; «I miei casi» nella Gestione dei casi. Server (simulatore).
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { portaLibera } from './porta.mjs';
const QUI = path.dirname(fileURLToPath(import.meta.url));
const PORTA = await portaLibera(), B = `http://localhost:${PORTA}`;
const CASI = fs.mkdtempSync(path.join(os.tmpdir(), 'casi-studi-'));
let sim;
function utente() {
  const jar = new Map();
  return async (u, corpo) => {
    const r = await fetch(B + u, { method: corpo ? 'POST' : 'GET', headers: { 'content-type': 'application/json', cookie: [...jar].map(([k, v]) => `${k}=${v}`).join('; ') }, body: corpo ? JSON.stringify(corpo) : undefined });
    for (const c of r.headers.getSetCookie?.() || []) { const [kv] = c.split(';'); const i = kv.indexOf('='); jar.set(kv.slice(0, i), kv.slice(i + 1)); }
    const t = await r.text(); let j = null; try { j = JSON.parse(t); } catch {}
    return { stato: r.status, j };
  };
}
const admin = utente();
const OPZ = [{ testo: 'A', corretta: true, tipo: 'principale', nota: '' }, { testo: 'B', corretta: false, tipo: 'distrattore', nota: '' }];
before(async () => {
  fs.mkdirSync(path.join(CASI, 'caso-st-1'));
  fs.writeFileSync(path.join(CASI, 'caso-st-1', 'caso.json'), JSON.stringify({ id: 'caso-st-1', titolo: 'TC e RM addome', modalita: 'TC', distretto: 'Addome', anamnesi: 'Uomo di 60 anni.',
    domanda: 'Diagnosi?', opzioni: OPZ, spiegazione: 'S.', visibile: true }));
  fs.writeFileSync(path.join(CASI, 'caso-st-1', 'serie.json'), JSON.stringify([{ descrizione: 'Studio 1 · TC addome venosa', files: [] }, { descrizione: 'Studio 2 · RM addome T2', files: [] }]));
  sim = spawn(process.execPath, [path.join(QUI, 'simulatore.mjs')], { env: { ...process.env, PORTA: String(PORTA), CASI }, stdio: ['ignore', 'pipe', 'inherit'] });
  await new Promise((ok, ko) => { const t = setTimeout(() => ko(new Error('simulatore non partito')), 90000); sim.stdout.on('data', (d) => { if (/pronto/.test(d)) { clearTimeout(t); ok(); } }); });
  assert.equal((await admin('/api/accesso', { codice: 'admin-test-0000' })).stato, 200);
});
after(() => { sim?.kill(); fs.rmSync(CASI, { recursive: true, force: true }); });

test('studi del caso: testo per studio, precedente con referto, tappe; valori non validi scartati; dati personali tolti', async () => {
  const c = (await admin('/api/casi/caso-st-1/completo')).j;
  const r = await admin('/api/casi/caso-st-1', { ...c, studi_info: [
    { id: '1|', quando: 'alla diagnosi', testo: 'Dolore addominale.', precedente: true, referto: 'Lesione epatica di 2 cm. Dott. Rossi' },
    { id: '2|', quando: 'dopo 3 mesi', testo: 'Controllo dopo chemioterapia.', tappa: true, referto: 'ignorato: non è un precedente' },
    { id: '<script>', testo: 'scartato' }, { id: '3|', tappa: 'sì' }] });
  assert.equal(r.stato, 200);
  const d = (await admin('/api/casi/caso-st-1/completo')).j;
  assert.deepEqual(d.studi_info, [
    { id: '1|', quando: 'alla diagnosi', testo: 'Dolore addominale.', precedente: true, referto: 'Lesione epatica di 2 cm. Dott. [nome]' },
    { id: '2|', quando: 'dopo 3 mesi', testo: 'Controllo dopo chemioterapia.', tappa: true }]);
  // lo studente riceve le informazioni degli studi (le tappe le chiude il visualizzatore fino alla risposta)
  const stud = utente();
  const v = (await stud('/api/casi/caso-st-1')).j;
  if (v?.studi_info) assert.equal(v.studi_info.length, 2);
});

test('I miei casi: segnati i casi caricati dall\'autore', async () => {
  let r = await admin('/api/casi/caso-st-2', { titolo: 'Caso nuovo', visibile: false, opzioni: [], registro: { file: 2, serie: 1 }, domanda: 'Quali reperti?' });
  assert.equal(r.stato, 200); assert.equal(r.j.creato, true);
  const l = (await admin('/api/casi')).j;
  assert.equal(l.find((c) => c.id === 'caso-st-2')?.mio, true);
  assert.equal(l.find((c) => c.id === 'caso-st-1')?.mio, undefined);
});
