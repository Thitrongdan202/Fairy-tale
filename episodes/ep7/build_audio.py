"""Build Episode 7 ("Lợn Con Sạch Lắm Rồi") audio, chorus layering, synced SRT, Rhubarb timeline/envelope, and SFX cues."""
import argparse
from dataclasses import dataclass
from difflib import SequenceMatcher
import json
import math
from pathlib import Path
import re
import subprocess
import tempfile
import unicodedata
import wave

import numpy as np

EPISODE = Path(__file__).resolve().parent
PROJECT = EPISODE.parents[1]
RATE = 48000
TARGET_LUFS = -18.0
FADE = round(0.045 * RATE)   # 45 ms smooth crossfade
LEAD = round(0.060 * RATE)
TAIL = round(0.085 * RATE)
STEM = 'ep7_lon_con_sach_lam_roi'

# 2 character voice replacements:
# - sonca_01: replaces line 12 completely
# - cacban_01: replaces the spoken dialogue portion inside line 17 ("Lợn con ơi...") + line 18, preserving narrator lead-in!
CAST = [
    {
        'id': 'sonca_01',
        'speaker': 'lark',
        'actors': ['lark'],
        'first': 12,
        'last': 12,
        'lead_in': None,
        'dialogue_lines': [
            '"Lợn con ơi, Lợn con về nhà tắm đi vì Lợn con bẩn quá nên các bạn không dám đến gần chơi với Lợn con đấy."',
        ],
    },
    {
        'id': 'cacban_01',
        'speaker': 'friends',
        'actors': ['bear', 'rabbit', 'monkey', 'goat', 'puppy'],
        'first': 17,
        'last': 18,
        'lead_in': 'Các bạn nhỏ cùng nhau bảo:',
        'dialogue_lines': [
            '"Lợn con ơi, sạch lắm rồi! Lợn con không còn lười biếng như trước nữa.',
            'Chúng mình cùng dậy sớm tập thể dục với Lợn con để cho có cơ thể luôn luôn khỏe mạnh nhé!"',
        ],
    },
]

# Verified SFX paths from assets_library/sfx/CATALOG.md
SFX = [
    (1, 0.04, '01_paper_craft/book_open_1', -20, 0.14, 'opening book'),
    (1, 0.28, '07_storybook_stingers/music_box_note_1', -23, 0.85, 'intro chime'),
    (2, 0.18, '06_nature_weather/forest_morning_1', -22, 0.70, 'forest animals wake up'),
    (4, 0.42, '04_animals/pig_oink_3', -21, 0.35, 'pig snoring happily'),
    (5, 0.22, '06_nature_weather/forest_morning_2', -21, 0.60, 'sunny morning meadow'),
    (6, 0.36, '02_cartoon_motion/jump_hop_2', -20, 0.14, 'pig hops out of bed'),
    (7, 0.18, '05_home_daily/door_creak_1', -20, 0.30, 'opening cottage door'),
    (7, 0.56, '05_home_daily/running_light_1', -19, 0.35, 'pig rushes out to play'),
    (8, 0.48, '02_cartoon_motion/zip_zoom_1', -19, 0.24, 'friends scatter from smell'),
    (9, 0.24, '05_home_daily/footsteps_grass_2', -20, 0.30, 'footsteps running away'),
    (10, 0.28, '02_cartoon_motion/slide_down_2', -22, 0.22, 'lonely sad pig'),
    (11, 0.45, '04_animals/wings_flutter_3', -20, 0.35, 'lark flies down from tree'),
    (12, 0.02, '06_nature_weather/forest_morning_3', -22, 0.30, 'lark chirps gently'),
    (13, 0.14, '05_home_daily/running_light_1', -20, 0.28, 'pig runs home to bathe'),
    (13, 0.34, '05_home_daily/bath_splash_1', -18, 0.35, 'bath water splashing'),
    (13, 0.54, '05_home_daily/soap_bubbles_2', -19, 0.30, 'soap bubbles scrub'),
    (13, 0.76, '02_cartoon_motion/sparkle_magic_2', -20, 0.55, 'moonlit night sparkle'),
    (14, 0.25, '06_nature_weather/leaves_rustle_1', -21, 0.30, 'hide and seek under tree'),
    (15, 0.48, '05_home_daily/footsteps_grass_3', -20, 0.30, 'bear and rabbit run over'),
    (16, 0.68, '02_cartoon_motion/jump_hop_3', -20, 0.15, 'morning exercise hop'),
    (17, 0.15, '02_cartoon_motion/pop_bubble_2', -21, 0.10, 'excited cheer bubble'),
    (18, 0.50, '04_animals/pig_oink_1', -21, 0.25, 'happy clean pig oink'),
    (19, 0.04, '02_cartoon_motion/blink_pop_1', -21, 0.20, 'outro question card'),
    (20, 0.38, '07_storybook_stingers/music_box_note_1', -21, 1.10, 'goodnight music box'),
    (20, 0.55, '07_storybook_stingers/wind_chime_1', -24, 1.80, 'soft goodnight chime'),
]


