"""Build the 48 kHz dialogue master, aligned captions, Rhubarb windows and SFX cues."""
import argparse
from dataclasses import dataclass
from difflib import SequenceMatcher
import json
import os
from pathlib import Path
import re
import subprocess
import unicodedata
import wave

import numpy as np

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[1]
INPUT = ROOT / "input"
VOICES = INPUT / "ep4_voices"
RATE = 48000
FADE = round(.009 * RATE)
TARGET_LUFS = -18
REPLACEMENTS = [
    (6, 9, "deme_01"), (11, 11, "decon_01"), (14, 15, "deme_02"),
    (20, 21, "soi_01"), (26, 26, "decon_02"), (28, 28, "soi_02"),
    (30, 31, "decon_03"), (33, 34, "soi_03"), (37, 39, "decon_04"),
    (46, 47, "soi_04"), (57, 59, "decon_05"), (63, 64, "deme_03"),
]
LEAD_IN = "Dê con liền nói:"
WORD = re.compile(r"[^\W\d_]+", re.UNICODE)


@dataclass
class Caption:
    number: int
    text: str


def words(text):
    return WORD.findall(unicodedata.normalize("NFC", text.lower()))


def plain(word):
    return "".join(ch for ch in unicodedata.normalize("NFD", word.replace("đ", "d"))
                   if not unicodedata.combining(ch))


def run_ffmpeg(*args):
    return subprocess.run(["ffmpeg", "-hide_banner", "-nostdin", *map(str, args)],
                          capture_output=True, check=True)


def mastered_pcm(path):
    """Measure integrated loudness, then apply FFmpeg's measured filter."""
    norm = f"loudnorm=I={TARGET_LUFS}:TP=-2:LRA=11"
    mono = f"aresample={RATE},aformat=channel_layouts=mono"
    measured = run_ffmpeg("-i", path, "-af", f"{mono},{norm}:print_format=json",
                          "-f", "null", "-")
    report = json.loads(re.findall(rb"\{[^{}]+\}", measured.stderr)[-1])
    params = ":".join(f"measured_{name}={report['input_' + source]}" for name, source in
                      [("I", "i"), ("TP", "tp"), ("LRA", "lra"), ("thresh", "thresh")])
    effect = f"{mono},{norm}:{params}:offset={report['target_offset']}:linear=true"
    pcm = run_ffmpeg("-v", "error", "-i", path, "-af", effect, "-ar", RATE,
                     "-ac", 1, "-f", "f32le", "-").stdout
    return np.frombuffer(pcm, dtype="<f4")


def recognize(paths, cache):
    """Get Vietnamese word-level timecodes from a local faster-whisper model."""
    model = None
    for path in paths:
        saved = cache / f"{path.stem}_words.json" if cache else None
        if saved and saved.is_file():
            yield json.loads(saved.read_text(encoding="utf-8"))
            continue
        if model is None:
            from faster_whisper import WhisperModel
            # Pipe 16 kHz samples to Whisper, independent of PyAV API versions.
            model = WhisperModel("medium", device="cpu", compute_type="int8",
                                 local_files_only=True, cpu_threads=min(8, os.cpu_count() or 1))
        pcm = run_ffmpeg("-v", "error", "-i", path, "-ar", 16000, "-ac", 1, "-f", "f32le", "-")
        samples = np.frombuffer(pcm.stdout, dtype="<f4")
        segments, _ = model.transcribe(samples, language="vi", word_timestamps=True,
                                       vad_filter=True, condition_on_previous_text=False, beam_size=3)
        found = [{"word": w.word, "start": w.start, "end": w.end, "probability": w.probability}
                 for seg in segments for w in seg.words]
        if saved:
            saved.write_text(json.dumps(found, ensure_ascii=False, indent=2), encoding="utf-8")
        yield found


