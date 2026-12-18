"""Extract all 20 clean full-body cutouts & props for Episode 7 ("Lợn Con Sạch Lắm Rồi")."""
import argparse
import json
import math
from pathlib import Path

import cv2
import numpy as np
from PIL import Image, ImageDraw

EPISODE = Path(__file__).resolve().parent
PROJECT = EPISODE.parents[1]
DESTINATION = 'assets_library/cutouts/ep7_lon_con_sach_lam_roi'

SHEETS = [
    ('ep7_lon_con_ban.png', [
        (0.0, 1.0, [
            ('pig_dirty_sleep', 'character'),
            ('pig_dirty_run', 'character'),
            ('pig_dirty_sad', 'character'),
        ]),
    ]),
    ('ep7_lon_con_sach.png', [
        (0.0, 1.0, [
            ('pig_bath', 'character'),
            ('pig_clean_idle', 'character'),
            ('pig_exercise', 'character'),
        ]),
    ]),
    ('ep7_chi_son_ca.png', [
        (0.0, 1.0, [
            ('lark_fly', 'character'),
            ('lark_talk', 'character'),
        ]),
    ]),
    ('ep7_cac_ban_choi.png', [
        (0.0, 1.0, [
            ('friend_bear_play', 'character'),
            ('friend_rabbit_play', 'character'),
            ('friend_monkey_play', 'character'),
            ('friend_goat_play', 'character'),
            ('friend_puppy_play', 'character'),
        ]),
    ]),
    ('ep7_cac_ban_actions_props.png', [
        (0.0, 0.54, [
            ('friend_bear_flee', 'character'),
            ('friend_rabbit_flee', 'character'),
            ('friend_bear_cheer', 'character'),
            ('friend_rabbit_cheer', 'character'),
        ]),
        (0.54, 1.0, [
            ('prop_window_open', 'prop'),
            ('prop_soap_sponge', 'prop'),
            ('prop_flower_bush', 'prop'),
        ]),
    ]),
]

# Only pieces whose genuine enclosed background holes (like open window panes / monkey tail loop) should be punched
ALLOW_PURE_WHITE_HOLES = {
    'prop_window_open',
    'friend_monkey_play',
    'pig_clean_idle',
}


def find_column_splits(row_rgb, bg_rgb, count):
    """Find vertical split x-coordinates inside empty white gutters between subjects."""
    h, w = row_rgb.shape[:2]
    if count == 1:
        return [0, w]
    dist = np.linalg.norm(row_rgb.astype(np.float32) - bg_rgb, axis=2)
    ink_per_col = (dist > 20.0).sum(axis=0)
    splits = [0]
    for i in range(1, count):
        center = round(w * i / count)
        lo = max(splits[-1] + 20, round(center - w * 0.14))
        hi = min(w - 20, round(center + w * 0.14))
        window = ink_per_col[lo:hi]
        zeros = np.flatnonzero(window == 0)
        if len(zeros):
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
    """Spread edge colors outward into transparent pixels to avoid white mipmap fringes."""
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


