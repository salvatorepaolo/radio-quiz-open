// Concorsi con correzione anonima ed esportazione/importazione dei casi (14/12/2026), attraverso il simulatore.
// - esportazione: solo casi degli autori (non archivi pubblici), solo autori online; pacchetto reimportato uguale;
// - concorso: casi caricati dal «disco» fuori da elenco e caso; candidati con buste cifrate nel browser (stesso codice
//   di web/concorsi-cifra.js); prova senza soluzioni; una sessione per codice; correzione per id del compito, voto della
//   commissione obbligatorio sui referti; buste aperte solo dopo la chiusura e solo con la chiave giusta; graduatoria.
// Nomi inventati.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { portaLibera } from './porta.mjs';
const QUI = path.dirname(fileURLToPath(import.meta.url));
const K = await import(pathToFileURL(path.join(QUI, '../web/concorsi-cifra.js')).href);
const CC = await import(pathToFileURL(path.join(QUI, '../api/concorsi.mjs')).href);
const PORTA = await portaLibera(), BASE = `http://localhost:${PORTA}`;
const CASI_DIR = path.join(QUI, '../../casi-free');
let sim; const ck = { nessuno: '' };
const chiama = async (chi, url, corpo, metodo) => {
  const r = await fetch(BASE + url, { method: metodo || (corpo ? 'POST' : 'GET'), headers: { 'content-type': 'application/json', ...(ck[chi] ? { cookie: ck[chi] } : {}) }, body: corpo ? JSON.stringify(corpo) : undefined });
  const t = await r.text(); let j = null; try { j = JSON.parse(t); } catch {}
  const sc = r.headers.getSetCookie?.() || [];
  return { stato: r.status, j, t, sc };
};
const conCookie = (chi, sc) => { const m = new Map((ck[chi] || '').split('; ').filter(Boolean).map((x) => [x.split('=')[0], x])); for (const c of sc) { const kv = c.split(';')[0]; m.set(kv.split('=')[0], kv); } ck[chi] = [...m.values()].join('; '); };
before(async () => {
  sim = spawn(process.execPath, [path.join(QUI, 'simulatore.mjs')], { env: { ...process.env, PORTA: String(PORTA) }, stdio: ['ignore', 'pipe', 'inherit'] });
  await new Promise((ok, ko) => { const t = setTimeout(() => ko(new Error('simulatore non partito')), 90000); sim.stdout.on('data', (d) => { if (/pronto/.test(d)) { clearTimeout(t); ok(); } }); });
  const entra = async (corpo) => { const r = await fetch(BASE + '/api/accesso', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(corpo) }); return r.headers.get('set-cookie')?.split(';')[0] || ''; };
  ck.admin = await entra({ codice: 'admin-test-0000' });
  const nuovo = async (nome, ruolo, permessi = {}) => { const r = (await chiama('admin', '/api/account', { nome, ruolo })).j; if (Object.keys(permessi).length) assert.equal((await chiama('admin', `/api/account/${r.account.id}`, permessi)).stato, 200); return [r.codice, r.account.id]; };
  let c;
  [c] = await nuovo('Paola Presidente', 'docente', { commissione: true }); ck.pres = await entra({ codice: c });
  [c, ck.idComm] = await nuovo('Carlo Commissario', 'docente', { commissione: true }); ck.comm = await entra({ codice: c });
  [c] = await nuovo('Aldo Autore', 'docente', { autore: true }); ck.aut = await entra({ codice: c });
  [c] = await nuovo('Ugo Estraneo', 'docente', { commissione: true }); ck.estr = await entra({ codice: c });
  [c] = await nuovo('Sara Studente', 'specializzando'); ck.spec = await entra({ codice: c });
});
after(() => { sim?.kill(); });

