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


## 21/12/2026 — Bổ sung mã thực tế P1–P3 và tiếp tục P0
- P1: tăng cường Liquid Glass có fallback, viền bề mặt, focus rõ, vùng chạm tối thiểu 44px, điều hướng cuộn theo điểm dừng trên mobile; tôn trọng reduced-motion và forced/high contrast.
- P2: thêm migration chỉ mục có điều kiện cho danh sách tin công khai và hồ sơ doanh nghiệp đã duyệt; không chạy migration trên production. Cần đối chiếu EXPLAIN ANALYZE với staging trước khi xác nhận hiệu năng.
- P3: siết kiểm tra URL website doanh nghiệp: HTTPS בלבד, giới hạn độ dài, cấm userinfo, hostname lỗi định dạng; nội dung vẫn được escape trước khi đưa vào HTML và liên kết ngoài có noopener noreferrer.
- P0: PR #51 giữ bản vá đồng bộ phiên/tài khoản; PR #46 giữ kiểm thử toàn vẹn CV. Hai PR vẫn chờ merge gate và kiểm tra base SHA.
- Kiểm thử tự động sẽ chạy qua CI của PR #56 trên SHA cập nhật; chưa xác minh trình đọc màn hình, tải thực tế, RLS bằng vai trò staging, backup/restore Supabase thật hoặc migration production.
- Rollback: revert commit CSS/JS và migration trên nhánh; migration chỉ tạo index nên nếu đã áp dụng staging có thể gỡ index theo tên trong migration sau khi xác minh truy vấn.


## 21/12/2026 — Cập nhật P1–P3: mã chạy và hồi quy trên nhánh PR #56
- P1: `src/app.css` có Liquid Glass kèm fallback, trạng thái focus 3px, vùng chạm 44px, điều hướng mobile và chế độ giảm chuyển động/tương phản cao.
- P2: `src/marketplace.js` giới hạn/chuẩn hóa tham số RPC và kiểm tra cấu trúc kết quả; migration `20261221130000_p2_public_search_indexes.sql` tạo index partial cho truy vấn công khai theo thời gian, địa điểm, ngành nghề. Đã bỏ index trùng khóa chính `companies(id)`.
- P3: `safeWebsite()` chỉ nhận HTTPS, từ chối userinfo/hostname sai định dạng/URL dài; nội dung hiển thị vẫn qua HTML escaping. Cơ chế chống spam PostgreSQL đã có trong migration `20261102002025_v21_application_and_job_rate_limits.sql` với advisory transaction lock và ngưỡng ứng tuyển/đăng tin; RLS và bảo vệ vai trò đã có trong `supabase/schema.sql`.
- Hồi quy mới trong `tests/smoke.test.mjs` kiểm tra index P2, giới hạn spam, RLS và quyền hồ sơ. Commit mã P2: `e839aa2086416aca09182142356295a989b8688d`; commit kiểm thử P2/P3: `18b754d6b68b1d26e094a2d15853bc27f9fe2ff6`.
- P0 vẫn nằm ở PR #51 (đồng bộ phiên/tài khoản) và PR #46 (manifest SHA-256 CV fixture). Chưa có xác nhận phục hồi Supabase Storage thực, RPO/RTO, snapshot nguyên tử hoặc kiểm thử quyền bằng tài khoản staging thực.
- CI của SHA mới cần đợi GitHub ghi nhận; không merge/deploy production trong lượt này. Rollback: revert các commit trên nhánh PR #56; nếu migration đã chạy trên staging, chỉ gỡ các index mới sau khi kiểm tra kế hoạch truy vấn.


## 21/12/2026 — Đối chiếu CI và trạng thái tích hợp lúc 13:57 GMT+7
- Main vẫn ở `2072ce5fc0a9fed815c2d3a711a1176e665cd936`; PR #56 ở `dad182e56620f3fdc3c1131b8612a096c054d825`, base đúng main hiện tại.
- Check runs đúng SHA #56: `validate`, `test`, `agent-config`, `postgres`, `Playwright mobile UX on branch preview (mocked moderation)` đều thành công; `deploy` và `Supabase Preview` được bỏ qua. Việc bỏ qua deploy trên PR là chủ đích, không phải triển khai production.
- PR #46/#49/#51 vẫn mở dạng Draft. #46 có base SHA cũ `ad1b1a3181a8f5f67607c9e807c8a49da900e196`; cần đánh giá cập nhật base trước tích hợp. #49 và #51 đang dựa trên main SHA hiện tại.
- Chưa đọc được branch protection qua GitHub App (403 Resource not accessible by integration); do đó chưa kết luận đầy đủ required checks. Không merge/phát hành.
- Còn thiếu benchmark EXPLAIN ANALYZE/P50/P95 trên staging, kiểm toán RLS theo vai trò thực, backup/restore CV thật và RPO/RTO. Tiếp tục P0 #46/#51 và hoàn thiện P4–P8.


## 21/12/2026 — 14:57 GMT+7 — Trạng thái xác minh mới nhất
- PR #56 head `c6525a28dfbee36ed1a3a600fe059418c424bad6`, base main `2072ce5fc0a9fed815c2d3a711a1176e665cd936`; 5/5 workflow đúng SHA thành công (Browser QA, PostgreSQL staging QA, Validate, workflow Pages với job deploy bị skipped, Agent configuration).
- PR #46/#49/#51/#56 vẫn mở dạng Draft; #46 còn base SHA cũ nên chưa tích hợp.
- Main chưa thay đổi. Không có triển khai Pages từ PR #56 vì job deploy bị skipped. Không merge/phát hành trong lượt.
- Còn chặn nghiệm thu: benchmark EXPLAIN ANALYZE/P50/P95, kiểm toán RLS theo vai trò staging, backup/restore CV và RPO/RTO, thiết bị thật và kiểm thử bảo mật độc lập. Tiếp tục P0 #46/#51 và P4–P8.
