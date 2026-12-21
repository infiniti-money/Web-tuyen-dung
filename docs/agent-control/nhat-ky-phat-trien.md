# Nhật ký phát triển — Web tuyển dụng

## 21/12/2026 18:04 GMT+7 — P0: kiểm thử hồi quy đồng bộ tài khoản

- Vai trò logic thực sự tham gia trong lượt: A01 điều phối; A02 kiến trúc; A07 giao diện tài khoản; A12 luồng phiên; A19 kiểm thử; A21 CI; A22 GitHub; A24 bàn giao. Đây là phân vai công việc trong một lượt, không phải 24 tiến trình độc lập.
- Mục tiêu: tiếp tục PR #51, kiểm thử kết quả truy vấn đồng bộ yêu thích khi tài khoản thay đổi trong lúc truy vấn bất đồng bộ đang chờ; bảo đảm đăng xuất xóa dữ liệu ghim khỏi giao diện.
- Main trước/sau: `2072ce5fc0a9fed815c2d3a711a1176e665cd936`, không thay đổi. Đã đọc `AGENTS.md` (blob `378da4129d4ca18d23092f4d297b9ceb90b50373`) và roadmap main (blob `8fd2ec586825d733ccce4979775273fc6a159dca`).
- Nhánh: `dev/account-sync-20261213`. Commit mã kiểm thử ban đầu: `cfa49dab00b2561408b453ac5731dbcc02807382`.
- PR: #51 — P0 bảo vệ đồng bộ tài khoản bất đồng bộ; vẫn Draft, chưa merge.
- Tệp mới ban đầu: `tests/account-sync-race.test.mjs`. Hai ca kiểm thử dùng hàm `syncSavedAccount()` trích trực tiếp từ `src/app.js`.
- CI ban đầu: SHA `b7b8a24239b0c28e2f1d7e336a89c96e2fdd4f6d` có 5 workflow pull_request hoàn tất success: Validate website, Browser QA, PostgreSQL staging, Agent configuration và Pages validation. Tuy nhiên workflow Validate lúc đó chưa gọi file test hồi quy mới; vì vậy 5/5 không chứng minh các ca mới đã chạy.
- Lỗi/chặn: không có lỗi ghi GitHub; lượt này không có sandbox dự án để chạy Node/Playwright cục bộ.
- Quyết định: mở rộng kiểm thử hồi quy riêng, thêm lệnh chạy rõ ràng vào workflow chính; không sửa RLS/RPC, không ghi production.
- Rollback: revert các commit của lượt trên nhánh PR #51; không cần migration.

## 21/12/2026 19:00 GMT+7 — P0: đưa kiểm thử race vào CI

- Vai trò logic thực sự tham gia: A01 điều phối; A03 kiến trúc; A07 frontend; A12 luồng phiên; A19 kiểm thử; A21 CI; A22 GitHub; A24 tài liệu. Không có 24 tiến trình độc lập.
- Mục tiêu: sửa độ phủ kiểm thử PR #51 sau khi phát hiện test hồi quy tồn tại nhưng workflow chính chưa thực thi test đó.
- SHA main trước/sau: `2072ce5fc0a9fed815c2d3a711a1176e665cd936`, không thay đổi.
- Nhánh: `dev/account-sync-20261213`; head trước lượt: `b7b8a24239b0c28e2f1d7e336a89c96e2fdd4f6d`.
- PR: [#51](https://github.com/infiniti-money/Web-tuyen-dung/pull/51), vẫn mở Draft.
- Tệp thay đổi:
  - `tests/account-sync-race.test.mjs`: làm rõ harness `new Function` và thêm ca đăng xuất khi truy vấn còn chờ; hiện có ba ca: chuyển A→B, đăng xuất trong lúc chờ, và phiên đã đăng xuất.
  - `.github/workflows/validate.yml`: thêm `node --test tests/account-sync-race.test.mjs` vào workflow Validate recruitment website.
  - `docs/agent-control/nhat-ky-phat-trien.md`: ghi nối tiếp lịch sử lượt này.
  - `docs/agent-control/roadmap.md`: cập nhật gate P0 và bằng chứng CI.
- Commit mã/test: `9a18c55f38d35dee196ac956017428d0cec0eab6`.
- Commit workflow: `b22b3eec0b4746a1ac0dac099c73662138538bd8`.
- Kiểm thử: chưa chạy cục bộ vì không có sandbox dự án. Workflow mới sẽ chạy test trên SHA mới; chưa có kết quả CI tại thời điểm ghi. Không tuyên bố PASS.
- Lỗi/nguyên nhân phát hiện: test ban đầu không nằm trong danh sách lệnh của `.github/workflows/validate.yml`; vì vậy CI thành công trước đó không bao phủ test mới. Ca logout ban đầu chỉ khởi tạo null, không mô phỏng logout trong lúc request pending.
- Quyết định: thêm ca race logout thực sự và nối test vào workflow; giữ dữ liệu giả lập, không gọi mạng.
- Rủi ro/chưa kiểm thử: chưa mô phỏng chuỗi truy vấn bookmark có upsert; chưa kiểm tra browser thực, role employer/admin, lỗi mạng hoặc RPC đã gửi.
- Rollback: revert hai commit mã/test và workflow trên nhánh PR #51; không cần migration hoặc thay đổi dữ liệu.
- Việc tiếp theo: lấy head SHA mới, xác minh CI đúng SHA và sửa theo log nếu có lỗi; mở rộng test chuỗi upsert; tiếp tục PR #46/#49 và các mục P1–P8 độc lập.
