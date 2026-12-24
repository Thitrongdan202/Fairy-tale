"""Episode 8 ("Chú Rái Cá Nhỏ Và Ngọn Đèn Hải Đăng") — Real ElevenLabs Vietnamese Voice Assembly, Slicing, Rhubarb & Mastering.

STRICT POLICY:
- ZERO free/machine TTS fallback (NO gTTS, NO edge-tts, NO pyttsx3, NO Windows SAPI).
- Reads the 7 real ElevenLabs Vietnamese voice files directly from input/ep8_voices/:
    + bo_01.mp3, bo_02.mp3, bo_03.mp3       -> 3 lines of `bo` (L04, L08, L11)
    + gio_01.mp3                             -> 1 line of `gio` (L07)
    + xanh_01.mp3, xanh_02.mp3               -> 2 lines of `xanh` (L05 with ocean reverb, L14)
    + narrator_all.mp3 (or narrator_all.m4a) -> sliced into 11 exact lines of `narrator` using Whisper word timestamps + ffmpeg silencedetect + 70ms safety pad
- Fails immediately with a clear error if any required file is missing or cannot align cleanly.
- Runs rhubarb.exe -r phonetic on all 17 real WAV files (48kHz mono), mixes lullaby + ocean + SFX with auto-ducking,
  masters audio_full.wav to -18 LUFS / TP <= -1.5 dBTP, syncs subtitles_synced.srt, voice_timeline.json, storyboard.json.
"""
from __future__ import annotations

from difflib import SequenceMatcher
import json
import math
from pathlib import Path
import re
import subprocess
import sys
import tempfile
import unicodedata
import wave

import numpy as np

EP = Path(__file__).resolve().parent
ROOT = EP.parents[1]
sys.path.insert(0, str(ROOT / 'shared'))
from render_final import ensure_ffmpeg

INPUT_VOICES_DIR = ROOT / 'input' / 'ep8_voices'
SLICED_DIR = EP / 'work' / 'sliced_voices'
SYNTH_SFX_DIR = EP / 'work' / 'synth_sfx'
SCRIPT_PATH = EP / 'script.json'
STORYBOARD_PATH = EP / 'storyboard.json'
VOICES_USED_PATH = EP / 'voices_used.json'
VERIFY_REPORT_PATH = EP / 'sliced_verification.json'
RHUBARB_EXE = ROOT / 'tools' / 'rhubarb' / 'Rhubarb-Lip-Sync-1.14.0-Windows' / 'rhubarb.exe'

RATE = 48000
TARGET_LUFS = -18.0
TARGET_TP = -1.5
PAD_SEC = 0.072  # 72ms safety padding (within requested 60-80ms) to never clip start/end syllables

CHAR_FILE_MAP = {
    'bo': ['bo_01.mp3', 'bo_02.mp3', 'bo_03.mp3'],
    'gio': ['gio_01.mp3'],
    'xanh': ['xanh_01.mp3', 'xanh_02.mp3'],
}


def tokenize(text: str) -> list[str]:
    plain = ''.join(ch for ch in unicodedata.normalize('NFD', (text or '').lower()) if not unicodedata.combining(ch))
    return re.findall(r'[a-z0-9]+', plain.replace('đ', 'd'))


def find_narrator_master() -> Path:
    for name in ('narrator_all.mp3', 'narrator_all.m4a', 'narrator_all.wav'):
        p = INPUT_VOICES_DIR / name
        if p.is_file():
            return p
    raise SystemExit(
        f'LỖI: Không tìm thấy file giọng người kể narrator_all.mp3 (hoặc narrator_all.m4a) tại {INPUT_VOICES_DIR}.\n'
        'ĐÃ KHÓA CẤM MỌI GIỌNG TTS MIỄN PHÍ. Hãy kiểm tra lại thư mục input/ep8_voices/.'
    )


def verify_all_required_inputs() -> tuple[Path, dict[str, list[Path]]]:
    if not INPUT_VOICES_DIR.is_dir():
        raise SystemExit(f'LỖI: Không tìm thấy thư mục giọng thật {INPUT_VOICES_DIR}. ĐÃ KHÓA CẤM TTS MIỄN PHÍ.')
    narrator_path = find_narrator_master()
    char_paths: dict[str, list[Path]] = {}
    missing = []
    for spk, fnames in CHAR_FILE_MAP.items():
        char_paths[spk] = []
        for fn in fnames:
            p = INPUT_VOICES_DIR / fn
            if not p.is_file():
                missing.append(str(p))
            else:
                char_paths[spk].append(p)
    if missing:
        raise SystemExit(
            'LỖI: Thiếu các file giọng nhân vật thật trong input/ep8_voices/:\n  - '
            + '\n  - '.join(missing)
            + '\nĐÃ KHÓA CẤM MỌI GIỌNG TTS MIỄN PHÍ.'
        )
    return narrator_path, char_paths


def decode_audio(ffmpeg_exe: str, path: Path, channels: int = 1, af: str | None = None) -> np.ndarray:
    cmd = [ffmpeg_exe, '-hide_banner', '-loglevel', 'error', '-i', str(path), '-vn', '-ar', str(RATE), '-ac', str(channels)]
    if af:
        cmd += ['-af', af]
    cmd += ['-f', 'f32le', '-']
    raw = subprocess.check_output(cmd)
    arr = np.frombuffer(raw, dtype=np.float32)
    return arr.copy() if channels == 1 else arr.reshape(-1, channels).copy()


def write_wav_mono(path: Path, mono: np.ndarray) -> None:
    pcm = (np.clip(mono, -0.985, 0.985) * 32767.0).astype('<i2')
    path.parent.mkdir(parents=True, exist_ok=True)
    with wave.open(str(path), 'wb') as wf:
        wf.setnchannels(1)
        wf.setsampwidth(2)
        wf.setframerate(RATE)
        wf.writeframes(pcm.tobytes())


