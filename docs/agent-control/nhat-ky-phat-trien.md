# Nhật ký phát triển — Web tuyển dụng

## 21/12/2026 21:09 GMT+7 — P1 forced-colors và reduced-motion
- Vai trò logic thực hiện: A01 điều phối, A05 UX, A06 UI, A07 frontend, A19 kiểm thử, A20 accessibility, A21 CI, A24 tài liệu. Đây là vai trò logic trong một lượt, không phải các tiến trình độc lập.
- Main: `2072ce5fc0a9fed815c2d3a711a1176e665cd936`; nhánh: `dev/p1-forced-colors-reduced-motion-20261221`.
- Commit CSS: `27dc2ac7bfb608f1b2c86550820bb5d53f2ad2d2`; commit kiểm thử: `c43f6eb5f1147db3a280839fa49a231639933bfa`; commit roadmap: `91dc3a91e493f41df60be94157aeb51e841b8f9d`.
- Tệp: `src/app.css` bổ sung forced-colors, màu hệ thống Canvas/CanvasText/Highlight, viền điều khiển và focus-visible; mở rộng reduced-motion toàn cục. `tests/smoke.test.mjs` kiểm tra có các media query và quy tắc bắt buộc. `docs/agent-control/roadmap.md` cập nhật P1.
- Lỗi: lần tạo nhật ký đầu tiên trả 404 vì đường dẫn nhật ký chưa tồn tại trên nhánh; chuyển sang tạo mới tệp, không sửa/xóa dữ liệu cũ. Chưa có lỗi mã được xác nhận.
- Kiểm thử/CI: test smoke mới được thêm nhưng chưa có kết quả chạy. Chờ workflow pull_request; không dùng kết quả SHA cũ thay thế.
- Chưa kiểm thử: Windows High Contrast, NVDA, VoiceOver, forced-colors thực trên trình duyệt, responsive thiết bị thật.
- Quyết định: chỉ bổ sung CSS progressive enhancement, không thêm thư viện hoặc thay đổi luồng nghiệp vụ. Không đụng production.
- Rủi ro: một số thành phần có màu inline có thể cần kiểm tra thực tế trong forced-colors. Rollback bằng revert các commit CSS/test/docs trên nhánh này.
- Tiếp theo: xác minh CI đúng SHA; xử lý lỗi nếu có, sau đó tiếp tục P2/P3 và P4–P8 theo roadmap.
