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


## 21/12/2026 — 22:57 GMT+7 — Đối chiếu main và bàn giao

- Main hiện tại: `27677045c2a8775a867c25b7fce7e1a135dee02f`; đã chứa các thay đổi P3 bảo vệ hồ sơ/CV và P4 lịch phỏng vấn/xung đột revision qua các PR gần nhất.
- CI đúng SHA main: Validate recruitment website run `50840005838` success; Validate and deploy Hưng Yên Jobs to GitHub Pages run `50840006047` success. Không suy diễn đây là nghiệm thu toàn bộ P0–P8 hoặc thiết bị thật.
- PR #46: Draft, base cũ, API báo không mergeable; ưu tiên xử lý xung đột và cập nhật base trước khi xét.
- PR #49, #52, #56: còn mở Draft; base của #49 và #56 đang cũ so với main. #52 cần xác minh CI đúng head và kiểm thử PWA trên trình duyệt.
- PR #51 đã merge vào `integration/p0-p8-20261221`, không phải main; không tính là đã tích hợp production.
- Chưa có bằng chứng nghiệm thu Supabase Storage staging/RPO/RTO, benchmark EXPLAIN ANALYZE/P50/P95, screen reader/thiết bị thật và toàn bộ required checks.
- Nhật ký chi tiết được nối tại `docs/agent-control/nhat-ky-phat-trien.md`. Nhánh tài liệu riêng để tránh push main kích hoạt Pages; chưa merge hoặc phát hành.