def align(expected, recognized, length):
    """Align script words over the whole recording, tolerating ASR substitutions."""
    records = [(token, row["start"], row["end"]) for row in recognized for token in words(row["word"])]
    if not records:
        raise ValueError("Word alignment requires recognizable speech")
    spoken = [row[0] for row in records]
    a = [plain(w) for w in expected]
    b = [plain(w) for w in spoken]
    n, m = len(a), len(b)
    back = np.zeros((n + 1, m + 1), dtype=np.uint8)
    back[0, 1:] = 2
    back[1:, 0] = 1
    older = [float(j) for j in range(m + 1)]
    for i, word in enumerate(a, 1):
        current = [float(i)]
        for j, heard in enumerate(b, 1):
            if expected[i - 1] == spoken[j - 1]:
                penalty = 0
            elif word == heard:
                penalty = .22
            else:
                penalty = 1.1
            d = older[j - 1] + penalty
            skip_script, skip_spoken = older[j] + 1, current[-1] + 1
            if d <= min(skip_script, skip_spoken):
                current.append(d)
            elif skip_script <= skip_spoken:
                back[i, j] = 1
                current.append(skip_script)
            else:
                back[i, j] = 2
                current.append(skip_spoken)
        older = current

    times = {}
    i, j = n, m
    while i or j:
        op = back[i, j]
        if op == 0:
            times[i - 1] = records[j - 1][1:]
            i -= 1
            j -= 1
        elif op == 1:
            i -= 1
        else:
            j -= 1
    known = sorted(times)
    if len(known) < .65 * n:
        raise ValueError("Insufficient coverage for cue-level alignment")
    for before, after in zip([-1, *known], [*known, n]):
        first = times[before][1] if before >= 0 else 0
        last = max(first, times[after][0] if after < n else length)
        for k in range(before + 1, after):
            count = after - before - 1
            times[k] = (first + (last - first) * (k - before - 1) / count,
                        first + (last - first) * (k - before) / count)
    similarity = SequenceMatcher(None, a, b, autojunk=False).ratio()
    return [times[k] for k in range(n)], similarity


def cue_indices(captions):
    flat, spans = [], {}
    for caption in captions:
        first = len(flat)
        flat.extend(words(caption.text))
        spans[caption.number] = (first, len(flat) - 1)
    return flat, spans


def at(seconds):
    return round(seconds * RATE)


def quiet_cut(pcm, left, right):
    """Choose a low-energy seam between adjacent words, near the midpoint."""
    center = (left + right) / 2
    if right <= left + .005:
        return min(len(pcm), max(0, at(center)))
    lo, hi = max(left, center - .10), min(right, center + .10)
    candidates = np.arange(at(lo), at(hi) + 1, max(1, at(.002)))
    reach = at(.004)
    def cost(sample):
        signal = pcm[max(0, sample - reach):sample + reach]
        return np.sqrt(np.mean(signal * signal)) + abs(sample / RATE - center) * .035
    return min(candidates, key=cost)


def clock(sample):
    total = round(1000 * sample / RATE)
    hour, remainder = divmod(total, 3600000)
    minute, remainder = divmod(remainder, 60000)
    second, milli = divmod(remainder, 1000)
    return f"{hour:02}:{minute:02}:{second:02},{milli:03}"


