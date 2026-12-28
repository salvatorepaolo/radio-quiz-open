// novita.mjs (16/12/2026): elenco delle novità di ogni pubblicazione (web/novita.json, letto da web/novita.html).
// Lo chiama pubblica.command dopo versione.json. Parte dall'elenco già online (https://DOMINIO/novita.json; se manca,
// dallo storico in git: novita-storico.json) e aggiunge una voce con i commit del sito arrivati dopo l'ultima
// pubblicazione elencata. Ogni commit è una riga: l'oggetto del commit in italiano; la traduzione inglese, se c'è,
// in una riga «EN: …» del messaggio. Una riga «Novità: no» nel messaggio lo toglie dall'elenco (lavori interni).
// uso: node novita.mjs --versione 1.533 --numero 533 --data "2026-12-16 23:10" --commit abc123 [--dominio radio-quiz.it] [--uscita web/novita.json]
import fs from 'node:fs';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
const QUI = path.dirname(fileURLToPath(import.meta.url));
const MAX_VOCI = 300;
// file che cambiano quello che si vede sul sito (come il controllo «Serve pubblicare?» di .github/workflows/test.yml)
export const PERCORSI = ['piattaforma-quiz/cloud/web', 'piattaforma-quiz/cloud/api', 'piattaforma-quiz/cloud/lib', 'piattaforma-quiz/cloud/bin',
  'piattaforma-quiz/cloud/posta', 'piattaforma-quiz/casi-free', 'strumenti_claude/casi_clinici', 'strumenti_claude/argomenti'];
const ESCLUDI = [':(exclude)piattaforma-quiz/cloud/web/versione.json', ':(exclude)piattaforma-quiz/cloud/web/sitemap.xml', ':(exclude)piattaforma-quiz/cloud/web/casi-clinici',
  ':(exclude)*.bak*'];

export const CASI = /^(nuovi\s+|\w+\s+)?cas[oi]\b|\bcas[oi]\s+(clinic[oi]\s+)?nuov[oi]\b|\bnuov[oi]\s+cas[oi]\b|\b(cas[oi]|vetrin\w*)\b[^.;]*\d{2,3}|\bbozz|caso-\w/i;
export const VOCE_CASI = { it: 'Casi clinici nuovi o aggiornati', en: 'New or updated clinical cases' };
// 23/12/2026 (richiesta dell'utente): le voci sulla collaborazione con la società scientifica non compaiono mai, né le nuove né
// quelle già in elenco
// 24/12: anche «Novità: no» scritto senza riga vuota dopo l'oggetto (git lo unisce all'oggetto)
export const RISERVATA = (v) => /\briservato\b|\bNovit[àa]:\s*no\b/i.test(`${v?.it || ''} ${v?.en || ''}`);
// inglese delle voci uscite senza la riga «EN:» (23/12/2026): novita-en.json, { italiano: inglese }
const INGLESE = (() => { try { return JSON.parse(fs.readFileSync(path.join(QUI, 'novita-en.json'), 'utf8')); } catch { return {}; } })();
// i nomi delle pagine «Nuovo caso» e «Casi commentati» non sono casi (26/12: la voce della 1.632 era diventata generica)
const suiCasi = (t) => CASI.test(t.replace(/«(Nuovo caso|Casi commentati|Casi difficili)»/g, ''));
// voci perse in una pubblicazione già uscita, da rimettere: { versione: voce }
export const RIMESSE = { '1.632': { it: 'Condividi un esame con la tua spiegazione, senza domande, come una lezione: si apre dal link nel visualizzatore, anche senza account; pagina «Nuovo caso» rifatta a passi',
  en: 'Share an exam with your own explanation, no questions, like a lesson: it opens from the link in the viewer, even without an account; “New case” page redesigned in steps' },
  '1.660': { it: "Pagina «Casi difficili»: gli esami più impegnativi, divisi per parte del corpo, da affrontare uno dopo l'altro",
    en: '“Difficult cases” page: the most demanding exams, by body part, to tackle one after another' } };
const SOLE = new Set(['1.660']);   // versioni senza casi nuovi: la riga generica sui casi era uscita per errore
// voce già in elenco: quelle sui casi diventano generiche (una diceva le diagnosi di cinque casi), alle altre si aggiunge l'inglese
// voci con un nome cambiato dopo la pubblicazione (24/12/2026)
const RINOMINATE = [
  [/^TC delle coronarie: nuova sezione/, { it: "TC delle coronarie: nuova sezione per leggere l'angio-TC un passo alla volta, con gli strumenti del visualizzatore", en: 'Coronary CT: new section to read CT angiography one step at a time, with the viewer tools' }],
  [/^Stanza chiusa:/, { it: 'Il referto perduto: quattro esami veri e cinque enigmi da risolvere nel visualizzatore, senza account; poster con QR per i reparti', en: 'The lost report: four real exams and five puzzles to solve in the viewer, no account; poster with QR code for departments' }]];
