"""Episode 8 Automated QA Validator & 10-Shot Storyboard Grid Generator.

Validates across the ENTIRE timeline (0.0s -> duration at 0.25s steps) in BOTH 16:9 (1920x1080) and 9:16 (1080x1920):
1. Anti-Moonwalk Lock (|vx| > 2 px/s => facing matches sign of vx unless allowBackstep=True)
2. Eye-Line Match (left actor faces right, right actor faces left in dialogue pairs)
3. Ground Lock (grounded actors have footGapPx <= 2.0 px)
4. 180-Degree Rule (lighthouse stays left of open sea/whales)
5. Safe-Zone & Text Overflow Check (cards fit inside safe area with zero overflow)
6. Generates labeled 10-shot preview grids:
   - episodes/ep8/preview/storyboard_grid_16x9.png
   - episodes/ep8/preview/storyboard_grid_9x16.png
   plus individual full-res stills for close inspection.
"""
from __future__ import annotations

import functools
import http.server
import json
import os
from pathlib import Path
import sys
import threading

from PIL import Image, ImageDraw, ImageFont
from playwright.sync_api import sync_playwright

EP = Path(__file__).resolve().parent
ROOT = EP.parents[1]
PREVIEW_DIR = EP / 'preview'
FONT_PATH = ROOT / 'shared' / 'fonts' / 'Baloo2-Bold.ttf'


def start_static_server(root: Path):
    class QuietHandler(http.server.SimpleHTTPRequestHandler):
        def log_message(self, *args):
            pass

    srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(QuietHandler, directory=str(root)))
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    return srv, srv.server_address[1]


def load_font(size: int):
    try:
        return ImageFont.truetype(str(FONT_PATH), size)
    except Exception:
        return ImageFont.load_default()


def build_grid(img_entries: list[tuple[str, Path]], out_path: Path, is_tall: bool) -> None:
    cols, rows = 5, 2
    cell_w, cell_h = (360, 640) if is_tall else (576, 324)
    pad = 18
    label_h = 34
    grid_w = pad + cols * (cell_w + pad)
    grid_h = pad + rows * (cell_h + label_h + pad) + 46

    canvas = Image.new('RGB', (grid_w, grid_h), (10, 22, 36))
    draw = ImageDraw.Draw(canvas)
    title_font = load_font(24)
    lbl_font = load_font(16)
    title = f"Episode 8 Storyboard QA Grid — {'9:16 Shorts (1080x1920)' if is_tall else '16:9 Cinema (1920x1080)'}"
    draw.text((pad, 12), title, fill=(255, 209, 102), font=title_font)

    for idx, (label, path) in enumerate(img_entries[:10]):
        r, c = divmod(idx, cols)
        x0 = pad + c * (cell_w + pad)
        y0 = 48 + pad + r * (cell_h + label_h + pad)
        with Image.open(path) as im:
            thumb = im.convert('RGB').resize((cell_w, cell_h), Image.Resampling.LANCZOS)
            canvas.paste(thumb, (x0, y0))
        draw.rectangle([x0, y0, x0 + cell_w, y0 + cell_h], outline=(110, 165, 195), width=2)
        draw.text((x0 + 4, y0 + cell_h + 6), label, fill=(246, 241, 231), font=lbl_font)

    out_path.parent.mkdir(parents=True, exist_ok=True)
    canvas.save(out_path)


def parse_srt_cues(path: Path) -> list[tuple[float, float, str]]:
    if not path.is_file():
        return []
    blocks = path.read_text(encoding='utf-8-sig').strip().split('\n\n')
    out = []
    for blk in blocks:
        lines = [ln.strip() for ln in blk.splitlines() if ln.strip()]
        if len(lines) < 3 or '-->' not in lines[1]:
            continue
        a, b = lines[1].split('-->')
        def to_s(s):
            s = s.strip().replace(',', '.')
            h, m, sec = s.split(':')
            return int(h) * 3600 + int(m) * 60 + float(sec)
        out.append((to_s(a), to_s(b), ' '.join(lines[2:])))
    return out