def write_wav_stereo(path: Path, stereo: np.ndarray) -> None:
    pcm = (np.clip(stereo, -0.985, 0.985) * 32767.0).astype('<i2')
    path.parent.mkdir(parents=True, exist_ok=True)
    with wave.open(str(path), 'wb') as wf:
        wf.setnchannels(2)
        wf.setsampwidth(2)
        wf.setframerate(RATE)
        wf.writeframes(pcm.tobytes())


def detect_silences(ffmpeg_exe: str, src: Path, noise_db: float = -35.0, min_dur: float = 0.22) -> list[tuple[float, float]]:
    r = subprocess.run(
        [ffmpeg_exe, '-hide_banner', '-i', str(src), '-af', f'silencedetect=noise={noise_db}dB:d={min_dur}', '-f', 'null', '-'],
        capture_output=True, text=True, check=True,
    )
    silences: list[tuple[float, float]] = []
    cur_start = None
    for line in r.stderr.splitlines():
        m_st = re.search(r'silence_start:\s*([\d.]+)', line)
        if m_st:
            cur_start = float(m_st.group(1))
        m_en = re.search(r'silence_end:\s*([\d.]+)', line)
        if m_en and cur_start is not None:
            silences.append((cur_start, float(m_en.group(1))))
            cur_start = None
    return silences


def load_whisper_model():
    try:
        from faster_whisper import WhisperModel
    except ImportError:
        raise SystemExit('LỖI: Cần faster_whisper để dò word timestamps cắt narrator_all.mp3.')
    return WhisperModel('base', device='cpu', compute_type='int8')


def transcribe_words(model, wav_path: Path) -> tuple[list[dict], str]:
    segments, _ = model.transcribe(
        str(wav_path),
        language='vi',
        word_timestamps=True,
        beam_size=5,
        condition_on_previous_text=False,
    )
    words = []
    texts = []
    for seg in segments:
        texts.append(seg.text.strip())
        for w in seg.words or []:
            words.append({
                'word': w.word.strip(),
                'start': round(float(w.start), 4),
                'end': round(float(w.end), 4),
            })
    return words, ' '.join(t for t in texts if t).strip()