// importa un pacchetto come farebbe il browser (web/pacchetti.js): prepara, URL firmati, PUT dei file, fine
async function importa(chi, pacchetto, leggiFile, concorso = '') {
  const p = await chiama(chi, '/api/importa/prepara', { id: pacchetto.id, titolo: pacchetto.caso.titolo, ...(concorso ? { concorso } : {}) });
  if (p.stato !== 200) return p;
  const id = p.j.id, percorsi = pacchetto.file.map((f) => f.percorso);
  const u = await chiama(chi, `/api/importa/${id}/url`, { files: percorsi }); assert.equal(u.stato, 200, u.t);
  for (const f of percorsi) { const r = await fetch(new URL(u.j.urls[f], BASE), { method: 'PUT', body: leggiFile(f) }); assert.equal(r.status, 200); }
  const fine = await chiama(chi, `/api/importa/${id}/fine`, { caso: pacchetto.caso, serie: pacchetto.serie, file: pacchetto.file, impronta: 'a'.repeat(64), ...(concorso ? { concorso } : {}) });
  return { ...fine, id };
}
const pacchettoDa = (idDisco) => {
  const caso = JSON.parse(fs.readFileSync(path.join(CASI_DIR, idDisco, 'caso.json'), 'utf8')), serie = JSON.parse(fs.readFileSync(path.join(CASI_DIR, idDisco, 'serie.json'), 'utf8'));
  delete caso.fonte;   // come un caso inserito da un autore
  const files = serie.flatMap((s) => s.files);
  return { pacchetto: { id: idDisco, caso: { ...caso, id: idDisco }, serie, file: files.map((f) => ({ percorso: f, byte: fs.statSync(path.join(CASI_DIR, idDisco, f)).size })) },
    leggi: (f) => fs.readFileSync(path.join(CASI_DIR, idDisco, f)) };
};

test('regole pure: codici, tipi di correzione, voto, graduatoria con pari merito', () => {
  for (let i = 0; i < 500; i++) { assert.match(CC.nuovoCodice(6), CC.CODICE_CONC); assert.match(CC.nuovoCodice(8), CC.CODICE_CAND); }
  const x = { correzione: 'misto', casi: [{ tipo: 'referto', punti: 10 }, { punti: 5 }] };
  assert.equal(CC.tipoCaso(x, 0), 'referto'); assert.equal(CC.tipoCaso(x, 1), 'scelta');
  assert.equal(CC.tipoCaso({ ...x, correzione: 'strutturato' }, 1), 'strutturato');
  const tab = [{ compito: 'A', presente: true, totale: 10, voti: [] }, { compito: 'B', presente: true, totale: 12, voti: [] }, { compito: 'C', presente: true, totale: 10, voti: [] }, { compito: 'D', presente: false, totale: 0, voti: [] }];
  const g = CC.graduatoria(tab, 11);
  assert.deepEqual(g.map((r) => [r.compito, r.posizione, r.idoneo]), [['B', 1, true], ['A', 2, false], ['C', 2, false], ['D', null, false]]);
  assert.notEqual(CC.improntaVoti([{ compito: 'A', voti: [1, 2] }]), CC.improntaVoti([{ compito: 'A', voti: [1, 3] }]));
});

test('esportazione: solo casi degli autori, solo autori; il pacchetto si reimporta uguale', async () => {
  assert.equal((await chiama('aut', '/api/casi/caso-tcia-002/esporta')).stato, 403, 'archivio pubblico: non si esporta');
  const { pacchetto, leggi } = pacchettoDa('caso-tcia-002');
  assert.equal((await importa('spec', pacchetto, leggi)).stato, 403, 'gli studenti non importano');
  const imp = await importa('aut', pacchetto, leggi); assert.equal(imp.stato, 200, imp.t);
  assert.equal((await chiama('spec', `/api/casi/${imp.id}/esporta`)).stato, 403, 'gli studenti non esportano');
  assert.equal((await chiama('comm', `/api/casi/${imp.id}/esporta`)).stato, 403, 'online la commissione non esporta (on premise sì)');
  const e = await chiama('aut', `/api/casi/${imp.id}/esporta`); assert.equal(e.stato, 200, e.t);
  assert.equal(e.j.formato, 'radio-quiz-caso'); assert.equal(e.j.caso.anonimato, undefined, 'niente registro interno');
  assert.deepEqual(e.j.file.map((f) => [f.percorso, f.byte]), pacchetto.file.map((f) => [f.percorso, f.byte]));
  assert.ok(e.sc.some((c) => c.startsWith('qc=')), 'cookie per scaricare le immagini');
  assert.deepEqual(e.j.caso.opzioni.map((o) => o.corretta), pacchetto.caso.opzioni.map((o) => o.corretta));
  // file mancante: l'importazione non si chiude
  const p = await chiama('aut', '/api/importa/prepara', { id: 'prova-incompleta', titolo: 'x' });
  const f = await chiama('aut', `/api/importa/${p.j.id}/fine`, { caso: pacchetto.caso, serie: pacchetto.serie, file: pacchetto.file });
  assert.equal(f.stato, 400); assert.match(f.j.errore, /non arrivati/);
});

