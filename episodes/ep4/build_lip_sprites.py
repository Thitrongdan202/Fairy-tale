"""Register the supplied watercolor mouth poses to the original face pixels.

This is asset preparation. The episode renders the registered cards in Three.js.
"""
from pathlib import Path

import cv2
import numpy as np
from PIL import Image

CUTOUTS = Path(__file__).resolve().parents[2] / "assets_library/cutouts/ep4_de_con"
NAMES = ("closed", "mid", "wide", "round")


def load(name):
    return np.asarray(Image.open(CUTOUTS / (name + ".png")).convert("RGBA")).copy()


def polygon(shape, points, feather=1.2):
    mask = np.zeros(shape, np.uint8)
    cv2.fillPoly(mask, [np.rint(points).astype(np.int32)], 255, lineType=cv2.LINE_AA)
    return cv2.GaussianBlur(mask, (0, 0), feather).astype(np.float32) / 255


def premultiplied(image):
    arr = image.astype(np.float32) / 255
    arr[..., :3] *= arr[..., 3:]
    return arr


def warp(image, source, target, size):
    matrix = cv2.getAffineTransform(np.float32(source), np.float32(target))
    return cv2.warpAffine(image, matrix, size, flags=cv2.INTER_CUBIC).clip(0, 1)


def over(bottom, top):
    return top + bottom * (1 - top[..., 3:])


def straight(image):
    alpha = image[..., 3:]
    rgb = np.divide(image[..., :3], alpha, out=np.zeros_like(image[..., :3]), where=alpha > 1e-5)
    return (np.concatenate([rgb, alpha], axis=2).clip(0, 1) * 255 + .5).astype(np.uint8)


# Polygon traces around the supplied lips keep the base art's nose and cheeks
# visible. The triangles map the lip corners and the bottom of the jaw.
MOTHER = (
    ([[111, 126], [121, 118], [146, 148], [183, 164], [209, 167], [218, 158], [223, 145], [234, 145],
      [238, 158], [253, 151], [252, 166], [233, 177], [208, 181], [171, 176], [140, 158], [113, 140]],
     [(120, 130), (230, 162), (197, 171)], [(352, 318), (419, 337), (400, 343)]),
    ([[99, 127], [115, 123], [143, 148], [185, 163], [212, 155], [223, 149], [240, 151], [235, 168],
      [218, 175], [222, 192], [207, 207], [187, 211], [156, 198], [129, 174], [108, 150]],
     [(110, 135), (217, 164), (184, 198)], [(353, 318), (416, 334), (393, 349)]),
    ([[86, 120], [100, 112], [128, 137], [162, 150], [190, 148], [208, 137], [225, 139], [223, 154],
      [206, 162], [211, 186], [207, 208], [188, 221], [164, 221], [134, 206], [109, 174], [89, 144]],
     [(96, 125), (207, 152), (177, 209)], [(353, 315), (413, 332), (391, 352)]),
    ([[146, 176], [161, 156], [180, 144], [197, 136], [209, 140], [220, 153], [210, 174], [207, 193],
      [198, 214], [184, 220], [164, 216], [149, 205], [143, 190]],
     [(151, 185), (207, 152), (181, 211)], [(385, 339), (416, 326), (402, 351)]),
)
KID = (
    ([[92, 96], [105, 89], [127, 109], [149, 120], [177, 129], [193, 122], [195, 104], [206, 100],
      [211, 117], [225, 114], [231, 119], [230, 130], [211, 138], [182, 144], [153, 139], [125, 127], [100, 113]],
     [(103, 100), (204, 123), (174, 135)], [(148, 153), (194, 157), (175, 167)]),
    ([[92, 96], [104, 87], [130, 108], [158, 117], [187, 113], [194, 103], [209, 101], [218, 116],
      [204, 127], [203, 145], [192, 156], [164, 164], [139, 149], [117, 131], [100, 114]],
     [(101, 96), (200, 117), (168, 155)], [(149, 153), (195, 155), (176, 175)]),
    ([[115, 133], [127, 116], [151, 102], [177, 93], [195, 95], [210, 104], [205, 118], [193, 133],
      [192, 156], [187, 178], [165, 188], [142, 183], [120, 166], [112, 150]],
     [(123, 140), (199, 107), (161, 181)], [(151, 162), (197, 152), (173, 179)]),
    ([[130, 151], [145, 129], [164, 110], [182, 99], [196, 100], [205, 112], [198, 132], [192, 155],
      [188, 177], [171, 184], [153, 179], [139, 170], [127, 159]],
     [(136, 154), (194, 110), (167, 178)], [(159, 165), (189, 150), (173, 179)]),
)
GOATS = {
    "mother_extras": ("mother", MOTHER, (352, 318), (352, 318), (1, 1), [
        (343, 316), (353, 311), (369, 326), (392, 338), (408, 340), (420, 336), (422, 317),
        (428, 317), (433, 329), (438, 324), (441, 335), (428, 348), (407, 352), (385, 348), (360, 337)]),
    "mother_standing": ("mother", MOTHER, (352, 318), (242, 221), (.71, .73), [
        (235, 218), (245, 213), (255, 223), (269, 233), (281, 234), (289, 232), (290, 220),
        (296, 219), (298, 229), (305, 223), (306, 232), (296, 241), (278, 245), (258, 240), (243, 231)]),
    "kid_full": ("kid", KID, (0, 0), (0, 0), (1, 1), [
        (143, 151), (151, 146), (166, 156), (177, 157), (184, 153), (181, 148), (190, 148),
        (191, 157), (202, 153), (206, 147), (211, 147), (207, 159), (198, 167), (191, 178),
        (180, 183), (167, 181), (153, 169), (147, 159)]),
}


