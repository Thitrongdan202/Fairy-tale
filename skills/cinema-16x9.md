# Skill: Papercraft Cinema 16:9 (Expressive Storybook & Puppet Rigging)

Áp dụng lên `templates/popup-3d` của `papercraft` ở định dạng ngang `1920x1080` (`?size=1920x1080`) để dựng phim kể chuyện có diễn xuất cận cảnh, đổi góc máy giàu kịch tính và chiều sâu mô hình sân khấu giấy.

## 1. Tạo hình & Rigging nhân vật nhiều lớp (Puppet Rigging)
- Với nhân vật chính xuất hiện cận cảnh ở khung 16:9, ưu tiên dùng mảnh cắt giấy chất lượng cao nạp qua `imageCard` (đã tách nền từ `assets_library/cutouts/<ep>/`) thay vì vẽ hình khối đơn giản.
- Tách nhân vật thành nhiều lớp xếp sát nhau theo trục Z (offset nhỏ 0.015–0.03 đơn vị để không bị z-fighting và không xuyên thẻ):
  - Lớp thân + chân/tay có bản lề nhún nhẹ theo nhịp nói hoặc bước đi.
  - Lớp mắt tách riêng (trạng thái bình thường, chớp mắt mỗi 2.5–4 giây, kiêu ngạo/nhíu mày, hốt hoảng).
  - Lớp miệng tách riêng (ngậm, cười, mở tròn/nói theo nhịp thoại trong `.srt`).
  - Đạo cụ gắn dây treo từ trên khung hình xuống (như vương miện, mây, mặt trời, mặt trăng, bảng chữ) đung đưa nhẹ kiểu sân khấu rối giấy.

## 2. Đạo diễn góc máy 16:9 (Shot Variety)
Tránh giữ một góc nhìn trên cao cố định suốt phim. Luân phiên ít nhất 4 cỡ cảnh theo mạch kể:
- **Establishing / Diorama Wide:** Toàn cảnh bối cảnh (khu rừng, ngôi nhà, cái giếng) để định vị không gian.
- **Close-up (Cận mặt biểu cảm):** Đẩy máy lại gần nhân vật chính (chiếm ~45–60% chiều cao khung hình) khi thoại cao trào hoặc đổi cảm xúc.
- **Reaction Shot (Cảnh phản ứng):** Chuyển máy sang các nhân vật phụ phản ứng lại lời nói/hành động của nhân vật chính.
- **POV / Metaphor Framing (Góc nhìn chủ quan & ẩn dụ):** Dùng khung che tiền cảnh (như nhìn qua khe cửa, nhìn ngược từ đáy giếng, bóng đổ khổng lồ trùm lên nhân vật) để tạo điểm nhấn thị giác thay vì cắt cảnh cứng.

## 3. Chuyển động & Bố cục phụ đề 16:9
- Chuyển máy dùng đường cong mượt (`easeInOutCubic` / `easeInOutSine`), có thể dùng chuyển cảnh nhanh có chủ đích (whip-pan nhẹ hoặc iris/khung giấy mở rộng) khi đổi phân đoạn lớn.
- Giữ chủ thể chính trong vùng 70% giữa theo chiều dọc; chừa trống 15% sát đáy khung hình cho phụ đề 1 dòng mảnh, rõ nét.