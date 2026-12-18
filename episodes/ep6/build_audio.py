"""Build Episode 6 ("Gấu Con Bị Sâu Răng") audio, synced SRT, voice timeline/envelope, Shorts split, and SFX cues."""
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
LEAD = round(0.065 * RATE)
TAIL = round(0.090 * RATE)
STEM = 'ep6_gau_con_bi_sau_rang'

SPEAKERS = {
    'sonduong': 'teacher',
    'gaucon': 'bear',
    'bacsi': 'doctor',
}

# 7 character voice replacements mapped to 1-based subtitle line ranges in input/ep6_gau_con_bi_sau_rang.srt
CAST = [
    ('sonduong_01', 17, 19),
    ('gaucon_01', 22, 22),
    ('bacsi_01', 25, 25),
    ('gaucon_02', 27, 28),
    ('bacsi_02', 30, 37),
    ('bacsi_03', 40, 45),
    ('gaucon_03', 47, 47),
]

# Clean Vietnamese spelling for final burn-in subtitles (matching spoken content line-by-line, 51 lines)
CLEAN_LINES = {
    1: 'Hello Mì, hôm nay Mì ở nhà có ngoan không?',
    2: 'Hôm nay ba sẽ kể cho Mì nghe một câu chuyện',
    3: 'có tên là Bạn Gấu:',
    4: 'Gấu Con Bị Sâu Răng.',
    5: 'Trong rừng có một chú Gấu Con rất thích ăn đồ ngọt.',
    6: 'Mật ong, bánh ngọt, các loại kẹo,',
    7: 'chú ăn bao nhiêu cũng không chán.',
    8: 'Gấu Con nhai kẹo suốt ngày,',
    9: 'nhiều hôm đi ngủ rồi mà mồm vẫn còn nhai kẹo.',
    10: 'Một hôm, răng Gấu Con đau nhức,',
    11: 'nó ôm mặt khóc hu hu.',
    12: 'Bao nhiêu bánh kẹo thơm ngon,',
    13: 'nhưng vì đau răng',
    14: 'nên chẳng nhấm nháp được tí nào.',
    15: 'Ở lớp học,',
    16: 'Cô giáo Sơn Dương luôn căn dặn các bạn học sinh:',
    17: '"Sau khi ăn,',
    18: 'các con phải đánh răng,',
    19: 'nhất là sau khi ăn đồ ngọt!"',
    20: 'Nhưng Gấu Con chẳng chịu nghe lời,',
    21: 'nó bảo:',
    22: '"Đánh răng trôi mất vị ngọt thì tiếc lắm!"',
    23: 'Gấu Mẹ đưa Gấu Con đến bệnh viện.',
    24: 'Bác sĩ Voi khám xong liền nói:',
    25: '"Răng của cháu bị sâu hết cả rồi!"',
    26: 'Gấu Con ngạc nhiên hỏi:',
    27: '"Cháu có ăn sâu bọ bao giờ đâu',
    28: 'mà sâu lại cắn vào răng cháu ạ?"',
    29: 'Bác sĩ Voi cười phá lên giải thích:',
    30: '"Cậu bé ngốc ơi!',
    31: 'Đó là do thức ăn,',
    32: 'nhất là các loại bánh kẹo bám vào răng',
    33: 'không được đánh rửa sạch,',
    34: 'lâu ngày sẽ biến thành sâu đục thủng chân răng,',
    35: 'làm răng đau nhức và có thể bị gãy hoặc lung lay.',
    36: 'Chắc cháu ăn quá nhiều đồ ngọt xong,',
    37: 'cháu lại không chịu đánh răng chứ gì?"',
    38: 'Gấu Con cúi đầu khẽ vâng.',
    39: 'Bác sĩ Voi ân cần chữa răng cho Gấu Con và dặn:',
    40: '"Từ nay về sau,',
    41: 'cháu phải nhớ đánh răng vào mỗi sáng sớm',
    42: 'khi mới ngủ dậy,',
    43: 'và sau các bữa ăn,',
    44: 'và đặc biệt trước khi đi ngủ.',
    45: 'Có thế mới giữ được những chiếc răng còn lại!"',
    46: 'Hết đau răng, Gấu Con sung sướng đáp:',
    47: '"Vâng ạ, cháu sẽ nhớ đánh răng mỗi ngày ạ!"',
    48: 'Câu hỏi cho Mì nè:',
    49: 'Mì có đánh răng trước khi đi ngủ không?',
    50: 'Và mỗi sáng sớm thức dậy Mì có đánh răng hay không?',
    51: 'Chúc Mì ngủ ngon nha!',
}

