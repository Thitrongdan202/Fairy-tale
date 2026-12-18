import av
from faster_whisper import WhisperModel
from pathlib import Path

# Vá lỗi tương thích PyAV 19 với faster-whisper 1.2.1
_orig_av_open = av.open
def _patched_av_open(*args, **kwargs):
    kwargs.pop("metadata_errors", None)
    return _orig_av_open(*args, **kwargs)
av.open = _patched_av_open

def fmt_time(sec: float) -> str:
    total_ms = int(round(sec * 1000))
    h, rem = divmod(total_ms, 3_600_000)
    m, rem = divmod(rem, 60_000)
    s, ms = divmod(rem, 1000)
    return f"{h:02d}:{m:02d}:{s:02d},{ms:03d}"

model = WhisperModel("medium", device="cpu", compute_type="int8")

for name in ["ep7_lon_con_sach_lam_roi"]:
    audio = Path("input") / f"{name}.m4a"
    if not audio.exists():
        print(f"Không tìm thấy: {audio}")
        continue
    segments, _ = model.transcribe(str(audio), language="vi", vad_filter=True)
    lines = []
    for i, seg in enumerate(segments, 1):
        lines.append(f"{i}\n{fmt_time(seg.start)} --> {fmt_time(seg.end)}\n{seg.text.strip()}\n")
    (Path("input") / f"{name}.srt").write_text("\n".join(lines), encoding="utf-8")
    print(f"Done: input/{name}.srt")