def goat_poses(name, rgba):
    family, specs, origin, joint, scale, erase = GOATS[name]
    h, w = rgba.shape[:2]
    original = premultiplied(rgba)
    repair = polygon((h, w), erase, .9)
    repaired = cv2.inpaint(rgba[..., :3].copy(), (repair * 255).astype(np.uint8), 6, cv2.INPAINT_TELEA)
    base = original.copy()
    base[..., :3] = (repaired / 255 * original[..., 3:]) * repair[..., None] + original[..., :3] * (1 - repair[..., None])
    for i, (trace, source, points) in enumerate(specs, 1):
        image = load(f"{family}_mouth_{i}")
        part = premultiplied(image) * polygon(image.shape[:2], trace)[..., None]
        target = [(np.array(p) - origin) * scale + joint for p in points]
        patch = warp(part, source, target, (w, h))
        # Retain the silhouette and the paper thickness above the neck.
        patch *= original[..., 3:]
        yield straight(over(base, patch))


def flour_wolf(name, rgba):
    """Print the flour onto the two existing hind paws, preserving their outline."""
    yy, xx = np.mgrid[:rgba.shape[0], :rgba.shape[1]]
    if name == "wolf_low":
        legs = [(191, 708), (244, 696), (292, 738), (307, 672), (394, 674),
                (460, 831), (465, 920), (190, 920), (194, 798), (210, 771)]
        cuff = 712
    else:
        legs = [(212, 682), (279, 661), (340, 706), (412, 664), (487, 670),
                (545, 795), (529, 930), (168, 930), (174, 815)]
        cuff = 700
    band = np.clip((yy - cuff + 17 * np.sin(xx * .096) +
                    8 * np.sin(xx * .24 + yy * .12)) / 72, 0, 1)
    opacity = band * polygon(yy.shape, legs, 2.5)
    rgb = rgba[..., :3].astype(np.float32)
    grain = rgb @ np.array([.27, .62, .11], dtype=np.float32)
    coating = np.stack([168 + grain * .68, 159 + grain * .68, 143 + grain * .70], axis=-1)
    claws = (grain < 44) & (yy > cuff + 135)
    opacity *= np.where(claws, .19, 1)
    result = rgba.copy()
    result[..., :3] = (rgb * (1 - opacity[..., None]) +
                      coating.clip(0, 255) * opacity[..., None]).round().astype(np.uint8)
    return result


def hug_sleeve():
    rgba = load("mother_extras")
    # Isolate the illustrated sleeve, cuff and its own hoof as one layer.
    trace = [(89, 430), (110, 415), (152, 418), (177, 438), (190, 491), (191, 545),
             (174, 577), (201, 610), (243, 639), (277, 654), (310, 668), (329, 688),
             (346, 705), (361, 732), (356, 749), (334, 765), (309, 759), (285, 738),
             (267, 717), (240, 720), (199, 721), (162, 714), (125, 696), (91, 666),
             (72, 635), (65, 599), (66, 552), (73, 491)]
    part = premultiplied(rgba) * polygon(rgba.shape[:2], trace, 2.0)[..., None]
    yy, xx = np.mgrid[:rgba.shape[0], :rgba.shape[1]]
    source_x = np.interp(xx, [0, 160, 215, 282, 362, 502], [0, 160, 204, 249, 301, 390])
    lift = np.interp(source_x, [0, 175, 235, 290, 375], [0, 0, 5, 5, -5])
    x_map = source_x.astype(np.float32)
    y_map = (yy + lift).astype(np.float32)
    return straight(cv2.remap(part, x_map, y_map, cv2.INTER_CUBIC).clip(0, 1))


