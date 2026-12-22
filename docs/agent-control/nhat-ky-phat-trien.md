# Nhật ký phát triển — Web tuyển dụng

## 21/12/2026 18:04 GMT+7 — P0: kiểm thử hồi quy đồng bộ tài khoản

- Vai trò logic thực sự tham gia trong lượt: A01 điều phối; A02 kiến trúc; A07 giao diện tài khoản; A12 luồng phiên; A19 kiểm thử; A21 CI; A22 GitHub; A24 bàn giao. Đây là phân vai công việc trong một lượt, không phải 24 tiến trình độc lập.
- Mục tiêu: tiếp tục PR #51, kiểm thử kết quả truy vấn đồng bộ yêu thích khi tài khoản thay đổi trong lúc truy vấn bất đồng bộ đang chờ; bảo đảm đăng xuất xóa dữ liệu ghim khỏi giao diện.
- Main trước/sau: `2072ce5fc0a9fed815c2d3a711a1176e665cd936`, không thay đổi. Đã đọc `AGENTS.md` (blob `378da4129d4ca18d23092f4d297b9ceb90b50373`) và roadmap main (blob `8fd2ec586825d733ccce4979775273fc6a159dca`).
- Nhánh: `dev/account-sync-20261213`. Commit mã kiểm thử ban đầu: `cfa49dab00b2561408b453ac5731dbcc02807382`.
- PR: #51 — P0 bảo vệ đồng bộ tài khoản bất đồng bộ; vẫn Draft, chưa merge.
- Tệp mới ban đầu: `tests/account-sync-race.test.mjs`. Hai ca kiểm thử dùng hàm `syncSavedAccount()` trích trực tiếp từ `src/app.js`.
- CI ban đầu: SHA `b7b8a24239b0c28e2f1d7e336a89c96e2fdd4f6d` có 5 workflow pull_request hoàn tất success: Validate website, Browser QA, PostgreSQL staging, Agent configuration và Pages validation. Tuy nhiên workflow Validate lúc đó chưa gọi file test hồi quy mới; vì vậy 5/5 không chứng minh các ca mới đã chạy.
- Lỗi/chặn: không có lỗi ghi GitHub; lượt này không có sandbox dự án để chạy Node/Playwright cục bộ.
- Quyết định: mở rộng kiểm thử hồi quy riêng, thêm lệnh chạy rõ ràng vào workflow chính; không sửa RLS/RPC, không ghi production.
- Rollback: revert các commit của lượt trên nhánh PR #51; không cần migration.

## 21/12/2026 19:00 GMT+7 — P0: đưa kiểm thử race vào CI

