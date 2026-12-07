// Prova senza registrazione, revisione dei casi, caso della settimana per email e visite senza robot (27/11/2026),
// attraverso il simulatore (casi veri di casi-free in memoria: niente viene scritto sui file). Nomi inventati.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { portaLibera } from './porta.mjs';
const QUI = path.dirname(fileURLToPath(import.meta.url));
const L = await import(pathToFileURL(path.join(QUI, '../api/logica.mjs')).href);
const PORTA = await portaLibera(), BASE = `http://localhost:${PORTA}`, SEG = 'segreto-dei-test';
let sim; const ck = { nessuno: '' };
const chiama = async (chi, url, corpo, extra = {}) => {
  const r = await fetch(BASE + url, { method: corpo ? 'POST' : 'GET', redirect: 'manual', headers: { 'content-type': 'application/json', ...(ck[chi] ? { cookie: ck[chi] } : {}), ...extra }, body: corpo ? JSON.stringify(corpo) : undefined });
  const t = await r.text(); let j = null; try { j = JSON.parse(t); } catch {}
  return { stato: r.status, j, t, cookie: r.headers.get('set-cookie') || '' };
};
const PROVA = 'caso-tcia-001', ALTRO = 'caso-tcia-005', DA_RIVEDERE = 'caso-tcia-166';
before(async () => {
  sim = spawn(process.execPath, [path.join(QUI, 'simulatore.mjs')], { env: { ...process.env, PORTA: String(PORTA) }, stdio: ['ignore', 'pipe', 'inherit'] });
  await new Promise((ok, ko) => { const t = setTimeout(() => ko(new Error('simulatore non partito')), 90000); sim.stdout.on('data', (d) => { if (/pronto/.test(d)) { clearTimeout(t); ok(); } }); });
  const entra = async (corpo) => { const r = await fetch(BASE + '/api/accesso', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(corpo) }); return r.headers.get('set-cookie')?.split(';')[0] || ''; };
  ck.admin = await entra({ codice: 'admin-test-0000' });
  const nuovo = async (nome, extra = {}) => (await chiama('admin', '/api/account', { nome, ...extra })).j;
  const doc = await nuovo('Dora Prova', { ruolo: 'docente', autore: true }); ck.doc = await entra({ codice: doc.codice }); ck.docId = (await chiama('admin', '/api/account')).j.find((a) => a.nome === 'Dora Prova').id;
  ck.spec = await entra({ codice: (await nuovo('Spe Prova', { ruolo: 'specializzando' })).codice });
});
after(() => { sim?.kill(); });

test('regole pure: robot, motivo della revisione, nota dopo la revisione', () => {
  for (const ua of ['Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) HeadlessChrome/131.0.0.0 Safari/537.36', 'Googlebot/2.1', 'curl/8.4.0'])
    assert.ok(L.ROBOT.test(ua), ua);
  for (const ua of ['Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 Version/18.1 Mobile/15E148 Safari/604.1', 'Mozilla/5.0 (Windows NT 10.0) Chrome/131.0 Safari/537.36', ''])
    assert.ok(!L.ROBOT.test(ua), ua);
  assert.equal(L.motivoRevisione({ nota_docente: 'Caso creato da Claude. NON ancora rivisto dal medico.' }), 'non ancora rivisto dal medico');
  assert.equal(L.motivoRevisione({ nota_docente: 'Misura da verificare.' }), 'dubbi aperti nella nota');
  assert.equal(L.motivoRevisione({ nota_docente: 'Misura da verificare. Confermato dal docente.' }), '');
  assert.equal(L.motivoRevisione({ nota_docente: 'NON ancora rivisto dal medico.', revisione: { esito: 'confermato' } }), '');
  assert.equal(L.motivoRevisione({ nota_docente: '', revisione: { esito: 'da-correggere' } }), 'correzioni chieste dal revisore');
  const n = L.notaDopoRevisione('Creato da Claude. NON ancora rivisto dal medico. Fonte X.', 'confermato', 'Dora Prova', '2026-11-27 18:05');
  assert.match(n, /Rivisto dal medico \(Dora Prova\) il 27\/11\/2026\. Fonte X\./); assert.doesNotMatch(n, /NON ancora/);
  assert.match(n, /\[revisione 27\/11\/2026\] Confermato dal docente Dora Prova\./);
  assert.equal(L.controlliCaso({ opzioni: [{ testo: 'a', corretta: true, tipo: 'principale' }, { testo: 'b', corretta: false }], nota_docente: 'da verificare\n' + n.split('\n').pop() }).includes('nota: da verificare'), false);
  const c = L.notaDopoRevisione('NON ancora rivisto dal medico.', 'da-correggere', 'Dora Prova', '2026-11-27 18:05', 'il lato è sbagliato');
  assert.match(c, /NON ancora rivisto/); assert.match(c, /da correggere: il lato è sbagliato$/);
});

