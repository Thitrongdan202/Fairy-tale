"""Sample voice-band amplitude at the puppet clock for dialogue animation."""
import argparse
import json
from pathlib import Path
import subprocess

import numpy as np


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("audio", type=Path)
    parser.add_argument("envelope", type=Path)
    args = parser.parse_args()
    rate, fps = 24000, 12
    raw = subprocess.run(
        ["ffmpeg", "-v", "error", "-i", str(args.audio), "-vn", "-ac", "1", "-ar", str(rate),
         "-af", "highpass=f=290,lowpass=f=3600", "-f", "f32le", "-"],
        capture_output=True, check=True,
    ).stdout
    wave = np.frombuffer(raw, dtype="<f4")
    window = rate // fps
    if len(wave) < window:
        parser.error("not enough audio to sample")
    blocks = np.pad(wave, (0, (-len(wave)) % window)).reshape(-1, window)
    rms = np.sqrt(np.mean(np.square(blocks), axis=1))
    floor, peak = np.percentile(rms, [35, 93])
    normalized = np.clip((rms - floor) / max(peak - floor, 1e-6), 0, 1)
    values = np.round(np.sqrt(normalized) * 100).astype(int).tolist()
    args.envelope.write_text(json.dumps({"fps": fps, "amplitude": values}, separators=(",", ":")) + "\n", encoding="utf-8")


if __name__ == "__main__":
    main()
