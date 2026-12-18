# Roadmap P0–P8

## P0 — Ổn định
- Kiểm tra PR và SHA
- CI đầy đủ
- Benchmark A/B

## P1 — Liquid Glass
- Hệ thống thiết kế
- Responsive sáng/tối
- Kiểm thử trình duyệt

## P2 — Dữ liệu
- EXPLAIN ANALYZE
- P50/P95 đối chứng
- RLS và tải đồng thời

## P3 — Bảo mật
- Chống spam
- Nhật ký kiểm duyệt
- Kiểm tra quyền và XSS

## P4 — Phỏng vấn
- Đặt đổi hủy lịch
- Thông báo hai chiều
- Kiểm thử xung đột

## P5 — CV
- Mẫu CV
- Xem trước
- Kiểm thử PDF

## P6 — Dashboard
- Biểu đồ
- Bộ lọc thời gian
- Xuất báo cáo

## P7 — PWA SEO
- Cache an toàn
- SEO
- Accessibility

## P8 — Phát hành
- Staging độc lập
- Backup và restore CV/DB
- CI và rollback v2.5

PR #42 đã hợp nhất tại 873fd396f378f63211db235772ea9f1d8f93ed34; Pages run 46784236448 thành công. Không đồng nghĩa staging thật đã đạt. Ưu tiên issue #6 và các gate #14, #16, #23, #26; không tự bật dịch vụ.

## 02/12/2026 — P0 phục hồi
Pages main f32073b, run 46846639968 thành công. Bổ sung đối chiếu fingerprint 7 bảng và kiểm tra quyền sau restore fixture PostgreSQL. Chờ CI; chưa nghiệm thu Supabase Storage/CV, RPO/RTO hoặc production. Rollback bằng revert PR kiểm thử.

## 02/12/2026 — P1 trải nghiệm CV
PR #44 đã merge tại 66eacaa846a82c249e574d75300b63d5b2cb3f91 sau 4 workflow đạt. Bổ sung thu gọn xem trước CV, trạng thái aria-expanded, giữ nội dung khi in và xóa thuộc tính trình bày khi reset. Chờ CI trình duyệt; không lưu dữ liệu CV vào bộ nhớ bền vững, không đổi production. Rollback revert PR.

## 03/12/2026 — Sửa CI PR #45
Ba workflow lỗi: kiểm tra tĩnh nhận diện từ khóa trong chú thích, kiểm thử in CV không hiển thị do selector ẩn wrapper. Sửa chú thích và selector in, giữ nguyên kiểm thử bảo mật và trình duyệt. Chờ CI trên SHA mới; không đổi production.


## 13/12/2026 — P0 phiên tài khoản, PR #51
Base 2072ce5; CI head 3902355 đạt 5/5 workflow. Commit mã mới adc690cbc4c244b6af2520c483d3fbe017d6d354 sửa src/app.js: dùng thế hệ phiên, chỉ công bố user/profile cùng lượt, bỏ điều hướng khi phiên đã lỗi thời. Chưa kiểm thử SHA mới; cần fixture truy vấn đảo thứ tự, lỗi hồ sơ và điều hướng chồng lấn sau khi render bắt đầu. Không merge main, không đổi production. Rollback revert commit mã trên nhánh dev/account-sync-20261213. PR #46, #49, #50 vẫn draft; #51 tiếp tục nghiệm thu.


### 14/12/2026 — P0: bảo vệ dashboard bất đồng bộ
- PR #51, base báo cáo `2072ce5`, commit mã `a0660ab69a31596ff2c718f27f9e47abb4f41b44`, tệp `src/app.js`.
- Cố định chủ tài khoản và thế hệ điều hướng cho candidate/employer; kiểm tra sau truy vấn và sau render lịch trước khi gắn handler. PR #46 và #49 vẫn mở dạng draft tại thời điểm đọc.
- Lần thay thế đầu không khớp chuỗi duy nhất; đã sửa điểm neo và commit thành công. Chưa chạy kiểm thử hồi quy, CI SHA mới, admin và các module render khác còn cần rà soát.
- Không merge main, không deploy. Rollback: revert commit mã trên nhánh phát triển. Tiếp theo: kiểm thử chuyển trang/đổi tài khoản và kiểm tra CI đúng SHA.


