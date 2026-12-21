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


## 21/12/2026 — 13:57 GMT+7 — Đối chiếu main, PR, CI và gate tích hợp
- Vai trò logic thực sự tham gia trong lượt: A01 Điều phối, A02 Roadmap, A03 Kiến trúc, A17 Bảo mật, A21 CI/CD, A22 Review, A24 Tài liệu. Đây là trách nhiệm logic trong một lượt, không phải các tiến trình AI độc lập.
- Mục tiêu: đọc lại main/SHA, AGENTS.md, registry, roadmap, bàn giao, PR #46/#49/#51/#56 và xác minh check runs trên đúng head SHA; không lặp tuyên bố CI từ SHA khác.
- Main trước/sau lượt: `2072ce5fc0a9fed815c2d3a711a1176e665cd936` (không thay đổi). PR #56 nhánh `dev/p2-search-bounds-20261221`, SHA trước/sau phần mã: `dad182e56620f3fdc3c1131b8612a096c054d825` (không thay đổi mã trong lượt). PR #56 vẫn Draft, base SHA khớp main.
- PR đang mở: #46 Draft, head `8f1f26f5e9273fa87caa30911d8ace480975c457`, base SHA cũ `ad1b1a3181a8f5f67607c9e807c8a49da900e196`; #49 Draft, head `9c1be8ca79230452954bc939743b002cb2253d6b`, base hiện hành; #51 Draft, head `611954e0394f58bf9fd7958e9ebc65d1f2caa87c`, base hiện hành; #56 Draft, head `dad182e56620f3fdc3c1131b8612a096c054d825`, base hiện hành.
- Check runs đúng SHA #56: 5 thành công (`validate`, `test`, `agent-config`, `postgres`, `Playwright mobile UX on branch preview (mocked moderation)`); 2 bỏ qua (`deploy`, `Supabase Preview`). Deploy bị bỏ qua trên PR là an toàn theo luồng nhánh, không phải bằng chứng phát hành. Không tính các workflow cũ có head SHA khác.
- Check runs trên head #46: 4 workflow thành công; #49: 4 workflow thành công; #51: 5 workflow thành công theo endpoint lọc head SHA. Chưa kết luận required checks đầy đủ.
- Tệp cập nhật trong lượt: `docs/agent-control/roadmap.md` (ghi trạng thái CI, PR, giới hạn gate); `docs/agent-control/nhat-ky-phat-trien.md` (nối tiếp nhật ký này). Commit roadmap: `75c802dc6b5681953b6c18475c6324e5b81c0331`; commit nhật ký sẽ do GitHub trả về sau thao tác ghi.
- Lỗi/chặn: đọc branch protection trả 403 `Resource not accessible by integration`; không thể xác nhận ruleset/required checks bằng kết nối hiện tại. Không có lỗi ghi tài liệu.
- Quyết định: không merge hoặc phát hành; không thay secrets, không chạy migration production. PR #46 cần đánh giá base cũ trước khi tích hợp. Không dùng thao tác merge khi chưa xác minh branch protection và tất cả gate bắt buộc.
- Phần chưa kiểm thử/rủi ro: chưa có EXPLAIN ANALYZE, P50/P95 staging; chưa kiểm toán RLS bằng từng vai trò staging; chưa xác minh Supabase Storage backup/restore, RPO/RTO, thiết bị thật và pentest. PR #56 CI xanh không thay thế các nghiệm thu này.
- Rollback: revert commit tài liệu roadmap và commit nhật ký trên nhánh phát triển; không có thay đổi runtime hoặc migration trong lượt.
- Việc tiếp theo: xử lý P0 #46/#51, cập nhật base #46 theo quy trình an toàn, bổ sung kiểm thử RLS/restore và benchmark staging; tiếp tục P4–P8. Không phát hành cho tới khi xác minh toàn bộ gate và triển khai đúng SHA.