@dataclass(frozen=True)
class Span:
    start: int
    end: int


def dump(path, data):
    path.write_text(json.dumps(data, ensure_ascii=False, indent=2) + '\n', encoding='utf-8')


def stamp(sample):
    millis = round(sample * 1000 / RATE)
    minutes, remainder = divmod(millis, 60000)
    hours, minute = divmod(minutes, 60)
    seconds, ms = divmod(remainder, 1000)
    return f'{hours:02}:{minute:02}:{seconds:02},{ms:03}'


def tokenize(text):
    plain = ''.join(ch for ch in unicodedata.normalize('NFD', text.lower()) if not unicodedata.combining(ch))
    return re.findall(r'[a-z0-9]+', plain.replace('đ', 'd'))


def recognize(source, cache, model):
    out = cache / (source.stem + '.words.json')
    if out.is_file():
        return json.loads(out.read_text(encoding='utf-8'))
    segments, _ = model.transcribe(
        str(source), language='vi', word_timestamps=True,
        beam_size=5, condition_on_previous_text=False,
    )
    words = [
        {'text': word.word, 'start': word.start, 'end': word.end, 'p': word.probability}
        for segment in segments for word in segment.words or []
    ]
    dump(out, words)
    return words


def align_segments(segments_text, words):
    """Align a list of text segments to Whisper words, returning one Span per segment."""
    tokens = [tok for seg in segments_text for tok in tokenize(seg)]
    spoken = [(tok, w) for w in words for tok in tokenize(w['text'])]
    mapping = {}
    for a, b, length in SequenceMatcher(None, tokens, [t for t, _ in spoken], autojunk=False).get_matching_blocks():
        mapping.update((a + off, b + off) for off in range(length))
    if len(mapping) < max(1, math.ceil(len(tokens) * 0.40)):
        raise ValueError(f'Too few aligned words ({len(mapping)}/{len(tokens)}): {segments_text[0]}')
    word_idx = np.interp(np.arange(len(tokens)), list(mapping), list(mapping.values())).round().astype(int)
    idx = 0
    spans = []
    for seg in segments_text:
        count = len(tokenize(seg))
        left = spoken[word_idx[idx]][1]
        right = spoken[word_idx[idx + count - 1]][1]
        spans.append(Span(round(left['start'] * RATE), round(right['end'] * RATE)))
        idx += count
    return spans


def ffmpeg_args(source, channels, filters=None):
    cmd = ['ffmpeg', '-hide_banner', '-nostdin', '-i', str(source), '-vn', '-ar', str(RATE), '-ac', str(channels)]
    return cmd + (['-af', filters] if filters else [])


def decode(source, channels=2, filters=None):
    cmd = ffmpeg_args(source, channels, filters) + ['-loglevel', 'error', '-f', 'f32le', '-']
    output = subprocess.check_output(cmd)
    return np.frombuffer(output, np.float32).reshape(-1, channels).copy()