test('caso della settimana per email: solo a chi lo chiede, una volta per caso, solo nella sua settimana', async () => {
  const acc = [{ id: 'a1', nome: 'Ada', email: 'a@x.it', settimana: true }, { id: 'a2', nome: 'Bea', email: 'b@x.it' },
    { id: 'a3', nome: 'Cleo', email: 'c@x.it', settimana: true, settimanaInviata: '2026-11-23' }, { id: 'a4', nome: 'Dino', email: 'd@x.it', settimana: true, stato: 'attesa' }];
  const posta = [], scritti = [];
  const cfg = { segreto: SEG, indirizzo: 'https://radio-quiz.it', inviaEmail: async (a, o, c) => { posta.push({ a, o, c }); },
    magazzino: { elencoAccount: async () => acc, scriviAccount: async (a) => { scritti.push(a); } } };
  const sett = async () => [{ da: '2026-11-16', id: 'caso-tcia-001', titolo: 'Vecchio' }, { da: '2026-11-23', id: 'caso-tcia-005', titolo: 'TC del torace' }, { da: '2026-11-30', id: 'caso-tcia-007', titolo: 'Futuro' }];
  assert.equal(await L.emailSettimana(cfg, new Date('2026-11-27T08:00:00Z'), sett), 1);
  assert.equal(posta.length, 1); assert.equal(posta[0].a, 'a@x.it'); assert.match(posta[0].o, /TC del torace/);
  assert.match(posta[0].c.testo, /#\/caso\/caso-tcia-005/); assert.match(posta[0].c.testo, new RegExp(`/api/settimana/esci\\?u=a1&t=${L.firmaSettimana(SEG, 'a1')}`));
  assert.equal(scritti[0].settimanaInviata, '2026-11-23');
  posta.length = 0;
  assert.equal(await L.emailSettimana(cfg, new Date('2026-12-07T08:00:00Z'), async () => [{ da: '2026-11-23', id: 'caso-tcia-005', titolo: 'x' }]), 0, 'dopo la sua settimana: niente');
  assert.equal(await L.emailSettimana({ ...cfg, istanza: { modo: 'azienda' } }, new Date('2026-11-27T08:00:00Z'), sett), 0, 'mai nelle aziende');
  assert.equal(posta.length, 0);
});

test('senza accesso: solo i casi di prova, correzione senza salvataggio, nient\'altro', async () => {
  const p0 = (await chiama('nessuno', '/api/prova')).j;
  assert.ok(!p0.casi.some((c) => c.id === PROVA)); assert.ok(p0.casi.some((c) => c.id === p0.giorno) || !p0.casi.length);
  assert.equal((await chiama('nessuno', `/api/casi/${PROVA}`)).stato, 401, 'prima di essere segnato è chiuso');
  // l'amministratore lo segna come caso di prova
  const completo = (await chiama('admin', `/api/casi/${PROVA}/completo`)).j;
  assert.equal((await chiama('admin', `/api/casi/${PROVA}`, { ...completo, prova: true })).stato, 200);
  const p = (await chiama('nessuno', '/api/prova')).j;
  assert.ok(p.casi.some((c) => c.id === PROVA)); assert.equal(p.casi.length, p0.casi.length + 1); assert.ok(p.casi.some((c) => c.id === p.giorno));
  assert.ok(p.casi.every((c) => !('spiegazione' in c) && !('opzioni' in c)));
  const c = await chiama('nessuno', `/api/casi/${PROVA}`);
  assert.equal(c.stato, 200); assert.equal(c.j.id, PROVA);
  for (const k of ['spiegazione', 'vista', 'titolo_interno', 'nota_docente', 'esito_clinico']) assert.ok(!(k in c.j), k);
  assert.ok(c.j.opzioni.every((o) => !('corretta' in o)));
  assert.match(c.cookie, new RegExp(`^qo=.*Path=/casi/${PROVA}`), 'cookie «qo» delle immagini del solo caso');
  // guardia delle immagini (la stessa di CloudFront): «qo» apre il caso di prova senza accesso, nient'altro
  const qo = c.cookie.split(';')[0];
  const img = async (caso, cookie) => (await fetch(`${BASE}/casi/${caso}/serie.json`, { headers: cookie ? { cookie } : {} })).status;
  assert.equal(await img(PROVA, qo), 200); assert.equal(await img(PROVA, ''), 403);
  assert.equal(await img(ALTRO, qo.replace(PROVA, ALTRO)), 403, 'il cookie non vale per un altro caso');
  const qcStudente = (await chiama('spec', `/api/casi/${ALTRO}`)).cookie.split(';')[0];
  assert.match(qcStudente, /^qc=/); assert.equal(await img(ALTRO, qcStudente), 403, 'il «qc» di uno studente senza la sessione non apre');
  assert.equal(await img(ALTRO, `${qcStudente}; ${ck.spec}`), 200);
  assert.equal(await img(ALTRO, qcStudente.replace(/^qc=/, 'qo=')), 403, 'un «qc» rinominato «qo» non vale (firma diversa)');
  const prima = (await chiama('admin', '/api/statistiche')).j.risposte.totale;
  const r = await chiama('nessuno', `/api/casi/${PROVA}/risposta`, { scelte: [0], dettagli: { tempo: 40 } });
  assert.equal(r.stato, 200); assert.equal(r.j.ospite, true); assert.ok(Number.isFinite(r.j.punteggio)); assert.ok(!r.j.gioco);
  assert.equal((await chiama('admin', '/api/statistiche')).j.risposte.totale, prima, 'la risposta dell\'ospite non si salva');
  for (const [u, corpo] of [[`/api/casi/${ALTRO}`], [`/api/casi/${ALTRO}/risposta`, { scelte: [0] }], ['/api/casi'], [`/api/casi/${PROVA}/completo`],
    [`/api/casi/${PROVA}`, { ...completo, titolo: 'cambiato' }], [`/api/casi/${PROVA}/atteso`], [`/api/casi/${PROVA}/errore`], ['/api/io'], ['/api/io/progressi'], ['/api/revisione/casi']])
    assert.equal((await chiama('nessuno', u, corpo)).stato, 401, u);
  // un autore che salva il caso non toglie la prova (la decide l'amministratore)
  const perAutore = (await chiama('doc', `/api/casi/${PROVA}/completo`)).j;
  assert.equal((await chiama('doc', `/api/casi/${PROVA}`, { ...perAutore, prova: false })).stato, 200);
  assert.equal((await chiama('admin', `/api/casi/${PROVA}/completo`)).j.prova, true);
  // dashboard: casi di prova aperti e risolti nell'imbuto
  const t = (await chiama('admin', '/api/statistiche/traffico/7')).j;
  assert.ok(t.imbuto.provaApri >= 1 && t.imbuto.prova >= 1, JSON.stringify(t.imbuto));
  for (const k of ['visite', 'iscrizioni', 'primoCaso', 'tornati']) assert.ok(Number.isInteger(t.imbuto[k]), k);
});

test('visite: i browser automatici non si contano', async () => {
  const sess = async () => (await chiama('admin', '/api/statistiche/traffico/7')).j.imbuto.visite;
  const v0 = await sess();
  assert.equal((await chiama('nessuno', '/api/visita', { p: 'elenco', s: 1 }, { 'user-agent': 'Mozilla/5.0 HeadlessChrome/131.0' })).j.robot, true);
  assert.equal(await sess(), v0);
  await chiama('nessuno', '/api/visita', { p: 'elenco', s: 1 }, { 'user-agent': 'Mozilla/5.0 (iPhone) Safari/604.1' });
  assert.equal(await sess(), v0 + 1);
});

test('revisione dei casi: solo il revisore, conferma e richiesta di correzione restano nel caso', async () => {
  assert.equal((await chiama('doc', '/api/revisione/casi')).stato, 403, 'autore ma non revisore');
  assert.equal((await chiama('spec', '/api/revisione/casi')).stato, 403);
  assert.equal((await chiama('spec', `/api/casi/${DA_RIVEDERE}/revisione`, { esito: 'confermato' })).stato, 403);
  assert.equal((await chiama('admin', `/api/account/${ck.docId}`, { revisore: true })).stato, 200);
  assert.equal((await chiama('admin', '/api/account')).j.find((a) => a.id === ck.docId).revisore, true);
  assert.equal((await chiama('doc', '/api/io')).j.revisore, true);
  const l = (await chiama('doc', '/api/revisione/casi')).j;
  const voce = l.daRivedere.find((c) => c.id === DA_RIVEDERE);
  assert.ok(voce, 'il 166 è da rivedere'); assert.equal(voce.motivo, 'non ancora rivisto dal medico'); assert.ok(voce.titolo_interno);
  assert.equal((await chiama('doc', `/api/casi/${DA_RIVEDERE}/revisione`, { esito: 'da-correggere' })).stato, 400, 'serve la nota');
  assert.equal((await chiama('doc', `/api/casi/${DA_RIVEDERE}/revisione`, { esito: 'boh' })).stato, 400);
  assert.equal((await chiama('doc', `/api/casi/${DA_RIVEDERE}/revisione`, { esito: 'da-correggere', nota: 'Il seno costofrenico è <b>libero</b>' })).stato, 200);
  let c = (await chiama('admin', `/api/casi/${DA_RIVEDERE}/completo`)).j;
  assert.equal(c.revisione.esito, 'da-correggere'); assert.equal(c.revisione.da, 'Dora Prova'); assert.doesNotMatch(c.revisione.nota, /</);
  assert.equal((await chiama('doc', '/api/revisione/casi')).j.daRivedere.find((x) => x.id === DA_RIVEDERE).motivo, 'correzioni chieste dal revisore');
  assert.equal((await chiama('doc', `/api/casi/${DA_RIVEDERE}/revisione`, { esito: 'confermato' })).stato, 200);
  c = (await chiama('admin', `/api/casi/${DA_RIVEDERE}/completo`)).j;
  assert.equal(c.revisione.esito, 'confermato'); assert.match(c.nota_docente, /Rivisto dal medico \(Dora Prova\)/); assert.doesNotMatch(c.nota_docente, /NON ancora rivist/);
  const dopo = (await chiama('doc', '/api/revisione/casi')).j;
  assert.ok(!dopo.daRivedere.some((x) => x.id === DA_RIVEDERE)); assert.equal(dopo.rivisti[0].id, DA_RIVEDERE);
  // la revisione resta quando un autore salva il caso
  assert.equal((await chiama('doc', `/api/casi/${DA_RIVEDERE}`, { ...c, revisione: { esito: 'falso' } })).stato, 200);
  assert.equal((await chiama('admin', `/api/casi/${DA_RIVEDERE}/completo`)).j.revisione.esito, 'confermato');
  // 7/12: autore e revisore sono permessi indipendenti: tolto l'autore, resta revisore
  assert.equal((await chiama('admin', `/api/account/${ck.docId}`, { autore: false })).stato, 200);
  assert.equal((await chiama('admin', '/api/account')).j.find((a) => a.id === ck.docId).revisore, true);
  assert.equal((await chiama('doc', '/api/revisione/casi')).stato, 200);
});

test('revisore e autore anche senza essere docenti (7/12)', async () => {
  const spec = (await chiama('admin', '/api/account')).j.find((a) => a.nome === 'Spe Prova');
  assert.equal(spec.ruolo, 'specializzando');
  assert.equal((await chiama('admin', `/api/account/${spec.id}`, { revisore: true })).stato, 200);
  const io = (await chiama('spec', '/api/io')).j;
  assert.equal(io.revisore, true); assert.equal(io.autore, false); assert.equal(io.ruolo, 'specializzando');
  assert.equal((await chiama('spec', '/api/revisione/casi')).stato, 200, 'revisore non docente');
  assert.equal((await chiama('admin', `/api/account/${spec.id}`, { autore: true })).stato, 200);
  const io2 = (await chiama('spec', '/api/io')).j;
  assert.equal(io2.autore, true); assert.equal(io2.ruolo, 'specializzando', 'resta specializzando');
  assert.equal((await chiama('spec', `/api/casi/${PROVA}/completo`)).stato, 200, 'autore non docente legge il caso completo');
  assert.equal((await chiama('admin', `/api/account/${spec.id}`, { autore: false, revisore: false })).stato, 200);
  assert.equal((await chiama('spec', '/api/revisione/casi')).stato, 403);
});

test('caso della settimana: scelta nel profilo e disiscrizione dal link', async () => {
  assert.equal((await chiama('spec', '/api/io')).j.settimana, false, 'spento di base');
  assert.equal((await chiama('spec', '/api/io/profilo', { settimana: true })).stato, 200);
  const io = (await chiama('spec', '/api/io')).j; assert.equal(io.settimana, true);
  assert.equal((await chiama('nessuno', `/api/settimana/esci?u=${io.id}&t=${'0'.repeat(24)}`)).stato, 400);
  const r = await chiama('nessuno', `/api/settimana/esci?u=${io.id}&t=${L.firmaSettimana(SEG, io.id)}`);
  assert.equal(r.stato, 200); assert.match(r.t, /Non riceverai più/);
  assert.equal((await chiama('spec', '/api/io')).j.settimana, false);
});

test('provenienza: visite e iscrizioni per canale, solo categorie note o etichette pulite', async () => {
  assert.equal(L.origineDaHost('l.instagram.com'), 'instagram'); assert.equal(L.origineDaHost('www.google.it'), 'google'); assert.equal(L.origineDaHost('lnkd.in'), 'linkedin');
  assert.equal(L.origineDaHost('blog.qualcuno.it'), 'altro-sito'); assert.equal(L.origineDaHost(''), '');
  assert.equal(L.pulisciOrigine('Insta Gram!<b>'), 'instagramb');
  const prov = async () => (await chiama('admin', '/api/statistiche/traffico/7')).j.provenienze;
  await chiama('nessuno', '/api/visita', { p: 'elenco', s: 1, o: 'linkedin' }, { 'user-agent': 'Mozilla/5.0 (iPhone) Safari/604.1' });
  await chiama('nessuno', '/api/visita', { p: 'elenco', s: 0, o: 'linkedin' }, { 'user-agent': 'Mozilla/5.0 (iPhone) Safari/604.1' });   // non è la prima pagina: non conta
  await chiama('nessuno', '/api/visita', { p: 'elenco', s: 1, o: 'https://evil.example/x' }, { 'user-agent': 'Mozilla/5.0 Safari/604.1' });   // non valida: ignorata
  await chiama('nessuno', '/api/visita', { p: 'elenco', s: 1, o: 'linkedin' }, { 'user-agent': 'HeadlessChrome/131' });   // robot
  const r = await chiama('nessuno', '/api/iscrizione', { nome: 'Lia Prova', email: `lia${Date.now()}@example.com`, password: 'prova-sicura-2026', categoria: 'specializzando', privacy: true, maggiorenne: true, da: 'linkedin' });   // gitleaks:allow (account di prova sul simulatore)
  assert.equal(r.stato, 200, r.t);
  const l = await prov(), li = l.find((x) => x.da === 'linkedin');
  assert.deepEqual(li, { da: 'linkedin', visite: 1, iscrizioni: 1 }); assert.ok(!l.some((x) => /evil|http/.test(x.da)));
});

test('link dei casi per i social (/c/<caso>): anteprima del caso di prova, generica per gli altri, rimando con la provenienza', async () => {
  const pag = async (u, h = {}) => { const r = await fetch(BASE + u, { headers: h, redirect: 'manual' }); return { stato: r.status, t: await r.text(), tipo: r.headers.get('content-type') }; };
  const a = await pag('/c/caso-tcia-094?da=linkedin');
  assert.equal(a.stato, 200); assert.match(a.tipo, /text\/html/);
  assert.match(a.t, /og:image" content="[^"]*\/img\/condividi\/caso-tcia-094\.jpg"/); assert.match(a.t, /og:title" content="RX polso destro dopo trauma/);
  assert.match(a.t, /url=[^"]*\/\?da=linkedin#\/caso\/caso-tcia-094/);
  assert.match((await pag('/c/caso-tcia-094', { referer: 'https://www.google.com/' })).t, /\?da=google#/);
  assert.match((await pag('/c/caso-tcia-094')).t, /\?da=link-caso#/);
  assert.match((await pag('/c/caso-tcia-094?da=<script>')).t, /\?da=script#/);
  const b = await pag(`/c/${ALTRO}`);   // caso non di prova: niente titolo, domanda o immagine del caso
  assert.equal(b.stato, 200); assert.match(b.t, /img\/condivisione\.jpg/); assert.doesNotMatch(b.t, /img\/condividi\//);
  const tit = (await chiama('admin', `/api/casi/${ALTRO}/completo`)).j.titolo; assert.ok(!b.t.includes(tit));
  // 7/12: /c/caso = il caso dell'ultimo spot (link fisso delle bio), con la provenienza
  const { CASO_SPOT } = await import(pathToFileURL(path.join(QUI, '../api/spot.mjs')).href);
  const sp = await pag('/c/caso?da=instagram'); assert.equal(sp.stato, 200);
  assert.match(sp.t, new RegExp(`url=[^"]*/\\?da=instagram#/caso/${CASO_SPOT}`)); assert.match(sp.t, /img\/condividi\//);
  assert.equal((await pag('/c/caso-inesistente-999')).stato, 404); assert.equal((await pag('/c/..%2Fapi')).stato, 404);
  const p = (await chiama('nessuno', '/api/prova')).j; assert.ok(p.casi.every((c) => typeof c.domanda === 'string'));
});

// 2/12/2026: promemoria con un caso nuovo dopo 3 giorni di assenza, solo a chi l'ha chiesto, uno per assenza
test('promemoria dopo 3 giorni: solo a chi lo chiede, uno per assenza, un caso non ancora fatto e facile', async () => {
  const acc = [
    { id: 'r1', nome: 'Ada', email: 'a@x.it', richiamo: true, ultimoAccesso: '2026-11-28 10:00' },                         // assente da 4 giorni: sì
    { id: 'r2', nome: 'Bea', email: 'b@x.it', richiamo: true, ultimoAccesso: '2026-12-01 10:00' },                         // ieri: no
    { id: 'r3', nome: 'Cleo', email: 'c@x.it', ultimoAccesso: '2026-11-20 10:00' },                                         // non l'ha chiesto
    { id: 'r4', nome: 'Dino', email: 'd@x.it', richiamo: true, ultimoAccesso: '2026-11-20 10:00', richiamoInviato: '2026-11-20 10:00' },   // già avvisato per questa assenza
    { id: 'r5', nome: 'Ezio', email: 'e@x.it', richiamo: true, ultimoAccesso: '2026-11-20 10:00', richiamoInviato: '2026-11-10 09:00' },   // tornato e risparito: sì
    { id: 'r6', nome: 'Fede', email: 'f@x.it', richiamo: true, stato: 'attesa', creato: '2026-11-20 10:00' },
    { id: 'r7', nome: 'Gino', email: 'g@x.it', richiamo: true, attivo: false, ultimoAccesso: '2026-11-20 10:00' }];
  const casi = [{ id: 'caso-tm', titolo: 'TC difficile', modalita: 'TC', difficolta: 'Avanzato' }, { id: 'caso-rb', titolo: 'RX facile', modalita: 'RX', difficolta: 'Base' },
    { id: 'caso-rb2', titolo: 'RX facile 2', modalita: 'RX', difficolta: 'Base' }, { id: 'caso-bz', titolo: 'Bozza', modalita: 'RX', difficolta: 'Base', visibile: false }];
  const posta = [], scritti = [];
  const cfg = { segreto: SEG, indirizzo: 'https://radio-quiz.it/', inviaEmail: async (a, o, c) => { posta.push({ a, o, c }); },
    magazzino: { elencoAccount: async () => acc, scriviAccount: async (a) => { scritti.push(a); }, elencoCasi: async () => casi,
      risultati: async () => [{ account: 'r1', caso: 'caso-rb' }, { account: 'r3', caso: 'caso-rb2' }] } };
  assert.equal(await L.emailRichiamo(cfg, new Date('2026-12-02T06:00:00Z')), 2);
  assert.deepEqual(posta.map((p) => p.a), ['a@x.it', 'e@x.it']);
  assert.match(posta[0].c.testo, /#\/caso\/caso-rb2/, 'Ada ha già fatto caso-rb: le tocca la seconda RX facile');
  assert.match(posta[1].c.testo, /#\/caso\/caso-rb\b/);
  assert.match(posta[0].c.testo, new RegExp(`/api/richiamo/esci\\?u=r1&t=${L.firmaSettimana(SEG, 'r1', 'richiamo')}`));
  assert.notEqual(L.firmaSettimana(SEG, 'r1', 'richiamo'), L.firmaSettimana(SEG, 'r1'), 'le due disiscrizioni hanno firme diverse');
  assert.deepEqual(scritti.map((a) => [a.id, a.richiamoInviato]), [['r1', '2026-11-28 10:00'], ['r5', '2026-11-20 10:00']]);
  assert.equal(await L.emailRichiamo({ ...cfg, istanza: { modo: 'azienda' } }, new Date('2026-12-02T06:00:00Z')), 0, 'mai nelle aziende');
});

test('promemoria: scelta nel profilo e disiscrizione dal link, separata dal caso della settimana', async () => {
  assert.equal((await chiama('spec', '/api/io')).j.richiamo, false, 'spento di base');
  assert.equal((await chiama('spec', '/api/io/profilo', { settimana: true, richiamo: true })).stato, 200);
  const io = (await chiama('spec', '/api/io')).j; assert.equal(io.richiamo, true); assert.equal(io.settimana, true);
  assert.equal((await chiama('nessuno', `/api/richiamo/esci?u=${io.id}&t=${L.firmaSettimana(SEG, io.id)}`)).stato, 400, 'la firma del caso della settimana non vale qui');
  const r = await chiama('nessuno', `/api/richiamo/esci?u=${io.id}&t=${L.firmaSettimana(SEG, io.id, 'richiamo')}`);
  assert.equal(r.stato, 200); assert.match(r.t, /promemoria/);
  const dopo = (await chiama('spec', '/api/io')).j; assert.equal(dopo.richiamo, false); assert.equal(dopo.settimana, true, 'il caso della settimana resta');
  await chiama('spec', '/api/io/profilo', { settimana: false });
});
