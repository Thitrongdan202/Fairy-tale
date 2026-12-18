"""Build reversible clay turn sequences using separate RIFE color and matte passes."""
import argparse
import json
import os
from pathlib import Path
import subprocess
import tempfile

import cv2
import numpy as np
from PIL import Image

from prepare_poses import POSES


def read_rgb(path):
    with Image.open(path) as im:
        return np.asarray(im.convert("RGB"), dtype=np.float32) / 255.0


def write_rgb(data, path):
    Image.fromarray(np.uint8(np.round(np.clip(data, 0, 1) * 255))).save(path)


def split(path, color_path, mask_path, neutral):
    with Image.open(path) as im:
        rgba = np.asarray(im.convert("RGBA"), dtype=np.float32) / 255.0
    alpha = rgba[:, :, 3:]
    write_rgb(rgba[:, :, :3] * alpha + neutral * (1 - alpha), color_path)
    write_rgb(np.repeat(alpha, 3, axis=2), mask_path)


def merge(color_path, mask_path, destination, neutral):
    color = read_rgb(color_path)
    mask = np.median(read_rgb(mask_path), axis=2)
    if color.shape[:2] != mask.shape or not np.any(mask > 0.85):
        raise RuntimeError(f"Unexpected color/alpha pass from RIFE for {destination.name}")
    # Discard detached ring artifacts and pull uncertain colors from the solid interior.
    n, labels, stats, _ = cv2.connectedComponentsWithStats((mask > 0.06).astype(np.uint8))
    area = min(90, mask.size // 700)
    keep = stats[:, cv2.CC_STAT_AREA] >= area
    keep[0] = False
    if n > 1:
        mask *= keep[labels]
    solid = mask > 0.94
    _, ids = cv2.distanceTransformWithLabels((~solid).astype(np.uint8), cv2.DIST_L2, 5, labelType=cv2.DIST_LABEL_PIXEL)
    if not solid.any():
        raise RuntimeError(f"RIFE returned no solid foreground for {destination.name}")
    nearest = color[solid][ids - 1]
    raw = mask[:, :, None]
    unmatted = np.clip((color - neutral * (1 - raw)) / np.maximum(0.10, raw), 0, 1)
    weight = np.clip((raw - 0.23) / 0.56, 0, 1)
    alpha = np.clip((raw - 0.055) / 0.90, 0, 1)
    rgba = np.concatenate((unmatted * weight + nearest * (1 - weight), alpha), axis=2)
    write_rgb(rgba, destination)


def interpolate(actor, exe, model, count, gpu, neutral):
    for pose in POSES:
        if not (actor / f"{pose}.png").is_file():
            raise FileNotFoundError(actor / f"{pose}.png")
    transitions = actor / "transitions"
    transitions.mkdir(exist_ok=True)
    with tempfile.TemporaryDirectory(prefix="rife-clay-", dir=transitions) as folder:
        temp = Path(folder)
        for pose in POSES:
            split(actor / f"{pose}.png", temp / f"c-{pose}.png", temp / f"a-{pose}.png", neutral)
        sequences = []
        for left, right in zip(POSES, POSES[1:]):
            frames = [f"{left}.png"]
            for index in range(1, count + 1):
                blend = index / (count + 1)
                for channel in ("c", "a"):
                    out = temp / f"{channel}-result.png"
                    out.unlink(missing_ok=True)
                    invocation = [str(exe), "-m", str(model), "-s", f"{blend:.8f}",
                                  "-0", str(temp / f"{channel}-{left}.png"),
                                  "-1", str(temp / f"{channel}-{right}.png"), "-o", str(out)]
                    if gpu is not None:
                        invocation += ["-g", gpu]
                    result = subprocess.run(invocation, cwd=exe.parent, capture_output=True, text=True)
                    if result.returncode or not out.is_file():
                        raise RuntimeError(f"RIFE failed for {actor.name}, {channel}, {left} → {right}: {result.stderr}")
                filename = f"{left}--{right}-{index:02}.png"
                merge(temp / "c-result.png", temp / "a-result.png", temp / filename, neutral)
                frames.append(f"transitions/{filename}")
            frames.append(f"{right}.png")
            sequences.append(frames)
            print(f"{actor.name}: {left} -> {right} ({count} RIFE frames)", flush=True)
        for sequence in sequences:
            for relative in sequence[1:-1]:
                os.replace(temp / Path(relative).name, actor / relative)
        manifest = {"poses": list(POSES), "sequences": sequences, "backend": "rife-ncnn-vulkan", "model": model.name}
        (temp / "poses.json").write_text(json.dumps(manifest, indent=2) + "\n", encoding="utf-8")
        os.replace(temp / "poses.json", actor / "poses.json")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("cutouts", type=Path)
    project = Path(__file__).resolve().parents[1]
    default_exe = project / "tools/rife/rife-ncnn-vulkan.exe"
    parser.add_argument("--exe", type=Path, default=default_exe)
    parser.add_argument("--model", type=Path, help="RIFE v4.x directory (default rife-v4.6 next to exe)")
    parser.add_argument("--frames", type=int, default=5, help="Intermediate frames per adjacent pair")
    parser.add_argument("--gpu", help="Device ID, or -1 for native CPU inference")
    parser.add_argument("--neutral", nargs=3, type=int, default=(158, 150, 139), metavar=("R", "G", "B"))
    args = parser.parse_args()
    exe = args.exe.resolve()
    model = (args.model or exe.parent / "rife-v4.6").resolve()
    if not 1 <= args.frames <= 32 or any(not 0 <= v <= 255 for v in args.neutral):
        parser.error("use 1–32 frames and three neutral channels between 0 and 255")
    if not exe.is_file() or not all((model / f"flownet.{suffix}").is_file() for suffix in ("param", "bin")):
        parser.error(f"RIFE executable/model missing: {exe}, {model}")
    actors = sorted(p.resolve() for p in args.cutouts.iterdir() if (p / "front.png").is_file())
    if not actors:
        parser.error(f"no pose sets in {args.cutouts}")
    neutral = np.asarray(args.neutral, dtype=np.float32)[None, None, :] / 255.0
    for actor in actors:
        interpolate(actor, exe, model, args.frames, args.gpu, neutral)


if __name__ == "__main__":
    main()