### 14/12/2026 — P0/P3/P6: vòng đời quản trị
- PR #51, commit mã `13c031c4a2f1418144411432d9423e314050f030`, `src/app.js`: kiểm tra thế hệ điều hướng, chủ tài khoản, vai trò và trang sau từng nhóm truy vấn Admin; bảo vệ bộ lọc, xuất CSV và phản hồi thao tác kiểm duyệt. AdminReview cũng kiểm tra thế hệ điều hướng.
- PR #46, #49, #51 đều mở dạng draft, base main, mergeable tại thời điểm đọc. Không merge/deploy.
- Lần ghi đầu INVALID_ARGUMENT do truyền ref không thuộc schema update_file; bỏ ref, giữ branch và blob SHA, ghi thành công.
- Chưa chạy smoke/build/Playwright hoặc CI SHA mới; cần kiểm thử rời trang, quay lại cùng trang, đổi tài khoản khi truy vấn hoặc RPC đang chạy. RLS không thay đổi. RPC đã gửi không thể hủy bằng guard giao diện.
- Rollback: revert commit mã trên nhánh phát triển; tiếp theo kiểm tra CI và các render còn lại. Chưa điều phối đầy đủ 24 vai trò logic.

### 14/12/2026 — P0/P8: xác minh phục hồi CI
- PR #51: SHA `e25726f9476a58b421ab9c4cdd693a556b89c0e6` đạt 5/5 workflow (runs 49195295893, 49195295835, 49195295859, 49195295894, 49195295780).
- Bản vá src/app.js khôi phục kiểm tra trực tiếp vai trò admin khi xuất CSV; lỗi smoke ERR_ASSERTION tại tests/smoke.test.mjs:549 ở SHA trước. Không giảm yêu cầu kiểm thử.
- Chưa xác minh required checks, base main hiện hành, triển khai Pages thực tế hoặc kiểm thử chuyên biệt đảo thứ tự truy vấn; không merge/deploy production. Rollback: revert e25726f trên nhánh phát triển nếu cần.
- Tiếp theo: kiểm thử hồi quy điều hướng và phiên, rà PR #46/#49, xác định nhánh tích hợp an toàn. Chưa điều phối đủ A01–A24.


### 14/12/2026 — P0/P3/P4: vòng đời phỏng vấn
- PR #51; commit mã: `d649f4a1e64d5708dc6b3918bb10d07c3bdbf60b`; tệp `src/app.js`.
- Bổ sung navigationGeneration cho hộp thư và lịch phỏng vấn; kiểm tra vai trò hiện hành ở panel. Ngăn phản hồi cũ render sau khi điều hướng lại cùng trang. Không thay RLS, RPC hoặc gửi thông báo thật.
- Đã kiểm tra 5 điểm neo thay thế duy nhất; chưa chạy smoke/build/Playwright hoặc xác minh CI SHA mới. Chưa nghiệm thu production.
- Rollback: revert commit mã trên nhánh phát triển. Tiếp theo: kiểm thử điều hướng A→B→A, đổi vai trò, đăng ký doanh nghiệp; kiểm tra PR #46/#49 và required checks.


### 14/12/2026 — P0/P3/P6: bảo vệ thao tác doanh nghiệp
- PR #51; commit mã `499b84c21091b916989cde51d0b67c1f4b155c5c`, `src/app.js`, 15 điểm neo duy nhất. Guard phiên/DOM cho cập nhật doanh nghiệp, đăng tin, đóng tin, trạng thái ứng viên, mở CV và xuất lịch cá nhân; cố định owner, giới hạn đóng tin theo company_id, chống gửi lặp trong UI.
- SHA trước `acbdb737d0a539f26cf05b8aea5f93a90e7fff62` đạt 5/5 workflow (49328605882, 49328605883, 49328605974, 49328605968, 49328605892). PR #46/#49/#51 mở dạng draft, base main. Đã đọc AGENTS.md main và registry 24 vai trò; chưa xác minh SHA main hoặc required checks.
- HANDOVER.md trả 404; dùng roadmap hiện hữu thay thế. Chưa chạy smoke/build/Playwright trên mã mới; guard UI không hủy RPC đã gửi, không thay RLS. Chưa xử lý CV mồ côi. Không merge/deploy production.
- Rollback: revert commit mã và commit ghi chú nếu cần. Tiếp theo: kiểm thử đổi phiên khi cập nhật hồ sơ/đóng tin/mở CV, xác minh CI mới và tiếp tục P1/P2 độc lập. Vai trò trọng tâm A01/A02/A07/A12/A13/A17/A21/A22/A24; không giả định 24 tiến trình độc lập.


