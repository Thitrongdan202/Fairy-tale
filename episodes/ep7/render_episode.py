"""Episode 7 ("Lợn Con Sạch Lắm Rồi") renderer.
- --previews : Capture 8 pairs of 16:9 + 9:16 stills into episodes/ep7/preview/
- --final    : Render the 2 final MP4s (16:9 full + 1 complete 9:16 Shorts) into episodes/ep7/output/
"""
import argparse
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

STILLS = [
    ('01_intro_meadow', 3.50),       # Sunny meadow + Intro Card "Lợn Con Sạch Lắm Rồi"
    ('02_pig_sleep', 32.50),         # Cozy interior — Piglet sleeping on blue pillow
    ('03_window_peek', 45.20),       # Piglet peeking out through open wooden window
    ('04_friends_flee', 56.20),      # Piglet bursts out with stink clouds -> Bear & Rabbit hold noses & flee
    ('05_lark_advise', 79.50),       # Sad Piglet + Chị Sơn Ca talking (sonca_01)
    ('06_bath_bubbles', 89.00),      # Piglet scrubbing in bubbly wooden tub + soap prop
    ('07_moonlight_clean', 102.50),  # Moonlit forest hide-and-seek -> clean Piglet joins friends
    ('08_exercise_outro', 135.50),   # Fresh morning + exercise group + Outro Question Card
]


def capture(tmp, shots, size):
    page = 'episodes/ep7/index.html?res=1.6'
    subprocess.run(
        [
            sys.executable, '-u', '-B', str(CAPTURE), str(ROOT), *shots,
            '--page', page, '--hook', '__ep7Capture', '--out', str(tmp), '--size', size,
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


def soundtrack(tmp, pieces, subs, fmt):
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
            mix.writeframes(raw)
            for a, b, text in subs:
                lo, hi = max(round(a * RATE), start), min(round(b * RATE), start + length)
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


def movies(tmp, dest, jobs, subs, size):
    dest.mkdir(exist_ok=True)
    clips = list(timelines(jobs))
    capture(
        tmp,
        [f'{slug}:timeline={frames/FPS:.12f},{FPS},{start/RATE:.12f}' for _, slug, start, frames in clips],
        size,
    )
    for name, pieces in jobs.items():
        samples = soundtrack(tmp, pieces, subs, '9:16' if size == TALL else '16:9')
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
    for flag in ('previews', 'final'):
        flags.add_argument('--' + flag, action='store_true')
    args = parser.parse_args()

    with tempfile.TemporaryDirectory(dir=EP, prefix='work_ep7_') as work:
        tmp = Path(work)
        os.environ.update(TEMP=work, TMP=work)
        if args.previews:
            preview(tmp)
            return

        audio = EP / 'audio_full.wav'
        with wave.open(str(audio), 'rb') as wav:
            assert wav.getframerate() == RATE
            total = wav.getnframes()
        subs = parse_srt(str(EP / 'subtitles_synced.srt'))
        if len(subs) != 20:
            raise ValueError(f'Expected 20 subtitle lines, got {len(subs)}')

        (tmp / 'fonts').mkdir()
        shutil.copy(ROOT / 'shared/fonts/Baloo2-Bold.ttf', tmp / 'fonts')
        build_audio_master(
            'ffmpeg', str(audio), str(tmp / 'master.wav'),
            math.ceil(total * 10000 / RATE) / 10000,
            sfx_cues=load_sfx_cues(str(EP / 'sfx_cue.json')),
        )
        dest = EP / 'output'
        movies(tmp, dest, {'ep7_lon_con_sach_lam_roi_16x9': [(0, total)]}, subs, WIDE)
        movies(tmp, dest, {'ep7_lon_con_sach_lam_roi_9x16': [(0, total)]}, subs, TALL)


if __name__ == '__main__':
    main()
