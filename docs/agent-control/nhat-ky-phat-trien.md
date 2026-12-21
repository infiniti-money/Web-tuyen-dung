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


## 21/12/2026 16:58 GMT+7 — Đối chiếu CI, PR và bàn giao lượt tự động
- Vai trò logic thực sự tham gia: A01 điều phối; A03 kiến trúc/đối chiếu; A17 an toàn; A19 kiểm thử; A21 CI; A24 tài liệu. Đây là phân vai trong một lượt, không phải 24 tiến trình độc lập.
- Mục tiêu: đọc `main`, SHA cơ sở, `AGENTS.md`, roadmap, nhật ký, PR mở và workflow đúng head SHA; tiếp tục công việc độc lập khi không có quyền truy cập sandbox dự án.
- Main trước/sau: `2072ce5fc0a9fed815c2d3a711a1176e665cd936` theo base SHA PR đang mở; không thay đổi trong lượt này. `AGENTS.md` được đọc từ main, blob `378da4129d4ca18d23092f4d297b9ceb90b50373`; roadmap main được đọc, blob `8fd2ec586825d733ccce4979775273fc6a159dca`. Nhật ký chưa có trên main (404); bản đang tiếp nối ở nhánh PR #57.
- Nhánh bàn giao: `dev/p0-cv-backup-restore-20261221`; SHA trước lượt `1603a4584019c47a6d6ae4adbc15dc4d2f10e39c`.
- PR #57: head `1603a4584019c47a6d6ae4adbc15dc4d2f10e39c`; 4 workflow đúng SHA đều PASS: Validate website run `50765247104`, Pages validation run `50765247151`, PostgreSQL staging run `50765247262`, agent configuration run `50765247093`. Deploy Pages được bỏ qua theo điều kiện PR. PR vẫn Draft, chưa merge.
- PR #50: head `d18a231d73a580e0383884ca7a4c6f8db2a4c622`; 5 workflow đúng SHA đều PASS: agent config `50735669809`, validate `50735669800`, Pages validation `50735669835`, Browser QA `50735669888`, PostgreSQL staging `50735669870`. Một lần chạy ở SHA cũ `48ce517...` thất bại tại smoke test do điểm neo tìm hàm `note()` không khớp; không coi là lỗi head hiện tại.
- PR #55: head `31caeb2513095b4a7c67dc3114fc6493cc82340b`; 5 workflow đúng SHA đều PASS: agent config `50728825531`, validate `50728825571`, Pages validation `50728825593`, Browser QA `50728825591`, PostgreSQL staging `50728825675`. Chưa có kiểm tra Windows High Contrast/NVDA/VoiceOver trên thiết bị thật.
- PR mở còn gồm #46, #49, #50, #51, #52, #53, #54, #55, #56, #57; không tự đóng/gộp các nhánh độc lập.
- Công cụ ProductOS báo không có dự án được cấp trong workspace; không thể mở sandbox để sửa mã/chạy test cục bộ trong lượt này. GitHub API đọc/ghi repository khả dụng; đã cập nhật tài liệu bàn giao trên nhánh PR #57, không ghi vào main.
- Tệp dự kiến cập nhật: `docs/agent-control/roadmap.md` và `docs/agent-control/nhat-ky-phat-trien.md`; chỉ nối thêm, không xóa lịch sử.
- Lỗi/chặn: không xác minh được branch protection/required checks bằng quyền hiện tại; không bypass. Không thực hiện merge, deploy production, migration, thay secrets hoặc thao tác dữ liệu.
- Quyết định: giữ PR #57 Draft; tiếp tục tách biệt PR theo phạm vi; xác minh CI theo đúng head SHA, không suy diễn deploy từ job validation.
- Rủi ro còn lại: PR #57 backup CV chỉ xử lý thư mục đã xuất/cô lập, chưa tích hợp Supabase Storage, snapshot nguyên tử, lịch backup, RPO/RTO hoặc diễn tập phục hồi thật. PR #55 chưa test công nghệ hỗ trợ/thiết bị thật.
- Rollback: revert riêng commit tài liệu vừa tạo trên nhánh PR #57; không cần migration. Mã CV rollback bằng revert PR #57.
- Việc tiếp theo: tiếp tục PR #51 đồng bộ tài khoản và PR #46 toàn vẹn CV; bổ sung kiểm thử staging Storage có phê duyệt; tiếp tục P4–P8 theo roadmap.