### 15/12/2026 10:00 GMT+7 — P2/P6/P7: tối ưu dựng bảng ứng viên
- Main `2072ce5fc0a9fed815c2d3a711a1176e665cd936`; PR #51, nhánh `dev/account-sync-20261213`; SHA trước `4cfcb33dc13d657ebfd46b63d69bb22829b82541`, commit mã `4f7d324d44fdb1a267a6a51aea6c80ff3b33e669`.
- Tệp src/app.js: chuyển Map vị trí lên trước khi dựng bảng, dùng chung với chỉ mục tìm kiếm; bỏ jobs.find lặp theo hồ sơ. Giữ nguyên escape HTML và bộ lọc. Giả định ID vị trí duy nhất.
- CI SHA trước đạt 5/5: 49415608207, 49415608190, 49415608242, 49415608257, 49415608201. Đã kiểm tra ba điểm neo duy nhất; chưa chạy smoke/build/Playwright, benchmark hoặc CI SHA mới.
- PR #46/#49/#51 còn mở dạng nháp. Chưa xác minh required checks hoặc production; không merge/deploy. Nhật ký riêng trả 404 nên nối tiếp roadmap hiện hữu. Vai trò thực hiện: điều phối, frontend, hiệu năng và kiểm tra CI trong một phiên; chưa đối chiếu registry để gán mã A01–A24.
- Quay lui: revert commit mã và ghi chú nếu cần. Tiếp theo: kiểm thử hồi quy tìm kiếm kết hợp trạng thái và xác minh CI đúng SHA.

### 15/12/2026 18:02 GMT+7 — P2/P6: hồi quy bộ lọc ứng viên
- Main `2072ce5fc0a9fed815c2d3a711a1176e665cd936`; PR #51, nhánh `dev/account-sync-20261213`; SHA trước `685aba02529e9be279413b747d1543f9087674b0`, SHA kiểm thử mới `d02ccc0ca63ac91846c5744a20031661f420bef8`.
- Tệp tests/smoke.test.mjs: thêm ca chạy hàm lọc thực tế với DOM giả lập, tên tiếng Việt không dấu, nhiều từ khóa, trạng thái và số hồ sơ hiển thị sau cập nhật. Không gửi yêu cầu mạng hoặc thông báo.
- CI SHA trước đạt 5/5: 49512972033, 49512972154, 49512972074, 49512972026, 49512972251. Chưa chạy ca mới hoặc xác minh CI SHA mới. Kiểm thử trích hàm theo điểm neo nguồn, có thể cần cập nhật khi refactor; chưa kiểm thử sự kiện trình duyệt hoặc RPC.
- Vai trò logic thực hiện A01/A02/A07/A12/A19/A21/A22/A24 trong cùng phiên. PR #46/#49/#51 vẫn mở dạng nháp. Không gặp lỗi công cụ ghi. Chưa xác minh required checks; không merge main hoặc deploy production.
- Quay lui: revert commit kiểm thử và nhật ký trên nhánh phát triển. Tiếp theo: xác minh CI mới, bổ sung kiểm thử trình duyệt và nâng cấp P1.


