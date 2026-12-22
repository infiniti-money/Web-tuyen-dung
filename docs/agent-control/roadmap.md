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
PR #51 bổ sung `tests/account-sync-race.test.mjs` với hai ca hồi quy cho kết quả truy vấn lỗi thời và đăng xuất. Chưa có kết quả CI đúng SHA tại thời điểm ghi; giữ Draft, không merge hoặc deploy.

## 21/12/2026 18:06 GMT+7 — Hiệu chỉnh cây Git PR #51
Head khi đó `94aaf970a39d5e1b57c2df67620ddabf501a7670`; đã xác minh cây Git có 137 mục và giữ `src/app.js`, kiểm thử mới cùng tài liệu.

## 21/12/2026 19:00 GMT+7 — Đưa kiểm thử race vào CI
- PR #51: mở rộng `tests/account-sync-race.test.mjs` thành ba ca gồm đổi tài khoản A→B, đăng xuất khi truy vấn còn chờ và phiên đã đăng xuất.
- `.github/workflows/validate.yml`: thêm lệnh `node --test tests/account-sync-race.test.mjs`; trước đó workflow chính chưa chạy file kiểm thử này.
- Commit test: `9a18c55f38d35dee196ac956017428d0cec0eab6`; commit workflow: `b22b3eec0b4746a1ac0dac099c73662138538bd8`.
- Chưa chạy cục bộ; CI đúng SHA mới đang chờ. Các workflow 5/5 trên SHA cũ không được xem là bằng chứng cho test mới.
- Bước tiếp theo: xác minh CI head mới, mở rộng đường đi bookmark có upsert và lỗi truy vấn; tiếp tục P0–P8.


## 21/12/2026 19:59 GMT+7 — Đối chiếu CI P0
- PR #51 head 8fd03a4eab44b666afccccac5c3286527494ec26: 5 workflow pull_request hoàn tất success (Validate, Browser QA, PostgreSQL staging, Agent configuration, Pages validation). Xem nhật ký để biết run ID.
- PR #51 vẫn Draft; chưa merge/phát hành. Chưa xác minh branch protection/required checks; không lấy CI SHA này làm bằng chứng cho các PR khác.
- PR #46/#49/#56/#57 vẫn mở Draft theo metadata đã đọc. P0 tiếp tục ưu tiên đồng bộ phiên và phục hồi CV; backup Supabase Storage/RPO/RTO còn thiếu.

## 21/12/2026 — P0 kiểm thử đồng bộ tài khoản
- [x] Bổ sung hồi quy A → B → A với request hoàn tất đảo thứ tự trên PR #51; commit `3057a9d99c412e1f1eb2dee398745443e7015918`.
- [x] Bổ sung hồi quy lỗi RPC `42501`: không đánh dấu đồng bộ thành công khi lỗi, cho phép thử lại.
- [ ] Xác minh CI trên SHA mới của PR #51; chưa có kết quả tại thời điểm ghi.
- [ ] Kiểm thử RPC trên staging cô lập; chưa thực hiện.
- PR #46: base SHA cũ hơn main 2 commit nhưng compare cho thấy behind 0, GitHub trả mergeable true; không cần rebase/retarget chỉ vì base SHA cũ.
- PR #57: GitHub hiện trả mergeable true; trạng thái false trước đó không còn tái hiện.
- Chưa merge hoặc phát hành; không tác động production.


## 21/12/2026 21:58 GMT+7 — Trạng thái P0–P8 sau đối chiếu

