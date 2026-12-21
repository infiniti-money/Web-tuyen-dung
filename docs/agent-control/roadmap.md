# Roadmap P0–P8

## P0 — Ổn định
- Kiểm tra PR và SHA
- CI đầy đủ
- Benchmark A/B

## P1 — Liquid Glass
- Hệ thống thiết kế
- Responsive sáng/tối
- Kiểm thử trình duyệt

## P2 — Dữ liệu
- EXPLAIN ANALYZE
- P50/P95 đối chứng
- RLS và tải đồng thời

## P3 — Bảo mật
- Chống spam
- Nhật ký kiểm duyệt
- Kiểm tra quyền và XSS

## P4 — Phỏng vấn
- Đặt đổi hủy lịch
- Thông báo hai chiều
- Kiểm thử xung đột

## P5 — CV
- Mẫu CV
- Xem trước
- Kiểm thử PDF

## P6 — Dashboard
- Biểu đồ
- Bộ lọc thời gian
- Xuất báo cáo

## P7 — PWA SEO
- Cache an toàn
- SEO
- Accessibility

## P8 — Phát hành
- Staging độc lập
- Backup và restore CV/DB
- CI và rollback v2.5

PR #42 đã hợp nhất tại 873fd396f378f63211db235772ea9f1d8f93ed34; Pages run 46784236448 thành công. Không đồng nghĩa staging thật đã đạt. Ưu tiên issue #6 và các gate #14, #16, #23, #26; không tự bật dịch vụ.

## 02/12/2026 — P0 phục hồi
Pages main f32073b, run 46846639968 thành công. Bổ sung đối chiếu fingerprint 7 bảng và kiểm tra quyền sau restore fixture PostgreSQL. Chờ CI; chưa nghiệm thu Supabase Storage/CV, RPO/RTO hoặc production. Rollback bằng revert PR kiểm thử.

## 02/12/2026 — P1 trải nghiệm CV
PR #44 đã merge tại 66eacaa846a82c249e574d75300b63d5b2cb3f91 sau 4 workflow đạt. Bổ sung thu gọn xem trước CV, trạng thái aria-expanded, giữ nội dung khi in và xóa thuộc tính trình bày khi reset. Chờ CI trình duyệt; không lưu dữ liệu CV vào bộ nhớ bền vững, không đổi production. Rollback revert PR.

## 03/12/2026 — Sửa CI PR #45
Ba workflow lỗi: kiểm tra tĩnh nhận diện từ khóa trong chú thích, kiểm thử in CV không hiển thị do selector ẩn wrapper. Sửa chú thích và selector in, giữ nguyên kiểm thử bảo mật và trình duyệt. Chờ CI trên SHA mới; không đổi production.


## 21/12/2026 — P1 forced-colors accessibility
- Nhánh `feat/p1-forced-colors-accessibility-20261221` bổ sung stylesheet dùng system colors trong `@media (forced-colors: active)`, bảo toàn focus bàn phím và các thành phần tương tác.
- Có test riêng và thêm vào workflow validate; chưa công nhận đạt cho đến khi CI đúng SHA thành công. Chưa xác minh thiết bị Windows High Contrast/NVDA/VoiceOver; không thay đổi production.
- Rollback bằng revert PR hoặc gỡ stylesheet và mục đóng gói tương ứng.

## 21/12/2026 — P1 forced-colors: cập nhật smoke test
- Cập nhật kỳ vọng danh sách `dist/src` trong `tests/smoke.test.mjs` để bao gồm `accessibility-forced-colors.css`; tránh regression giả do danh sách build chính xác chưa được cập nhật.
- SHA mới trên nhánh PR #55: `7aa5b7e199d1ff6f505e192b369769f5449f9a42`. Workflow runs và combined status chưa trả kết quả; chưa xác nhận CI.
- Tiếp theo: kiểm tra CI đúng SHA, trình duyệt forced-colors và mergeability; chưa merge/production.
