"""Render the full episode and two sample-accurate Shorts through Papercraft."""
import argparse
from dataclasses import dataclass
import json
import math
import os
import shutil
from pathlib import Path
import subprocess
import sys
from textwrap import wrap
import wave

EPISODE = Path(__file__).resolve().parent
PROJECT = EPISODE.parents[1]
OUTPUT = EPISODE / "output"
CAPTURE = PROJECT / "papercraft/skills/papercraft/scripts/capture.py"
FFMPEG = "ffmpeg"
RATE = 48000
FPS = 30
SAMPLES_PER_FRAME = RATE // FPS
CHUNK = 60 * FPS

sys.dont_write_bytecode = True
sys.path.insert(0, str(PROJECT / "shared"))
from render_final import build_ass, build_audio_master, load_sfx_cues, parse_srt, sec_to_ass


@dataclass(frozen=True)
class Deliverable:
    name: str
    width: int
    height: int
    start: int
    end: int
    end_card: bool = False

    @property
    def samples(self):
        return self.end - self.start

    @property
    def frames(self):
        return math.ceil(self.samples / SAMPLES_PER_FRAME)


def ffprobe(path):
    result = subprocess.run(["ffprobe", "-v", "error", "-show_format", "-show_streams",
                             "-of", "json", str(path)], check=True, capture_output=True)
    return json.loads(result.stdout)


def render_capture(size, shots, work, angle):
    """Run the project's capture entry point, with an optional ANGLE backend."""
    argv = [str(CAPTURE), str(PROJECT), *shots, "--page", "episodes/ep4/index.html?res=1.7",
            "--out", str(work), "--size", size, "--hook", "__ep4Capture"]
    if angle == "default":
        cmd = [sys.executable, *argv]
    else:
        launch_adapter = """
import runpy, sys
from playwright.sync_api import BrowserType
launch = BrowserType.launch
angle = sys.argv[1]
sys.argv = sys.argv[2:]
def backend(self, *positional, **kw):
    switches = [s for s in kw.get('args', []) if not s.startswith('--use-angle=')]
    switches += ['--use-angle=' + angle, '--enable-unsafe-swiftshader',
                 '--ignore-certificate-errors', '--use-high-performance-gpu']
    if angle == 'vulkan':
        switches.append('--enable-features=Vulkan')
    return launch(self, *positional, **{**kw, 'args': switches})
BrowserType.launch = backend
runpy.run_path(sys.argv[0], run_name='__main__')
"""
        cmd = [sys.executable, "-c", launch_adapter, angle, *argv]
    subprocess.run(cmd, check=True, cwd=PROJECT,
                   env={**os.environ, "PYTHONDONTWRITEBYTECODE": "1"})


def collect_raw(clips, work, angle):
    all_parts = {}
    for dims in sorted({(clip.width, clip.height) for clip in clips}, reverse=True):
        shots = []
        for clip in clips:
            if (clip.width, clip.height) != dims:
                continue
            paths = []
            for chunk, frame in enumerate(range(0, clip.frames, CHUNK)):
                count = min(CHUNK, clip.frames - frame)
                slug = f"{clip.name}_raw_{chunk + 1:02d}"
                path = work / (slug + ".mp4")
                paths.append((path, count))
                # Reuse only completed chunks with the exact frame layout.
                if path.is_file() and check_raw(path, clip, count):
                    print(f"Using {path.name}", flush=True)
                    continue
                start = clip.start / RATE + frame / FPS
                shots.append(f"{slug}:timeline={count / FPS:.12f},{FPS},{start:.12f}")
            all_parts[clip.name] = paths
        if shots:
            render_capture(f"{dims[0]}x{dims[1]}", shots, work, angle)
    for clip in clips:
        for path, count in all_parts[clip.name]:
            if not check_raw(path, clip, count):
                raise RuntimeError(f"Invalid raw frames: {path}")
    return all_parts


def check_raw(path, clip, frames):
    if not path.is_file():
        return False
    try:
        video = ffprobe(path)["streams"][0]
    except (ValueError, subprocess.CalledProcessError, IndexError, KeyError):
        return False
    return (video["width"], video["height"]) == (clip.width, clip.height) and int(video["nb_frames"]) == frames


