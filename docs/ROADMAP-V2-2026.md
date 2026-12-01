# Lộ trình hoàn thiện Hưng Yên Jobs sau v2.0.0

Cập nhật: **02/11/2026**. Nền tảng hiện tại: [GitHub Pages](https://infiniti-money.github.io/Web-tuyen-dung/app.html) + Supabase `hung-yen-jobs`. Mục tiêu: từ bản v2.0.0 đã có quy trình tuyển dụng thực tế sang phiên bản vận hành tin cậy, bảo vệ dữ liệu và mở rộng có kiểm soát.

## Nguyên tắc không được phá vỡ

- Không tạo lại Supabase, đổi URL, đổi tài khoản Admin, xóa đơn ứng tuyển hoặc tệp CV đang sử dụng.
- Duy trì RLS đối với ứng viên, nhà tuyển dụng, Admin; private Storage `candidate-cvs`, signed URL theo quyền, bảo vệ các secrets.
- Merge chỉ khi chạy CI thành công, có mô tả rủi ro/rollback và có kết quả kiểm thử phù hợp.
- Email/Web Push tự động chỉ gửi **sau khi người dùng tự nguyện bật**, đã cấu hình nhà cung cấp và kiểm thử không gửi trùng.
- Chi phí ước lượng hoặc hành động xóa dữ liệu production cần được người quản trị phê duyệt riêng.

## v2.1 — Quyền riêng tư, kiểm tra CV và an toàn dữ liệu (đang triển khai)

- [x] Xác nhận bucket `candidate-cvs`: `public=false`, tối đa 5 MiB, MIME `application/pdf`.
- [x] Bổ sung kiểm tra chữ ký PDF `%PDF-` và giới hạn kích thước, MIME, tên tệp tại **cả hai luồng tải lên**. Không đọc nội dung CV lên log.
- [x] Kiểm thử file PDF thật/giả, sai phần mở rộng, quá dung lượng bằng smoke test Node.
- [ ] Công bố thông tin sử dụng dữ liệu cá nhân, thời hạn lưu và kênh nhận yêu cầu xóa có người phụ trách; cần xác nhận email liên hệ chính thức và rà soát chính sách trước khi công bố.
- [ ] Quy trình xóa theo yêu cầu có kiểm tra liên kết `applications` và Storage, bảo đảm không xóa CV đang được nhà tuyển dụng xem/đang xử lý.
  - Đã chuẩn bị cổng kiểm soát đóng yêu cầu xóa (bước `in_review`, phản hồi chi tiết, xác nhận thủ công và trigger bảo vệ API). Chưa coi quy trình xóa hoàn tất cho đến khi có backup/restore, xác minh liên kết Storage và nghiệm thu thật.
- [ ] Kiểm thử riêng file PDF chứa nội dung nguy hiểm và phương án quét trên **máy chủ**. Kiểm tra magic bytes phía client chỉ là một lớp kiểm tra, **không phải** quét virus hoặc bảo đảm toàn vẹn PDF.
- [ ] Kiểm thử bằng điện thoại iOS/Android và tài khoản thật, có biên bản nghiệm thu.

**Điều kiện hoàn tất v2.1:** tài liệu dữ liệu cá nhân được người vận hành phê duyệt, quy trình yêu cầu xóa hoạt động an toàn, RLS và kiểm thử CV hoàn chỉnh.

## v2.2 — Sao lưu, phục hồi và vận hành

- [ ] Kế hoạch sao lưu cả PostgreSQL lẫn bucket `candidate-cvs` và phiên bản file frontend.
- [ ] Phục hồi trên dự án thử nghiệm riêng; xác minh liên kết hồ sơ/Storage và phép mở CV, không thử ghi đè production.
- [ ] Tài liệu RPO/RTO, vận hành khi lỗi, kiểm soát quyền đối với bản sao lưu.
- [ ] Định kỳ kiểm tra log lỗi Supabase, dung lượng Storage và tình trạng CI.

## v2.3 — Chống spam, quyền truy cập và tin cậy

- [x] Bổ sung frontend Turnstile cho đăng nhập/đăng ký/gửi lại xác minh, truyền `captchaToken` đến Supabase Auth để hệ thống xác minh ở server sau khi kích hoạt provider. **Mặc định chưa bật** vì chưa cấu hình Site Key/Secret Key.
- [ ] Kích hoạt Cloudflare widget và Supabase Auth CAPTCHA bằng Site Key/Secret Key thật; kiểm thử sign-in/sign-up và token hết hạn trên thiết bị thật.
- [ ] Tăng cường Turnstile Siteverify phía máy chủ cho API tạo hồ sơ ứng tuyển và đăng tin, đồng thời ngăn truy cập insert trực tiếp để tránh vượt CAPTCHA bằng REST.
- [x] Giới hạn tần suất ở tầng PostgreSQL: 15 đơn/30 phút/ứng viên và 50 tin/24h/doanh nghiệp, có advisory lock và kiểm thử rollback.
- [ ] Cần xác minh CAPTCHA/Turnstile phía máy chủ và bảo vệ đăng ký Auth trước bot, kết hợp giám sát/giới hạn IP.
- [ ] Giải quyết Security Advisor `Leaked Password Protection Disabled` theo tính năng/gói Supabase thực tế.
- [ ] Kiểm thử RLS theo Ứng viên, Nhà tuyển dụng, Admin, khách; signed URL hết hạn và phân quyền giữa doanh nghiệp.

## v2.4 — Email & Web Push tự động (cấu trúc đã có, chưa kích hoạt gửi thật)

- [x] Có Edge Function `job-alert-dispatch`, log chống gửi trùng và cơ chế đồng ý nhận thông báo.
- [ ] Cấu hình email sender đã xác minh, API key lưu an toàn; không tái sử dụng SMTP xác nhận Auth cho gửi hàng loạt không kiểm soát.
- [ ] Tạo VAPID, chỉ đưa public key lên GitHub Pages; private key giữ trong Supabase Secrets.
- [ ] Kiểm thử email/Push với tài khoản tự đăng ký, xác minh rút đồng ý và bảo vệ không gửi trùng.
- [ ] Chỉ sau nghiệm thu mới bật GitHub Actions dispatch định kỳ; theo dõi lỗi nhà cung cấp.

**Theo dõi:** [Issue #16](https://github.com/infiniti-money/Web-tuyen-dung/issues/16).

## v2.5 — Nâng cao trải nghiệm thương mại và quy mô lớn

- [ ] Phân trang và bộ lọc phía PostgreSQL thay vì lọc 1.000 tin trên trình duyệt.
- [ ] Mô hình doanh nghiệp nâng cao, tìm kiếm theo khu vực/ngành/mức lương và đánh giá chất lượng tin.
- [ ] Dashboard quản trị có lịch sử thao tác, xuất dữ liệu giới hạn quyền, cảnh báo việc làm có dấu hiệu spam.
- [ ] Theo dõi hiệu quả tuyển dụng theo hướng tổng hợp, không để lộ CV/dữ liệu cá nhân cho người không được cấp quyền.

## Trạng thái nền tảng tại thời điểm bắt đầu

- Bản v2.0.0 đã phát hành, không có PR mở trong lượt rà soát.
- Supabase có 4 người dùng, 1 application, 1 CV PDF đang lưu; chưa tiến hành xóa dữ liệu.
- Kiểm tra Security Advisors: vẫn còn cảnh báo `auth_leaked_password_protection`. Thông tin RLS không có chính sách ở bảng log gửi là có chủ đích (không cấp quyền client).
- Nhánh triển khai v2.1 đầu tiên: `feat/v2.1-cv-safety-roadmap-20261102`.

## Tài liệu và điểm theo dõi

- [Issue #6 — Production readiness](https://github.com/infiniti-money/Web-tuyen-dung/issues/6).
- [Issue #14 — QA bằng tài khoản thật](https://github.com/infiniti-money/Web-tuyen-dung/issues/14).
- [Issue #16 — Resend và Web Push](https://github.com/infiniti-money/Web-tuyen-dung/issues/16).
- [Báo cáo kiểm thử nền tảng](../QA-ACCEPTANCE.md).

## Nâng cấp tìm kiếm và tin đã lưu — 02/12/2026

- Tìm kiếm có dấu/không dấu, nhiều từ khóa không phụ thuộc thứ tự, gồm vị trí, ngành, yêu cầu và doanh nghiệp.
- Danh sách khám phá chỉ lấy tin đã xuất bản của doanh nghiệp đã duyệt; thứ tự phân trang ổn định theo ngày và ID.
- Tin đã lưu truy vấn riêng theo ID (tối đa 100 ID/lượt), không phụ thuộc 1.000 tin mới nhất; không hiển thị tin đã đóng hoặc doanh nghiệp chưa duyệt.
- Không thay đổi Supabase schema, RLS, tài khoản, CV hoặc cấu hình sản xuất. Phân trang tìm kiếm phía máy chủ vẫn là nhiệm vụ riêng của v2.5.
- Nghiệm thu: smoke test mới và CI/QA trình duyệt trên PR. Rollback bằng revert commit nếu có hồi quy.

## Nâng cấp tiếp 02/12/2026
- PR #34 đã đạt 5 workflow, bao gồm SQL PostgreSQL cô lập, và hợp nhất main. Search RPC/lịch vẫn tắt mặc định.
- Bổ sung phản hồi ứng viên theo revision của lịch, ngăn doanh nghiệp sửa phản hồi và vô hiệu phản hồi cũ khi đổi lịch. SQL chưa chạy production.
- Bổ sung kiểm thử dataset 10.005 tin, UI RPC giả lập, provider giả lập không mạng, trạng thái aria-busy và bố cục in CV.
- Giới hạn: chưa có Supabase staging hoàn chỉnh, chưa bật flags, chưa chống trùng lịch nhiều hồ sơ, chưa nghiệm thu PDF trên thiết bị thật. Rollback: revert PR; không có migration production.

## Nâng cấp chống trùng lịch và giao diện — 02/12/2026
- PostgreSQL staging: bảng đặt chỗ riêng, exclusion constraints theo ứng viên/doanh nghiệp, thông báo xung đột chung, kiểm thử chồng lịch/hủy/giờ liền kề. Chưa áp dụng production; cần audit owner function và Supabase staging thật.
- Giao diện sáng/tối trang chủ và workspace, chỉ lưu tùy chọn hiển thị; PDF test Chromium từ CV giả lập, không tải lên Storage.
- Dashboard pipeline count exact; mock provider kiểm thử 20 lượt claim trùng; cache CSS không làm hỏng tải mạng khi cache lỗi; canonical/OG.
- Rollback: revert PR, giữ flags SQL tắt. Chưa nghiệm thu PDF trên iOS hoặc migration production.

## Nâng cấp vòng sau PR #36 — 02/12/2026
- PR #36 đã đạt 5 workflow và hợp nhất main; tính năng SQL vẫn tắt trên production.
- Hủy lịch theo revision, trạng thái hủy trên dashboard hai bên; chỉ cập nhật lịch hợp lệ theo RLS. Không gửi email/push phỏng vấn.
- Thống kê 3 tuần hoàn chỉnh theo UTC, không tải dữ liệu cá nhân; bỏ RPC tìm kiếm trùng lần đầu, thêm index thử nghiệm và benchmark fixture.
- Bổ sung chứng chỉ CV, dark mode bảng/form, kiểm tra dữ liệu nhập và khóa nút gửi tin; không thay thế rate limit/CAPTCHA server.
- Backup/restore CI dữ liệu giả lập bằng PostgreSQL 17; không sao lưu hoặc ghi dữ liệu production. Cần nghiệm thu staging Supabase đầy đủ, Storage và RPO/RTO trước triển khai migration.
- Rollback frontend: revert PR. SQL vẫn trong docs/sql, không chạy migration tự động.

## Vòng nâng cấp sau PR #37 — 02/12/2026
- Search RPC chuẩn hóa token một lần và chuỗi tìm kiếm một lần/mỗi dòng, không trả search_text. Thêm fixture 100.000 tin phù hợp sau backup/restore 10.005 tin, kiểm tra trang 8.334 và lọc lương, timeout 30 giây trên CI; chưa suy ra hiệu năng production.
- Thông báo phỏng vấn nội bộ hai chiều bằng trigger private, RLS chỉ đọc của người nhận; không email/push; frontend chỉ hiện 20 sự kiện trong tối đa 100 hồ sơ.
- Dashboard báo cáo hôm qua, 7 ngày đã hoàn tất và tháng trước (UTC), không tải hồ sơ cá nhân. Mẫu CV thứ tư quản lý/chuyên gia, ngoại ngữ, test PDF giả lập; bổ sung CSS sáng/tối và theme-color, SEO/accessibility.
- Không công bố lỗi backend chi tiết có mã lỗi; chưa kích hoạt CAPTCHA server hoặc anti-fraud tự động.
- Cổng v2.5: CI trên SHA mới, nghiệm thu Supabase staging thật (Auth/Storage/RLS/REST RPC), backup/restore DB và bucket CV, kiểm thử thiết bị thật, phê duyệt chính sách dữ liệu, rollback và smoke test production. Giữ flags tắt, không migration/deploy Edge Function tự động. Không phát hành v2.5 cho đến khi đủ bằng chứng.

## Vòng sau PR #38 — 02/12/2026
- PR #38 đạt 4 workflow; CI ghi nhận 100.000 tin giả lập, truy vấn trang cuối 1.504,701 ms; 10.005 tin 144,799 ms. Không coi đây là SLA hoặc kết quả tải đồng thời production.
- Trung tâm thông báo phỏng vấn có bộ lọc chưa đọc, RPC SECURITY INVOKER đánh dấu đọc, RLS theo người nhận và cấm thay đổi nội dung sự kiện. Vẫn tắt trên production.
- Báo cáo ngày/tuần/tháng chọn khoảng và xuất CSV chỉ số tổng hợp, không chứa dữ liệu cá nhân. CV chọn mật độ và bố cục preview desktop; PDF test 4 mẫu bằng Chromium.
- Sửa skip link không đổi route, từ chối URL Push có query, không cache CSS redirect. Không thay đổi service provider/secrets/schema production.
- Cổng phát hành v2.5 vẫn chờ Supabase staging đầy đủ, kiểm thử Auth/Storage thật, backup bucket CV, kiểm thử thiết bị và anti-spam server. Rollback revert PR; giữ flags tắt. Không phát hành stable khi chưa đạt.

## Vòng sau PR #39 — 02/12/2026
- PR #39 đạt 4 workflow và hợp nhất main; báo cáo CSV và PDF 4 mẫu đã qua CI.
- Thêm benchmark 4 client đồng thời, 12 truy vấn trên 100.000 tin, báo cáo JSON P50/P95/max có cả thời gian khởi động psql. Chưa phải kiểm thử tải production.
- Test migration rate limit hiện hữu (15 hồ sơ/30 phút, 50 tin/24h) trong fixture rollback; kiểm tra độ dài nội dung server và tín hiệu kiểm duyệt riêng tư. Tín hiệu từ khóa có thể sai, không tự khóa tài khoản hay kết luận lừa đảo; chưa có giao diện duyệt tín hiệu private.
- Trung tâm thông báo làm mới, test browser mock đánh dấu đọc, timestamp server; biểu đồ tương tác và CSV; CV màu nhấn và Liquid Glass cải thiện thêm.
- Cổng v2.5 xem docs/releases/v2.5-readiness.md. Giữ flags tắt, không migration production. Rollback revert PR.

## Vòng sau PR #40 — 02/12/2026
- PR #40 đạt 4 workflow và hợp nhất. Benchmark 100.000 tin, 4 client/12 truy vấn: P50 1561,73 ms, P95/max 1607,86 ms, 12/12 hợp lệ; có thời gian khởi động psql, không phải SLA production.
- Tối ưu sort/page bằng dữ liệu hẹp, lấy lại nội dung chỉ sau chọn ID; giữ nguyên giao diện RPC và chạy lại benchmark.
- Trung tâm kiểm duyệt đọc-only, RPC private SECURITY DEFINER kiểm tra admin, wrapper public INVOKER, không cấp quyền đọc bảng private. Kiểm thử anon/ứng viên/doanh nghiệp/admin; feature flag reviewSignals mặc định tắt.
- CV thêm dự án tiêu biểu, giao diện lọc tín hiệu mobile, E2E mock và kiểm thử XSS. Không tự phê duyệt/từ chối tin. Chưa nâng cấp toàn bộ giao diện hay triển khai DB thật; rollback revert PR, giữ flags tắt. V2.5 chưa đủ điều kiện.

## Vòng sau PR #41 — 02/12/2026
- CI PR #41 đạt 4/4; P50 2041,81 ms (+30,7%), P95 2120,90 ms (+31,9%) so với #40; chưa xác định nguyên nhân do runner khác. Thêm A/B cùng runner, 24 mẫu mỗi phương án, đối chiếu kết quả và đảo thứ tự thử.
- Nhật ký ghi nhận xem xét theo revision tín hiệu, admin-only, idempotent; nội dung thay đổi cần xem xét lại. Không tự đổi trạng thái tin. Bảng private không cho client đọc trực tiếp; xóa tin sẽ xóa nhật ký gắn với tin, cần chính sách lưu giữ trước production.
- Cải thiện bố cục lọc và in CV. Chưa nghiệm thu Supabase staging thực, chưa bật flags hoặc phát hành v2.5. Rollback revert PR.
