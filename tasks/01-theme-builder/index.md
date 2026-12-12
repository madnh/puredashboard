---
title: "Theme builder"
status: new
created: "2026-12-12 18:20:23 +07:00"
---

Cho người dùng và AI tuỳ chỉnh giao diện PureDashboard bằng một định dạng chung: **một file CSS ghi đè token tầng 2** (semantic).

- AI đọc `src/_theming.md` rồi viết theme theo yêu cầu ("kiểu Apple", "bảng màu GitHub"…).
- Người dùng chỉnh trên trang builder; builder nhập / xuất đúng file CSS đó. Vòng khép kín: AI viết → dán vào builder → chỉnh tay → xuất.

Quyết định đã chốt (2026-12-12):
- Làm **theme builder**, không làm component playground hay page builder.
- Dùng `light-dark()`; chấp nhận mức trình duyệt 2024 (Chrome 123, Safari 17.5, Firefox 120).
- Preset ship trong `src/theme/presets/`, bật bằng `data-skin="…"`: neutral (kiểu shadcn), macos (chuyển từ `native.css`), windows (Fluent 2), github (Primer), material (M3), ant (Ant Design).
- Builder là công cụ dev-only, không ship.

Còn mở: thêm preset high-contrast (rẻ, có ích cho a11y) — chờ chủ dự án.

## Dòng thời gian

### 2026-12-12 18:20:23 +07:00 · Tạo · agent puredashboard