- PR #51 tại SHA `cb530759351fd035cbb94d94064f5bffc792933a` có 5/5 workflow completed/success (Agent configuration, Pages validation, Validate, Browser QA, PostgreSQL staging); run ID được ghi trong `nhat-ky-phat-trien.md`. Kết quả chỉ xác nhận SHA này.
- Nhật ký phát triển được nối tiếp trên nhánh PR #51. Commit cập nhật nhật ký: `d1feee333025bf4cfd28674eae29241b361584e1`; CI cho SHA nhật ký chưa có kết quả tại thời điểm ghi.
- Giữ PR #51 Draft; không merge chỉ dựa trên CI xanh. PR #46 và #49 vẫn mở Draft; PR #46 có base SHA cũ, cần đối chiếu gate và CI trước tích hợp.
- P1–P8 vẫn là backlog mở; chưa có bằng chứng mới để đánh dấu hoàn thành. Các gate dữ liệu thật, backup/restore Storage, RPO/RTO, kiểm thử thiết bị thật, CAPTCHA server-side và phát hành vẫn chưa đạt nghiệm thu.


## 21/12/2026 22:38 GMT+7 — Bàn giao trạng thái triển khai

- [x] P0 đồng bộ phiên: PR #51 đã tích hợp vào nhánh an toàn; chờ nghiệm thu tổ hợp trên PR #65.
- [x] P0 backup CV ngoại tuyến: công cụ manifest SHA-256, backup, verify, restore đã được đưa vào nhánh tích hợp; chưa thay thế snapshot Supabase Storage.
- [ ] P1 Liquid Glass: PR #58 có thay đổi forced-colors/reduced-motion; chưa tích hợp và chưa nghiệm thu thiết bị thật.
- [ ] P2 truy vấn/RLS/benchmark: PR #59 có migration chỉ mục; chưa có EXPLAIN ANALYZE và P50/P95 staging đủ bằng chứng.
- [ ] P3 bảo mật: PR #60 có thay đổi quyền ứng tuyển/CV; cần kiểm tra RLS đa vai trò và quyền cột trên staging.
- [ ] P4 phỏng vấn: PR #61 có lịch và xử lý revision; cần kiểm thử xung đột hai phía trên staging.
- [ ] P5 CV: PR #62 có kiểm tra PDF; cần kiểm thử upload/download/restore thực tế.
- [ ] P6 dashboard: PR #63 có bảo vệ CSV Formula Injection; cần kiểm thử số liệu, bộ lọc và phân quyền báo cáo.
- [ ] P7/P8: PR #64 có cô lập Web Push và kiểm định artifact; cần xác minh PWA trên iOS và diễn tập rollback.
- PR #65 là nhánh tích hợp an toàn; CI tại SHA `925d97936dce9d86527cc6e2261cf146e879214e` đang chờ, không phát hành.


## 21/12/2026 23:00 GMT+7 — Cập nhật bằng chứng tích hợp P0–P8

- [x] P0: đồng bộ phiên có kiểm soát generation; test đổi tài khoản A→B→A và truy vấn cũ. Backup/verify/restore CV thư mục đã xuất có manifest SHA-256.
- [ ] P0: backup trực tiếp Supabase Storage, lịch tự động và RPO/RTO còn mở.
- [x] P1: Liquid Glass, forced-colors, reduced-motion, focus-visible; Browser QA mobile PASS.
- [x] P2: migration chỉ mục; PostgreSQL staging 100.000 bản ghi, tải 4 client/12 request và A/B baseline/candidate PASS.
- [ ] P2: cần đối chiếu benchmark với dữ liệu staging đại diện production và lưu ngưỡng P95 mục tiêu.
- [x] P3: RLS hồ sơ, RPC thu hẹp dữ liệu, signed URL CV; PostgreSQL staging policy và abuse controls PASS.
- [ ] P3: chưa chạy migration trên production; giữ nguyên quyền bảo vệ cho tới khi nghiệm thu vận hành.
- [x] P4: lịch phỏng vấn, revision compare-and-swap, xử lý xung đột; SQL staging kiểm tra quyền nhà tuyển dụng sau khi hạn chế SELECT trực tiếp PASS.
- [x] P5: xác thực PDF và test; chức năng preview/restore cần nghiệm thu thao tác trên thiết bị thật.
- [x] P6: CSV escape và chống Formula Injection; kiểm thử PASS.
- [x] P7: quyền sở hữu Web Push, giới hạn cache Service Worker; test bảo mật và browser QA PASS.
- [x] P8: release manifest và kiểm định allowlist; PostgreSQL fixture backup/restore, fingerprint và quyền sau restore PASS.
- [ ] P8: chưa diễn tập rollback production; chưa triển khai production.
- **Bằng chứng tổng hợp:** PR #65 Draft, SHA `2be7ff675a6fdf61acf6cb240189dbad7c7cc078`; 5/5 workflow áp dụng hoàn tất success. Job deploy và Supabase Preview skipped có chủ đích. Xem nhật ký phát triển để biết run ID và giới hạn.
- **Bước tiếp theo:** kiểm thử iOS Safari/VoiceOver, backup/restore Supabase Storage staging, RPO/RTO và rà soát thủ công trước khi chuyển PR khỏi Draft.


