"""Capture episode stills on the shared Papercraft fixed clock."""
import argparse
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from threading import Thread

from playwright.sync_api import sync_playwright

EPISODE = Path(__file__).resolve().parent
PROJECT = EPISODE.parents[1]
FORMATS = {"16x9": (1600, 900), "9x16": (900, 1600)}


class QuietHandler(SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


def capture(page, server, frame, args):
    width, height = FORMATS[frame]
    width, height = round(width * args.scale), round(height * args.scale)
    page.set_viewport_size({"width": width, "height": height})
    url = f"http://127.0.0.1:{server.server_port}/episodes/ep4/?capture&size={width}x{height}"
    errors = []
    def log_error(error):
        errors.append(str(error))
        print(getattr(error, "stack", error), flush=True)

    page.on("pageerror", log_error)
    page.on("requestfailed", lambda request: log_error(f"{request.failure} {request.url}")
            if request.resource_type in {"script", "document"} else None)
    page.add_init_script("""
        window.addEventListener('error', event => { window.__buildError = event.message || event.target?.src; }, true);
        window.addEventListener('unhandledrejection', event => { window.__buildError = String(event.reason); });
    """)
    page.on("console", lambda message: errors.append(message.text) if message.type == "error" else None)
    page.goto(url, wait_until="domcontentloaded", timeout=90000)
    page.wait_for_function("() => Boolean(window.__papercraft && window.__ep4) || window.__buildError",
                           timeout=150000)
    error = page.evaluate("window.__buildError")
    if errors or error:
        raise RuntimeError("\n".join(errors) or error)
    flags = page.evaluate("window.__ep4.preview")
    stills = [p for p in flags if (not args.only or p["name"].startswith(tuple(args.only)))
              and (frame == "16x9" or not p.get("wideOnly"))]
    for still in stills:
        diagnostics = page.evaluate("""time => {
          const paper = window.__papercraft;
          paper.restart();
          paper.step(time, 12);
          return window.__ep4.inspect();
        }""", still["time"])
        if errors:
            raise RuntimeError("\n".join(errors))
        if abs(diagnostics["cameraAspect"] - width / height) > .001:
            raise RuntimeError(f"Wrong camera aspect at {still['name']}: {diagnostics}")
        target = args.out / f"{still['name']}_{frame}.png"
        page.screenshot(path=str(target), timeout=90000)
        print(f"{target.name} @ {still['time']:.3f}s {diagnostics}", flush=True)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--out", type=Path, default=EPISODE / "preview")
    parser.add_argument("--scale", type=float, default=1)
    parser.add_argument("--format", choices=FORMATS)
    parser.add_argument("--only", nargs="+", help="Capture only names beginning with these prefixes")
    args = parser.parse_args()
    args.out.mkdir(parents=True, exist_ok=True)
    with ThreadingHTTPServer(("127.0.0.1", 0), partial(QuietHandler, directory=PROJECT)) as server:
        thread = Thread(target=server.serve_forever, daemon=True)
        thread.start()
        try:
            with sync_playwright() as play:
                switches = ["--enable-gpu", "--ignore-gpu-blocklist", "--enable-unsafe-swiftshader",
                            "--use-angle=swiftshader", "--ignore-certificate-errors"]
                try:
                    browser = play.chromium.launch(channel="chrome", headless=True, args=switches)
                except Exception:
                    browser = play.chromium.launch(headless=True, args=switches)
                try:
                    for kind in [args.format] if args.format else FORMATS:
                        page = browser.new_page()
                        try:
                            capture(page, server, kind, args)
                        finally:
                            page.close()
                finally:
                    browser.close()
        finally:
            server.shutdown()
            thread.join()


if __name__ == "__main__":
    main()