### 15/12/2026 19:56 GMT+7 — P1/P2/P6: đặt lại bộ lọc hồ sơ
- Main `2072ce5fc0a9fed815c2d3a711a1176e665cd936`; PR #51, nhánh `dev/account-sync-20261213`; SHA trước `1402968b4eba65d13adfd42079c959b7468bbace`, SHA mã mới `34bed187ccd3eff7b87957ac4eae51cc46962318`.
- Tệp src/app.js: thêm nút đặt lại tìm kiếm và trạng thái, trả tiêu điểm về ô tìm kiếm, thông báo không có hồ sơ phù hợp trong vùng role=status. Giữ guard phiên và escape hiện hữu; không gọi mạng mới.
- CI SHA trước: 5/5 thành công, runs 49525029809, 49525030164, 49525029973, 49525029741, 49525029697. Đã kiểm tra ba điểm neo duy nhất; chưa chạy smoke/build/Playwright hoặc CI SHA mới. Cần kiểm tra fixture số đếm bằng 0 và thao tác bàn phím; có thể cần cập nhật kỳ vọng kiểm thử cũ.
- Vai trò logic thực hiện A01/A02/A05/A06/A07/A12/A21/A22/A24 trong cùng phiên. Đã đọc AGENTS.md, registry và roadmap bàn giao. PR #46/#49/#51 mở dạng nháp. Không gặp lỗi ghi mã; chưa xác minh required checks. Không merge/deploy production.
- Quay lui: revert commit mã và nhật ký trên nhánh phát triển. Tiếp theo: xác minh CI mới, kiểm thử nút đặt lại và tiếp tục responsive.


### 15/12/2026 21:04 GMT+7 — P1/P2/P6: sửa hồi quy bộ lọc
- Main 2072ce5fc0a9fed815c2d3a711a1176e665cd936; PR #51, nhánh dev/account-sync-20261213; SHA trước 8ce76bf26dcef8f39356d9189de88f22d0cab79c; SHA kiểm thử mới 6230ea3f1fedffb09b3921c009abe5ae2ee447bc.
- CI SHA trước: 2/5 đạt (PostgreSQL 49545161539, cấu hình agent 49545161257); 3 lỗi (browser 49545161296, Pages 49545161301, website 49545161302). Phát hiện kỳ vọng chuỗi 0 hồ sơ cũ không khớp thông báo mới; chưa đọc log job nên chưa khẳng định đây là nguyên nhân duy nhất.
- tests/smoke.test.mjs: cập nhật kỳ vọng thông báo, thêm kiểm thử đặt lại hai trường, tiêu điểm, hiển thị tất cả và guard phiên cũ bằng DOM giả lập. Không giảm yêu cầu bảo mật. Chưa chạy test mới, build, Playwright hoặc CI SHA mới.
- Vai trò logic A01/A02/A07/A12/A19/A21/A22/A24 trong cùng phiên; đọc AGENTS.md, registry, roadmap, main và PR #46/#49/#51 (đều draft). Chưa xác minh required checks. Không merge/deploy, không ghi production.
- Quyết định: giữ kiểm thử trích hàm hiện hữu; rủi ro phụ thuộc điểm neo nguồn, chưa thay thế kiểm thử trình duyệt. Quay lui bằng revert commit kiểm thử và nhật ký trên nhánh phát triển. Tiếp theo: đọc log lỗi, xác minh CI đúng SHA mới, sửa lỗi còn lại và tiếp tục responsive.


### 16/12/2026 00:04 GMT+7 — P0/P2/P6: sửa hồi quy Chromium
- PR #51, nhánh dev/account-sync-20261213; SHA trước 921c15b9026adfd58030942f6c57647273f5eb60; SHA kiểm thử 35094dfeea03aef00ed235b0beafc1f9f970370d. Base PR #51 là 2072ce5fc0a9fed815c2d3a711a1176e665cd936; chưa xác minh ref main trực tiếp.
- CI SHA trước 4/5 đạt; job 152591096815, run 49558400855 lỗi AssertionError tại tests/ui_acceptance.py:261 vì kỳ vọng số hồ sơ bằng 0 thiếu thông báo mới. Đã đọc log và đối chiếu src/app.js.
- tests/ui_acceptance.py: cập nhật hai kỳ vọng thông báo, bổ sung kiểm tra nút đặt lại, hai giá trị bộ lọc, tiêu điểm và hàng hồ sơ hiển thị. Giữ fixture cô lập, không thay mã production. Kiểm tra điểm neo duy nhất; chưa chạy Python/Playwright hoặc CI SHA mới. Rủi ro tiêu điểm trên trình duyệt mobile cần xác minh.
- Vai trò logic A01/A02/A07/A12/A20/A21/A22/A24; đã đọc AGENTS.md, registry, roadmap. PR #46/#49/#51 còn mở. Chưa xác minh required checks, không merge/phát hành. Quay lui bằng revert commit kiểm thử và nhật ký. Tiếp theo: xác minh CI mới, xử lý lỗi tiếp theo nếu có và tiếp tục P1/P5.


