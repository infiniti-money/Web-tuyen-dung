# Nhật ký phát triển — Hưng Yên Jobs

## 21/12/2026, 12:00 GMT+7 — Bổ sung kiểm thử vòng đời thông báo

- Vai trò logic tham gia: A01 Điều phối, A02 Roadmap, A07 Frontend, A19 Kiểm thử, A21 CI/CD, A22 Review, A24 Tài liệu. Đây là phân công vai trò logic, không phải các tiến trình AI độc lập.
- Mục tiêu: gia cố PR #50 bằng kiểm thử thực thi hàm thông báo, đặc biệt khi thông báo mới thay thế bộ hẹn giờ cũ và khi vùng thông báo không tồn tại.
- Repository: `infiniti-money/Web-tuyen-dung`; nhánh: `dev/notification-lifecycle-20261213`; PR: [#50](https://github.com/infiniti-money/Web-tuyen-dung/pull/50).
- SHA trước lượt: `79d6887756e8472d4804693f84c00f1dbee5bccd`.
- Commit kiểm thử: `1b2a8dbe9222c0d135bb483e1a844d6b142e12db` — cập nhật `tests/smoke.test.mjs`.
- Commit roadmap: `2926dc2a5ebb9ecefacc33a45f1e8fe0f4a16207` — cập nhật `docs/agent-control/roadmap.md`.
- Thay đổi kiểm thử: tạo bộ hẹn giờ giả; xác nhận lần gọi thứ hai hủy timer đầu, nội dung mới được hiển thị, timer mới ẩn thông báo và không tạo timer khi thiếu phần tử `#alert`.
- Quyết định kỹ thuật: giữ nguyên logic ứng dụng đã có trong PR #50; chỉ bổ sung kiểm thử hồi quy và tài liệu. Không thay backend, migration, secrets, cấu hình production, dữ liệu người dùng hoặc dịch vụ trả phí.
- Kiểm thử: đã thêm bài kiểm thử vào smoke suite; chưa chạy Node cục bộ trong lượt này. CI đúng SHA mới chưa được xác minh.
- Trạng thái tích hợp: chưa merge, chưa phát hành; nhánh main không thay đổi. Không kích hoạt triển khai production.
- Rủi ro/giới hạn: CI có thể phát hiện sai khác môi trường Node hoặc giả lập timer; cần đọc log nếu thất bại. Chưa kiểm thử bằng trình duyệt thật.
- Rollback: revert commit kiểm thử và commit roadmap trên nhánh PR; không cần migration hoặc thao tác dữ liệu.
- Việc tiếp theo: chờ CI đúng head SHA, xác nhận bài smoke mới chạy; nếu đạt, tiếp tục rà soát PR #50 và các PR P0/P1 độc lập.
