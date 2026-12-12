---
title: "Preset neutral, windows, github, material, ant"
status: new
deps: [6]
tags: [theme, preset]
created: "2026-12-12 18:20:29 +07:00"
---

Viết 5 preset còn lại trong `src/theme/presets/`: neutral (kiểu shadcn), windows (Fluent 2 / Windows 11), github (Primer), material (Material 3), ant (Ant Design).

Gợi ý từ thảo luận:
- neutral: xám trung tính, accent gần đen/trắng, radius 8px, border mảnh, shadow nhẹ.
- windows: Segoe UI Variable, radius 4px control / 8px khung, accent `#0067c0` sáng / `#4cc2ff` tối (chữ trên accent đen), bề mặt kiểu Mica, viền dưới control đậm hơn, focus ring hai nét đặc.
- github: radius 6px, border rõ, gần như không shadow, accent `#0969da`, heading weight 600.
- material: radius lớn (button viên thuốc), bề mặt nhuộm theo accent, elevation bằng tint.
- ant: radius 6px, accent `#1677ff`, mật độ vừa.

## Phạm vi
1. Mỗi preset chỉ ghi đè token. **windows là phép thử của hợp đồng token**: nếu nó cần selector component thì quay lại task bổ sung token.
2. Mọi cặp chữ/nền đạt tương phản: chữ thường ≥ 4.5:1, `--accent-ink`/`--accent` ≥ 4.5:1, cả sáng và tối.
3. Một test kiểm tương phản của mọi preset (tính từ giá trị token, không cần trình duyệt).

## Không làm
- Không logo, không font tải về, không tên thương hiệu trong tên preset ngoài mô tả "lấy cảm hứng từ".

## Xong khi
- Cả 5 preset xem được trên `test/dashboard.html` ở sáng + tối (chủ dự án xem trong Chrome).
- Test tương phản và `make -C test` xanh.

## Dòng thời gian

### 2026-12-12 18:20:29 +07:00 · Tạo · agent puredashboard