## 21/12/2026 — 14:57 GMT+7 — Đối chiếu lại CI đúng SHA và trạng thái PR
- Vai trò logic thực sự tham gia trong lượt: A01 Điều phối; A02 Roadmap; A03 Kiến trúc; A07 Frontend; A08 Backend; A09 Dữ liệu; A17 Bảo mật và quyền riêng tư; A18 Hiệu năng/SEO; A19 Kiểm thử đơn vị; A20 E2E/accessibility; A21 CI/CD; A22 Review; A24 Tài liệu. Đây là trách nhiệm thực tế trong một lượt, không phải 24 tiến trình độc lập.
- Mục tiêu: đọc lại main/SHA, AGENTS.md, registry 24 vai trò, roadmap, nhật ký, PR #46/#49/#51/#56 và xác minh workflow theo đúng head SHA mới nhất.
- Main trước/sau: `2072ce5fc0a9fed815c2d3a711a1176e665cd936` (không thay đổi). Nhánh `dev/p2-search-bounds-20261221`, PR #56: head hiện hành `c6525a28dfbee36ed1a3a600fe059418c424bad6`, base `main` đúng SHA hiện tại.
- CI đúng SHA `c6525a28dfbee36ed1a3a600fe059418c424bad6`: 5/5 workflow hoàn tất thành công: Browser QA run 50747276903; Isolated PostgreSQL staging QA run 50747276857; Validate recruitment website run 50747276990; workflow Validate and deploy run 50747276788; Agent configuration run 50747276822. Đã kiểm tra riêng run 50747276788: job `validate` thành công, job `deploy` bị `skipped`; vì vậy không có bằng chứng triển khai Pages/production từ PR này. Combined commit status không có status context bổ sung.
- Trạng thái PR: #46 Draft, head `8f1f26f5e9273fa87caa30911d8ace480975c457`, base SHA cũ `ad1b1a3181a8f5f67607c9e807c8a49da900e196`; #49 Draft, nhánh `docs/readme-professional-20261213`, base main; #51 Draft, nhánh `dev/account-sync-20261213`, base main; #56 Draft, nhánh `dev/p2-search-bounds-20261221`, head `c6525a28dfbee36ed1a3a600fe059418c424bad6`, base main. Chưa merge PR nào trong lượt.
- Tệp đọc: `AGENTS.md`, `docs/agent-control/registry.json`, `docs/agent-control/roadmap.md`, `docs/agent-control/nhat-ky-phat-trien.md`; đọc metadata main, PR và check runs qua GitHub.
- Tệp cập nhật trong lượt: chỉ nối tiếp `docs/agent-control/nhat-ky-phat-trien.md` và cập nhật `docs/agent-control/roadmap.md`; không thay đổi mã runtime, schema, secrets hay dữ liệu.
- Quyết định: giữ #56 Draft dù 5/5 workflow đạt vì migration P2 chưa được benchmark EXPLAIN ANALYZE/P50/P95 trên staging có dữ liệu đại diện; CI staging fixture không thay cho benchmark production-like. Không chạy migration production, không merge, không phát hành.
- Lỗi/chặn: không gặp lỗi GitHub khi đọc metadata/check runs; không chạy test cục bộ trong lượt. Branch main API trả `protected=false`, required status checks enforcement `off`, contexts rỗng; không suy diễn rằng CI workflow tương đương required checks. PR #46 còn base SHA cũ, cần đồng bộ an toàn và kiểm tra lại trước tích hợp.
- Phần chưa kiểm thử/rủi ro: chưa benchmark truy vấn, chưa audit RLS bằng các tài khoản staging theo vai trò, chưa xác minh backup/restore Supabase Storage CV và RPO/RTO, chưa nghiệm thu thiết bị thật/trình đọc màn hình/pentest; P4–P8 còn thiếu nghiệm thu và một phần chức năng.
- Rollback: hai thay đổi trong lượt chỉ là tài liệu; có thể revert commit nhật ký/roadmap trên nhánh PR #56. Không có thay đổi runtime hoặc migration được áp dụng.
- Việc tiếp theo: tiếp tục PR #51 với kiểm thử đổi tài khoản/điều hướng bất đồng bộ; xử lý base cũ PR #46; hoàn thiện P4 lịch phỏng vấn và xung đột lịch, P5 CV/PDF, P6 dashboard, P7 PWA/SEO, P8 backup/restore và release gate. Giữ lịch hiện hữu.