def save_json(filename, data):
    (HERE / filename).write_text(json.dumps(data, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")


def timed_effects(captions):
    home = "05_home_daily/"
    animals = "04_animals/"
    motions = "02_cartoon_motion/"
    ending = "07_storybook_stingers/"
    plan = [
        (4, .15, animals + "goat_bleat_2.mp3", -25),
        (7, .08, motions + "blink_pop_1.mp3", -20),
        (16, .61, home + "door_close_1.mp3", -23),
        (17, .62, animals + "bear_growl_1.mp3", -26),
        (19, .25, home + "running_light_1.mp3", -24),
        (19, .70, home + "door_knock_1.mp3", -19),
        (22, .17, home + "freesound_community-footsteps-on-wooden-flooring-6878.mp3", -28),
        (31, .02, motions + "boing_spring_3.mp3", -24),
        (38, .02, motions + "blink_pop_1.mp3", -23),
        (40, .16, home + "running_light_1.mp3", -23),
        (41, .32, motions + "boing_spring_2.mp3", -24),
        (43, .64, motions + "blink_pop_1.mp3", -27),
        (45, .42, home + "running_light_1.mp3", -25),
        (45, .74, home + "door_knock_2.mp3", -19),
        (48, .12, home + "footsteps_wood_2.mp3", -28),
        (53, .26, home + "freesound_community-pushing-pulling-chair-table-wooden-furntiure-across-hard-floor-pack-26311.mp3", -29),
        (54, .10, home + "footsteps_wood_1.mp3", -28),
        (59, .03, motions + "boing_spring_3.mp3", -24),
        (60, .18, home + "running_light_1.mp3", -22),
        (62, .65, home + "door_knock_3.mp3", -23),
        (67, .18, home + "footsteps_wood_3.mp3", -30),
        (68, .14, home + "door_creak_2.mp3", -22),
        (69, .13, home + "door_close_2.mp3", -26),
        (70, .13, ending + "wind_chime_1.mp3", -31),
        (75, .00, ending + "music_box_note_1.mp3", -25),
    ]
    result = []
    for number, fraction, file, db in plan:
        a, b = captions[number]
        path = f"assets_library/sfx/{file}"
        if not (ROOT / path).is_file():
            raise FileNotFoundError(path)
        result.append({"time": round((a + fraction * (b - a)) / RATE, 3),
                       "file": path, "volume_db": db, "fade_out": .28, "subtitle_line": number})
    save_json("sfx_cue.json", result)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--word-cache", type=Path, help="Optional directory for Whisper word timecodes")
    args = parser.parse_args()
    cache = args.word_cache
    if cache:
        cache.mkdir(parents=True, exist_ok=True)

    srt = (INPUT / "ep4_de_con.srt").read_text(encoding="utf-8-sig")
    captions = [Caption(int(lines[0]), "\n".join(lines[2:]))
                for block in re.split(r"\n\s*\n", srt.strip()) for lines in [block.splitlines()]]
    if [row.number for row in captions] != list(range(1, 76)):
        raise ValueError("Expected subtitle lines 1 through 75 in order")
    narration = next(p for extension in (".m4a", ".wav", ".mp3", ".flac")
                     if (p := (INPUT / "ep4_de_con").with_suffix(extension)).is_file())
    sources = [narration, *(VOICES / f"{name}.wav" for _, _, name in REPLACEMENTS)]
    voice_words = iter(recognize(sources, cache))
    narrator = mastered_pcm(narration)
    flat, spans = cue_indices(captions)
    source_times, source_score = align(flat, next(voice_words), len(narrator) / RATE)
    print(f"Narration word match: {source_score:.1%}")
    if source_score < .70:
        raise ValueError("Narration text and recording differ too much for a safe automatic edit")

    intervals = {n: [at(source_times[a][0] - .05), at(source_times[b][1] + .10)]
                 for n, (a, b) in spans.items()}
    pieces, windows = [], []
    source_from = cursor = 0
    output_cues = {}
    removed = {n for start, end, _ in REPLACEMENTS for n in range(start, end + 1)}

    def append(pcm):
        nonlocal cursor
        if not len(pcm):
            return cursor
        if pieces:
            overlap = min(FADE, len(pieces[-1]), len(pcm))
            cross = np.linspace(0, 1, overlap, dtype=np.float32)
            pieces[-1][-overlap:] = pieces[-1][-overlap:] * (1 - cross) + pcm[:overlap] * cross
        else:
            overlap = 0
        offset = cursor - overlap
        pieces.append(pcm[overlap:].copy())
        cursor = offset + len(pcm)
        return offset

    def keep_until(end):
        offset = append(narrator[source_from:end]) - source_from
        for n, (a, b) in intervals.items():
            if (n not in removed or n == 37) and source_from <= max(0, a) < end:
                output_cues[n] = [offset + max(source_from, a), offset + min(end, b)]

    for first, last, name in REPLACEMENTS:
        first_word, last_word = spans[first][0], spans[last][1]
        prefix_count = len(words(LEAD_IN)) if first == 37 else 0
        after_prefix = first_word + prefix_count
        left_word = source_times[after_prefix - 1]
        right_word = source_times[after_prefix]
        cut = quiet_cut(narrator, left_word[1], right_word[0])
        resume = quiet_cut(narrator, source_times[last_word][1], source_times[last_word + 1][0])
        if not source_from < cut < resume <= len(narrator):
            raise ValueError(f"Invalid narrator splice for {name}: {source_from}, {cut}, {resume}")
        keep_until(cut)
        local = [Caption(n, captions[n - 1].text.removeprefix(LEAD_IN) if n == 37 else captions[n - 1].text)
                 for n in range(first, last + 1)]
        voice = mastered_pcm(VOICES / f"{name}.wav")
        cue_file = f"input/ep4_voices/{name}.json"
        rhubarb = json.loads((ROOT / cue_file).read_text(encoding="utf-8-sig"))
        if abs(len(voice) / RATE - rhubarb["metadata"]["duration"]) > .025:
            raise ValueError(f"{name} audio/effect duration mismatch")
        target, local_spans = cue_indices(local)
        voice_times, score = align(target, next(voice_words), len(voice) / RATE)
        offset = append(voice)
        for n, (a, b) in local_spans.items():
            beginning = offset + max(0, at(voice_times[a][0] - .05))
            ending = offset + min(len(voice), at(voice_times[b][1] + .10))
            if n == first:
                beginning = output_cues[37][0] if n == 37 else offset
            if n == last:
                ending = offset + len(voice)
            output_cues[n] = [beginning, ending]
        window = {"file": f"input/ep4_voices/{name}.wav", "cue_file": cue_file,
                  "speaker": name.split("_")[0], "first_line": first, "last_line": last,
                  "start": offset / RATE, "end": (offset + len(voice)) / RATE,
                  "start_sample": offset, "end_sample": offset + len(voice)}
        if first == 37:
            window["retained_narration"] = {"start": output_cues[37][0] / RATE,
                                             "end": offset / RATE, "original_cut": cut / RATE}
        windows.append(window)
        source_from = resume
        print(f"{name} [{first}–{last}] {clock(offset)}–{clock(offset + len(voice))}"
              f" | word match {score:.0%} | source cut {cut / RATE:.3f}–{resume / RATE:.3f}")

    keep_until(len(narrator))
    if set(output_cues) != set(spans):
        raise ValueError(f"Missing captions: {set(spans) - set(output_cues)}")
    for n in range(1, 75):
        a, b = output_cues[n]
        c, d = output_cues[n + 1]
        if b > c:
            seam = b if n == 39 else (b + c) // 2
            output_cues[n][1] = output_cues[n + 1][0] = seam
    if any(b <= a for a, b in output_cues.values()):
        raise ValueError("Subtitle timing is not monotonic")

    pcm = np.concatenate(pieces)
    assert len(pcm) == cursor
    temporary = HERE / "audio_full.tmp.wav"
    with wave.open(str(temporary), "wb") as wav:
        wav.setnchannels(1)
        wav.setsampwidth(2)
        wav.setframerate(RATE)
        wav.writeframes(np.round(np.clip(pcm, -.999, .999) * 32767).astype("<i2").tobytes())
    temporary.replace(HERE / "audio_full.wav")
    (HERE / "subtitles_synced.srt").write_text(
        "\n\n".join(f"{row.number}\n{clock(output_cues[row.number][0])} --> "
                    f"{clock(output_cues[row.number][1])}\n{row.text}" for row in captions) + "\n",
        encoding="utf-8")
    save_json("voice_timeline.json", {"sample_rate": RATE, "duration": cursor / RATE, "voices": windows})
    split = output_cues[39][1]
    save_json("shorts_split.json", {"split_after_subtitle_line": 39, "end_seconds": split / RATE,
                                    "end_sample": split, "timecode": clock(split),
                                    "part_2_seconds": (cursor - split) / RATE})
    timed_effects(output_cues)
    print(f"Audio: {cursor / RATE:.6f} s. Shorts split: {split / RATE:.6f} s.")


if __name__ == "__main__":
    main()
