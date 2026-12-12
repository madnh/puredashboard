---
title: "Thêm các token đã duyệt và cho component CSS đọc chúng"
status: new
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
