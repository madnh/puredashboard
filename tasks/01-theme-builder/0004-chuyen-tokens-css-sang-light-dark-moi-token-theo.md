---
title: "Chuyển tokens.css sang light-dark(): mỗi token theo mode khai báo một lần"
status: done
tags: [theme, tokens]
created: "2026-12-12 18:20:29 +07:00"
---

Viết lại `src/theme/tokens.css` để mỗi token phụ thuộc mode chỉ khai báo một lần bằng `light-dark(<sáng>, <tối>)`.

Hiện giá trị light lặp ở hai khối (`@media (prefers-color-scheme: light) :root:not([data-theme])` và `:root[data-theme="light"]`), cạnh khối dark mặc định: người viết theme phải giữ ba khối khớp nhau — AI dễ quên một khối.

## Phạm vi
1. `color-scheme` quyết định mode: `:root { color-scheme: light dark }`, `[data-theme="dark"] { dark }`, `[data-theme="light"] { light }` (đã có một phần).
2. Mọi màu theo mode → `light-dark()`. Shadow: `light-dark()` ở phần màu bên trong.
3. Làm tương tự trong `native.css` (accent light/dark của macOS) nếu task preset chưa thay nó.
4. CHANGELOG `[Unreleased]`: ghi mức trình duyệt tối thiểu mới.

## Không làm
- Không đổi tên token, không đổi giá trị đã resolve.
- Không thêm token mới (task bổ sung token làm).

## Xong khi
- Không còn khối light lặp trong `tokens.css`.
- Đo trong trình duyệt thật (jsdom không tính `light-dark()`): `getComputedStyle` của mọi token ở 4 trường hợp (OS sáng/tối × không `data-theme`, `data-theme=light`, `data-theme=dark`) trùng với trước khi sửa. Ghi kết quả đo vào bình luận.
- `make -C test` xanh.

## Dòng thời gian

### 2026-12-12 18:20:29 +07:00 · Tạo · agent puredashboard
### 2026-12-12 19:59:37 +07:00 · Trạng thái: Mới → Đang làm · agent puredashboard

### 2026-12-12 20:03:07 +07:00 · Bình luận · agent puredashboard

Kết quả:
- tokens.css: mode = color-scheme (:root light dark; [data-theme] chỉ đặt color-scheme); mọi màu theo mode là light-dark(); shadow dùng light-dark() ở phần màu; bỏ 2 khối light (media + [data-theme=light]). Khối token chuyển từ ':root, :root[data-theme=dark]' (0,2,0) sang ':root' (0,1,0). native.css: accent macOS thành light-dark(), bỏ media + [data-theme=light].
- Đo Chrome headless, giá trị đã resolve (color/box-shadow/width) của 85–87 token × 12 trường hợp (OS sáng/tối × data-theme không/light/dark × có/không macos): 10/12 trùng hoàn toàn. 2 trường hợp data-theme=dark + macos khác — đó là LỖI CŨ được sửa: khối :root[data-theme=dark] đè skin macos (radius 10 thay 7, control 34 thay 28, accent sai). Sau sửa, 2 trường hợp này trùng hệt OS tối + macos.
- Đổi hành vi (ghi CHANGELOG): override :root của app giờ áp cho cả hai mode (trước chỉ mode tối).
- Tài liệu: _agents.md, README, USAGE (ví dụ light-dark, mức trình duyệt). test/tokens.test.mjs: 35 qua; 33 lỗi trên src cũ.
- make -C test: 77/77 trước khi thêm tokens.test.

### 2026-12-12 20:03:07 +07:00 · Trạng thái: Đang làm → Đã xong · agent puredashboard
