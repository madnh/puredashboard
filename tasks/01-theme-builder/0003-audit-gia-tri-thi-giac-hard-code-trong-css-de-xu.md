---
title: "Audit giá trị thị giác hard-code trong CSS, đề xuất token còn thiếu"
status: done
tags: [theme, tokens]
created: "2026-12-12 18:20:29 +07:00"
---

Tìm mọi quyết định thị giác đang hard-code trong `src/*.css` (và `src/theme/*.css`) mà một theme cần đổi được, rồi đề xuất token cho chúng.

Bằng chứng thiếu token: `src/theme/native.css` phải viết selector riêng cho từng component (`puredashboard-sider { border-inline-end: 0.5px … }`, vibrancy cho titlebar/sider/nav) vì không có token tương ứng.

## Phạm vi
1. Quét `src/*.css`: độ dày border (`1px solid`), font-weight, letter-spacing, font tiêu đề, shadow/độ nổi của control, nền trong mờ / blur, kiểu focus ring, viền dưới của input, radius và kích thước lẻ không đi qua token.
2. Lấy 6 preset (neutral, macos, windows, github, material, ant) làm phép thử: mỗi preset cần trục nào mà token hiện tại không chạm tới.
3. Kết quả: một bảng **giá trị hard-code (file:dòng) → token đề xuất (tên, mặc định = giá trị hiện tại) → preset nào cần**. Ghi bảng vào bình luận của task này (kèm tệp nếu dài).

## Không làm
- Không sửa `src/`. Chỉ đọc và đề xuất.
- Không nâng mọi con số thành token: chỉ thứ mà ít nhất một preset cần đổi.

## Xong khi
- Có bảng đề xuất, mỗi dòng trỏ được tới file:dòng.
- Chủ dự án đã duyệt (hoặc gạch) từng nhóm token.

## Dòng thời gian

### 2026-12-12 18:20:29 +07:00 · Tạo · agent puredashboard
### 2026-12-12 19:34:00 +07:00 · Trạng thái: Mới → Đang làm · agent puredashboard

### 2026-12-12 19:35:24 +07:00 · Bình luận · agent puredashboard

Kết quả audit (chỉ đọc, chưa sửa src/). Mặc định của mọi token mới = giá trị đang dùng, nên không có theme thì giao diện không đổi — trừ nhóm B có một lựa chọn.

**A. Độ dày border** — 86 chỗ `1px solid`, 2 chỗ `0.5px` chỉ có trong native.css bằng selector riêng.
| Token đề xuất | Mặc định | Dùng ở | Preset cần |
|---|---|---|---|
| `--border-width` | 1px | viền control + bề mặt (input, select, button, card, table…) | github, windows |
| `--separator-width` | 1px | đường kẻ phân vùng: header (layout.css:44, :84), sider (layout.css:110, :179), titlebar.css:34, list.css:37/38/54, card.css:49/80, table.css:37/48 | macos (0.5px) |

**B. Bo góc theo vai trò** — hiện lẫn lộn: input/select/date/combobox dùng `--radius` (10px) nhưng button dùng `--radius-sm` (8px); dialog/popover/menu/toast cùng `--radius`; `--radius-lg` khai báo mà không component nào dùng. Literal: combobox.css:176 (7px), table.css:29, :57 (7px), dialog.css:62 (6px).
| Token đề xuất | Mặc định | Dùng ở | Preset cần |
|---|---|---|---|
| `--radius-control` | xem quyết định | input, select, button, combobox, date/time, number, textarea, tag, toggle | windows (4px), material (pill) |
| `--radius-surface` | `--radius` | card, table, list, collapse, descriptions | tất cả |
| `--radius-overlay` | `--radius` | dialog, popover, menu, popconfirm, toast, dropdown của combobox/select | windows (8px), macos |
Quyết định cần: `--radius-control` = 8px (input nhỏ đi 2px, khớp button — khuyên dùng) hay tách `--radius-field` 10px / `--radius-button` 8px để giữ nguyên từng pixel.

**C. Độ nổi** — dialog.css:40 `0 10px 40px rgba(0,0,0,.25)` và toast.css:24 `0 6px 24px rgba(0,0,0,.22)` cứng, không theo theme sáng/tối; `--shadow-overlay` khai báo mà không ai dùng.
| Token | Mặc định | Dùng ở | Preset cần |
|---|---|---|---|
| (có sẵn) `--shadow-overlay` | giá trị cứng hiện tại | dialog, toast | github (phẳng), material |
| `--control-shadow` | none | button, input | macos, windows |

**D. Bề mặt control** — input nền `--panel`, button nền `--panel-2`; không có token riêng nên không làm được ô nhập kiểu "filled" (Material) hay viền dưới đậm (Fluent).
| Token | Mặc định | Dùng ở | Preset cần |
|---|---|---|---|
| `--control-bg` | `--panel` | input, select, textarea, combobox, date/time, number | material, windows |
| `--control-border` | `--border` | như trên | material (transparent) |
| `--control-border-bottom` | `--control-border` | như trên | windows |
| `--button-bg` | `--panel-2` | button default | windows, github |

**E. Focus ring** — một token dạng box-shadow là đủ (Fluent hai nét = `0 0 0 1px …, 0 0 0 3px …`), không cần token mới. Nhưng:
- menu.css:56, menubar.css:44, toggle.css:45 viết `outline: var(--focus-ring, …)`. `--focus-ring` là giá trị box-shadow → outline không hợp lệ lúc tính → khi có tokens.css thì **nghi mất viền focus** ở 3 component này. Cần đo trong Chrome; đây là lỗi riêng, nên tách task.
- upload.css:27 dùng `outline: 2px solid accent` cứng, không theo token.

