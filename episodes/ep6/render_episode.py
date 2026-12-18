"""Episode 6 ("Gấu Con Bị Sâu Răng") renderer.
- --previews : Capture 8 pairs of 16:9 + 9:16 stills into episodes/ep6/preview/
- --tests    : Render 2 short 16:9 test clips (with audio + SFX + Baloo 2 subs) into episodes/ep6/test_clips/
- --review   : Run both --previews and --tests
- --final    : Render all 3 full MP4 deliverables (16:9 full, Shorts P1 9:16, Shorts P2 9:16) into episodes/ep6/output/
"""
import argparse
from array import array
import json
import math
import os
from pathlib import Path
import shutil
import subprocess
import sys
import tempfile
import wave

sys.dont_write_bytecode = True
EP = Path(__file__).resolve().parent
ROOT = EP.parents[1]
sys.path.insert(0, str(ROOT / 'shared'))
from render_final import ensure_ffmpeg, parse_srt, build_ass, load_sfx_cues, build_audio_master

CAPTURE = ROOT / 'papercraft/skills/papercraft/scripts/capture.py'
RATE, FPS = 48000, 30
STEP = RATE // FPS
WIDE, TALL = '1920x1080', '1080x1920'

# 8 key storyboard checkpoints covering all 5 Nordic Pastel spaces & character actions
STILLS = [
    ('01_classroom', 55.20),        # Sky blue + birch classroom, Teacher pointing at chalkboard
    ('02_kitchen_sweets', 24.50),   # Peach striped wall + mint cabinets, Bear eating honey & sweets
    ('03_bedroom_candy', 34.20),    # Lavender indigo moonlight bedroom, Bear in bed with lollipop
    ('04_toothache_mama', 71.80),   # Bear crying with coral pain waves & Mama kneeling to comfort
    ('05_clinic_exam', 78.60),      # Porcelain & mint dental clinic, Dr. Elephant examining Bear
    ('06_cutaway_cavity', 100.20),  # Organic paper vignette coral cutaway, Cavity bug poking decayed tooth
    ('07_bathroom_brush', 133.90),  # Bright morning aqua bathroom, Bear brushing teeth & bug fleeing
    ('08_ending_question', 141.50), # Clean bright morning finale + fitted Question Card
]


def capture(tmp, shots, size, part1=False):
    page = 'episodes/ep6/index.html?res=1.6' + ('&part=1' if part1 else '')
    subprocess.run(
        [
            sys.executable, '-u', '-B', str(CAPTURE), str(ROOT), *shots,
            '--page', page, '--hook', '__ep6Capture', '--out', str(tmp), '--size', size,
        ],
        cwd=ROOT, check=True,
    )


def preview(tmp, stills=STILLS):
    dest = EP / 'preview'
    dest.mkdir(exist_ok=True)
    for size, suffix in [(WIDE, '16x9'), (TALL, '9x16')]:
        shots = [f'{name}_{suffix}:time={t},2' for name, t in stills]
        capture(tmp, shots, size)
        for name, _ in stills:
            path = tmp / f'{name}_{suffix}.png'
            path.replace(dest / path.name)


def sample(sec):
    return round(sec * RATE)


def test_cuts(total):
    # Two 6-8s 16:9 highlight clips sampling exact timeline positions with audio + subtitles
    end_seg = min(sample(4.50), total - sample(148.20))
    return {
        'test_01_clinic_cutaway': [
            (sample(91.80), sample(4.00)),   # Dr. Elephant laughing/explaining in clinic
            (sample(97.50), sample(4.00)),   # Coral paper-mask cutaway with cavity bug
        ],
        'test_02_brush_ending': [
            (sample(132.40), sample(3.50)),  # Morning aqua brushing, rainbow bubbles & bug fleeing
            (sample(148.20), end_seg),       # Question card retreat + goodnight iris-out
        ],
    }


def timelines(jobs):
    for name, pieces in jobs.items():
        i = 0
        for start, count in pieces:
            while count > 0:
                length = min(count, 45 * RATE)
                frames = math.ceil(length / STEP)
                yield name, f'{name}_{i:02d}', start, frames
                start += length
                count -= length
                i += 1


def soundtrack(tmp, pieces, subs, fmt, excerpt):
    clock, entries = 0, []
    with wave.open(str(tmp / 'master.wav'), 'rb') as master, \
            wave.open(str(tmp / 'mix.wav'), 'wb') as mix:
        mix.setparams(master.getparams())
        assert (master.getnchannels(), master.getsampwidth(), master.getframerate()) == (2, 2, RATE)
        for start, length in pieces:
            master.setpos(start)
            raw = master.readframes(length)
            if len(raw) != length * 4:
                raise ValueError('Short read from mixed soundtrack')
            if excerpt:
                buf = array('h', raw)
                for i in range(480):
                    gain = math.sin(i * math.pi / 958) ** 2
                    for j in (2 * i, 2 * i + 1, -2 * i - 2, -2 * i - 1):
                        buf[j] = round(buf[j] * gain)
                raw = buf.tobytes()
            mix.writeframes(raw)
            for a, b, text in subs:
                lo, hi = max(sample(a), start), min(sample(b), start + length)
                if hi - lo >= STEP:
                    entries.append(((clock + lo - start) / RATE, (clock + hi - start) / RATE, text))
            clock += length
    build_ass(entries, str(tmp / 'subs.ass'), fmt=fmt)
    return clock


