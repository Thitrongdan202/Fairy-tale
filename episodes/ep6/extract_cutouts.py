"""Extract all 31 Episode 6 ("Gấu Con Bị Sâu Răng") cutouts cleanly with white-detail protection."""
import argparse
import json
import math
from pathlib import Path

import cv2
import numpy as np
from PIL import Image, ImageDraw

EPISODE = Path(__file__).resolve().parent
PROJECT = EPISODE.parents[1]
DESTINATION = 'assets_library/cutouts/ep6_gau_con_bi_sau_rang'

# Sheet definitions: (preferred_filename, fallback_filename, layout_rows)
# Each row: (y0_frac, y1_frac, [(name, group), ...])
SHEETS = [
    ('ep6_gau_con_main.png', None, [
        (0.0, 1.0, [
            ('bear_idle', 'character'),
            ('bear_eat_sweets', 'character'),
            ('bear_toothache_cry', 'character'),
        ]),
    ]),
    ('ep6_gau_con_emotions.png', None, [
        (0.0, 1.0, [
            ('bear_surprised', 'character'),
            ('bear_shy_sorry', 'character'),
            ('bear_brush_teeth', 'character'),
        ]),
    ]),
    ('ep6_gau_con_bed.png', None, [
        (0.0, 1.0, [
            ('bear_bed_candy', 'character'),
        ]),
    ]),
    ('ep6_co_giao_son_duong.png', None, [
        (0.0, 1.0, [
            ('teacher_point', 'character'),
            ('teacher_smile', 'character'),
        ]),
    ]),
    ('ep6_bac_si_voi.png', None, [
        (0.0, 1.0, [
            ('doctor_examine', 'character'),
            ('doctor_explain', 'character'),
            ('doctor_advise', 'character'),
        ]),
    ]),
    ('ep6_gau_me.png', None, [
        (0.0, 1.0, [
            ('mama_worry_lead', 'character'),
            ('mama_smile_warm', 'character'),
        ]),
    ]),
    ('ep6_props_clinic.png', None, [
        (0.0, 0.49, [
            ('cavity_bug_happy', 'prop'),
            ('cavity_bug_flee', 'prop'),
            ('tooth_clean', 'prop'),
            ('tooth_decay', 'prop'),
        ]),
        (0.49, 1.0, [
            ('prop_honey_sweets', 'prop'),
            ('prop_dental_chair', 'prop'),
            ('prop_chalkboard', 'prop'),
        ]),
    ]),
    ('ep6_gau_con_actions.png', None, [
        (0.0, 1.0, [
            ('bear_walk_skip', 'character'),
            ('bear_pout_refuse', 'character'),
            ('bear_jump_joy', 'character'),
        ]),
    ]),
    ('ep6_gau_me_actions.png', None, [
        (0.0, 1.0, [
            ('mama_walk_lead', 'character'),
            ('mama_kneel_hug', 'character'),
        ]),
    ]),
    ('ep6_co_giao_son_duong_actions.png', None, [
        (0.0, 1.0, [
            ('teacher_demo_brush', 'character'),
            ('teacher_wave_encourage', 'character'),
        ]),
    ]),
    ('ep6_bac_si_voi_actions.png', 'Gemini_Generated_Image_sfja1xsfja1xsfja.png', [
        (0.0, 1.0, [
            ('doctor_treat_lean', 'character'),
            ('doctor_laugh_step', 'character'),
            ('doctor_wave_goodbye', 'character'),
        ]),
    ]),
]

# Pieces that have enclosed pure-white background holes (e.g., basket handle, chair armrest, chalkboard legs)
# For these pieces ONLY, enclosed islands whose interior pixels are pure paper-white (>=251, std<2.8) are cleared.
ALLOW_PURE_WHITE_HOLES = {
    'mama_walk_lead',
    'prop_dental_chair',
    'prop_chalkboard',
    'doctor_examine',
    'doctor_treat_lean',
    'teacher_point',
    'teacher_demo_brush',
    'bear_eat_sweets',
    'cavity_bug_happy',
    'cavity_bug_flee',
}


