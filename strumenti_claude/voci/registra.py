# registra.py (31/12/2026): registra le battute dei giochi con Qwen3-TTS VoiceDesign (Apache 2.0) sul Mac: la voce nasce dalla descrizione, nessuna persona vera.
# uso: registra.py copione.json cartella [--solo chiave,chiave] [--campioni]
import json, sys, os, shutil, re, subprocess, time, zlib
import numpy as np, soundfile as sf
import mlx.core as mx
import mlx.nn as nn
mx.set_memory_limit(7 * 1024 ** 3); mx.set_cache_limit(512 * 1024 ** 2)   # il Mac ha 16 GB: il 31/12 si è riavviato per memoria esaurita
from mlx_audio.tts.utils import load_model
from num2words import num2words
COP, OUT = sys.argv[1], sys.argv[2]; solo = set(sys.argv[sys.argv.index('--solo') + 1].split(',')) if '--solo' in sys.argv else None; TENT = int(os.environ.get('TENTATIVO', '0'))
EU = {'tsrm': ('radiographer in his early thirties, warm, practical, a bit out of breath from running between rooms', 'radiographer in her early thirties, bright, practical, quick, friendly'),
 'infermiere': ('male nurse in his thirties, calm, kind, tired after a long shift', 'female nurse in her forties, caring, direct, slightly hurried'),
 'collega': ('male radiologist around sixty, deep, ironic, relaxed', 'female radiologist around forty-five, confident, dry sense of humour'),
 'studente': ('male student of twenty, shy, hesitant, eager', 'female student of twenty-two, curious, a little nervous'),
 'parente': ('old man of seventy-five, hoarse, talkative, worried', 'old woman of seventy, warm, talkative, apprehensive'),
 'operaio': ('workman of fifty, rough hearty voice, cheerful', 'workwoman of forty, lively, down to earth'),
 'tecnico': ('IT technician of thirty-five, nasal, laid-back, slightly bored', 'IT technician, woman of thirty, brisk and matter-of-fact'),
 'cup': ('booking clerk, man of forty, polite and resigned', 'booking clerk, woman of fifty, chatty and stressed'),
 'amministrativo': ('office clerk, man of fifty-five, fussy and slow', 'office clerk, woman of fifty, precise, a bit stern'),
 'paziente': ('elderly male patient of seventy-eight, frail voice, small pauses, sincere', 'elderly female patient of seventy-five, gentle trembling voice, sincere'),
 'direttore': ('hospital director, man of sixty, authoritative, controlled', 'hospital director, woman of fifty-five, authoritative, elegant, controlled'),
 'soccorritore': ('paramedic, man of thirty-five, loud, adrenaline, talking while walking fast', 'paramedic, woman of thirty, firm, fast, adrenaline'),
 'informatore': ('pharmaceutical salesman of forty, smooth, over-friendly', 'pharmaceutical saleswoman, smooth, over-friendly'),
 'vip': ('pompous famous man of sixty, theatrical, used to being served', 'diva of fifty, theatrical, capricious'),
 'sanitario': ('medical director, severe man of sixty, cold', 'medical director, severe woman of fifty-five, cold'),
 'fisico': ('medical physicist, man of forty-five, precise, enthusiastic about details', 'medical physicist, woman of forty, precise, calm'),
 'pulizie': ('cleaner, man of sixty, humble, friendly', 'cleaner, woman of fifty-five, motherly, frank'),
 'fattorino': ('delivery boy of twenty-two, fast, casual', 'delivery girl of twenty-two, fast, casual'),
 'clown': ('hospital clown, playful man, funny exaggerated intonation', 'hospital clown, playful woman, funny exaggerated intonation'),
 'polizia': ('police inspector, man of fifty, deep, firm', 'police inspector, woman of forty-five, firm'),
 'radiologo': ('radiologist, man of fifty, thoughtful, kind', 'radiologist, woman of forty-five, thoughtful, clear, kind'),
 'coordinatore': ('head radiographer, man of fifty-eight, fatherly, firm', 'head radiographer, woman of fifty-five, firm but fair'),
 'chirurgo': ('surgeon, man of fifty, impatient, commanding, clipped sentences', 'surgeon, woman of forty-five, impatient, commanding, clipped sentences'),
 'genitore': ('young father of thirty-five, anxious, trying to stay calm', 'young mother of thirty-three, anxious, trying to stay calm'),
 'giovane': ('young male patient of twenty-three, informal, a bit embarrassed', 'young female patient of twenty-three, informal, a bit embarrassed'),
 'furbo': ('sly man of fifty, conspiratorial, charming, streetwise', 'sly woman of fifty, conspiratorial, charming'),
 'guardia': ('security guard, man of forty-five, low, unhurried', 'security guard, woman of forty, low, unhurried')}
