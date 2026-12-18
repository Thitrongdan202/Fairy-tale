"""Render only storyboard PNGs, using MiStorybook's project HTTP server."""
import argparse
import importlib.util
import json
from pathlib import Path
import sys

from playwright.sync_api import Error, sync_playwright

FORMATS = {"16x9": (1920, 1080), "9x16": (1080, 1920)}


def load_capture(project):
    path = project / "papercraft/skills/papercraft/scripts/capture.py"
    sys.dont_write_bytecode = True
    spec = importlib.util.spec_from_file_location("mist_story_capture", path)
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module


def record(browser, url, shots, destination, dimensions, tag):
    width, height = dimensions
    page = browser.new_page(viewport={"width": width, "height": height}, device_scale_factor=1)
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.on("response", lambda response: errors.append(f"HTTP {response.status} {response.url}") if response.status >= 400 else None)
    page.on("console", lambda msg: errors.append(msg.text) if msg.type == "error" else None)
    try:
        page.goto(f"{url}?capture&size={width}x{height}", wait_until="domcontentloaded")
        try:
            page.wait_for_function("window.__stopmotion?.ready", timeout=40_000)
        except Error as error:
            raise RuntimeError("WebGL scene did not initialize: " + "\n".join(errors)) from error
        if errors:
            raise RuntimeError("\n".join(errors))
        for still in shots:
            page.evaluate("t => window.__stopmotion.seek(t)", float(still["time"]))
            page.evaluate("() => new Promise(requestAnimationFrame)")
            if errors:
                raise RuntimeError("\n".join(errors))
            filename = destination / f"{still['name']}_{tag}.png"
            page.screenshot(path=filename, animations="disabled", timeout=90_000)
            print(filename, flush=True)
    finally:
        page.close()


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("episode", help="Folder name inside episodes/")
    parser.add_argument("--root", type=Path, default=Path(__file__).resolve().parents[1])
    parser.add_argument("--pipeline-root", type=Path, help="Project containing the shared legacy capture script")
    parser.add_argument("--out", type=Path)
    parser.add_argument("--shots", nargs="+")
    parser.add_argument("--formats", nargs="+", choices=FORMATS, default=list(FORMATS))
    parser.add_argument("--scale", type=float, default=1, help="Preview resolution multiplier")
    parser.add_argument("--software", action="store_true", help="Select Chrome's SwiftShader renderer")
    args = parser.parse_args()
    root = args.root.resolve()
    episode = root / "episodes" / args.episode
    cuts = json.loads((episode / "production.json").read_text(encoding="utf-8"))["previews"]
    shots = [s for s in cuts if not args.shots or s["name"] in args.shots]
    if not shots or (args.shots and {s["name"] for s in shots} != set(args.shots)):
        parser.error("unknown storyboard preview name")
    if not 0.15 <= args.scale <= 2:
        parser.error("preview scale must be between 0.15 and 2")
    destination = args.out or episode / "preview"
    destination.mkdir(parents=True, exist_ok=True)
    capture = load_capture((args.pipeline_root or root).resolve())
    port, _ = capture.serve(str(root), {"fp": None})
    url = f"http://127.0.0.1:{port}/episodes/{args.episode}/index.html"
    flags = ["--ignore-gpu-blocklist", "--enable-unsafe-swiftshader"]
    if args.software:
        flags += ["--use-angle=swiftshader"]
    with sync_playwright() as playwright:
        browser = playwright.chromium.launch(channel="chrome", headless=True, args=flags)
        try:
            for tag in args.formats:
                a, b = ((16, 9) if tag == "16x9" else (9, 16))
                block = round(FORMATS[tag][0] * args.scale / a)
                record(browser, url, shots, destination, (a * block, b * block), tag)
        finally:
            browser.close()


if __name__ == "__main__":
    main()