WOLF_MOUTHS = {
    "wolf_low": {
        "erase": [(386, 221), (400, 212), (425, 209), (449, 218), (477, 240),
                  (509, 260), (537, 264), (564, 252), (575, 256), (562, 278),
                  (535, 305), (495, 311), (468, 287), (444, 259), (411, 245), (387, 246)],
        "x": [397, 418, 440, 463, 490, 519, 542, 560],
        "top": [230, 224, 224, 235, 250, 262, 267, 259],
        "room": 25,
    },
    "wolf_rising": {
        # This model faces left in the sheet. Register it in mirrored coordinates.
        "erase": [(472, 186), (482, 170), (504, 167), (530, 182), (553, 193),
                  (577, 197), (597, 205), (614, 208), (643, 207), (648, 224),
                  (647, 248), (624, 281), (584, 293), (555, 279), (532, 254), (503, 231)],
        "x": [489, 505, 531, 553, 578, 601, 620, 639],
        "top": [177, 184, 193, 203, 211, 220, 222, 213],
        "room": 36,
    },
}


def wolf_poses(name, rgba):
    flipped = name == "wolf_rising"
    rgba = rgba[:, ::-1].copy() if flipped else rgba
    data = WOLF_MOUTHS[name]
    h, w = rgba.shape[:2]
    yy, xx = np.mgrid[:h, :w]
    alpha = rgba[..., 3]
    clean_mask = polygon((h, w), data["erase"], 1.4)
    # Propagate the nearby fur into transparent margin pixels before the
    # inpaint, so the pale backing sheet cannot bleed into the lower jaw.
    from scipy.ndimage import distance_transform_edt
    nearest = distance_transform_edt(alpha < 215, return_distances=False, return_indices=True)
    rgb = rgba[..., :3]
    fur = rgb[nearest[0], nearest[1]].copy()
    repaired = cv2.inpaint(fur, np.uint8(clean_mask > .14) * 255, 7, cv2.INPAINT_TELEA)
    fixed = rgb * (1 - clean_mask[..., None]) + repaired * clean_mask[..., None]
    x0, x1 = data["x"][0], data["x"][-1]
    axis = np.clip((xx-x0)/(x1-x0), 0, 1)
    top = np.interp(xx, data["x"], data["top"])
    lip = np.sin(np.pi * axis) ** .70
    for i, amplitude in enumerate([0, .39, 1, .78]):
        image = rgba.copy()
        paint = fixed.copy()
        if i == 3:
            # The O sits directly under the same nose and has a short rounded mouth opening.
            anchor = x0 + .73*(x1-x0)
            v = (xx-anchor)/(x1-x0)
            rim = np.sqrt(np.maximum(0, 1 - (v / .22) ** 2))
            upper = np.interp(anchor, data["x"], data["top"]) - rim * 4
            gape = rim * data["room"] * amplitude
            active = np.abs(v) < .225
            u = np.clip((v + .22)/.44,0,1)
        else:
            upper = top
            gape = lip * data["room"] * amplitude
            active = (xx >= x0) & (xx <= x1)
            u = axis
        edge = np.maximum(upper - yy, yy - (upper + gape))
        matte = active * np.clip((1.8 - edge) / 2.6, 0, 1)
        # Sampling the original jaw swatches carries the paper grain into
        # the cavity. Teeth occupy its upper edge and stay inside the lips.
        source = load(("wolf_muzzle_1", "wolf_muzzle_2", "wolf_muzzle_3", "wolf_muzzle_4")[i])
        term = (yy-upper)/np.maximum(1,gape)
        ux = (u * (source.shape[1] - 26) + 13).astype(np.float32)
        sy = np.clip(.35 + np.clip(term, 0, 1)*.32,0,1)
        tex = cv2.remap(source[..., :3], ux, (sy * (source.shape[0]-1)).astype(np.float32),
                        cv2.INTER_LINEAR).astype(np.float32)
        tone = tex.mean(axis=2)
        brown = np.stack([31+.16*tone, 17+.09*tone, 17+.08*tone],axis=-1)
        if i:
            tongue = np.exp(-((u - .57)/.22)**2) * np.clip((term-.49)*2.2,0,1)
            brown += tongue[..., None] * np.array([103,49,39])
            teeth = np.zeros((h,w), np.float32)
            for at,width,depth in [(.24,.048,.30),(.38,.065,.39),(.54,.087,.50),
                                   (.72,.077,.63),(.86,.05,.44)]:
                triangle = np.clip(1 - np.abs(u - at)/width, 0, 1) * depth
                tooth = np.clip((triangle - term)*7,0,1)*np.clip((term-.04)*16,0,1)
                teeth = np.maximum(teeth,tooth)
            teeth *= np.clip((gape-5)/10,0,1)
            paper = np.stack([174+.18*tone,151+.21*tone,116+.22*tone],axis=-1)
            brown += (paper-brown)*teeth[..., None]
        paint += (brown - paint) * matte[..., None]
        image[..., :3] = paint.clip(0,255).round().astype(np.uint8)
        yield image[:, ::-1] if flipped else image


