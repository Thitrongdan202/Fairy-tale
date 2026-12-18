# Clay Stop-Motion cho MiStorybook

`studio.js` cung cấp đồng hồ 24 FPS, ánh sáng studio, bản đồ bóng WebGL, hạt tuyết và hiệu ứng macro dựa trên bộ đệm độ sâu. `miniatures.js` tạo các vật thể đất sét tham số hóa trong không gian 3D. `puppet.js` dùng bề mặt lưới nổi có texture RGBA, nhịp 12 FPS, chu kỳ bước, squash & stretch, nghiêng đầu và bóng tiếp xúc. Phần chuyển góc dùng atlas RIFE theo thứ tự `front`, `three_quarter`, `side`, `back`. Đi ngược chiều dùng lại cùng một dãy khung.

Hình khối dùng lưới bo tròn với độ lệch simplex nhỏ. Vật liệu đất sét dùng bump thủ tục cho dấu tay và lỗ nhỏ. Vết chân làm biến dạng mặt lưới tuyết trước khi tính pháp tuyến. `clay-room.js` cung cấp trường quay nội thất riêng với nguồn sáng cho lò sưởi, đèn treo và cửa sổ.

Vật liệu có phản xạ gương thấp. Vân gỗ chạy theo trục của từng tấm ván và mặt cánh cửa. Camera giữ nguyên vị trí trong các động tác cần thấy điểm tiếp xúc, còn tuyết và các cú lia duy trì đồng hồ 24 FPS.

`face.js` diễn xuất theo điểm mắt và miệng của từng góc ảnh. Từng tập có thể khai báo ánh mắt, chớp mắt, nụ cười và khẩu hình riêng theo hành động. `speech_envelope.py` dùng FFmpeg để lấy biên độ dải giọng ở 12 FPS, phục vụ độ mở miệng trong những đoạn có cue thoại.

`puppet.js` nhận vị trí bàn chân theo từng bước, đích của hai tay trong không gian 3D và độ hạ người khi ngồi. Khối đùi, gối, cẳng chân và bàn chân ở cảnh ngồi giữ cùng nhịp 12 FPS với thân và mặt. Tay giữ rau dùng điểm bám trên khối củ cải, thay đổi theo phép biến đổi của đạo cụ đến khi đặt xuống và nhả tay.

## Tách pose và dựng các khung chuyển góc

Từ thư mục gốc MiStorybook, dùng Python có Pillow, NumPy và OpenCV. Với một tập mới, đặt mỗi turnaround ngang trong một PNG. Script tự tìm khe giữa bốn góc. Tệp layout tùy chọn cho phép nhập chính xác biên từng ô và cao độ sàn bằng tọa độ chuẩn hóa.

```powershell
python -B shared_stopmotion/prepare_poses.py assets_library/stopmotion_sheets/ep3 assets_library/cutouts/ep3_stopmotion --layout episodes/ep3_stopmotion/turnaround_layout.json
python -B shared_stopmotion/interpolate_poses.py assets_library/cutouts/ep3_stopmotion --frames 5
```

Các pose được đăng ký cùng đế chân trên canvas 448×640. RIFE xử lý hai lượt với cùng hệ số thời gian. Lượt màu dùng nền trung tính cố định, lượt alpha dùng mặt nạ xám. Bước ghép khử màu nền khỏi viền bán trong suốt. `poses.json` khai báo thứ tự và đường dẫn từng pose để WebGL nạp trực tiếp. `--gpu=-1` chọn backend CPU của RIFE nếu cần.

Tập này dùng Three.js 0.187.0 từ gói npm và RIFE ncnn Vulkan 20221029 với model v4.6. [Three.js](https://www.npmjs.com/package/three/v/0.187.0) · [RIFE ncnn Vulkan](https://github.com/nihui/rife-ncnn-vulkan/releases/tag/20221029)

## Xuất ảnh duyệt

Chrome và Playwright chạy WebGL qua máy chủ cục bộ của pipeline MiStorybook. `production.json` của từng tập khai báo các mốc xuất ảnh. Mỗi mốc có một bố cục ngang và một bố cục dọc trong scene.

```powershell
python -B shared_stopmotion/capture_previews.py ep3_stopmotion
```

Thêm `--software` để chọn ANGLE SwiftShader khi cần. `--shots` nhận tên ảnh trong `production.json` và `--formats` nhận `16x9`, `9x16`.
