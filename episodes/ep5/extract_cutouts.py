"""Extract Episode 5 sheet art to transparent, registered Papercraft PNGs."""
import argparse
import json
from pathlib import Path

import cv2
import numpy as np
from PIL import Image
from scipy.ndimage import distance_transform_edt

EPISODE = Path(__file__).resolve().parent
PROJECT = EPISODE.parents[1]
DESTINATION = 'assets_library/cutouts/ep5_cao_tho_ga_trong'

# Measured on the authoring reference at 1000 pixels along the longest edge.
CAST = {
    'rabbit_full': (44, 31, 213, 374),
    'rabbit_head_crying': (210, 135, 420, 302),
    'rabbit_head_happy': (420, 68, 585, 309),
    'fox_full': (607, 35, 826, 377),
    'fox_head_scared': (785, 137, 970, 296),
    'rooster_with_scythe': (26, 376, 321, 729),
    'bear_full': (328, 364, 537, 730),
    'dog_spotted_full': (567, 413, 754, 730),
    'dog_golden_full': (772, 406, 975, 730),
}
MOUTH_ROWS = {
    'rabbit': (33, 135, [(40, 195), (204, 367), (381, 539), (553, 711)]),
    'fox': (145, 254, [(35, 198), (205, 370), (376, 546), (548, 714)]),
    'rooster': (263, 374, [(68, 172), (236, 346), (409, 518), (592, 677)]),
    'bear': (376, 493, [(105, 270), (286, 456), (474, 644)]),
    'dog': (499, 616, [(121, 270), (297, 449), (480, 630)]),
}
PROPS = {
    'ice_house': (29, 634, 252, 812),
    'wood_house': (262, 610, 490, 812),
    'fireplace_lit': (505, 645, 719, 807),
    'scythe': (49, 817, 255, 972),
    'winter_coat': (280, 818, 468, 977),
    'meltwater_ice': (490, 858, 715, 960),
}
FOX_COAT_SHEET = 'ep5_fox_coat.png'
FOX_COAT = {
    'fox_coat_stand': (65, 88, 445, 665),
    'fox_coat_run': (447, 91, 975, 640),
}
POSES = ('closed', 'mid', 'wide', 'round')
RHUBARB = {'A': 'closed', 'X': 'closed', 'B': 'mid', 'C': 'mid',
           'D': 'wide', 'E': 'round', 'F': 'round', 'G': 'mid', 'H': 'mid'}


def extract(image, bounds, name):
    scale = max(image.size) / 1000
    box = [round(value * scale) for value in bounds]
    rgb = np.asarray(image.crop(box).convert('RGB'), dtype=np.float32)
    strength = 254 - rgb.min(axis=2)
    pale_fur = name.startswith("rabbit_")
    threshold = 12 if pale_fur or name == "wood_house" else 22
    kernel = 11 if pale_fur else 5
    seed = (strength >= threshold).astype(np.uint8)
    seed = cv2.morphologyEx(seed, cv2.MORPH_CLOSE, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (kernel, kernel)))
    _, labels, stats, _ = cv2.connectedComponentsWithStats(seed, connectivity=8)
    areas = stats[1:, cv2.CC_STAT_AREA]
    threshold = max(11, int(areas.max() * 0.00032))
    x, y, width, height, _ = stats.T
    contained = (x > 1) & (y > 1) & (x + width < seed.shape[1] - 1) & (y + height < seed.shape[0] - 1)
    valid = np.r_[False, areas >= threshold] & contained
    mask = valid[labels].astype(np.uint8)

    # Interior islands can be unpainted white fur, ice or reflected firelight.
    # Fill small holes while preserving the larger islands of actual negative space.
    _, holes, hole_stats, _ = cv2.connectedComponentsWithStats(1 - mask, connectivity=8)
    fill = (hole_stats[:, cv2.CC_STAT_AREA] < (11000 if pale_fur else 1600))
    fill[0] = False
    fill[holes[0, 0]] = False
    mask |= fill[holes]
    inner = cv2.distanceTransform(mask, cv2.DIST_L2, 5)
    outside = cv2.distanceTransform(1 - mask, cv2.DIST_L2, 5)
    core = inner >= 2.6
    _, nearest = distance_transform_edt(~core, return_indices=True)
    adjacent = rgb[tuple(nearest)]
    dark = 254 - adjacent
    signal = 254 - rgb
    opacity = np.clip(np.sum(signal * dark, axis=2) / np.maximum(np.sum(dark * dark, axis=2), 36), 0, 1)
    opacity = np.where(core, 1, np.where(mask, np.maximum(opacity, .57), opacity))
    opacity *= np.where(outside < 2.9, np.clip(1 - .30 * outside, 0, 1), 0)
    opacity[opacity < .055] = 0
    matte = np.clip(254 - signal / np.maximum(opacity[..., None], .055), 0, 255)
    matte[opacity == 0] = 0
    cut = Image.fromarray(np.dstack((matte, opacity * 255)).round().astype(np.uint8))
    local = cut.getbbox()
    if local is None or any(v <= 0 for v in local[:2]) or local[2] >= cut.width or local[3] >= cut.height:
        raise ValueError(f'Missing silhouette or crop touches the bounds: {box}, {local}')
    padding = 4
    local = (local[0]-padding, local[1]-padding, local[2]+padding, local[3]+padding)
    crop = cut.crop(local)
    source_box = [box[0]+local[0], box[1]+local[1], box[0]+local[2], box[1]+local[3]]
    return crop, source_box


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--project', type=Path, default=PROJECT)
    parser.add_argument('--out', type=Path)
    parser.add_argument('--fox-coat-only', action='store_true', help='Update just the two full-body coat poses')
    opts = parser.parse_args()
    dest = opts.out or opts.project / DESTINATION
    dest.mkdir(parents=True, exist_ok=True)
    sheet_folder = opts.project / 'assets_library/sheets'
    names = [('ep5_sheet.png', name, box, 'character', {}) for name, box in CAST.items()]
    names.extend(('ep5_extras.png', name, box, 'prop', {}) for name, box in PROPS.items())
    for speaker, (top, bottom, columns) in MOUTH_ROWS.items():
        for pose, (left, right) in zip(POSES, columns):
            codes = [code for code, shape in RHUBARB.items()
                     if pose == shape or pose == 'wide' and len(columns) == 3 and shape == 'round']
            names.append(('ep5_extras.png', f'{speaker}_mouth_{pose}', (left, top, right, bottom),
                          'mouth', {'speaker': speaker, 'pose': pose, 'rhubarb': codes}))
    coat_rows = [(FOX_COAT_SHEET, name, box, 'character', {}) for name, box in FOX_COAT.items()]
    if opts.fox_coat_only:
        names = coat_rows
        manifest = json.loads((dest / 'manifest.json').read_text(encoding='utf-8-sig'))
    else:
        if (sheet_folder / FOX_COAT_SHEET).is_file():
            names.extend(coat_rows)
        manifest = {}
    source = {name: Image.open(sheet_folder / name) for name in {row[0] for row in names}}
    for sheet, name, box, kind, extras in names:
        crop, source_box = extract(source[sheet], box, name)
        crop.save(dest / (name + '.png'), optimize=True)
        manifest[name] = {'group': kind, 'sheet': sheet, 'source_box': source_box,
                          'width': crop.width, 'height': crop.height, **extras}
    (dest / 'manifest.json').write_text(json.dumps(manifest, ensure_ascii=False, indent=2) + '\n', encoding='utf-8')
    print(f'{len(names)} cutouts extracted, {len(manifest)} entries in {dest / "manifest.json"}')


if __name__ == '__main__':
    main()
