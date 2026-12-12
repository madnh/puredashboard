---
title: "Chuyển tokens.css sang light-dark(): mỗi token theo mode khai báo một lần"
status: new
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
