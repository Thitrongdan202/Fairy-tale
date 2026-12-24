# Bảy Ngày Của Mẹ · Tập 9

Mở `duyet_anh.html` bằng trình duyệt trên máy này. Bấm từng ảnh để xem lớn, dùng mũi tên để đổi cảnh, Esc để đóng. Ảnh 01 và 04 được đặt trước. Bản PNG dùng cho I2V ở `keyframes` không chứa đồng hồ. Ảnh lưu từ ImageGen đã được căn về 1664 × 936 bằng FFmpeg. Thư mục `work/source_cels` giữ bản trước khi căn tỷ lệ.

## Chuẩn bị

Dùng PowerShell tại `D:\MiStorybook\episodes\ep9`. Máy đã có Python 3.13, FFmpeg, FFprobe, OpenCV, Pillow, NumPy, SciPy, requests và python-dotenv. Bản phối ở `audio_full.wav` có 2 kênh, 48 kHz, dài 90 giây. Cả hai lệnh dựng đọc WAV và SRT trên đĩa, không tự gọi lại API.

## Âm thanh

- `python build_audio.py --preview-voices --offline` phối lại từ 17 câu đã lưu trong `work/tts_cache`, không phát sinh yêu cầu đến ElevenLabs. Bốn giọng mặc định lần lượt là Sarah, Liam, Bill và Eric cho mẹ, con, chú và người đi đường. Bản thử giữ tiếng Việt nhưng giọng vùng miền chưa đồng nhất.
- `python build_audio.py` dùng các giọng miền Nam đã chỉ định trong `script.json`, tra theo tên trong `../../shared/vietnamese_voices.json`. Giữ nguyên `eleven_v4` và `language_code=vi`. Lần chạy đầu cho bộ giọng mới cần quyền API giọng thư viện và dùng hạn mức ElevenLabs. Nếu bị lỗi 402, chương trình sẽ dừng. Không lưu API key trong tập.
- Mốc thoại dự kiến nằm trong `script.json`. Thời gian chính xác và giọng thực tế ở `voices_used.json`. Số 115 được đọc tách từng số. Nhạc không lời và sáu lớp âm thanh môi trường gốc do Sound tạo, được đặt trong `sound`. Vùng âm thanh nền được hạ tự động dưới thoại. Bản phối và phụ đề sẽ được thay khi phối lại thành công.

## Dựng sau duyệt

```powershell
python assemble_ep9.py --preview-animatic --fps 30
```

Xuất `output/ep9_bay_ngay_cua_me_preview_animatic.mp4`. Có thể đổi sang 60 fps. Bản thử dùng phối cảnh 2.5D với bản đồ độ sâu do người dựng chia vùng cho từng ảnh, một lớp mờ theo khoảng cách, chớp tối theo nhịp, đồng hồ, âm thanh và phụ đề. Các cử động diễn xuất như ngã, chạy, ôm và khẩu hình do clip I2V cung cấp ở bước sau.

Trong `camera_depth.json`, mỗi mã cảnh có `move` gồm dịch ngang, dịch dọc, tiến gần, biên độ cung ngang và độ nghiêng. Thông số thứ năm tính bằng độ. Mỗi lớp là một độ sâu nghịch đảo kèm danh sách đa giác. Tọa độ góc trái trên là [0,0], góc phải dưới là [1000,1000]. Vùng nhân vật gần 0,53, tiền cảnh gần 0,94. Hậu cảnh lấy độ sâu theo trục dọc. Giữ biên độ nhỏ để hạn chế giãn nét tại biên.

## Dựng từ clip chuyển động

Theo `kling_i2v_prompts.md`, tạo đủ 14 clip ngang và lưu từ `clips/shot_01.mp4` tới `clips/shot_14.mp4`. Chương trình đổi tốc độ hình để đủ số khung của từng cảnh, bỏ âm thanh clip và ghép bản phối chung.

```powershell
python assemble_ep9.py --from-clips
```

Đầu ra ở `output` gồm `ep9_bay_ngay_cua_me_16x9.mp4` và `ep9_bay_ngay_cua_me_9x16.mp4`. Khung dọc giữ trọn hai nhân vật trong ảnh ngang, phần trên và dưới dùng nền cùng cảnh làm mờ, phụ đề đặt riêng bên dưới.

## Canh LED

Mở `clock_tracks.json`. Mỗi dãy có giá trị đầu, tâm `x`, `y` và chiều rộng `width` theo tỷ lệ 0–1. Các mốc `in` và `out` tính bằng giây trong cảnh. Nếu đầu di chuyển, thêm `"clip_xy": [[0,0.7,0.1],[3,0.62,0.13],[6,0.6,0.15]]` và thay số theo clip. Tọa độ được nội suy tuyến tính. Cảnh 01 có mẫu cho cú ngã. Đây là các điểm đặt thủ công, cần rà lại sau khi nhận chuyển động. Cảnh 02 có hai người qua đường với số năm giả định. Những cảnh 03–05 dùng điểm nhìn của con nên không chèn đồng hồ của chính con.

Các cảnh 12 và 13 nối nhau tại 77 giây. Đồng hồ về 0 ở giây 82 và đổi vàng sau 0,47 giây. Những mốc ngày là các lát cắt theo kịch bản, không hiệu chỉnh lại theo ánh sáng ngoài trời.


## Bản xem đã xuất

Mở `Xem_phim.html` trong trình duyệt. Có thể viết lời nhắn trước khi bấm xem. Lời nhắn chỉ nằm trong bộ nhớ trang, xuất hiện sau khi phát hết phim và mất khi tải lại. MP4 giữ nguyên.

- Phim thử ở `output/ep9_bay_ngay_cua_me_preview_animatic.mp4`, 1920 × 1080, 30 fps, 90 giây. Ảnh tựa cuối ở `output/Bay_Ngay_Cua_Me.jpg`.
- Thư mục `inserts` có năm ảnh xen và `prompts.md`. Bản thử có thêm cảnh ổ bánh rơi, ôm ở cửa, tìm mẹ, nắm tay và chú sẻ bên cửa sổ. Bản dựng từ clip vẫn dùng riêng 14 MP4 đầu vào.
- Bản phối bổ sung tiếng giấy, bước chân, gõ cửa, lá và cánh chim từ thư viện có sẵn `../../assets_library/sfx`.
