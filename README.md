# MiStorybook

MiStorybook là pipeline dựng video truyện cổ tích thiếu nhi theo phong cách sách nổi cắt giấy 3D Papercraft (multi-layer Z-depth, parallax, hiệu ứng chuyển cảnh `iris-out`), hỗ trợ xuất bản song song khung ngang `16:9` và khung dọc Shorts `9:16`.

## Kiến trúc thư mục

- `shared/`: Engine và tiện ích dùng chung cho các tập (`harness.js`, `bedtime-lights.js`, `storybook-helpers.js`, `render_final.py`, font `Baloo2-Bold.ttf`).
- `assets_library/sheets/`: Bộ ảnh sheet nhân vật và đạo cụ gốc trước khi tách nền.
- `assets_library/cutouts/`: Các mảnh PNG đã tách nền sạch viền kèm `manifest.json` để nạp vào sân khấu 3D.
- `input/`: Phụ đề gốc (`.srt`), dữ liệu khẩu hình Rhubarb (`.json`) và nguồn audio đầu vào (audio được loại trừ khỏi Git).
- `episodes/ep5/`, `episodes/ep6/`, `episodes/ep7/`: Kịch bản sân khấu 3D (`scene.js`, `characters.js`, `theme.js`), script tiền kỳ (`build_audio.py`, `extract_cutouts.py`), bảng cue (`sfx_cue.json`, `voice_timeline.json`) và script render (`render_episode.py`) cho từng tập.

## Quy trình diễn xuất và đồng bộ âm thanh

1. **Full-Body Pose Swap**: Nhân vật sử dụng các dáng nguyên con (full-body pose) đã tách sạch viền và tráo mượt theo từng trạng thái biểu cảm hoặc hành động, tránh lỗi lệch khớp cổ hay chồng sprite miệng.
2. **Đồng bộ thoại và khẩu hình**: Script `build_audio.py` ghép lời thoại nhân vật (`.wav`) vào bản thu kể chuyện gốc, chuẩn hóa âm lượng và tạo `voice_timeline.json` liên kết với file Rhubarb `.json` cùng biên độ thoại (`voice_envelope.json`) để điều khiển nhịp nhún nói.
3. **Phụ đề và SFX**: Phụ đề `.srt` được đồng bộ lại mốc thời gian (`subtitles_synced.srt`) và ghép burn-in bằng FFmpeg với font `Baloo 2`; hiệu ứng âm thanh được khai báo theo mốc giây trong `sfx_cue.json`.

## Hướng dẫn chạy nhanh trên PowerShell

Di chuyển vào thư mục dự án, cấu hình tạm `PATH` (nếu cài FFmpeg qua WinGet) và thư mục `TEMP`, sau đó chạy render bản hoàn chỉnh:

```powershell
Set-Location D:\MiStorybook

$env:PATH = "$env:USERPROFILE\AppData\Local\Microsoft\WinGet\Links;$env:PATH"
$env:TEMP = "D:\MiStorybook\temp"
$env:TMP  = "D:\MiStorybook\temp"
New-Item -ItemType Directory -Force -Path $env:TEMP | Out-Null

# Xem trước ảnh tĩnh và clip kiểm tra (ví dụ Tập 6)
python episodes\ep6\render_episode.py --previews
python episodes\ep6\render_episode.py --tests

# Render bản MP4 hoàn chỉnh
python episodes\ep6\render_episode.py --final
python episodes\ep7\render_episode.py --final
```

Kết quả video sau khi chạy sẽ được xuất vào `episodes/<tập>/output/`.

## Lưu ý về tài nguyên nặng

Các file audio gốc (`.m4a`, `.wav`), SFX (`.mp3`), video kết xuất (`.mp4`), file tạm (`work/`, `temp/`, `preview/`) và công cụ nhị phân ngoài (`tools/rhubarb/`, `tools/rife/`) được loại trừ qua `.gitignore` để giữ repository gọn nhẹ. Khi chia sẻ toàn bộ media hoặc bản dựng hoàn chỉnh, nên lưu trữ qua Git LFS hoặc phát hành ở mục Release riêng.