test('concorso completo: anonimato, prova, correzione, apertura delle buste, graduatoria', async () => {
  const chiavi = await K.generaChiavi();
  assert.equal((await chiama('aut', '/api/concorsi', { titolo: 'Concorso di prova', chiave: chiavi.pubblica })).stato, 403, 'serve il permesso «commissione»');
  const cr = await chiama('pres', '/api/concorsi', { titolo: 'Concorso dirigente medico radiologia', ente: 'Azienda di prova', chiave: chiavi.pubblica });
  assert.equal(cr.stato, 200, cr.t); const C = cr.j.codice; assert.match(C, CC.CODICE_CONC);
  assert.equal((await chiama('comm', `/api/concorsi/${C}`)).stato, 404, 'non ancora in commissione');
  assert.equal((await chiama('pres', `/api/concorsi/${C}/impostazioni`, { commissione: [ck.idComm], correzione: 'misto', strumenti: ['misure', 'mpr', 'pericoloso'], durata: 60, soglia: 6 })).stato, 200);
  const v = (await chiama('comm', `/api/concorsi/${C}`)).j; assert.deepEqual(v.strumenti, ['misure', 'mpr']); assert.equal(v.correzione, 'misto');
  assert.equal((await chiama('estr', `/api/concorsi/${C}`)).stato, 404, 'chi non è in commissione non lo vede');
  // due casi «sorteggiati» dal disco
  for (const d of ['caso-tcia-002', 'caso-tcia-001']) { const { pacchetto, leggi } = pacchettoDa(d); const r = await importa('comm', pacchetto, leggi, C); assert.equal(r.stato, 200, r.t); assert.match(r.id, /^conc-/); }
  let x = (await chiama('pres', `/api/concorsi/${C}`)).j; assert.equal(x.casi.length, 2);
  const [c0, c1] = x.casi;
  assert.equal((await chiama('pres', `/api/concorsi/${C}/impostazioni`, { casi: [{ id: c0.id, tipo: 'scelta', punti: 10 }, { id: c1.id, tipo: 'referto', punti: 20 }] })).stato, 200);
  // i casi del concorso non esistono per il resto della piattaforma, nemmeno per gli autori e l'amministratore
  for (const chi of ['aut', 'admin', 'pres']) {
    assert.ok(!(await chiama(chi, '/api/casi')).j.some((c) => c.id.startsWith('conc-')), chi);
    assert.equal((await chiama(chi, `/api/casi/${c0.id}`)).stato, 404, chi);
  }
  assert.equal((await chiama('aut', `/api/casi/${c0.id}/esporta`)).stato, 403);
  // candidati: il server riceve solo buste cifrate
  const persone = [{ cognome: 'Bianchi', nome: 'Anna', nascita: '1990-03-02' }, { cognome: 'Verdi', nome: 'Bruno', nascita: '1988-07-15' }, { cognome: 'Neri', nome: 'Carla', nascita: '1992-11-30' }];
  assert.equal((await chiama('pres', `/api/concorsi/${C}/candidati`, { buste: [persone[0]] })).stato, 400, 'dati in chiaro rifiutati');
  const ins = await chiama('comm', `/api/concorsi/${C}/candidati`, { buste: await Promise.all(persone.map((p) => K.sigilla(chiavi.pubblica, p))) });
  assert.equal(ins.stato, 200, ins.t); const acc = ins.j.codici.map((c) => c.accesso);
  x = (await chiama('pres', `/api/concorsi/${C}`)).j;
  assert.ok(!JSON.stringify(x).includes('Bianchi') && !JSON.stringify(x).includes('busta') && !JSON.stringify(x).includes('compito'), 'né nomi, né buste, né id dei compiti alla commissione');
  // prima dell'avvio il candidato non entra; il commissario non avvia
  assert.equal((await chiama('nessuno', '/api/concorsi/accesso', { concorso: C, codice: acc[0] })).stato, 409);
  assert.equal((await chiama('comm', `/api/concorsi/${C}/comando`, { azione: 'avvia' })).stato, 403);
  assert.equal((await chiama('pres', `/api/concorsi/${C}/comando`, { azione: 'avvia' })).stato, 200);
  assert.equal((await chiama('nessuno', '/api/concorsi/accesso', { concorso: C, codice: 'ZZZZZZZZ' })).stato, 404);
  // candidato 0: entra, legge i casi senza soluzioni, risponde
  const entraCand = async (nome, a) => { const r = await chiama('nessuno', '/api/concorsi/accesso', { concorso: C, codice: a.slice(0, 4) + '-' + a.slice(4).toLowerCase() }); assert.equal(r.stato, 200, r.t); ck[nome] = ''; conCookie(nome, r.sc); };
  await entraCand('k0', acc[0]); await entraCand('k1', acc[1]);
  let st = (await chiama('k0', '/api/concorsi/prova')).j; assert.equal(st.casi.length, 2); assert.deepEqual(st.strumenti, ['misure', 'mpr']);
  const caso0 = await chiama('k0', '/api/concorsi/prova/caso/0'); assert.equal(caso0.stato, 200);
  assert.ok(caso0.j.caso.opzioni.length > 0 && caso0.j.caso.opzioni.every((o) => !('corretta' in o) && !('nota' in o)));
  assert.equal(caso0.j.caso.spiegazione, undefined); assert.equal(caso0.j.caso.titolo_interno, undefined); assert.equal(caso0.j.caso.ia, false, 'senza «aiuti» niente IA');
  assert.ok(caso0.sc.some((c) => c.startsWith(`qo=`) && c.includes(`Path=/casi/${c0.id}`)), 'cookie delle immagini del caso');
  conCookie('k0', caso0.sc);
  const sj = await fetch(`${BASE}/casi/${c0.id}/serie.json`, { headers: { cookie: ck.k0 } }); assert.equal(sj.status, 200, 'il candidato vede le immagini del caso');
  assert.equal((await fetch(`${BASE}/casi/${c0.id}/serie.json`)).status, 403, 'senza cookie no');
  const caso1 = (await chiama('k0', '/api/concorsi/prova/caso/1')).j; assert.equal(caso1.tipo, 'referto'); assert.equal(caso1.caso.titolo, 'TC · Torace', 'titolo neutro, senza il reperto'); assert.equal(caso1.caso.opzioni.length, 0, 'nel referto nessuna opzione che suggerisca');
  const giuste = JSON.parse(fs.readFileSync(path.join(CASI_DIR, 'caso-tcia-002', 'caso.json'), 'utf8')).opzioni.map((o, i) => (o.corretta ? i : -1)).filter((i) => i >= 0);
  assert.equal((await chiama('k0', '/api/concorsi/prova/risposta', { idx: 0, scelte: giuste })).stato, 200);
  assert.equal((await chiama('k0', '/api/concorsi/prova/risposta', { idx: 1, referto: 'Reperti: nodulo polmonare. Conclusione: sospetta neoplasia.' })).stato, 200);
  assert.equal((await chiama('k1', '/api/concorsi/prova/risposta', { idx: 0, scelte: [giuste[0]] })).stato, 200);
  // lo stesso codice da un altro computer chiude la sessione precedente
  ck.k0b = ''; const r2 = await chiama('nessuno', '/api/concorsi/accesso', { concorso: C, codice: acc[0] }); conCookie('k0b', r2.sc);
  assert.equal((await chiama('k0', '/api/concorsi/prova')).stato, 401);
  st = (await chiama('k0b', '/api/concorsi/prova')).j; assert.deepEqual(st.casi.map((c) => c.risposto), [true, true]);
  assert.equal((await chiama('k0b', '/api/concorsi/prova/consegna', {})).stato, 200);
  assert.equal((await chiama('nessuno', '/api/concorsi/accesso', { concorso: C, codice: acc[0] })).stato, 409, 'dopo la consegna non si rientra');
  // durante la prova niente correzione; poi il presidente termina
  assert.equal((await chiama('comm', `/api/concorsi/${C}/correzione`)).stato, 409);
  assert.equal((await chiama('pres', `/api/concorsi/${C}/comando`, { azione: 'termina' })).stato, 200);
  assert.equal((await chiama('k1', '/api/concorsi/prova/risposta', { idx: 1, referto: 'tardi' })).stato, 409, 'a prova terminata non si risponde');
  // correzione: solo id dei compiti; il candidato 2 è assente
  const corr = (await chiama('comm', `/api/concorsi/${C}/correzione`)).j;
  assert.equal(corr.casi[0].compiti.length, 2, 'solo i presenti'); assert.ok(corr.casi.every((c) => c.compiti.every((k) => CC.CODICE_CAND.test(k.compito) && !acc.includes(k.compito))));
  const k0 = corr.casi[0].compiti.find((k) => k.voto === 10); assert.ok(k0, 'scelta multipla tutta giusta: 10 punti dalla chiave');
  assert.equal(corr.casi[1].compiti.find((k) => k.compito === k0.compito).voto, null, 'referto: voto solo della commissione');
  assert.equal(corr.mancanti, 1, 'un referto da correggere (l\'altro candidato non l\'ha scritto: 0)');
  assert.equal((await chiama('pres', `/api/concorsi/${C}/chiudi-correzione`, {})).stato, 409, 'non si chiude con voti mancanti');
  assert.equal((await chiama('comm', `/api/concorsi/${C}/voto`, { compito: k0.compito, idx: 1, voto: 25 })).stato, 400, 'oltre i punti del caso');
  assert.equal((await chiama('comm', `/api/concorsi/${C}/voto`, { compito: k0.compito, idx: 1, voto: null })).stato, 400, 'voto vuoto sul referto: rifiutato, non 0');
  assert.equal((await chiama('comm', `/api/concorsi/${C}/voto`, { compito: k0.compito, idx: 1, voto: 14.5 })).stato, 200);
  const k1c = corr.casi[0].compiti.find((k) => k.compito !== k0.compito).compito;
  assert.equal((await chiama('comm', `/api/concorsi/${C}/voto`, { compito: k1c, idx: 0, voto: 9 })).stato, 400, 'cambiare la chiave richiede la motivazione');
  assert.equal((await chiama('comm', `/api/concorsi/${C}/voto`, { compito: k1c, idx: 0, voto: 4, nota: 'opzione ambigua' })).stato, 200);
  // buste prima della chiusura: no
  assert.equal((await chiama('pres', `/api/concorsi/${C}/apri`, { chiave: chiavi.privata })).stato, 409);
  const ch = await chiama('pres', `/api/concorsi/${C}/chiudi-correzione`, {}); assert.equal(ch.stato, 200, ch.t); assert.match(ch.j.impronta, /^[0-9a-f]{64}$/);
  assert.equal((await chiama('comm', `/api/concorsi/${C}/voto`, { compito: k0.compito, idx: 1, voto: 20 })).stato, 409, 'voti chiusi');
  let g = (await chiama('comm', `/api/concorsi/${C}/graduatoria`)).j;
  assert.deepEqual(g.righe.map((r) => [r.posizione, r.totale, r.idoneo, !!r.assente]), [[1, 24.5, true, false], [2, 4, false, false], [null, 0, false, true]]);
  assert.ok(g.righe.every((r) => !r.anagrafica), 'prima dell\'apertura solo id dei compiti');
  // apertura delle buste: chiave sbagliata, commissario, poi presidente con la chiave giusta (con gli spazi della stampa)
  const altra = await K.generaChiavi();
  assert.equal((await chiama('pres', `/api/concorsi/${C}/apri`, { chiave: altra.privata })).stato, 400);
  assert.equal((await chiama('comm', `/api/concorsi/${C}/apri`, { chiave: chiavi.privata })).stato, 403);
  assert.equal((await chiama('pres', `/api/concorsi/${C}/apri`, { chiave: K.formattaChiave(chiavi.privata) })).stato, 200);
  g = (await chiama('pres', `/api/concorsi/${C}/graduatoria`)).j;
  assert.deepEqual(g.righe.map((r) => r.anagrafica?.cognome), ['Bianchi', 'Verdi', 'Neri'], 'ordine: chi ha consegnato tutto giusto, poi l\'altro, poi l\'assente');
  assert.ok(g.registro.some((r) => r.azione === 'Buste aperte') && g.registro.some((r) => r.azione === 'Correzione chiusa'));
});