### 16/12/2026 05:57 GMT+7 — P0/P3/P6: bảo vệ vai trò ứng viên
- Main `2072ce5fc0a9fed815c2d3a711a1176e665cd936`; PR #51, nhánh `dev/account-sync-20261213`; SHA trước `af4e63f2460912bea86a91543adad5905113cce2`, commit mã `b93d93f4835eeabb6cc4601aa6826b2bc49e1f85`.
- Tệp src/app.js: kiểm tra vai trò candidate sau truy vấn bất đồng bộ trước khi dựng dashboard; giữ kiểm tra chủ tài khoản và thế hệ điều hướng. Không thay RLS hoặc dữ liệu production.
- CI SHA trước đạt 5/5 (49597762170, 49597763307, 49597762238, 49597762207, 49597762105). Kiểm tra điểm neo duy nhất trước khi ghi; chưa chạy smoke/build/Playwright hoặc CI SHA mới. Cần kiểm thử đổi vai trò trong lúc truy vấn; guard giao diện không thay thế quyền máy chủ.
- Vai trò logic thực hiện trong một phiên: A01/A02/A07/A17/A21/A22/A24. Đã đọc AGENTS.md, registry, roadmap, main và PR #46/#49/#51 (đều mở dạng nháp). Base báo cáo của #46 khác main; chưa xác minh required checks hoặc triển khai. Không merge/phát hành. Không gặp lỗi ghi mã.
- Quay lui: revert commit mã và nhật ký trên nhánh phát triển. Tiếp theo: thêm hồi quy đổi vai trò, kiểm tra CI đúng SHA và tiếp tục responsive/CV.


### 16/12/2026 07:04 GMT+7 — P0/P3/P6: hồi quy ngữ cảnh dashboard ứng viên
- PR #51, nhánh `dev/account-sync-20261213`; base PR `2072ce5fc0a9fed815c2d3a711a1176e665cd936`; SHA trước `0e773bbf8ff0a0c6f55d0f04d9e93ec018d69711`; commit kiểm thử `c7ee18d16919dd56e0766a75e77758d9fd0accbe`.
- Tệp tests/smoke.test.mjs: thực thi hàm candidate trích từ mã nguồn với truy vấn trì hoãn, kiểm tra đổi vai trò, đổi chủ tài khoản, đổi thế hệ điều hướng và đối chứng hợp lệ. Cả bốn tình huống đạt trong môi trường JavaScript cô lập với assertion tương đương; chưa chạy toàn bộ Node smoke/build/Playwright hoặc CI SHA mới.
- CI SHA trước 5/5 đạt: 49668750266, 49668750191, 49668750242, 49668750202, 49668750233. PR #46/#49/#51 còn mở dạng nháp. Đã đọc AGENTS.md main và nhánh, registry, roadmap bàn giao; chưa xác minh ref main trực tiếp và required checks.
- Vai trò logic trong một phiên: A01/A02/A07/A17/A19/A21/A22/A24. Không gặp lỗi ghi mã. Quyết định dùng truy vấn giả lập để kiểm tra hành vi thực tế mà không gọi mạng; rủi ro phụ thuộc điểm neo trích hàm, chưa thay thế RLS hay E2E. Không merge/deploy, không ghi production.
- Quay lui: revert commit kiểm thử và nhật ký trên nhánh phát triển. Tiếp theo: xác minh CI đúng SHA mới, kiểm tra tích hợp an toàn và tiếp tục P1/P5.


