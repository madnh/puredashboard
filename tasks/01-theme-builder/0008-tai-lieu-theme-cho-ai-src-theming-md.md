---
title: "Tài liệu theme cho AI: src/_theming.md"
status: done
deps: [7]
tags: [theme, docs]
created: "2026-12-12 18:20:29 +07:00"
---

Viết tài liệu để AI dùng thư viện tự tạo theme theo yêu cầu của người dùng.

## Phạm vi
1. `src/_theming.md` (đi cùng `src/`, tên bắt đầu `_` nên không vào go:embed):
   - Hợp đồng token: nghĩa, theo mode hay không, token nào suy ra từ token nào.
   - Ràng buộc bắt buộc: các cặp tương phản; viết theme bằng `light-dark()`, scope `[data-skin]` hay `:root`.
   - Dịch phong cách → token: mỗi phong cách đổi những trục nào (màu, bo góc, mật độ, border, shadow, chữ, bề mặt).
   - Trỏ tới 6 preset làm ví dụ mẫu.
2. `src/_agents.md`: một dòng trỏ sang `_theming.md`.
3. `docs/USAGE.md`: mục preset (cách bật `data-skin`).

## Không làm
- Không chép lại toàn bộ `tokens.css` — trỏ vào nó.

## Xong khi
- Một agent mới, chỉ đọc `_agents.md` + `_theming.md`, viết được theme theo một câu như "kiểu Linear, accent tím" mà qua test tương phản và không cần selector component (thử thật, ghi kết quả vào bình luận).

## Dòng thời gian

### 2026-12-12 18:20:29 +07:00 · Tạo · agent puredashboard

### 2026-12-12 20:33:54 +07:00 · Bình luận · agent puredashboard

Kết quả: src/_theming.md (luật, scope, bảng token, knob, dịch phong cách → token, preset mẫu, checklist); trỏ từ _agents.md, USAGE, README. Thử thật: một subagent mới chỉ đọc _agents.md + _theming.md + tokens.css, viết theme 'kiểu Linear, accent tím' → qua presets.test (chỉ token, 1 khối, mọi cặp tương phản) và render đúng trên dashboard. Agent đó phát hiện: theme đặt --duration-* đè reduced-motion → sửa (:root:root), đo Chrome --force-prefers-reduced-motion: 0s.

### 2026-12-12 20:33:54 +07:00 · Trạng thái: Mới → Đã xong · agent puredashboard
