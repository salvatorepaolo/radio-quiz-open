/* Verifica di un'installazione on premise già avviata (Docker o no), dall'esterno, come farebbe un browser:
     node onprem/prova-installazione.mjs https://quiz.ospedale.it <CODICE_ADMIN>
   Crea un caso e uno specializzando DI PROVA (immagine sintetica, nessun dato reale), prova caricamento firmato,
   Fase 2 (checklist e controllo dell'anonimato), guardia delle immagini, risposta; poi cancella caso e account. */
const [B0, CODICE] = process.argv.slice(2);
if (!B0 || !CODICE) { console.error('uso: node prova-installazione.mjs <indirizzo> <codice amministratore>'); process.exit(2); }
const B = B0.replace(/\/$/, '');
let ok = 0, ko = 0;
const passo = (nome, cond, info = '') => { if (cond) { ok++; console.log('✓', nome); } else { ko++; console.log('✗', nome, info); } };
function utente() {
  const jar = new Map();
  return async (u, { corpo, metodo, testa = {}, grezzo } = {}) => {
    const r = await fetch(B + u, { method: metodo || (grezzo !== undefined ? 'PUT' : corpo !== undefined ? 'POST' : 'GET'), body: grezzo ?? (corpo !== undefined ? JSON.stringify(corpo) : undefined),
      headers: { ...(grezzo ? {} : { 'content-type': 'application/json' }), cookie: [...jar].map(([k, v]) => `${k}=${v}`).join('; '), ...testa } });
    for (const c of r.headers.getSetCookie?.() || []) { const [kv] = c.split(';'); const i = kv.indexOf('='); jar.set(kv.slice(0, i), kv.slice(i + 1)); }
    const buf = Buffer.from(await r.arrayBuffer()); let j = null; try { j = JSON.parse(buf.toString()); } catch {}
    return { stato: r.status, j, buf, h: r.headers };
  };
}
// DICOM sintetico minimo (TC 4×4, nessun dato del paziente)
function dicom() {
  const enc = (s) => [...Buffer.from(s)], el = (g, e, vr, v) => { let b = typeof v === 'number' ? [v & 255, v >> 8] : enc(v); if (b.length % 2) b.push(vr === 'UI' ? 0 : 32);
    return [g & 255, g >> 8, e & 255, e >> 8, ...enc(vr), ...(vr === 'OW' ? [0, 0, b.length & 255, b.length >> 8, 0, 0] : [b.length & 255, b.length >> 8]), ...b]; };
  const px = Buffer.alloc(32, 7).toString('latin1');
  const c = [el(8, 0x16, 'UI', '1.2.840.10008.5.1.4.1.1.2'), el(8, 0x18, 'UI', '1.2.3.9.' + Date.now()), el(8, 0x60, 'CS', 'CT'), el(0x20, 0x0d, 'UI', '1.2.3.9.1'), el(0x20, 0x0e, 'UI', '1.2.3.9.2'),
    el(0x28, 2, 'US', 1), el(0x28, 4, 'CS', 'MONOCHROME2'), el(0x28, 0x10, 'US', 4), el(0x28, 0x11, 'US', 4), el(0x28, 0x100, 'US', 16), el(0x28, 0x101, 'US', 12), el(0x28, 0x102, 'US', 11), el(0x28, 0x103, 'US', 0),
    [0xe0, 0x7f, 0x10, 0x00, ...enc('OW'), 0, 0, 32, 0, 0, 0, ...Buffer.from(px, 'latin1')]].flat();
  const meta = el(2, 0x10, 'UI', '1.2.840.10008.1.2.1');
  return Buffer.from([...Buffer.alloc(128), ...enc('DICM'), ...meta, ...c]);
}
const ID = 'caso-prova-installazione', IMG = 'serie/s1/img_00001.dcm';
const admin = utente(), stud = utente();
try {
  passo('salute del server', (await admin('/salute')).stato === 200);
  const p = await admin('/'); passo('pagina del sito con le intestazioni di sicurezza', p.stato === 200 && /connect-src/.test(p.h.get('content-security-policy') || ''));
  const ist = (await admin('/api/istanza')).j; passo(`piattaforma «${ist?.nome || '?'}» in modalità azienda${ist?.ad ? ', con Active Directory' : ''}`, ist?.modo === 'azienda');
  passo('accesso dell\'amministratore', (await admin('/api/accesso', { corpo: { codice: CODICE } })).stato === 200);
  const acc = await admin('/api/account', { corpo: { nome: 'Prova Installazione', ruolo: 'specializzando' } });
  passo('account di prova', acc.stato === 200 && (await stud('/api/accesso', { corpo: { codice: acc.j.codice } })).stato === 200);
  const u = await admin(`/api/casi/${ID}/caricamento`, { corpo: { files: ['serie.json', IMG], condizioni: true } });
  passo('URL firmati per il caricamento', u.stato === 200, JSON.stringify(u.j));
  const DCM = dicom();
  passo('caricamento dell\'immagine e di serie.json', (await admin(u.j.urls[IMG], { grezzo: DCM })).stato === 200
    && (await admin(u.j.urls['serie.json'], { grezzo: JSON.stringify([{ descrizione: 'TC di prova', files: [IMG] }]) })).stato === 200);
  passo('caso in bozza con la checklist di anonimato', (await admin(`/api/casi/${ID}`, { corpo: { titolo: 'Prova installazione', opzioni: [], registro: { checklist: ['anteprime', 'testo', 'testi', 'autorizzazione'], file: 1, serie: 1 } } })).stato === 200);
  const pub = { titolo: 'Prova installazione', visibile: true, domanda: 'Prova', opzioni: [{ testo: 'Sì', corretta: true }, { testo: 'No' }] };
  passo('pubblicazione bloccata senza controllo dell\'anonimato', (await admin(`/api/casi/${ID}`, { corpo: pub })).stato === 400);
  passo('controllo registrato e caso pubblicato', (await admin(`/api/casi/${ID}/anonimato`, { corpo: { esito: 'ok', file: 1, immagini: 1, conferma: true } })).stato === 200
    && (await admin(`/api/casi/${ID}`, { corpo: pub })).stato === 200);
  passo('immagine negata senza il cookie del caso', (await stud(`/casi/${ID}/${IMG}`)).stato === 403);
  await stud(`/api/casi/${ID}`);
  const im = await stud(`/casi/${ID}/${IMG}`); passo('immagine con il cookie del caso, identica', im.stato === 200 && im.buf.equals(DCM));
  passo('richiesta parziale (Range)', (await stud(`/casi/${ID}/${IMG}`, { testa: { range: 'bytes=128-131' } })).buf.toString() === 'DICM');
  passo('risposta dello specializzando salvata', (await stud(`/api/casi/${ID}/risposta`, { corpo: { scelte: [0], sicurezza: {}, dettagli: {} } })).stato === 200);
} catch (e) { ko++; console.log('✗ errore:', e.message); }
finally {
  const e1 = await admin(`/api/casi/${ID}/elimina`, { corpo: { conferma: ID } }).catch(() => ({}));
  const lista = (await admin('/api/account').catch(() => ({}))).j, mio = (Array.isArray(lista) ? lista : lista?.account || []).find((a) => a.nome === 'Prova Installazione');
  if (mio) await admin(`/api/account/${mio.id}/elimina`, { corpo: {} }).catch(() => {});
  console.log(e1.stato === 200 && mio ? '✓ caso e account di prova cancellati' : '• pulizia: controlla in Gestione che caso e account di prova non siano rimasti');
  console.log(`\n${ok} controlli superati, ${ko} non superati`);
  process.exit(ko ? 1 : 0);
}
