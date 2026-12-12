---
title: "Thư mục preset theme; chuyển native.css thành preset macos"
status: done
deps: [5]
tags: [theme, preset]
created: "2026-12-12 18:20:29 +07:00"
---

Dựng chỗ chứa preset và chuyển skin macOS sang đó làm preset đầu tiên.

## Phạm vi
1. `src/theme/presets/<tên>.css`, mỗi file scope dưới `[data-skin="<tên>"]`, chỉ ghi đè token (không selector component), tự lo cả sáng lẫn tối qua `light-dark()`.
2. `presets/macos.css` thay cho `native.css`. Phần không phải token (vibrancy, scrollbar mảnh) thì hoặc đã có token sau task bổ sung, hoặc ghi rõ lý do còn lại.
3. Giữ `native.css` chạy được cho người đang dùng (import lại hoặc ghi deprecated trong CHANGELOG) — chọn và ghi lý do.
4. Cập nhật `docs/DESKTOP.md`, `src/_agents.md` chỗ nhắc `native.css`.

## Không làm
- Chưa viết các preset khác.

## Xong khi
- `<html data-skin="macos">` + `presets/macos.css` trông như `native.css` cũ (so ảnh trong trình duyệt, sáng + tối).
- `make -C test` xanh.

## Dòng thời gian

### 2026-12-12 18:20:29 +07:00 · Tạo · agent puredashboard

### 2026-12-12 20:33:54 +07:00 · Bình luận · agent puredashboard

Kết quả: src/theme/presets/macos.css chỉ token (+ scrollbar trang, ghi lý do). native.css giữ tên cũ, chỉ @import preset (đã kiểm: desktop.html qua native.css render như preset). So ảnh desktop.html cũ/mới sáng+tối: giống; khác 2 điểm có chủ ý: hết lớp vibrancy thừa sau nav, mọi dòng nav bo 6px. Docs: DESKTOP.md, README, _agents.md, test/desktop.html.

### 2026-12-12 20:33:54 +07:00 · Trạng thái: Mới → Đã xong · agent puredashboard
