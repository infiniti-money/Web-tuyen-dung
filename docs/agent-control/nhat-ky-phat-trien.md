# Nhật ký phát triển — Hưng Yên Jobs

## 21/12/2026 — P0 sao lưu/phục hồi CV ngoại tuyến
- Vai trò logic thực hiện trong lượt trước: A01 điều phối, A03 kiến trúc, A11 CV, A17 bảo mật, A19 kiểm thử, A21 CI, A24 tài liệu. Đây là phân vai công việc, không phải các tiến trình độc lập.
- Cơ sở: nhánh phát triển tạo từ `main` tại `2072ce5fc0a9fed815c2d3a711a1176e665cd936`.
- Mã: `scripts/cv-storage-manifest.mjs` tạo manifest SHA-256; `scripts/cv-storage-backup.mjs` thực hiện backup/verify/restore cho thư mục CV đã xuất, kiểm tra symlink, không ghi đè đích và xác minh nội dung trước/sau sao chép.
- Kiểm thử: `tests/cv-storage-backup.test.mjs` gồm round-trip, sửa nội dung, từ chối ghi đè, đường dẫn lồng nhau và symlink; tích hợp vào `.github/workflows/validate.yml`.
- Tài liệu: `docs/CV-BACKUP-RESTORE.md` mô tả lệnh, phạm vi và giới hạn.
- An toàn: chỉ xử lý thư mục xuất/cô lập và fixture tổng hợp; không kết nối Supabase Storage, không tải CV thật, không ghi/xóa production, không chạy migration.
- Giới hạn: chưa có snapshot nguyên tử, lịch backup, delta sync, kiểm thử Storage staging, RPO/RTO hoặc diễn tập phục hồi thật. Không tuyên bố P0 CV đã nghiệm thu.
- Rollback: revert PR; không cần migration.
- Tiếp theo: chạy CI đúng SHA, sửa lỗi, sau đó tích hợp quy trình xuất/nhập Storage staging có phê duyệt và đối soát.

## 21/12/2026 15:58 GMT+7 — Đối chiếu CI và bàn giao lượt tự động
- Vai trò logic thực sự sử dụng trong lượt này: A01 điều phối; A03 kiến trúc/đối chiếu thay đổi; A17 rà soát ranh giới an toàn; A19 phân tích kiểm thử; A21 đối chiếu CI; A24 cập nhật tài liệu. Không có bằng chứng 24 tiến trình độc lập đã chạy.
- Mục tiêu: xác minh main, SHA, AGENTS.md, roadmap, PR mở và kết quả CI của PR P0 CV.
- Main trước/sau: `2072ce5fc0a9fed815c2d3a711a1176e665cd936` (không thay đổi).
- Nhánh: `dev/p0-cv-backup-restore-20261221`; SHA mã được kiểm tra: `f936e6abe6b34b11e6ccee7e8aa5bd3ca60da439`; PR #57 vẫn mở Draft, base main đúng SHA hiện tại, mergeable=true.
- PR #46, #49, #51, #56, #57 đều còn mở ở thời điểm kiểm tra; không merge trong lượt này.
- CI đúng SHA PR #57: workflow Validate recruitment website run 50740255457 PASS; Validate and deploy GitHub Pages run 50740255460 validate PASS, deploy SKIPPED theo điều kiện PR; Isolated PostgreSQL staging QA run 50740255421 PASS; Agent configuration run 50740255493 PASS. Job PostgreSQL chạy fixture dùng một lần, backup/restore DB tổng hợp, benchmark 100.000 tin tổng hợp, kiểm thử tìm kiếm đồng thời và abuse controls.
- Kiểm thử mã CV cụ thể được gọi trong workflow validate; kết luận workflow tổng thể PASS trên đúng SHA. Không suy diễn thành kiểm thử Supabase Storage hoặc CV thật.
- Lỗi/chặn: đọc rulesets trả danh sách rỗng; chưa xác minh được required checks qua branch protection. Không bỏ qua bảo vệ nhánh.
- Quyết định: giữ PR #57 ở Draft; deploy bị SKIPPED nên không tuyên bố đã phát hành; không thay đổi main, production, secrets hoặc dữ liệu thật.
- Tệp cập nhật ở lượt này: nhật ký phát triển và roadmap; chỉ bổ sung nối tiếp, không xóa lịch sử.
- Rủi ro còn lại: backup ngoại tuyến chưa có snapshot nguyên tử, lịch chạy, RPO/RTO, kiểm thử xuất/nhập Supabase Storage staging và diễn tập khôi phục thật.
- Rollback: revert riêng commit tài liệu nếu cần; mã P0 có thể rollback bằng revert PR #57, không cần migration.
- Việc tiếp theo: tiếp tục PR #51 đồng bộ tài khoản; xử lý P0 CV Storage staging sau khi có quy trình xuất dữ liệu fixture được phê duyệt; tiếp tục P1–P3 và P4–P8 theo roadmap.