def overlay_sample_subtitle(png_path: Path, text: str, is_tall: bool) -> None:
    """Draws a preview-only Baloo 2 subtitle overlay onto captured preview stills so safe-zone framing can be judged visually."""
    if not text:
        return
    with Image.open(png_path) as im:
        img = im.convert('RGBA')
        W, H = img.size
        draw = ImageDraw.Draw(img)
        fsize = 48 if is_tall else 38
        font = load_font(fsize)
        # Wrap to <= 2 lines
        words = text.split()
        max_w = int(W * (0.84 if is_tall else 0.80))
        lines = []
        cur = []
        for w in words:
            cand = ' '.join(cur + [w])
            if cur and draw.textlength(cand, font=font) > max_w:
                lines.append(' '.join(cur))
                cur = [w]
            else:
                cur.append(w)
        if cur:
            lines.append(' '.join(cur))
        lines = lines[:2]

        base_y = int(H * (0.815 if is_tall else 0.905))
        step = int(fsize * 1.25)
        start_y = base_y - (len(lines) - 1) * step // 2
        for i, ln in enumerate(lines):
            tw = draw.textlength(ln, font=font)
            tx = (W - tw) / 2
            ty = start_y + i * step
            # Outline + shadow
            for ox in (-3, -2, 0, 2, 3):
                for oy in (-3, -2, 0, 2, 3):
                    if ox or oy:
                        draw.text((tx + ox, ty + oy), ln, font=font, fill=(14, 28, 44, 220))
            draw.text((tx, ty), ln, font=font, fill=(255, 252, 240, 255))
        img.convert('RGB').save(png_path)