def measure_lufs_gain(source, mono=False):
    graph = ('pan=stereo|c0=c0|c1=c0,' if mono else '') + f'loudnorm=I={TARGET_LUFS}:TP=-1.5:LRA=11:print_format=json'
    result = subprocess.run(
        ffmpeg_args(source, 2, graph) + ['-f', 'null', '-'],
        check=True, capture_output=True, encoding='utf-8', errors='replace',
    )
    block = re.search(r'\{\s*"input_i"[^}]+\}', result.stderr)
    if block is None:
        raise ValueError(f'Cannot measure LUFS for {source}: {result.stderr}')
    values = json.loads(block[0])
    change = min(TARGET_LUFS - float(values['input_i']), -1.5 - float(values['input_tp']))
    return 10 ** (change / 20)


def measure_array_lufs_gain(stereo):
    """Measure exact LUFS of an in-memory stereo array via ffmpeg loudnorm so chorus mixes match narrator LUFS."""
    with tempfile.NamedTemporaryFile(suffix='.wav', delete=False) as tf:
        tmp_path = Path(tf.name)
    try:
        render_wav(tmp_path, [stereo], normalize_peak=False)
        return measure_lufs_gain(tmp_path, mono=False)
    finally:
        tmp_path.unlink(missing_ok=True)


def pitch_shift(source, semitones, length):
    scale = 2 ** (semitones / 12)
    pitched = decode(source, 1, f'rubberband=tempo=1:pitch={scale}:formant=preserved:pitchq=quality')[:, 0]
    return np.pad(pitched[:length], (0, max(0, length - len(pitched))))


def fade_voice_edges(voice):
    ramps = np.sin(np.linspace(0, math.pi / 2, round(0.012 * RATE), dtype=np.float32)) ** 2
    voice[:len(ramps)] *= ramps
    voice[-len(ramps):] *= ramps[::-1]
    return voice


def ramp(n):
    return np.sin(np.linspace(0, math.pi / 2, n, dtype=np.float32))[:, None] ** 2


def character(source, actor_id):
    voice = fade_voice_edges(decode(source, 1)[:, 0])
    length = len(voice)
    if actor_id == 'cacban_01':
        # Single voice -> lively group chorus with +1.2 / -1.2 semitone formant-preserved layers
        # delayed 38ms & 54ms with subtle stereo pan, then LUFS-matched to TARGET_LUFS!
        extra_tail = round(0.060 * RATE)
        stereo = np.zeros((length + extra_tail, 2), dtype=np.float32)
        stereo[:length] = voice[:, None]
        for semitones, delay_s, db, pan in [(1.2, 0.038, -7.5, -0.32), (-1.2, 0.054, -8.5, 0.32)]:
            off = round(delay_s * RATE)
            layer = fade_voice_edges(pitch_shift(source, semitones, length))
            angle = math.pi / 4 * (1.0 + pan)
            pan_vec = math.sqrt(2.0) * np.array([math.cos(angle), math.sin(angle)], dtype=np.float32)
            stereo[off:off + length] += (layer * (10 ** (db / 20)))[:, None] * pan_vec
        stereo *= measure_array_lufs_gain(stereo)
        return stereo, length
    gain = measure_lufs_gain(source, mono=True)
    stereo = np.repeat((voice * gain)[:, None], 2, axis=1).astype(np.float32)
    return stereo, length


