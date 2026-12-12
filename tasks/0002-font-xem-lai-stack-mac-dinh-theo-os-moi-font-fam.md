---
title: "Font: xem lại stack mặc định theo OS; mọi font-family đi qua biến (GH #15)"
status: done
tags: [fonts, github]
created: "2026-12-12 12:56:29 +07:00"
---

Nhập từ GitHub issue #15 (madnh/puredashboard).

## Phạm vi
1. Quyết định stack font mặc định có đổi không — đo font tính toán / render thật theo OS × trình duyệt (macOS, Windows, Linux; Chrome, Edge, Firefox, Safari), không suy luận.
2. Mọi `font-family` trong `src/` đi qua biến (`--sans` / `--mono`, một biến mono có tài liệu thay cho `--mono`, `--pd-mono`, `--font-mono`).
3. Tài liệu biến font trong `docs/USAGE.md`: tên, mặc định, cách override từ app nhúng.
4. Quyết định số phận `9a37433` / `v0.5.1` (lưu ý: v0.5.1 đã lên main và v0.6.0 đã phát hành sau nó).

## Không làm
- Không bundle / tải font nào.

## Xong khi
- `grep font-family src/` không còn stack cứng ngoài giá trị mặc định của biến.
- USAGE.md có mục biến font.
- Có số đo theo OS/trình duyệt, hoặc ghi rõ phần chưa đo.

## Dòng thời gian

### 2026-12-12 12:56:29 +07:00 · Tạo · agent puredashboard
### 2026-12-12 12:58:18 +07:00 · Trạng thái: Mới → Đang làm · agent puredashboard

### 2026-12-12 13:09:35 +07:00 · Bình luận · agent puredashboard

Kết quả:
- Đo (không suy luận): Linux = container Playwright v1.57 (Chromium 143 CDP getPlatformFontsForNode; Firefox 144 / WebKit 26 so độ rộng glyph với từng font cài sẵn). Stack v0.5.1 → WenQuanYi Zen Hei (sans) / WenQuanYi Zen Hei Mono (mono) ở cả 3 engine, vì system-ui / monospace theo fontconfig. Stack v0.5.0 và stack mới → Liberation Sans / Liberation Mono. macOS Chrome 159: mọi stack đều SF Pro / SF Mono. Windows và Safari: CHƯA đo.
- Quyết định: đổi mặc định — --sans = -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, "Liberation Sans", system-ui, sans-serif; --mono = stack v0.5.0 (ui-monospace, SFMono-Regular, "SF Mono", Menlo, Consolas, "Liberation Mono", monospace).
- Biến: json-view bỏ --font-mono, dùng --pd-mono ← --mono như md/color. Mọi font-family trong src/ đi qua --sans / --mono.
- Tài liệu: docs/USAGE.md mục "Fonts" (bảng biến, mặc định, cách override, số đo). CHANGELOG [Unreleased].
- Mục 4: v0.5.1 đã phát hành trên GitHub (release 2026-12-12) và v0.6.0 xây trên nó, nên không thể bỏ; thay đổi này thay thế stack của nó ở bản sau.
- Kiểm: make -C test rc=0, 76/76 suite '0 failed'. Chưa commit (chờ người dùng).

### 2026-12-12 17:54:18 +07:00 · Trạng thái: Đang làm → Đã xong · agent puredashboard

025c993, phát hành v0.7.0
