# Tập 5 · Cáo, Thỏ và Gà Trống

## Xem bản duyệt

- `preview/` chứa 8 cặp ảnh 1920 × 1080 và 1080 × 1920. Ảnh lấy trực tiếp từ sân khấu, chưa ghép phụ đề.
- `test_clips/` chứa các trích đoạn 1280 × 720 ở 30 fps. Mỗi đoạn dùng cùng đồng hồ sân khấu, thoại, hiệu ứng và phụ đề với phim.
- Hai clip đầu dài 8 giây mỗi clip. Clip thứ ba gồm 2,2 giây Gà Trống quát, 3,6 giây Cáo bỏ chạy và nguyên 10 giây cuối. Các đoạn ghép giữ nguyên tốc độ phát.

## Render từ PowerShell

Dùng môi trường dự án đã có Python, Playwright Chromium, FFmpeg, FFprobe và kết nối đến CDN Three.js.

```powershell
Set-Location -LiteralPath 'D:\MiStorybook'
python -B .\episodes\ep5\render_episode.py --final
```

Lệnh trên tạo bản ngang trọn truyện và hai bản dọc trong `output/`. Muốn chỉ tạo bộ duyệt, thay `--final` bằng `--review`, `--previews` hoặc `--tests`. Mỗi MP4 được kiểm tra số khung hình, thời lượng hình và tiếng, rồi giải mã thử trước khi thay file đích.

## Đồng bộ

- `scene.js` lấy các mốc từ 78 dòng phụ đề. Thẻ cuối Phần 1 chỉ hiện ở trang dọc có tham số `part=1`. Phần 2 bắt đầu tại mẫu âm thanh 7 482 218 ở 48 kHz. Mốc hiển thị làm tròn đến mili giây là `00:02:35,880`.
- `characters.js` đọc 22 đường dẫn khẩu hình trong `voice_timeline.json`. Tọa độ miệng theo đầu và đầu theo thân. Chó đốm nói câu 1, Chó vàng nói câu 2, cả hai dùng chung khẩu hình câu 3. Khi Cáo quay chính diện, hàm của mặt hoảng sợ chuyển động theo cùng mã Rhubarb.
- `paper.js` nạp bộ mảnh cắt theo manifest. `theme.js` tạo các lớp giấy, ánh sáng, đạo cụ và hiệu ứng. `index.html` nạp Three.js cùng bộ dựng sân khấu trong `shared/`.
- `render_episode.py` gọi bộ capture Papercraft của dự án và dùng `shared/render_final.py` để trộn SFX và tạo phụ đề ASS. Các cảnh dùng thời gian tuyệt đối để có thể cắt đoạn chính xác.
