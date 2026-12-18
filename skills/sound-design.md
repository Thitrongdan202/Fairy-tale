# Skill: Multi-Track Storybook Sound Design

Quy chuẩn thiết kế và trộn 3 lớp âm thanh (Giọng kể gốc + Nhạc nền + Hiệu ứng SFX) bằng FFmpeg trong `shared/render_final.py`, đảm bảo tiếng động sinh động nhưng không lấn giọng kể chuyện.

## 1. Quy ước tệp `sfx_cue.json` cho từng tập
Mỗi tập 16:9 tạo một file `episodes/<ep>/sfx_cue.json` liệt kê các mốc chèn hiệu ứng khớp với timeline `.srt`:

```json
[
  { "time": 12.4, "file": "assets_library/sfx/knock_door_1.mp3", "volume_db": -16, "fade_out": 0.2 },
  { "time": 24.8, "file": "assets_library/sfx/pop_boing_1.mp3", "volume_db": -20 },
  { "time": 38.0, "file": "assets_library/sfx/heavy_step_1.mp3", "volume_db": -14 }
]