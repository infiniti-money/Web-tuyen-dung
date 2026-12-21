# Nhật ký phát triển

## 20/12/2026 — 12:57 GMT+7

- Mục tiêu: khôi phục bàn giao nối tiếp, rà soát P0 và các PR tồn đọng.
- SHA nền: `2072ce5fc0a9fed815c2d3a711a1176e665cd936`; SHA sau được xác định bằng commit chứa mục này.
- Nhánh: `docs/nhat-ky-20261220`, cách ly main; chưa tạo PR tại thời điểm ghi.
- Đã đọc AGENTS.md và docs/ROADMAP-V2-2026.md. PR #46, #49, #51 đều mở dạng nháp.
- CI push của SHA nền: hai workflow thành công (kiểm thử website và triển khai Pages). Chưa xác minh CI từng PR hay chạy kiểm thử cục bộ.
- Lỗi: truy vấn nhật ký trên main trả HTTP 404; tạo tệp mới trên nhánh riêng, không ghi đè lịch sử.
- Vai trò: thực hiện điều phối và rà soát bằng một trợ lý; chưa đối chiếu mã vai trò trong registry, không xác nhận agent độc lập.
- Tệp thay đổi: docs/agent-control/nhat-ky-phat-trien.md. Chỉ thay đổi tài liệu, chưa sửa nghiệp vụ.
- Rủi ro: chưa kiểm tra điều kiện tích hợp, chưa nghiệm thu staging. Không thay đổi production, secrets hoặc dữ liệu thật.
- Quay lui: revert commit tài liệu nếu cần.
- Tiếp theo: đọc diff và CI đúng SHA của #46/#51, bổ sung kiểm thử hồi quy, cập nhật nhật ký nối tiếp.

## 21/12/2026 — 07:55 GMT+7

- Mục tiêu P0: sửa lỗi đồng bộ khi chuyển A → B → A trong lúc truy vấn B chưa hoàn tất.
- Vai trò logic thực hiện bởi một trợ lý: A01 điều phối, A07 frontend, A17 bảo mật, A19 kiểm thử, A21 kiểm tra CI, A24 tài liệu.
- Main: 2072ce5fc0a9fed815c2d3a711a1176e665cd936; PR #51, nhánh dev/account-sync-20261213, SHA trước d447a2f51b586820161d6ebd8a8fb321d5f59656; SHA sau 611954e0394f58bf9fd7958e9ebc65d1f2caa87c.
- src/app.js: đặt lại dấu đồng bộ khi đổi tài khoản (b2dd13b829b89d62e8eb38ea0daf20038f70d42d). tests/smoke.test.mjs: kiểm thử hồi quy A → B → A.
- Nguyên nhân: dấu đồng bộ A còn tồn tại khi B đang tải, làm lần quay lại A bỏ qua truy vấn và có thể hiển thị danh sách rỗng hoặc sai ngữ cảnh.
- Kiểm thử hồi quy mới đạt khi thực thi đoạn kiểm thử từ mã đã commit bằng JavaScript cô lập; chưa chạy toàn bộ Node smoke, build, E2E hoặc staging. CI SHA trước #51: 5 workflow thành công; SHA mới chưa có workflow pull_request trả về tại thời điểm kiểm tra. Main có 2 workflow push thành công.
- #46, #49, #51 vẫn mở dạng nháp. Không merge main vì có triển khai Pages; không ghi production, không thay secrets.
- Rủi ro: chưa kiểm thử đầy đủ các tình huống lỗi mạng, đồng bộ bookmark và phiên thật. Quay lui: revert hai commit mới trên nhánh #51.
- Tiếp theo: kiểm tra CI đúng SHA mới, chạy smoke/build đầy đủ, rà soát #46 và #49; tích hợp cách ly production.
