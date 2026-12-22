# Quy trình rollback Hưng Yên Jobs

## Mục tiêu

Khôi phục phiên bản GitHub Pages đã biết tốt khi phát hành mới gây lỗi. Rollback ứng dụng không xóa CV, hồ sơ ứng tuyển hoặc dữ liệu Supabase.

## Diễn tập trước phát hành

Workflow Validate trên PR dựng lại artifact từ đúng `origin/main` trong worktree tạm, chạy `build-pages.mjs` và `verify-pages-artifact.mjs`. Đây là kiểm chứng khả năng dựng lại artifact, không deploy và không thay đổi production.

## Rollback production có kiểm soát

1. Dừng phát hành mới; ghi nhận URL deployment, deployed SHA, run ID và release/tag đang hoạt động.
2. Chọn SHA main gần nhất đã được xác minh tốt, không chọn branch hoặc artifact không có manifest.
3. Mở GitHub Actions → workflow `Validate and deploy Hưng Yên Jobs to GitHub Pages`; chọn `Run workflow` tại đúng SHA đã biết tốt.
4. Xác nhận Validate thành công trước khi job deploy chạy. Không sửa branch protection hoặc bỏ qua required checks.
5. Đối chiếu deployment metadata, commit SHA và URL Pages sau deploy; kiểm tra trang chủ, app, assets, đăng nhập mock và Service Worker.
6. Nếu rollback thất bại, dừng thao tác và quay về bước xác minh; không tự xóa release/tag hoặc dữ liệu Supabase.
7. Ghi thời điểm, SHA trước/sau, run ID, lỗi, kết quả và quyết định khôi phục phiên bản mới.

## Giới hạn hiện tại

Chưa thực hiện rollback production. PR #65 chỉ kiểm tra khả năng dựng lại artifact từ main trong CI. Không dùng workflow dispatch trên main để thử nghiệm vì thao tác đó có thể deploy production. Diễn tập deploy/rollback phải diễn ra trên Pages staging độc lập trước khi cho phép phát hành.

## Điều kiện đóng gate

- Artifact hiện tại và artifact rollback đều có release manifest hợp lệ.
- 5/5 workflow bắt buộc đạt trên cùng SHA.
- Xác minh deployed SHA sau deploy.
- Có người chịu trách nhiệm và phương án dừng/khôi phục rõ ràng.
- Không phát hành nếu thiếu backup/restore CV staging, RPO/RTO hoặc kiểm thử iOS/VoiceOver bắt buộc.


## Tương thích artifact main cũ

Main tại SHA `b22710116ab8875b82ea11f90e8b1d2bdc4d80f7` chưa tạo `release-manifest.json`. Vì vậy diễn tập rollback dựng lại artifact main bằng build script lịch sử, sau đó dùng `scripts/verify-rollback-artifact.mjs` để xác minh các điểm vào `index.html`, `app.html`, `sw.js` và loại trừ thư mục/tệp riêng tư. Không dùng verifier release mới cho artifact cũ chưa có manifest.