# Verified paths from assets_library/sfx/CATALOG.md
# (line_1based, fraction_within_line, relative_sfx_stem, volume_db, fade_out_s, note)
SFX = [
    (1, 0.04, '01_paper_craft/book_open_1', -20, 0.12, 'opening storybook'),
    (1, 0.25, '07_storybook_stingers/music_box_note_1', -23, 0.80, 'intro chime'),
    (6, 0.18, '05_home_daily/candy_wrapper_2', -20, 0.25, 'unwrapping sweets'),
    (8, 0.22, '05_home_daily/crunch_apple_2', -19, 0.20, 'chewing sweets'),
    (9, 0.45, '05_home_daily/candy_wrapper_3', -22, 0.25, 'bedtime candy wrapper'),
    (10, 0.55, '02_cartoon_motion/boing_spring_3', -21, 0.20, 'sudden toothache twinge'),
    (11, 0.35, '02_cartoon_motion/slide_down_2', -23, 0.22, 'crying in pain'),
    (15, 0.08, '02_cartoon_motion/whoosh_soft_1', -23, 0.22, 'flashback to classroom'),
    (15, 0.42, '07_storybook_stingers/bedtime_bell_2', -22, 0.25, 'classroom bell chime'),
    (16, 0.55, '01_paper_craft/pencil_sketch_2', -22, 0.25, 'chalk drawing on board'),
    (20, 0.55, '02_cartoon_motion/pop_bubble_2', -21, 0.08, 'pouting refusal'),
    (23, 0.15, '05_home_daily/footsteps_wood_2', -21, 0.35, 'mama and bear walk to clinic'),
    (23, 0.72, '05_home_daily/door_creak_1', -21, 0.30, 'entering dental clinic'),
    (26, 0.28, '02_cartoon_motion/blink_pop_1', -21, 0.18, 'bear surprised question'),
    (34, 0.35, '05_home_daily/crunch_carrot_3', -19, 0.25, 'cavity bug munching tooth'),
    (39, 0.25, '05_home_daily/toothbrush_1', -20, 0.30, 'doctor treating tooth'),
    (41, 0.40, '05_home_daily/toothbrush_3', -19, 0.25, 'brushing teeth'),
    (44, 0.40, '05_home_daily/soap_bubbles_3', -19, 0.18, 'toothpaste bubbles pop'),
    (46, 0.20, '02_cartoon_motion/sparkle_magic_2', -19, 0.45, 'toothache cured sparkle'),
    (48, 0.05, '02_cartoon_motion/blink_pop_1', -22, 0.20, 'outro question card'),
    (51, 0.05, '07_storybook_stingers/music_box_note_1', -22, 1.20, 'goodnight music box'),
    (51, 0.40, '07_storybook_stingers/wind_chime_1', -24, 1.80, 'goodnight wind chime'),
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


def align(lines, words):
    tokens = [token for line in lines for token in tokenize(line)]
    spoken = [(token, word) for word in words for token in tokenize(word['text'])]
    mapping = {}
    for a, b, length in SequenceMatcher(None, tokens, [token for token, _ in spoken], autojunk=False).get_matching_blocks():
        mapping.update((a + offset, b + offset) for offset in range(length))
    if len(mapping) < max(1, math.ceil(len(tokens) * 0.40)):
        raise ValueError(f'Too few aligned words ({len(mapping)}/{len(tokens)}): {lines[0]}')
    word_index = np.interp(np.arange(len(tokens)), list(mapping), list(mapping.values())).round().astype(int)
    index = 0
    spans = []
    for line in lines:
        count = len(tokenize(line))
        left = spoken[word_index[index]][1]
        right = spoken[word_index[index + count - 1]][1]
        spans.append(Span(round(left['start'] * RATE), round(right['end'] * RATE)))
        index += count
    return spans


def ffmpeg_args(source, channels, filters=None):
    cmd = ['ffmpeg', '-hide_banner', '-nostdin', '-i', str(source), '-vn', '-ar', str(RATE), '-ac', str(channels)]
    return cmd + (['-af', filters] if filters else [])


def decode(source, channels=2, filters=None):
    cmd = ffmpeg_args(source, channels, filters) + ['-loglevel', 'error', '-f', 'f32le', '-']
    output = subprocess.check_output(cmd)
    return np.frombuffer(output, np.float32).reshape(-1, channels).copy()


def loudness_gain(source, mono=False):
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


def ramp(n):
    return np.sin(np.linspace(0, math.pi / 2, n, dtype=np.float32))[:, None] ** 2


def fade_voice_edges(voice):
    ramps = np.sin(np.linspace(0, math.pi / 2, round(0.012 * RATE), dtype=np.float32)) ** 2
    voice[:len(ramps)] *= ramps
    voice[-len(ramps):] *= ramps[::-1]
    return voice


def character(source):
    voice = decode(source, 1)[:, 0]
    length = len(voice)
    gain = loudness_gain(source, mono=True)
    main = fade_voice_edges(voice) * gain
    stereo = np.repeat(main[:, None], 2, axis=1).astype(np.float32)
    return stereo, length


def ambience(origin, words):
    """Extract a seamless background bed (piano/room tone) from genuinely quiet gaps of the narration recording."""
    gaps = []
    for left, right in zip(words, words[1:]):
        a = round((left['end'] + 0.13) * RATE)
        b = round((right['start'] - 0.13) * RATE)
        if b - a >= round(0.50 * RATE):
            region = origin[a:b]
            trimmed_len = (len(region) // 2400) * 2400
            if trimmed_len < 2400:
                continue
            peaks = np.max(np.abs(region[:trimmed_len].reshape(-1, 2400, 2)), axis=(1, 2))
            rms = float(np.sqrt(np.mean(region ** 2)))
            if rms > 0.00008 and float(peaks.max()) < max(0.018, rms * 6.5) and rms < 0.025:
                gaps.append((a, b, rms))
    if not gaps:
        # Quiet warm room-tone fallback if no long pause exists
        rng = np.random.default_rng(606)
        n = 4 * RATE
        noise = rng.normal(0.0, 10 ** (-52 / 20), size=(n, 2)).astype(np.float32)
        return noise, 0
    top = sorted(gaps, key=lambda g: g[1] - g[0], reverse=True)[:10]
    median_rms = float(np.median([g[2] for g in top]))
    clips = [origin[a:b] * np.clip(median_rms / rms, 0.55, 1.65) for a, b, rms in sorted(top)]
    overlap = round(0.15 * RATE)
    blend = ramp(overlap)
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


def source_cut(spans, first, last):
    lead = spans[first - 1].start
    tail = spans[last - 1].end
    before = spans[first - 2].end if first > 1 else 0
    after = spans[last].start if last < len(spans) else tail + round(0.25 * RATE)
    gap_before = (before + lead) // 2
    gap_after = (tail + after) // 2
    return Span(max(lead - round(0.10 * RATE), gap_before), min(tail + round(0.10 * RATE), gap_after))


def compute_envelope(full_stereo, fps=30):
    """Compute normalized per-frame RMS voice energy envelope for 3D animation/lip-sync fallback."""
    mono = full_stereo.mean(axis=1)
    hop = RATE // fps
    n_frames = math.ceil(len(mono) / hop)
    rms = np.zeros(n_frames, dtype=np.float32)
    for i in range(n_frames):
        seg = mono[i * hop:(i + 1) * hop]
        if len(seg):
            rms[i] = float(np.sqrt(np.mean(seg * seg)))
    p95 = float(np.percentile(rms, 95)) if len(rms) else 1.0
    scale = max(p95, 1e-4)
    norm = np.clip(rms / scale, 0.0, 1.0)
    return [round(float(v), 4) for v in norm]


def render_wav(path, chunks):
    peak = max(float(np.max(np.abs(chunk))) for chunk in chunks if len(chunk))
    gain = min(1.0, 10 ** (-1.4 / 20) / max(peak, 0.0001))
    with wave.open(str(path), 'wb') as handle:
        handle.setparams((2, 2, RATE, 0, 'NONE', 'not compressed'))
        for chunk in chunks:
            for block in range(0, len(chunk), 20 * RATE):
                frames = chunk[block:block + 20 * RATE]
                handle.writeframesraw(np.round(frames * (gain * 32767)).astype('<i2').tobytes())


def build(project, out, cache):
    input_dir = project / 'input'
    voice_dir = input_dir / 'ep6_voices'
    audio_ext = {'.wav', '.m4a', '.mp3', '.flac', '.aac'}
    sources = [p for p in input_dir.glob(STEM + '.*') if p.suffix.lower() in audio_ext]
    if len(sources) != 1:
        raise ValueError(f'Expected one narration recording for {STEM}, found: {sources}')
    source = sources[0]

    raw_blocks = re.split(r'\n\s*\n', (input_dir / (STEM + '.srt')).read_text(encoding='utf-8-sig').strip())
    raw_lines = [' '.join(blk.splitlines()[2:]).strip() for blk in raw_blocks if len(blk.splitlines()) >= 3]
    if len(raw_lines) != 51:
        raise ValueError(f'Expected 51 subtitle lines in {STEM}.srt, got {len(raw_lines)}')
    lines = [CLEAN_LINES.get(i + 1, txt) for i, txt in enumerate(raw_lines)]

    needed = [source, *(voice_dir / f'{name}.wav' for name, _, _ in CAST)]
    model = None
    if any(not (cache / f'{p.stem}.words.json').is_file() for p in needed):
        from faster_whisper import WhisperModel
        model = WhisperModel('medium', device='cpu', compute_type='int8', cpu_threads=8, local_files_only=True)

    words = recognize(source, cache, model)
    original_spans = align(lines, words)

    origin = decode(source, filters='pan=stereo|c0=c0|c1=c0')
    origin *= loudness_gain(source, mono=True)
    bed, from_source = ambience(origin, words)
    print(f'Continuous bed: {from_source} quiet source excerpts, {len(bed)/RATE:.2f}s loop', flush=True)

    chunks, edits, records = [], [], []
    original_cursor = output_cursor = 0
    revised = [None] * len(lines)

    for name, first, last in CAST:
        wav = voice_dir / f'{name}.wav'
        cue = voice_dir / f'{name}.json'
        if not wav.is_file():
            raise FileNotFoundError(wav)
        if not cue.is_file():
            raise FileNotFoundError(cue)

        cut = source_cut(original_spans, first, last)
        if cut.start < original_cursor or cut.end - cut.start < FADE * 2:
            raise ValueError(f'Overlapping or empty source edit {name}: {cut}')

        dry, duration = character(wav)
        heard = recognize(wav, cache, model)
        if first == last:
            start_off = round(heard[0]['start'] * RATE) if heard else 0
            spans = [Span(start_off, duration)]
        else:
            spans = align(lines[first - 1:last], heard)
            spans[-1] = Span(spans[-1].start, duration)

        chunks.append(origin[original_cursor:cut.start])
        output_cursor += cut.start - original_cursor
        insert = insert_voice(origin, bed, cut, dry, output_cursor)
        begin = output_cursor + LEAD

        for i, sp in enumerate(spans, first - 1):
            revised[i] = Span(
                begin + max(0, sp.start - round(0.045 * RATE)),
                begin + min(len(dry), sp.end + round(0.110 * RATE)),
            )

        end = begin + duration
        speaker = SPEAKERS[name.split('_')[0]]
        records.append({
            'id': name,
            'file': wav.relative_to(project).as_posix(),
            'cue_file': cue.relative_to(project).as_posix(),
            'speaker': speaker,
            'actors': [speaker],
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
            f'{name:12s} L{first:02d}-{last:02d} source {cut.start/RATE:7.3f}-{cut.end/RATE:7.3f}'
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

    # Climax split: right after line 23 ("Gấu Mẹ đưa Gấu Con đến bệnh viện.") -> balanced Part 1 & Part 2 (< 3 min each)
    split_line = 23
    split = revised[split_line - 1].end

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

    # Per-frame (30 fps) energy envelope for full audio + per-voice clip RMS slices
    fps = 30
    full_env = compute_envelope(full_audio, fps=fps)
    voice_envs = {}
    for rec in records:
        f0 = int(rec['start'] * fps)
        f1 = min(len(full_env), math.ceil(rec['end'] * fps))
        voice_envs[rec['id']] = {
            'start_frame': f0,
            'end_frame': f1,
            'values': full_env[f0:f1],
        }
    dump(out / 'voice_envelope.json', {
        'fps': fps,
        'duration': round(total / RATE, 6),
        'frame_count': len(full_env),
        'frames': full_env,
        'voices': voice_envs,
    })

    dump(out / 'shorts_split.json', {
        'split_after_subtitle_line': split_line,
        'split_line_text': lines[split_line - 1],
        'end_seconds': round(split / RATE, 6),
        'end_sample': split,
        'timecode': stamp(split),
        'part_1_seconds': round(split / RATE, 6),
        'part_2_seconds': round((total - split) / RATE, 6),
        'total_seconds': round(total / RATE, 6),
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
        f'Total audio_full.wav: {stamp(total)} ({total/RATE:.2f}s)\n'
        f'Shorts split after L{split_line}: {stamp(split)} (Part 1: {split/RATE:.2f}s, Part 2: {(total-split)/RATE:.2f}s)',
        flush=True,
    )


def main():
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument('--alignment-cache', type=Path, help='Optional reusable Whisper word timings folder')
    opts = ap.parse_args()
    with tempfile.TemporaryDirectory(prefix='mistory_ep6_') as scratch:
        cache = opts.alignment_cache or Path(scratch)
        cache.mkdir(parents=True, exist_ok=True)
        build(PROJECT, EPISODE, cache)


if __name__ == '__main__':
    main()