export const ripulisci = (v) => RINOMINATE.find(([r]) => r.test(v.it))?.[1] || (v.it !== VOCE_CASI.it && suiCasi(v.it) ? { ...VOCE_CASI } : !v.en && INGLESE[v.it] ? { ...v, en: INGLESE[v.it] } : v);
// messaggio di commit → { it, en } oppure null (da non mostrare)
export function voceDaCommit(oggetto, corpo = '') {
  // 27/12: «EN: …» scritto senza riga vuota dopo l'oggetto (git lo unisce all'oggetto): si separa
  const [, soloIt, enUnito = ''] = String(oggetto || '').trim().match(/^(.*?)(?:\s+EN:\s+(.+))?$/s);
  const it = soloIt.trim().slice(0, 240);
  if (!it || /^Merge\b/.test(it) || /^(Novità|Novita):\s*no\b/im.test(corpo) || RISERVATA({ it })) return null;
  // i commit sui casi possono svelare la diagnosi (titolo interno, revisione): nell'elenco solo una riga generica
  if (suiCasi(it)) return { ...VOCE_CASI };
  const en = (String(corpo).match(/^EN:\s*(.+)$/m) || [])[1]?.trim() || enUnito.trim();
  return ripulisci(en ? { it, en } : { it });
}
// elenco precedente + commit nuovi → elenco nuovo (la voce nuova solo se ci sono commit)
export function aggiorna(elenco, nuova, commit) {
  const visti = new Set(), voci = commit.map((c) => voceDaCommit(c.oggetto, c.corpo)).filter((v) => v && !RISERVATA(v) && !visti.has(v.it) && visti.add(v.it));
  const pubb = Array.isArray(elenco?.pubblicazioni) ? elenco.pubblicazioni
    .map((p) => ({ ...p, voci: [...(RIMESSE[p.versione] ? [RIMESSE[p.versione]] : []), ...(p.voci || [])].filter((v) => !RISERVATA(v) && !(SOLE.has(p.versione) && v.it === VOCE_CASI.it)).map(ripulisci).filter((v, i, l) => l.findIndex((x) => x.it === v.it) === i) })).filter((p) => p.voci.length) : [];
  if (voci.length) pubb.unshift({ ...nuova, voci });
  return { nota: 'Novità di ogni pubblicazione di radio-quiz.it (generato da cloud/novita.mjs)', pubblicazioni: pubb.slice(0, MAX_VOCI) };
}
const git = (...a) => execFileSync('git', a, { cwd: QUI, encoding: 'utf8', maxBuffer: 64 << 20 });
export function commitDopo(base) {
  try { git('cat-file', '-e', `${base}^{commit}`); } catch { return null; }   // commit sconosciuto (storia corta): non si indovina
  // percorsi dalla radice del repository (git gira nella cartella cloud/)
  const out = git('log', '--no-merges', '--format=%H%x1f%s%x1f%b%x1e', `${base}..HEAD`, '--', ...PERCORSI.map((x) => `:(top)${x}`), ...ESCLUDI.map((x) => x.replace(':(exclude)', ':(top,exclude)')));
  return out.split('\x1e').map((r) => r.trim()).filter(Boolean).map((r) => { const [h, oggetto, corpo] = r.split('\x1f'); return { h, oggetto, corpo }; });
}

async function main() {
  const arg = (k, d = '') => { const i = process.argv.indexOf(`--${k}`); return i > 0 ? process.argv[i + 1] : d; };
  const dominio = arg('dominio'), uscita = arg('uscita', path.join(QUI, 'web/novita.json'));
  let elenco = null;
  if (dominio) {
    try { const r = await fetch(`https://${dominio}/novita.json`, { signal: AbortSignal.timeout(15000) }); if (r.ok) elenco = await r.json(); } catch {}
  }
  if (!elenco?.pubblicazioni) elenco = JSON.parse(fs.readFileSync(path.join(QUI, 'novita-storico.json'), 'utf8'));
  const commit = String(arg('commit')).replace(/\+$/, '');
  const base = (elenco.pubblicazioni.find((p) => p.commit) || {}).commit;
  let nuovi = [];
  if (base && commit && !commit.startsWith(base) && !base.startsWith(commit)) nuovi = commitDopo(base) || [];
  const nuova = { versione: arg('versione'), numero: Number(arg('numero')) || 0, data: arg('data'), commit };
  const fuori = aggiorna(elenco, nuova, nuovi);
  // anche una pubblicazione senza commit nuovi (solo immagini) aggiorna il numero della più recente se è dello stesso commit
  if (!nuovi.length && fuori.pubblicazioni[0] && commit && fuori.pubblicazioni[0].commit && commit.startsWith(fuori.pubblicazioni[0].commit.slice(0, 7))) {
    Object.assign(fuori.pubblicazioni[0], { versione: nuova.versione, numero: nuova.numero, data: nuova.data });
  }
  fs.writeFileSync(uscita, JSON.stringify(fuori) + '\n');
  console.log(`novità: ${nuovi.length ? `${fuori.pubblicazioni[0].voci.length} voci nuove` : 'nessun commit nuovo'} (${fuori.pubblicazioni.length} pubblicazioni)`);
}
if (process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1])) main().catch((e) => { console.error('novità non aggiornate:', e.message); process.exit(1); });
