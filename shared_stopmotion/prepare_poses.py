"""Extract four registered RGBA poses from each horizontal studio turnaround."""
import argparse
import json
from pathlib import Path

import cv2
import numpy as np
from PIL import Image

POSES = ("front", "three_quarter", "side", "back")


def split_columns(rgb):
    """Find the quiet gutters near each quarter, ignoring floor shadows."""
    h, w = rgb.shape[:2]
    gray = cv2.cvtColor(rgb[h // 8:3 * h // 4], cv2.COLOR_RGB2GRAY)
    edges = np.mean(np.abs(cv2.Sobel(gray, cv2.CV_32F, 1, 0)), axis=0)
    edges = cv2.blur(edges[None, :], (max(5, w // 40), 1))[0]
    splits = [0]
    x = np.arange(w)
    for quarter in (0.28, 0.51, 0.72):
        center = w * quarter
        low, high = int(center - 0.04 * w), int(center + 0.04 * w)
        score = edges + 0.42 * ((x - center) / (0.04 * w)) ** 2
        splits.append(low + int(np.argmin(score[low:high])))
    return [*splits, w]


def components(mask, count=1):
    n, labels, stats, _ = cv2.connectedComponentsWithStats(mask.astype(np.uint8))
    if n == 1:
        raise ValueError("No foreground found in a turnaround panel")
    biggest = np.argsort(stats[1:, cv2.CC_STAT_AREA])[-count:] + 1
    return np.isin(labels, biggest).astype(np.uint8)


def extract_panel(rgb, floor, x_start=0):
    """Estimate the studio background, solve the matte and decontaminate edge RGB."""
    native_h, native_w = rgb.shape[:2]
    scale = min(1, 820 / native_h)
    image = cv2.resize(rgb, None, fx=scale, fy=scale, interpolation=cv2.INTER_AREA)
    h, w = image.shape[:2]
    floor = round(floor * scale)
    y = np.arange(h)[:, None]
    x = np.arange(w)[None, :]
    lab = cv2.cvtColor(image, cv2.COLOR_RGB2LAB).astype(np.float32)
    left = np.median(lab[:, :max(3, w // 22)], axis=1)
    right = np.median(lab[:, -max(3, w // 22):], axis=1)
    # Use the brighter sample below the horizon to exclude the cast shadow from the plate.
    for strip in (left, right):
        strip[:] = cv2.GaussianBlur(strip[:, None, :], (0, 0), sigmaX=1, sigmaY=13)[:, 0, :]
    bottom_floor = y[:, 0] > floor - h * 0.19
    right[bottom_floor, 0] = np.maximum(right[bottom_floor, 0], left[bottom_floor, 0] - 1.5)
    fraction = (x / max(1, w - 1))[..., None]
    background = (left[:, None] * (1 - fraction) + right[:, None] * fraction)
    diff = lab - background
    chroma = np.linalg.norm(diff[:, :, 1:], axis=2)
    diff_l = diff[:, :, 0]
    lower = y > floor - h * 0.155
    evidence = np.hypot(chroma * 1.5, np.abs(diff_l) * np.where(lower & (diff_l < 0), 0.40, 0.82))
    allowed = (x > 3) & (x < w - 4) & (y > h * 0.075) & (y < floor + 1)

    probable = (evidence > 6.3) & allowed
    # The four columns each contain one articulated silhouette. This also discards the watermark.
    probable = cv2.morphologyEx(probable.astype(np.uint8), cv2.MORPH_CLOSE, np.ones((7, 7), np.uint8))
    probable = components(probable)
    seed = cv2.erode(probable, np.ones((5, 5), np.uint8)).astype(bool) & (evidence > 12)
    border = cv2.dilate(probable, np.ones((15, 15), np.uint8)).astype(bool) & allowed
    # The paper floor and its cast shadow share a narrow warm-gray chromaticity band.
    # Below the knees, only the more chromatic boots/legs or the near-black hoof cores can claim it.
    red, _, blue = np.moveaxis(image.astype(np.int16), 2, 0)
    foot_band = y > floor - h * 0.115
    clay_feet = (red - blue > 33) | (red < 109)
    cast_shadow = foot_band & ~cv2.morphologyEx(clay_feet.astype(np.uint8), cv2.MORPH_CLOSE, np.ones((3, 3), np.uint8)).astype(bool)
    trimap = np.full((h, w), cv2.GC_BGD, dtype=np.uint8)
    trimap[border] = cv2.GC_PR_BGD
    trimap[probable.astype(bool) & allowed] = cv2.GC_PR_FGD
    trimap[seed & allowed] = cv2.GC_FGD
    trimap[cast_shadow] = cv2.GC_BGD
    cv2.grabCut(image, trimap, None, np.zeros((1, 65), np.float64), np.zeros((1, 65), np.float64), 4, cv2.GC_INIT_WITH_MASK)
    binary = components((trimap == cv2.GC_FGD) | (trimap == cv2.GC_PR_FGD))
    # Close tiny cracks in the object without filling open space between ears, limbs or horns.
    binary = cv2.morphologyEx(binary, cv2.MORPH_CLOSE, np.ones((3, 3), np.uint8))
    ys, xs = np.nonzero(binary)
    guard = 9
    shape = (slice(max(0, ys.min() - guard), min(h, ys.max() + guard + 1)),
             slice(max(0, xs.min() - guard), min(w, xs.max() + guard + 1)))
    binary = binary[shape]
    fg_dist = cv2.distanceTransform(binary, cv2.DIST_L2, 5)
    bg_dist = cv2.distanceTransform(1 - binary, cv2.DIST_L2, 5)
    signed = fg_dist - bg_dist
    alpha = np.clip((signed + 1.65) / 3.3, 0, 1)
    alpha = alpha * alpha * (3 - 2 * alpha)
    plate = cv2.cvtColor(np.uint8(np.clip(background[shape], 0, 255)), cv2.COLOR_LAB2RGB) / 255.0
    color = image[shape].astype(np.float32) / 255.0
    # Pull boundary pixels toward the nearest opaque clay texel when the solve is ill-conditioned.
    opaque = alpha > 0.98
    _, ids = cv2.distanceTransformWithLabels((~opaque).astype(np.uint8), cv2.DIST_L2, 5, labelType=cv2.DIST_LABEL_PIXEL)
    nearest = color[opaque][ids - 1]
    solved = (color - (1 - alpha[:, :, None]) * plate) / np.maximum(alpha[:, :, None], 0.12)
    trust = np.clip((alpha[:, :, None] - 0.25) / 0.60, 0, 1)
    color = np.clip(solved, 0, 1) * trust + nearest * (1 - trust)
    rgba = Image.fromarray(np.uint8(np.round(np.dstack((color, alpha)) * 255)))
    return rgba, (int(xs.min() + x_start * scale), int(ys.min()), int(xs.max() + x_start * scale), int(ys.max()))


def extract_sheet(source, output, settings, canvas):
    with Image.open(source) as sheet:
        rgb = np.asarray(sheet.convert("RGB"))
    height, width = rgb.shape[:2]
    columns = [round(width * v) for v in settings["columns"]] if "columns" in settings else split_columns(rgb)
    floors = settings.get("floors", [0.9] * len(POSES))
    if len(columns) != 5 or sorted(set(columns)) != columns or columns[0] < 0 or columns[-1] > width:
        raise ValueError(f"{source.name}: expected five increasing column boundaries")
    if len(floors) != 4 or not all(0.5 < floor <= 1 for floor in floors):
        raise ValueError(f"{source.name}: expected four normalized floor heights")
    results = [extract_panel(rgb[:, left:right], round(height * floors[i]), left)
               for i, (left, right) in enumerate(zip(columns, columns[1:]))]
    w, h = canvas
    fit = min((w - 38) / max(im.width for im, _ in results), (h - 47) / max(im.height for im, _ in results))
    base = h - 22
    output.mkdir(parents=True, exist_ok=True)
    for pose, (im, _) in zip(POSES, results):
        im = im.resize((round(im.width * fit), round(im.height * fit)), Image.Resampling.LANCZOS)
        sheet = Image.new("RGBA", canvas)
        floor = im.getbbox()[3]
        sheet.paste(im, ((w - im.width) // 2, base - floor))
        sheet.save(output / f"{pose}.png", optimize=True)
    print(f"{source.name}: columns={columns}, boxes={[box for _, box in results]}", flush=True)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("sheets", type=Path, help="Directory of horizontal PNG turnarounds")
    parser.add_argument("output", type=Path)
    parser.add_argument("--layout", type=Path, help="JSON overrides by sheet stem: normalized columns and floors")
    parser.add_argument("--canvas", nargs=2, type=int, metavar=("WIDTH", "HEIGHT"), default=(448, 640))
    args = parser.parse_args()
    if min(args.canvas) < 128 or any(side % 32 for side in args.canvas):
        parser.error("canvas dimensions must be multiples of 32 and at least 128")
    if not (sources := sorted(args.sheets.glob("*.png"))):
        parser.error(f"no sheets in {args.sheets}")
    layouts = json.loads(args.layout.read_text(encoding="utf-8")) if args.layout else {}
    cv2.setNumThreads(2)
    cv2.setRNGSeed(53)
    for source in sources:
        extract_sheet(source, args.output / source.stem, layouts.get(source.stem, {}), tuple(args.canvas))


if __name__ == "__main__":
    main()
