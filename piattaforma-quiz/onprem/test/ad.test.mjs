// Active Directory (onprem/ad.mjs) contro un AD finto (ad-finto.mjs): credenziali, gruppi annidati, ruoli, filtri
// protetti dall'iniezione, password vuota rifiutata, solo LDAPS salvo prova esplicita, controller irraggiungibile.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { creaAD, escapeFiltro } from '../ad.mjs';
import { avviaADFinto, ENV_AD, UTENTI } from './ad-finto.mjs';
let ad, finto;
before(async () => { finto = await avviaADFinto(); ad = creaAD(ENV_AD(finto.url)); });
after(() => finto?.chiudi());

test('configurazione: solo ldaps:// (salvo AD_SENZA_TLS=1 nelle prove), base DN e almeno un gruppo obbligatori', () => {
  assert.equal(creaAD({}), null, 'senza AD_URL nessun accesso di dominio');
  assert.throws(() => creaAD({ ...ENV_AD('ldap://dc.ospedale.test'), AD_SENZA_TLS: '' }), /ldaps/);
  assert.throws(() => creaAD({ ...ENV_AD('ldaps://dc'), AD_BASE_DN: '' }), /AD_BASE_DN/);
  assert.throws(() => creaAD({ AD_URL: 'ldaps://dc', AD_BASE_DN: 'DC=x' }), /gruppo/);
  assert.equal(creaAD(ENV_AD('ldaps://dc.ospedale.test')).esempio, 'nome.cognome@ospedale.test');
});

test('ruoli dai gruppi, anche annidati; il gruppo più alto vince; senza gruppo nessun ruolo', async () => {
  assert.deepEqual(await ad.verifica('mario.rossi', UTENTI['mario.rossi'].pw), { id: 'mario.rossi@ospedale.test', nome: 'Mario Rossi', email: 'mario.rossi@ospedale.test', ruolo: 'specializzando' });
  assert.equal((await ad.verifica('anna.bianchi@ospedale.test', UTENTI['anna.bianchi'].pw)).ruolo, 'docente', 'Radiologia ⊂ Quiz-Docenti');
  assert.equal((await ad.verifica('OSPEDALE\\carlo.verdi', UTENTI['carlo.verdi'].pw)).ruolo, 'autore');
  assert.equal((await ad.verifica('luca.neri', UTENTI['luca.neri'].pw)).ruolo, null);
});

test('credenziali sbagliate, password vuota, nomi strani: nessun accesso (e nessun bind anonimo)', async () => {
  assert.equal(await ad.verifica('mario.rossi', 'sbagliata'), null);
  const bindPrima = finto.registro.bind.length;
  assert.equal(await ad.verifica('mario.rossi', ''), null);
  assert.equal(await ad.verifica('', 'x'), null);
  assert.equal(await ad.verifica('*)(sAMAccountName=*', 'x'), null);
  assert.equal(finto.registro.bind.length, bindPrima, 'password vuota o nome non valido: nessuna richiesta ad AD');
  assert.equal(escapeFiltro('a*)(b\\'), 'a\\2a\\29\\28b\\5c');
});

test('controller irraggiungibile: errore (non «password sbagliata»); il secondo controller viene provato', async () => {
  const morto = creaAD({ ...ENV_AD('ldap://127.0.0.1:1'), AD_TIMEOUT_MS: '1500' });
  await assert.rejects(() => morto.verifica('mario.rossi', UTENTI['mario.rossi'].pw));
  const due = creaAD({ ...ENV_AD(`ldap://127.0.0.1:1 ${finto.url}`), AD_TIMEOUT_MS: '1500' });
  assert.equal((await due.verifica('mario.rossi', UTENTI['mario.rossi'].pw)).ruolo, 'specializzando');
});
