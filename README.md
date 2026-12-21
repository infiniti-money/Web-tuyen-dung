# Hưng Yên Jobs — Nền tảng tuyển dụng khu vực Hưng Yên

**Phiên bản chính thức:** v2.0.0 · GitHub Pages + Supabase PostgreSQL, Auth, Storage và RLS  
**Supabase project:** `hung-yen-jobs` · Singapore · `lxarzbxymgjomsztftqj`

[**Ghi chú phát hành v2.0.0**](docs/releases/v2.0.0.md) · [**Website đang chạy**](https://infiniti-money.github.io/Web-tuyen-dung/app.html) · [**Lộ trình v2.1–v2.5**](docs/ROADMAP-V2-2026.md) · [**Quyền riêng tư & SOP khôi phục**](docs/OPERATIONS-DATA-PROTECTION.md)

## Mục lục

- [Đường dẫn và vai trò](#đường-dẫn-và-vai-trò)
- [Sử dụng theo vai trò](#sử-dụng-theo-vai-trò)
- [Kiến trúc và cấu trúc](#kiến-trúc-và-cấu-trúc)
- [Chạy thử cục bộ](#chạy-thử-cục-bộ) · [Kiểm thử và ảnh QA](#kiểm-thử-và-ảnh-qa)
- [Giao diện](#giao-diện) · [Trạng thái triển khai](#trạng-thái-triển-khai) · [Triển khai](#triển-khai)

## Đường dẫn và vai trò

| Giao diện | Vai trò | Phạm vi |
| --- | --- | --- |
| [Trang giới thiệu](index.html) | Khách | Trang đích, các tin minh họa không phải tin tuyển thật |
| `app.html#jobs`, `#job/<uuid>` | Khách | Lọc và xem tin đã duyệt |
| `app.html#company/<uuid>` | Khách | Xem hồ sơ doanh nghiệp công khai |
| `app.html#saved`, `#account` | Khách/người dùng | Lưu việc, đăng nhập và cập nhật hồ sơ |
| `app.html#dashboard` | Người dùng đã đăng nhập | Hiển thị chức năng theo vai trò ứng viên, tuyển dụng hoặc admin |
| `app.html#cv`, `#alerts`, `#interviews` | Người dùng có quyền | CV ứng viên, cài đặt nhận tin, thông báo phỏng vấn trong ứng dụng |
| `app.html#privacy`, `#data-rights` | Người dùng | Xem chính sách và gửi yêu cầu dữ liệu theo điều kiện của màn hình |
| `app.html#admin-rights`, `#admin-review` | Admin | Xử lý yêu cầu dữ liệu; tín hiệu kiểm duyệt chỉ xuất hiện khi bật cấu hình |

Các phần sau dấu `#` là màn hình bên trong [app.html](app.html), không phải các website hoặc dịch vụ riêng.

## Sử dụng theo vai trò

- **Ứng viên:** tìm tin, xem chi tiết, mở tài khoản để nộp CV PDF; theo dõi hồ sơ và sự kiện phỏng vấn ở bảng điều khiển.
- **Nhà tuyển dụng:** hoàn thành hồ sơ doanh nghiệp, chờ duyệt trước khi xuất bản tin; chỉ quản lý tin và hồ sơ thuộc doanh nghiệp được cấp quyền.
- **Quản trị viên:** duyệt doanh nghiệp và tin, xem báo cáo theo kỳ, xử lý yêu cầu dữ liệu; không tự cấp quyền từ trình duyệt.
- **Bảo mật:** CV lưu riêng tư, kiểm soát truy cập theo Supabase Auth/RLS; không đưa CV hoặc dữ liệu liên hệ thật vào thử nghiệm. Gửi email/Web Push cần cấu hình và sự đồng ý, không mặc định hoạt động.

## Kiến trúc và cấu trúc

```mermaid
flowchart LR
  UI["GitHub Pages · HTML / CSS / JavaScript"] --> AUTH["Supabase Auth"]
  UI --> DB["PostgreSQL · RLS / RPC"]
  UI --> FILE["Storage · CV riêng tư"]
  DB -. "nhà cung cấp được bật" .-> ALERT["Edge Function · thông báo việc làm"]
```

- [src/app.js](src/app.js) điều hướng, xác thực và giao diện theo vai trò; [supabase/schema.sql](supabase/schema.sql) và [migrations](supabase/migrations) giữ hợp đồng dữ liệu.
- [Manifest](manifest.webmanifest) và [Service Worker](sw.js) hỗ trợ cài vào màn hình chính trên trình duyệt phù hợp; không dựa vào việc lưu CV, phiên xác thực hay dữ liệu động để dùng offline.
- [Bảo vệ dữ liệu](docs/OPERATIONS-DATA-PROTECTION.md) · [Nghiệm thu](docs/QA-ACCEPTANCE.md) · [Lộ trình](docs/ROADMAP-V2-2026.md) · [Vai trò AI](docs/agent-control/registry.md).

## Chạy thử cục bộ

Yêu cầu Node.js theo [CI](.github/workflows/validate.yml) và Python 3 để phục vụ tệp tĩnh.

```sh
node scripts/build-pages.mjs
python3 -m http.server 8765 --bind 127.0.0.1 --directory dist
```

Mở `http://127.0.0.1:8765/` để xem trang giới thiệu. **Không đăng nhập, nộp CV hoặc gửi dữ liệu vào `dist/app.html` bằng cấu hình production**: bản dựng giữ cấu hình Supabase công khai của kho. Muốn kiểm các vai trò, dùng [bộ Playwright với dữ liệu giả](tests/ui_acceptance.py) hoặc cấu hình staging riêng đã được duyệt; không đổi file production để chạy local.

## Kiểm thử và ảnh QA

```sh
node --test tests/smoke.test.mjs tests/notification-security.test.mjs
node scripts/build-pages.mjs
```

Ảnh chụp **trang giới thiệu** từ bản dựng `2072ce5` chạy cục bộ: Chromium, chặn kết nối bên ngoài, nội dung tin minh họa có sẵn. Đây là kích thước mô phỏng, không phải ảnh từ iPad/iPhone thật.

| Desktop 1440×900 | Tablet 834×1112 | Điện thoại 390×844 |
| --- | --- | --- |
| [Xem ảnh](docs/screenshots/desktop.jpg) | [Xem ảnh](docs/screenshots/tablet.jpg) | [Xem ảnh](docs/screenshots/mobile.jpg) |

[CI trình duyệt](.github/workflows/browser-qa.yml) dùng fixture và lưu ảnh chụp giao diện của phiên thử dưới artifact `hung-yen-jobs-browser-qa` trong 14 ngày. Ảnh minh họa/ảnh giả lập không thay cho nghiệm thu thiết bị thật. Nếu chụp ảnh để bổ sung README, dùng bản dựng local và dữ liệu mẫu, ghi rõ đường dẫn, kích thước và SHA; không dùng ảnh chứa CV hoặc thông tin ứng viên. Gửi lỗi với vai trò, đường dẫn, bước tái hiện, trình duyệt và SHA; bỏ thông tin định danh.

## Giao diện

- `index.html`: Trang giới thiệu và demo giao diện (các tin có sẵn đều là **minh họa**).
- `app.html`: Hệ thống **dữ liệu thật**, dùng Supabase, dành cho ứng viên, nhà tuyển dụng và quản trị viên.
- `src/app.js`: Xác thực, bảng điều khiển, đăng tin, kiểm duyệt và nộp CV.
- `config.public.js`: Supabase Project URL và **publishable key** cho frontend (không chứa khóa bí mật).
- `supabase/schema.sql`: Cơ sở dữ liệu và chính sách truy cập RLS.
- `docs/DEPLOY.md`: Hướng dẫn xuất bản, quản trị và kiểm thử.

## Đăng nhập bằng Google OAuth (đã bật nút Google)

- Giao diện `#account` có nút **Đăng nhập bằng Google**, kết nối qua `supabase.auth.signInWithOAuth`. Quay lại chính xác trang `app.html` sau khi Google xác minh.
- Giữ nguyên phương thức đăng nhập email/mật khẩu, Cloudflare Turnstile, phân quyền và dữ liệu CV.
- Theo xác nhận của người vận hành đã cấu hình Google Cloud và Supabase, công tắc `config.google.js` đã bật. **Chưa kết luận đăng nhập Google thực tế thành công** trước khi kiểm thử bằng tài khoản thật. Client Secret chỉ lưu trong Google/Supabase.
- Đăng nhập Google mới mặc định được cấp vai trò **Ứng viên**; không tự cấp vai trò Nhà tuyển dụng hoặc Admin.
- [Hướng dẫn Google Cloud → Supabase → GitHub Pages và kiểm thử](docs/GOOGLE-LOGIN-V2.1.md).

## Hồ sơ cá nhân — email, số điện thoại và ngày sinh

- Email lấy trực tiếp từ tài khoản đăng nhập Supabase Auth, hiển thị chỉ đọc, không lưu bản sao vào bảng profiles.
- Số điện thoại và ngày sinh là **thông tin tự nguyện**, có thể nhập khi đăng ký bằng email hoặc cập nhật tại `#account` sau đăng nhập Google/email.
- Supabase `profiles.birth_date` là cột riêng tư; cập nhật chỉ cho phép các cột `full_name,phone,birth_date` với RLS theo chính chủ, không sửa quyền Admin/Nhà tuyển dụng.
- Thông tin này không tự hiển thị trên tin tuyển dụng hoặc trang doanh nghiệp và không tự gửi cho nhà tuyển dụng. Người dùng có thể xóa nội dung đã cung cấp.
- Kiểm thử SQL chủ sở hữu, chặn tài khoản khác và ngày sinh không hợp lệ đã chạy trong giao dịch rollback.

## Bảo vệ đăng ký và đăng nhập bằng Cloudflare Turnstile

- Đã tích hợp widget Turnstile và `captchaToken` vào Supabase Auth cho đăng nhập, đăng ký và gửi lại email xác minh.
- Turnstile hiện **đã bật** trên website bằng Site Key công khai; xác minh CAPTCHA phía Supabase phụ thuộc Secret Key người vận hành đã cấu hình.
- [Cách kích hoạt an toàn trên GitHub Pages](docs/CLOUDFLARE-TURNSTILE-V2.1.md) — không đưa secret key vào repository.
- Bộ lọc/tạo tin, nộp hồ sơ vẫn có PostgreSQL rate limit; Turnstile server-side ở hai luồng ghi là giai đoạn kế tiếp.

## Thông báo tự động (triển khai bảo mật, chờ kích hoạt nhà cung cấp)

- Ứng viên có thể chủ động đăng ký/bỏ đăng ký email tại `#alerts`; thông báo Web Push chỉ được bật khi có khóa công khai và người dùng cấp quyền.
- Supabase `job-alert-dispatch` đã có logic gửi Resend và Web Push theo tin tuyển dụng **mới được duyệt**, ghi log chống gửi trùng theo tài khoản/tin/kênh.
- GitHub Actions `dispatch-job-alerts.yml` được **khóa mặc định** bằng biến `HYJOBS_ALERT_DISPATCH_ENABLED`. Không có khóa và cấu hình email/VAPID thì không gửi.
- Cách kích hoạt bằng secrets, kiểm thử và lưu ý iPhone: [docs/AUTOMATIC_NOTIFICATIONS.md](docs/AUTOMATIC_NOTIFICATIONS.md).

## Tính năng hồ sơ ứng viên và doanh nghiệp nâng cao

- **Đồng bộ việc làm đã lưu theo tài khoản:** chuyển dấu trang ẩn danh khi đăng nhập; dữ liệu sau đó nằm trong Supabase với quyền riêng theo tài khoản.
- **Thông báo việc làm phù hợp:** mục `#alerts` lưu từ khóa, địa điểm, ngành nghề và mức lương; hiển thị gợi ý và tin mới ngay trong website. **Chưa có email hoặc push tự động.**
- **Thư viện CV cá nhân:** mục `#cv` cho phép ứng viên tải/xem/xóa CV chưa được sử dụng và chọn lại CV khi nộp hồ sơ. CV gắn đơn ứng tuyển được giữ an toàn.
- **Hồ sơ doanh nghiệp:** thêm ngành nghề, quy mô, năm thành lập, website HTTPS, phúc lợi; các thông tin chính đã được phê duyệt vẫn cần Admin xử lý nếu thay đổi.
- Chi tiết bảo mật, giới hạn và hướng dẫn: [docs/ACCOUNT_FEATURES_20261031.md](docs/ACCOUNT_FEATURES_20261031.md).

## Nâng cấp trải nghiệm ngày 31/10/2026

- Ứng viên và khách có thể **lưu/bỏ lưu việc làm yêu thích** tại `app.html#saved`. Khách chưa đăng nhập lưu cục bộ theo thiết bị; khi đăng nhập dấu trang được chuyển vào tài khoản Supabase và có thể đồng bộ trên thiết bị khác. Tin đã đóng không hiển thị trong trang đã lưu.
- **Chia sẻ tin** bằng trình chia sẻ của thiết bị (nếu hỗ trợ) hoặc sao chép liên kết.
- **Lọc nhanh theo ngành** trực tiếp từ danh mục ngành của các tin đang tuyển.
- **Nhà tuyển dụng tìm kiếm và lọc hồ sơ nhận được** theo tên/vị trí/trạng thái, dữ liệu tiếp tục qua Supabase RLS.
- Tăng cường thao tác di động và hiển thị tên/dung lượng tệp PDF được chọn trước khi gửi.
- CI Playwright chạy trên bản build **của chính PR** tại máy chủ tĩnh cục bộ, kiểm thử UI mobile. Kiểm thử Admin/Nhà tuyển dụng dùng tài khoản **mô phỏng**, không phải đăng nhập bằng tài khoản thật.

Lưu ý lịch sử: bản nâng cấp giao diện ban đầu chỉ dùng dấu trang tại thiết bị. Các bản nâng cấp tiếp theo đã bổ sung bảng `saved_jobs`, CV cá nhân và thông báo có RLS theo tài khoản. Không xóa dữ liệu ứng tuyển cũ trong các bản nâng cấp.

## Giao diện Marketplace nâng cao

- Trang tìm việc `app.html#jobs` có bộ lọc ngành nghề, địa bàn, mức lương, sắp xếp và phân trang.
- Trang chi tiết công việc `app.html#job/<uuid>` và hồ sơ doanh nghiệp công khai `app.html#company/<uuid>`.
- Dashboard Admin có số liệu nghiệp vụ và hàng đợi duyệt doanh nghiệp/tin với tìm kiếm theo trạng thái.
- Chi tiết phạm vi và giới hạn hiện tại: [docs/MARKETPLACE-UPGRADE.md](docs/MARKETPLACE-UPGRADE.md).

## Chức năng chính

1. Đăng ký tài khoản bằng email, phân quyền ứng viên hoặc nhà tuyển dụng; vai trò admin chỉ do quản trị hệ thống cấp.
2. Doanh nghiệp đăng ký và chờ phê duyệt.
3. Đăng tin tuyển dụng, duyệt tin, xem danh sách việc làm đã xuất bản.
4. Ứng viên nộp hồ sơ, có thể tải CV PDF lên kho lưu trữ **riêng tư**.
5. Nhà tuyển dụng xem hồ sơ của công việc thuộc doanh nghiệp mình, quản lý tiến trình tuyển dụng.
6. Bảo vệ truy cập bằng Supabase Auth và Row Level Security.

## Trạng thái triển khai

- Database Supabase và migrations đã hoạt động; Storage `candidate-cvs` là private. Security Advisor còn cảnh báo **Leaked Password Protection chưa bật**.
- Giao diện đã có cấu hình Supabase trên nhánh `main`.
- GitHub Actions kiểm thử và tự động xuất bản website lên Pages từ nhánh `main`.
- **GitHub Pages đã triển khai thành công**. Đã kiểm thử trực tiếp quy trình Admin duyệt doanh nghiệp/tin, ứng viên nộp CV PDF, Nhà tuyển dụng mở CV và chuyển trạng thái `reviewing`.
- Tài khoản Admin đã được cấp quyền và có thể phê duyệt thực tế. Xác minh email qua SMTP iCloud đã hoạt động trong lượt thử.
- **Chưa coi là production-ready** cho người dùng đại trà: cần chính sách quyền riêng tư/retention, backup và phục hồi, chống spam, kiểm thử đa trình duyệt; xem `docs/QA-ACCEPTANCE.md`.

## Triển khai

Mở [docs/DEPLOY.md](docs/DEPLOY.md) để kích hoạt GitHub Pages, cấu hình Authentication URL và thiết lập tài khoản quản trị.

### Supabase Free — Worker đọc định kỳ mỗi 6 giờ

- Worker `hyjobs-supabase-keepalive` chỉ SELECT tối đa một ID tin đã xuất bản bằng publishable key, không đọc hồ sơ/CV hoặc ghi dữ liệu.
- Cron `17 */6 * * *` (UTC), tương ứng **01:17, 07:17, 13:17, 19:17** giờ Việt Nam.
- **Đã deploy và kiểm chứng cron production ngày 07/11/2026**, HTTP 200. Lịch thử tạm đã được gỡ; hiện chỉ còn lịch 6 giờ. Giữ nguyên các workflow GitHub hiện có. Lịch này không cam kết chống pause gói Free.
- [Cấu hình, secrets, deploy, kiểm thử và điều kiện chuyển lịch cũ](cloudflare/supabase-keepalive/README.md).

**Không bao giờ** đưa Supabase secret key hay service_role key vào frontend.