def subtitles(path, clip, captions):
    wide = clip.width > clip.height
    # Reuse the project's type, colors, safe margins and shadow.
    build_ass([], str(path), fmt="16:9" if wide else "9:16")
    header = path.read_text(encoding="utf-8")
    events = []
    offset, end = clip.start / RATE, clip.end / RATE
    for start, stop, text in captions:
        start, stop = max(offset, start), min(end, stop)
        if stop <= start:
            continue
        text = text.replace("{", "｛").replace("}", "｝")
        lines = r"\N".join(wrap(text, width=72 if wide else 30,
                                 break_long_words=False, break_on_hyphens=False))
        events.append(f"Dialogue: 0,{sec_to_ass(start - offset)},{sec_to_ass(stop - offset)},"
                      f"Bedtime,,0,0,0,,{{\\fad(95,100)}}{lines}")
    if clip.end_card:
        stop = clip.samples / RATE
        start = sec_to_ass(stop - 1.95)
        end = sec_to_ass(stop + .01)
        panel = ("m 244 300 l 836 300 b 853 300 867 313 867 330 l 867 400 "
                 "b 867 417 853 430 836 430 l 244 430 b 227 430 213 417 213 400 "
                 "l 213 330 b 213 313 227 300 244 300")
        events.append(f"Dialogue: 1,{start},{end},Bedtime,,0,0,0,,"
                      "{\\an7\\pos(0,0)\\fad(280,0)\\1c&HDFEFFF&\\3c&H4F7695&"
                      f"\\4c&H724249&\\bord3\\shad3\\p1}}{panel}")
        events.append(f"Dialogue: 2,{start},{end},Bedtime,,0,0,0,,"
                      "{\\an5\\pos(540,365)\\fad(280,0)\\fs51\\bord0\\shad0\\1c&H304453&}"
                      "Xem tiếp Phần 2 nhé!")
    path.write_text(header + "\n".join(events) + "\n", encoding="utf-8")


def mux(clip, paths, work, audio, captions):
    ass = work / (clip.name + ".ass")
    subtitles(ass, clip, captions)
    files = work / (clip.name + ".ffconcat")
    files.write_text("ffconcat version 1.0\n" + "".join(
        f"file '{path.name}'\nduration {frames / FPS:.12f}\n" for path, frames in paths), encoding="utf-8")
    tmp = work / (clip.name + "_encoding.mp4")
    dest = OUTPUT / (clip.name + ".mp4")
    # H.264 packets use the same timebase as the audio. Only the final video
    # packet is fractional; P1 and P2 then meet at the exact 48 kHz sample.
    final_samples = clip.samples - (clip.frames - 1) * SAMPLES_PER_FRAME
    duration = f"setts=duration=if(eq(N\\,{clip.frames - 1})\\,{final_samples}\\,{SAMPLES_PER_FRAME})"
    print(f"Encoding {dest.name} with {clip.frames} frames and {clip.samples} samples", flush=True)
    subprocess.run([
        FFMPEG, "-y", "-hide_banner", "-loglevel", "error", "-f", "concat", "-safe", "0",
        "-i", files.name, "-i", audio.name, "-vf",
        f"subtitles=filename={ass.name}:fontsdir=fonts",
        "-map", "0:v:0", "-map", "1:a:0", "-af",
        f"apad=whole_len={clip.end},atrim=start_sample={clip.start}:end_sample={clip.end},asetpts=PTS-STARTPTS",
        "-frames:v", str(clip.frames), "-c:v", "libx264", "-preset", "fast", "-crf", "17",
        "-profile:v", "high", "-pix_fmt", "yuv420p", "-g", str(FPS * 2),
        "-bf", "0", "-enc_time_base", "1:48000", "-bsf:v", duration,
        "-colorspace", "bt709", "-color_primaries", "bt709", "-color_trc", "bt709",
        "-color_range", "tv", "-c:a", "aac", "-b:a", "192k", "-ar", str(RATE),
        "-metadata:s:a:0", "language=vie", "-video_track_timescale", "48000",
        "-movie_timescale", "48000", "-movflags", "+faststart", tmp.name,
    ], cwd=work, check=True)
    print(verify(tmp, clip), flush=True)
    # Atomic replace inside the destination volume after validation.
    temp_target = dest.with_suffix(".verified")
    with tmp.open("rb") as source, temp_target.open("wb") as target:
        shutil.copyfileobj(source, target, length=1024 * 1024)
    temp_target.replace(dest)
    print(f"Saved {dest}", flush=True)