### 16/12/2026 07:57 GMT+7 — P1/P6: trợ năng lịch sử ứng tuyển
- Main `2072ce5fc0a9fed815c2d3a711a1176e665cd936`; PR #51, nhánh `dev/account-sync-20261213`; SHA CI trước `63c64a4dbd49f889fd11f16e0fb2dd64f7c3ac40`; commit mã `cc4d33a5fa1407399f006bc0b4443f57da5eddda`.
- Tệp src/app.js: đặt tên vùng cuộn bảng bằng tiêu đề hiện hữu, cho phép nhận tiêu điểm bàn phím, khai báo scope cột và tên bảng. Giữ nguyên dữ liệu, phân quyền và bố cục. Kiểm tra điểm neo duy nhất trước khi ghi; chưa chạy smoke/build/Playwright hoặc kiểm tra tiêu điểm thực tế.
- CI SHA trước 5/5 thành công theo truy vấn workflow pull_request; PR #46/#49/#51 mở dạng nháp, base main. Đã đọc AGENTS.md, registry, roadmap bàn giao và ref main. Chưa xác minh required checks hoặc CI SHA mới; không merge/deploy production.
- Vai trò logic trong một phiên: A01/A02/A05/A07/A20/A21/A22/A24. Quyết định cải thiện trợ năng không thêm phụ thuộc; rủi ro thêm một điểm tab và cần xác minh cuộn bàn phím trên trình duyệt. Không gặp lỗi ghi mã. Quay lui bằng revert commit mã và nhật ký. Tiếp theo: kiểm thử trợ năng, xác minh CI mới và tiếp tục P5.


### 16/12/2026 09:57 GMT+7 — P1/P6: hồi quy trợ năng lịch sử ứng tuyển
- Main 2072ce5fc0a9fed815c2d3a711a1176e665cd936; PR #51, nhánh dev/account-sync-20261213; SHA trước 68d7128fbc4b6a0efb187fb9c4e7308e4a49c88b; SHA kiểm thử 5d6cb536cba950eaa84657f90059468467c4da22.
- tests/smoke.test.mjs: thực thi hàm candidate với dữ liệu giả lập rỗng và có hồ sơ, kiểm tra tên vùng cuộn, tên bảng, bốn tiêu đề cột và điểm tab. Không gọi mạng hoặc ghi dữ liệu. Quyết định kiểm thử HTML sinh ra trước khi nghiệm thu bàn phím thực tế.
- CI truy vấn theo SHA trước: 5/5 thành công (49688278641, 49688278768, 49688278712, 49688278622, 49688278615). Chưa chạy ca mới, smoke/build/Playwright hoặc CI SHA mới. Rủi ro kiểm thử phụ thuộc điểm neo hàm và không xác minh cuộn bàn phím thực tế.
- Đã đọc main SHA, AGENTS.md nhánh, registry, roadmap và PR #46/#49/#51 (mở dạng nháp). Vai trò logic trong cùng phiên: A01/A02/A19/A20/A21/A24. Không gặp lỗi ghi mã. Chưa xác minh required checks hoặc triển khai production; không merge/phát hành.
- Quay lui: revert commit kiểm thử và nhật ký trên nhánh phát triển. Tiếp theo: xác minh CI mới, kiểm thử bàn phím trên Chromium, tiếp tục P5 và tích hợp an toàn.


### 17/12/2026 23:03 GMT+7 — P0/P3: bảo vệ cập nhật hồ sơ cá nhân
- Main `2072ce5fc0a9fed815c2d3a711a1176e665cd936`; PR #51, nhánh `dev/account-sync-20261213`; SHA trước `a3416f6aefa53e55fe718c3e815b8fb88d764678`; SHA mã `b81b640f5a8e906c529f239140c503faa529a515`.
- `src/app.js`: cố định chủ tài khoản và thế hệ điều hướng khi lưu hồ sơ, kiểm tra nút hiện hành, chống gửi lặp, bỏ qua phản hồi và lỗi của ngữ cảnh cũ. Không đổi RLS, không gọi dữ liệu thật trong phiên phát triển.
- CI SHA trước #51 đạt 5/5 (49705991249, 49705991335, 49705991299, 49705991283, 49705991316); #46 SHA 37c4cc4 đạt 4/4, #49 SHA 9c1be8c đạt 4/4. Cả ba PR mở dạng nháp; base báo cáo #46 khác main. Đã đọc AGENTS.md, registry và roadmap bàn giao. Hai điểm neo mã duy nhất; chưa chạy smoke/build/Playwright hoặc CI SHA mới.
- Vai trò logic thực hiện trong cùng phiên: A01/A02/A07/A17/A21/A22/A24. Không gặp lỗi ghi mã. Quyết định ưu tiên lỗi cập nhật hồ sơ bất đồng bộ; guard UI không hủy yêu cầu đã gửi và không thay thế RLS. Chưa xác minh required checks hoặc nghiệm thu production; không merge/deploy.
- Quay lui: revert commit mã và nhật ký trên nhánh phát triển. Tiếp theo: kiểm thử đổi tài khoản, rời trang và gửi lặp khi lưu hồ sơ; xác minh CI đúng SHA, tiếp tục tích hợp an toàn.


