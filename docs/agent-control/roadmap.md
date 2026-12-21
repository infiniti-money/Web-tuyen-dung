# Roadmap P0–P8

## P0 — Ổn định
- Kiểm tra PR và SHA
- CI đầy đủ
- Benchmark A/B
- [x] Có công cụ backup/verify/restore ngoại tuyến cho thư mục CV đã xuất (PR #57, SHA mã f936e6abe6b34b11e6ccee7e8aa5bd3ca60da439; CI PR: validate, PostgreSQL staging fixture, agent config đều PASS).
- [ ] Tích hợp quy trình xuất/nhập Supabase Storage trên staging đã phê duyệt; diễn tập phục hồi và xác định RPO/RTO. Không coi công cụ ngoại tuyến là backup Storage production.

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

## 21/12/2026 — Xác minh PR #57
- Mã CV ngoại tuyến được kiểm tra trên SHA `f936e6abe6b34b11e6ccee7e8aa5bd3ca60da439`.
- Validate website, PostgreSQL staging fixture và agent configuration: PASS.
- Workflow Pages: validate PASS, deploy SKIPPED do chạy trong PR; không tuyên bố đã phát hành.
- PR #57 còn Draft; main không đổi. Chưa xác minh required checks từ branch protection.
- Việc còn lại: kiểm thử Storage staging, snapshot/restore thật có phê duyệt, RPO/RTO; tiếp tục P0/P1–P8.


## 21/12/2026 16:58 GMT+7 — Đối chiếu CI và PR
- PR #57: SHA `1603a4584019c47a6d6ae4adbc15dc4d2f10e39c`; 4 workflow áp dụng đều PASS: Validate website, PostgreSQL staging fixture, agent configuration, Pages validation. Deploy Pages không chạy do sự kiện PR; không có phát hành.
- PR #50: head `d18a231d73a580e0383884ca7a4c6f8db2a4c622`; 5 workflow PASS, gồm Browser QA và PostgreSQL staging. Lỗi trước đó ở SHA cũ `48ce517...` do kiểm thử mới tìm sai điểm neo hàm `note()`; không được quy kết lỗi đó cho head hiện tại.
- PR #55: head `31caeb2513095b4a7c67dc3114fc6493cc82340b`; 5 workflow PASS, gồm Browser QA và PostgreSQL staging. Chưa kiểm thử Windows High Contrast/NVDA/VoiceOver trên thiết bị thật.
- Tiếp tục P0–P8; chưa merge hoặc phát hành. Cần đối chiếu required checks với branch protection trước tích hợp.


## 21/12/2026 20:59 GMT+7 — Đối chiếu trạng thái PR và CI
- [x] PR #51 head fe272286b1469acd7d89e8d63bb07d07d2365662: 5 workflow pull_request thành công (Validate, Browser QA, PostgreSQL staging, Agent configuration, Pages validation); PR vẫn Draft.
- [x] PR #57 head 33d36378df48d4de89f536402a04258665b8629e: 4 workflow pull_request thành công; công cụ chỉ backup/verify/restore thư mục CV đã xuất và fixture, chưa kết nối Supabase Storage.
- [ ] PR #46: base SHA ad1b1a3181a8f5f67607c9e807c8a49da900e196 đã lệch main 2072ce5fc0a9fed815c2d3a711a1176e665cd936; cần cập nhật base an toàn và chạy lại CI.
- [ ] Xác minh branch protection/required checks trước khi tích hợp; không bypass.
- [ ] Tiếp tục nghiệm thu P0 tài khoản/CV; P1–P8 còn lại theo các gate và bằng chứng riêng. Chưa có merge hoặc phát hành trong lượt này.
