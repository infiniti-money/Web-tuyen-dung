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


## 21/12/2026 — P1/P2/P3: bổ sung hồi quy tìm kiếm, trợ năng và URL doanh nghiệp
- Nhánh `dev/p2-search-bounds-20261221`, tạo từ `main`; các commit mã: `114ba29f6ac09dfa16e0f1ef281461bba83ebafd` (P2), `77f73a176982d574e2f66c0412442a557c2e1205` (P1/P3).
- `tests/smoke.test.mjs`: kiểm tra page cap 10.000, page decimal/NaN, page size 12, giới hạn từ khóa 90 ký tự và giữ nguyên filter hợp lệ; kiểm tra CSS giảm chuyển động, tương phản cao, tiêu điểm bàn phím; thực thi helper URL để từ chối javascript:, http:, data:, URL tương đối và chuỗi không hợp lệ.
- Không thay đổi runtime, schema, RLS, secrets, dữ liệu hoặc production. Đây là hồi quy cô lập, không thay thế E2E/kiểm thử screen reader, kiểm thử tải, SQL policy audit hoặc pentest.
- Chưa chạy Node smoke/build/Playwright hoặc CI trên SHA mới trong môi trường này. Cần xác nhận workflow đúng SHA sau khi tạo PR.
- Rollback: revert hai commit kiểm thử/tài liệu trên nhánh; không cần migration. Tiếp theo: mở PR Draft, xác nhận CI, tiếp tục P0 #46/#51 và các hạng mục P1–P3 còn thiếu.