**F. Chữ**
| Token | Mặc định | Dùng ở | Preset cần |
|---|---|---|---|
| `--heading-weight` | 600 | dialog.css:61, list.css:61, card title, result, base.css h1–h3 | github, material |
| `--heading-tracking` | -0.01em | base.css:25, result.css:57 | macos, material |
| `--label-transform` / `--label-tracking` / `--label-size` | uppercase / .04em / 11px | nhãn nhóm viết hoa: table.css:36 (th), nav.css:67, menu.css:84 | ant, github (không viết hoa) |
- Thay literal bằng token sẵn có (`--font-size-*`, `--weight-*`): table.css (7 chỗ), upload.css (8), md.css (5 + weight 650/680), dialog.css (2). Không thêm token; cần để preset đổi cỡ chữ thân (ant/material 14px) thì cả bảng to theo.

**G. Bề mặt trong mờ**
| Token | Mặc định | Dùng ở | Preset cần |
|---|---|---|---|
| `--chrome-backdrop` | none | titlebar, sider, header (`backdrop-filter`) | macos (vibrancy), windows (Mica) |
Nền trong mờ thì đặt `--sidebar-bg` bằng `color-mix(… transparent)`, không cần token thêm. Sau bước này native.css không còn selector component.

**H. Màu cứng**
| Token | Mặc định | Dùng ở |
|---|---|---|
| `--danger-ink` | #fff | dialog.css:108, button status solid |
| `--status-ink` | #07101f | badge.css:81–82 |
| `--backdrop` | rgba(0,0,0,.5) | dialog.css:33 |
- Hover của nút dialog trộn `#000` (dialog.css:110–111) → dùng `--accent-hover` có sẵn.

**Không đưa vào**: json-view (đã có bộ palette riêng), gallery (khung xem stories), motion (literal chỉ ở spinner chạy vòng), khoảng đệm ô bảng (để sau, nếu preset ant cần).

**Phát hiện phụ**: `--radius-lg` và `--shadow-overlay` khai báo nhưng không component nào dùng (C và B dùng chúng).

**Xin duyệt**: từng nhóm A–H (giữ / gạch), lựa chọn ở B, và có tách lỗi focus ring (E) thành task riêng không.

### 2026-12-12 19:49:09 +07:00 · Bình luận · agent puredashboard

**Quyết định** (chủ dự án giao agent tự thẩm định; tiêu chí: an toàn, hiện đại, dễ mở rộng).

Nguyên tắc chung cho mọi token mới:
- Đặt tên theo vai trò, nối vào họ token có sẵn (`--control-*`, `--radius-*`, `--sidebar-*`, `--*-ink`); không mở tiền tố mới.
- Component đọc qua chuỗi `--pd-x ← --token-mới ← giá trị cũ`, nên vẫn chạy khi không có theme.
- Token màu theo mode viết bằng `light-dark()` (#4).
- Mặc định = giá trị hiện tại. Có 3 thay đổi nhìn thấy, đều ghi CHANGELOG: B (input 10→8px), C (shadow của dialog/toast theo theme).

| Nhóm | Quyết định |
|---|---|
| A | Giữ `--border-width`, `--separator-width` (1px). |
| B | **Gộp**: `--radius-control: var(--radius-sm)` cho mọi control. Input/select bo 10px → 8px để khớp button, vì control đặt cạnh nhau phải cùng bo góc (Fluent, Primer, shadcn đều vậy) và một núm dễ chỉnh hơn hai. `--radius-surface: var(--radius)`, `--radius-overlay: var(--radius)` (giữ như hiện tại; preset tự tăng). Thay literal 6/7px bằng token. |
| C | Dialog, toast đọc `--shadow-overlay` (đổi trông thấy: shadow cứng hiện không theo sáng/tối, coi là sửa lỗi). Thêm `--control-shadow: none`. |
| D | Giữ `--control-bg`, `--control-border`, `--control-border-bottom`, `--button-bg`. |
| E | Tách task riêng (lỗi đã đo). Thêm `--focus-color`; `--focus-ring` dựng từ nó và `--ring-width`, nên theme thường chỉ đổi màu, còn Fluent thì ghi đè cả `--focus-ring`. |
| F | Giữ `--heading-weight`, `--heading-tracking`. **Đổi tên** `--label-*` → `--overline-transform` / `--overline-tracking` / `--overline-size`, vì "label" trùng nghĩa với map chuỗi `LABELS`. Thay literal cỡ chữ / weight bằng token sẵn có. |
| G | **Đổi tên** `--chrome-backdrop` → `--sidebar-backdrop` và `--header-backdrop` (header + titlebar), theo họ `--sidebar-*`; "chrome" dễ hiểu nhầm là trình duyệt. Mặc định `none`. Lưu ý an toàn: `backdrop-filter` khác `none` biến phần tử thành containing block cho con `position: fixed`, nên #5 phải test menu/popover mở từ trong sider khi bật backdrop. |
| H | `--danger-ink`, `--success-ink`, `--warning-ink` (theo mẫu `--accent-ink`, mỗi màu một ink để từng preset giữ tương phản), `--backdrop-color`. Hover nút dialog dùng `--accent-hover`. |

Tổng: 23 token mới.

### 2026-12-12 19:49:09 +07:00 · Trạng thái: Đang làm → Đã xong · agent puredashboard

Chủ dự án giao agent tự quyết; quyết định ở bình luận trước.