def extract_dirty_trio(arr, bg_rgb):
    """Extract the 3 dirty-pig cutouts by connected islands so tilted pillow & stink wisps stay 100% cleanly separated."""
    h, w = arr.shape[:2]
    dist = np.linalg.norm(arr.astype(np.float32) - bg_rgb, axis=2)
    fg = (dist > 15.0).astype(np.uint8)
    # Close tiny 1px gaps along outline before island grouping
    fg_closed = cv2.morphologyEx(fg, cv2.MORPH_CLOSE, np.ones((3, 3), np.uint8))
    n_cc, lbl_map, stats, centroids = cv2.connectedComponentsWithStats(fg_closed, connectivity=8)

    # Identify the 3 main bodies by area, ordered left -> right
    big = [(i, centroids[i][0]) for i in range(1, n_cc) if stats[i, cv2.CC_STAT_AREA] > 20000]
    big.sort(key=lambda t: t[1])
    if len(big) != 3:
        raise ValueError(f'Expected 3 main pig silhouettes in ep7_lon_con_ban.png, got {len(big)}')

    groups = [
        ('pig_dirty_sleep', {big[0][0]}),
        ('pig_dirty_run', {big[1][0]}),
        ('pig_dirty_sad', {big[2][0]}),
    ]
    # Assign stink wisps (smaller islands around the middle pig: cx between 540 and 1260 and y < 700) to pig_dirty_run,
    # and any tiny specks within bbox to nearest main body
    for i in range(1, n_cc):
        if i in {b[0] for b in big}:
            continue
        area = int(stats[i, cv2.CC_STAT_AREA])
        if area < 18:
            continue
        cx, cy = centroids[i]
        if 540 <= cx <= 1280 and cy < 690:
            groups[1][1].add(i)
        else:
            dists = [abs(cx - bx) for _, bx in big]
            groups[int(np.argmin(dists))][1].add(i)

    results = []
    for name, island_ids in groups:
        mask = np.isin(lbl_map, list(island_ids))
        # Expand mask slightly by 3px so antialiased edge pixels around each island stay intact; mask out others cleanly
        keep = cv2.dilate(mask.astype(np.uint8), np.ones((7, 7), np.uint8)) > 0
        other_mask = np.isin(lbl_map, [j for j in range(1, n_cc) if j not in island_ids])
        other_dil = cv2.dilate(other_mask.astype(np.uint8), np.ones((5, 5), np.uint8)) > 0
        keep = keep & (~other_dil)
        ys, xs = np.nonzero(keep)
        x0, x1 = max(0, int(xs.min()) - 4), min(w, int(xs.max()) + 5)
        y0, y1 = max(0, int(ys.min()) - 4), min(h, int(ys.max()) + 5)
        roi = arr[y0:y1, x0:x1].copy()
        local_drop = other_dil[y0:y1, x0:x1] | (~keep[y0:y1, x0:x1])
        roi[local_drop] = bg_rgb.astype(np.uint8)
        cut, (lx0, ly0, lx1, ly1) = extract_piece(roi, bg_rgb, name)
        results.append((name, 'character', cut, [x0 + lx0, y0 + ly0, x0 + lx1, y0 + ly1]))
    return results