def ambience(origin, words):
    """Build seamless warm background loop from quiet pauses in the original narration."""
    gaps = []
    for left, right in zip(words, words[1:]):
        a = round((left['end'] + 0.13) * RATE)
        b = round((right['start'] - 0.13) * RATE)
        if b - a >= round(0.45 * RATE):
            region = origin[a:b]
            trimmed_len = (len(region) // 2400) * 2400
            if trimmed_len < 2400:
                continue
            peaks = np.max(np.abs(region[:trimmed_len].reshape(-1, 2400, 2)), axis=(1, 2))
            rms = float(np.sqrt(np.mean(region ** 2)))
            if rms > 0.00008 and float(peaks.max()) < max(0.018, rms * 6.5) and rms < 0.025:
                gaps.append((a, b, rms))
    if not gaps:
        rng = np.random.default_rng(707)
        noise = rng.normal(0.0, 10 ** (-52 / 20), size=(4 * RATE, 2)).astype(np.float32)
        return noise, 0
    top = sorted(gaps, key=lambda g: g[1] - g[0], reverse=True)[:10]
    median_rms = float(np.median([g[2] for g in top]))
    clips = [origin[a:b] * np.clip(median_rms / rms, 0.55, 1.65) for a, b, rms in sorted(top)]
    overlap = round(0.14 * RATE)
    bed = clips[0]
    for clip in clips[1:]:
        ov = min(overlap, len(bed) // 2, len(clip) // 2)
        b_cur = ramp(ov)
        join = bed[-ov:] * (1 - b_cur) + clip[:ov] * b_cur
        bed = np.concatenate((bed[:-ov], join, clip[ov:]))
    ov = min(overlap, len(bed) // 3)
    b_cur = ramp(ov)
    bed = np.concatenate((bed[-ov:] * (1 - b_cur) + bed[:ov] * b_cur, bed[ov:-ov]))
    return bed, len(clips)


def insert_voice(origin, bed, source_span, voice, position):
    size = len(voice) + LEAD + TAIL
    mix = bed[(np.arange(size) + position) % len(bed)].copy()
    mix[LEAD:LEAD + len(voice)] += voice
    blend = ramp(FADE)
    mix[:FADE] = origin[source_span.start:source_span.start + FADE] * (1 - blend) + mix[:FADE] * blend
    mix[-FADE:] = mix[-FADE:] * (1 - blend) + origin[source_span.end - FADE:source_span.end] * blend
    return mix


def compute_envelope(full_stereo, fps=30):
    mono = full_stereo.mean(axis=1)
    hop = RATE // fps
    n_frames = math.ceil(len(mono) / hop)
    rms = np.zeros(n_frames, dtype=np.float32)
    for i in range(n_frames):
        seg = mono[i * hop:(i + 1) * hop]
        if len(seg):
            rms[i] = float(np.sqrt(np.mean(seg * seg)))
    p95 = float(np.percentile(rms, 95)) if len(rms) else 1.0
    norm = np.clip(rms / max(p95, 1e-4), 0.0, 1.0)
    return [round(float(v), 4) for v in norm]


def render_wav(path, chunks, normalize_peak=True):
    peak = max(float(np.max(np.abs(chunk))) for chunk in chunks if len(chunk))
    gain = min(1.0, 10 ** (-1.4 / 20) / max(peak, 0.0001)) if normalize_peak else 1.0
    with wave.open(str(path), 'wb') as handle:
        handle.setparams((2, 2, RATE, 0, 'NONE', 'not compressed'))
        for chunk in chunks:
            for block in range(0, len(chunk), 20 * RATE):
                frames = chunk[block:block + 20 * RATE]
                handle.writeframesraw(np.round(np.clip(frames * gain, -1.0, 1.0) * 32767).astype('<i2').tobytes())


def build(project, out, cache):
    input_dir = project / 'input'
    voice_dir = input_dir / 'ep7_voices'
    audio_ext = {'.wav', '.m4a', '.mp3', '.flac', '.aac'}
    sources = [p for p in input_dir.glob(STEM + '.*') if p.suffix.lower() in audio_ext]
    if len(sources) != 1:
        raise ValueError(f'Expected one narration recording for {STEM}, found: {sources}')
    source = sources[0]

    raw_blocks = re.split(r'\n\s*\n', (input_dir / (STEM + '.srt')).read_text(encoding='utf-8-sig').strip())
    lines = [' '.join(blk.splitlines()[2:]).strip() for blk in raw_blocks if len(blk.splitlines()) >= 3]
    if len(lines) != 20:
        raise ValueError(f'Expected 20 subtitle lines in {STEM}.srt, got {len(lines)}')

    needed = [source, *(voice_dir / f'{c["id"]}.wav' for c in CAST)]
    model = None
    if any(not (cache / f'{p.stem}.words.json').is_file() for p in needed):
        from faster_whisper import WhisperModel
        model = WhisperModel('medium', device='cpu', compute_type='int8', cpu_threads=8, local_files_only=True)

    words = recognize(source, cache, model)

    # Expand line 17 into [lead_in, spoken_part] during Whisper alignment so "Các bạn nhỏ cùng nhau bảo:" stays intact!
    seg_texts = []
    line_to_seg = []
    for idx, line_txt in enumerate(lines, 1):
        entry = next((c for c in CAST if c['first'] == idx and c['lead_in']), None)
        if entry:
            lead = entry['lead_in']
            rest = line_txt[len(lead):].strip()
            line_to_seg.append((len(seg_texts), len(seg_texts) + 1))
            seg_texts.extend([lead, rest])
        else:
            line_to_seg.append((len(seg_texts), None))
            seg_texts.append(line_txt)

    aligned = align_segments(seg_texts, words)
    original_spans = []
    lead_spans = {}
    dialogue_start_spans = {}
    for line_no, (i0, i1) in enumerate(line_to_seg, 1):
        if i1 is None:
            original_spans.append(aligned[i0])
        else:
            lead_spans[line_no] = aligned[i0]
            dialogue_start_spans[line_no] = aligned[i1]
            original_spans.append(Span(aligned[i0].start, aligned[i1].end))

    origin = decode(source, filters='pan=stereo|c0=c0|c1=c0')
    origin *= measure_lufs_gain(source, mono=True)
    bed, from_source = ambience(origin, words)
    print(f'Continuous bed: {from_source} quiet source excerpts, {len(bed)/RATE:.2f}s loop', flush=True)

    chunks, edits, records = [], [], []
    original_cursor = output_cursor = 0
    revised = [None] * len(lines)

    for cfg in CAST:
        cid = cfg['id']
        first, last = cfg['first'], cfg['last']
        wav = voice_dir / f'{cid}.wav'
        cue = voice_dir / f'{cid}.json'
        if not wav.is_file() or not cue.is_file():
            raise FileNotFoundError(f'Missing {wav} or {cue}')

        # Determine source cut range; if line has narrator lead_in, preserve narrator lead_in cleanly!
        if cfg['lead_in']:
            prev_end = lead_spans[first].end
            spoken_start = dialogue_start_spans[first].start
            cut_start = min(spoken_start, max(prev_end + round(0.025 * RATE), (prev_end + spoken_start) // 2))
        else:
            lead = original_spans[first - 1].start
            before = original_spans[first - 2].end if first > 1 else 0
            cut_start = max(lead - round(0.09 * RATE), (before + lead) // 2)

        tail = original_spans[last - 1].end
        after = original_spans[last].start if last < len(lines) else tail + round(0.25 * RATE)
        cut_end = min(tail + round(0.09 * RATE), (tail + after) // 2)
        cut = Span(cut_start, cut_end)
        if cut.start < original_cursor or cut.end - cut.start < FADE * 2:
            raise ValueError(f'Overlapping or invalid source cut for {cid}: {cut}')

        dry, duration = character(wav, cid)
        heard = recognize(wav, cache, model)
        spans = align_segments(cfg['dialogue_lines'], heard)
        spans[-1] = Span(spans[-1].start, duration)

        chunks.append(origin[original_cursor:cut.start])
        output_cursor += cut.start - original_cursor
        insert = insert_voice(origin, bed, cut, dry, output_cursor)
        begin = output_cursor + LEAD

        for offset, sp in enumerate(spans):
            line_idx = (first - 1) + offset
            if offset == 0 and cfg['lead_in']:
                # Line 17 starts at narrator lead-in (shifted into output time) and ends at end of sentence 1 in cacban_01
                lead_out_start = output_cursor - (cut.start - lead_spans[first].start)
                revised[line_idx] = Span(max(0, lead_out_start), begin + min(len(dry), sp.end + round(0.10 * RATE)))
            else:
                revised[line_idx] = Span(
                    begin + max(0, sp.start - round(0.045 * RATE)),
                    begin + min(len(dry), sp.end + round(0.110 * RATE)),
                )

        end = begin + duration
        records.append({
            'id': cid,
            'file': wav.relative_to(project).as_posix(),
            'cue_file': cue.relative_to(project).as_posix(),
            'speaker': cfg['speaker'],
            'actors': cfg['actors'],
            'lines': [first, last],
            'start': round(begin / RATE, 6),
            'end': round(end / RATE, 6),
            'start_sample': begin,
            'end_sample': end,
            'mix_end': round((begin + len(dry)) / RATE, 6),
            'source_start': round(cut.start / RATE, 6),
            'source_end': round(cut.end / RATE, 6),
        })
        print(
            f'{cid:10s} L{first:02d}-{last:02d} source {cut.start/RATE:7.3f}-{cut.end/RATE:7.3f}'
            f' -> {begin/RATE:7.3f}-{end/RATE:7.3f} (dur {duration/RATE:.2f}s)',
            flush=True,
        )
        chunks.append(insert)
        output_cursor += len(insert)
        original_cursor = cut.end
        edits.append((cut, len(insert)))

    chunks.append(origin[original_cursor:])
    full_audio = np.concatenate(chunks, axis=0)
    total = len(full_audio)

    def shifted(at):
        shift = 0
        for cut, size in edits:
            if at < cut.start:
                break
            if at < cut.end:
                return cut.start + shift + round(size * (at - cut.start) / (cut.end - cut.start))
            shift += size - (cut.end - cut.start)
        return at + shift

    for i, sp in enumerate(original_spans):
        if revised[i] is None:
            revised[i] = Span(shifted(sp.start), min(total, shifted(sp.end + round(0.095 * RATE))))

    for i in range(len(revised) - 1):
        one, two = revised[i], revised[i + 1]
        if one.end > two.start:
            mid = (one.end + two.start) // 2
            revised[i] = Span(one.start, mid)
            revised[i + 1] = Span(mid, two.end)

    if not all(a.start < a.end <= total for a in revised):
        raise ValueError('Invalid subtitle spans after alignment')

    out.mkdir(parents=True, exist_ok=True)
    out.joinpath('subtitles_synced.srt').write_text(
        '\n\n'.join(f'{i}\n{stamp(c.start)} --> {stamp(c.end)}\n{line}'
                    for i, (c, line) in enumerate(zip(revised, lines), 1)) + '\n',
        encoding='utf-8',
    )
    dump(out / 'voice_timeline.json', {
        'duration': round(total / RATE, 6),
        'sample_rate': RATE,
        'target_lufs': TARGET_LUFS,
        'voices': records,
    })

    fps = 30
    full_env = compute_envelope(full_audio, fps=fps)
    voice_envs = {}
    for rec in records:
        f0 = int(rec['start'] * fps)
        f1 = min(len(full_env), math.ceil(rec['end'] * fps))
        voice_envs[rec['id']] = {'start_frame': f0, 'end_frame': f1, 'values': full_env[f0:f1]}
    dump(out / 'voice_envelope.json', {
        'fps': fps,
        'duration': round(total / RATE, 6),
        'frame_count': len(full_env),
        'frames': full_env,
        'voices': voice_envs,
    })

    cues = []
    for line_no, fraction, effect, level, fade, note in SFX:
        cap = revised[line_no - 1]
        rel = f'assets_library/sfx/{effect}.mp3'
        if not (project / rel).is_file():
            raise FileNotFoundError(f'Missing SFX asset: {rel}')
        cues.append({
            'time': round((cap.start + (cap.end - cap.start) * fraction) / RATE, 4),
            'file': rel,
            'volume_db': level,
            'fade_out': fade,
            'line': line_no,
            'note': note,
        })
    dump(out / 'sfx_cue.json', cues)
    render_wav(out / 'audio_full.wav', [full_audio])
    print(
        f'\nDone! {len(revised)} subtitles, {len(records)} voices, {len(cues)} SFX\n'
        f'Total audio_full.wav: {stamp(total)} ({total/RATE:.2f}s)',
        flush=True,
    )


def main():
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument('--alignment-cache', type=Path, help='Optional reusable Whisper word timings folder')
    opts = ap.parse_args()
    with tempfile.TemporaryDirectory(prefix='mistory_ep7_') as scratch:
        cache = opts.alignment_cache or Path(scratch)
        cache.mkdir(parents=True, exist_ok=True)
        build(PROJECT, EPISODE, cache)


if __name__ == '__main__':
    main()
