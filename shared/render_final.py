"""Reusable single- or dual-aspect (16:9 & 9:16) final video + Vietnamese subtitle burn-in + SFX master mixer for MiStorybook.

Backward-compatible usage (single 9:16 <ep>_final.mp4):
  python shared/render_final.py --episode ep1 --audio input/ep1_qua_trung.m4a --srt input/ep1_qua_trung.srt --with-paper-sound

Dual-aspect + SFX cue usage (<ep>_16x9.mp4 and <ep>_9x16.mp4):
  python shared/render_final.py --episode ep1_v2 --audio input/ep1_qua_trung.m4a --srt input/ep1_qua_trung.srt --sfx-cue episodes/ep1_v2/sfx_cue.json --formats 16:9,9:16 --with-paper-sound
"""
import argparse
import json
import os
import re
import shutil
import subprocess
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
CAPTURE_PY = os.path.join(ROOT, 'papercraft', 'skills', 'papercraft', 'scripts', 'capture.py')
FONTS_DIR = os.path.join(ROOT, 'shared', 'fonts')
DEFAULT_WINGET_FFMPEG = os.path.join(os.path.expanduser('~'), 'AppData', 'Local', 'Microsoft', 'WinGet', 'Links')


def ensure_ffmpeg(ffmpeg_dir=None):
    candidates = [ffmpeg_dir, DEFAULT_WINGET_FFMPEG]
    for d in candidates:
        if d and os.path.isfile(os.path.join(d, 'ffmpeg.exe')):
            os.environ['PATH'] = d + os.pathsep + os.environ.get('PATH', '')
            break
    exe = shutil.which('ffmpeg')
    if not exe:
        raise SystemExit('ERROR: ffmpeg.exe not found on PATH or in WinGet Links. Pass --ffmpeg-dir PATH.')
    return exe


def probe_audio_info(audio_path):
    ffprobe = shutil.which('ffprobe')
    if not ffprobe or not os.path.exists(audio_path):
        return None, 2
    r = subprocess.run(
        [ffprobe, '-v', 'error', '-show_entries', 'format=duration:stream=channels', '-of', 'json', audio_path],
        capture_output=True, text=True
    )
    try:
        info = json.loads(r.stdout)
        dur = float(info.get('format', {}).get('duration', 0))
        streams = info.get('streams', [])
        ch = int(streams[0].get('channels', 2)) if streams else 2
        return (dur if dur > 0 else None), ch
    except Exception:
        return None, 2


def probe_duration(audio_path):
    dur, _ = probe_audio_info(audio_path)
    return dur


def parse_srt(path):
    with open(path, 'r', encoding='utf-8-sig') as f:
        raw = f.read().strip()
    blocks = re.split(r'\r?\n\r?\n+', raw)
    entries = []
    for blk in blocks:
        lines = [ln.strip() for ln in blk.splitlines() if ln.strip()]
        if len(lines) < 3:
            continue
        m = re.match(r'(\d{2}:\d{2}:\d{2}[,\.]\d{3})\s*-->\s*(\d{2}:\d{2}:\d{2}[,\.]\d{3})', lines[1])
        if not m:
            continue
        text = ' '.join(lines[2:])
        entries.append((srt_to_sec(m.group(1)), srt_to_sec(m.group(2)), text))
    return entries


def srt_to_sec(ts):
    ts = ts.replace(',', '.')
    h, m, s = ts.split(':')
    return int(h) * 3600 + int(m) * 60 + float(s)


