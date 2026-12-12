---
title: "Trang theme builder: chỉnh token, xem trước, nhập/xuất CSS"
status: done
deps: [5, 6]
tags: [theme, builder]
created: "2026-12-12 18:20:29 +07:00"
---

Trang theme builder cho người: chỉnh token, xem trước dashboard thật, nhập/xuất CSS theme.

## Phạm vi
1. Đặt ở `tools/theme-builder/` (dev-only, không ship). Zero-dependency, không build, chạy dưới CSP như thư viện; dùng chính component PureDashboard.
2. Bên trái: nhóm control Màu, Bề mặt, Chữ, Hình dạng, Mật độ, Độ nổi, Chuyển động. Chọn một accent → tự suy hover/active/ink đạt tương phản.
3. Bên phải: xem trước dashboard thật (dùng lại `test/dashboard.html` hoặc tương đương), chuyển sáng/tối, cảnh báo tương phản ngay tại control.
4. Bắt đầu từ preset; nhập CSS (dán theme AI viết); xuất CSS đúng định dạng `_theming.md`; permalink (trạng thái trong `#hash`).

## Không làm
- Không component playground, không page builder.
- Không lưu server, không tài khoản.

## Xong khi
- Vòng nhập → chỉnh → xuất giữ nguyên byte với token không chạm tới.
- Mở permalink ra đúng trạng thái.
- Chủ dự án dùng thử trong Chrome và duyệt.

## Dòng thời gian

### 2026-12-12 18:20:29 +07:00 · Tạo · agent puredashboard
### 2026-12-12 20:33:57 +07:00 · Trạng thái: Mới → Đang làm · agent puredashboard

### 2026-12-12 20:44:17 +07:00 · Bình luận · agent puredashboard

Đã làm: tools/theme-builder/ (index.html, builder.js/css, theme-css.js, schema.js, preview.*; README). Sửa theme bằng cách ghép text (splice) nên phần không chạm giữ nguyên byte. Kiểm: test/theme-builder.test.mjs 215 (round trip byte cho 6 preset, scope, insert/remove, light-dark, derive accent ≥4.5 cho 10 màu × 2 mode, permalink, schema phủ mọi token + knob). Chrome headless harness 48/48: nạp preset → sửa → hoàn tác = byte của file, preview theo, contrast pass, derive, permalink mở lại byte-identical, đổi mode, view dashboard. Bấm tay trong Chrome: chọn preset, Dark, Derive, Export, Import (có hỏi bỏ thay đổi), swatch — không lỗi console. make -C test 80/80. Còn: chủ dự án dùng thử và duyệt.

### 2026-12-12 23:04:56 +07:00 · Trạng thái: Đang làm → Đã xong · agent puredashboard

### 2026-12-12 23:05:05 +07:00 · Bình luận · agent puredashboard

Chủ dự án đã dùng thử trong Chrome và duyệt. Góp ý khi dùng thử đã sửa: gõ cập nhật xem trước ngay, gợi ý radius rõ hơn (9dfb99e); nút success/warning theo --green/--amber, một màu ink cho nút tô màu, preset bootstrap (d46e152, 6023f19); checkbox lệch ở dashboard demo (2fd9636); timeline lộ đường nối qua spinner (14222be); preview tabs dính table (575c825); 8 preset shadcn + 3 knob chữ (1b659fe). Phát hành trong v0.8.0.