## 21/12/2026 20:59 GMT+7 — Đối chiếu tự động P0–P8 và CI đúng SHA
- Vai trò logic thực sự tham gia trong lượt: A01 điều phối; A02 kiến trúc; A03 đối chiếu repository; A11 CV; A12 phiên/tài khoản; A17 an toàn; A19 kiểm thử; A21 CI; A22 GitHub; A24 bàn giao. Đây là phân vai trong một lượt, không phải 24 tiến trình độc lập.
- Mục tiêu: đọc main, SHA, AGENTS.md, roadmap, nhật ký, PR mở và CI theo đúng head SHA; tiếp tục P0 và ghi nhận chính xác trạng thái tích hợp.
- Main: xác minh commit 2072ce5fc0a9fed815c2d3a711a1176e665cd936 qua GitHub; không tạo commit lên main. AGENTS.md trên main có blob 378da4129d4ca18d23092f4d297b9ceb90b50373; roadmap main có blob 8fd2ec586825d733ccce4979775273fc6a159dca. Nhật ký không tồn tại trên main (GitHub trả 404); tiếp tục ghi tại nhánh PR #57.
- PR #51: mở Draft, base main 2072ce5fc0a9fed815c2d3a711a1176e665cd936, head fe272286b1469acd7d89e8d63bb07d07d2365662. CI pull_request đúng SHA có 5 workflow completed/success: Browser QA run 50806112033; Agent configuration 50806111796; Validate website 50806111790; Pages validation 50806112092; PostgreSQL staging 50806111978. Không suy diễn deploy production từ job Pages validation; PR vẫn Draft, chưa merge.
- PR #57: mở Draft, base main 2072ce5fc0a9fed815c2d3a711a1176e665cd936, head 33d36378df48d4de89f536402a04258665b8629e. CI pull_request đúng SHA có 4 workflow completed/success: Pages validation run 50775435020; Agent configuration 50775435052; PostgreSQL staging 50775434867; Validate website 50775434860. Đây là backup/verify/restore cho thư mục CV đã xuất và fixture; không phải kiểm thử Supabase Storage thật.
- PR #46: vẫn mở Draft, head 8f1f26f5e9273fa87caa30911d8ace480975c457, nhưng base SHA ad1b1a3181a8f5f67607c9e807c8a49da900e196 khác main hiện tại. Chưa cập nhật base hoặc merge; cần xử lý base drift an toàn và xác minh CI mới.
- PR #49: vẫn mở Draft, base main hiện tại, head 9c1be8ca79230452954bc939743b002cb2253d6b. PR #56, #57 cũng đang mở Draft theo danh sách PR gần đây.
- Lỗi/chặn: không có sandbox dự án được cấp trong lượt này nên không chạy Node/Playwright cục bộ. Chưa xác minh branch protection/required checks bằng endpoint chuyên dụng; không bypass. Không có thay đổi mã runtime hoặc dữ liệu production trong lượt này.
- Quyết định: ghi nhận CI theo từng SHA riêng; không gộp kết quả giữa PR. Giữ các PR Draft; không merge vì PR #46 base drift và chưa xác minh đầy đủ required checks. Không chạy migration production, không thay secrets, không gửi thông báo thật, không phát sinh dịch vụ trả phí.
- Rủi ro/chưa kiểm thử: PR #57 chưa có snapshot nguyên tử, lịch backup, RPO/RTO, Supabase Storage staging hoặc diễn tập phục hồi thật. PR #51 chưa có xác nhận tài khoản staging thật và các lỗi RPC/mạng. PR #46 cần đồng bộ base. Các PR UI chưa thay thế kiểm thử screen reader/thiết bị thật.
- Rollback: lượt này chỉ cập nhật nhật ký/roadmap trên nhánh PR #57; revert hai commit tài liệu mới nếu cần, không cần migration. Mã các PR độc lập có thể revert riêng theo PR tương ứng.
- Việc tiếp theo: xử lý base drift PR #46 trên nhánh riêng, xác minh CI mới; tiếp tục mở rộng P0 đồng bộ tài khoản và CV; tiếp tục P1–P8 theo roadmap, ưu tiên code/test độc lập trước khi cân nhắc tích hợp.