## 21/12/2026 23:06 GMT+7 — P2 bổ sung EXPLAIN ANALYZE
- [x] Đã đọc artifact benchmark PostgreSQL staging: fixture 100.000 bản ghi, 4 máy khách. A/B baseline P50 2.134,05 ms, P95 2.244,75 ms; candidate P50 1.976,26 ms, P95 2.039,56 ms. Đây là số đo gồm thời gian khởi tạo tiến trình `psql`, không phải độ trễ thuần của truy vấn và không phải SLA production.
- [x] Thêm `tests/sql/staging-explain.sql` để đo hai mẫu truy vấn bằng `EXPLAIN (ANALYZE, BUFFERS, SETTINGS, SUMMARY, FORMAT TEXT)` trên fixture tổng hợp; lưu kế hoạch browse và lọc địa điểm/ngành nghề thành artifact.
- [x] Cập nhật `.github/workflows/staging-sql-qa.yml` để thực thi EXPLAIN sau khi nạp 100.000 bản ghi và tải artifact kết quả.
- [ ] Chờ CI đúng SHA `dc493aca35000b7d92c69e50a78d4fa543f86b1d`; chưa có kế hoạch thực thi mới tại thời điểm ghi.
- [ ] Chưa benchmark trên dữ liệu staging đại diện production; chưa có ngưỡng P95 mục tiêu hoặc RPO/RTO được phê duyệt.
- Không chạy migration production, không dùng PII/CV thật, không thay secrets, không deploy. Rollback bằng revert hai commit P2 trên nhánh PR #65; không cần migration.


## 22/12/2026 00:04 GMT+7 — P0 tăng cường an toàn manifest CV

- [x] Công cụ backup/verify/restore ngoại tuyến kiểm tra manifest theo SHA-256 và không ghi đè đích đã tồn tại.
- [x] Đọc manifest bằng descriptor ổn định; đối chiếu inode/device/kích thước/mtime/ctime và đường dẫn trước-sau khi đọc.
- [x] Từ chối đường dẫn manifest tuyệt đối, traversal, segment không hợp lệ, mục trùng và thứ tự không chuẩn; bổ sung hồi quy tương ứng.
- [ ] Chạy lại toàn bộ CI trên head mới của PR #65; 5/5 ở SHA cũ không được kế thừa.
- [ ] Backup/restore Supabase Storage staging, snapshot, RPO/RTO và diễn tập phục hồi vẫn chưa đạt; công cụ hiện tại chỉ xử lý thư mục đã xuất/cô lập.
- Không chạy production, không dùng CV/PII thật, không thay secrets, không phát hành. Rollback bằng revert các commit P0 trên nhánh PR #65.


