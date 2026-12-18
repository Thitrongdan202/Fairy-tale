"""Build the Vietnamese narration, original-WAV Rhubarb cues and SFX timings for Episode 5."""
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
TARGET_LUFS = -18
FADE = round(.045 * RATE)
LEAD = round(.065 * RATE)
TAIL = round(.09 * RATE)
STEM = 'ep5_cao_tho_ga_trong'
SPEAKERS = {'tho': 'rabbit', 'cao': 'fox', 'ga': 'rooster', 'gau': 'bear'}
DOG_ACTORS = {'cho_01': ('dog_spotted',), 'cho_02': ('dog_golden',),
              'cho_03': ('dog_spotted', 'dog_golden')}
CAST = [
    ('cho_01', 13, 13), ('tho_01', 14, 17), ('cho_02', 19, 19),
    ('cho_03', 21, 21), ('cao_01', 23, 23), ('gau_01', 27, 27),
    ('tho_02', 28, 28), ('gau_02', 30, 30), ('tho_03', 31, 32),
    ('gau_03', 33, 33), ('gau_04', 36, 36), ('cao_02', 38, 38),
    ('ga_01', 44, 44), ('tho_04', 45, 45), ('ga_02', 48, 48),
    ('tho_05', 49, 52), ('ga_03', 53, 54), ('ga_04', 57, 59),
    ('cao_03', 61, 61), ('ga_05', 63, 65), ('cao_04', 67, 67), ('ga_06', 69, 71),
]
SFX = [
    (1, .04, '06_nature_weather/rain_gentle_1', -29, 1.9, 'opening rain'),
    (6, .24, '06_nature_weather/ice_crack_3', -23, .24, 'ice cracking'),
    (6, .52, '06_nature_weather/water_drip_1', -27, 2.4, 'meltwater drips'),
    (8, .53, '05_home_daily/door_knock_2', -20, .22, 'fox knocks'),
    (10, .75, '05_home_daily/door_close_3', -17, .23, 'door slams'),
    (12, .16, '04_animals/dog_bark_small_3', -23, .09, 'dogs arrive'),
    (20, .35, '05_home_daily/door_knock_1', -21, .25, 'dogs knock'),
    (21, .12, '04_animals/dog_bark_small_2', -27, .73, 'barks behind dialogue'),
    (24, .52, '05_home_daily/running_light_1', -20, .30, 'dogs flee'),
    (26, .40, '08_impacts_transitions/heavy_footstep_2', -23, .10, 'bear arrives'),
    (35, .40, '05_home_daily/door_knock_2', -21, .24, 'bear knocks'),
    (35, .78, '04_animals/bear_growl_1', -22, .22, 'bear growls'),
    (39, .57, '05_home_daily/running_light_1', -20, .27, 'bear flees'),
    (40, .08, '02_cartoon_motion/whoosh_soft_1', -24, .22, 'next scene'),
    (41, .44, '04_animals/wings_flutter_1', -23, .12, 'rooster arrives'),
    (46, .42, '02_cartoon_motion/pop_bubble_2', -23, .08, 'thought bubble'),
    (55, .32, '05_home_daily/footsteps_grass_2', -24, .30, 'walk home'),
    (56, .76, '04_animals/rooster_crow_1', -23, .90, 'rooster crow'),
    (62, .76, '04_animals/wings_flutter_1', -22, .12, 'rooster flaps'),
    (68, .76, '04_animals/wings_flutter_3', -22, .55, 'rooster flaps again'),
    (72, .66, '05_home_daily/door_close_3', -20, .30, 'fox bolts through door'),
    (73, .16, '05_home_daily/running_light_1', -17, .47, 'fox runs into forest'),
    (73, .49, '06_nature_weather/leaves_rustle_1', -23, .24, 'forest leaves'),
    (76, .03, '02_cartoon_motion/blink_pop_1', -24, .25, 'question card'),
    (78, .06, '07_storybook_stingers/music_box_note_1', -24, 1.7, 'goodnight music box'),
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
    segments, _ = model.transcribe(str(source), language='vi', word_timestamps=True,
                                   beam_size=5, condition_on_previous_text=False)
    words = [{'text': word.word, 'start': word.start, 'end': word.end, 'p': word.probability}
             for segment in segments for word in segment.words or []]
    dump(out, words)
    return words


def align(lines, words):
    tokens = [token for line in lines for token in tokenize(line)]
    spoken = [(token, word) for word in words for token in tokenize(word['text'])]
    mapping = {}
    for a, b, length in SequenceMatcher(None, tokens, [token for token, _ in spoken], autojunk=False).get_matching_blocks():
        mapping.update((a + offset, b + offset) for offset in range(length))
    if len(mapping) < max(1, math.ceil(len(tokens) * .43)):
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
    command = ['ffmpeg', '-hide_banner', '-nostdin', '-i', str(source),
               '-vn', '-ar', str(RATE), '-ac', str(channels)]
    return command + (['-af', filters] if filters else [])


def decode(source, channels=2, filters=None):
    command = ffmpeg_args(source, channels, filters)
    output = subprocess.check_output(command + ['-loglevel', 'error', '-f', 'f32le', '-'])
    return np.frombuffer(output, np.float32).reshape(-1, channels).copy()


def loudness_gain(source, mono=False):
    graph = ('pan=stereo|c0=c0|c1=c0,' if mono else '') + 'loudnorm=I=-18:TP=-1.5:LRA=11:print_format=json'
    result = subprocess.run(ffmpeg_args(source, 2, graph) + ['-f', 'null', '-'],
                            check=True, capture_output=True, encoding="utf-8", errors="replace")
    block = re.search(r'\{\s*"input_i"[^}]+\}', result.stderr)
    if block is None:
        raise ValueError(f'Cannot measure LUFS for {source}: {result.stderr}')
    values = json.loads(block[0])
    change = min(TARGET_LUFS - float(values['input_i']), -1.5 - float(values['input_tp']))
    return 10 ** (change / 20)


def pitch_shift(source, semitones, length):
    scale = 2 ** (semitones / 12)
    pitched = decode(source, 1, f'rubberband=tempo=1:pitch={scale}:formant=preserved:pitchq=quality')[:, 0]
    if abs(len(pitched) - length) > .060 * RATE:
        raise ValueError(f'Pitch shift unexpectedly changed the length of {source.name}')
    return np.pad(pitched[:length], (0, max(0, length - len(pitched))))


def fade_voice_edges(voice):
    ramps = np.sin(np.linspace(0, math.pi / 2, round(.012 * RATE), dtype=np.float32)) ** 2
    voice[:len(ramps)] *= ramps
    voice[-len(ramps):] *= ramps[::-1]
    return voice


def character(source, name):
    voice = decode(source, 1)[:, 0]
    length = len(voice)
    gain = loudness_gain(source, mono=True)
    if name == 'cho_02':
        voice = pitch_shift(source, 1.3, length)
    main = fade_voice_edges(voice) * gain
    extra = round(.080 * RATE) if name == 'cho_03' else 0
    stereo = np.zeros((length + extra, 2), dtype=np.float32)
    stereo[:length] = main[:, None]
    if extra:
        for semitones, delay, db, pan in [(1.5, .040, -7, -.29), (-1.5, .080, -8, .29)]:
            offset = round(delay * RATE)
            layer = fade_voice_edges(pitch_shift(source, semitones, length))
            angle = math.pi / 4 * (1 + pan)
            stereo[offset:offset + length] += (layer * gain * 10 ** (db / 20))[:, None] * (
                math.sqrt(2) * np.array([math.cos(angle), math.sin(angle)]))
    return stereo, length


def ramp(n):
    return np.sin(np.linspace(0, math.pi / 2, n, dtype=np.float32))[:, None] ** 2


def ambience(origin, words, rain):
    """Build a loop from genuinely quiet parts of the piano/rain recording."""
    gaps = []
    for left, right in zip(words, words[1:]):
        a, b = round((left['end'] + .13) * RATE), round((right['start'] - .13) * RATE)
        if b - a >= .54 * RATE:
            region = origin[a:b]
            peaks = np.max(np.abs(region[:len(region) // 2400 * 2400]).reshape(-1, 2400, 2), axis=(1, 2))
            rms = float(np.sqrt(np.mean(region ** 2)))
            if rms > .00010 and float(peaks.max()) < max(.016, rms * 6) and rms < .022:
                gaps.append((a, b, rms))
    if not gaps:
        # The library rain is also used under the freshly recorded voices.
        level = 10 ** (-43 / 20)
        return rain * (level / max(.00001, np.sqrt(np.mean(rain ** 2)))), 0
    top = sorted(gaps, key=lambda gap: gap[1] - gap[0], reverse=True)[:10]
    median_rms = float(np.median([g[2] for g in top]))
    clips = [origin[a:b] * np.clip(median_rms / rms, .55, 1.65) for a, b, rms in sorted(top)]
    overlap = round(.16 * RATE)
    blend = ramp(overlap)
    bed = clips[0]
    for clip in clips[1:]:
        join = bed[-overlap:] * (1 - blend) + clip[:overlap] * blend
        bed = np.concatenate((bed[:-overlap], join, clip[overlap:]))
    # Close the loop without a discontinuity and retain a quiet rain floor
    # through rests or changes in the excerpts' piano notes.
    bed = np.concatenate((bed[-overlap:] * (1 - blend) + bed[:overlap] * blend, bed[overlap:-overlap]))
    rain_floor = min(median_rms * .32, 10 ** (-43 / 20))
    rain = rain * (rain_floor / max(.00001, np.sqrt(np.mean(rain ** 2))))
    return bed + rain[np.arange(len(bed)) % len(rain)], len(clips)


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
    before = spans[first - 2].end
    after = spans[last].start
    gap_before = (before + lead) // 2
    gap_after = (tail + after) // 2
    return Span(max(lead - int(.10 * RATE), gap_before), min(tail + int(.10 * RATE), gap_after))


def render_wav(path, chunks):
    peak = max(float(np.max(np.abs(chunk))) for chunk in chunks if len(chunk))
    gain = min(1, 10 ** (-1.4 / 20) / max(peak, .0001))
    with wave.open(str(path), 'wb') as handle:
        handle.setparams((2, 2, RATE, 0, 'NONE', 'not compressed'))
        for chunk in chunks:
            for block in range(0, len(chunk), 20 * RATE):
                frames = chunk[block:block + 20 * RATE]
                handle.writeframesraw(np.round(frames * (gain * 32767)).astype('<i2').tobytes())


def build(project, out, cache):
    input_dir = project / 'input'
    voice_dir = input_dir / 'ep5_voices'
    audio_ext = {'.wav', '.m4a', '.mp3', '.flac', '.aac'}
    sources = [path for path in input_dir.glob(STEM + '.*') if path.suffix.lower() in audio_ext]
    if len(sources) != 1:
        raise ValueError(f'Expected one narration recording for {STEM}: {sources}')
    source = sources[0]
    lines = ['\n'.join(block.splitlines()[2:]) for block in
             re.split(r'\n\s*\n', (input_dir / (STEM + '.srt')).read_text(encoding='utf-8-sig').strip())]
    if len(lines) != 78:
        raise ValueError(f'Expected 78 subtitle lines, got {len(lines)}')

    rhubarb = project / 'tools/rhubarb/Rhubarb-Lip-Sync-1.14.0-Windows/rhubarb.exe'
    cue_dir = out / 'lip_cues'
    cue_dir.mkdir(parents=True, exist_ok=True)

    needed = [source, *(voice_dir / (name + '.wav') for name, _, _ in CAST)]
    model = None
    if any(not (cache / (path.stem + '.words.json')).is_file() for path in needed):
        from faster_whisper import WhisperModel
        model = WhisperModel('medium', device='cpu', compute_type='int8', cpu_threads=8, local_files_only=True)
    words = recognize(source, cache, model)
    original_spans = align(lines, words)
    # The recognizer skips the sobs in these two takes and interpolates onto
    # the following narrator word. Keep that word and replace all the sobbing.
    for line in (28, 45):
        old = original_spans[line - 1]
        original_spans[line - 1] = Span(old.start, original_spans[line].start - round(.10 * RATE))
    original_spans[60] = Span(round(238.54 * RATE), original_spans[60].end)
    origin = decode(source, filters='pan=stereo|c0=c0|c1=c0')
    origin *= loudness_gain(source, mono=True)
    rain = decode(project / 'assets_library/sfx/06_nature_weather/rain_gentle_1.mp3')
    seam = round(.22 * RATE)
    rain = np.concatenate((rain[-seam:] * (1 - ramp(seam)) + rain[:seam] * ramp(seam), rain[seam:-seam]))
    bed, from_source = ambience(origin, words, rain)
    print(f'Continuous bed: {from_source} quiet source excerpts, {len(bed)/RATE:.2f}s loop', flush=True)

    chunks, edits, records = [], [], []
    original_cursor = output_cursor = 0
    revised = [None] * len(lines)
    for name, first, last in CAST:
        wav = voice_dir / (name + '.wav')
        cue = cue_dir / (name + '.json')
        if not cue.exists():
            subprocess.run([str(rhubarb), '-r', 'phonetic', '-f', 'json', '--extendedShapes', 'X',
                            '--threads', '2', '-q', '-o', str(cue), str(wav)], check=True)
        cut = source_cut(original_spans, first, last)
        if cut.start < original_cursor or cut.end - cut.start < FADE * 2:
            raise ValueError(f'Overlapping or empty source edit {name}: {cut}')
        dry, duration = character(wav, name)
        heard = recognize(wav, cache, model)
        if first == last:
            start = round(heard[0]['start'] * RATE) if heard else 0
            spans = [Span(start, duration)]
        else:
            spans = align(lines[first - 1:last], heard)
            spans[-1] = Span(spans[-1].start, duration)
        chunks.append(origin[original_cursor:cut.start])
        output_cursor += cut.start - original_cursor
        insert = insert_voice(origin, bed, cut, dry, output_cursor)
        begin = output_cursor + LEAD
        for i, span in enumerate(spans, first - 1):
            revised[i] = Span(begin + max(0, span.start - round(.045 * RATE)),
                              begin + min(len(dry), span.end + round(.11 * RATE)))
        end = begin + duration
        actors = DOG_ACTORS.get(name) or (SPEAKERS[name.split('_')[0]],)
        records.append({'file': wav.relative_to(project).as_posix(),
                        'cue_file': cue.relative_to(project).as_posix(),
                        'speaker': 'dog' if name in DOG_ACTORS else actors[0], 'actors': actors,
                        'lines': [first, last], 'start': begin/RATE, 'end': end/RATE,
                        'start_sample': begin, 'end_sample': end,
                        'mix_end': (begin + len(dry))/RATE,
                        'source_start': cut.start/RATE, 'source_end': cut.end/RATE})
        print(f'{name:7} L{first:02}-{last:02} source {cut.start/RATE:7.3f}-{cut.end/RATE:7.3f} -> {begin/RATE:7.3f}-{end/RATE:7.3f}', flush=True)
        chunks.append(insert)
        output_cursor += len(insert)
        original_cursor = cut.end
        edits.append((cut, len(insert)))

    chunks.append(origin[original_cursor:])
    total = sum(map(len, chunks))

    def shifted(at):
        shift = 0
        for cut, size in edits:
            if at < cut.start:
                break
            if at < cut.end:
                return cut.start + shift + round(size * (at - cut.start) / (cut.end - cut.start))
            shift += size - (cut.end - cut.start)
        return at + shift

    for i, span in enumerate(original_spans):
        if revised[i] is None:
            revised[i] = Span(shifted(span.start), shifted(span.end + int(.095 * RATE)))
    for i in range(len(revised) - 1):
        one, two = revised[i:i + 2]
        if one.end > two.start:
            mid = (one.end + two.start) // 2
            revised[i] = Span(one.start, mid)
            revised[i + 1] = Span(mid, two.end)
    if not all(a.start < a.end <= total for a in revised):
        raise ValueError('Invalid subtitles after alignment')
    split = revised[38].end
    out.joinpath('subtitles_synced.srt').write_text('\n\n'.join(
        f'{i}\n{stamp(c.start)} --> {stamp(c.end)}\n{line}'
        for i, (c, line) in enumerate(zip(revised, lines), 1)) + '\n', encoding='utf-8')
    dump(out / 'voice_timeline.json', {'duration': total/RATE, 'sample_rate': RATE, 'voices': records})
    dump(out / 'shorts_split.json', {'split_after_subtitle_line': 39, 'end_seconds': split/RATE,
                                    'end_sample': split, 'timecode': stamp(split),
                                    'part_2_seconds': (total - split)/RATE})

    cues = []
    for line, fraction, effect, level, fade, note in SFX:
        cap = revised[line - 1]
        path = 'assets_library/sfx/' + effect + '.mp3'
        if not (project / path).is_file():
            raise FileNotFoundError(path)
        cues.append({'time': round((cap.start + (cap.end - cap.start) * fraction)/RATE, 4),
                     'file': path, 'volume_db': level, 'fade_out': fade, 'line': line, 'note': note})
    dump(out / 'sfx_cue.json', cues)
    render_wav(out / 'audio_full.wav', chunks)
    print(f'{len(revised)} subtitles, {len(records)} voices, {len(cues)} SFX',
          f'Audio {stamp(total)}, split {stamp(split)}', sep='\n', flush=True)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--alignment-cache', type=Path, help='Optional reusable Whisper word timings')
    opts = parser.parse_args()
    with tempfile.TemporaryDirectory(prefix='mistory_ep5_') as scratch:
        cache = opts.alignment_cache or Path(scratch)
        cache.mkdir(parents=True, exist_ok=True)
        build(PROJECT, EPISODE, cache)


if __name__ == '__main__':
    main()