def sec_to_ass(sec):
    cs = max(0, int(round(sec * 100)))
    h = cs // 360000
    m = (cs // 6000) % 60
    s = (cs // 100) % 60
    c = cs % 100
    return f'{h}:{m:02d}:{s:02d}.{c:02d}'


def chunk_words(text, max_words=6):
    """Split long subtitle lines along natural clauses into cozy 4-7 word phrases (for 9:16 mobile view)."""
    words = text.split()
    if len(words) <= 7:
        return [text]
    raw_clauses = [c.strip() for c in re.split(r'(?<=[,.?!:;])\s+', text) if c.strip()]
    phrases = []
    for cl in raw_clauses:
        cw = cl.split()
        if len(cw) <= 7:
            phrases.append(cl)
        else:
            n_sub = max(2, (len(cw) + max_words - 1) // max_words)
            per = (len(cw) + n_sub - 1) // n_sub
            for i in range(0, len(cw), per):
                phrases.append(' '.join(cw[i:i + per]))
    merged = []
    for p in phrases:
        if merged and len(p.split()) <= 3 and len(merged[-1].split()) + len(p.split()) <= 7:
            merged[-1] = merged[-1] + ' ' + p
        elif merged and len(merged[-1].split()) <= 2 and len(merged[-1].split()) + len(p.split()) <= 7:
            merged[-1] = merged[-1] + ' ' + p
        else:
            merged.append(p)
    return merged


def build_ass(entries, out_ass, font_name='Baloo 2', fmt='9:16'):
    """Build styled ASS subtitles: slim single-line cinema bottom for 16:9, or 4-7 word lower-third chunks for 9:16."""
    is_wide = fmt == '16:9'
    play_x, play_y = (1920, 1080) if is_wide else (1080, 1920)
    if is_wide:
        style_line = (
            f"Style: Bedtime,{font_name},44,&H00F5FDFF,&H00F5FDFF,&H18262F3E,&H88262F3E,"
            f"-1,0,0,0,100,100,0.3,0,1,3.6,2.0,2,140,140,46,1"
        )
    else:
        style_line = (
            f"Style: Bedtime,{font_name},60,&H00F5FDFF,&H00F5FDFF,&H18262F3E,&H88262F3E,"
            f"-1,0,0,0,100,100,0.4,0,1,4.5,2.5,2,96,96,280,1"
        )

    header = f"""[Script Info]
ScriptType: v4.00+
PlayResX: {play_x}
PlayResY: {play_y}
ScaledBorderAndShadow: yes
WrapStyle: 2

[V4+ Styles]
Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding
{style_line}

[Events]
Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text
"""
    events = []
    for t0, t1, text in entries:
        chunks = [text] if is_wide else chunk_words(text, max_words=6)
        tot_chars = max(1, sum(len(c) for c in chunks))
        cur = t0
        for i, ch in enumerate(chunks):
            dur = (t1 - t0) * (len(ch) / tot_chars)
            nxt = t1 if i == len(chunks) - 1 else min(t1, cur + dur)
            safe_txt = ch.replace('{', r'\{').replace('}', r'\}')
            events.append(f'Dialogue: 0,{sec_to_ass(cur)},{sec_to_ass(nxt)},Bedtime,,0,0,0,,{{\\fad(140,120)}}{safe_txt}')
            cur = nxt
    with open(out_ass, 'w', encoding='utf-8') as f:
        f.write(header + '\n'.join(events) + '\n')


def esc_ff_path(p):
    return p.replace('\\', '/').replace(':', r'\:')


def load_sfx_cues(sfx_path):
    if not sfx_path:
        return []
    full = os.path.join(ROOT, sfx_path) if not os.path.isabs(sfx_path) else sfx_path
    if not os.path.isfile(full):
        raise SystemExit(f'ERROR: --sfx-cue file not found: {full}')
    with open(full, 'r', encoding='utf-8-sig') as f:
        data = json.load(f)
    cues = []
    for item in data:
        fp = os.path.join(ROOT, item['file']) if not os.path.isabs(item['file']) else item['file']
        if not os.path.isfile(fp):
            raise SystemExit(f'ERROR: SFX file in {sfx_path} does not exist: {item["file"]}')
        cues.append({
            'time': float(item.get('time', 0.0)),
            'file': fp,
            'volume_db': float(item.get('volume_db', -18.0)),
            'fade_out': float(item.get('fade_out', 0.0)),
        })
    return cues


def build_audio_master(ffmpeg_exe, audio_path, out_wav, dur, paper_source_mp4=None, paper_db=-24.0, sfx_cues=None):
    """Mixes untouched 0 dB narration + optional paper flaps + optional SFX cues into one 48 kHz stereo master WAV."""
    _, orig_ch = probe_audio_info(audio_path)
    orig_layout = 'pan=stereo|c0=c0|c1=c0' if orig_ch == 1 else 'aformat=channel_layouts=stereo'

    cmd = [ffmpeg_exe, '-y', '-loglevel', 'error', '-i', audio_path]
    filters = [f'[0:a]aresample=48000,{orig_layout}[orig]']
    mix_labels = ['[orig]']
    idx = 1

    if paper_source_mp4 and os.path.isfile(paper_source_mp4):
        cmd += ['-i', paper_source_mp4]
        filters.append(f'[{idx}:a]aresample=48000,aformat=channel_layouts=stereo,volume={paper_db}dB[pa]')
        mix_labels.append('[pa]')
        idx += 1

    for c_i, cue in enumerate(sfx_cues or []):
        cmd += ['-i', cue['file']]
        cue_dur = probe_duration(cue['file']) or 0.0
        delay_ms = max(0, int(round(cue['time'] * 1000)))
        lbl = f'sfx{c_i}'
        chain = [f'[{idx}:a]aresample=48000,aformat=channel_layouts=stereo,volume={cue["volume_db"]}dB']
        if cue['fade_out'] > 0 and cue_dur > cue['fade_out']:
            st = max(0.0, cue_dur - cue['fade_out'])
            chain.append(f'afade=t=out:st={st:.3f}:d={cue["fade_out"]:.3f}')
        chain.append(f'adelay={delay_ms}|{delay_ms}:all=1[{lbl}]')
        filters.append(','.join(chain))
        mix_labels.append(f'[{lbl}]')
        idx += 1

    if len(mix_labels) == 1:
        filters.append(f'{mix_labels[0]}apad,atrim=0:{dur:.4f}[aout]')
    else:
        n_in = len(mix_labels)
        filters.append(f'{"".join(mix_labels)}amix=inputs={n_in}:duration=first:dropout_transition=0:normalize=0,atrim=0:{dur:.4f}[aout]')

    cmd += [
        '-filter_complex', ';'.join(filters),
        '-map', '[aout]', '-c:a', 'pcm_s16le', '-ar', '48000', '-ac', '2',
        out_wav,
    ]
    print(f'Mixing master audio ({len(mix_labels)} track(s): narration 0dB + {len(sfx_cues or [])} SFX cues)...')
    subprocess.run(cmd, check=True)
    return out_wav


def main():
    ap = argparse.ArgumentParser(description='Render single- or dual-aspect bedtime storybook MP4 with audio, SFX & Vietnamese subtitles.')
    ap.add_argument('--episode', required=True, help='Episode folder name under episodes/, e.g. ep1 or ep1_v2')
    ap.add_argument('--audio', required=True, help='Path to original narration+piano audio file (.m4a/.wav)')
    ap.add_argument('--srt', required=True, help='Path to Vietnamese .srt subtitle file')
    ap.add_argument('--formats', default=None, help='Comma-separated aspect formats: 16:9,9:16 (omit for legacy single 9:16 <ep>_final.mp4)')
    ap.add_argument('--sfx-cue', default=None, help='Optional JSON file with timestamped SFX cues from assets_library/sfx/')
    ap.add_argument('--fps', type=int, default=30)
    ap.add_argument('--duration', type=float, default=None, help='Override duration in seconds (default: full audio duration)')
    ap.add_argument('--font', default='Baloo 2', help='Rounded font name (Baloo 2, Quicksand, Mali)')
    ap.add_argument('--fonts-dir', default=FONTS_DIR, help='Directory containing Baloo 2 TTF files')
    ap.add_argument('--ffmpeg-dir', default=None, help='Directory containing ffmpeg.exe and ffprobe.exe')
    ap.add_argument('--with-paper-sound', action='store_true', help='Optionally mix subtle paper-sound flaps at -24 dB under original audio')
    ap.add_argument('--paper-db', type=float, default=-24.0, help='Volume offset in dB for optional paper sounds (default -24)')
    args = ap.parse_args()

    ffmpeg_exe = ensure_ffmpeg(args.ffmpeg_dir)
    audio_path = os.path.join(ROOT, args.audio) if not os.path.isabs(args.audio) else args.audio
    srt_path = os.path.join(ROOT, args.srt) if not os.path.isabs(args.srt) else args.srt

    ep_dir = os.path.join(ROOT, 'episodes', args.episode)
    out_dir = os.path.join(ep_dir, 'output')
    os.makedirs(out_dir, exist_ok=True)

    entries = parse_srt(srt_path)
    audio_dur = probe_duration(audio_path)
    dur = args.duration or (max(audio_dur or 0.0, entries[-1][1] if entries else 0.0) + 0.35)
    sfx_cues = load_sfx_cues(args.sfx_cue)
    fonts_escaped = esc_ff_path(args.fonts_dir) if args.fonts_dir and os.path.isdir(args.fonts_dir) else ''

    # Legacy single-format 9:16 mode when --formats is omitted (keeps ep1 / ep2 exact behavior)
    if not args.formats:
        ass_path = os.path.join(out_dir, f'{args.episode}_subs.ass')
        build_ass(entries, ass_path, font_name=args.font, fmt='9:16')
        cap_cmd = [
            sys.executable, CAPTURE_PY, ROOT,
            '--page', f'episodes/{args.episode}/index.html',
            '--out', f'episodes/{args.episode}/output',
            '--size', 'reel',
            f'raw:timeline={dur:.2f},{args.fps}',
            '--verify-frames', '4',
        ]
        if args.with_paper_sound:
            cap_cmd += ['--audio', '--paper-gain', '0']
        print('Running video capture:', ' '.join(cap_cmd))
        subprocess.run(cap_cmd, check=True)

        raw_mp4 = os.path.join(out_dir, 'raw.mp4')
        final_mp4 = os.path.join(out_dir, f'{args.episode}_final.mp4')
        master_wav = os.path.join(out_dir, f'{args.episode}_audio_master.wav')
        if sfx_cues:
            build_audio_master(
                ffmpeg_exe, audio_path, master_wav, audio_dur or dur,
                paper_source_mp4=raw_mp4 if args.with_paper_sound else None,
                paper_db=args.paper_db, sfx_cues=sfx_cues
            )
            audio_input = master_wav
            mix_paper_inline = False
        else:
            audio_input = audio_path
            mix_paper_inline = args.with_paper_sound

        ass_escaped = esc_ff_path(ass_path)
        sub_filter = f"subtitles='{ass_escaped}'" + (f":fontsdir='{fonts_escaped}'" if fonts_escaped else '')
        ff_cmd = [ffmpeg_exe, '-y', '-i', raw_mp4, '-i', audio_input]
        if mix_paper_inline:
            ff_cmd += [
                '-filter_complex',
                f"[0:v]{sub_filter}[v];[0:a]volume={args.paper_db}dB[pa];[1:a][pa]amix=inputs=2:duration=first:dropout_transition=0:normalize=0[a]",
                '-map', '[v]', '-map', '[a]',
            ]
        else:
            ff_cmd += ['-vf', sub_filter, '-map', '0:v:0', '-map', '1:a:0']
        ff_cmd += [
            '-c:v', 'libx264', '-profile:v', 'high', '-preset', 'slow', '-crf', '18',
            '-pix_fmt', 'yuv420p', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709',
            '-c:a', 'aac', '-b:a', '192k', '-ar', '48000', '-shortest', '-movflags', '+faststart',
            final_mp4,
        ]
        print('Running FFmpeg burn-in & audio mux:', ' '.join(ff_cmd))
        subprocess.run(ff_cmd, check=True)
        print(f'Done! Final storybook video saved to: {final_mp4}')
        return

    # Dual / multi-format mode (--formats 16:9,9:16)
    req_formats = [f.strip() for f in args.formats.split(',') if f.strip()]
    fmt_map = {'16:9': ('1080p', '16x9'), '9:16': ('reel', '9x16')}
    raw_paths = {}

    for idx_fmt, fmt in enumerate(req_formats):
        if fmt not in fmt_map:
            raise SystemExit(f'ERROR: unsupported format "{fmt}". Use 16:9 or 9:16.')
        cap_size, tag = fmt_map[fmt]
        raw_stem = f'raw_{tag}'
        cap_cmd = [
            sys.executable, CAPTURE_PY, ROOT,
            '--page', f'episodes/{args.episode}/index.html',
            '--out', f'episodes/{args.episode}/output',
            '--size', cap_size,
            f'{raw_stem}:timeline={dur:.2f},{args.fps}',
            '--verify-frames', '4',
        ]
        if args.with_paper_sound and idx_fmt == 0:
            cap_cmd += ['--audio', '--paper-gain', '0']
        print(f'Running {fmt} ({cap_size}) video capture:', ' '.join(cap_cmd))
        subprocess.run(cap_cmd, check=True)
        raw_paths[fmt] = os.path.join(out_dir, f'{raw_stem}.mp4')

    # Mix ONE shared master audio track for all formats
    first_raw = raw_paths[req_formats[0]]
    master_wav = os.path.join(out_dir, f'{args.episode}_audio_master.wav')
    build_audio_master(
        ffmpeg_exe, audio_path, master_wav, audio_dur or dur,
        paper_source_mp4=first_raw if args.with_paper_sound else None,
        paper_db=args.paper_db, sfx_cues=sfx_cues,
    )

    for fmt in req_formats:
        _, tag = fmt_map[fmt]
        ass_path = os.path.join(out_dir, f'{args.episode}_subs_{tag}.ass')
        build_ass(entries, ass_path, font_name=args.font, fmt=fmt)
        final_mp4 = os.path.join(out_dir, f'{args.episode}_{tag}.mp4')
        ass_escaped = esc_ff_path(ass_path)
        sub_filter = f"subtitles='{ass_escaped}'" + (f":fontsdir='{fonts_escaped}'" if fonts_escaped else '')
        ff_cmd = [
            ffmpeg_exe, '-y', '-i', raw_paths[fmt], '-i', master_wav,
            '-vf', sub_filter, '-map', '0:v:0', '-map', '1:a:0',
            '-c:v', 'libx264', '-profile:v', 'high', '-preset', 'slow', '-crf', '18',
            '-pix_fmt', 'yuv420p', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709',
            '-c:a', 'aac', '-b:a', '192k', '-ar', '48000', '-shortest', '-movflags', '+faststart',
            final_mp4,
        ]
        print(f'Muxing {fmt} -> {final_mp4}')
        subprocess.run(ff_cmd, check=True)
        print(f'Saved: {final_mp4}')


if __name__ == '__main__':
    main()