def run_qa() -> dict:
    PREVIEW_DIR.mkdir(parents=True, exist_ok=True)
    storyboard = json.loads((EP / 'storyboard.json').read_text(encoding='utf-8-sig'))
    timeline = json.loads((EP / 'voice_timeline.json').read_text(encoding='utf-8-sig'))
    srt_cues = parse_srt_cues(EP / 'subtitles_synced.srt')
    duration = float(timeline['duration'])

    def sub_at(t: float) -> str:
        for a, b, txt in srt_cues:
            if a - 0.15 <= t <= b + 0.15:
                return txt
        return ''

    srv, port = start_static_server(ROOT)
    report = {
        'duration': duration,
        'formats': {},
        'total_violations': 0,
        'passed': True,
    }

    s07 = next(s for s in storyboard['shots'] if s['id'] == 'shot_07_ecu_match_fireflies')
    s08 = next(s for s in storyboard['shots'] if s['id'] == 'shot_08_gears_hero')
    extra_checkpoints = [
        ('shot_07a_match_ecu', round(s07['start'] + 1.6, 2)),
        ('shot_08a_gears_ecu', round(s08['start'] + (s08['end'] - s08['start']) * 0.35, 2)),
        ('shot_10b_iris_closing', round(duration - 2.3, 2)),
    ]

    try:
        with sync_playwright() as p:
            args = ['--enable-gpu', '--ignore-gpu-blocklist'] + (['--use-angle=d3d11'] if os.name == 'nt' else [])
            try:
                browser = p.chromium.launch(channel='chrome', headless=True, args=args)
            except Exception:
                browser = p.chromium.launch(headless=True, args=args)

            for tag, W, H in [('16x9', 1920, 1080), ('9x16', 1080, 1920)]:
                is_tall = H > W
                page = browser.new_page(viewport={'width': W, 'height': H})
                page_errors = []
                page.on('pageerror', lambda e: (page_errors.append(str(e)), print('  [PAGEERROR]', e)))
                page.on('console', lambda m: print(f'  [CONSOLE {m.type}]', m.text) if m.type in ('error', 'warning') else None)
                page.on('requestfailed', lambda req: print(f'  [REQFAIL] {req.url}: {req.failure}'))
                page.goto(f'http://127.0.0.1:{port}/episodes/ep8/index.html?capture&size={W}x{H}')
                page.wait_for_function('window.__ep8Capture && window.__ep8Capture.ready', timeout=15000)

                # Sweep full timeline at 0.25s steps
                samples = [round(i * 0.25, 3) for i in range(int(duration / 0.25) + 1)]
                tels = page.evaluate('(ts) => ts.map((t) => window.__ep8.inspectAt(t))', samples)

                violations = {
                    'page_errors': list(page_errors),
                    'moonwalk': [],
                    'eyeline': [],
                    'ground_gap': [],
                    'rule180': [],
                    'card_safezone': [],
                    'subject_cutoff': [],
                }

                for tel in tels:
                    t = tel['time']
                    for act in tel.get('actors', []):
                        vx = act.get('vx', 0.0)
                        facing = act.get('facing')
                        if abs(vx) > 2.0 and not act.get('allowBackstep', False):
                            expected = 'right' if vx > 0 else 'left'
                            if facing != expected:
                                violations['moonwalk'].append({'t': t, 'shot': tel['shotId'], 'actor': act['id'], 'vx': round(vx, 2), 'facing': facing})
                        if act.get('grounded', False) and act.get('jumpHeight', 0) <= 0.01:
                            if act.get('footGapPx', 0) > 2.0:
                                violations['ground_gap'].append({'t': t, 'shot': tel['shotId'], 'actor': act['id'], 'gap': act['footGapPx']})
                        # Check subject visible inside screen horizontal bounds (except entering flight)
                        sx = act.get('screenX', W * 0.5)
                        if act['id'] == 'bo' and (sx < W * 0.05 or sx > W * 0.95):
                            violations['subject_cutoff'].append({'t': t, 'shot': tel['shotId'], 'actor': act['id'], 'screenX': round(sx, 1)})

                    for pair in tel.get('dialoguePairs', []):
                        if not (pair['leftX'] < pair['rightX'] and pair['leftFacing'] == 'right' and pair['rightFacing'] == 'left'):
                            violations['eyeline'].append({'t': t, 'shot': tel['shotId'], **pair})

                    r180 = tel.get('rule180')
                    if r180 and not r180.get('valid', True):
                        violations['rule180'].append({'t': t, 'shot': tel['shotId'], **r180})

                    max_bot = H * (0.75 if is_tall else 0.85)
                    for card in tel.get('cards', []):
                        if (
                            card.get('overflow', False)
                            or card['left'] < W * 0.03
                            or card['right'] > W * 0.97
                            or card['top'] < H * 0.03
                            or card['bottom'] > max_bot
                        ):
                            violations['card_safezone'].append({'t': t, 'shot': tel['shotId'], **card})

                # Capture 10 storyboard shot stills (+ subtitle preview overlay)
                grid_items = []
                for sh in storyboard['shots']:
                    pt = float(sh['preview_time'])
                    page.evaluate('(t) => window.__ep8.inspectAt(t)', pt)
                    png_p = PREVIEW_DIR / f"shot_{sh['index']:02d}_{tag}.png"
                    page.screenshot(path=str(png_p))
                    overlay_sample_subtitle(png_p, sub_at(pt), is_tall)
                    grid_items.append((f"S{sh['index']:02d} ({pt:.1f}s): {sh['id'].replace('shot_', '')}", png_p))

                # Extra closeup checkpoints (16:9)
                if not is_tall:
                    for name, pt in extra_checkpoints:
                        page.evaluate('(t) => window.__ep8.inspectAt(t)', pt)
                        png_p = PREVIEW_DIR / f'{name}_{tag}.png'
                        page.screenshot(path=str(png_p))
                        overlay_sample_subtitle(png_p, sub_at(pt), is_tall)

                grid_out = PREVIEW_DIR / f'storyboard_grid_{tag}.png'
                build_grid(grid_items, grid_out, is_tall)
                page.close()

                v_count = sum(len(v) for v in violations.values())
                report['formats'][tag] = {
                    'frames_checked': len(tels),
                    'violations_count': v_count,
                    'violations': violations,
                    'grid_path': str(grid_out),
                }
                report['total_violations'] += v_count
                if v_count > 0:
                    report['passed'] = False
                print(f"[{tag}] Checked {len(tels)} frames | violations={v_count} | grid={grid_out.name}")
                for k, vlist in violations.items():
                    if vlist:
                        print(f"   FAIL {k}: {len(vlist)} -> sample: {vlist[0]}")

            browser.close()
    finally:
        srv.shutdown()

    (EP / 'qa_report.json').write_text(json.dumps(report, ensure_ascii=False, indent=2) + '\n', encoding='utf-8')
    if not report['passed']:
        raise SystemExit(f"QA FAILED with {report['total_violations']} violation(s). Inspect episodes/ep8/qa_report.json.")
    print('QA PASSED: 0 moonwalk, 0 eye-line, 0 ground-gap, 0 180-rule, 0 safe-zone overflow violations!')
    return report


if __name__ == '__main__':
    run_qa()
