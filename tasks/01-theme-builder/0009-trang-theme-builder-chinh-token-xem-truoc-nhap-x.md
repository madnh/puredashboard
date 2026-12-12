---
title: "Trang theme builder: chỉnh token, xem trước, nhập/xuất CSS"
status: new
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