def verify(path, clip):
    data = ffprobe(path)
    by_type = {s["codec_type"]: s for s in data["streams"]}
    v, a = by_type["video"], by_type["audio"]
    assert (v["width"], v["height"], v["pix_fmt"]) == (clip.width, clip.height, "yuv420p")
    assert (v["codec_name"], a["codec_name"], a["sample_rate"], a["channels"]) == ("h264", "aac", "48000", 2)
    assert int(v["nb_frames"]) == clip.frames
    assert int(v["duration_ts"]) == int(a["duration_ts"]) == clip.samples, (v["duration_ts"], a["duration_ts"], clip.samples)
    for stream in [v, a]:
        assert stream["time_base"] == "1/48000" and abs(float(stream["start_time"])) < .0001
    null = subprocess.run([FFMPEG, "-v", "error", "-xerror", "-i", str(path), "-map", "0:v",
                           "-map", "0:a", "-f", "null", "-"], check=True, capture_output=True)
    assert not null.stderr
    return {"file": clip.name + ".mp4", "duration": clip.samples / RATE, "bytes": path.stat().st_size,
            "width": v["width"], "height": v["height"], "frames": clip.frames}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--work", required=True, type=Path, help="Cache for render chunks and intermediate audio")
    parser.add_argument("--angle", choices=["default", "gl", "vulkan", "swiftshader", "d3d11", "d3d11-warp"],
                        default="default", help="ANGLE backend to use for capture")
    parser.add_argument("--only", choices=["wide", "p1", "p2", "shorts"])
    parser.add_argument("--capture-only", action="store_true")
    parser.add_argument("--mux-only", action="store_true")
    args = parser.parse_args()
    work = args.work.resolve()
    work.mkdir(parents=True, exist_ok=True)
    OUTPUT.mkdir(parents=True, exist_ok=True)
    clip_wav = EPISODE / "audio_full.wav"
    with wave.open(str(clip_wav)) as wav:
        total = wav.getnframes()
        assert wav.getframerate() == RATE
    split = json.loads((EPISODE / "shorts_split.json").read_text(encoding="utf-8"))["end_sample"]
    assert 0 < split < total
    wide = Deliverable("ep4_de_con_nhanh_tri_16x9", 1920, 1080, 0, total)
    p1 = Deliverable("ep4_shorts_p1_9x16", 1080, 1920, 0, split, end_card=True)
    p2 = Deliverable("ep4_shorts_p2_9x16", 1080, 1920, split, total)
    clips = {None: [wide, p1, p2], "wide": [wide], "shorts": [p1, p2], "p1": [p1], "p2": [p2]}[args.only]
    if args.mux_only:
        raw = {clip.name: [
            (work / f"{clip.name}_raw_{i + 1:02d}.mp4", min(CHUNK, clip.frames - frame))
            for i, frame in enumerate(range(0, clip.frames, CHUNK))] for clip in clips}
        for clip in clips:
            for path, count in raw[clip.name]:
                if not check_raw(path, clip, count):
                    raise RuntimeError(f"Missing or invalid chunk: {path}")
    else:
        raw = collect_raw(clips, work, args.angle)
    if args.capture_only:
        return
    fontdir = work / "fonts"
    fontdir.mkdir(exist_ok=True)
    for font in (PROJECT / "shared/fonts").glob("*.ttf"):
        shutil.copyfile(font, fontdir / font.name)
    master = work / "ep4_audio_master.wav"
    mix_length = math.ceil(total * 10000 / RATE) / 10000
    build_audio_master(FFMPEG, str(clip_wav), str(master), mix_length,
                       sfx_cues=load_sfx_cues(str(EPISODE / "sfx_cue.json")))
    captions = parse_srt(str(EPISODE / "subtitles_synced.srt"))
    if len(captions) != 75:
        raise ValueError("Expected all 75 captions")
    for clip in clips:
        mux(clip, raw[clip.name], work, master, captions)


if __name__ == "__main__":
    main()
