# Nhật ký phát triển — Web tuyển dụng

## 21/12/2026 22:57 GMT+7 — Đối chiếu main, CI và lập bàn giao

- Vai trò logic thực sự tham gia trong lượt: A01 Điều phối; A02 Roadmap; A03 Kiến trúc; A17 Bảo mật; A19 Kiểm thử; A21 CI/CD; A22 Review; A24 Tài liệu. Đây là phân vai trách nhiệm trong một lượt, không phải các tiến trình AI độc lập.
- Mục tiêu: đọc trạng thái main, SHA, AGENTS.md, registry A01–A24, roadmap, PR liên quan và CI đúng SHA; lưu lịch sử nối tiếp và không tác động production.
- Repository: `infiniti-money/Web-tuyen-dung`. Main trước lượt: `27677045c2a8775a867c25b7fce7e1a135dee02f`. Main không bị thay đổi trong lượt. Nhánh bàn giao: `chore/agent-control-log-20261221-2257`, tạo từ đúng SHA main nêu trên.
- Main hiện đã chứa các thay đổi P3 bảo vệ hồ sơ/CV và P4 lịch phỏng vấn/xung đột revision; commit gần nhất ghi nhận hợp nhất PR #61. PR #61 đã merge vào main tại SHA hiện tại.
- Trạng thái PR:
  - #46 còn mở Draft, head `8f1f26f5e9273fa87caa30911d8ace480975c457`, base SHA cũ `ad1b1a3181a8f5f67607c9e807c8a49da900e196`; API báo `mergeable=false`. Không merge; cần cập nhật base và đánh giá lại diff/xung đột.
  - #49 còn mở Draft, head `9c1be8ca79230452954bc939743b002cb2253d6b`, base SHA cũ `2072ce5fc0a9fed815c2d3a711a1176e665cd936`; cần đồng bộ base trước khi xét tích hợp.
  - #51 đã đóng/merged vào nhánh tích hợp `integration/p0-p8-20261221`, không phải main. Không coi đây là thay đổi đã có trên main.
  - #52 còn mở Draft, tiếp tục là kiểm thử PWA offline; cần xác minh CI đúng head và kiểm thử trình duyệt.
  - #56 còn mở Draft, head `e8b2eae99071f5a4b330521ab53c1eb140756bfd`, base SHA cũ `2072ce5fc0a9fed815c2d3a711a1176e665cd936`; cần cập nhật base, xác minh CI đúng SHA và đánh giá migration/index trước khi tích hợp.
- CI main đúng SHA `27677045c2a8775a867c25b7fce7e1a135dee02f`: workflow `Validate recruitment website` run `50840005838` kết luận success; workflow `Validate and deploy Hưng Yên Jobs to GitHub Pages` run `50840006047` kết luận success. Combined commit status không có status context riêng. Đây là kết quả workflow theo đúng SHA; chưa suy ra kiểm thử thiết bị thật, staging đầy đủ hoặc nghiệm thu phát hành P0–P8.
- Tệp tạo mới trong lượt: `docs/agent-control/nhat-ky-phat-trien.md`. Tệp dự kiến cập nhật: `docs/agent-control/roadmap.md`.
- Lỗi/chặn: tìm `docs/agent-control/SESSION-HANDOFF.md` trả 404; chưa tìm thấy tệp bàn giao ở đường dẫn này. Tệp nhật ký cũng chưa tồn tại tại đường dẫn chuẩn nên tạo mới. Không có lỗi ghi nhánh ở bước tạo nhánh.
- Quyết định kỹ thuật: không merge các PR cũ khi base SHA lệch; không ghi trực tiếp main vì push main kích hoạt workflow Pages. Ghi nhật ký trên nhánh riêng và mở Draft PR để không kích hoạt production. Không chạy migration, không thay secrets, không gửi thông báo thật, không truy cập dữ liệu production.
- Kiểm thử thực hiện: xác minh metadata repository và quyền push; đọc AGENTS.md, registry A01–A24, roadmap; đọc trạng thái PR #46/#49/#51/#56/#61; truy vấn workflow runs và combined status của main đúng SHA. Chưa chạy Node/Playwright/SQL cục bộ trong lượt này.
- Rủi ro/chưa kiểm thử: chưa có bằng chứng Supabase Storage staging, snapshot nguyên tử CV, RPO/RTO; chưa có EXPLAIN ANALYZE/P50/P95 trên dữ liệu đại diện; chưa kiểm thử screen reader/thiết bị thật; chưa xác minh toàn bộ required checks/ruleset do chưa đọc được branch protection bằng kết nối hiện tại.
- Rollback: nhánh này chỉ chứa tài liệu; có thể đóng PR hoặc revert commit tài liệu, không cần migration và không ảnh hưởng dữ liệu ứng dụng.
- Việc tiếp theo: đồng bộ base cho #46/#49/#52/#56 theo từng nhánh, giải quyết xung đột an toàn, chạy CI trên head mới; ưu tiên hoàn thiện P0 phục hồi CV và kiểm thử P1–P8 còn thiếu. Chỉ merge khi đúng SHA, checks bắt buộc đạt và đã xác minh quy trình Pages.
