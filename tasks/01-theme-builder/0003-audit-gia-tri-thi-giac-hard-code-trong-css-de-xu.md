---
title: "Audit giá trị thị giác hard-code trong CSS, đề xuất token còn thiếu"
status: new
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
