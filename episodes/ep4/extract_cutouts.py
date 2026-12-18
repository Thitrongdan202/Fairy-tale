
"""Extract episode artwork with the project's edge matte and color decontamination."""
import importlib.util
import json
from pathlib import Path
import sys

import cv2
import numpy as np
from PIL import Image

ROOT = Path(__file__).resolve().parents[2]
DEST = ROOT / "assets_library/cutouts/ep4_de_con"
SHEETS = ROOT / "assets_library/sheets"
TOOL = ROOT / "papercraft/skills/papercraft/scripts/extract_cutouts.py"
sys.dont_write_bytecode = True
spec = importlib.util.spec_from_file_location("paper_cutouts", TOOL)
paper = importlib.util.module_from_spec(spec)
spec.loader.exec_module(paper)

# Boxes isolate the shapes at their source resolution. The two white hoof pairs
# and the detached horns contain multiple islands.
MAIN = {
    "mother_standing": (122, 96, 482, 1002),
    "kid_full": (1056, 400, 1384, 998),
    "kid_face_worried": (1680, 497, 1982, 743),
    "kid_face_happy": (1680, 748, 1980, 994),
    "wolf_low": (44, 1054, 646, 1985),
    "wolf_rising": (632, 1043, 1396, 1986),
    "wolf_muzzle_1": (1027, 1064, 1206, 1188),
    "wolf_muzzle_2": (1048, 1180, 1195, 1286),
    "latched_door": (527, 1538, 829, 1985),
    "vegetable_basket": (1201, 1285, 1452, 1540),
    "flour_sack": (1220, 1755, 1460, 1989),
    "wolf_legs_flour": (1451, 1644, 1925, 1975),
}
EXTRAS = {
    "mother_extras": (152, 94, 676, 1395),
    "mother_mouth_1": (768, 280, 1045, 600),
    "mother_mouth_2": (1063, 274, 1336, 608),
    "mother_mouth_3": (1358, 271, 1630, 612),
    "mother_mouth_4": (1648, 270, 1913, 612),
    "kid_mouth_1": (769, 647, 1030, 845),
    "kid_mouth_2": (1064, 643, 1320, 853),
    "kid_mouth_3": (1355, 637, 1612, 865),
    "kid_mouth_4": (1649, 638, 1900, 866),
    "wolf_muzzle_3": (952, 946, 1346, 1238),
    "wolf_muzzle_4": (1354, 941, 1699, 1262),
    "wood_stool": (133, 1504, 545, 1961),
    "goat_legs_white": (626, 1413, 981, 1960),
    "wolf_legs_muddy": (1039, 1423, 1616, 1952),
    "mother_horns": (1578, 1292, 1978, 1510),
    "milk_bottle": (1683, 1553, 1890, 1958),
}
PAIRS = {"wolf_legs_flour", "goat_legs_white", "wolf_legs_muddy", "mother_horns"}
OPEN_GAPS = {"mother_standing", "mother_extras", "wolf_low", "wolf_rising",
             "kid_full", "wood_stool", "vegetable_basket"}


def separate(sheet, name, box):
    rgb = np.asarray(sheet.crop(box), dtype=np.float32)
    bg = tuple(np.minimum(255, np.median(paper.corner_patch(rgb), axis=0)))
    dist = paper.key_distance(rgb, "custom", bg)
    near = dist < 35
    if "mouth_" in name and not name.startswith("wolf"):
        # Close narrow exterior cracks in near-white fur before the matte.
        solid = cv2.morphologyEx((~near).astype("uint8"), cv2.MORPH_CLOSE,
                                 cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (13, 13)))
        near = ~solid.astype(bool)
    out = paper.flood_exterior(near)
    num, labels, stats, _ = cv2.connectedComponentsWithStats((~out).astype("uint8"), 8)
    count = 2 if name in PAIRS else 1
    order = np.argsort(stats[1:, cv2.CC_STAT_AREA])[::-1][:count] + 1
    if num <= count or stats[order[-1], cv2.CC_STAT_AREA] < 500:
        raise RuntimeError(f"Missing cutout island in {name}")
    # The disconnected lower jaw includes a clean strand attached to the outline
    # at a paler threshold. The softer rim retains it and subpixel paper fibers.
    core = np.isin(labels, order)
    support = paper.grow(core, 2) & (dist >= 18)
    background = ~(core | support)
    if name in OPEN_GAPS:
        n, holes, sizes, _ = cv2.connectedComponentsWithStats((dist < 13).astype("uint8"), 8)
        for key in range(1, n):
            region = holes == key
            if sizes[key, cv2.CC_STAT_AREA] >= 170 and not np.any(region & background):
                background |= region
    if name == "latched_door":
        # The art has a gray grounding shadow beneath the wooden boards.
        # Clear it along the plank edge so the door's real gap stays open.
        first_row = 1960 - box[1]
        neutral = (np.max(rgb, axis=2) - np.min(rgb, axis=2)) < 27
        background[first_row:] |= neutral[first_row:]
    alpha, pixels = paper.matte_edges(rgb, background, dist, 35, bg, band=3)
    rgba = np.dstack([pixels, alpha * 255]).round().astype("uint8")
    return Image.fromarray(rgba)


def trim(image, xy, pad=6):
    a, b, c, d = image.getchannel("A").getbbox()
    crop = (max(0, a - pad), max(0, b - pad), min(image.width, c + pad), min(image.height, d + pad))
    return image.crop(crop), [xy[0] + crop[0], xy[1] + crop[1]]


def main():
    DEST.mkdir(parents=True, exist_ok=True)
    manifest = {}
    arts = {}
    for filename, boxes in [("ep4_sheet.png", MAIN), ("ep4_extras.png", EXTRAS)]:
        sheet = Image.open(SHEETS / filename).convert("RGB")
        for name, box in boxes.items():
            arts[name], origin = trim(separate(sheet, name, box), box)
            manifest[name] = {"source": filename, "origin": origin, "size": list(arts[name].size)}
    # A curved seam beneath the chin makes a hinged head and separate body.
    kid = np.asarray(arts["kid_full"])
    yy, xx = np.mgrid[:kid.shape[0], :kid.shape[1]]
    seam = np.interp(xx, [0, 81, 112, 149, 181, 218, 314], [186, 186, 192, 211, 213, 191, 188])
    for suffix, mask in [("head", yy < seam + 2), ("body", yy >= seam)]:
        part = kid.copy()
        part[..., 3] *= mask
        key = f"kid_{suffix}"
        arts[key] = Image.fromarray(part)
        manifest[key] = {**manifest["kid_full"], "variant_of": "kid_full"}
    muddy = np.asarray(arts["wolf_legs_muddy"]).copy()
    gray = muddy[..., :3] @ np.array([.22, .68, .10])
    swatch = np.stack([gray * .27 + 11, gray * .26 + 9, gray * .25 + 10], axis=2)
    muddy[..., :3] = swatch.round().astype("uint8")
    arts["wolf_legs_black"] = Image.fromarray(muddy)
    manifest["wolf_legs_black"] = {**manifest["wolf_legs_muddy"], "variant_of": "wolf_legs_muddy"}
    for name, image in arts.items():
        image.save(DEST / f"{name}.png", optimize=True)
    (DEST / "manifest.json").write_text(json.dumps(manifest, indent=2) + "\n", encoding="utf-8")
    from build_lip_sprites import write_frames
    write_frames(DEST)
    print(f"{len(arts)} RGBA cutouts and their registered mouth poses in {DEST}")


if __name__ == "__main__":
    main()
