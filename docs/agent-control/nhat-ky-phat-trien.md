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


## 21/12/2026, 12:28 GMT+7 — Điều tra và sửa CI PR #50

- Vai trò logic thực sự tham gia trong phiên: A01 Điều phối, A07 Frontend, A19 Kiểm thử, A21 CI/CD, A22 Review, A24 Tài liệu. Đây là các vai trò logic do một phiên điều phối, không phải 24 tiến trình độc lập.
- Repository: `infiniti-money/Web-tuyen-dung`; nhánh: `dev/notification-lifecycle-20261213`; PR: [#50](https://github.com/infiniti-money/Web-tuyen-dung/pull/50).
- SHA trước lượt sửa CI: `48ce5170ba7c4c1f878dcd608db28b0d757ccedf`. Commit sửa điểm neo trích hàm: `45608246ec012f28e84cd7d9230657a41f38d0f6`. CI trên SHA này tiếp tục phát hiện lỗi thứ hai. Commit sửa bộ hẹn giờ giả: `0e0e622c29d6cf0f892ce14e32f6fd11b279aa2b`.
- Tệp thay đổi: `tests/smoke.test.mjs`. Sửa điểm kết thúc trích hàm `note()` để tìm newline thật trước `function fail()`; sau đó sửa fake `clearTimeout` chỉ ghi nhận ID khi timer đã được tạo, không ghi `undefined` ở lần gọi đầu.
- Nguyên nhân CI: lần chạy đầu kiểm thử 57 lỗi tại `tests/smoke.test.mjs:564` do tìm chuỗi literal `\\nfunction fail(` thay vì newline; lần chạy kế tiếp 56/57 đạt, ca mới lỗi vì bộ giả lập ghi nhận `clearTimeout(undefined)` trước khi timer đầu tiên được tạo. Đây là lỗi kiểm thử, chưa có bằng chứng lỗi logic ứng dụng.
- Workflow đầu tiên trên SHA `48ce517...`: Validate website và Pages validation thất bại; Agent config, PostgreSQL staging và Browser QA thành công. Trên SHA `456082...`, Pages validation tiếp tục thất bại do lỗi fake timer; các workflow khác còn chạy tại thời điểm ghi. Không rerun hàng loạt.
- Quyết định: sửa kiểm thử, không nới assertion, không thay đổi logic ứng dụng, không thay dữ liệu, secrets, RLS, migration hoặc cấu hình production. Không gửi thông báo thật.
- Kiểm thử/CI: hai nguyên nhân đã được xác định từ log GitHub Actions. SHA mới `0e0e622...` đang chờ CI; chưa tuyên bố đạt và chưa chạy test cục bộ trong môi trường này.
- Trạng thái: PR vẫn Draft, chưa merge, chưa phát hành; main và production không thay đổi. Rollback: revert commit `4560824` và `0e0e622` trên nhánh PR; các commit chỉ thay đổi kiểm thử.
- Việc tiếp theo: xác nhận toàn bộ workflow trên SHA mới; nếu đạt, tiếp tục P0/P3 ở PR #51 và P0 toàn vẹn CV ở PR #46, rà base/required checks trước khi đề xuất tích hợp.