CAT = {'emergenza': 'Alarmed: urgent, breathless, words tumbling out.', 'paziente': 'Concerned, asking for help.', 'tecnica': 'Something has just gone wrong: practical, a little worried.', 'ambiente': 'Half amused, half alarmed by an absurd situation.'}
def telefono(x):
    p = x['prefisso'].lower(); s = 'woman' if x['donna'] else 'man'
    for r, d in ((r'mother$|your mother', 'affectionate Italian mother of sixty-five, teasing and warm'), (r'^the mother', 'young mother of thirty-five, relieved, tender'), (r'\bmum\b', 'young mother of thirty-five, anxious'), (r'niece', 'young woman of twenty-eight, cheerful'), (r'\bson\b|brother', 'man of forty-five, insistent but friendly'), (r'trembling|voice from before', f'{s} of fifty, frightened, voice trembling'), (r'journalist|newspaper', f'{s} of thirty-five, smooth, curious'), (r'daughter', 'woman of forty, emotional, voice close to tears'), (r'wife', 'woman of sixty, tender, moved'), (r'old|elderly', f'elderly {s}, slow, polite'),
                 (r'patient|gentleman|lady', f'{s} of sixty-five, polite, a little lost on the phone'), (r'management|director', f'hospital manager, {s} of fifty-five, dry and formal'), (r'switchboard', f'switchboard operator, {s} of fifty, flat and patient'), (r'\bit\b', f'IT helpdesk, {s} of thirty-five, quick'),
                 (r'intensive|emergency', f'emergency doctor, {s} of forty, tense, fast, noisy ward around'), (r'surgery|orthop', f'surgeon, {s} of fifty, brisk'), (r'bed 4', 'man of seventy, hurt and tired')):
        if re.search(r, p): return d
    if not p: return f'{s} of forty-five, sincere, emotional, phoning a hospital' if not x.get('scherzo') else f'{s} of fifty, everyday person on the phone'
    return f'ward doctor or nurse, {s} of forty-five, tired but human'
def regia(x):
    chi = telefono(x) if x['chi'] == 'telefono' else EU.get(x['chi'], EU['tsrm'])[x['donna']]
    um = {1: ' Relieved and grateful, a smile in the voice.', -1: ' Disappointed and tense, holding back anger.'}.get(x.get('umore'), ' Deadpan comic timing, as if it were perfectly normal.' if x.get('scherzo') else ' ' + CAT.get(x['cat'], ''))
    lin = 'Native Italian speaker from Italy' if x['lingua'] == 'it' else 'Native English speaker'
    return f"{'Female' if x['donna'] else 'Male'} voice. {lin}, {chi}.{um} Spontaneous everyday conversation with a colleague: natural rhythm, small hesitations, real emotion, varied intonation. Not a narrator, not an announcer."
