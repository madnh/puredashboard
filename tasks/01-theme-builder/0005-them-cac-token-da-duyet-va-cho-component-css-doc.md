---
title: "Thêm các token đã duyệt và cho component CSS đọc chúng"
status: done
deps: [3, 4]
tags: [theme, tokens]
created: "2026-12-12 18:20:29 +07:00"
---

Thêm các token đã được duyệt ở task audit và cho component CSS đọc chúng.

## Phạm vi
1. Thêm token vào `src/theme/tokens.css` (dạng `light-dark()` nếu theo mode), mặc định = giá trị đang hard-code.
2. Sửa component CSS theo chuỗi `--pd-x ← --app-token ← giá trị cũ` để component vẫn chạy khi không có theme.
3. Ghi chú từng token mới trong comment của `tokens.css` (ý nghĩa, ai đọc).

## Không làm
- Không đổi giao diện mặc định: không có theme hoặc chỉ có `tokens.css` thì trang phải trông y như trước.
- Không thêm token chưa được duyệt.

## Xong khi
- So ảnh chụp trước/sau của `test/showcase.html` và `test/dashboard.html` (sáng + tối) không có khác biệt.
- `make -C test` xanh.

## Dòng thời gian

### 2026-12-12 18:20:29 +07:00 · Tạo · agent puredashboard
### 2026-12-12 20:03:52 +07:00 · Trạng thái: Mới → Đang làm · agent puredashboard

### 2026-12-12 20:33:54 +07:00 · Bình luận · agent puredashboard

Kết quả: 22 knob tuỳ chọn KHÔNG khai báo trong tokens.css (alias khai báo ở :root bị resolve ở root → vùng con override --border/--radius-sm sẽ không tới control); mỗi chỗ dùng là var(--knob, <giá trị cũ>). Ngoại lệ: --danger/success/warning-ink khai báo (màu cố định, sửa tương phản — xem #7). Danh sách knob ghi trong comment tokens.css. Kiểm: chụp 120 ảnh gallery (mọi component × sáng/tối) + 18 ảnh showcase/dashboard trước/sau, profile Chrome mới mỗi lượt; mọi khác biệt đã xác minh từng vùng: góc bo ô nhập 10→8 (B), shadow dialog/toast (C), ink trên nền trạng thái (#7), còn lại là ảnh vốn dao động (spinner/skeleton). test/tokens.test.mjs: knob không khai báo + luôn có fallback + được dùng. make -C test 79/79.

### 2026-12-12 20:33:54 +07:00 · Trạng thái: Đang làm → Đã xong · agent puredashboard
