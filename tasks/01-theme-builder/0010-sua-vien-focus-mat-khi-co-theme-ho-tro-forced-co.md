---
title: "Sửa viền focus mất khi có theme; hỗ trợ forced-colors"
status: done
tags: [a11y, bug]
created: "2026-12-12 19:49:09 +07:00"
---

Hai lỗi a11y tìm thấy khi audit (#3).

1. **Mất viền focus khi có theme.** menu.css:56, menubar.css:44, toggle.css:45 viết `outline: var(--focus-ring, …)`. `--focus-ring` là giá trị box-shadow → outline không hợp lệ lúc tính → `outline-style: none`. Đo bằng Chrome headless với tokens.css: `outline-style=none`; không có tokens.css thì `solid`. Menubar và toggle không còn dấu hiệu focus nào (vi phạm WCAG 2.4.7); menu còn nền khi hover/focus.
2. **Không hỗ trợ forced-colors.** Cả `src/` không có `@media (forced-colors: active)`. Ring focus bằng box-shadow bị bỏ ở chế độ High Contrast của Windows → mất viền focus ở mọi control.

## Phạm vi
1. Thêm `--focus-color` (mặc định = màu đang trộn trong `--focus-ring`); `--focus-ring: 0 0 0 var(--ring-width) var(--focus-color)`.
2. Chỗ cần viền vào trong (menu item, menubar trigger nằm trong panel cắt tràn): `outline: var(--ring-width) solid var(--focus-color)`. Chỗ còn lại: `box-shadow: var(--focus-ring)`.
3. Mọi quy tắc focus đang `outline: none` + box-shadow → đổi thành `outline: var(--ring-width) solid transparent` + box-shadow: bình thường vô hình, ở forced-colors trình duyệt tô màu hệ thống. upload.css:27 cũng theo token.
4. Test: focus-visible của menu, menubar, toggle có chỉ báo khi có và không có tokens.css (đo trong trình duyệt thật — jsdom không tính var()).

## Không làm
- Không đổi hình dạng ring mặc định.

## Xong khi
- Đo trong Chrome: menu / menubar / toggle có outline hợp lệ khi có tokens.css; mọi control có outline (dù trong suốt) lúc focus.
- Thử bằng Chrome DevTools "Emulate forced-colors": thấy viền focus.
- `make -C test` xanh. Có thể phát hành riêng như bản vá.

## Dòng thời gian

### 2026-12-12 19:49:09 +07:00 · Tạo · agent puredashboard
### 2026-12-12 19:53:04 +07:00 · Trạng thái: Mới → Đang làm · agent puredashboard

### 2026-12-12 19:58:42 +07:00 · Bình luận · agent puredashboard

Kết quả:
- 39 quy tắc ring box-shadow trong 33 file thêm outline trong suốt (bỏ outline: none thừa cùng quy tắc). menu/menubar: outline lõm màu --focus-color; toggle: ring box-shadow; upload: theo --focus-color/--ring-width.
- Token: --focus-color; --focus-ring = 0 0 0 var(--ring-width) var(--focus-color) (giá trị giữ nguyên). native.css đặt --ring-width 3.5px + --focus-color thay vì ghi đè --focus-ring.
- Đo Chrome headless (component thật, 4 trường hợp có/không tokens.css × thường/--force-high-contrast): mọi control có outline solid lúc focus; có theme thì menubar/toggle/menu trước đây none, nay solid; forced-colors bỏ shadow nhưng outline hiện màu hệ thống.
- test/focus-ring.test.mjs (tĩnh): qua trên code mới, 44 lỗi trên src của HEAD cũ.
- make -C test: 77/77 suite.

### 2026-12-12 19:58:42 +07:00 · Trạng thái: Đang làm → Đã xong · agent puredashboard