## 22/12/2026 — P1 trợ năng
- Đã bổ sung CSS cho `prefers-reduced-motion` và `forced-colors` trên nhánh PR #65, commit `b6a3d5180dbf351ca99d6bddda9c349a18aff699`.
- Chờ CI trên SHA mới và kiểm thử trình duyệt có chế độ tương phản cưỡng bức; không xem kết quả CI SHA trước là bằng chứng cho commit mới.
- Rollback bằng revert commit CSS; không thay đổi dữ liệu hoặc production.


## 22/12/2026 02:58 GMT+7 — P1 kiểm thử hồi quy CSS trợ năng
- Vai trò logic thực sự tham gia: A01 điều phối; A03 kiến trúc; A07 frontend; A17 bảo mật và quyền riêng tư; A19 kiểm thử đơn vị; A20 accessibility; A21 CI/CD; A22 review; A24 tài liệu. Đây là phân vai trong lượt, không phải 24 tiến trình độc lập.
- Nhánh: `integration/p0-p8-20261221`; PR #65; SHA trước `72b9338ffc4369a18ad37b51c6cf1f7bb5367c08`; commit mã mới `c0c3c494a25974e849f57c45de5a0990e9912b3f`.
- Tệp thay đổi: `tests/accessibility-css.test.mjs`; mở rộng kiểm tra forced-colors cho điều khiển biểu mẫu và kiểm tra tắt animation của #root khi prefers-reduced-motion.
- Quyết định: bổ sung vào test hiện có vì workflow validate đã gọi file này; không thêm workflow trùng, không thay đổi runtime CSS trong lượt này.
- Kiểm thử: đã xác minh nội dung test và workflow gọi `node --test tests/accessibility-css.test.mjs`. Chưa có workflow run trả về cho SHA mới tại thời điểm kiểm tra; chưa tuyên bố test/CI PASS.
- Giới hạn: chưa chạy Windows High Contrast, trình đọc màn hình hoặc thiết bị thật; không ghi dữ liệu production.
- Rollback: revert commit `c0c3c494a25974e849f57c45de5a0990e9912b3f` trên nhánh PR #65.
- Việc tiếp theo: kiểm tra workflow đúng SHA; nếu có lỗi, đọc log job và sửa test/selector tương ứng; tiếp tục kiểm tra iOS/WebKit và P0 CV.


## 22/12/2026 04:02 GMT+7 — P1 bổ sung hồi quy forced-colors

- Bổ sung hai kiểm thử xác nhận liên kết dùng LinkText và nút dùng ButtonText/ButtonFace khi hệ điều hành bật chế độ tương phản cưỡng bức.
- Thay đổi chỉ mở rộng kiểm thử CSS hiện hữu, không thay đổi giao diện runtime, API hoặc dữ liệu.
- CI trước lượt: 5 workflow completed/success trên SHA 14f2b138fa6595614cea6715504a8ec7d743d92e; kết quả này không áp dụng cho commit mới.
- Chưa chạy Node cục bộ, chưa có CI đúng SHA mới và chưa kiểm thử Windows High Contrast/NVDA/VoiceOver thật.
- Rollback: revert commit kiểm thử; không cần migration.


## 22/12/2026 — P1 forced-colors hero
- Đã bổ sung màu hệ thống cho hero trang làm việc và hồ sơ doanh nghiệp trong forced-colors; thêm kiểm thử hồi quy tĩnh.
- Chưa xác minh CI trên SHA mới hoặc kiểm thử Windows High Contrast thực tế. Rollback bằng revert commit CSS và test; không có thay đổi production.


## 22/12/2026 05:56 GMT+7 — P1 tăng nhận diện focus trong forced-colors
- Bổ sung viền focus bằng màu hệ thống `Highlight` cho `:focus-visible` và liên kết bỏ qua nội dung khi Windows bật forced-colors; giữ nguyên focus mặc định ở chế độ thường.
- Bổ sung kiểm thử tĩnh xác nhận quy tắc CSS được giữ trong mã nguồn.
- Đây là cải thiện lớp trình bày, không thay đổi JavaScript, API, dữ liệu hoặc cấu hình triển khai.
- Chưa chạy Node/build cục bộ hoặc kiểm thử Windows High Contrast thật; cần CI đúng SHA mới và kiểm thử bàn phím thực tế.
- Rollback: revert hai commit CSS và test; không cần migration.