- Vai trò logic thực sự tham gia: A01 điều phối; A03 kiến trúc; A07 frontend; A12 luồng phiên; A19 kiểm thử; A21 CI; A22 GitHub; A24 tài liệu. Không có 24 tiến trình độc lập.
- Mục tiêu: sửa độ phủ kiểm thử PR #51 sau khi phát hiện test hồi quy tồn tại nhưng workflow chính chưa thực thi test đó.
- SHA main trước/sau: `2072ce5fc0a9fed815c2d3a711a1176e665cd936`, không thay đổi.
- Nhánh: `dev/account-sync-20261213`; head trước lượt: `b7b8a24239b0c28e2f1d7e336a89c96e2fdd4f6d`.
- PR: [#51](https://github.com/infiniti-money/Web-tuyen-dung/pull/51), vẫn mở Draft.
- Tệp thay đổi:
  - `tests/account-sync-race.test.mjs`: làm rõ harness `new Function` và thêm ca đăng xuất khi truy vấn còn chờ; hiện có ba ca: chuyển A→B, đăng xuất trong lúc chờ, và phiên đã đăng xuất.
  - `.github/workflows/validate.yml`: thêm `node --test tests/account-sync-race.test.mjs` vào workflow Validate recruitment website.
  - `docs/agent-control/nhat-ky-phat-trien.md`: ghi nối tiếp lịch sử lượt này.
  - `docs/agent-control/roadmap.md`: cập nhật gate P0 và bằng chứng CI.
- Commit mã/test: `9a18c55f38d35dee196ac956017428d0cec0eab6`.
- Commit workflow: `b22b3eec0b4746a1ac0dac099c73662138538bd8`.
- Kiểm thử: chưa chạy cục bộ vì không có sandbox dự án. Workflow mới sẽ chạy test trên SHA mới; chưa có kết quả CI tại thời điểm ghi. Không tuyên bố PASS.
- Lỗi/nguyên nhân phát hiện: test ban đầu không nằm trong danh sách lệnh của `.github/workflows/validate.yml`; vì vậy CI thành công trước đó không bao phủ test mới. Ca logout ban đầu chỉ khởi tạo null, không mô phỏng logout trong lúc request pending.
- Quyết định: thêm ca race logout thực sự và nối test vào workflow; giữ dữ liệu giả lập, không gọi mạng.
- Rủi ro/chưa kiểm thử: chưa mô phỏng chuỗi truy vấn bookmark có upsert; chưa kiểm tra browser thực, role employer/admin, lỗi mạng hoặc RPC đã gửi.
- Rollback: revert hai commit mã/test và workflow trên nhánh PR #51; không cần migration hoặc thay đổi dữ liệu.
- Việc tiếp theo: lấy head SHA mới, xác minh CI đúng SHA và sửa theo log nếu có lỗi; mở rộng test chuỗi upsert; tiếp tục PR #46/#49 và các mục P1–P8 độc lập.


## 21/12/2026 19:59 GMT+7 — Đối chiếu CI và trạng thái PR P0

- Vai trò logic thực sự tham gia: A01 điều phối; A02 kiến trúc; A03 kiến trúc hệ thống; A07 frontend; A11 CV; A12 phiên/tài khoản; A19 kiểm thử; A21 CI; A22 review; A24 tài liệu. Đây là phân vai công việc trong lượt, không phải 24 tiến trình độc lập.
- Mục tiêu: đọc lại main, AGENTS.md, registry, roadmap, bàn giao; đối chiếu PR đang mở và CI theo đúng head SHA; cập nhật bàn giao không suy diễn trạng thái.
- Main: 2072ce5fc0a9fed815c2d3a711a1176e665cd936; không có commit main mới trong kết quả tìm 10 commit gần nhất. AGENTS.md blob 378da4129d4ca18d23092f4d297b9ceb90b50373; roadmap main blob 8fd2ec586825d733ccce4979775273fc6a159dca. Registry A01–A24 đã được đọc.
- PR #51 vẫn mở Draft, base main SHA 2072ce5fc0a9fed815c2d3a711a1176e665cd936, head dev/account-sync-20261213 SHA 8fd03a4eab44b666afccccac5c3286527494ec26. PR API báo mergeable=true, nhưng chưa chuyển Ready hoặc merge.
- CI đúng SHA PR #51: 5 workflow hoàn tất success — Agent configuration run 50796136348; Validate website 50796136676; Pages validation 50796136315; Browser QA 50796136625; PostgreSQL staging 50796136346. Đây là kết quả workflow PR; không đồng nghĩa đã phát hành production.
- Đối chiếu PR khác: #46 mở Draft, head 8f1f26f5e9273fa87caa30911d8ace480975c457; #49 mở Draft, head 9c1be8ca79230452954bc939743b002cb2253d6b; #56 mở Draft, head e8b2eae99071f5a4b330521ab53c1eb140756bfd; #57 mở Draft, head 33d36378df48d4de89f536402a04258665b8629e. PR #46/#49/#51 vẫn mở như chỉ đạo; không thay đổi các nhánh đó trong lượt này.
- Phát hiện: tests/account-sync-race.test.mjs được gọi trực tiếp trong .github/workflows/validate.yml theo diff PR #51; workflow Validate mới đã bao gồm bộ test race, khác với CI SHA cũ trước khi nối test.
- Lỗi/chặn: docs/agent-control/nhat-ky-phat-trien.md không tồn tại trên main (404), nhưng tồn tại trên nhánh PR #51; package.json cũng không được tìm thấy tại root main qua API file (404), không suy diễn repository rỗng. ProductOS không có project được cấp quyền nên không có sandbox để chạy Node/Playwright cục bộ. Không có lỗi CI trên SHA #51 hiện tại.
- Quyết định: chỉ ghi nhận 5/5 workflow PR #51 success; giữ Draft, không merge vì chưa xác minh branch protection/required checks và chưa có sandbox để chạy độc lập. Không tạo tiến trình/lịch mới, không chạm production, secrets hoặc dịch vụ trả phí.
- Rủi ro/chưa kiểm thử: test harness mô phỏng race bằng Promise và không thay thế browser thật; chưa kiểm thử tài khoản staging thật, upsert bookmark trong nhiều request, lỗi RPC/mạng và screen reader. PR #46 chỉ xử lý thư mục CV xuất/cô lập, chưa chứng minh backup Supabase Storage, snapshot nguyên tử, RPO/RTO.
- Rollback: cập nhật tài liệu là commit độc lập trên nhánh PR #51; có thể revert commit tài liệu gần nhất, không cần migration. Không thay đổi mã runtime trong lượt này.
- Việc tiếp theo: mở rộng test chuỗi A→B→A và upsert; kiểm tra logs chi tiết nếu workflow mới phát sinh; xử lý base drift PR #46; bổ sung hướng dẫn README #49; tiếp tục P1–P8 ở nhánh độc lập khi có sandbox/code path phù hợp.

## 21/12/2026 21:09 GMT+7 — P0 A→B→A và lỗi RPC; đối chiếu PR
- Vai trò logic tham gia trong lượt này: A01 điều phối, A11 luồng tài khoản, A17 bảo mật phiên, A19 kiểm thử hồi quy, A21 CI, A24 bàn giao. Đây là vai trò logic trong một lượt, không phải 24 tiến trình độc lập.
- Main đã đọc theo AGENTS.md: `2072ce5fc0a9fed815c2d3a711a1176e665cd936`. AGENTS.md blob `378da4129d4ca18d23092f4d297b9ceb90b50373`; roadmap main blob `8fd2ec586825d733ccce4979775273fc6a159dca`.
- PR #46: head `8f1f26f5e9273fa87caa30911d8ace480975c457`, base main, base SHA lưu trên PR `ad1b1a3181a8f5f67607c9e807c8a49da900e196`; compare base cũ → main: main ahead 2, behind 0; compare base cũ → head PR: ahead 27, behind 0; GitHub hiện trả `mergeable: true`. Đây là base reference cũ, không phải bằng chứng conflict hiện hành. Chưa retarget hoặc merge.
- PR #57: head `d8b3a72ecef04c6687af834aa3fb02860f8b52ec`, base SHA `2072ce5fc0a9fed815c2d3a711a1176e665cd936`; GitHub hiện trả `mergeable: true`. Nguyên nhân trạng thái `mergeable: false` trước đây không còn tái hiện; không có bằng chứng conflict hiện hành.
- PR #51: nhánh `dev/account-sync-20261213`, SHA trước `fe272286b1469acd7d89e8d63bb07d07d2365662`. Đã bổ sung hai ca vào `tests/account-sync-race.test.mjs`: chuỗi A → B → A với ba request trì hoãn hoàn tất đảo thứ tự, và lỗi RPC `42501` phải giữ `syncedAccount=null`, cho phép thử lại sau khi lỗi hết. Commit mã/test: `3057a9d99c412e1f1eb2dee398745443e7015918`.
- CI trước thay đổi trên PR #51: 5 workflow pull_request completed/success tại head `fe272286...`; CI SHA mới `3057a9d9...` chưa được xác nhận tại thời điểm ghi. Không có sandbox ProductOS được cấp cho repository trong lượt này; chưa chạy Node/Playwright cục bộ.
- Quyết định: chỉ cập nhật kiểm thử, không đổi logic runtime; workflow validate hiện đã gọi `node --test tests/account-sync-race.test.mjs`. Không retarget PR #46 vì base đã là main và compare cho thấy không behind; không merge PR #46/#51/#57 khi CI mới và gate chưa đủ.
- P1–P8: roadmap main đã đọc; lượt này chưa thay mã Liquid Glass, truy vấn/RLS, phỏng vấn, PDF, dashboard, PWA/SEO. Đây là phần việc tiếp theo, không tuyên bố hoàn thành.
- Rủi ro/chưa kiểm thử: chưa chạy hai test mới, chưa kiểm tra browser thực hoặc RPC staging; harness kiểm thử hàm đồng bộ trích từ `src/app.js`, không thay thế E2E Supabase. Chưa truy vấn được branch protection/required checks qua endpoint chuyên dụng. Không có thay đổi production, secrets, migration hoặc dịch vụ trả phí.
- Rollback: revert commit `3057a9d99c412e1f1eb2dee398745443e7015918` trên nhánh PR #51; không cần thay đổi dữ liệu.
- Việc tiếp theo: xác minh CI đúng SHA mới; nếu fail sửa trên cùng nhánh. Sau đó phát triển nhánh độc lập P1 Liquid Glass và P2/P3 hiệu năng/RLS/bảo mật, tiếp tục P4–P8 theo roadmap.

- Bổ sung xác minh CI sau khi commit mã: workflow Validate recruitment website run 50818870190 PASS; log xác nhận chạy `node --test tests/account-sync-race.test.mjs`, cả hai ca mới PASS, bộ test của workflow báo `# pass 63`, `# fail 0`. Agent configuration run 50818870300 PASS; Pages validation run 50818870288 PASS; Browser QA run 50818870280 và PostgreSQL staging run 50818870297 còn chạy tại lần truy vấn cuối. Không tuyên bố 5/5 hoàn tất.


## 21/12/2026 21:58 GMT+7 — Đối chiếu main, PR và CI; bàn giao tiếp nối

- **Vai trò logic thực sự tham gia:** A01 Điều phối; A02 Quản lý roadmap; A03 Kiến trúc; A07 Frontend; A17 Bảo mật và quyền riêng tư; A19 Kiểm thử đơn vị; A20 E2E/accessibility; A21 CI/CD; A22 Review; A24 Tài liệu. Đây là các vai trò logic phối hợp trong một lượt, không phải các tiến trình độc lập.
- **Main trước/sau:** `2072ce5fc0a9fed815c2d3a711a1176e665cd936`; main không thay đổi trong lượt.
- **Đã đọc:** `AGENTS.md`, `README.md`, `docs/agent-control/registry.json`, `docs/agent-control/roadmap.md`, `docs/ROADMAP-V2-2026.md`, `src/app.js`, `tests/smoke.test.mjs`, danh sách workflow hiện hành và metadata PR #46/#49/#51.
- **Nhánh:** `dev/account-sync-20261213`; PR #51 tiếp tục là nhánh công việc P0 ưu tiên. Bản ghi này bổ sung vào nhật ký đang tồn tại trên nhánh, không ghi đè lịch sử cũ.
- **PR #51:** đang mở Draft, base SHA `2072ce5fc0a9fed815c2d3a711a1176e665cd936`, head SHA trước lượt ghi nhật ký `cb530759351fd035cbb94d94064f5bffc792933a`. Nội dung PR có các bảo vệ phiên/định danh trong đồng bộ dấu trang, luồng ứng tuyển, hồ sơ và dashboard; có kiểm thử race A→B→A, đăng xuất, lỗi RPC và lọc hồ sơ.
- **CI đúng SHA #51 trước commit nhật ký:** 5/5 workflow completed/success: Agent configuration QA run `50819112942`; Pages validation/deploy workflow run `50819113082`; Validate recruitment website run `50819113003`; Browser QA run `50819112929`; Isolated PostgreSQL staging QA run `50819113168`. Các kết quả này chỉ áp dụng cho SHA `cb530759...`, không áp dụng cho commit nhật ký phát sinh sau đó.
- **PR #46:** mở Draft, head `8f1f26f5e9273fa87caa30911d8ace480975c457`, base SHA ghi trong PR `ad1b1a3181a8f5f67607c9e807c8a49da900e196`. Cần đánh giá lại base và CI hiện hành trước khi tích hợp; chưa merge.
- **PR #49:** mở Draft, head `9c1be8ca79230452954bc939743b002cb2253d6b`, base `main`; tài liệu/ảnh README, chưa merge.
- **Thay đổi trong lượt:** không sửa mã runtime. Ghi nhận kết quả GitHub, đọc luồng mã và cập nhật nhật ký này. Tệp thay đổi: `docs/agent-control/nhat-ky-phat-trien.md`.
- **Main status:** API combined status trả danh sách statuses rỗng; không coi đây là bằng chứng mọi required checks đạt. Branch API tại thời điểm đọc báo protection chưa bật; vẫn tuân thủ nguyên tắc không force push, không bypass và chỉ tích hợp khi đủ gate.
- **Lỗi/chặn:** đường dẫn nhật ký trên main chưa có (404) nhưng tồn tại trên nhánh PR #51; vì vậy cập nhật trực tiếp file đã có trên nhánh. Không có lỗi CI được báo cho SHA PR #51 nêu trên.
- **Quyết định kỹ thuật:** giữ PR #51 Draft dù CI 5/5 xanh; CI không thay thế review và nghiệm thu production. Không sửa dữ liệu Supabase, Storage, secrets, không kích hoạt email/Web Push và không phát hành.
- **Kiểm thử lượt này:** chỉ truy vấn GitHub API và đọc nội dung mã/CI; không chạy Node, build Pages hoặc Playwright cục bộ. Không tuyên bố các lệnh cục bộ đã chạy.
- **Chưa kiểm thử/rủi ro:** backup/restore thật cho PostgreSQL và bucket CV; RPO/RTO; retention và quy trình xóa được phê duyệt; quét mã độc PDF phía máy chủ; CAPTCHA server-side; leaked-password protection; đăng nhập và luồng người dùng trên iOS/Android; email/push thật; benchmark P95. Các gate v2.1–v2.5 tiếp tục mở theo roadmap.
- **Rollback:** revert commit chỉ cập nhật nhật ký trên nhánh PR #51; không cần migration hoặc thay đổi production. Không revert main.
- **Việc tiếp theo:** kiểm tra CI theo SHA mới sau cập nhật nhật ký; tiếp tục review PR #51; đánh giá base/CI PR #46; hoàn thiện tài liệu và ảnh còn thiếu PR #49; phát triển tiếp P1–P8 trên nhánh an toàn và cập nhật roadmap khi có bằng chứng.


## 21/12/2026 22:38 GMT+7 — Tích hợp P0 trên nhánh an toàn và mở CI P0–P8

- **Vai trò logic thực sự tham gia:** A01 điều phối; A02 roadmap; A03 kiến trúc; A11 CV; A12 phiên/tài khoản; A19 kiểm thử; A21 CI; A22 GitHub/tích hợp; A24 tài liệu. Đây là phân vai trong một lượt, không phải 24 tiến trình độc lập.
- **Mục tiêu:** tiếp tục P0 đồng bộ phiên và bảo toàn CV; tạo nhánh tích hợp không kích hoạt Pages production; ghi nhận các nhánh P1–P8 đã có.
- **Main trước/sau:** `2072ce5fc0a9fed815c2d3a711a1176e665cd936`; main không thay đổi. Nhánh tích hợp: `integration/p0-p8-20261221`.
- **SHA tích hợp:** PR #51 được squash-merge vào nhánh tích hợp tại `2c3b81f0bbc008a79382453b81e95376dbae718d`. Sau đó thêm các tệp backup CV và cập nhật workflow; SHA nhánh tích hợp hiện tại `925d97936dce9d86527cc6e2261cf146e879214e`.
- **Tệp mã được thêm:** `scripts/cv-storage-manifest.mjs`, `scripts/cv-storage-backup.mjs`, `tests/cv-storage-backup.test.mjs`, `docs/CV-BACKUP-RESTORE.md`; cập nhật `.github/workflows/validate.yml` để kiểm tra cú pháp và chạy test backup CV cùng test đồng bộ tài khoản. Các thay đổi P0 phiên/tài khoản và test `tests/account-sync-race.test.mjs` được giữ trong cây tích hợp.
- **PR:** #51 đã merge vào nhánh tích hợp, không merge main. PR #65 Draft mở từ nhánh tích hợp sang main để chạy CI trên tổ hợp mã; tại lần kiểm tra cuối, các job validate/test/agent-config/postgres còn queued. PR #57 vẫn mở Draft trên main; phần mã backup độc lập đã được đưa vào nhánh tích hợp, còn tài liệu nhật ký/roadmap của PR cần đối chiếu tiếp. PR #46 và #49 vẫn mở; chưa đóng.
- **P1–P8 hiện hữu:** PR #58 P1, #59 P2, #60 P3, #61 P4, #62 P5, #63 P6, #64 P7/P8 có các workflow áp dụng hoàn tất success trên SHA riêng của từng PR. Đây chưa phải kiểm thử tổ hợp trên SHA #65 và không chứng minh đã merge.
- **Lỗi và quyết định:** lần tạo cây đầu tiên dùng nhầm tree gốc main nên thiếu một số tệp PR #51; đã phát hiện bằng cách kiểm tra cây Git và sửa bằng commit tiếp nối dựa trên tree của commit PR #51. Cây hiện tại đã xác minh có `src/app.js`, `tests/account-sync-race.test.mjs`, nhật ký, roadmap và toàn bộ tệp backup CV. Không force push; không thay đổi main.
- **Giới hạn backup:** công cụ hiện sao lưu/verify/restore thư mục CV đã được xuất/cô lập, tạo manifest SHA-256, từ chối symlink và không ghi đè đích. Chưa phải snapshot trực tiếp Supabase Storage, chưa tự động hóa lịch, chưa xác minh RPO/RTO hoặc restore staging.
- **Kiểm thử/CI:** các PR #51 và #57–#64 có workflow success trên SHA riêng đã đối chiếu; #65 SHA `925d97936dce9d86527cc6e2261cf146e879214e` đang queued tại lần đọc cuối. Không chạy Node/Playwright cục bộ trong lượt này. Không tuyên bố CI #65 đạt.
- **Rủi ro/chưa kiểm thử:** chưa tích hợp tổ hợp P1–P8; chưa benchmark P50/P95/EXPLAIN ANALYZE trên staging; chưa diễn tập Supabase Storage restore; chưa kiểm thử Safari/iOS thực; chưa kiểm tra thông báo thật; chưa nghiệm thu production hoặc rollback production.
- **Rollback:** revert commit tích hợp trên nhánh `integration/p0-p8-20261221`; không cần migration. Main và production không bị thay đổi.
- **Việc tiếp theo:** xác minh CI đúng SHA #65; tích hợp tuần tự các nhánh P1–P8 vào nhánh tích hợp, xử lý xung đột theo từng tệp và chạy lại toàn bộ CI trên cùng SHA; hoàn thiện backup/restore Storage staging và benchmark trước khi xem xét release.


## 21/12/2026 23:00 GMT+7 — Tích hợp P0–P8 và nghiệm thu CI trên SHA thống nhất

- **Vai trò logic thực sự tham gia:** A01 điều phối; A02 roadmap; A03 kiến trúc; A07 giao diện; A11 CV; A12 phiên/tài khoản; A13 dữ liệu; A14 bảo mật; A16 lịch phỏng vấn; A17 quyền riêng tư; A19 kiểm thử; A20 browser QA; A21 CI/CD; A22 GitHub/tích hợp; A24 tài liệu. Đây là phân vai logic của một lượt làm việc, không phải 24 tiến trình độc lập.
- **Mục tiêu:** tích hợp mã P0–P8 trên nhánh không kích hoạt production, xử lý lỗi từ CI, kiểm thử trên PostgreSQL dùng dữ liệu tổng hợp và giữ lịch sử nối tiếp.
- **Main:** SHA ban đầu `2072ce5fc0a9fed815c2d3a711a1176e665cd936`; main hiện tại `27677045c2a8775a867c25b7fce7e1a135dee02f`. Main tiến lên qua các PR #59, #60, #61 trong lúc triển khai; lượt này không ghi trực tiếp vào main. Các commit main mới được nối vào nhánh tích hợp bằng merge commit không force push.
- **Nhánh tích hợp:** `integration/p0-p8-20261221`; SHA mã trước ghi nhật ký `2be7ff675a6fdf61acf6cb240189dbad7c7cc078`. PR #65 Draft, base main SHA `27677045c2a8775a867c25b7fce7e1a135dee02f`, head SHA mã nêu trên. PR có 27 tệp thay đổi, 1.124 dòng thêm và 129 dòng xóa tại thời điểm đọc.
- **Tích hợp P0:** PR #51 được squash-merge vào nhánh tích hợp tại `2c3b81f0bbc008a79382453b81e95376dbae718d`; giữ cơ chế generation/session chống kết quả bất đồng bộ cũ. Bổ sung công cụ backup, manifest SHA-256, verify và restore cho thư mục CV đã xuất/cô lập.
- **P1:** áp dụng Liquid Glass, tương phản hệ thống, reduced-motion và focus-visible; thêm kiểm thử CSS.
- **P2:** migration chỉ mục tìm kiếm/dashboard/lịch; staging chạy 100.000 hồ sơ tổng hợp, 4 client/12 request, A/B baseline/candidate và kiểm tra dữ liệu kết quả.
- **P3:** migration RLS giới hạn SELECT hồ sơ trực tiếp cho ứng viên/quản trị; nhà tuyển dụng dùng RPC thu hẹp dữ liệu; mở CV theo danh sách hồ sơ được phép và signed URL ngắn hạn. Sửa fixture để kiểm tra chính sách sau migration.
- **P4:** module xác thực lịch, giới hạn thời lượng, revision compare-and-swap, xử lý xung đột; helper SECURITY DEFINER trong SQL staging cho phép xác minh quan hệ nhà tuyển dụng mà không mở SELECT trực tiếp bảng ứng tuyển.
- **P5:** tăng cường xác thực PDF và kiểm thử hồi quy.
- **P6:** xuất CSV có quote/escape và trung hòa tiền tố công thức bảng tính.
- **P7:** cô lập đăng ký Web Push theo chủ sở hữu endpoint; kiểm tra Service Worker không cache HTML/API/xác thực/CV riêng tư.
- **P8:** release manifest, allowlist artifact Pages; staging PostgreSQL backup/restore, fingerprint dữ liệu và kiểm tra quyền sau phục hồi.
- **Các tệp trọng tâm:** `.github/workflows/validate.yml`, `.github/workflows/staging-sql-qa.yml`, `docs/CV-BACKUP-RESTORE.md`, `docs/sql/application-interviews-staging.sql`, `scripts/build-pages.mjs`, `scripts/cv-storage-backup.mjs`, `scripts/cv-storage-manifest.mjs`, `scripts/verify-pages-artifact.mjs`, `src/app.css`, `src/app.js`, `src/pdf-safety.js`, `src/push-notifications.js`, `src/report-export.js`, `supabase/schema.sql`, hai migration P2/P3 và các test P0–P8/staging.
- **CI đúng SHA mã `2be7ff675a6fdf61acf6cb240189dbad7c7cc078`: 5/5 workflow hoàn tất success.** Validate recruitment run `50840377664`; PostgreSQL staging run `50840376903`; Browser QA run `50840376828`; Agent configuration run `50840376806`; Pages validation run `50840376780`. Check `test`, `validate`, `postgres`, `agent-config`, Playwright mobile QA đều success. Job deploy và Supabase Preview bị skipped theo cấu hình PR; không xem là deploy production.
- **Kết quả staging:** migration P2/P3 và các ca RLS lịch phỏng vấn chạy qua; backup/restore cơ sở dữ liệu tổng hợp, fingerprint và quyền sau restore PASS; benchmark 100.000 bản ghi PASS; tải đồng thời PASS; A/B search PASS; kiểm soát lạm dụng/spam PASS. Artifact benchmark được cấu hình lưu 7 ngày. Không ghi dữ liệu thật.
- **Browser QA:** Playwright mobile branch preview với moderation giả lập PASS; không gửi email, Web Push hoặc thông báo thật.
- **Lỗi đã sửa từ log gốc:** regex URL trong build Pages bị escape thừa; smoke test CV còn khớp selector cũ; test lịch yêu cầu sai biểu thức current(); fixture PostgreSQL thiếu created_at; helper employer SECURITY DEFINER ban đầu được khai báo sau policy nên không tồn tại tại thời điểm tạo policy. Tất cả được sửa và chạy lại trên SHA thống nhất nêu trên.
- **Giới hạn:** backup CV hiện chỉ làm việc với thư mục đã xuất/cô lập, chưa backup trực tiếp Supabase Storage và chưa có lịch tự động; staging dùng PostgreSQL disposable, không phải Supabase production; chưa diễn tập rollback production; chưa kiểm thử iPhone/iOS Safari thực và VoiceOver; chưa bật thông báo thật; chưa release.
- **Quyết định:** giữ PR #65 Draft dù 5/5 workflow thành công; không merge main vì main tự triển khai production. Không chạy migration production, không ghi PII, không thay secrets, không bật dịch vụ trả phí.
- **Rollback:** revert các commit trên nhánh `integration/p0-p8-20261221`; không cần thay đổi dữ liệu production. Không rollback bằng cách mở rộng lại quyền SELECT hồ sơ.
- **Việc tiếp theo:** nghiệm thu thủ công iOS/Safari/VoiceOver; diễn tập backup/restore CV trên Supabase staging có dữ liệu giả; xác minh RPO/RTO; review thay đổi PR #65; chỉ xem xét phát hành khi có bằng chứng đầy đủ và kế hoạch rollback được duyệt.


## 21/12/2026 23:06 GMT+7 — P2 bổ sung EXPLAIN ANALYZE và kiểm chứng benchmark
- Vai trò logic thực sự tham gia: A01 điều phối; A03 kiến trúc; A09 dữ liệu; A18 hiệu năng; A19 kiểm thử; A21 CI; A22 GitHub/review; A24 tài liệu. Đây là phân vai công việc trong một lượt, không phải các tiến trình độc lập.
- Mục tiêu: đọc lại main/SHA, AGENTS.md, registry A01–A24, roadmap, PR và CI; kiểm tra bằng chứng benchmark; bổ sung EXPLAIN ANALYZE còn thiếu vào pipeline PostgreSQL staging.
- Main trước/sau: `b22710116ab8875b82ea11f90e8b1d2bdc4d80f7`, không thay đổi. Nhánh: `integration/p0-p8-20261221`. PR #65 Draft, base SHA khớp main. Head trước: `48ce3d48037b66e64f8569421d092ec169b4d5dc`; head sau: `dc493aca35000b7d92c69e50a78d4fa543f86b1d`.
- Tệp thay đổi:
  - `tests/sql/staging-explain.sql`: thêm hai mẫu truy vấn tổng hợp (duyệt tin mới và lọc địa điểm/ngành nghề), đo bằng EXPLAIN ANALYZE, BUFFERS, SETTINGS, SUMMARY; xuất hai tệp kế hoạch riêng.
  - `.github/workflows/staging-sql-qa.yml`: chạy SQL mới sau fixture 100.000 bản ghi và lưu kế hoạch vào artifact `postgres-load-qa`.
  - `docs/agent-control/roadmap.md`: ghi số đo hiện có, phạm vi và gate còn mở.
  - `docs/agent-control/nhat-ky-phat-trien.md`: nối tiếp nhật ký.
- Commit SQL: `0f1e0d7e7dd4cea633aa1a7931bf3f2de137535d`. Commit workflow: `dc493aca35000b7d92c69e50a78d4fa543f86b1d`. Các cập nhật tài liệu được thực hiện sau đó trên cùng nhánh.
- Bằng chứng CI trước cập nhật: PR #65 SHA `48ce3d48037b66e64f8569421d092ec169b4d5dc` có 5/5 workflow success. Browser QA Chromium: 14 kiểm tra chấp nhận PASS; PostgreSQL staging: SQL fixture, kiểm tra quyền/abuse, backup/restore fixture và fingerprint PASS; workflow Pages validation success nhưng job deploy skipped. Không dùng kết quả này thay cho CI SHA mới.
- Artifact PostgreSQL trước cập nhật: 100.000 bản ghi, 4 client, 12 request; tải candidate P50 1.975,98 ms, P95 2.092,97 ms (bao gồm khởi tạo psql). A/B 24 request mỗi nhánh: baseline P50 2.134,05 ms/P95 2.244,75 ms; candidate P50 1.976,26 ms/P95 2.039,56 ms. So sánh này chỉ mang tính fixture, chưa phải benchmark truy vấn thuần hoặc SLA.
- Phát hiện thiếu: log staging trước cập nhật không có EXPLAIN/Execution Time/Planning Time. Có benchmark P50/P95 nhưng chưa lưu kế hoạch truy vấn. Đã thêm bước đo và artifact để đóng khoảng trống này.
- Lỗi/chặn: ProductOS báo không có project được cấp trong workspace nên không có sandbox chạy mã cục bộ; thao tác GitHub ghi nhánh thành công. CI mới trên SHA `dc493aca35000b7d92c69e50a78d4fa543f86b1d` chưa được xác minh tại thời điểm ghi. CI cũ không chứng minh file EXPLAIN mới chạy.
- Quyết định: chỉ chạy SQL trên PostgreSQL service tạm với fixture tổng hợp; không dùng Supabase production, không chạy migration production, không phát hành. Giữ PR #65 Draft.
- Rủi ro/chưa kiểm thử: chưa biết planner chọn index nào cho hai truy vấn đến khi đọc artifact; chưa benchmark dữ liệu production-like; P0 chưa backup trực tiếp Supabase Storage; P1 chưa kiểm tra VoiceOver/Windows High Contrast trên thiết bị thật; P3 chưa pentest đa tài khoản thật; P4 chưa kiểm thử lịch trên hai tài khoản thật; P8 chưa diễn tập rollback production.
- Rollback: revert commit `0f1e0d7e7dd4cea633aa1a7931bf3f2de137535d` và `dc493aca35000b7d92c69e50a78d4fa543f86b1d` trên nhánh PR #65; xóa hai artifact chỉ ảnh hưởng QA; không cần migration hoặc dữ liệu production.
- Việc tiếp theo: xác minh CI trên head mới, đọc artifact EXPLAIN, tính P50/P95 thuần query nếu pipeline cho phép tách startup, cập nhật ngưỡng; tiếp tục các gate CV Storage/RPO-RTO, RLS nhiều tài khoản, PWA iOS và rollback staging.


## 22/12/2026 00:04 GMT+7 — P0: siết kiểm tra manifest và phục hồi CV ngoại tuyến

- **Vai trò logic thực sự tham gia:** A01 điều phối; A03 kiến trúc; A11 CV; A17 bảo mật và quyền riêng tư; A19 kiểm thử; A21 CI/CD; A22 review GitHub; A24 tài liệu. Đây là phân vai trong lượt, không phải 24 tiến trình độc lập.
- **Mục tiêu:** tiếp tục nhánh tích hợp P0–P8, rà soát công cụ backup CV và đóng thêm lỗ hổng xác thực manifest trước khi cho phép phục hồi.
- **Main trước/sau:** `b22710116ab8875b82ea11f90e8b1d2bdc4d80f7`, không thay đổi. Đã đọc `AGENTS.md`, registry A01–A24, roadmap main và nhật ký trên nhánh tích hợp.
- **Nhánh/PR:** `integration/p0-p8-20261221`, PR [#65](https://github.com/infiniti-money/Web-tuyen-dung/pull/65), Draft, base SHA khớp main. Head trước lượt: `10f8149752275b2e4a0afcc2ae73c574ea640249`; head sau phần mã/kiểm thử: `35af31909d67e74cc578c9e392f3e7d95305a7b7`. Các commit mã lần lượt: `685d0e6e936e71285e3e8a4766ab82f8c3e42cd7`, `8ed47838129390b11ab7d65d208805a76c4cc03a`, `7a71db62c8c4c57c096208bb597ea0db122a7bac`, `b6161a5f32e7b8c4495bd836ee09b855a174274a`, `35af31909d67e74cc578c9e392f3e7d95305a7b7`.
- **Tệp thay đổi:**
  - `scripts/cv-storage-backup.mjs`: đọc manifest qua descriptor có `O_NOFOLLOW`/non-blocking; so sánh inode, device, kích thước, mtime/ctime trước-sau và đối chiếu đường dẫn sau khi đọc; từ chối manifest có đường dẫn tuyệt đối, ký tự phân tách Windows, segment `.`/`..`, mục trùng hoặc không sắp xếp chuẩn; chuẩn hóa ký tự xuống dòng đầu ra CLI.
  - `tests/cv-storage-backup.test.mjs`: thêm hồi quy path traversal, mục manifest trùng lặp và bảo đảm lệnh restore không tạo đích khi manifest không hợp lệ.
  - `docs/agent-control/nhat-ky-phat-trien.md`, `docs/agent-control/roadmap.md`: nối tiếp lịch sử và cập nhật gate P0.
- **Kiểm thử/CI:** không có sandbox dự án được cấp. ProductOS báo không có project trong workspace và GitHub chưa kết nối với ProductOS; vì vậy chưa chạy Node/build/Playwright cục bộ. PR #65 head cũ `10f8149752275b2e4a0afcc2ae73c574ea640249` có 5/5 workflow success (Validate, PostgreSQL staging, Browser QA, agent configuration, Pages validation); kết quả này **không áp dụng** cho SHA mới `35af319...`. Chưa xác minh CI mới.
- **Lỗi/nguyên nhân:** không có lỗi ghi GitHub. Thiếu sandbox do quyền ProductOS/GitHub connector, không phải lỗi mã đã được xác định.
- **Quyết định/rủi ro:** tiếp tục chỉ xử lý thư mục CV đã xuất/cô lập; không kết nối Supabase Storage, không snapshot production, không chạy migration, không dùng CV/PII thật, không thay secrets, không phát hành. Cơ chế ổn định manifest giảm rủi ro thay thế/tác động trong lúc đọc nhưng không biến quy trình thành snapshot nguyên tử.
- **Rollback:** revert các commit trên nhánh PR #65; thay đổi chỉ nằm trong công cụ ngoại tuyến và kiểm thử fixture, không cần migration hay thao tác dữ liệu production.
- **Chưa kiểm thử:** Node test, build Pages, PostgreSQL staging, Browser QA trên head mới; backup/restore Supabase Storage staging; RPO/RTO; iOS Safari/VoiceOver; diễn tập rollback production.
- **Việc tiếp theo:** xác minh đủ 5 workflow đúng head SHA mới; sửa theo log nếu có lỗi; đọc artifact EXPLAIN mới; tiếp tục kiểm tra CV Storage staging và các gate thiết bị thật trước khi chuyển PR khỏi Draft.


## 22/12/2026 01:00 GMT+7 — Đối chiếu main, PR, CI và kiểm tra an toàn P0

- **Vai trò logic thực sự tham gia trong lượt:** A01 điều phối; A02 quản lý roadmap; A03 kiến trúc; A11 hồ sơ ứng viên/CV; A17 bảo mật và quyền riêng tư; A19 kiểm thử; A21 CI/CD; A22 review GitHub; A24 tài liệu. Đây là phân vai công việc của lượt, không phải các tiến trình/agent độc lập.
- **Mục tiêu:** xác minh trạng thái thực tế sau bàn giao 00:04; đọc main/SHA, AGENTS.md, registry A01–A24, roadmap, PR #46/#49/#51/#65 và workflow runs; rà soát mã backup/manifest CV trên nhánh tích hợp.
- **Main trước/sau:** `b22710116ab8875b82ea11f90e8b1d2bdc4d80f7`, không thay đổi trong lượt. AGENTS.md blob `378da4129d4ca18d23092f4d297b9ceb90b50373`; roadmap chính `4de135eea5cd25f5affdb9e142c4c327a39a7195`.
- **Nhánh/PR:** `integration/p0-p8-20261221`; PR #65 Draft, head `96e17d91f8adb1ac4c93fefa199f947ed5ee65a8`, base `main`. PR #46 mở Draft (head `8f1f26f5e9273fa87caa30911d8ace480975c457`); PR #49 mở Draft (head `9c1be8ca79230452954bc939743b002cb2253d6b`); PR #51 đã đóng và merge.
- **Tệp mã được rà soát, không sửa trong lượt:** `scripts/cv-storage-backup.mjs`, `scripts/cv-storage-manifest.mjs`, `tests/cv-storage-backup.test.mjs`, `docs/CV-BACKUP-RESTORE.md`. Kiểm tra thấy luồng manifest dùng SHA-256, descriptor `O_NOFOLLOW`, đối chiếu metadata trước/sau đọc, từ chối đường dẫn traversal/trùng/sai thứ tự; restore xác minh trước khi tạo thư mục tạm và không chủ động ghi đè đích đã tồn tại. Giới hạn được giữ nguyên: chỉ backup thư mục CV đã xuất/cô lập, không phải snapshot Supabase Storage và không phải snapshot nguyên tử.
- **CI đúng SHA:** 5 workflow của PR #65 tại `96e17d91f8adb1ac4c93fefa199f947ed5ee65a8` đều completed/success: Validate website (run [50853869622](https://github.com/infiniti-money/Web-tuyen-dung/actions/runs/50853869622)); Agent configuration (run [50853869582](https://github.com/infiniti-money/Web-tuyen-dung/actions/runs/50853869582)); Pages validation/deploy workflow (run [50853869512](https://github.com/infiniti-money/Web-tuyen-dung/actions/runs/50853869512)); Browser QA (run [50853869484](https://github.com/infiniti-money/Web-tuyen-dung/actions/runs/50853869484)); PostgreSQL staging (run [50853869443](https://github.com/infiniti-money/Web-tuyen-dung/actions/runs/50853869443)). Kết luận chỉ áp dụng SHA này; workflow Pages thành công không tự chứng minh phát hành production, và không có thao tác deploy production được thực hiện trong lượt.
- **Lỗi/chặn:** đường dẫn `AGENTS.md` ở root đọc được; file nhật ký trên main chưa tồn tại (404), nhật ký đã có trên nhánh PR #65. Không có sandbox ProductOS được cấp nên lượt này không chạy lệnh Node/build cục bộ. Không phát hiện lỗi mã mới từ việc đọc tĩnh.
- **Quyết định:** không tạo commit mã trùng lặp khi head đã có bản vá CV và CI 5/5 xanh; không merge PR #65 chỉ dựa vào CI; tiếp tục giữ Draft do còn gate vận hành thật và thiết bị. Không thay secrets, không dùng dữ liệu CV thật, không chạy migration hoặc thao tác production.
- **Kiểm thử chưa thực hiện trong lượt:** không chạy lại Node/build/Playwright cục bộ; không backup/restore Supabase Storage staging, không kiểm thử iOS Safari/VoiceOver, không kiểm thử RPO/RTO hoặc diễn tập rollback production. Các kết quả CI nêu trên là bằng chứng của head SHA đã chạy, không phải kiểm thử thủ công mới.
- **Rủi ro và rollback:** rủi ro chính còn lại là khoảng cách giữa backup thư mục xuất và phục hồi Storage/DB thực tế, cùng các gate thiết bị và vận hành. Nếu PR #65 phát sinh hồi quy, revert commit gây lỗi trên nhánh tích hợp; không cần migration production cho thay đổi ngoại tuyến hiện tại.
- **Việc tiếp theo:** lấy artifact PostgreSQL/EXPLAIN của head hiện tại; bổ sung kiểm tra restore Storage trên staging cô lập, RPO/RTO và xác minh iOS; xử lý PR #46/#49 theo trạng thái CI/độ trễ so với main; chỉ chuyển PR #65 khỏi Draft khi bằng chứng nghiệm thu còn thiếu được bổ sung.


## 22/12/2026 — 02:03 GMT+7 — P1 trợ năng giao diện

- **Mục tiêu:** bổ sung hỗ trợ thiết lập giảm chuyển động và chế độ tương phản cưỡng bức mà không thay đổi luồng nghiệp vụ.
- **Vai trò logic tham gia:** A01 điều phối; A02 roadmap; A03 kiến trúc; A05 UX; A06 UI; A07 frontend; A17 bảo mật/trợ năng; A19 kiểm thử; A20 kiểm thử trình duyệt; A21 CI; A22 rà soát; A24 tài liệu. Đây là vai trò logic trong một lượt thực thi, không phải các tiến trình độc lập.
- **SHA trước:** `8840ef009ef5546356fc534b8106db656260ab3d`.
- **SHA mã:** `b6a3d5180dbf351ca99d6bddda9c349a18aff699`. **SHA tài liệu roadmap:** `cac458e7f110da6884754dac22f6638c9153c1b2`.
- **Nhánh:** `integration/p0-p8-20261221`; **PR:** #65 (Draft, đang mở).
- **Tệp:** `src/app.css` — thêm `prefers-reduced-motion: reduce` để tắt chuyển động/scroll mượt không thiết yếu; thêm `forced-colors: active` để giữ focus rõ ràng, đường viền và màu hệ thống cho thành phần giao diện. `docs/agent-control/roadmap.md` — ghi tiến độ P1 và rollback.
- **Lỗi/nguyên nhân:** chưa có lỗi runtime được xác minh; phát hiện khoảng trống hỗ trợ hai chế độ trợ năng ở lớp CSS.
- **Quyết định:** bổ sung CSS tăng cường lũy tiến, không thay đổi JavaScript, API, dữ liệu hay cấu hình production.
- **Kiểm thử:** 5 workflow thành công đã được truy vấn trên SHA trước `8840ef009ef5546356fc534b8106db656260ab3d` (Validate website, Browser QA, agent configuration, PostgreSQL staging, Pages validation). Chưa có kết quả cho các SHA mới; không kế thừa CI cũ.
- **Chưa kiểm thử:** Chromium/WebKit với Windows High Contrast/forced-colors, VoiceOver, NVDA và iOS; chưa chạy build/test cục bộ trong lượt này.
- **Rủi ro:** một số thành phần có màu/ảnh nền có thể cần hiệu chỉnh khi kiểm thử forced-colors thực tế.
- **Rollback:** revert commit CSS `b6a3d5180dbf351ca99d6bddda9c349a18aff699`; chỉ hoàn nguyên CSS, không có migration.
- **Việc tiếp theo:** xác minh CI đúng SHA mới; chạy Browser QA với reduced-motion/forced-colors; tiếp tục P0 backup/restore CV và P2/P3/P4 theo roadmap.


## 22/12/2026 — 02:58 GMT+7 — P1 kiểm thử hồi quy CSS trợ năng

- **Vai trò logic thực sự tham gia:** A01 điều phối; A03 kiến trúc; A07 frontend; A17 bảo mật và quyền riêng tư; A19 kiểm thử đơn vị; A20 accessibility; A21 CI/CD; A22 review; A24 tài liệu. Đây là phân vai trong lượt, không phải 24 tiến trình độc lập.
- **Mục tiêu:** tăng kiểm thử hồi quy cho forced-colors và prefers-reduced-motion; đối chiếu trạng thái main, AGENTS.md, roadmap, PR và CI trước khi thay đổi.
- **Main/base SHA:** `b22710116ab8875b82ea11f90e8b1d2bdc4d80f7`, không thay đổi.
- **Nhánh/PR:** `integration/p0-p8-20261221`, PR #65 Draft. PR #46 và #49 còn mở Draft; PR #51 đã merge.
- **Tệp thay đổi:** `tests/accessibility-css.test.mjs` — bổ sung kiểm tra forced-colors áp dụng cho input/select/textarea và nút, cùng kiểm tra animation của #root bị tắt khi giảm chuyển động. `docs/agent-control/roadmap.md` — nối tiếp nhật ký P1 và ghi rõ giới hạn kiểm thử.
- **SHA trước lượt:** `72b9338ffc4369a18ad37b51c6cf1f7bb5367c08`. **Commit kiểm thử:** `c0c3c494a25974e849f57c45de5a0990e9912b3f`. **Commit roadmap:** `abf9ac2a06ece8025f27a88812e48277fa90ffcf`. **SHA cuối lượt:** `abf9ac2a06ece8025f27a88812e48277fa90ffcf`.
- **Lỗi/nguyên nhân:** ProductOS không có dự án được cấp quyền trong workspace hiện tại; vì vậy không thể dùng sandbox để chạy Node cục bộ. Truy vấn workflow ngay sau commit test trả về danh sách rỗng; chưa có bằng chứng CI cho SHA mới.
- **Quyết định:** tận dụng test file và lệnh CI hiện hữu, không thêm workflow trùng, không sửa runtime CSS trong lượt này, không chạm production hoặc secrets.
- **Kiểm thử/CI:** đã xác minh workflow `.github/workflows/validate.yml` gọi `node --test tests/accessibility-css.test.mjs`; 5 workflow success đã tồn tại trên SHA trước `72b9338ffc4369a18ad37b51c6cf1f7bb5367c08`, nhưng không kế thừa cho SHA mới. Chưa xác minh test mới chạy thành công.
- **Chưa kiểm thử:** Node test/build cục bộ; Windows High Contrast; Chromium/WebKit forced-colors; NVDA/VoiceOver/iOS; kiểm thử P0 CV Storage staging và RPO/RTO.
- **Rủi ro:** kiểm tra regex tĩnh không thay thế kiểm thử giao diện với hệ điều hành/trình đọc màn hình; CI mới có thể phát hiện selector assertion cần hiệu chỉnh.
- **Rollback:** revert commit `c0c3c494a25974e849f57c45de5a0990e9912b3f` và commit roadmap trên nhánh PR #65; không có migration hay dữ liệu production bị tác động.
- **Việc tiếp theo:** xác minh workflow đúng SHA `abf9ac2a06ece8025f27a88812e48277fa90ffcf`; đọc log nếu test thất bại; tiếp tục P0 CV và P2–P8 theo roadmap.


## 22/12/2026 04:02 GMT+7 — Bổ sung kiểm thử màu hệ thống P1

- Vai trò logic thực sự tham gia: A01 điều phối; A03 kiến trúc; A07 frontend; A17 trợ năng/bảo mật; A19 kiểm thử; A20 trình duyệt; A21 CI; A22 GitHub; A24 tài liệu. Đây là phân vai trong một lượt, không phải các tiến trình độc lập.
- Mục tiêu: tiếp tục PR #65 bằng kiểm thử hồi quy bổ sung cho chế độ forced-colors; đối chiếu main, AGENTS.md, roadmap, PR và CI.
- Main hiện hành theo base SHA của PR #66: 27677045c2a8775a867c25b7fce7e1a135dee02f; PR #65 vẫn dựa trên base cũ b22710116ab8875b82ea11f90e8b1d2bdc4d80f7. Không thay đổi main.
- Nhánh/PR: integration/p0-p8-20261221, PR #65 Draft. PR #46, #49 còn mở Draft; PR #51 đã merge; PR #66 là PR tài liệu độc lập đang mở.
- SHA trước lượt: 14f2b138fa6595614cea6715504a8ec7d743d92e. Commit kiểm thử: 1b3c0e27711150b365a5266e5517a5e94b92ba23. Commit roadmap: eb0b24ebb32950a973095d103758a65f735c8c4b.
- Tệp: tests/accessibility-css.test.mjs — thêm assertion màu liên kết LinkText và màu nút ButtonText/ButtonFace trong forced-colors. docs/agent-control/roadmap.md — nối tiếp mục P1 và giới hạn xác minh.
- Bằng chứng CI trước thay đổi: 5 workflow pull_request completed/success trên SHA 14f2b138fa6595614cea6715504a8ec7d743d92e: Validate website, PostgreSQL staging, Browser QA, Agent configuration, Pages validation. Đây không phải kết quả cho SHA mới.
- Lỗi/chặn: chưa có sandbox ProductOS được cấp để chạy Node/build cục bộ. Chưa có lỗi mã được xác minh.
- Quyết định: chỉ thêm test hồi quy, không thay CSS runtime; không merge, không deploy production, không dùng dữ liệu thật hoặc secrets.
- Chưa kiểm thử: Node test cục bộ, CI đúng SHA mới, Windows High Contrast, NVDA/VoiceOver và iOS Safari.
- Rủi ro: assertion tĩnh xác nhận token CSS, không thay thế kiểm thử trình duyệt/trợ năng thực tế.
- Rollback: revert commit kiểm thử và commit tài liệu trên nhánh PR #65; không cần migration.
- Việc tiếp theo: xác minh head SHA và workflow runs mới; nếu CI lỗi, đọc log job và sửa assertion; tiếp tục P0 backup/restore Supabase Storage staging, P2/P3/P4 và các gate P5–P8.


## 22/12/2026 04:02 GMT+7 — Xác minh sau commit P1

- PR #65 head SHA sau ba commit nội dung/tài liệu: f4947a009215a3cf5fed4c7ca04523d68847e3a6; workflow_runs truy vấn theo event pull_request trả về danh sách rỗng, do đó CI của SHA này chưa có bằng chứng.
- PR #65 metadata hiện báo mergeable=false, draft=true, open. Chưa xác định nguyên nhân conflict từ metadata; không merge, không rebase/force-push và không thay base.
- Main hiện hành được xác định qua base SHA của PR #66: 27677045c2a8775a867c25b7fce7e1a135dee02f. PR #65 vẫn khai báo base_sha b22710116ab8875b82ea11f90e8b1d2bdc4d80f7. Compare cho thấy main có hai commit mới so với base PR cũ; cần đồng bộ an toàn sau khi đọc diff/conflict cụ thể.
- SHA 14f2b138fa6595614cea6715504a8ec7d743d92e có 5 workflow pull_request completed/success; không áp dụng kết quả này cho head mới f4947a00.
- Rollback các thay đổi P1: revert commit kiểm thử, roadmap và nhật ký trên nhánh PR #65; không cần migration.


## 22/12/2026 04:58 GMT+7 — P1: tương phản cho khu vực hero

- Vai trò logic thực sự tham gia: A01 điều phối; A03 kiến trúc; A05 UX; A06 UI; A07 frontend; A17 trợ năng; A19 kiểm thử; A20 trình duyệt; A21 CI/CD; A22 GitHub; A24 tài liệu. Đây là phân vai công việc, không phải 24 tiến trình độc lập.
- Mục tiêu: khắc phục vùng hero có chữ trắng/nền gradient khó đọc khi hệ điều hành bật forced-colors.
- Main/base SHA đối chiếu: b22710116ab8875b82ea11f90e8b1d2bdc4d80f7; main không bị thay đổi. Nhánh tích hợp đang ahead 51 commit, behind 0 so với main tại thời điểm đối chiếu.
- Nhánh: integration/p0-p8-20261221; tiếp tục PR #65 Draft theo nhật ký nhánh hiện có.
- Tệp: src/app.css — thêm quy tắc forced-colors cho .workspace-hero và .company-profile-hero, thay nền/viền/chữ bằng màu hệ thống, bảo toàn nhận diện cho tiêu đề, mô tả, hero-count và logo. tests/accessibility-css.test.mjs — thêm hồi quy xác nhận hero sử dụng Canvas/CanvasText trong forced-colors.
- Commit CSS: 365f55fc9e3df2a40dfbd384e471dbe230211cda. Commit kiểm thử: 15a56005edf1810a2d2397f3fea6f6b8c44bccab.
- Lỗi/nguyên nhân: các vùng hero dùng màu chữ trắng và gradient riêng; bộ forced-colors trước đó chưa bao phủ đầy đủ hero, nên nội dung có nguy cơ giảm độ tương phản khi hệ điều hành ép bảng màu.
- Quyết định: dùng màu hệ thống Canvas/CanvasText và giữ forced-color-adjust:auto; không thay đổi JavaScript, API, dữ liệu hoặc cấu hình triển khai.
- Kiểm thử: đã bổ sung kiểm thử tĩnh vào node:test; chưa chạy test cục bộ do ProductOS không có dự án được cấp quyền. Chưa có kết quả CI cho commit mới tại thời điểm ghi.
- Chưa kiểm thử: Windows High Contrast thực tế, Chromium/WebKit forced-colors, NVDA/VoiceOver, iOS Safari và build Pages đúng SHA mới.
- Rủi ro: màu hệ thống có thể làm giảm sắc thái thương hiệu trong chế độ tương phản cao; đây là hành vi có chủ đích để ưu tiên khả năng đọc.
- Rollback: revert hai commit CSS và test trên nhánh tích hợp; không cần migration và không tác động production.
- Việc tiếp theo: xác minh workflow đúng head SHA, sửa lỗi theo log; tiếp tục P0 backup/restore CV staging và các gate P2–P8.


## 22/12/2026 05:56 GMT+7 — P1 cải thiện focus bàn phím

- Vai trò logic thực sự tham gia: A01 điều phối; A03 kiến trúc; A07 frontend; A17 trợ năng; A19 kiểm thử; A20 trình duyệt; A21 CI; A22 rà soát; A24 tài liệu. Đây là phân vai công việc, không phải 24 tiến trình độc lập.
- Mục tiêu: tăng độ nhận diện focus bàn phím và skip-link trong Windows forced-colors.
- Main SHA đối chiếu: `27677045c2a8775a867c25b7fce7e1a135dee02f`; không sửa main. Nhánh: `integration/p0-p8-20261221`; PR: #65 Draft.
- Tệp thay đổi: `src/app.css` thêm viền focus `Highlight` trong forced-colors; `tests/accessibility-css.test.mjs` thêm kiểm thử tĩnh; roadmap và nhật ký được nối tiếp.
- Lỗi/nguyên nhân: focus outline hiện dùng màu cố định; trong forced-colors cần chỉ định system color để tăng tương phản nhất quán.
- Quyết định: chỉ bổ sung quy tắc CSS trong media query forced-colors, không ảnh hưởng giao diện thường, API, dữ liệu hay production.
- Kiểm thử: đã thêm assertion node:test; chưa chạy Node/build cục bộ. Head trước lượt `ffaf81be47322bde54c8dda5bd524ca4a92cf4b4` có 5 workflow completed/success (Validate, Pages, Browser QA, Agent configuration, PostgreSQL staging); không áp dụng kết quả này cho SHA mới.
- Chưa kiểm thử: CI đúng SHA mới, Windows High Contrast, bàn phím thực tế, NVDA/VoiceOver, iOS Safari.
- Rủi ro: kiểm thử regex tĩnh không thay thế kiểm tra trình duyệt; cần rà soát CSS cascade thực tế.
- Rollback: revert commit CSS, test và tài liệu trên nhánh PR #65; không cần migration.
- Việc tiếp theo: xác minh CI đúng head SHA; xử lý xung đột/base PR #65 sau khi kiểm tra compare và diff; tiếp tục P0 Storage staging và các gate P2–P8.


## 22/12/2026 06:57 GMT+7 — P1 hoàn thiện skip-link trong forced-colors

- Vai trò logic thực sự tham gia: A01 điều phối; A03 kiến trúc; A07 frontend; A17 bảo mật/trợ năng; A19 kiểm thử; A20 accessibility; A21 CI; A22 rà soát; A24 tài liệu. Đây là phân vai công việc, không phải 24 tiến trình độc lập.
- Mục tiêu: bảo đảm liên kết bỏ qua nội dung có màu chữ, nền, viền và focus indicator theo system colors khi người dùng bật forced-colors.
- Main: repository mặc định là `main`; AGENTS.md blob `378da4129d4ca18d23092f4d297b9ceb90b50373`. Roadmap main đã đọc; main không bị sửa.
- Nhánh: `integration/p0-p8-20261221`; PR #65 Draft, API báo mergeable=true trước thay đổi. Head trước lượt đối chiếu từ commit `f45f747161e3234bc8f0bf4fb7c5a4e9129d24b3`.
- Tệp thay đổi: `src/app.css` thêm style cho `.skip-link:focus` trong forced-colors; `tests/accessibility-css.test.mjs` thêm kiểm thử màu chữ LinkText, nền Canvas và viền/focus Highlight; roadmap và nhật ký cập nhật nối tiếp.
- Commit mã: `6bbb8d1508e864442be8f50f511b2432e0e41223`; commit test: `d459c967662270413aeaf344b0edaf9268750231`.
- CI trước thay đổi: SHA `f45f747161e3234bc8f0bf4fb7c5a4e9129d24b3` có 5/5 workflow pull_request completed/success: Validate, Pages, Agent configuration, Browser QA và PostgreSQL staging. Không áp dụng kết quả cũ cho SHA mới.
- Lỗi/nguyên nhân: skip-link có vị trí hiển thị khi focus nhưng thiếu quy tắc riêng cho màu chữ/nền/viền system colors; quy tắc focus tổng quát không đảm bảo viền hộp và độ tương phản của chính skip-link.
- Quyết định: bổ sung CSS cục bộ, không đổi runtime JS, API, dữ liệu, migration hoặc production; giữ nguyên style thông thường.
- Kiểm thử: đã thêm node:test tĩnh; chưa chạy cục bộ do không có sandbox repository được cấp quyền. Chờ workflow đúng SHA mới.
- Chưa kiểm thử: Windows High Contrast thực tế, bàn phím, NVDA/VoiceOver, Chromium/WebKit/iOS và ảnh chụp trình duyệt.
- Rủi ro: regex test xác nhận quy tắc tồn tại, không thay thế kiểm tra cascade/độ tương phản trong trình duyệt.
- Rollback: revert hai commit CSS/test trên nhánh PR; không cần migration, không ảnh hưởng dữ liệu.
- Việc tiếp theo: xác minh workflow theo head SHA mới; tiếp tục P0 CV Storage staging và P2–P8 theo roadmap.



## 22/12/2026 07:02 GMT+7 — P1 kiểm thử trạng thái disabled và skip-link trong forced-colors

- Vai trò logic thực sự tham gia: A01 điều phối; A03 kiến trúc; A07 frontend; A17 bảo mật và quyền riêng tư; A19 kiểm thử đơn vị; A20 accessibility; A21 CI/CD; A22 review; A24 tài liệu. Đây là phân vai công việc, không phải 24 tiến trình độc lập.
- Mục tiêu: tăng độ chặt của hồi quy forced-colors, bảo đảm nút disabled dùng màu hệ thống GrayText và skip-link có LinkText/Canvas/Highlight khi nhận focus.
- Đã đối chiếu repository, main, PR và workflow: main hiện là `27677045c2a8775a867c25b7fce7e1a135dee02f`; nhánh `integration/p0-p8-20261221` đang ở SHA `6f81c8ad078699bc4c52cf41257b83b916ab70b5`, ahead 63 và behind 0; PR #65 mở Draft, mergeable=true.
- SHA trước thay đổi: `6f81c8ad078699bc4c52cf41257b83b916ab70b5`. Commit mới: `849f29759ab4ea6491f8346e8e8c7182c2b32dd5`.
- Tệp thay đổi: `tests/accessibility-css.test.mjs`; thêm hai ca kiểm thử tĩnh cho nút disabled và skip-link trong các khối forced-colors.
- CI trước thay đổi: 5/5 workflow pull_request completed/success trên SHA `6f81c8ad078699bc4c52cf41257b83b916ab70b5` (Validate website, Pages, Browser QA, PostgreSQL staging, Agent configuration). Kết quả này không áp dụng cho commit mới.
- Lỗi/giới hạn: truy vấn `package.json` tại thư mục gốc trả 404 NOT_FOUND; không suy diễn có thể chạy npm test tại root. Chưa chạy Node cục bộ và chưa có CI đúng SHA mới.
- Quyết định: mở rộng test file đã được workflow `.github/workflows/validate.yml` gọi; không tạo workflow trùng, không thay CSS runtime, API hoặc dữ liệu.
- Rủi ro: test tĩnh chưa thay thế kiểm thử Windows High Contrast, bàn phím và trình đọc màn hình trên thiết bị thật.
- Rollback: revert commit `849f29759ab4ea6491f8346e8e8c7182c2b32dd5`; không cần migration và không ảnh hưởng production.
- Việc tiếp theo: xác minh workflow đúng SHA mới; nếu lỗi, lấy log job và sửa theo nguyên nhân; tiếp tục P0 backup/restore CV trên staging và các hạng mục P2–P8.


## 22/12/2026 07:10 GMT+7 — Bàn giao A/B/C/D

- Vai trò logic thực sự tham gia: A01 điều phối; A03 kiến trúc; A07 frontend/PWA; A11 CV; A17 bảo mật; A19 kiểm thử; A20 WebKit/accessibility; A21 CI; A22 review; A23 release/rollback; A24 tài liệu. Đây là phân vai công việc, không phải 24 tiến trình độc lập.
- Main trước/sau: `b22710116ab8875b82ea11f90e8b1d2bdc4d80f7`, không thay đổi. Nhánh tích hợp trước lượt: `dd9d6d545f8a4f04577343f731ca6669eb9b9e97`.
- PR: #65 Draft, base main; nhánh `integration/p0-p8-20261221`.
- Tệp thay đổi: `scripts/cv-storage-supabase.mjs`, `tests/cv-storage-supabase.test.mjs`, `tests/pwa-platform-contract.test.mjs`, `tests/pwa_webkit_acceptance.py`, `app.html`, `.github/workflows/validate.yml`, `.github/workflows/browser-qa.yml`, `tests/security-regression.test.mjs`, `docs/CV-BACKUP-RESTORE.md`, roadmap và nhật ký.
- A: công cụ REST staging-only yêu cầu project ref riêng, bucket nguồn candidate-cvs, bucket đích rỗng riêng, confirm token; không upsert, không xóa nguồn, kiểm tra SHA sau upload. Kiểm thử chỉ dùng Storage API giả lập.
- B: metadata iOS và WebKit Playwright mô phỏng viewport 390×844, keyboard skip-link, service worker và offline fallback. Chưa chạy trên thiết bị iOS hoặc VoiceOver.
- C: bổ sung kiểm tra hợp đồng SQL Storage private bucket, upload theo owner, read theo owner/reviewer/admin và delete orphan. Chưa chạy RLS với JWT nhiều tài khoản trên Supabase staging.
- D: chưa rollback production. PR Draft, deploy production skipped.
- Phát hiện môi trường: Supabase project `hung-yen-jobs` ref `lxarzbxymgjomsztftqj` active; bucket private `candidate-cvs` có 1 object, limit 5 MiB, MIME PDF. Chỉ đọc bucket metadata và policy; không đọc object, không ghi hoặc xóa.
- Lỗi/chặn: chưa có Supabase staging project/bucket độc lập được cấp và không có công cụ Storage object trong kết nối; do đó không thể xác minh backup/restore thật hoặc RPO/RTO. Không tự tạo project/bucket vì có thể phát sinh chi phí hoặc tác động môi trường hiện hữu.
- Rollback: revert commit code/test/docs trên nhánh PR #65; không cần migration.
- Việc tiếp theo: cấp Supabase staging project và bucket fixture riêng qua quyền hiện có; chạy Storage integration workflow trên dữ liệu tổng hợp; kiểm thử iOS Safari/VoiceOver trên thiết bị thật; diễn tập rollback artifact Pages trên staging trước release.


## 22/12/2026 07:15 GMT+7 — D: kiểm tra đường lui artifact

- Vai trò logic tham gia: A01 điều phối; A03 kiến trúc; A21 CI/CD; A22 review; A23 release/rollback; A24 tài liệu.
- SHA trước: `7944ee32fddeb380716a45d842a04bdf2994f32d`; thay đổi tiếp theo thêm kiểm thử hợp đồng rollback và bước dựng lại artifact từ main trong worktree tạm.
- Tệp: `tests/release-rollback-contract.test.mjs`, `.github/workflows/validate.yml`, `docs/RELEASE-ROLLBACK.md`, roadmap, nhật ký.
- Quyết định: chỉ dựng lại artifact từ main và verify trong CI PR; không chạy workflow dispatch production.
- Kiểm thử: chờ CI đúng SHA mới.
- Chưa kiểm thử: rollback deploy thật, Pages staging, DNS/CDN, Safari thiết bị thật.
- Rollback: revert commit trên nhánh tích hợp; không thay đổi production hoặc dữ liệu.


## 22/12/2026 07:18 GMT+7 — Sửa hồi quy hợp đồng rollback theo thông báo tiếng Việt

- CI đúng SHA `5b43f034dac06539955d24b798a74f0abaad42d1`: các kiểm thử Storage Supabase giả lập 5/5 PASS; PWA contract 2/2 PASS; hai kiểm thử đầu của release rollback contract PASS.
- Lỗi duy nhất: test hợp đồng tìm chuỗi tiếng Anh `Unlisted release file`, trong khi script kiểm định đã Việt hóa thông báo thành `Tệp không có trong danh sách phát hành`. Đây là lỗi kỳ vọng test, không phải lỗi chức năng kiểm định artifact.
- Đã sửa assertion khớp thông báo tiếng Việt. Chưa có CI đúng SHA sửa mới; cần xác minh lại.
- Các workflow Browser/WebKit và PostgreSQL staging vẫn đang chạy tại thời điểm ghi; không suy diễn PASS.
- Rollback: revert commit sửa test trên nhánh tích hợp; không thay đổi production.


## 22/12/2026 07:20 GMT+7 — Sửa đường dẫn kiểm định artifact rollback

- CI đúng SHA `15cacd235799f4e07b2c3b7b7b2dc7ade655f155`: 63 kiểm thử smoke và toàn bộ nhóm hồi quy hiện hành PASS; Storage giả lập 5/5; PWA contract 2/2; rollback contract 3/3 PASS.
- Lỗi ở bước dựng lại main: commit main hiện hành chưa chứa `scripts/verify-pages-artifact.mjs`; worktree rollback đã build được artifact nhưng gọi nhầm verifier từ main.
- Sửa workflow để chạy verifier của PR hiện tại bằng đường dẫn `$GITHUB_WORKSPACE/scripts/verify-pages-artifact.mjs` trên thư mục `dist` được dựng từ main. Không thay đổi mã ứng dụng hoặc main.
- Chưa có CI đúng SHA sửa mới; chờ xác minh. Không deploy production.


## 22/12/2026 07:22 GMT+7 — Tăng cường chốt an toàn Supabase Storage

- Bổ sung kiểm tra HTTPS bắt buộc, hostname phải khớp project ref staging, từ chối ref production đã biết, cố định bucket nguồn `candidate-cvs` và bucket phục hồi `candidate-cvs-restore`.
- Bổ sung kiểm thử cấu hình staging: từ chối HTTP, production ref và bucket ngoài allowlist.
- Bổ sung kiểm tra realpath thư mục đích backup để ngăn đường dẫn symlink đưa bản sao CV vào repository.
- Đây là hardening code; chưa có CI đúng SHA mới và chưa gọi Storage project.


## 22/12/2026 07:24 GMT+7 — Sửa import realpath cho kiểm tra đường dẫn backup

- CI đúng SHA `ea756ced67381831a14c6dd8d427504ac3a2afb0`: nhóm rollback dựng lại artifact main thành công; phát hiện import `realpath` chưa được thêm do dòng import thực tế đã có thêm `readFile`.
- Lỗi: `ReferenceError: realpath is not defined` trong 4 ca backup/restore giả lập. Đã bổ sung đúng import từ `node:fs/promises`; chưa có CI đúng SHA mới.
- Không có thao tác Storage thật, không ảnh hưởng dữ liệu.


## 22/12/2026 07:26 GMT+7 — Thêm workflow Storage QA staging chỉ dùng fixture

- Thêm tiền tố fixture cố định `00000000-0000-4000-8000-000000000001/`; từ chối backup nếu bucket nguồn chứa bất kỳ CV nào ngoài tài khoản tổng hợp này.
- Bổ sung workflow `.github/workflows/cv-storage-staging-qa.yml` chạy thủ công: backup → verify SHA-256 → restore sang bucket đích rỗng → tải lại kiểm tra hash; không tải artifact lên GitHub và xóa thư mục tạm runner.
- Workflow yêu cầu GitHub Environment `staging`, project ref riêng và service-role key qua secrets; không tự tạo project/bucket.
- Bổ sung kiểm thử RLS contract cho candidate_documents và web_push_subscriptions; đã đối chiếu metadata policy hiện tại bằng truy vấn chỉ đọc, không đọc dữ liệu người dùng.
- Chưa chạy workflow staging thật do chưa có project/bucket/secret staging; chưa có RPO/RTO thực tế.


## 22/12/2026 07:28 GMT+7 — Hoàn thiện workflow Storage staging có thể chạy trên PR

- Workflow Storage QA nay chạy theo PR có thay đổi liên quan hoặc dispatch thủ công; nếu chưa có staging URL/ref/key trong GitHub Environment thì ghi notice và bỏ qua Storage thật, không thất bại giả.
- Khi có secrets, chỉ backup prefix fixture cố định và restore sang bucket fixture rỗng; không xuất CV thành artifact; luôn xóa thư mục tạm runner.
- Thêm kiểm thử hợp đồng workflow để ngăn thêm artifact chứa CV và bảo đảm nhánh bỏ qua khi thiếu secrets.
- Chưa chạy Storage staging thật vì chưa có credentials/project staging; chưa có RPO/RTO thực tế.


## 22/12/2026 07:30 GMT+7 — Sửa truyền cấu hình fixture vào lệnh backup

- Rà soát trước CI phát hiện biến `config.fixturePrefix` không còn trong phạm vi của hàm `main` sau khi tách kiểm tra cấu hình staging.
- Sửa hàm khởi tạo trả về cả Storage client và tiền tố fixture đã xác minh; lệnh backup chỉ nhận tiền tố cố định sau khi kiểm tra env.
- Chưa có CI đúng SHA; không gọi Storage staging thật.


## 22/12/2026 07:32 GMT+7 — Sửa verifier để kiểm tra artifact rollback ngoài workspace

- CI đúng SHA `39366d57c3f2edea1ce1e2d955bd54c5bbf1a707`: toàn bộ 63 smoke và các nhóm test trước rollback PASS; Storage staging workflow thành công nhưng bỏ qua phần Storage thật do thiếu URL/ref/key; Pages validation PASS.
- Lỗi diễn tập rollback: verifier dùng `resolve('dist')` theo current working directory, nên khi gọi file verifier từ workspace PR nhưng artifact nằm trong worktree main, nó kiểm tra nhầm `dist` của workspace và báo thiếu release manifest.
- Sửa verifier nhận `HYJOBS_ARTIFACT_DIR` để kiểm tra thư mục artifact cụ thể; workflow dựng artifact main trong worktree, sau đó kiểm tra đúng đường dẫn artifact main. Không deploy.
- Chưa có CI đúng SHA mới; WebKit và PostgreSQL vẫn đang chạy ở SHA trước.


## 22/12/2026 07:34 GMT+7 — Tương thích rollback với artifact main cũ

- CI đúng SHA `1668090091bb3e71c6c55396bd12004fe8e392aa`: các test trước đó đều PASS; rollback rehearsal vẫn lỗi vì main SHA `b227101` chưa sinh `release-manifest.json`, không phải lỗi build.
- Thêm verifier riêng cho artifact rollback lịch sử: yêu cầu index/app/sw và từ chối .env, .git, .github, supabase, node_modules, tests, scripts, source map, SQL và symlink.
- Cập nhật validate workflow và hợp đồng test để dùng verifier tương thích; không hạ tiêu chuẩn release artifact mới.
- Chưa có CI đúng SHA mới; không deploy production.


## 22/12/2026 07:36 GMT+7 — Mở rộng WebKit cho cả iPhone và iPad

- Mở rộng Playwright WebKit từ viewport iPhone 390×844 sang cả iPad 1024×1366; mỗi thiết bị mô phỏng kiểm tra manifest, điều hướng có nhãn, skip-link bàn phím, đăng ký Service Worker và fallback offline 503.
- Tạo ảnh QA riêng cho từng viewport; ghi rõ WebKit mô phỏng không thay thế Safari/VoiceOver trên thiết bị iOS thật.
- Chưa có CI đúng SHA mới; không tuyên bố kết quả thiết bị thật.


## 22/12/2026 07:38 GMT+7 — Điều chỉnh kiểm thử offline theo giới hạn WebKit

- CI Browser trên SHA `50933611103` đã cài WebKit thành công; kiểm thử iPhone/iPad viewport, manifest, điều hướng, skip-link và Service Worker đi qua đến bước offline.
- WebKit báo lỗi nội bộ khi Playwright điều hướng trang trong trạng thái offline (`Page.goto: WebKit encountered an internal error`), không trả response để xác nhận fallback. Không xem đây là PASS.
- Điều chỉnh: giữ kiểm thử WebKit cho hai viewport và đăng ký Service Worker; chuyển kiểm thử navigation offline 503 sang Chromium mobile trong cùng workflow, nơi Playwright hỗ trợ offline ổn định hơn. Ghi rõ không thay thế Safari/VoiceOver thật.
- Chờ CI đúng SHA mới; chưa có kết quả iOS thật.


## 22/12/2026 07:40 GMT+7 — Sửa cách kích hoạt điều hướng offline Chromium

- CI WebKit iPhone/iPad trên SHA `922fd1cd2b4216e77a82c871f091c12c6dfc1e85` đã qua cài đặt và các bước WebKit; kiểm thử offline Chromium không nhận status 503 khi gọi `page.goto` lại cùng URL.
- Nguyên nhân khả dĩ: điều hướng cùng URL được xử lý qua cache/đường điều hướng của browser, không tạo request điều hướng mới như kỳ vọng. Đã đổi sang xác nhận Service Worker controller rồi `page.reload()` khi offline.
- Chưa có CI đúng SHA sửa; không đánh dấu offline PASS.


## 22/12/2026 07:42 GMT+7 — Làm mới fixture để kiểm tra offline fallback thực sự

- CI trên SHA `881db876388252c935c95b0206135296b6968885`: Validate và PostgreSQL PASS; WebKit viewport/PWA bước trước đi qua nhưng kiểm thử offline Chromium vẫn nhận status khác 503 khi reload cùng trang đã tải.
- Nguyên nhân phù hợp với quan sát: app.html đã được tải online nên HTTP cache của browser có thể phục vụ lại trang, không kích hoạt lỗi mạng trong fetch của Service Worker.
- Sửa test: cài và kích hoạt Service Worker từ `index.html`, chưa tải `app.html`; chuyển offline rồi điều hướng lần đầu đến app.html để buộc đi qua network-failure fallback. Bổ sung thông báo status cụ thể nếu thất bại.
- Chưa có CI đúng SHA mới; không đánh dấu offline PASS.


## 22/12/2026 07:44 GMT+7 — Buộc bỏ qua HTTP cache khi kiểm tra offline

- Lượt kiểm thử offline dùng trang index để cài Service Worker rồi truy cập app.html lần đầu; CI trước đó vẫn nhận HTTP 200, cho thấy browser có thể trả nội dung từ HTTP cache.
- Bổ sung header `Cache-Control: no-cache` cho điều hướng offline và thêm chẩn đoán response có đến từ Service Worker hay không.
- Chưa có CI đúng SHA mới; tiếp tục phân biệt lỗi cache trình duyệt với lỗi fetch handler, không đổi kết quả thành PASS giả.


## 22/12/2026 07:46 GMT+7 — Xóa cache trình duyệt trước khi thử offline

- CI trên SHA `dcf098eb14186b24434ac67a99053ccaa6d0dcc4`: WebKit iPhone/iPad và đăng ký Service Worker hoàn tất; Chromium offline fallback vẫn nhận HTTP 200 từ Service Worker, dù app.html chưa được chủ động điều hướng trước đó.
- Bằng chứng response có `from_service_worker=true`; khả năng còn HTTP Cache hoặc CacheStorage trong context. Bổ sung CDP `Network.clearBrowserCache`, xóa CacheStorage trước khi ngắt mạng, giữ Service Worker controller và sau đó điều hướng.
- Chưa có CI đúng SHA mới; không coi offline là PASS cho đến khi nhận 503 cùng màn hình ngoại tuyến.


## 22/12/2026 07:48 GMT+7 — Cô lập lỗi offline bằng cách ngắt HTTP server trong test

- CI trên SHA `b28bf3efd205d270560cb798d12ff280860a612e`: nhóm offline Chromium vẫn nhận HTTP 200 từ Service Worker dù đã xóa HTTP cache và CacheStorage. Điều này cho thấy fetch nội bộ của SW vẫn có đường trả dữ liệu, nên không thể kết luận fallback mạng.
- Sửa harness: ghi PID HTTP server; sau khi WebKit kiểm tra xong, dừng server trong test Chromium, xóa cache, giữ Service Worker controller và điều hướng tới app.html chưa tải. Mục tiêu là buộc fetch mạng thất bại thực sự.
- Không thay đổi dữ liệu, không deploy; chưa có CI đúng SHA mới.


## 22/12/2026 07:33 GMT+7 — Tổng kết lượt A/B/C/D

- [x] A — Đã viết công cụ Supabase Storage REST backup/verify/restore, manifest SHA-256, kiểm tra PDF 5 MiB, đường dẫn an toàn, chống ghi đè, xác minh lại sau phục hồi; thêm workflow staging chỉ xử lý fixture UUID cố định.
- [ ] A — Chưa chạy Storage thật: workflow `50935710362` completed/success nhưng các bước backup/verify/restore đều skipped vì GitHub Environment staging chưa có URL, project ref và service-role key. Chưa có RPO/RTO.
- [x] B — WebKit Playwright kiểm tra viewport iPhone 390×844 và iPad 1024×1366, manifest, điều hướng, skip-link bàn phím và Service Worker; Chromium mobile kiểm tra offline fallback HTTP 503. Workflow Browser QA `50935710365` PASS.
- [ ] B — Chưa kiểm thử Safari trên iPhone/iPad thật, VoiceOver hoặc thao tác cài PWA từ màn hình chính. WebKit viewport không thay thế thiết bị thật.
- [x] C — Kiểm tra hợp đồng SQL cho CV và Web Push; truy vấn metadata/policy read-only xác nhận RLS bật trên applications, candidate_documents, job_alert_preferences, web_push_subscriptions; bucket candidate-cvs private, giới hạn 5 MiB/PDF, policy đọc owner/reviewer/admin, upload owner, xóa CV mồ côi.
- [ ] C — Chưa chạy JWT hai tài khoản thật trên Supabase staging; không gửi Web Push thật. Không dùng service-role để giả lập kết quả RLS người dùng.
- [x] D — Validate dựng lại artifact từ main cũ trong worktree tạm và verifier rollback xác nhận index.html, app.html, sw.js, không có tệp riêng tư. Không deploy.
- [ ] D — Chưa diễn tập rollback GitHub Pages production; không dispatch workflow trên main.
- **CI code SHA:** `d6e2fddec20a195ef73d5a822c03c5606d01b848`; Validate, Browser QA, PostgreSQL staging, agent-config, Pages validation và Storage staging workflow đều completed/success. Storage thật skipped; Pages deploy skipped. CI này kiểm chứng mã, không xác nhận các hạng mục thiết bị thật hoặc Storage thật.
- **Main:** `b22710116ab8875b82ea11f90e8b1d2bdc4d80f7`, không thay đổi. **PR #65:** Draft, base main, mergeable clean.
- **Rollback:** revert các commit trên nhánh tích hợp; không cần migration, không có thay đổi production.


## Ghi chú bảo toàn lịch sử

Commit kiểm thử `test: düz độ dài project ref staging giả lập` có một từ gõ nhầm ngoài tiếng Việt. Không sửa/xóa lịch sử commit vì không force-push; nội dung mã, tài liệu và các commit tiếp theo tiếp tục dùng tiếng Việt.


## 22/12/2026 20:29 GMT+7 — P2 đo P50/P95 thuần trong PostgreSQL và đối chiếu P0–P8

- Vai trò logic thực sự tham gia: A01 điều phối; A02 roadmap; A03 kiến trúc; A09 dữ liệu; A10 tìm kiếm; A18 hiệu năng/SEO; A19 kiểm thử; A21 CI/CD; A22 review; A24 tài liệu. Đây là phân vai công việc trong lượt, không phải các tiến trình độc lập.
- Mục tiêu: đọc main/SHA, AGENTS.md, registry A01–A24, roadmap, PR #65 và CI; kiểm tra bằng chứng P0–P8; cải thiện phép đo P2 để tách thời gian truy vấn PostgreSQL khỏi thời gian khởi động tiến trình psql.
- Main trước/sau: `b22710116ab8875b82ea11f90e8b1d2bdc4d80f7`, không thay đổi. PR #65 base main, Draft, mergeable; head trước lượt `cb68012eb26e26a033362b89284e51d537f94824`. Nhánh `integration/p0-p8-20261221`.
- CI đã đối chiếu trên PR head `cb68012eb26e26a033362b89284e51d537f94824` (workflow chạy trên merge SHA `1db69bc84cf3c1499d5e4b7e390bd6b8e0bddab7`): Validate `50936146850` success; Agent configuration `50936146770` success; PostgreSQL staging `50936146780` success; Browser QA `50936146774` success; Pages validation `50936146790` success và deploy skipped; Storage QA `50936147104` success nhưng phần Storage thật skipped.
- Đã đọc log Storage QA: `HYJOBS_STORAGE_STAGING_PROJECT_REF`, `HYJOBS_SUPABASE_URL` và `HYJOBS_SUPABASE_SERVICE_ROLE_KEY` đều rỗng. Vì vậy CI xanh không chứng minh backup/restore Supabase Storage thật.
- Browser QA: 14 luồng acceptance trong log PASS; WebKit iPhone/iPad viewport, PWA và bàn phím; Chromium offline fallback PASS. Không thay thế Safari/VoiceOver hoặc thiết bị iOS thật.
- Validate: 63 smoke tests PASS; release manifest và artifact allowlist được kiểm tra; dựng lại artifact main cũ trong worktree để kiểm tra rollback PASS. `npm ci` có cảnh báo 3 lỗ hổng mức high trong dependency audit; chưa xử lý trong lượt này vì cần rà soát dependency độc lập, không chạy `npm audit fix --force`.
- PostgreSQL staging workflow PASS trên fixture; workflow hiện có EXPLAIN ANALYZE. P50/P95 A/B cũ là số đo bao gồm khởi tạo psql nên không phải latency thuần.
- Commit `4550ef9f56ab95c22086caa56aea9ed2ceec825f`: thêm `tests/sql/staging-query-latency.sql`, làm nóng 3 lượt rồi lấy 20 mẫu cho mỗi truy vấn duyệt tin và lọc địa điểm/ngành nghề; đo bằng `clock_timestamp()` phía server, xác nhận tổng 100.000 và 12 kết quả/trang, tính P50/P95/max; xuất `qa-postgres-query-latency.json`.
- Commit `df2843cae9ebe48da0b6abf770f1d13384956e3c`: nối bước đo vào `.github/workflows/staging-sql-qa.yml` sau EXPLAIN ANALYZE và đưa JSON vào artifact `postgres-load-qa`.
- Commit `b27b471a5b675cd1c14eb054024cd8b0771d770b`: cập nhật `docs/agent-control/roadmap.md` theo bằng chứng mới và ghi rõ các gate còn mở.
- Tệp thay đổi trong lượt: `tests/sql/staging-query-latency.sql` (mới); `.github/workflows/staging-sql-qa.yml`; `docs/agent-control/roadmap.md`; tệp nhật ký này.
- CI SHA mới sau các commit `4550ef9`, `df2843c` và tài liệu `b27b471` chưa xuất hiện tại thời điểm ghi; chưa có artifact P50/P95 thuần mới. Không lấy CI SHA cũ làm bằng chứng cho thay đổi mới.
- Trạng thái P0–P8: P0 có đồng bộ phiên và backup/restore local/test giả lập; Storage thật/RPO/RTO còn chặn bởi thiếu staging credentials. P1 CSS contract PASS, thiết bị thật còn mở. P2 indexes, load/A-B fixture, EXPLAIN đã có; benchmark server-side mới chờ CI. P3 policy/RPC contract PASS, JWT đa tài khoản staging chưa có. P4 revision/concurrency logic và fixture PASS, tài khoản thật chưa test. P5 PDF tests PASS, Storage thật chưa test. P6 CSV Formula Injection PASS, cần xác minh số liệu/role staging. P7 WebKit/Chromium CI PASS, Safari/VoiceOver thật chưa test. P8 artifact validation/rollback build PASS, chưa có Pages staging hoặc rollback production.
- Quyết định: chỉ chạy phép đo mới trên PostgreSQL service tạm và fixture tổng hợp; không kết nối Supabase production, không ghi dữ liệu thật, không gửi Web Push, không thay secrets, không deploy. Giữ PR #65 Draft.
- Rủi ro: 20 mẫu mỗi truy vấn là benchmark CI ban đầu, chưa đủ xác lập SLA; kết quả chịu ảnh hưởng cache/runner. Cần đọc JSON và EXPLAIN artifact sau CI mới, tăng mẫu nếu biến thiên lớn, chạy benchmark trên staging có dữ liệu đại diện sau khi được cấp.
- Rollback: revert `4550ef9f56ab95c22086caa56aea9ed2ceec825f` và `df2843cae9ebe48da0b6abf770f1d13384956e3c` trên nhánh PR #65; không cần migration, không ảnh hưởng production. Tài liệu chỉ cần revert commit tương ứng nếu muốn khôi phục roadmap.
- Việc tiếp theo: xác minh CI đúng SHA mới và artifact P50/P95; tiếp tục gate CV Storage staging, RLS JWT nhiều tài khoản, kiểm thử phỏng vấn đồng thời, dashboard role, thiết bị iOS thật và rollback staging.