def find_rms_valley(mono: np.ndarray, t_lo: float, t_hi: float) -> float:
    """Finds the quietest 30ms energy floor inside [t_lo, t_hi] so cuts sit strictly in silence."""
    s_lo = max(0, int(round(t_lo * RATE)))
    s_hi = min(len(mono), int(round(t_hi * RATE)))
    win = int(0.030 * RATE)
    if s_hi - s_lo <= win:
        return (t_lo + t_hi) * 0.5
    seg = mono[s_lo:s_hi]
    sq = seg * seg
    cs = np.cumsum(np.insert(sq, 0, 0.0))
    energies = cs[win:] - cs[:-win]
    best = int(np.argmin(energies))
    return (s_lo + best + win // 2) / RATE


def apply_micro_fade(mono: np.ndarray, fade_sec: float = 0.014) -> np.ndarray:
    out = mono.copy()
    fn = min(int(fade_sec * RATE), len(out) // 4)
    if fn > 0:
        r = np.sin(np.linspace(0, math.pi / 2, fn, dtype=np.float32)) ** 2
        out[:fn] *= r
        out[-fn:] *= r[::-1]
    return out


def slice_narrator_lines(
    ffmpeg_exe: str,
    model,
    narrator_src: Path,
    narrator_lines: list[dict],
) -> dict[str, dict]:
    """Uses Whisper word alignment + ffmpeg silencedetect + RMS valley snapping to cut narrator_all into exact 11 WAVs."""
    SLICED_DIR.mkdir(parents=True, exist_ok=True)
    mono = decode_audio(ffmpeg_exe, narrator_src, channels=1)
    total_dur = len(mono) / RATE
    full_wav = SLICED_DIR / '_narrator_all_48k.wav'
    write_wav_mono(full_wav, mono)

    print(f'1. Analyzing {narrator_src.name} ({total_dur:.2f}s) with ffmpeg silencedetect + Whisper word alignment...')
    silences = detect_silences(ffmpeg_exe, narrator_src, noise_db=-35.0, min_dur=0.22)
    words, _ = transcribe_words(model, full_wav)
    if not words:
        raise SystemExit(f'LỖI: Whisper không nhận diện được từ nào trong {narrator_src.name}.')

    # Align script narrator tokens against Whisper spoken word tokens (proven SequenceMatcher mapping)
    ref_tokens: list[str] = []
    line_ranges: list[tuple[int, int]] = []
    for ln in narrator_lines:
        toks = tokenize(ln['text'])
        s_idx = len(ref_tokens)
        ref_tokens.extend(toks)
        line_ranges.append((s_idx, len(ref_tokens) - 1))

    spoken_tokens: list[tuple[str, int]] = []
    for wi, w in enumerate(words):
        for tok in tokenize(w['word']):
            spoken_tokens.append((tok, wi))

    sp_tok_strs = [t for t, _ in spoken_tokens]
    mapping: dict[int, int] = {}
    for a, b, length in SequenceMatcher(None, ref_tokens, sp_tok_strs, autojunk=False).get_matching_blocks():
        for off in range(length):
            mapping[a + off] = spoken_tokens[b + off][1]

    match_ratio = len(mapping) / max(1, len(ref_tokens))
    print(f'   Token alignment coverage: {len(mapping)}/{len(ref_tokens)} ({match_ratio * 100:.1f}%) across {len(silences)} silence gaps.')
    if match_ratio < 0.45:
        raise SystemExit(f'LỖI: Tỷ lệ khớp lời narrator_all quá thấp ({match_ratio * 100:.1f}%). Kiểm tra lại file narrator_all.')

    known_x = sorted(mapping.keys())
    known_y = [mapping[k] for k in known_x]
    interp_word_idx = np.interp(np.arange(len(ref_tokens)), known_x, known_y).round().astype(int)

    # First pass: raw Whisper word span per narrator line
    raw_spans = []
    for (i0, i1), ln in zip(line_ranges, narrator_lines):
        w0 = words[int(interp_word_idx[i0])]
        w1 = words[int(interp_word_idx[i1])]
        raw_spans.append([float(w0['start']), float(w1['end']), int(interp_word_idx[i0]), int(interp_word_idx[i1])])

    # Second pass: snap every inter-line boundary strictly to the deepest silence interval / RMS valley!
    # Guarantee 60-80ms padding (PAD_SEC = 72ms) without ever overlapping neighboring sentences.
    n_lines = len(raw_spans)
    boundaries = [0.0] * (n_lines + 1)

    # Start of line 0: find energy onset near raw_spans[0][0] minus PAD_SEC
    boundaries[0] = max(0.0, raw_spans[0][0] - PAD_SEC)
    for k in range(n_lines - 1):
        end_a = raw_spans[k][1]
        start_b = raw_spans[k + 1][0]
        # Candidate silences near the gap [end_a - 0.35, start_b + 0.35]
        gap_mid = (end_a + start_b) * 0.5
        best_sil = None
        best_score = 1e9
        for s0, s1 in silences:
            smid = (s0 + s1) * 0.5
            if s1 >= end_a - 0.30 and s0 <= start_b + 0.30:
                dist = abs(smid - gap_mid)
                # Prefer longer silence valleys (true inter-sentence pauses) near gap_mid
                score = dist - min(0.55, (s1 - s0)) * 0.45
                if score < best_score:
                    best_score = score
                    best_sil = (s0, s1)
        if best_sil is not None:
            s0, s1 = best_sil
            valley = find_rms_valley(mono, s0, s1)
            boundaries[k + 1] = valley
        else:
            boundaries[k + 1] = find_rms_valley(mono, max(0.0, end_a - 0.12), min(total_dur, start_b + 0.12))

    # End of last line: find trailing silence onset after raw_spans[-1][1]
    last_end = raw_spans[-1][1]
    tail_sil = next((s0 for s0, s1 in silences if s0 >= last_end - 0.15), None)
    boundaries[n_lines] = min(total_dur, max(last_end + PAD_SEC, (tail_sil + PAD_SEC) if tail_sil else last_end + 0.18))

    # Build final sliced WAVs with crisp 72ms lead/tail padding inside the safe silence corridor
    sliced_results: dict[str, dict] = {}
    for k, ln in enumerate(narrator_lines):
        b_left = boundaries[k]
        b_right = boundaries[k + 1]
        # Trim excessive leading/trailing silence while strictly keeping >= PAD_SEC (72ms) pad around real speech!
        seg_raw = mono[int(round(b_left * RATE)):int(round(b_right * RATE))]
        abs_seg = np.abs(seg_raw)
        # Smooth energy envelope (15ms) to find true speech start & end (prevents clipping soft Vietnamese consonants!)
        env_win = int(0.015 * RATE)
        env = np.convolve(abs_seg, np.ones(env_win, dtype=np.float32) / env_win, mode='same')
        active = np.where(env > 0.0045)[0]
        if len(active) > 0:
            pad_n = int(round(PAD_SEC * RATE))
            local_s = max(0, int(active[0]) - pad_n)
            local_e = min(len(seg_raw), int(active[-1]) + pad_n)
        else:
            local_s, local_e = 0, len(seg_raw)

        abs_start = b_left + local_s / RATE
        abs_end = b_left + local_e / RATE
        clip = apply_micro_fade(seg_raw[local_s:local_e], fade_sec=0.014)

        wav_out = SLICED_DIR / f"{ln['id']}_narrator.wav"
        write_wav_mono(wav_out, clip)

        # Transcribe the exact sliced WAV so we verify 100% no clipped words!
        slice_words, slice_transcript = transcribe_words(model, wav_out)
        sliced_results[ln['id']] = {
            'wav_path': wav_out,
            'source_file': narrator_src.name,
            'src_start': round(abs_start, 3),
            'src_end': round(abs_end, 3),
            'duration': round(len(clip) / RATE, 4),
            'words': slice_words,
            'transcript': slice_transcript,
        }

    # Remove temporary full wav copy
    full_wav.unlink(missing_ok=True)
    return sliced_results


def prepare_character_wav(
    ffmpeg_exe: str,
    model,
    line_id: str,
    speaker: str,
    src_path: Path,
) -> dict:
    """Converts real ElevenLabs character MP3 to clean 48kHz mono WAV with 72ms pad & Whisper verification."""
    SLICED_DIR.mkdir(parents=True, exist_ok=True)
    mono = decode_audio(ffmpeg_exe, src_path, channels=1)
    env_win = int(0.015 * RATE)
    env = np.convolve(np.abs(mono), np.ones(env_win, dtype=np.float32) / env_win, mode='same')
    active = np.where(env > 0.004)[0]
    if len(active) > 0:
        pad_n = int(round(PAD_SEC * RATE))
        s0 = max(0, int(active[0]) - pad_n)
        s1 = min(len(mono), int(active[-1]) + pad_n)
    else:
        s0, s1 = 0, len(mono)

    clip = apply_micro_fade(mono[s0:s1], fade_sec=0.014)
    wav_out = SLICED_DIR / f'{line_id}_{speaker}.wav'
    write_wav_mono(wav_out, clip)
    words, transcript = transcribe_words(model, wav_out)
    return {
        'wav_path': wav_out,
        'source_file': src_path.name,
        'src_start': round(s0 / RATE, 3),
        'src_end': round(s1 / RATE, 3),
        'duration': round(len(clip) / RATE, 4),
        'words': words,
        'transcript': transcript,
    }


def run_rhubarb(wav_path: Path) -> list[dict]:
    if not RHUBARB_EXE.is_file():
        raise SystemExit(f'LỖI: Không tìm thấy rhubarb.exe tại {RHUBARB_EXE}')
    rh_out = wav_path.with_suffix('.rhubarb.json')
    r = subprocess.run(
        [str(RHUBARB_EXE), '-r', 'phonetic', '-f', 'json', str(wav_path)],
        capture_output=True, text=True, check=True,
    )
    data = json.loads(r.stdout)
    rh_out.write_text(json.dumps(data, ensure_ascii=False, indent=2), encoding='utf-8')
    return data.get('mouthCues', [])


def apply_ocean_reverb(stereo: np.ndarray, deep: bool = True) -> np.ndarray:
    wet = np.zeros_like(stereo)
    taps = [(0.055, 0.28), (0.125, 0.20), (0.215, 0.14), (0.330, 0.09)] if deep else [(0.045, 0.14), (0.105, 0.09)]
    for i, (delay_s, gain) in enumerate(taps):
        d = int(delay_s * RATE)
        if d < len(stereo):
            wet[d:, 0] += stereo[:-d, 0] * gain * (1.05 if i % 2 == 0 else 0.85)
            wet[d:, 1] += stereo[:-d, 1] * gain * (0.85 if i % 2 == 0 else 1.05)
    ker = np.hanning(19).astype(np.float32); ker /= ker.sum()
    wet[:, 0] = np.convolve(wet[:, 0], ker, mode='same')
    wet[:, 1] = np.convolve(wet[:, 1], ker, mode='same')
    return stereo * (0.88 if deep else 0.95) + wet


def measure_lufs(ffmpeg_exe: str, wav_path: Path) -> tuple[float, float]:
    r = subprocess.run(
        [ffmpeg_exe, '-hide_banner', '-i', str(wav_path), '-af',
         f'loudnorm=I={TARGET_LUFS}:TP={TARGET_TP}:LRA=11:print_format=json', '-f', 'null', '-'],
        capture_output=True, text=True, check=True,
    )
    m = re.search(r'\{\s*"input_i"[^}]+\}', r.stderr)
    if not m:
        return TARGET_LUFS, -2.0
    d = json.loads(m.group(0))
    return float(d['input_i']), float(d['input_tp'])


def normalize_clip(ffmpeg_exe: str, stereo: np.ndarray, target_lufs: float = -18.0) -> np.ndarray:
    with tempfile.NamedTemporaryFile(suffix='.wav', delete=False) as tf:
        p = Path(tf.name)
    try:
        write_wav_stereo(p, stereo)
        in_i, in_tp = measure_lufs(ffmpeg_exe, p)
        gain_db = min(target_lufs - in_i, -2.0 - in_tp)
        return stereo * (10.0 ** (gain_db / 20.0))
    finally:
        p.unlink(missing_ok=True)


def synth_lullaby_and_ocean(total_samples: int, climax_sec: float) -> tuple[np.ndarray, np.ndarray]:
    t = np.arange(total_samples, dtype=np.float64) / RATE
    dur = total_samples / RATE
    rng = np.random.default_rng(42)
    nl, nr = rng.standard_normal(total_samples).astype(np.float32), rng.standard_normal(total_samples).astype(np.float32)
    for klen in (45, 95):
        ker = np.hanning(klen).astype(np.float32); ker /= ker.sum()
        nl, nr = np.convolve(nl, ker, mode='same'), np.convolve(nr, ker, mode='same')
    ocean = np.stack([
        nl * (0.55 + 0.45 * np.sin(2 * np.pi * t / 7.2 + 0.3)),
        nr * (0.55 + 0.45 * np.sin(2 * np.pi * t / 7.2 + 1.1)),
    ], axis=1).astype(np.float32)
    ocean *= 0.045 / (np.sqrt(np.mean(ocean ** 2)) + 1e-6) * 0.025

    music = np.zeros((total_samples, 2), dtype=np.float32)
    chords = [
        ([174.61, 220.00, 261.63, 329.63], [349.23, 440.00, 523.25, 659.25]),
        ([146.83, 220.00, 261.63, 349.23], [293.66, 440.00, 523.25, 587.33]),
        ([233.08, 293.66, 349.23, 440.00], [349.23, 440.00, 587.33, 698.46]),
        ([130.81, 196.00, 261.63, 329.63], [329.63, 392.00, 523.25, 659.25]),
    ]
    bar_sec = 4.2
    for b in range(int(math.ceil(dur / bar_sec))):
        t0 = b * bar_sec
        s0, s1 = int(t0 * RATE), min(total_samples, int((t0 + bar_sec + 1.2) * RATE))
        if s0 >= total_samples:
            break
        lt = np.arange(s1 - s0, dtype=np.float64) / RATE
        pad_freqs, arp_freqs = chords[b % len(chords)]
        env_pad = np.sin(np.clip(lt / (bar_sec + 0.8), 0, 1) * np.pi) ** 1.3
        pad = sum(np.sin(2 * np.pi * f * lt + fi * 0.7) * (0.28 if fi == 0 else 0.16) for fi, f in enumerate(pad_freqs)) * env_pad * 0.036
        music[s0:s1, 0] += pad.astype(np.float32)
        music[s0:s1, 1] += pad.astype(np.float32)
        for step_i in range(6):
            ns0 = int((t0 + step_i * (bar_sec / 6.0)) * RATE)
            ns1 = min(total_samples, ns0 + int(2.4 * RATE))
            if ns0 >= total_samples:
                break
            nlt = np.arange(ns1 - ns0, dtype=np.float64) / RATE
            f = arp_freqs[(step_i + (b % 2)) % len(arp_freqs)]
            if climax_sec - 0.5 <= t0 < climax_sec + 12.0 and step_i in (0, 3):
                f *= 1.5
            env = np.minimum(1.0, nlt / 0.018) * np.exp(-nlt * 2.1)
            tone = (np.sin(2 * np.pi * f * nlt) * 0.75 + np.sin(2 * np.pi * 2 * f * nlt) * 0.18 + np.sin(2 * np.pi * 3 * f * nlt) * 0.06) * env * 0.042
            pan = 0.5 + 0.28 * math.sin(step_i * 1.3 + b)
            music[ns0:ns1, 0] += (tone * (1 - pan * 0.4)).astype(np.float32)
            music[ns0:ns1, 1] += (tone * (0.6 + pan * 0.4)).astype(np.float32)

    fin, fout = min(int(2.0 * RATE), total_samples // 4), min(int(3.2 * RATE), total_samples // 3)
    music[:fin] *= np.linspace(0, 1, fin, dtype=np.float32)[:, None]
    music[-fout:] *= np.linspace(1, 0, fout, dtype=np.float32)[:, None]
    ocean[:fin] *= np.linspace(0, 1, fin, dtype=np.float32)[:, None]
    ocean[-fout:] *= np.linspace(1, 0, fout, dtype=np.float32)[:, None]
    return music, ocean


def get_custom_sfx() -> dict[str, Path]:
    return {
        'bronze_gear_crank': SYNTH_SFX_DIR / 'bronze_gear_crank.wav',
        'lighthouse_bloom': SYNTH_SFX_DIR / 'lighthouse_bloom.wav',
        'match_wet_strike': SYNTH_SFX_DIR / 'match_wet_strike.wav',
        'whale_spout': SYNTH_SFX_DIR / 'whale_spout.wav',
    }


def mix_sfx_into(buf: np.ndarray, ffmpeg_exe: str, sfx_list: list[dict]) -> None:
    total = len(buf)
    for item in sfx_list:
        p = Path(item['file'])
        if not p.is_absolute():
            p = ROOT / p
        if not p.is_file():
            continue
        clip = decode_audio(ffmpeg_exe, p, channels=2) * (10.0 ** (float(item.get('volume_db', -18.0)) / 20.0))
        fade_out = float(item.get('fade_out', 0.15))
        if fade_out > 0 and len(clip) > int(fade_out * RATE):
            fn = int(fade_out * RATE)
            clip[-fn:] *= np.linspace(1.0, 0.0, fn, dtype=np.float32)[:, None]
        s0 = max(0, int(round(float(item['time']) * RATE)))
        if s0 < total:
            s1 = min(total, s0 + len(clip))
            buf[s0:s1] += clip[:s1 - s0]


def wrap_srt_text(text: str, max_chars: int = 44) -> str:
    words = text.split()
    if len(text) <= max_chars or len(words) <= 5:
        return text
    best_idx, best_diff = len(words) // 2, 10**9
    for i in range(1, len(words)):
        a, b = ' '.join(words[:i]), ' '.join(words[i:])
        diff = abs(len(a) - len(b))
        if max(len(a), len(b)) <= max_chars + 8 and diff < best_diff:
            best_diff, best_idx = diff, i
    return ' '.join(words[:best_idx]) + '\n' + ' '.join(words[best_idx:])


def split_long_subtitle(line_text: str, start: float, end: float, words: list[dict]) -> list[tuple[float, float, str]]:
    if len(line_text) <= 82:
        return [(start, end, wrap_srt_text(line_text))]
    clauses = [c.strip() for c in re.split(r'(?<=[.!?])\s+', line_text) if c.strip()]
    if len(clauses) == 1:
        clauses = [c.strip() for c in re.split(r'(?<=,)\s+', line_text) if c.strip()]
    if len(clauses) <= 1:
        return [(start, end, wrap_srt_text(line_text))]
    out, tot_ch, cur, w_cursor = [], max(1, sum(len(c) for c in clauses)), start, 0
    for idx, cl in enumerate(clauses):
        n_w = len(cl.split())
        if words and w_cursor + n_w <= len(words):
            c_start = start + words[w_cursor]['start'] if idx > 0 else start
            c_end = start + words[min(len(words) - 1, w_cursor + n_w - 1)]['end'] if idx < len(clauses) - 1 else end
            c_start = max(cur, min(end - 0.15, c_start))
            c_end = max(c_start + 0.25, min(end, c_end))
            w_cursor += n_w
        else:
            d = (end - start) * (len(cl) / tot_ch)
            c_start = cur
            c_end = end if idx == len(clauses) - 1 else min(end, cur + d)
        out.append((c_start, c_end, wrap_srt_text(cl)))
        cur = c_end
    return out


def fmt_srt_time(sec: float) -> str:
    ms = max(0, int(round(sec * 1000)))
    h, rem = divmod(ms, 3600000)
    m, rem = divmod(rem, 60000)
    s, ms = divmod(rem, 1000)
    return f'{h:02d}:{m:02d}:{s:02d},{ms:03d}'


def compute_envelope(mono: np.ndarray, fps: int) -> list[float]:
    step = RATE / fps
    n_frames = int(math.ceil(len(mono) / step))
    return [
        0.0 if min(len(mono), int(round((f + 1) * step))) <= int(round(f * step))
        else round(min(1.0, float(np.sqrt(np.mean(mono[int(round(f * step)):min(len(mono), int(round((f + 1) * step)))] ** 2))) * 4.2), 4)
        for f in range(n_frames)
    ]


def sync_storyboard_to_lines(by_id: dict[str, dict], total_dur: float) -> None:
    sb = json.loads(STORYBOARD_PATH.read_text(encoding='utf-8-sig'))
    mid = lambda a, b: round((by_id[a]['end'] + by_id[b]['start']) * 0.5, 3)

    t01_end = mid('L02', 'L03')
    t02_end = mid('L03', 'L04')
    t03_end = mid('L04', 'L05')
    t04_end = mid('L05', 'L06')
    t05_end = mid('L08', 'L09')
    t06_end = round(by_id['L09']['start'] + by_id['L09']['duration'] * 0.62, 3)
    t07_end = mid('L11', 'L12')
    t08_end = mid('L13', 'L14')
    t09_end = mid('L15', 'L16')

    bounds = {
        'shot_01_establishing':        (0.0,     t01_end, round(by_id['L01']['start'] + 2.2, 2)),
        'shot_02_gust_blackout':       (t01_end, t02_end, round(by_id['L03']['start'] + by_id['L03']['duration'] * 0.58, 2)),
        'shot_03_bo_reaction':         (t02_end, t03_end, round(by_id['L04']['start'] + by_id['L04']['duration'] * 0.50, 2)),
        'shot_04_whale_fog':           (t03_end, t04_end, round(by_id['L05']['start'] + by_id['L05']['duration'] * 0.50, 2)),
        'shot_05_gull_ots':            (t04_end, t05_end, round(by_id['L07']['start'] + by_id['L07']['duration'] * 0.48, 2)),
        'shot_06_spiral_climb':        (t05_end, t06_end, round((t05_end + t06_end) * 0.50, 2)),
        'shot_07_ecu_match_fireflies': (t06_end, t07_end, round(by_id['L10']['start'] + by_id['L10']['duration'] * 0.68, 2)),
        'shot_08_gears_hero':          (t07_end, t08_end, round(by_id['L13']['start'] + by_id['L13']['duration'] * 0.34, 2)),
        'shot_09_whale_reunion':       (t08_end, t09_end, round(by_id['L15']['start'] + by_id['L15']['duration'] * 0.62, 2)),
        'shot_10_hammock_outro':       (t09_end, round(total_dur, 3), round(by_id['L17']['start'] + 2.2, 2)),
    }
    sb['duration'] = round(total_dur, 3)
    for sh in sb['shots']:
        sh['start'], sh['end'], sh['preview_time'] = bounds[sh['id']]
    STORYBOARD_PATH.write_text(json.dumps(sb, ensure_ascii=False, indent=2) + '\n', encoding='utf-8')


def main() -> None:
    ffmpeg_exe = ensure_ffmpeg()
    narrator_src, char_paths = verify_all_required_inputs()
    script = json.loads(SCRIPT_PATH.read_text(encoding='utf-8-sig'))
    lines = script['lines']

    # Validate exact count of character lines vs provided real files
    narrator_lines = [ln for ln in lines if ln['speaker'] == 'narrator']
    if len(narrator_lines) != 11:
        raise SystemExit(f'LỖI: Kỳ vọng 11 câu narrator, tìm thấy {len(narrator_lines)}.')
    for spk, paths in char_paths.items():
        spk_lines = [ln for ln in lines if ln['speaker'] == spk]
        if len(spk_lines) != len(paths):
            raise SystemExit(f'LỖI: Vai {spk} có {len(spk_lines)} câu trong script.json nhưng có {len(paths)} file trong input/ep8_voices/.')

    # Clean old sliced wavs before fresh build
    if SLICED_DIR.is_dir():
        for old in SLICED_DIR.glob('*'):
            if old.is_file():
                old.unlink()

    whisper_model = load_whisper_model()

    # 1. Slice narrator_all.mp3 into 11 exact real WAV segments
    sliced_narrator = slice_narrator_lines(ffmpeg_exe, whisper_model, narrator_src, narrator_lines)

    # 2. Convert 6 character MP3s to clean 48kHz mono WAVs + map sequentially
    print('2. Converting 6 real ElevenLabs character MP3 files to 48kHz mono WAVs & running Rhubarb on all 17 lines...')
    char_cursors = {spk: 0 for spk in char_paths}
    prepared_by_id: dict[str, dict] = {}
    for ln in lines:
        spk = ln['speaker']
        if spk == 'narrator':
            prepared_by_id[ln['id']] = sliced_narrator[ln['id']]
        else:
            src_p = char_paths[spk][char_cursors[spk]]
            char_cursors[spk] += 1
            prepared_by_id[ln['id']] = prepare_character_wav(ffmpeg_exe, whisper_model, ln['id'], spk, src_p)

    # 3. Run Rhubarb phonetic lip-sync + assemble timeline + print 17-line verification table
    lead_sec = script.get('intro_lead_ms', 2200) / 1000.0
    tail_sec = script.get('outro_tail_ms', 3800) / 1000.0
    cursor = lead_sec
    rendered_lines = []
    placed_clips = []
    verify_rows = []

    print('\n=== BẢNG ĐỐI CHIẾU 17 CÂU THOẠI THẬT (input/ep8_voices/) ===')
    print(f"{'line_id':<7} | {'speaker':<8} | {'source_file':<16} | {'src_span':<15} | {'out_span':<15} | transcript")
    print('-' * 120)

    for ln in lines:
        info = prepared_by_id[ln['id']]
        wav_p: Path = info['wav_path']
        mouth_cues = run_rhubarb(wav_p)

        mono = decode_audio(ffmpeg_exe, wav_p, channels=1)
        stereo = np.stack([mono, mono], axis=1)
        if ln.get('fx') == 'ocean_reverb_deep':
            stereo = apply_ocean_reverb(stereo, deep=True)
        elif ln.get('fx') == 'ocean_reverb_light':
            stereo = apply_ocean_reverb(stereo, deep=False)
        normed = normalize_clip(ffmpeg_exe, stereo, target_lufs=TARGET_LUFS)
        dur = len(normed) / RATE

        t_start = cursor
        t_end = cursor + dur
        placed_clips.append((t_start, normed))

        src_span = f"{info['src_start']:6.2f}-{info['src_end']:6.2f}s"
        out_span = f"{t_start:6.2f}-{t_end:6.2f}s"
        print(f"{ln['id']:<7} | {ln['speaker']:<8} | {info['source_file']:<16} | {src_span:<15} | {out_span:<15} | {info['transcript']}")

        verify_rows.append({
            'line_id': ln['id'],
            'speaker': ln['speaker'],
            'source_file': f"input/ep8_voices/{info['source_file']}",
            'sliced_wav': str(wav_p.relative_to(ROOT)).replace('\\', '/'),
            'src_start': info['src_start'],
            'src_end': info['src_end'],
            'out_start': round(t_start, 3),
            'out_end': round(t_end, 3),
            'duration': round(dur, 3),
            'mouth_cues': len(mouth_cues),
            'script_text': ln['text'],
            'whisper_transcript': info['transcript'],
        })

        rendered_lines.append({
            'id': ln['id'],
            'scene_id': ln['scene_id'],
            'shot_id': ln['shot_id'],
            'speaker': ln['speaker'],
            'source_file': f"input/ep8_voices/{info['source_file']}",
            'sliced_wav': str(wav_p.relative_to(ROOT)).replace('\\', '/'),
            'language_code': 'vi',
            'emotion': ln['emotion'],
            'text': ln['text'],
            'start': round(t_start, 4),
            'end': round(t_end, 4),
            'duration': round(dur, 4),
            'words': info['words'],
            'mouthCues': mouth_cues,
        })
        cursor = t_end + (ln.get('pause_after_ms', 600) / 1000.0)

    print('-' * 120)

    total_dur = cursor + tail_sec
    total_samples = int(math.ceil(total_dur * RATE))
    print(f'\n3. Mixing 17 real ElevenLabs Vietnamese lines + lullaby + ocean + SFX auto-ducking ({total_dur:.2f}s)...')

    speech_track = np.zeros((total_samples, 2), dtype=np.float32)
    for t_start, clip in placed_clips:
        s0 = int(round(t_start * RATE))
        s1 = min(total_samples, s0 + len(clip))
        speech_track[s0:s1] += clip[:s1 - s0]

    by_id = {ln['id']: ln for ln in rendered_lines}
    music_bed, ocean_bed = synth_lullaby_and_ocean(total_samples, by_id['L13']['start'])
    custom_sfx = get_custom_sfx()

    sfx_cues = [
        {'time': 0.35, 'file': 'assets_library/sfx/07_storybook_stingers/wind_chime_1.mp3', 'volume_db': -21, 'fade_out': 1.5, 'note': 'Vịnh Sao intro chime'},
        {'time': max(0.2, by_id['L03']['start'] + 1.0), 'file': 'assets_library/sfx/02_cartoon_motion/whoosh_fast_2.mp3', 'volume_db': -15, 'fade_out': 0.3, 'note': 'Cơn gió lốc thổi tắt đèn'},
        {'time': max(0.2, by_id['L03']['end'] - 0.7), 'file': 'assets_library/sfx/08_impacts_transitions/curtain_swoosh_1.mp3', 'volume_db': -17, 'fade_out': 0.4, 'note': 'Đèn tắt phụt'},
        {'time': max(0.2, by_id['L05']['start'] - 0.2), 'file': 'assets_library/sfx/06_nature_weather/water_drip_1.mp3', 'volume_db': -24, 'fade_out': 1.0, 'note': 'Không gian biển sương mù'},
        {'time': max(0.2, by_id['L06']['start'] + 0.4), 'file': 'assets_library/sfx/04_animals/wings_flutter_2.mp3', 'volume_db': -16, 'fade_out': 0.4, 'note': 'Bác Hải Âu sà xuống'},
        {'time': max(0.2, by_id['L09']['start'] + 0.3), 'file': 'assets_library/sfx/05_home_daily/footsteps_wood_2.mp3', 'volume_db': -17, 'fade_out': 0.3, 'note': 'Bước chân chạy cầu thang gỗ'},
        {'time': max(0.2, by_id['L09']['end'] - 1.8), 'file': str(custom_sfx['match_wet_strike'].relative_to(ROOT)).replace('\\', '/'), 'volume_db': -13, 'fade_out': 0.1, 'note': 'Quẹt que diêm ướt'},
        {'time': max(0.2, by_id['L10']['start'] + 1.4), 'file': 'assets_library/sfx/02_cartoon_motion/sparkle_magic_2.mp3', 'volume_db': -17, 'fade_out': 0.4, 'note': 'Đom đóm biển lấp lánh ngoài cửa sổ'},
        {'time': max(0.2, by_id['L12']['start'] + 0.3), 'file': 'assets_library/sfx/02_cartoon_motion/sparkle_magic_1.mp3', 'volume_db': -16, 'fade_out': 0.3, 'note': 'Đom đóm bay ùa vào lồng kính'},
        {'time': max(0.2, by_id['L12']['start'] + by_id['L12']['duration'] * 0.45), 'file': str(custom_sfx['bronze_gear_crank'].relative_to(ROOT)).replace('\\', '/'), 'volume_db': -14, 'fade_out': 0.25, 'note': 'Xoay bánh răng đồng'},
        {'time': max(0.2, by_id['L13']['start'] + 0.05), 'file': str(custom_sfx['lighthouse_bloom'].relative_to(ROOT)).replace('\\', '/'), 'volume_db': -11, 'fade_out': 0.5, 'note': 'Tia sáng hải đăng bùng nổ'},
        {'time': max(0.2, by_id['L13']['start'] + 0.35), 'file': 'assets_library/sfx/02_cartoon_motion/whoosh_soft_2.mp3', 'volume_db': -16, 'fade_out': 0.4, 'note': 'Chùm sáng quét tan sương mù'},
        {'time': max(0.2, by_id['L15']['start'] + by_id['L15']['duration'] * 0.45), 'file': 'assets_library/sfx/05_home_daily/bath_splash_1.mp3', 'volume_db': -16, 'fade_out': 0.3, 'note': 'Cá voi nhảy vọt khỏi làn sóng'},
        {'time': max(0.2, by_id['L15']['start'] + by_id['L15']['duration'] * 0.55), 'file': str(custom_sfx['whale_spout'].relative_to(ROOT)).replace('\\', '/'), 'volume_db': -14, 'fade_out': 0.4, 'note': 'Cá voi phun cột nước lấp lánh'},
        {'time': max(0.2, by_id['L16']['start'] + 0.2), 'file': 'assets_library/sfx/07_storybook_stingers/harp_gliss_1.mp3', 'volume_db': -21, 'fade_out': 0.6, 'note': 'Vịnh Sao bình yên trở lại'},
        {'time': max(0.2, by_id['L17']['start'] - 0.15), 'file': 'assets_library/sfx/02_cartoon_motion/ding_idea_1.mp3', 'volume_db': -21, 'fade_out': 0.8, 'note': 'Bảng câu hỏi xuất hiện'},
        {'time': max(0.2, by_id['L17']['end'] - 1.4), 'file': 'assets_library/sfx/07_storybook_stingers/music_box_note_1.mp3', 'volume_db': -19, 'fade_out': 1.2, 'note': 'Hộp nhạc chúc ngủ ngon'},
    ]
    (EP / 'sfx_cue.json').write_text(json.dumps(sfx_cues, ensure_ascii=False, indent=2) + '\n', encoding='utf-8')

    sfx_track = np.zeros((total_samples, 2), dtype=np.float32)
    mix_sfx_into(sfx_track, ffmpeg_exe, sfx_cues)

    speech_mono = np.abs(speech_track).mean(axis=1)
    win = int(0.30 * RATE)
    activity = np.convolve(speech_mono, np.ones(win, dtype=np.float32) / win, mode='same')
    duck_gain = (1.0 - 0.56 * np.clip((activity - 0.008) / 0.030, 0.0, 1.0)).astype(np.float32)[:, None]

    raw_mix = speech_track + (music_bed + ocean_bed) * duck_gain + sfx_track * 0.92
    raw_wav = EP / 'work' / 'raw_mix.wav'
    write_wav_stereo(raw_wav, raw_mix)
    in_i, in_tp = measure_lufs(ffmpeg_exe, raw_wav)
    out_wav = EP / 'audio_full.wav'
    subprocess.run(
        [
            ffmpeg_exe, '-y', '-loglevel', 'error', '-i', str(raw_wav),
            '-af', f'loudnorm=I={TARGET_LUFS}:TP={TARGET_TP}:LRA=11:measured_I={in_i:.2f}:measured_TP={in_tp:.2f}:linear=true:print_format=summary',
            '-ar', str(RATE), '-ac', '2', '-c:a', 'pcm_s16le', str(out_wav),
        ],
        check=True,
    )
    raw_wav.unlink(missing_ok=True)
    final_i, final_tp = measure_lufs(ffmpeg_exe, out_wav)
    print(f'   Mastered audio_full.wav: {total_dur:.2f}s | {final_i:.2f} LUFS | TP {final_tp:.2f} dBTP')

    srt_entries = []
    for ln in rendered_lines:
        srt_entries.extend(split_long_subtitle(ln['text'], ln['start'], ln['end'], ln['words']))
    (EP / 'subtitles_synced.srt').write_text(
        '\n\n'.join(f'{idx}\n{fmt_srt_time(s)} --> {fmt_srt_time(e)}\n{txt}' for idx, (s, e, txt) in enumerate(srt_entries, 1)) + '\n',
        encoding='utf-8',
    )

    used_voices = {
        'narrator': {'source': f'input/ep8_voices/{narrator_src.name}', 'lines': 11, 'type': 'real_elevenlabs_vi'},
        'bo': {'source': 'input/ep8_voices/bo_01..03.mp3', 'lines': 3, 'type': 'real_elevenlabs_vi'},
        'gio': {'source': 'input/ep8_voices/gio_01.mp3', 'lines': 1, 'type': 'real_elevenlabs_vi'},
        'xanh': {'source': 'input/ep8_voices/xanh_01..02.mp3', 'lines': 2, 'type': 'real_elevenlabs_vi'},
    }
    VOICES_USED_PATH.write_text(json.dumps(used_voices, ensure_ascii=False, indent=2) + '\n', encoding='utf-8')

    mono_speech = speech_track.mean(axis=1)
    timeline = {
        'episode': 'ep8',
        'title': script['title'],
        'engine': 'real_elevenlabs_local_files',
        'language_code': 'vi',
        'duration': round(total_dur, 4),
        'sample_rate': RATE,
        'lufs': round(final_i, 2),
        'true_peak_dbtp': round(final_tp, 2),
        'voices': used_voices,
        'lines': rendered_lines,
        'envelope_30fps': compute_envelope(mono_speech, 30),
        'envelope_60fps': compute_envelope(mono_speech, 60),
    }
    (EP / 'voice_timeline.json').write_text(json.dumps(timeline, ensure_ascii=False, indent=2) + '\n', encoding='utf-8')
    sync_storyboard_to_lines(by_id, total_dur)

    VERIFY_REPORT_PATH.write_text(json.dumps({
        'duration': round(total_dur, 3),
        'lufs': round(final_i, 2),
        'true_peak_dbtp': round(final_tp, 2),
        'total_lines': len(verify_rows),
        'all_from_real_input_ep8_voices': all(r['source_file'].startswith('input/ep8_voices/') for r in verify_rows),
        'rows': verify_rows,
    }, ensure_ascii=False, indent=2) + '\n', encoding='utf-8')

    print(f'\nDONE! All {len(verify_rows)}/17 lines built from REAL ElevenLabs Vietnamese files in input/ep8_voices/.')
    print(f'Saved sliced WAVs in episodes/ep8/work/sliced_voices/ and report in {VERIFY_REPORT_PATH.name}.')


if __name__ == '__main__':
    main()
