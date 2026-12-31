// suoni.js (30/12/2026): l'audio dei giochi («Il turno», lista di lavoro con imprevisti, «Imprevisti!»). Nessun file da scaricare: i suoni
// si calcolano sul momento con Web Audio, brevi e a volume basso. Le voci sono registrate (web/voci, strumenti_claude/voci). Un tasto 🔊/🔉/🔇 toglie le voci o tutto, e la scelta resta nel browser.
import { chiaveVoce } from './voci-chiave.js';
const CHIAVE = 'rq-gioco-muto';
let AC = null, RUM = null;
export const muto = (v) => { try { if (v != null) localStorage.setItem(CHIAVE, v ? '1' : '0'); return localStorage.getItem(CHIAVE) === '1'; } catch { return !!v; } };
// tre livelli: suoni e voci, solo suoni, muto. Se una registrazione manca parla la voce del dispositivo (Web Speech): niente esce dal browser
export const voci = () => { try { return !localStorage.getItem(CHIAVE) || localStorage.getItem(CHIAVE) === '0'; } catch { return true; } };
const S = () => globalThis.speechSynthesis;
let VOCE = null, giro = 0, ELENCO = null;   // registrazione in corso; elenco delle battute registrate
export const zitto = () => { giro++; try { clearTimeout(parla.via); VOCE?.stop(); } catch { /* già finita */ } VOCE = null; try { S()?.cancel(); } catch { /* niente voci */ } };
const registrate = () => (ELENCO ||= fetch('./voci/elenco.json').then((r) => (r.ok ? r.json() : [])).then((l) => new Set(l)).catch(() => { ELENCO = null; return new Set(); }));
// grezzo = testo italiano com'è nei dati: da lì il nome del file. Restituisce false se la registrazione non c'è o non si sente
async function registrata(grezzo, mio) {
  const k = chiaveVoce(grezzo, document.documentElement.lang === 'en' ? 1 : 0); if (!(await registrate()).has(k)) return false;
  const c = motore(); if (!c || c.state === 'closed') return false; const r = await fetch(`./voci/${k}.mp3`); if (!r.ok) return false;
  const b = await c.decodeAudioData(await r.arrayBuffer()); if (mio !== giro) return true;
  const n = c.createBufferSource(), g = c.createGain(); n.buffer = b; g.gain.value = 0.95; n.connect(g).connect(c.destination); n.start(); VOCE = n; n.onended = () => { if (VOCE === n) VOCE = null; }; return true;
}
export function parla(testo, donna, chi = '', dopo = 700, grezzo = '') {
  if (!voci()) return; zitto(); const mio = giro, presto = grezzo ? registrate() : null; void presto;
  parla.via = setTimeout(async () => { if (grezzo && await registrata(grezzo, mio).catch(() => false)) return; if (mio === giro) sintesi(testo, donna, chi); }, dopo);
}
function sintesi(testo, donna, chi) {
  if (!S() || !globalThis.SpeechSynthesisUtterance) return;
  try {
    const lingua = document.documentElement.lang === 'en' ? 'en' : 'it', tutte = S().getVoices().filter((v) => v.localService && v.lang.toLowerCase().startsWith(lingua)); if (!tutte.length) return;
    const F = /alice|federica|emma|paola|elsa|isabella|samantha|karen|moira|tessa|victoria|zira|susan|female|donna/i, M = /luca|cosimo|diego|rocko|reed|eddy|daniel|alex|fred|david|george|mark|male\b|uomo/i, adatte = tutte.filter((v) => (donna ? F : M).test(v.name)), n = [...chi].reduce((a, c) => a + c.charCodeAt(0), 0), l = adatte.length ? adatte : tutte;
    const u = new SpeechSynthesisUtterance(testo.replace(/[«»"]|☎️/g, ' ')); u.voice = l[n % l.length]; u.lang = u.voice.lang; u.volume = 0.85; u.rate = 1.02 + (n % 5) * 0.03; u.pitch = (adatte.length ? 1 : donna ? 1.25 : 0.75) + ((n % 7) - 3) * 0.05; S().speak(u);
  } catch { /* senza voci il gioco va avanti */ }
}
function motore() {
  const K = globalThis.AudioContext || globalThis.webkitAudioContext; if (!K) return null;
  AC ||= new K(); if (AC.state === 'suspended') AC.resume().catch(() => {});
  return AC;
}
// una nota: frequenza f (che scivola fino ad «a»), inizio s e durata d in secondi
function nota(c, u, f, s, d, { tipo = 'sine', vol = 0.05, a = f } = {}) {
  const o = c.createOscillator(), g = c.createGain(), t = c.currentTime + s; o.type = tipo; o.frequency.setValueAtTime(f, t); if (a !== f) o.frequency.exponentialRampToValueAtTime(Math.max(20, a), t + d);
  g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + Math.min(0.02, d / 4)); g.gain.exponentialRampToValueAtTime(0.0001, t + d); o.connect(g).connect(u); o.start(t); o.stop(t + d + 0.03);
}
// un soffio di rumore filtrato (passi, carta, pioggia, vapore, tuono)
function soffio(c, u, s, d, { f = 1000, a = f, q = 1, vol = 0.06, tipo = 'bandpass' } = {}) {
  if (!RUM) { RUM = c.createBuffer(1, c.sampleRate, c.sampleRate); const x = RUM.getChannelData(0); for (let i = 0; i < x.length; i++) x[i] = Math.random() * 2 - 1; }
  const b = c.createBufferSource(), k = c.createBiquadFilter(), g = c.createGain(), t = c.currentTime + s; b.buffer = RUM; b.loop = true; k.type = tipo; k.Q.value = q; k.frequency.setValueAtTime(f, t); if (a !== f) k.frequency.exponentialRampToValueAtTime(a, t + d);
  g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + Math.min(0.05, d / 4)); g.gain.exponentialRampToValueAtTime(0.0001, t + d); b.connect(k).connect(g).connect(u); b.start(t, Math.random()); b.stop(t + d + 0.03);
}
const serie = (n, f) => { for (let i = 0; i < n; i++) f(i); };
export const SUONI = {
  inizia: (n) => [392, 523, 659].forEach((f, i) => n(f, i * 0.12, 0.25, { tipo: 'triangle' })),
  entra: (n, r) => serie(3, (i) => { r(i * 0.16, 0.09, { f: 260, q: 3, vol: 0.22 }); n(150, i * 0.16, 0.09, { vol: 0.09, a: 90 }); }),   // toc toc toc
  allarme: (n) => serie(3, (i) => { n(880, i * 0.36, 0.17, { tipo: 'square', vol: 0.018 }); n(660, i * 0.36 + 0.18, 0.17, { tipo: 'square', vol: 0.018 }); }),
  giusto: (n) => { n(660, 0, 0.14, { tipo: 'triangle' }); n(990, 0.12, 0.3, { tipo: 'triangle' }); },
  medio: (n) => { n(520, 0, 0.15, { tipo: 'triangle' }); n(520, 0.18, 0.2, { tipo: 'triangle', vol: 0.035 }); },
  sbagliato: (n) => { n(230, 0, 0.2, { tipo: 'sawtooth', vol: 0.03, a: 180 }); n(170, 0.2, 0.35, { tipo: 'sawtooth', vol: 0.03, a: 110 }); },
  consegna: (n, r) => { r(0, 0.22, { f: 2400, a: 900, vol: 0.05 }); n(784, 0.18, 0.12, { tipo: 'triangle' }); n(1047, 0.28, 0.3, { tipo: 'triangle' }); },
  avviso: (n) => { n(740, 0, 0.13, { vol: 0.05 }); n(740, 0.2, 0.13, { vol: 0.05 }); n(932, 0.4, 0.25, { vol: 0.05 }); },
  fine: (n) => [523, 659, 784, 1047].forEach((f, i) => n(f, i * 0.15, i === 3 ? 0.7 : 0.22, { tipo: 'triangle', vol: 0.055 })),
  tic: (n) => n(1250, 0, 0.04, { tipo: 'square', vol: 0.014 }),
  telefono: (n) => [0, 0.5].forEach((s) => { serie(5, (i) => n(i % 2 ? 620 : 480, s + i * 0.07, 0.08, { vol: 0.05, tipo: 'triangle' })); }),
  rispondi: (n, r) => { r(0, 0.05, { f: 1800, vol: 0.12 }); n(300, 0.05, 0.05, { vol: 0.05 }); },
  sirena: (n) => serie(3, (i) => { n(620, i, 0.5, { vol: 0.035, a: 930 }); n(930, i + 0.5, 0.5, { vol: 0.035, a: 620 }); }),
  fuoco: (n, r) => { SUONI.allarme(n); serie(14, (i) => r(1 + i * 0.12 + Math.random() * 0.08, 0.05, { f: 900 + Math.random() * 1800, q: 4, vol: 0.09 })); },
  acqua: (n) => serie(7, (i) => n(500 + Math.random() * 500, i * 0.28 + Math.random() * 0.1, 0.09, { vol: 0.05, a: 1300 })),
  pioggia: (n, r) => { r(0, 3.5, { f: 5200, q: 0.5, vol: 0.05 }); SUONI.acqua(n); },
  topo: (n) => serie(5, (i) => n(2600 + Math.random() * 600, i * 0.17 + Math.random() * 0.05, 0.07, { vol: 0.022, a: 3600 })),
  gatto: (n) => { n(520, 0, 0.22, { tipo: 'sawtooth', vol: 0.02, a: 860 }); n(860, 0.22, 0.5, { tipo: 'sawtooth', vol: 0.02, a: 430 }); },
  zanzara: (n) => serie(6, (i) => n(560 + Math.random() * 90, i * 0.55, 0.5, { tipo: 'sawtooth', vol: 0.009, a: 600 + Math.random() * 120 })),
  presa: (n, r) => r(0, 0.09, { f: 700, q: 0.7, vol: 0.3 }),
  colomba: (n, r) => { serie(9, (i) => r(i * 0.1, 0.07, { f: 700, vol: 0.07 })); [0, 0.45].forEach((s) => n(430, 1.1 + s, 0.35, { vol: 0.04, a: 360 })); },
  buio: (n) => n(420, 0, 1.3, { tipo: 'sawtooth', vol: 0.03, a: 35 }),
  scossa: (n, r) => { r(0, 0.5, { f: 180, q: 0.8, vol: 0.3 }); n(90, 0, 0.45, { vol: 0.09, a: 45 }); },
  terremoto: (n, r) => { r(0, 3, { f: 90, q: 0.6, vol: 0.4, tipo: 'lowpass' }); serie(10, (i) => r(0.2 + i * 0.26, 0.06, { f: 2600, q: 5, vol: 0.05 })); },
  carta: (n, r) => serie(4, (i) => r(i * 0.2, 0.14, { f: 3200, a: 1700, q: 0.8, vol: 0.09 })),
  lento: (n) => serie(3, (i) => n(300 - i * 40, i * 0.28, 0.2, { tipo: 'square', vol: 0.018 })),
  ladro: (n, r) => { serie(12, (i) => r(i * 0.15, 0.06, { f: 330 + (i % 2) * 90, q: 2, vol: 0.17 })); n(2100, 0.3, 0.5, { vol: 0.02, a: 2300 }); },
  bimbo: (n, r) => { serie(12, (i) => r(i * 0.14, 0.05, { f: 520, q: 2, vol: 0.13 })); serie(5, (i) => n(900 + (i % 2) * 220, 0.4 + i * 0.13, 0.09, { tipo: 'triangle', vol: 0.03 })); },
  vapore: (n, r) => { r(0, 3, { f: 6000, a: 3500, q: 0.4, vol: 0.09 }); SUONI.allarme(n); },
  schiuma: (n, r) => serie(5, (i) => r(i * 0.35, 0.28, { f: i % 2 ? 1500 : 2300, a: i % 2 ? 2300 : 1500, vol: 0.06 })),
};
export function suona(nome) {
  if (!SUONI[nome] || muto()) return;
  try { const c = motore(); if (!c || c.state === 'closed') return; SUONI[nome]((...a) => nota(c, c.destination, ...a), (...a) => soffio(c, c.destination, ...a)); } catch { /* senza audio il gioco va avanti */ }
}
export const suonaImprevisto = (x) => suona(SUONI[x.fx] ? x.fx : x.cat === 'emergenza' ? 'allarme' : 'entra');
export const suonaRisposta = (v) => suona(v === 1 ? 'giusto' : v ? 'medio' : 'sbagliato');
// tasto 🔊/🔇 dentro «dove»: tutti i tasti della pagina restano allineati
export function tastoAudio(dove) {
  if (!dove || dove.querySelector(':scope>.audio-gioco')) return;
  const b = document.createElement('button'), en = document.documentElement.lang === 'en'; b.type = 'button'; b.className = 'audio-gioco no-tr';
  const quale = () => (muto() ? 2 : voci() ? 0 : 1), ico = ['🔊', '🔉', '🔇'], di = en ? ['Sound and voices on: tap for sounds only', 'Sounds only: tap to mute', 'Muted: tap to turn sound and voices on'] : ['Suoni e voci: tocca per tenere solo i suoni', 'Solo suoni: tocca per il silenzio', 'Muto: tocca per riattivare suoni e voci'];
  const segna = (y) => { const i = quale(); y.textContent = ico[i]; y.title = di[i]; y.setAttribute('aria-label', di[i]); };
  segna(b); b.onclick = (e) => { e.stopPropagation(); const i = (quale() + 1) % 3; try { localStorage.setItem(CHIAVE, ['0', '2', '1'][i]); } catch { /* scelta non salvata */ } if (i) zitto(); document.querySelectorAll('.audio-gioco').forEach(segna); suona('giusto'); }; dove.append(b);
}