def find_column_splits(row_rgb, bg_rgb, count):
    """Find `count - 1` vertical split x-coordinates inside empty white gutters between subjects."""
    h, w = row_rgb.shape[:2]
    if count == 1:
        return [0, w]
    dist = np.linalg.norm(row_rgb.astype(np.float32) - bg_rgb, axis=2)
    ink_per_col = (dist > 22.0).sum(axis=0)
    splits = [0]
    for i in range(1, count):
        center = round(w * i / count)
        lo = max(splits[-1] + 20, round(center - w * 0.12))
        hi = min(w - 20, round(center + w * 0.12))
        window = ink_per_col[lo:hi]
        zeros = np.flatnonzero(window == 0)
        if len(zeros):
            # Pick the middle of the widest zero-ink run
            breaks = np.where(np.diff(zeros) > 1)[0]
            runs = np.split(zeros, breaks + 1)
            best = max(runs, key=len)
            cut = lo + int(best[len(best) // 2])
        else:
            cut = lo + int(np.argmin(window))
        splits.append(cut)
    splits.append(w)
    return splits


def bleed_rgb(rgb, opaque_mask, iters=4):
    """Spread edge colors outward into transparent pixels to avoid white mipmap halos."""
    col = rgb.astype(np.float32).copy()
    filled = opaque_mask.copy()
    for _ in range(iters):
        vp = np.pad(col * filled[:, :, None], ((1, 1), (1, 1), (0, 0)))
        fp = np.pad(filled, 1).astype(np.float32)
        acc = vp[:-2, 1:-1] + vp[2:, 1:-1] + vp[1:-1, :-2] + vp[1:-1, 2:]
        cnt = fp[:-2, 1:-1] + fp[2:, 1:-1] + fp[1:-1, :-2] + fp[1:-1, 2:]
        new = (~filled) & (cnt > 0)
        if not new.any():
            break
        col[new] = acc[new] / cnt[new][:, None]
        filled |= new
    col[~filled] = 0.0
    return np.clip(np.round(col), 0, 255).astype(np.uint8)


def extract_piece(roi_rgb, bg_rgb, name, tol=16.0, pad=12):
    """Cleanly remove white backdrop while protecting white coats, dresses, pillows, teeth, and foam."""
    h, w = roi_rgb.shape[:2]
    rgb = roi_rgb.astype(np.float32)
    dist = np.linalg.norm(rgb - bg_rgb, axis=2)

    # 1. Exterior flood fill from a 1px white border so only connected outside backdrop is removed
    is_bg_cand = (dist <= tol).astype(np.uint8)
    padded = np.ones((h + 2, w + 2), dtype=np.uint8)
    padded[1:-1, 1:-1] = is_bg_cand
    _, labels = cv2.connectedComponents(padded, connectivity=4)
    hard_bg = labels[1:-1, 1:-1] == labels[0, 0]

    # 2. Optionally clear enclosed pure-white background holes (basket handle, chair frame, chalkboard legs)
    if name in ALLOW_PURE_WHITE_HOLES:
        inner_cand = (dist <= 11.0) & (~hard_bg)
        n_holes, hole_lbl, stats, _ = cv2.connectedComponentsWithStats(inner_cand.astype(np.uint8), connectivity=4)
        for lbl in range(1, n_holes):
            area = int(stats[lbl, cv2.CC_STAT_AREA])
            if area < 90:
                continue
            region = hole_lbl == lbl
            # Erode 2px to inspect interior core away from outline antialiasing
            eroded = cv2.erode(region.astype(np.uint8), np.ones((3, 3), np.uint8), iterations=1) > 0
            sample = rgb[eroded] if eroded.any() else rgb[region]
            med = np.median(sample, axis=0)
            std = float(np.std(sample))
            # Paper background is near-pure neutral white (>=251.5 all channels, very low texture std)
            # White coats/teeth/dresses have warm/cool shading (B/R tint or lower luminance)
            if float(med.min()) >= 251.5 and (float(med.max()) - float(med.min())) <= 3.0 and std <= 2.6:
                hard_bg |= region

    # 3. Clean edge antialiasing & color decontamination in a 2px fringe around hard_bg
    fringe = (cv2.dilate(hard_bg.astype(np.uint8), np.ones((5, 5), np.uint8)) > 0) & (~hard_bg)
    soft_lo, soft_hi = tol * 0.65, tol * 1.55
    ramp = np.clip((dist - soft_lo) / max(1.0, soft_hi - soft_lo), 0.0, 1.0)

    # Brightness-axis unmixing against white backdrop: crisp dark ink outlines stay 100% opaque
    lum_bg = float(bg_rgb.mean())
    lum = rgb.mean(axis=2)
    solid = (~hard_bg) & (~fringe)
    # Estimate local foreground luminance from nearest solid pixel
    _, nearest_idx = cv2.distanceTransformWithLabels(
        (~solid).astype(np.uint8), cv2.DIST_L2, 3, labelType=cv2.DIST_LABEL_PIXEL
    )
    # Use simple ramp on fringe + brightness unmix where edge is clearly darker than paper
    alpha = np.where(hard_bg, 0.0, 1.0).astype(np.float32)
    alpha[fringe] = np.where(lum[fringe] < lum_bg - 35.0, np.maximum(ramp[fringe], 0.85), ramp[fringe])
    alpha[alpha < 0.08] = 0.0

    # Decontaminate semi-transparent fringe pixels so no white halo appears on dark backgrounds
    out_rgb = rgb.copy()
    mix = fringe & (alpha > 0.0) & (alpha < 1.0)
    if mix.any():
        am = np.maximum(alpha[mix], 0.25)[:, None]
        out_rgb[mix] = np.clip((rgb[mix] - (1.0 - am) * bg_rgb) / am, 0.0, 255.0)

    alpha_u8 = np.clip(np.round(alpha * 255.0), 0, 255).astype(np.uint8)

    # Drop tiny stray noise specks (< 25 px) outside main artwork while keeping tear drops / bubbles / stars
    n_fg, fg_lbl, fg_stats, _ = cv2.connectedComponentsWithStats((alpha_u8 > 24).astype(np.uint8), connectivity=8)
    for lbl in range(1, n_fg):
        if int(fg_stats[lbl, cv2.CC_STAT_AREA]) < 24:
            alpha_u8[fg_lbl == lbl] = 0

    ys, xs = np.nonzero(alpha_u8 > 12)
    if not len(xs):
        raise ValueError(f'Empty cutout for {name}')
    x0, x1 = int(xs.min()), int(xs.max()) + 1
    y0, y1 = int(ys.min()), int(ys.max()) + 1

    bw, bh = x1 - x0, y1 - y0
    canvas = np.zeros((bh + 2 * pad, bw + 2 * pad, 4), dtype=np.uint8)
    canvas[pad:pad + bh, pad:pad + bw, :3] = np.clip(np.round(out_rgb[y0:y1, x0:x1]), 0, 255).astype(np.uint8)
    canvas[pad:pad + bh, pad:pad + bw, 3] = alpha_u8[y0:y1, x0:x1]
    canvas[:, :, :3] = bleed_rgb(canvas[:, :, :3], canvas[:, :, 3] > 24, iters=4)
    return Image.fromarray(canvas, mode='RGBA'), (x0, y0, x1, y1)


def write_preview(items, out_path):
    """Checkerboard contact sheet to verify clean edges & white-detail preservation."""
    cols = 6
    rows = math.ceil(len(items) / cols)
    cell = 280
    W, H = cols * cell, rows * cell
    yy, xx = np.indices((H, W))
    chk = (((xx // 16) + (yy // 16)) % 2 == 0)
    # Use a mid-dark slate checkerboard so both white halos and eaten white clothes show up immediately!
    bg = np.where(chk[:, :, None], np.array([150, 158, 168], dtype=np.uint8), np.array([118, 126, 136], dtype=np.uint8))
    canvas = Image.fromarray(bg, mode='RGB').convert('RGBA')
    draw = ImageDraw.Draw(canvas)
    for i, (name, im) in enumerate(items):
        r, c = divmod(i, cols)
        x0, y0 = c * cell, r * cell
        thumb = im.copy()
        thumb.thumbnail((cell - 24, cell - 42), Image.Resampling.LANCZOS)
        ox = x0 + (cell - thumb.width) // 2
        oy = y0 + (cell - 22 - thumb.height) // 2
        canvas.alpha_composite(thumb, (ox, oy))
        draw.rectangle([x0, y0 + cell - 22, x0 + cell - 1, y0 + cell - 1], fill=(28, 26, 24, 225))
        draw.text((x0 + 6, y0 + cell - 17), f'{name} ({im.width}x{im.height})', fill=(250, 244, 232, 255))
    canvas.convert('RGB').save(out_path)


def main():
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument('--project', type=Path, default=PROJECT)
    ap.add_argument('--out', type=Path)
    ap.add_argument('--preview', type=Path, help='Optional checkerboard contact sheet output path')
    opts = ap.parse_args()

    sheet_dir = opts.project / 'assets_library' / 'sheets'
    dest = opts.out or (opts.project / DESTINATION)
    dest.mkdir(parents=True, exist_ok=True)

    manifest = {}
    extracted = []

    for preferred, fallback, rows in SHEETS:
        sheet_path = sheet_dir / preferred
        if not sheet_path.is_file() and fallback:
            sheet_path = sheet_dir / fallback
        if not sheet_path.is_file():
            raise FileNotFoundError(f'Missing sheet: {preferred} (fallback: {fallback})')

        im = Image.open(sheet_path).convert('RGB')
        arr = np.asarray(im)
        H, W = arr.shape[:2]
        corners = np.concatenate([
            arr[:12, :12].reshape(-1, 3), arr[:12, -12:].reshape(-1, 3),
            arr[-12:, :12].reshape(-1, 3), arr[-12:, -12:].reshape(-1, 3),
        ], axis=0)
        bg_rgb = np.median(corners, axis=0).astype(np.float32)

        for y0_f, y1_f, items in rows:
            ry0, ry1 = round(H * y0_f), round(H * y1_f)
            row_arr = arr[ry0:ry1, :]
            splits = find_column_splits(row_arr, bg_rgb, len(items))
            for idx, (name, group) in enumerate(items):
                rx0, rx1 = splits[idx], splits[idx + 1]
                roi = row_arr[:, rx0:rx1]
                cut, (lx0, ly0, lx1, ly1) = extract_piece(roi, bg_rgb, name)
                out_file = dest / f'{name}.png'
                cut.save(out_file, optimize=True)
                source_box = [rx0 + lx0, ry0 + ly0, rx0 + lx1, ry0 + ly1]
                manifest[name] = {
                    'group': group,
                    'sheet': sheet_path.name,
                    'source_box': source_box,
                    'width': cut.width,
                    'height': cut.height,
                }
                extracted.append((name, cut))
                print(f'  [{len(extracted):02d}] {name:24s} {cut.width:4d}x{cut.height:4d}  ({sheet_path.name})')

    manifest_path = dest / 'manifest.json'
    manifest_path.write_text(json.dumps(manifest, ensure_ascii=False, indent=2) + '\n', encoding='utf-8')
    print(f'\nExtracted {len(extracted)} cutouts -> {dest}')
    print(f'Manifest saved -> {manifest_path}')
    if opts.preview:
        opts.preview.parent.mkdir(parents=True, exist_ok=True)
        write_preview(extracted, opts.preview)
        print(f'Preview saved -> {opts.preview}')


if __name__ == '__main__':
    main()
