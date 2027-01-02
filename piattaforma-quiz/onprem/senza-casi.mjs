/* On premise si parte vuoti (29/12/2026, richiesta dell'utente): nessun caso della piattaforma pubblica e niente di ciò
   che ne è ricavato (miniature, ritagli dei giochi, radiografie in serie, pagine e descrizioni dei casi, caso della settimana).
   Nell'immagine Docker questi file non entrano (.dockerignore, stesso elenco: lo controlla test/vuota.test.mjs); questo modulo non
   li serve nemmeno a chi avvia il server dai sorgenti, dove i file ci sono. I casi caricati dalla scuola stanno in
   /casi/ e nel database: qui non vengono mai toccati. */
export const FUORI = ['esempi', 'casi-clinici', 'argomenti', 'en', 'lingua/casi', 'dovesei', 'percorsi-clinici', 'percorsi-clinici*.html', 'endoscopia-naso', 'stanza',
  'img/eroe', 'img/galleria', 'img/settimana', 'img/condividi', 'img/coronarie', 'img/anteprima-caso*', 'img/condivisione.jpg', 'img/sfida.jpg',
  'img/primi', 'img/sfida', 'img/ponte', 'img/vetrini', 'img/screening', 'img/caso-commentato.jpg', 'serie-rx/img', 'serie-rx/dati.json',
  'dove-sei*.html', 'radiografie-in-serie*.html', 'endoscopia-naso*.html', 'stanza-chiusa*.html', 'referto-perduto*',
  'settimana.json', 'sitemap.xml'];
const REGOLE = FUORI.map((x) => new RegExp('^/' + x.replace(/[.]/g, '\\.').replace(/\*/g, '[^/]*') + '(/|$)'));
/** true se l'indirizzo è di un contenuto ricavato dai casi pubblici, che on premise non c'è */
export const fuori = (percorso) => { const p = String(percorso).replace(/\/{2,}/g, '/'); return REGOLE.some((r) => r.test(p)); };
/** percorsi del sito: restano titolo e descrizione come modelli da riempire, senza i casi pubblici */
export const percorsiVuoti = (l) => (Array.isArray(l) ? l.map((p) => ({ ...p, casi: [] })) : []);
/** PNG 1×1 trasparente */
export const TRASPARENTE = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAAC0lEQVR4nGNgAAIAAAUAAXpeqz8AAAAASUVORK5CYII=', 'base64');
