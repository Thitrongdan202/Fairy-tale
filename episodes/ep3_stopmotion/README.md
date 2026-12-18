# Tập 3 · Củ Cải Trắng

Sáu cặp ảnh duyệt ở `preview/`, với kích thước 1920×1080 và 1080×1920. Camera, điểm nét và bố cục của mỗi khổ được đặt trực tiếp trong không gian 3D. Hươu đặt củ cải trên bậc trước cửa Thỏ. Cảnh cuối diễn ra trong nhà Thỏ, với lò sưởi và cửa sổ nhìn ra tuyết.

`performances.js` quy định biểu cảm theo từng nhân vật và nhịp hành động. `voice-envelope.json` là biên độ trích từ âm thanh gốc, dùng cùng các cue thoại để điều khiển độ mở miệng.

`actions.js` đặt chân theo các mốc chạm sàn, chuyển cửa qua bản lề và bố trí từng động tác ngồi. Lúc vào bàn, đùi, cẳng chân và bàn chân được diễn bằng khối đất sét 3D; đầu và thân áo tiếp tục dùng pose turnaround. Cảnh ăn dùng cử chỉ nhìn và nhai nhẹ theo từng nhân vật.

Phiên bản đối chiếu video mẫu nhấn vào chất đất mờ, vân gỗ nổi và khoảng dừng trước thao tác. Củ cải trao tay xuất phát từ luống đất và có điểm bám 3D cho tới khi nhân vật mở tay ở điểm đặt.

`production.json` trỏ đến lời kể và nhạc nền M4A, phụ đề SRT và 20 mốc SFX của Tập 3 gốc. Preview dùng các mốc thời gian của lời kể để chọn hình. Bước ghép âm thanh và phụ đề dành cho bản render sau duyệt.

Trang `index.html` tương thích với capture hook của MiStorybook. Sau khi duyệt, có thể chạy lệnh dưới đây từ thư mục `D:\MiStorybook`.

```powershell
python -B shared/render_final.py --episode ep3_stopmotion --audio input/ep3_cu_cai.m4a --srt input/ep3_cu_cai.srt --sfx-cue episodes/ep3/sfx_cue.json --formats 16:9,9:16 --fps 24
```
