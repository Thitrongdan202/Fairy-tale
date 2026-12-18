# Skill: Papercraft Motion Graphic & Voice Sync

Thiết kế lớp đồ họa chuyển động (tiêu đề, hiệu ứng tiếng kêu, phụ đề, thẻ câu hỏi) đồng bộ với chất liệu giấy cắt và khớp chặt từng nhịp giọng đọc trong file `.srt`.

## Quy tắc thiết kế & chuyển động
1. **Chuyển động vật lý kiểu giấy (Spring & Hinges):**
   - Mọi vật thể/chữ bật lên đều dùng độ nảy lò xo nhẹ (overshoot rất nhỏ, không nảy quá gắt), ưu tiên chuyển động xoay quanh bản lề đáy (pop-up) như sách gấp thật.
   - Khi một nhân vật đang nói hoặc kêu, chỉ cần cho thân nhân vật nghiêng/nhún nhẹ theo nhịp thoại thay vì hoạt ảnh rườm rà.
2. **Tạo điểm nhấn theo tiếng giả giọng (Sound-effect Paper Tags):**
   - Tại các đoạn người kể giả tiếng động vật hoặc âm thanh, cho bật lên các thẻ chữ cắt giấy nhỏ có viền trắng/đổ bóng mềm cạnh nhân vật (tồn tại 1.5–2.5 giây rồi gập xuống):
     - Gà trống: `"Ò ó o!"`
     - Lợn éc: `"Ục ịch!"`
     - Chó đốm: `"Gâu gâu!"`
     - Trứng vỡ: các mảnh giấy nhỏ hình ngôi sao/vệt sáng bật nhẹ + `"Tách!"`
     - Vịt con: `"Vít vít!"`
3. **Tiêu đề mở đầu & Thẻ câu hỏi cuối truyện:**
   - Mở đầu: Bảng tên `"Quả Trứng Của Ai?"` làm kiểu tấm bìa cắt giấy nhiều lớp, nổi nhẹ ở nửa trên khung hình rồi gập gọn khi vào truyện.
   - Cuối truyện: Thẻ giấy bo góc mềm hiện ở nửa trên khung hình với chữ `"Câu hỏi cho Mì nè:"` và nội dung câu hỏi, kèm vài ngôi sao giấy nhỏ lơ lửng chậm rãi.
4. **Phụ đề tiếng Việt (Burn-in qua FFmpeg):**
   - Font tròn dày thân thiện (Baloo 2 / Quicksand / Mali), màu kem ấm (`#FFFDF5`) kèm viền/bóng màu nâu trầm (`#3E2F26`) thay vì trắng đen tương phản gắt.
   - Nằm cố định ở vùng an toàn 1/3 dưới khung hình, hiển thị từng cụm 4–7 chữ rõ ràng theo đúng mốc `.srt`, chuyển mượt không nhấp nháy.