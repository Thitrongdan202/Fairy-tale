# Skill: Episode Art Direction & Dual-Aspect (16:9 + 9:16)

Quy chuẩn bắt buộc cho mọi tập mới trong `episodes/<ep>/` nhằm đảm bảo: (1) mỗi tập có bản sắc hình ảnh hoàn toàn khác biệt, không lặp lại bối cảnh tập trước; và (2) một bộ code duy nhất xuất chuẩn cả hai tỉ lệ `16:9` (1920x1080) và `9:16` (1080x1920).

## 1. Luật chống trùng lặp bản sắc (Anti-Clone Rule)
- **KHÔNG** tái sử dụng mặt bằng đồng cỏ xanh + đường đất cắt chéo, bộ cây tán tròn mặc định, hay khung thẻ viền nâu/tím từ `ep1`/`ep2`.
- Mỗi tập bắt buộc phải có file `episodes/<ep>/theme.js` khai báo riêng 5 yếu tố:
  1. **Palette & Paper Stock:** 4–5 mã màu chủ đạo riêng (ví dụ: tuyết xanh băng, nội thất gỗ ấm, kẹo pastel, rừng thông mùa đông) + chất liệu giấy tương ứng.
  2. **Stage Geometry:** Thiết kế ít nhất 1 cấu trúc sân khấu đặc trưng (nội thất mở mặt cắt, cửa bản lề 2 mặt trong/ngoài, sân khấu chia đôi đối lập, hoặc bàn xoay chuyển chặng) thay vì chỉ là bãi đất phẳng.
  3. **Custom Props & Cutouts:** Ưu tiên nạp nhân vật/biểu cảm tách lớp từ `assets_library/cutouts/<ep>/` qua `imageCard`, kết hợp đạo cụ vẽ riêng theo đúng thế giới của truyện.
  4. **Signature Card Skin:** Đổi hình dáng và viền bảng Intro, thẻ tiếng kêu SFX, thẻ câu hỏi Outro theo chủ đề truyện (biển gỗ, bông tuyết, đám bọt, nhãn kẹo, khung răng cưa...) thay vì dùng lại một mẫu hình chữ nhật cố định.
  5. **Lighting Arc & Ambience:** Thiết kế bộ ánh sáng riêng phù hợp thời điểm trong truyện (chỉ giữ nguyên tắc dịu mắt về đêm ở đoạn câu hỏi & chúc ngủ ngon cuối phim).

## 2. Quy chuẩn Dual-Aspect (16:9 & 9:16 từ 1 `scene.js`)
- Đọc tỉ lệ từ URL (`?aspect=16x9` hoặc `?aspect=9x16`, tự suy ra từ `window.innerWidth / window.innerHeight`).
- Trong `scene.js`, mỗi keyframe camera định nghĩa tham số chuẩn cho `16x9` và tùy chọn ghi đè nhẹ (`verticalOffset` / `verticalDistScale` / `verticalTargetShift`) cho `9x16` để:
  - **16:9 (`1920x1080`):** Khung rộng điện ảnh, tận dụng cận mặt (close-up), cảnh 2 nhân vật đối thoại trái–phải, POV qua khe cửa/tiền cảnh; chừa trống 15% sát đáy cho phụ đề 1 dòng.
  - **9:16 (`1080x1920`):** Kéo khung gọn vào chủ thể chính (nằm trong 55% giữa), không cắt mất mặt nhân vật ở mép trái/phải; chừa trống 25% đáy cho phụ đề 1–2 dòng.
- Kiểm tra ảnh tĩnh bắt buộc chụp đối chiếu ở **cả 2 tỉ lệ** tại các mốc cao trào (tối thiểu 3 cảnh `16:9` + 2 cảnh `9:16`) trước khi render MP4.

## 3. Xuất file kép trong `shared/render_final.py`
- Hỗ trợ cờ `--formats 16:9,9:16` (hoặc chạy riêng từng tỉ lệ).
- Trộn 1 bản audio master duy nhất (`input/<ep>.m4a` + `episodes/<ep>/sfx_cue.json` + tùy chọn tiếng giấy `-24dB`), sau đó gắn vào cả 2 bản video kèm style phụ đề tương ứng (`16x9`: 1 dòng mảnh sát đáy; `9x16`: cụm 4–7 chữ vùng 1/3 dưới) để xuất `<ep>_16x9.mp4` và `<ep>_9x16.mp4`.