def verify(path, size, samples, frames):
    info = json.loads(subprocess.check_output(
        ['ffprobe', '-v', 'error', '-show_streams', '-of', 'json', str(path)],
    ))
    video, audio = info['streams']
    if (f"{video['width']}x{video['height']}" != size or int(video['nb_frames']) != frames
            or audio['channels'] != 2 or int(audio['sample_rate']) != RATE):
        raise RuntimeError([(s['codec_name'], s['duration'], s.get('nb_frames')) for s in (video, audio)])
    subprocess.run(['ffmpeg', '-v', 'error', '-xerror', '-i', str(path), '-f', 'null', '-'], check=True)
    print(f'Verified {path.name} | {samples/RATE:.3f}s | {frames} frames | {size}')


def movies(tmp, dest, jobs, subs, size, part1=False):
    dest.mkdir(exist_ok=True)
    clips = list(timelines(jobs))
    capture(
        tmp,
        [f'{slug}:timeline={frames/FPS:.12f},{FPS},{start/RATE:.12f}' for _, slug, start, frames in clips],
        size,
        part1,
    )
    for name, pieces in jobs.items():
        samples = soundtrack(tmp, pieces, subs, '9:16' if size == TALL else '16:9', dest.name == 'test_clips')
        frames = math.ceil(samples / STEP)
        lines = ['ffconcat version 1.0']
        for key, slug, _, n in clips:
            if key == name:
                lines.extend([f"file '{slug}.mp4'", f'duration {n/FPS:.12f}'])
        (tmp / 'video.ffconcat').write_text('\n'.join(lines) + '\n', encoding='ascii')
        last = samples - (frames - 1) * STEP
        durations = rf'setts=duration=if(eq(N\,{frames-1})\,{last}\,{STEP})'
        output = tmp / f'{name}.mp4'
        subprocess.run([
            'ffmpeg', '-v', 'error', '-y', '-f', 'concat', '-safe', '0', '-i', 'video.ffconcat',
            '-i', 'mix.wav', '-map', '0:v:0', '-map', '1:a:0',
            '-vf', 'settb=1/48000,setpts=N*1600,subtitles=filename=subs.ass:fontsdir=fonts',
            '-fps_mode', 'passthrough', '-c:v', 'libx264', '-preset', 'fast', '-crf', '17',
            '-pix_fmt', 'yuv420p', '-g', '60', '-bf', '0', '-enc_time_base', '1:48000',
            '-bsf:v', durations, '-video_track_timescale', '48000', '-movie_timescale', '48000',
            '-c:a', 'aac', '-b:a', '192k', '-ar', '48000', '-movflags', '+faststart', str(output),
        ], cwd=tmp, check=True)
        verify(output, size, samples, frames)
        output.replace(dest / output.name)


def main():
    ensure_ffmpeg()
    parser = argparse.ArgumentParser(description=__doc__)
    flags = parser.add_mutually_exclusive_group(required=True)
    for flag in ('review', 'previews', 'tests', 'final'):
        flags.add_argument('--' + flag, action='store_true')
    args = parser.parse_args()

    with tempfile.TemporaryDirectory(dir=EP, prefix='work_ep6_') as work:
        tmp = Path(work)
        os.environ.update(TEMP=work, TMP=work)
        if args.review or args.previews:
            preview(tmp)
        if args.previews:
            return

        audio = EP / 'audio_full.wav'
        with wave.open(str(audio), 'rb') as wav:
            assert wav.getframerate() == RATE
            total = wav.getnframes()
        subs = parse_srt(str(EP / 'subtitles_synced.srt'))
        split = json.loads((EP / 'shorts_split.json').read_text(encoding='utf-8-sig'))['end_sample']
        if len(subs) != 51:
            raise ValueError(f'Expected 51 subtitle lines, got {len(subs)}')

        (tmp / 'fonts').mkdir()
        shutil.copy(ROOT / 'shared/fonts/Baloo2-Bold.ttf', tmp / 'fonts')
        build_audio_master(
            'ffmpeg', str(audio), str(tmp / 'master.wav'),
            math.ceil(total * 10000 / RATE) / 10000,
            sfx_cues=load_sfx_cues(str(EP / 'sfx_cue.json')),
        )

        if args.tests or args.review:
            movies(tmp, EP / 'test_clips', test_cuts(total), subs, WIDE)
        if args.final:
            dest = EP / 'output'
            movies(tmp, dest, {'ep6_gau_con_bi_sau_rang_16x9': [(0, total)]}, subs, WIDE)
            movies(tmp, dest, {'ep6_shorts_p1_9x16': [(0, split)]}, subs, TALL, part1=True)
            movies(tmp, dest, {'ep6_shorts_p2_9x16': [(split, total - split)]}, subs, TALL)


if __name__ == '__main__':
    main()
