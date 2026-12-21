# Nhật ký phát triển — Web tuyển dụng

## 21/12/2026 — 13:00 GMT+7 — Mở rộng mã thực tế P1–P3, đối chiếu P0

- Vai trò logic thực sự đảm nhiệm trong lượt: A01 Điều phối; A02 Roadmap; A03 Kiến trúc; A07 Frontend; A08 Backend; A09 Dữ liệu; A17 Bảo mật; A18 Hiệu năng; A19 Kiểm thử; A21 CI/CD; A22 Review; A24 Tài liệu. Đây là các trách nhiệm logic trong một lượt làm việc, không phải 11 tiến trình AI độc lập.
- Mục tiêu: chuyển PR #56 từ kiểm thử/tài liệu sang có thay đổi runtime và migration thật; giữ P0 tiếp tục trên PR #46/#51.
- SHA main trước lượt: `2072ce5fc0a9fed815c2d3a711a1176e665cd936`.
- Nhánh làm việc: `dev/p2-search-bounds-20261221`; PR #56: https://github.com/infiniti-money/Web-tuyen-dung/pull/56.
- SHA đầu lượt của PR #56: `c8237956782e4c28db5b7804ac81aeb0db115bd6`; SHA sau các thay đổi mã/tài liệu: `d8e17eb74bda5b4fe3731320dd718a7d7556c920`.
- Tệp thay đổi trong lượt:
  - `src/app.css`: bổ sung Liquid Glass có fallback, trạng thái focus rõ, vùng chạm 44px, cuộn điều hướng mobile, dark mode và xử lý reduced-motion/high-contrast.
  - `src/marketplace.js`: siết xác thực URL website doanh nghiệp, giới hạn độ dài, chỉ HTTPS, loại userinfo và hostname không hợp lệ; vẫn escape dữ liệu khi render và đặt `rel="noopener noreferrer"` cho liên kết ngoài.
  - `supabase/migrations/20261221130000_p2_public_search_indexes.sql`: bổ sung partial indexes cho tin đã xuất bản và doanh nghiệp đã duyệt. Migration chưa được chạy ở staging hoặc production.
  - `docs/agent-control/roadmap.md`: ghi tiến độ và giới hạn nghiệm thu.
  - `tests/smoke.test.mjs`: các kiểm tra hồi quy P1–P3 đã được thêm trong các commit trước của cùng PR.
- Commit SHA theo từng thay đổi lượt này: CSS `5eb584271e426ef449afad9a8868825a1c9bb55c`; URL guard `05c82a81211ea08c5373d4e0ce190bf07a5ef021`; migration `11ab625115ea76c1feb05a698e30d63d74a857ff`; roadmap `d8e17eb74bda5b4fe3731320dd718a7d7556c920`.
- P0 đang có mã thực tế ở PR #51 (đồng bộ phiên/tài khoản, chống response lỗi thời; SHA `611954e0394f58bf9fd7958e9ebc65d1f2caa87c`, CI 5 workflow thành công theo truy vấn trước đó) và PR #46 (toàn vẹn/khôi phục CV cô lập, SHA `8f1f26f5e9273fa87caa30911d8ace480975c457`, CI 4 workflow thành công theo truy vấn trước đó). PR #46 có base SHA cũ `ad1b1a3181a8f5f67607c9e807c8a49da900e196`, cần đồng bộ/đánh giá lại trước merge.
- Lỗi/nguyên nhân trong lượt: không phát hiện lỗi ghi GitHub. Truy vấn workflow runs cho SHA mới PR #56 trả về danh sách rỗng tại thời điểm kiểm tra; chưa có bằng chứng CI trên SHA mới.
- Kiểm thử: chưa chạy cục bộ do phiên này chỉ có quyền ghi/đọc GitHub connector; cần chờ workflow của PR #56. CI trước đó trên SHA cũ PR #56 (c823795...) đã đạt 4 workflow; không được xem là CI của SHA mới.
- Quyết định: không chạy migration production; không đổi RLS policy hoặc secrets; không merge, không deploy. Không tự nhận hiệu năng đạt nếu chưa có EXPLAIN ANALYZE và benchmark staging.
- Rủi ro/chưa kiểm thử: độ lợi của partial indexes phụ thuộc phân bố dữ liệu và planner; cần EXPLAIN (ANALYZE, BUFFERS) trên staging. Chưa chạy kiểm thử screen reader/thiết bị thật, tải đồng thời, pentest, kiểm tra quyền bằng vai trò staging, Supabase Storage backup/restore, RPO/RTO.
- Rollback: revert các commit CSS/JS/migration trên nhánh PR; nếu migration được áp dụng ở môi trường thử nghiệm thì kiểm tra phụ thuộc trước khi DROP INDEX `jobs_public_recent_idx` và `companies_approved_lookup_idx`.
- Việc tiếp theo: theo dõi CI đúng SHA #56 và sửa lỗi; tiếp tục P0 #46/#51; bổ sung kiểm thử SQL RLS/XSS/spam cô lập và đo EXPLAIN ANALYZE; chỉ merge khi base SHA, required checks và quy trình Pages được xác minh.
