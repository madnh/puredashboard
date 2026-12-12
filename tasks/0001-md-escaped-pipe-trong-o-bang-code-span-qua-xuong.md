---
title: "md: escaped pipe trong ô bảng; code span qua xuống dòng (GH #16)"
status: done
tags: [md, github]
created: "2026-12-12 12:56:29 +07:00"
---

Nhập từ GitHub issue #16 (madnh/puredashboard).

## Phạm vi
- `splitRow` (`src/md.js`): chỉ tách ở `|` không bị escape; đổi `\|` thành `|` trong ô trước khi parse inline (kể cả trong code span) — GFM example 200.
- Parse inline của đoạn văn: khớp code span qua nhiều dòng của đoạn (xuống dòng trong code span thành dấu cách) trước khi tách soft line break.
- Test trong `test/md.test.mjs` cho cả hai trường hợp.

## Không làm
- Không đổi phần khác của parser, không đổi lớp render textContent-only.

## Xong khi
- `parseMarkdown("| a | b |\n|---|---|\n| `x\\|y` | z |\n")` cho 2 ô, ô đầu là code `x|y`.
- `parseMarkdown("see `foo,\nbar` end")` cho text "see ", code "foo, bar", text " end".
- `make -C test` xanh.

## Dòng thời gian

### 2026-12-12 12:56:29 +07:00 · Tạo · agent puredashboard
### 2026-12-12 12:56:33 +07:00 · Trạng thái: Mới → Đang làm · agent puredashboard

### 2026-12-12 12:58:15 +07:00 · Bình luận · agent puredashboard

Kết quả: sửa src/md.js — splitRow tách theo | không escape, \| → | (cả trong code span; \| cuối dòng là nội dung, không phải ống đóng hàng); parseInlineLines khớp code span nhiều dòng trên văn bản đã nối, xuống dòng → dấu cách, phần còn lại parse từng dòng như cũ. Thêm 7 assert ở test/md.test.mjs (2 ví dụ của issue + văn bản thường, \| cuối hàng, render DOM, span một dòng lẫn nhiều dòng, backtick không đóng). Đo: md.test.mjs 70 passed 0 failed; make -C test rc=0, 76 suite đều '0 failed'. CHANGELOG [Unreleased] có mục Fixed. Chưa commit (chờ người dùng).

### 2026-12-12 17:54:18 +07:00 · Trạng thái: Đang làm → Đã xong · agent puredashboard

09fd53f, phát hành v0.7.0
