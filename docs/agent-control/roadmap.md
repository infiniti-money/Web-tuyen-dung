# Roadmap P0–P8

## P0 — Ổn định
- [ ] Kiểm tra PR, SHA, base và workflow đúng head SHA trước tích hợp.
- [ ] Hoàn tất hồi quy đồng bộ tài khoản: đổi user trong lúc truy vấn, đăng xuất, lỗi truy vấn, điều hướng chồng lấn (PR #51).
- [ ] Hoàn thiện toàn vẹn CV; phân biệt backup thư mục đã xuất với backup Supabase Storage thật (PR #46/#57).
- [ ] Đối chiếu CI đầy đủ và benchmark A/B.

## P1 — Liquid Glass
- [ ] Hệ thống thiết kế, responsive sáng/tối.
- [ ] Kiểm thử trình duyệt, bàn phím, screen reader và thiết bị thật.

## P2 — Dữ liệu
- [ ] EXPLAIN ANALYZE trên staging có dữ liệu đại diện.
- [ ] P50/P95 và tải đồng thời.
- [ ] RLS với nhiều tài khoản/role staging.

## P3 — Bảo mật
- [ ] Chống spam, nhật ký kiểm duyệt.
- [ ] Kiểm tra quyền theo vai trò, XSS và đầu vào.

## P4 — Phỏng vấn
- [ ] Đặt/đổi/hủy lịch, thông báo hai chiều.
- [ ] Kiểm thử xung đột lịch và quyền truy cập.

## P5 — CV
- [ ] Mẫu CV, xem trước, kiểm thử PDF.
- [ ] Backup/restore Storage staging, snapshot, RPO/RTO.

## P6 — Dashboard
- [ ] Biểu đồ, bộ lọc thời gian, xuất báo cáo.
- [ ] Kiểm thử quyền dữ liệu theo vai trò.

## P7 — PWA/SEO
- [ ] Cache an toàn, SEO, accessibility.
- [ ] Kiểm thử offline và cài đặt PWA.

## P8 — Phát hành
- [ ] Staging độc lập, backup/restore đã diễn tập.
- [ ] CI và rollback v2.5.
- [ ] Xác minh deploy đúng SHA trước khi công bố.

## 21/12/2026 18:04 GMT+7 — Cập nhật P0
PR #51 bổ sung `tests/account-sync-race.test.mjs` với hai ca hồi quy cho kết quả truy vấn lỗi thời và đăng xuất. Commit mã `cfa49dab00b2561408b453ac5731dbcc02807382`. Chưa có kết quả CI đúng SHA và chưa chạy cục bộ; giữ Draft, không merge hoặc deploy.


## 21/12/2026 18:06 GMT+7 — Hiệu chỉnh cây Git PR #51
Head hiện tại `94aaf970a39d5e1b57c2df67620ddabf501a7670`; đã xác minh cây Git có 137 mục và giữ `src/app.js`, kiểm thử mới cùng tài liệu. CI SHA này đang chờ; chưa nghiệm thu.