### 18/12/2026 05:01 GMT+7 — P0/P3: sửa CI lưu hồ sơ
- Main 2072ce5fc0a9fed815c2d3a711a1176e665cd936; PR #51, nhánh dev/account-sync-20261213; SHA trước ae1e0210db3dd14aca0a856c1645ae94042f7e6b; SHA kiểm thử 5aa69b736bb66e8f9af08db555d1d5c72a80541e.
- CI SHA trước 3/5 đạt; Pages run 50095860171 job 154454333854 và website run 50095860468 job 154454334922 lỗi AssertionError tại tests/smoke.test.mjs:409: kỳ vọng user.id cũ trong khi mã đã cố định owner. Browser, PostgreSQL cô lập và cấu hình agent đạt.
- tests/smoke.test.mjs: thay kỳ vọng cũ bằng owner cố định, bổ sung kiểm tra thế hệ điều hướng, chống gửi lặp và guard trước cập nhật profile. Bốn biểu thức đã đối chiếu thành công với src/app.js thực tế; chưa chạy toàn bộ smoke/build/E2E hoặc CI SHA mới. Kiểm thử tĩnh không thay thế kiểm thử hành vi bất đồng bộ.
- Đã đọc main SHA, AGENTS.md, registry, roadmap bàn giao, PR #46/#49/#51 đều mở. Base báo cáo #46 khác main. Đọc package.json và nhật ký riêng gặp HTTP 404; dùng roadmap hiện hữu để nối tiếp lịch sử, không tạo tệp trùng. Vai trò logic thực hiện trong cùng phiên: A01/A02/A17/A19/A21/A22/A24. Không thay mã production, không merge/phát hành, chưa xác minh required checks.
- Quay lui bằng revert commit kiểm thử và bàn giao trên nhánh phát triển. Tiếp theo: xác minh CI SHA mới, thêm kiểm thử hành vi đổi phiên/điều hướng/gửi lặp, tiếp tục P1/P5/P7.


### 18/12/2026 15:04 GMT+7 — P0/P3 hồi quy phiên đảo thứ tự
- Main 2072ce5fc0a9fed815c2d3a711a1176e665cd936; PR #51, nhánh dev/account-sync-20261213; SHA trước 055cf321f15ed53dcca3a7a63ae6665a2a5aa07e, SHA kiểm thử 0716d8f4959d2332f39d8c41c3929b15568a6dfc.
- Vai trò logic trong cùng phiên: A01 điều phối, A17 bảo mật, A19 kiểm thử đơn vị, A21 CI, A24 tài liệu. Đã đọc AGENTS.md, registry, roadmap và bàn giao PR. SESSION-HANDOFF.md trả 404; dùng roadmap nối tiếp.
- tests/smoke.test.mjs: fixture Promise điều phối hai phiên, xác nhận hồ sơ cũ không ghi đè hồ sơ mới và chỉ đồng bộ một lần. Kiểm thử trích hàm thực tế trong môi trường JavaScript cô lập: đạt. Chưa chạy toàn bộ Node/Playwright hoặc CI SHA mới; phụ thuộc điểm neo nguồn.
- CI SHA trước #51 đạt 5/5 (50168207828, 50168207517, 50168207529, 50168207597, 50168207504); #46 đạt 4/4; main push 2/2. #46/#49/#51 còn draft. Chưa xác minh CI #49 trong lượt này hoặc required checks.
- Không đổi mã production, không merge/deploy. Rollback bằng revert commit kiểm thử và bàn giao trên nhánh. Tiếp theo: xác minh CI đúng SHA mới, bổ sung ca đổi phiên trong lúc đồng bộ, kiểm tra base và nhánh tích hợp không deploy.
