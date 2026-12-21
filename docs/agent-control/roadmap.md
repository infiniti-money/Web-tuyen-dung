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

## 13/12/2026 — P1 vòng đời thông báo
- Base 2072ce5; commit mã bb066633b7119dc03c764cf27a5d6033e5dd1a74. Nhánh dev/notification-lifecycle-20261213.
- src/app.js: hủy timer thông báo trước khi hiển thị thông báo mới; xử lý thiếu phần tử alert.
- Chưa chạy smoke, build Pages, Playwright hoặc nghiệm thu toàn diện. PR #46 và #49 còn draft; không gộp main trước nghiệm thu phát hành.
- Tiếp theo: kiểm thử timer chồng lấn, kiểm tra CI đúng SHA, xử lý điều hướng bất đồng bộ. Rollback: revert commit mã trên nhánh phát triển.


## 21/12/2026 — P1 vòng đời thông báo
Bổ sung kiểm thử hồi quy thực thi hàm thông báo với bộ hẹn giờ giả: thông báo mới hủy bộ hẹn giờ cũ, nội dung mới được giữ đủ thời gian, callback mới ẩn thông báo và thiếu vùng thông báo không làm phát sinh lỗi. Chỉ kiểm thử cục bộ trong Node; CI của PR #50 cần xác nhận trên SHA mới. Không thay đổi backend, dữ liệu, cấu hình production hoặc gửi thông báo thật. Quay lui bằng revert commit kiểm thử.


## 21/12/2026 — P1: sửa CI kiểm thử vòng đời thông báo, PR #50
- SHA ban đầu `48ce5170ba7c4c1f878dcd608db28b0d757ccedf`: Validate website và Pages validation thất bại; Agent config, PostgreSQL staging và Browser QA đạt.
- Đọc log xác định hai lỗi trong kiểm thử mới: điểm neo tìm `\\nfunction fail(` sai kiểu newline; sau khi sửa, fake timer ghi nhận `clearTimeout(undefined)` trước lần `setTimeout` đầu tiên.
- Commit sửa điểm neo `45608246ec012f28e84cd7d9230657a41f38d0f6`; commit sửa fake timer `0e0e622c29d6cf0f892ce14e32f6fd11b279aa2b`; commit nhật ký `c691617914773510a8a9ced50981ebefb235b93e`.
- Chỉ thay `tests/smoke.test.mjs` và tài liệu. SHA mới nhất cần xác minh CI sau cập nhật nhật ký/roadmap; không thay logic production, không merge/deploy.
- Tiếp theo: xác nhận CI đúng SHA mới; đồng thời tiếp tục P0/P3 PR #51 và P0 PR #46 theo từng phần.