SIGLE = [(r'«?TC enc\. s/c poi c/c, r/o SOL, v\. prec\.»?(\.\.\.)?', 'ti ci enc, esse barra ci, poi ci barra ci, erre barra o, sol, vu prec...'), (r'\bmm\b', 'millimetri'), (r'\bAP\b', 'a pi'), (r'\bOSS\b', 'o esse esse'), (r'\bCD\b', 'ci di'), (r'\bPET\b', 'pet'), (r'\bgauge\b', 'gheig'), (r'\bTSRM\b', 'tecnico'), (r'\bangio-TC\b', 'angio tac'), (r'\bTC\b', 'tac'), (r'\bRM\b', 'risonanza'), (r'\bRX\b', 'radiografia'), (r'\bPS\b', 'pronto soccorso'), (r'\bCUP\b', 'cup'), (r'\bPACS\b', 'pacs'), (r'\bRIS\b', 'ris'), (r'\bECG\b', 'elettrocardiogramma'), (r'\bIA\b', 'i a')]
SIGLE_EN = [(r'\bmm\b', 'millimetres'), (r'\bCT\b', 'C.T.'), (r'\bMRI\b', 'M.R.I.'), (r'\bED\b', 'emergency department'), (r'\bECG\b', 'E.C.G.'), (r'\bAI\b', 'A.I.')]
def detto(x):
    t = x['testo']; it = x['lingua'] == 'it'
    for a, b in (SIGLE if it else SIGLE_EN): t = re.sub(a, b, t)
    t = re.sub(r'(\d+)[.,](\d+)', lambda m: f"{num2words(int(m[1]), lang='it' if it else 'en')} {'virgola' if it else 'point'} {num2words(int(m[2]), lang='it' if it else 'en')}", t)
    t = re.sub(r'\d+', lambda m: num2words(int(m[0]), lang='it' if it else 'en'), t); t = re.sub(r'\bun[oa]? per cento|%', ' per cento' if it else ' percent', t)
    return re.sub(r'\s+', ' ', re.sub(r'[«»“”"]', '', t)).strip()
def salva(x, a, sr, dst):
    a = np.asarray(a, dtype=np.float32).reshape(-1); w = dst[:-4] + '.wav'; sf.write(w, a, sr)
    f = 'silenceremove=start_periods=1:start_threshold=-45dB:start_silence=0.05,areverse,silenceremove=start_periods=1:start_threshold=-45dB:start_silence=0.12,areverse'
    if x.get('tel'): f += ',highpass=f=320,highpass=f=320,lowpass=f=3300,lowpass=f=3300,acompressor=threshold=-22dB:ratio=3'
    f += ',loudnorm=I=-17:TP=-2:LRA=9'; subprocess.run(['ffmpeg', '-y', '-v', 'error', '-i', w, '-af', f, '-ar', '24000', '-ac', '1', '-c:a', 'libmp3lame', '-b:a', '40k', '-map_metadata', '-1', dst], check=True); os.remove(w)
if __name__ == '__main__':
    l = json.load(open(COP)); l = [x for x in l if (not solo or x['chiave'] in solo)]; m = load_model('mlx-community/Qwen3-TTS-12Hz-1.7B-VoiceDesign-bf16'); BIT = int(os.environ.get('BIT', '8'))
    if BIT: nn.quantize(m.talker, group_size=64, bits=BIT, class_predicate=lambda p, y: isinstance(y, nn.Linear) and y.weight.shape[-1] % 64 == 0); mx.eval(m.parameters()); mx.clear_cache()
    print('modello pronto', f'{mx.get_active_memory() / 1e9:.1f} GB', flush=True); t0 = time.time(); n = 0; sec = 0
    for i, x in enumerate(l):
        dst = f"{OUT}/{x['chiave']}.mp3"; os.makedirs(os.path.dirname(dst), exist_ok=True)
        if os.path.exists(dst) and not solo: continue
        t = detto(x); mx.random.seed(zlib.crc32(f"{x['chi']}{x['donna']}{x.get('prefisso', '')}".encode()) % 99991 + 1000 * TENT)
        try:
            r = list(m.generate(text=t, instruct=regia(x), lang_code='italian' if x['lingua'] == 'it' else 'english', max_tokens=int(200 + len(t) * 2.2), verbose=False)); a = np.concatenate([np.asarray(y.audio).reshape(-1) for y in r]); sr = r[0].sample_rate; salva(x, a, sr, dst); n += 1; sec += len(a) / sr
        except Exception as e: print('KO', x['chiave'], repr(e)[:200], flush=True)
        if n % 10 == 1: print(f"{i + 1}/{len(l)} fatte {n} audio {sec:.0f}s in {time.time() - t0:.0f}s", flush=True)
        mx.clear_cache()
        if shutil.disk_usage('/').free < 8e9: print('FERMO: disco interno quasi pieno', flush=True); break
    print('FINE', n, f'{sec:.0f}s audio', f'{time.time() - t0:.0f}s', flush=True)
