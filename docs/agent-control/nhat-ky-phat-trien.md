# Nhật ký phát triển — Web tuyển dụng

## 21/12/2026 — 11:06 GMT+7

- **Mục tiêu:** Bổ sung hỗ trợ Windows High Contrast / Forced Colors cho giao diện tuyển dụng; giữ nguyên luồng dữ liệu, không thay đổi backend hoặc cấu hình production.
- **Repository:** `infiniti-money/Web-tuyen-dung`.
- **SHA main trước lượt:** `2072ce5fc0a9fed815c2d3a711a1176e665cd936`.
- **Nhánh:** `feat/p1-forced-colors-accessibility-20261221`.
- **SHA nhánh sau các thay đổi mã:** `a87f6faa850e09cd47c8f401c33d3fa33b758ddb` (trước commit nhật ký).
- **PR:** [#55 — P1: Hỗ trợ chế độ tương phản cao của hệ điều hành](https://github.com/infiniti-money/Web-tuyen-dung/pull/55), Draft, đang mở.
- **Vai trò logic thực sự tham gia:** A01 Điều phối; A03 Kiến trúc; A06 UI; A07 Frontend; A18 Hiệu năng/SEO; A19 Kiểm thử; A20 Accessibility; A21 CI/CD; A22 Review; A24 Tài liệu. Đây là vai trò logic trong một lượt làm việc, không phải các tiến trình AI độc lập.
- **Tệp thay đổi:**
  - `src/accessibility-forced-colors.css`: bổ sung màu hệ thống Canvas, CanvasText, LinkText, ButtonFace, ButtonText, Field, FieldText và Highlight; giữ viền, trạng thái focus, trường nhập và thông báo rõ ràng trong forced-colors.
  - `app.html`: nạp stylesheet trợ năng bổ sung.
  - `scripts/build-pages.mjs`: đưa stylesheet vào danh sách tài nguyên public được cho phép.
  - `tests/forced-colors.test.mjs`: thêm kiểm thử stylesheet, màu hệ thống, focus và đóng gói.
  - `.github/workflows/validate.yml`: thêm lệnh chạy bộ kiểm thử mới.
- **Quyết định kỹ thuật:** Tách stylesheet riêng để không ghi đè thiết kế Liquid Glass hiện hữu; chỉ kích hoạt trong `@media (forced-colors: active)`; không thay đổi dữ liệu, API, secrets hoặc dịch vụ.
- **Lỗi/nguyên nhân:** Không ghi nhận lỗi mã đã xác minh. Các đường dẫn `docs/agent-control/nhat-ky-phat-trien.md`, `ROADMAP.md` và `SESSION-HANDOFF.md` ở root không tồn tại trên main; dùng roadmap hiện hữu tại `docs/agent-control/roadmap.md`.
- **Kiểm thử:** Đã thêm test mới và gắn vào workflow. Chưa chạy cục bộ trong môi trường này; CI trên SHA nhánh chưa có kết quả tại thời điểm ghi.
- **CI:** PR #55 đã tạo trên head `2bc65cc52289fdb5352f89303b7257f9c18a8326`; truy vấn workflow pull_request tại thời điểm 11:08 GMT+7 chưa trả run nào. CI đang chờ, không tuyên bố đạt.
- **Phần chưa kiểm thử:** Windows High Contrast thực tế, NVDA/VoiceOver, trình duyệt và thiết bị iOS; không có staging/production test.
- **Rủi ro:** Trình duyệt hoặc hệ điều hành có thể ánh xạ system colors khác nhau; một số thành phần có CSS riêng cần rà soát trong kiểm thử trực quan.
- **Rollback:** Revert PR/commit của nhánh này; hoặc bỏ link stylesheet khỏi `app.html` và mục đóng gói trong `scripts/build-pages.mjs`. Không cần migration hay thao tác dữ liệu.
- **Bàn giao sau tạo PR:** Draft PR #55 đã mở, 7 tệp thay đổi, 7 commit trên nhánh. PR API ban đầu trả `mergeable: false`; chưa kết luận xung đột, cần kiểm tra lại sau khi GitHub tính toán trạng thái.
- **Việc tiếp theo:** Chờ workflow đúng SHA, đọc log test và kiểm tra mergeability; nếu đạt thì tiếp tục review. Không merge vào main trong lượt này vì main có workflow GitHub Pages tự triển khai.

## 21/12/2026 — Bổ sung kiểm thử đóng gói P1

- **Mục tiêu:** Đồng bộ kiểm thử smoke với tài nguyên CSS trợ năng mới để tránh kiểm thử build thất bại do danh sách allowlist cũ.
- **SHA trước:** `52e23b00651c955406f671a80f445a622a7e7a97`.
- **SHA sau:** `7aa5b7e199d1ff6f505e192b369769f5449f9a42`.
- **Nhánh/PR:** `feat/p1-forced-colors-accessibility-20261221`, PR #55 (Draft).
- **Vai trò logic tham gia:** A01 Điều phối; A03 Kiến trúc; A07 Frontend; A19 Kiểm thử; A20 Accessibility; A21 CI/CD; A22 Review; A24 Tài liệu.
- **Tệp:** `tests/smoke.test.mjs` — cập nhật danh sách tệp trong `dist/src` để bao gồm `accessibility-forced-colors.css`.
- **Nguyên nhân:** Smoke test kiểm tra danh sách thư mục build theo phép so sánh chính xác; thêm stylesheet vào allowlist mà không cập nhật kỳ vọng sẽ làm test hiện hữu báo sai.
- **Kiểm thử:** Đã đối chiếu nội dung test, build allowlist và danh sách tệp thực tế được khai báo. Chưa chạy Node/build cục bộ trong lượt này.
- **CI đúng SHA:** Truy vấn workflow runs theo event `pull_request` và combined status cho SHA mới chưa trả run/status; chưa có bằng chứng CI đạt.
- **Trạng thái PR:** PR #55 vẫn mở Draft; GitHub snapshot trả `mergeable: false` tại lần đọc mới nhất. Chưa kết luận có xung đột; cần chờ GitHub tính toán và kiểm tra lại.
- **Rollback:** Revert commit `7aa5b7e` nếu thay đổi kỳ vọng smoke không phù hợp; giữ nguyên các thay đổi trợ năng trước đó.
- **Tiếp theo:** Cần workflow run đúng SHA, Node test + build, xác minh trình duyệt forced-colors và cập nhật trạng thái PR. Không merge hoặc phát hành khi thiếu bằng chứng.

## 21/12/2026 — Rà soát đường chạy CI PR

- **SHA nhánh mới nhất:** `8182e239e869e457e14e82b6a3f1c5c12178149f`.
- **Phát hiện:** Workflow `Validate recruitment website` trên main chưa gọi `tests/forced-colors.test.mjs`; workflow PR lấy định nghĩa từ base, nên chỉ thêm lệnh vào bản workflow của PR không đủ để bảo đảm test riêng được chạy ngay trên PR.
- **Khắc phục:** Đưa assertion forced-colors trực tiếp vào `tests/smoke.test.mjs`, là bộ test được workflow base hiện tại gọi. Giữ test riêng và cập nhật workflow nhánh để sau khi tích hợp vẫn có test độc lập.
- **CI đã quan sát trên SHA trước đó:** Run #201 của workflow “Validate and deploy Hưng Yên Jobs to GitHub Pages” có job validate thành công; log checkout merge ref `91439d0cd11599db7421e4b75e4eedaac56f0fcf` (PR head trước đó `fba6e9f6f7e24ed1698615fbc42b122be1db051b`), smoke test 56/56 đạt, job deploy bị skipped. Đây không phải bằng chứng CI của SHA mới `8182e239`.
- **Browser QA:** Run #96 cài Playwright/Chromium thành công; bước kiểm thử viewport đang chạy tại lần truy vấn gần nhất. Chưa có kết luận.
- **CI đúng SHA mới:** Chưa thấy workflow run hoặc combined status cho `8182e239e869e457e14e82b6a3f1c5c12178149f`.
- **Mergeability:** PR #55 được GitHub báo `mergeable: true` ở lần đọc gần nhất; vẫn Draft và chưa merge.
- **Giới hạn:** Chưa kiểm trực quan Windows High Contrast hoặc screen reader; chưa có xác minh production.
- **Bước tiếp:** Đối chiếu run mới nhất của PR #55 và kết quả Browser QA; chỉ nâng trạng thái khi đúng SHA và đầy đủ check bắt buộc. Không merge/phát hành ở trạng thái hiện tại.