## 22/12/2026 — P1 skip-link trong forced-colors
- Bổ sung màu chữ LinkText, nền Canvas, viền và focus indicator Highlight cho skip-link khi nhận tiêu điểm trong forced-colors.
- Có kiểm thử hồi quy tĩnh trong `tests/accessibility-css.test.mjs`; chờ CI đúng SHA và kiểm tra trình duyệt thực tế.
- Không thay đổi runtime, dữ liệu hoặc production; rollback bằng revert CSS/test.


## 22/12/2026 07:02 GMT+7 — P1 forced-colors
- [x] Bổ sung hồi quy tĩnh cho nút disabled dùng `GrayText` và skip-link dùng `LinkText`, `Canvas`, `Highlight` trong forced-colors (commit `849f29759ab4ea6491f8346e8e8c7182c2b32dd5`).
- [ ] Chờ CI đúng SHA mới; CI 5/5 của SHA trước không phải bằng chứng cho commit này.
- [ ] Chưa kiểm thử Windows High Contrast, bàn phím và trình đọc màn hình trên thiết bị thật.


## 22/12/2026 07:10 GMT+7 — A/B/C/D: bổ sung nền tảng Storage và PWA

- [x] A: thêm công cụ backup/verify/restore Supabase Storage qua REST, phân trang đệ quy, manifest SHA-256, kiểm tra PDF/5 MiB, không upsert và kiểm tra lại sau restore.
- [x] A: thêm kiểm thử API giả lập bằng CV tổng hợp; không gọi bucket đang hoạt động.
- [x] B: thêm metadata cài đặt iOS, hợp đồng PWA, kiểm thử WebKit mobile/offline/bàn phím vào workflow Browser QA.
- [x] C: mở rộng kiểm thử tĩnh policy Storage: bucket private, owner-only upload, reviewer theo application, admin và xóa CV mồ côi.
- [ ] A: project Supabase staging riêng và bucket phục hồi chưa được cấp; chưa chạy backup/restore Storage thật, chưa có RPO/RTO.
- [ ] B: WebKit CI không thay thế Safari trên iPhone/iPad hoặc VoiceOver thật.
- [ ] C: policy contract chưa thay thế kiểm thử RLS bằng nhiều tài khoản JWT thật trên staging; Web Push chưa gửi thông báo.
- [ ] D: chưa diễn tập rollback Pages production; giữ PR Draft, không merge/release.
- An toàn: project Supabase `hung-yen-jobs` đang hoạt động, bucket `candidate-cvs` có đối tượng; chỉ đọc metadata/policy, không tải hoặc sửa CV.
- Rollback: revert commit trên nhánh tích hợp; không có migration, không thay secrets hoặc dữ liệu production.


## 22/12/2026 07:15 GMT+7 — D: thêm diễn tập dựng lại artifact rollback

- [x] Validate PR dựng lại artifact từ `origin/main` trong git worktree tạm, kiểm tra release manifest và allowlist.
- [x] Thêm kiểm thử hợp đồng: Pages không deploy từ pull_request; deploy phụ thuộc validate; release phiên bản chỉ từ main hoặc dispatch có chủ đích.
- [ ] Chưa chạy rollback production; không dispatch workflow trên main để thử.
- [ ] Chưa có Pages staging độc lập để diễn tập deploy/rollback.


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


## 22/12/2026 20:29 GMT+7 — Đối chiếu P0–P8 và bổ sung benchmark truy vấn thuần

