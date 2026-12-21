# Nhật ký phát triển — Web tuyển dụng

## 21/12/2026 18:04 GMT+7 — P0: kiểm thử hồi quy đồng bộ tài khoản

- Vai trò logic thực sự tham gia trong lượt: A01 điều phối; A02 kiến trúc; A07 giao diện tài khoản; A12 luồng phiên; A19 kiểm thử; A21 CI; A22 GitHub; A24 bàn giao. Đây là phân vai công việc trong một lượt, không phải 24 tiến trình độc lập.
- Mục tiêu: tiếp tục PR #51, kiểm thử kết quả truy vấn đồng bộ yêu thích khi tài khoản thay đổi trong lúc truy vấn bất đồng bộ đang chờ; bảo đảm đăng xuất xóa dữ liệu ghim khỏi giao diện.
- Main trước/sau: `2072ce5fc0a9fed815c2d3a711a1176e665cd936`, không thay đổi. Đã đọc `AGENTS.md` (blob `378da4129d4ca18d23092f4d297b9ceb90b50373`) và roadmap main (blob `8fd2ec586825d733ccce4979775273fc6a159dca`). Nhật ký/roadmap tại `docs/agent-control/` chưa tồn tại trên nhánh PR #51; tạo mới trong lượt này.
- Nhánh: `dev/account-sync-20261213`. SHA trước: `611954e0394f58bf9fd7958e9ebc65d1f2caa87c`. Commit mã kiểm thử: `cfa49dab00b2561408b453ac5731dbcc02807382`.
- PR: #51 — P0 bảo vệ đồng bộ tài khoản bất đồng bộ; vẫn Draft, chưa merge.
- Tệp mới: `tests/account-sync-race.test.mjs`. Hai ca kiểm thử dùng hàm `syncSavedAccount()` trích trực tiếp từ `src/app.js`: (1) bỏ qua kết quả truy vấn cũ sau khi chủ tài khoản thay đổi; (2) đăng xuất làm rỗng danh sách đã ghim. Dùng request giả lập, không gọi mạng, không dùng dữ liệu cá nhân.
- Kiểm thử: chưa chạy cục bộ do lượt này chỉ có quyền GitHub API, không có sandbox dự án. CI trên SHA `cfa49dab00b2561408b453ac5731dbcc02807382` chưa trả workflow run tại thời điểm ghi; không tuyên bố PASS.
- Lỗi/chặn: không có lỗi ghi GitHub; không thể chạy Node/Playwright tại sandbox dự án. Bộ kiểm thử dùng điểm neo tên hàm và điểm kết thúc trong `src/app.js`, vì vậy cần cập nhật nếu refactor đổi cấu trúc.
- Quyết định: thêm kiểm thử độc lập vào PR #51, giữ nguyên logic runtime, không sửa RLS/RPC và không tác động production.
- Rủi ro/chưa kiểm thử: chưa kiểm tra truy vấn thứ hai (saved_jobs), nhánh upsert bookmark ngoại tuyến, điều hướng chồng lấn, vai trò employer/admin và lỗi mạng. Guard giao diện không thể hủy RPC đã gửi.
- Rollback: revert commit `cfa49dab00b2561408b453ac5731dbcc02807382` trên nhánh PR #51; không cần migration.
- Việc tiếp theo: chờ CI đúng SHA; sửa test nếu CI phát hiện lỗi; mở rộng fixture đổi user A→B và logout giữa hai truy vấn; tiếp tục PR #46/#49 và các mục P1–P8 độc lập.