def extract_piece(roi_rgb, bg_rgb, name, tol=15.0, pad=12):
    """Remove pure-white exterior backdrop cleanly while preserving white fur, foam, clouds, and shirts."""
    h, w = roi_rgb.shape[:2]
    rgb = roi_rgb.astype(np.float32)
    dist = np.linalg.norm(rgb - bg_rgb, axis=2)

    # Flood fill only from outside boundary so white inner regions (rabbit fur, bath foam, shirts) stay solid!
    is_bg_cand = (dist <= tol).astype(np.uint8)
    padded = np.ones((h + 2, w + 2), dtype=np.uint8)
    padded[1:-1, 1:-1] = is_bg_cand
    _, labels = cv2.connectedComponents(padded, connectivity=4)
    hard_bg = labels[1:-1, 1:-1] == labels[0, 0]

    # Punch genuine enclosed background holes ONLY on whitelisted pieces (window panes, tail loop)
    if name in ALLOW_PURE_WHITE_HOLES:
        inner_cand = (dist <= 11.0) & (~hard_bg)
        n_holes, hole_lbl, stats, _ = cv2.connectedComponentsWithStats(inner_cand.astype(np.uint8), connectivity=4)
        for lbl in range(1, n_holes):
            area = int(stats[lbl, cv2.CC_STAT_AREA])
            if area < 90:
                continue
            region = hole_lbl == lbl
            eroded = cv2.erode(region.astype(np.uint8), np.ones((3, 3), np.uint8), iterations=1) > 0
            sample = rgb[eroded] if eroded.any() else rgb[region]
            med = np.median(sample, axis=0)
            std = float(np.std(sample))
            if float(med.min()) >= 251.5 and (float(med.max()) - float(med.min())) <= 3.0 and std <= 2.6:
                hard_bg |= region

    fringe = (cv2.dilate(hard_bg.astype(np.uint8), np.ones((5, 5), np.uint8)) > 0) & (~hard_bg)
    soft_lo, soft_hi = tol * 0.65, tol * 1.50
    ramp = np.clip((dist - soft_lo) / max(1.0, soft_hi - soft_lo), 0.0, 1.0)

    lum_bg = float(bg_rgb.mean())
    lum = rgb.mean(axis=2)
    alpha = np.where(hard_bg, 0.0, 1.0).astype(np.float32)
    alpha[fringe] = np.where(lum[fringe] < lum_bg - 34.0, np.maximum(ramp[fringe], 0.85), ramp[fringe])
    alpha[alpha < 0.08] = 0.0

    out_rgb = rgb.copy()
    mix = fringe & (alpha > 0.0) & (alpha < 1.0)
    if mix.any():
        am = np.maximum(alpha[mix], 0.25)[:, None]
        out_rgb[mix] = np.clip((rgb[mix] - (1.0 - am) * bg_rgb) / am, 0.0, 255.0)

    alpha_u8 = np.clip(np.round(alpha * 255.0), 0, 255).astype(np.uint8)

    # Keep small floating foam bubbles / stars / stink wisps (>= 18px) while removing tiny 1-5px dust
    n_fg, fg_lbl, fg_stats, _ = cv2.connectedComponentsWithStats((alpha_u8 > 24).astype(np.uint8), connectivity=8)
    for lbl in range(1, n_fg):
        if int(fg_stats[lbl, cv2.CC_STAT_AREA]) < 18:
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
    """Dark-slate checkerboard preview so white foam, white fur, and clean edges show clearly."""
    cols = 5
    rows = math.ceil(len(items) / cols)
    cell = 280
    W, H = cols * cell, rows * cell
    yy, xx = np.indices((H, W))
    chk = (((xx // 16) + (yy // 16)) % 2 == 0)
    bg = np.where(chk[:, :, None], np.array([145, 155, 165], dtype=np.uint8), np.array([112, 122, 132], dtype=np.uint8))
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
        draw.rectangle([x0, y0 + cell - 22, x0 + cell - 1, y0 + cell - 1], fill=(26, 26, 28, 225))
        draw.text((x0 + 6, y0 + cell - 17), f'{name} ({im.width}x{im.height})', fill=(250, 244, 232, 255))
    canvas.convert('RGB').save(out_path)


def main():
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument('--project', type=Path, default=PROJECT)
    ap.add_argument('--out', type=Path)
    ap.add_argument('--preview', type=Path)
    opts = ap.parse_args()

    sheet_dir = opts.project / 'assets_library' / 'sheets'
    dest = opts.out or (opts.project / DESTINATION)
    dest.mkdir(parents=True, exist_ok=True)

    manifest = {}
    extracted = []

    for filename, rows in SHEETS:
        sheet_path = sheet_dir / filename
        if not sheet_path.is_file():
            raise FileNotFoundError(f'Missing sheet: {sheet_path}')
        im = Image.open(sheet_path).convert('RGB')
        arr = np.asarray(im)
        H, W = arr.shape[:2]
        corners = np.concatenate([
            arr[:12, :12].reshape(-1, 3), arr[:12, -12:].reshape(-1, 3),
            arr[-12:, :12].reshape(-1, 3), arr[-12:, -12:].reshape(-1, 3),
        ], axis=0)
        bg_rgb = np.median(corners, axis=0).astype(np.float32)

        if filename == 'ep7_lon_con_ban.png':
            for name, group, cut, sbox in extract_dirty_trio(arr, bg_rgb):
                out_file = dest / f'{name}.png'
                cut.save(out_file, optimize=True)
                manifest[name] = {
                    'group': group,
                    'sheet': filename,
                    'source_box': sbox,
                    'width': cut.width,
                    'height': cut.height,
                }
                extracted.append((name, cut))
                print(f'  [{len(extracted):02d}] {name:24s} {cut.width:4d}x{cut.height:4d}  ({filename})')
            continue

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
                manifest[name] = {
                    'group': group,
                    'sheet': filename,
                    'source_box': [rx0 + lx0, ry0 + ly0, rx0 + lx1, ry0 + ly1],
                    'width': cut.width,
                    'height': cut.height,
                }
                extracted.append((name, cut))
                print(f'  [{len(extracted):02d}] {name:24s} {cut.width:4d}x{cut.height:4d}  ({filename})')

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