### Trạng thái theo bằng chứng hiện có
- [x] P0 — Đồng bộ phiên: hồi quy đổi A→B→A, logout, request đảo thứ tự và RPC lỗi/retry; 63 smoke tests PASS trên CI SHA `cb68012eb26e26a033362b89284e51d537f94824`.
- [x] P0 — Công cụ backup/verify/restore CV có manifest SHA-256, kiểm tra sai lệch, không ghi đè và bảo vệ path; test giả lập PASS.
- [ ] P0 — Backup/restore Supabase Storage thật chưa chạy: CI Storage run `50936147104` thành công nhưng log xác nhận URL, project ref và service-role key staging đều rỗng nên các bước Storage bị bỏ qua. Chưa có RPO/RTO.
- [x] P1 — CSS Liquid Glass/accessibility đã có forced-colors, reduced-motion, focus-visible và skip-link; CSS contract nằm trong Validate CI.
- [ ] P1 — Chưa kiểm thử Windows High Contrast, VoiceOver/Safari thật và thao tác bàn phím trên thiết bị thật.
- [x] P2 — Chỉ mục tìm kiếm và RPC staging; PostgreSQL fixture 100.000 bản ghi, tải đồng thời và A/B đã chạy; EXPLAIN ANALYZE được lưu artifact.
- [x] P2 — Đã bổ sung tests/sql/staging-query-latency.sql: 3 lượt warm-up và 20 mẫu cho mỗi truy vấn duyệt tin/lọc địa điểm-ngành nghề; tính P50/P95 ngay trong PostgreSQL, loại thời gian khởi động psql.
- [ ] P2 — Chờ CI đúng SHA mới và artifact qa-postgres-query-latency.json; chưa có số P50/P95 thuần mới để công bố. Fixture tổng hợp không thay thế dữ liệu staging đại diện production.
- [x] P3 — Migration/policy contract, RPC giới hạn hồ sơ và signed URL; PostgreSQL staging policy/abuse checks PASS trên CI hiện hành.
- [ ] P3 — Chưa có JWT đa tài khoản trên Supabase staging độc lập; không dùng service-role để giả lập RLS người dùng.
- [x] P4 — Logic lịch và revision, kiểm tra xung đột và quyền trong fixture; Browser QA có các luồng phỏng vấn mô phỏng.
- [ ] P4 — Chưa nghiệm thu hai tài khoản thật đồng thời trên Supabase staging.
- [x] P5 — Kiểm tra PDF, giới hạn kích thước và CV; backup Storage có test giả lập và xác minh SHA-256.
- [ ] P5 — Chưa xác minh restore CV thật từ Supabase Storage staging; chưa đo RPO/RTO.
- [x] P6 — CSV escape/Formula Injection và dashboard smoke; kiểm thử hồi quy nằm trong Validate CI.
- [ ] P6 — Cần đối chiếu số liệu dashboard và quyền export với các role staging thật.
- [x] P7 — WebKit viewport iPhone/iPad, manifest, Service Worker, bàn phím và Chromium offline fallback PASS trong Browser QA run `50936146774`.
- [ ] P7 — Chưa kiểm thử Safari/VoiceOver và cài PWA trên iPhone/iPad thật; WebKit mô phỏng không thay thế thiết bị thật.
- [x] P8 — Release manifest, allowlist artifact và dựng lại artifact main cũ trong worktree để kiểm tra rollback PASS.
- [ ] P8 — Chưa có Pages staging độc lập, chưa diễn tập rollback production và chưa xác minh một release production mới; deploy job trong PR bị skipped có chủ đích.

### Thay đổi P2 trong lượt này
- Commit `4550ef9f56ab95c22086caa56aea9ed2ceec825f`: thêm đo latency server-side.
- Commit `df2843cae9ebe48da0b6abf770f1d13384956e3c`: nối benchmark vào PostgreSQL staging workflow và thêm JSON vào artifact allowlist.
- Main giữ nguyên `b22710116ab8875b82ea11f90e8b1d2bdc4d80f7`. PR #65 tiếp tục Draft, không merge/release.