def head_poses():
    """Socket the three expressions into one neck on the original body art."""
    rgba = load("kid_full")
    original = premultiplied(rgba)
    h, w = rgba.shape[:2]
    yy, xx = np.mgrid[:h, :w]
    collar = np.interp(xx, [0, 91, 109, 130, 156, 184, 197, 215, 313],
                       [173, 176, 189, 207, 218, 207, 195, 181, 174])
    blend = np.clip((yy - collar + 3) / 11, 0, 1)[..., None]
    blend = blend * blend * (3 - 2 * blend)
    # A few extra neck pixels under the collar keep the bent head seated.
    neutral = original * np.clip((collar + 14 - yy) / 6, 0, 1)[..., None]

    def expression(name, points, target):
        art = load(name)[:, ::-1]
        return warp(premultiplied(art), points, target, (w, h))

    worried = expression("kid_face_worried",
        [(183, 144), (106, 192), (185, 196)], [(184, 145), (106, 183), (183, 190)])
    happy = expression("kid_face_happy",
        [(189, 143), (111, 195), (185, 198)], [(183, 146), (112, 186), (181, 192)])
    for label, head, angle in [
        ("worried", worried, 0), ("happy", happy, 0), ("look_up", worried, 11),
        ("look_down", worried, -12),
    ]:
        if angle:
            pivot = (154, 197)
            matrix = cv2.getRotationMatrix2D(pivot, angle, 1)
            head = cv2.warpAffine(head, matrix, (w, h), flags=cv2.INTER_CUBIC).clip(0, 1)
        mixed = head * (1 - blend) + original * blend
        # The actual torso art crosses the lower neck. At the shoulders use
        # the original cut line so the seams stay seated even at both tilts.
        bridge = np.clip((yy - 183) / 20, 0, 1)[..., None]
        if angle:
            coverage = np.clip((.88 - mixed[..., 3:]) / .42, 0, 1)
            mixed = over(mixed, neutral * bridge * coverage * (1 - blend))
        yield f"kid_full_pose_{label}", straight(mixed)


def write_frames(output):
    output.mkdir(parents=True, exist_ok=True)
    Image.fromarray(hug_sleeve()).save(output / "mother_hug_sleeve.png", optimize=True)
    for wolf in WOLF_MOUTHS:
        Image.fromarray(flour_wolf(wolf, load(wolf))).save(output / (wolf + "_floured.png"), optimize=True)
    for name, frame in head_poses():
        Image.fromarray(frame).save(output / (name + ".png"), optimize=True)
    for models, export in [(GOATS, goat_poses), (WOLF_MOUTHS, wolf_poses)]:
        for asset in models:
            for label, frame in zip(NAMES, export(asset, load(asset))):
                Image.fromarray(frame).save(output / f"{asset}_lip_{label}.png", optimize=True)
                if asset in WOLF_MOUTHS:
                    Image.fromarray(flour_wolf(asset, frame)).save(output / f"{asset}_floured_lip_{label}.png", optimize=True)


def main():
    import argparse
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--output", type=Path, default=CUTOUTS)
    args = parser.parse_args()
    write_frames(args.output)


if __name__ == "__main__":
    main()
