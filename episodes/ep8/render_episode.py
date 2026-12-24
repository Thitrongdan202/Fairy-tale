"""Episode 8 ("Chú Rái Cá Nhỏ Và Ngọn Đèn Hải Đăng") Renderer.

Modes:
- --tests : Render 2 short 16:9 verification clips (with ElevenLabs audio + SFX + Baloo 2 subs) into episodes/ep8/test_clips/:
            1) test_01_dialogue_ots.mp4     (Seagull landing + OTS dialogue with Bo)
            2) test_02_lighthouse_climax.mp4 (Meshing bronze gears + match-cut hero beam explosion & whale leap)
- --final : Render both complete MP4 deliverables into episodes/ep8/output/:
            1) ep8_rai_ca_nho_hai_dang_16x9.mp4 (1920x1080, 30fps, H.264 High, AAC 192kbps)
            2) ep8_rai_ca_nho_hai_dang_9x16.mp4 (1080x1920, 30fps, dedicated vertical framing)
Preserves episodes/ep8/work/tts_cache/ strictly across runs!
"""
from __future__ import annotations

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
from render_final import ensure_ffmpeg, parse_srt, build_ass

CAPTURE = ROOT / 'papercraft' / 'skills' / 'papercraft' / 'scripts' / 'capture.py'
RATE = 48000
FPS = 30
STEP = RATE // FPS
WIDE = '1920x1080'
TALL = '1080x1920'


def capture(tmp: Path, shots: list[str], size: str) -> None:
    subprocess.run(
        [
            sys.executable, '-u', '-B', str(CAPTURE), str(ROOT), *shots,
            '--page', 'episodes/ep8/index.html',
            '--hook', '__ep8Capture',
            '--out', str(tmp),
            '--size', size,
        ],
        cwd=ROOT,
        check=True,
    )


def slice_soundtrack(master_wav: Path, tmp: Path, pieces: list[tuple[int, int]], subs, fmt: str) -> int:
    clock = 0
    entries = []
    with wave.open(str(master_wav), 'rb') as master, wave.open(str(tmp / 'mix.wav'), 'wb') as mix:
        mix.setparams(master.getparams())
        assert (master.getnchannels(), master.getsampwidth(), master.getframerate()) == (2, 2, RATE)
        for start, length in pieces:
            master.setpos(start)
            raw = master.readframes(length)
            if len(raw) != length * 4:
                raise ValueError('Short read from audio_full.wav')
            mix.writeframes(raw)
            for a, b, text in subs:
                lo = max(round(a * RATE), start)
                hi = min(round(b * RATE), start + length)
                if hi - lo >= STEP:
                    entries.append(((clock + lo - start) / RATE, (clock + hi - start) / RATE, text))
            clock += length
    build_ass(entries, str(tmp / 'subs.ass'), font_name='Baloo 2', fmt=fmt)
    return clock


def chunk_timelines(jobs: dict[str, list[tuple[int, int]]]):
    for name, pieces in jobs.items():
        idx = 0
        for start, count in pieces:
            while count > 0:
                length = min(count, 45 * RATE)
                frames = math.ceil(length / STEP)
                yield name, f'{name}_{idx:02d}', start, frames
                start += length
                count -= length
                idx += 1


def verify_mp4(path: Path, size: str, samples: int, frames: int) -> None:
    info = json.loads(subprocess.check_output(
        ['ffprobe', '-v', 'error', '-show_streams', '-of', 'json', str(path)],
    ))
    video = next(s for s in info['streams'] if s['codec_type'] == 'video')
    audio = next(s for s in info['streams'] if s['codec_type'] == 'audio')
    if (
        f"{video['width']}x{video['height']}" != size
        or int(video['nb_frames']) != frames
        or int(audio['channels']) != 2
        or int(audio['sample_rate']) != RATE
    ):
        raise RuntimeError(f'Stream mismatch in {path.name}: video={video}, audio={audio}')
    subprocess.run(['ffmpeg', '-v', 'error', '-xerror', '-i', str(path), '-f', 'null', '-'], check=True)
    mb = path.stat().st_size / (1024 * 1024)
    print(f'Verified {path.name} | {samples / RATE:.2f}s | {frames} frames | {size} | {mb:.2f} MB')


def safe_save_mp4(src: Path, dst: Path) -> Path:
    try:
        src.replace(dst)
        return dst
    except PermissionError:
        alt = dst.with_name(dst.stem + '_new' + dst.suffix)
        for i in range(2, 20):
            if not alt.exists():
                break
            alt = dst.with_name(f'{dst.stem}_new{i}{dst.suffix}')
        shutil.copy2(src, alt)
        print(f'NOTE: {dst.name} đang được mở bởi trình phát khác -> đã lưu bản mới tại {alt.name}')
        return alt


def render_jobs(master_wav: Path, tmp: Path, dest: Path, jobs: dict[str, list[tuple[int, int]]], subs, size: str) -> None:
    dest.mkdir(parents=True, exist_ok=True)
    clips = list(chunk_timelines(jobs))
    capture(
        tmp,
        [f'{slug}:timeline={frames / FPS:.12f},{FPS},{start / RATE:.12f}' for _, slug, start, frames in clips],
        size,
    )
    fmt = '9:16' if size == TALL else '16:9'
    for name, pieces in jobs.items():
        samples = slice_soundtrack(master_wav, tmp, pieces, subs, fmt)
        frames = math.ceil(samples / STEP)
        lines = ['ffconcat version 1.0']
        for key, slug, _, n in clips:
            if key == name:
                lines.extend([f"file '{slug}.mp4'", f'duration {n / FPS:.12f}'])
        (tmp / 'video.ffconcat').write_text('\n'.join(lines) + '\n', encoding='ascii')

        last = samples - (frames - 1) * STEP
        durations = rf'setts=duration=if(eq(N\,{frames - 1})\,{last}\,{STEP})'
        out_tmp = tmp / f'{name}.mp4'
        subprocess.run([
            'ffmpeg', '-v', 'error', '-y', '-f', 'concat', '-safe', '0', '-i', 'video.ffconcat',
            '-i', 'mix.wav', '-map', '0:v:0', '-map', '1:a:0',
            '-vf', 'settb=1/48000,setpts=N*1600,subtitles=filename=subs.ass:fontsdir=fonts',
            '-fps_mode', 'passthrough',
            '-c:v', 'libx264', '-profile:v', 'high', '-preset', 'medium', '-crf', '17',
            '-pix_fmt', 'yuv420p', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709',
            '-g', '60', '-bf', '0', '-enc_time_base', '1:48000',
            '-bsf:v', durations, '-video_track_timescale', '48000', '-movie_timescale', '48000',
            '-c:a', 'aac', '-b:a', '192k', '-ar', '48000', '-movflags', '+faststart',
            str(out_tmp),
        ], cwd=tmp, check=True)
        verify_mp4(out_tmp, size, samples, frames)
        safe_save_mp4(out_tmp, dest / out_tmp.name)


def main() -> None:
    ensure_ffmpeg()
    ap = argparse.ArgumentParser(description=__doc__)
    grp = ap.add_mutually_exclusive_group(required=True)
    grp.add_argument('--tests', action='store_true')
    grp.add_argument('--final', action='store_true')
    ap.add_argument('--only', choices=('16:9', '9:16'), default=None, help='Render only one aspect ratio')
    args = ap.parse_args()

    master_wav = EP / 'audio_full.wav'
    srt_path = EP / 'subtitles_synced.srt'
    if not master_wav.is_file() or not srt_path.is_file():
        raise SystemExit('Run python episodes/ep8/build_audio.py first to produce audio_full.wav and subtitles_synced.srt.')

    with wave.open(str(master_wav), 'rb') as wf:
        assert wf.getframerate() == RATE
        total = wf.getnframes()
    subs = parse_srt(str(srt_path))

    # Clean stray temporary raw mix file if present (KEEP work/tts_cache/ strictly intact!)
    raw_mix = EP / 'work' / 'raw_mix.wav'
    if raw_mix.is_file():
        raw_mix.unlink()

    with tempfile.TemporaryDirectory(dir=EP, prefix='work_ep8_tmp_') as work:
        tmp = Path(work)
        os.environ.update(TEMP=work, TMP=work)
        (tmp / 'fonts').mkdir()
        shutil.copy(ROOT / 'shared' / 'fonts' / 'Baloo2-Bold.ttf', tmp / 'fonts')

        if args.tests:
            s = lambda sec: min(total, max(0, round(sec * RATE)))
            test_jobs = {
                # 6s clip: Seagull swooping & landing + OTS dialogue with Bo
                'test_01_dialogue_ots': [(s(46.2), s(6.0))],
                # 6s clip: Meshing bronze gears -> Match-cut golden beam explosion + Whale breach highlight
                'test_02_lighthouse_climax': [(s(94.2), s(3.8)), (s(115.0), s(2.4))],
            }
            render_jobs(master_wav, tmp, EP / 'test_clips', test_jobs, subs, WIDE)
            return

        dest = EP / 'output'
        if args.only in (None, '16:9'):
            render_jobs(master_wav, tmp, dest, {'ep8_rai_ca_nho_hai_dang_16x9': [(0, total)]}, subs, WIDE)
        if args.only in (None, '9:16'):
            render_jobs(master_wav, tmp, dest, {'ep8_rai_ca_nho_hai_dang_9x16': [(0, total)]}, subs, TALL)


if __name__ == '__main__':
    main()
