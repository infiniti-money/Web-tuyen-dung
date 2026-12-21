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

## 04/12/2026 — P0: toàn vẹn bản sao CV
- Main đối chiếu: `ad1b1a3181a8f5f67607c9e807c8a49da900e196`; hai workflow push đạt (47046343140, 47046343091).
- Nhánh `dev/cv-storage-integrity`: `8914344` thêm kiểm thử manifest SHA-256, sao lưu/phục hồi fixture, phát hiện thiếu tệp, tệp mồ côi, sai nội dung và symlink; `3c33dde` tích hợp vào validate.yml.
- Chưa có kết quả chạy test trên SHA mới; mở PR để chạy CI, không merge main tự triển khai production trước nghiệm thu phát hành. Không đóng issue #6: chưa kiểm thử Storage staging thực, RPO/RTO hoặc phân quyền.
- Phiên sau: đọc CI đúng head SHA, sửa lỗi nếu có, tiếp tục phát triển trên nhánh riêng. Rollback bằng revert các commit kiểm thử/CI/tài liệu trên nhánh, không đụng dữ liệu thật.

## 04/12/2026 — P0 tối ưu kiểm thử CV (A09/A17/A19)
- PR #46, base `ad1b1a3`, commit mã `c220e58300b7f47ce2f260d22cf3912b9ef053ab`: SHA-256 theo luồng, kiểm tra thay đổi cùng kích thước, khôi phục tệp hợp lệ trước kiểm tra tệp mồ côi, junction Windows.
- Chờ CI trên head mới; chưa chạy kiểm thử cục bộ, chưa xác minh Storage staging, RPO/RTO. Giữ Draft, không triển khai production.
- Phiên sau kiểm tra CI đúng SHA, sửa lỗi nếu có; tiếp tục P1 độc lập. Rollback bằng revert commit mã và tài liệu trên nhánh phát triển.

## 04/12/2026 — P0 module manifest ngoại tuyến
- PR #46: head cũ `17d20c678f2191be95ddd02f77e96b35f59d4ceb` có 4 workflow pull_request thành công; chưa xác minh từng required check.
- `0e40cf622011b284675bc71f76910a8610d4186d`: tách `scripts/cv-storage-manifest.mjs`, từ chối symlink ở thư mục gốc. `fdba5a9f5918096e2348cf501bc2a3edb682ea05`: test sử dụng module và kiểm tra symlink gốc.
- Chờ CI đúng head mới; module chỉ dành cho bản sao ngoại tuyến cô lập, không bảo đảm chống thay đổi đồng thời trong cây thư mục. Chưa nghiệm thu Storage staging, RPO/RTO. Không merge main trước nghiệm thu phát hành.
- Phiên sau: kiểm tra CI, tiếp tục P1 độc lập. Rollback revert hai commit mã và commit bàn giao trên nhánh phát triển.

## 16/12/2026 — 16:58 GMT+7 — P0/P5 phát hiện thay đổi tệp CV
- Vai trò logic thực hiện: A01 điều phối, A09 dữ liệu, A11 CV, A17 bảo mật, A21 CI, A24 tài liệu; không phải các tiến trình độc lập.
- Main `2072ce5fc0a9fed815c2d3a711a1176e665cd936`; PR #46 nhánh `dev/cv-storage-integrity`, SHA trước `e2cb363c645c66de4877430e6f30e8a06c319e47`, SHA mã mới `2800d2d9f4028da1d2e7dc2ff4a40b5e0481d87e`. PR #49 và #51 còn mở dạng nháp.
- Tệp `scripts/cv-storage-manifest.mjs`: đối chiếu loại tệp, thiết bị, inode, kích thước, mtime/ctime nanosecond trước và sau đọc; từ chối sai lệch. Không thêm phụ thuộc.
- CI SHA trước: bốn workflow pull_request thành công theo API; chưa xác minh required checks, chưa chạy test hoặc CI SHA mới. Không gặp lỗi ghi mã. Chỉ áp dụng bản sao ngoại tuyến; không chống hoàn toàn TOCTOU, không bảo đảm snapshot nguyên tử của cây thư mục.
- Rollback: revert commit mã và bàn giao trên nhánh. Tiếp theo: thêm hồi quy thay đổi đồng thời, xác minh CI đúng SHA, kiểm tra staging và gate tích hợp. Không merge hoặc phát hành, không tác động production.

## 16/12/2026 — 22:59 GMT+7 — P0/P5 hồi quy descriptor CV
- Vai trò logic trong cùng phiên: A01 điều phối, A11 CV, A19 kiểm thử đơn vị, A21 CI, A24 tài liệu.
- Main xác minh trực tiếp: `2072ce5fc0a9fed815c2d3a711a1176e665cd936`. PR #46, #49, #51 đều mở dạng nháp; base SHA #46 khác main hiện tại. Nhánh `dev/cv-storage-integrity`, SHA trước `281b1e824a164aa4e73617480c33a36311b87e68`, SHA mã mới `4fb2758eee7f22a8630c3c097abf6036ceab11a8`.
- Tệp `tests/cv-storage-integrity.test.mjs`: thêm fixture nhiều khối, đối chiếu SHA-256 và kích thước, xóa tệp sau đọc và kiểm tra manifest rỗng. Không thêm phụ thuộc.
- CI pull_request trên SHA trước: bốn workflow hoàn thành thành công; chưa xác minh required checks. Chưa chạy test mới hoặc xác minh CI SHA mới. Không gặp lỗi ghi mã. Chưa có kiểm thử thay thế đồng thời xác định; không coi xóa tệp là bằng chứng tuyệt đối descriptor đã đóng trên Linux.
- Quyết định: ưu tiên hồi quy xác định, tránh kiểm thử đua phụ thuộc thời gian. Chưa nghiệm thu Storage staging, RPO/RTO, snapshot nguyên tử hoặc production. Không merge main vì có thể kích hoạt Pages.
- Rollback: revert commit kiểm thử và bàn giao trên nhánh. Tiếp theo: xác minh CI đúng head, bổ sung kiểm thử thay thế đồng thời có điều phối xác định, xử lý base và gate tích hợp.

## 17/12/2026 — 09:01 GMT+7 — P0/P3/P5 kiểm tra thư mục CV
- Vai trò logic trong cùng phiên: A01 điều phối, A11 CV, A17 bảo mật, A21 CI, A24 tài liệu.
- Main `2072ce5fc0a9fed815c2d3a711a1176e665cd936`; PR #46 nhánh `dev/cv-storage-integrity`, SHA trước `4fc7136e55a115fad7ad99db6c5bd519b2e81b29`, SHA mã `498c9fececb13d9a277e54ba7b9b71e5492e9b07`. PR #49 và #51 vẫn mở dạng nháp.
- Tệp `scripts/cv-storage-manifest.mjs`: kiểm tra loại, thiết bị, inode, mtime/ctime thư mục trước và sau duyệt; từ chối sai lệch. Không thêm phụ thuộc. Chỉ dùng bản sao cô lập, không bảo đảm snapshot nguyên tử hoặc ngăn hoàn toàn TOCTOU.
- CI pull_request SHA trước: bốn workflow thành công; chưa xác minh required checks. Chưa chạy kiểm thử mới, chưa xác minh CI SHA mã mới; không gặp lỗi ghi mã. Base PR #46 khác main. Chưa nghiệm thu Storage staging, RPO/RTO, Windows hoặc production.
- Quyết định giữ nhánh nháp, không merge main tự triển khai. Rollback bằng revert commit mã và bàn giao. Tiếp theo: hồi quy thay đổi thư mục có điều phối xác định, kiểm tra CI đúng SHA và gate tích hợp.

## 17/12/2026 — 12:00 GMT+7 — P0/P3/P5 hồi quy liên kết trung gian CV
- Vai trò logic cùng phiên: A01 điều phối, A02 roadmap, A11 CV, A17 bảo mật, A19 kiểm thử, A21 CI, A24 tài liệu.
- Main `2072ce5fc0a9fed815c2d3a711a1176e665cd936`; PR #46 nhánh `dev/cv-storage-integrity`, SHA trước `3140734ebad835edacb66b0bf2b1e07688755df0`, SHA mã `5638697d0b6fa83b55615d42e4edfd503be8d540`. PR #49 và #51 còn mở.
- Tệp tests/cv-storage-integrity.test.mjs: thêm fixture liên kết thư mục lồng nhau, kiểm tra từ chối và dữ liệu ngoài vẫn tồn tại; dùng junction Windows. Không thêm phụ thuộc. Sửa lỗi tham số ghi của lượt trước bằng branch thay ref; ghi thành công.
- CI SHA trước: 4 workflow pull_request thành công; chưa xác minh required checks. CI SHA mã tại thời điểm truy vấn: [{"name":"Validate Hưng Yên Jobs agent configuration","status":"in_progress","conclusion":null},{"name":"Validate and deploy Hưng Yên Jobs to GitHub Pages","status":"queued","conclusion":null},{"name":"Isolated PostgreSQL staging QA","status":"in_progress","conclusion":null},{"name":"Validate recruitment website","status":"in_progress","conclusion":null}]. Chưa chạy test cục bộ, chưa xác minh SHA bàn giao.
- Giới hạn: chưa kiểm thử thay thế đồng thời, snapshot nguyên tử, Storage staging, RPO/RTO hoặc production. Giữ nhánh phát triển; không merge main. Rollback revert commit kiểm thử và bàn giao. Tiếp theo xác minh CI đúng SHA, bổ sung hồi quy đồng thời có điều phối xác định và tiếp tục PR độc lập.

## 17/12/2026 — 13:04 GMT+7 — P5 hồi quy đường dẫn CV tiếng Việt
- Vai trò logic cùng phiên: A01, A02, A11, A19, A21, A24.
- Main 2072ce5fc0a9fed815c2d3a711a1176e665cd936; PR #46, #49, #51 mở dạng nháp. Nhánh dev/cv-storage-integrity; SHA trước 8661f23fcd3697291672d941cd265e4a2bc51518; SHA mã b7dccfa655f7cc74b724374bd203ba6b46ce4def.
- Tệp tests/cv-storage-integrity.test.mjs: kiểm tra đường dẫn Unicode, hai tệp cùng nội dung vẫn là hai mục riêng, xóa một tệp không ảnh hưởng mục còn lại. Không thêm phụ thuộc.
- CI SHA trước: [{"name":"Validate and deploy Hưng Yên Jobs to GitHub Pages","status":"completed","conclusion":"success"},{"name":"Validate Hưng Yên Jobs agent configuration","status":"completed","conclusion":"success"},{"name":"Validate recruitment website","status":"completed","conclusion":"success"},{"name":"Isolated PostgreSQL staging QA","status":"completed","conclusion":"success"}]. Chưa chạy test mới hoặc xác minh CI SHA mới, required checks, Storage staging, RPO/RTO. Không gặp lỗi ghi mã.
- Quyết định ưu tiên hồi quy xác định độc lập; chưa hoàn thành kiểm thử thay thế thư mục đồng thời. Không merge hoặc phát hành. Rollback revert commit kiểm thử và bàn giao trên nhánh. Tiếp theo kiểm tra CI đúng SHA và hồi quy đồng thời.

## 17/12/2026 — 14:57 GMT+7 — P0/P5 kiểm thử đầu vào manifest
- Vai trò logic cùng phiên: A01, A02, A11, A19, A21, A24.
- Main 2072ce5fc0a9fed815c2d3a711a1176e665cd936; PR #46, #49, #51 mở dạng nháp. Nhánh dev/cv-storage-integrity; SHA trước 00c68fcef2d4c05e8553bde05613cde4da124bb5; SHA mã 306cad71c6f49e1bb821eec0234a7df5917cb32a.
- Tệp tests/cv-storage-integrity.test.mjs: kiểm tra từ chối tệp gốc và đường dẫn không tồn tại, xác nhận fixture vẫn đọc được. Không thêm phụ thuộc. Chọn hồi quy xác định độc lập thay vì kiểm thử đua chưa có cơ chế điều phối.
- CI pull_request SHA trước: 4 workflow thành công. Chưa chạy kiểm thử mới, chưa xác minh required checks, CI SHA mới, Storage staging, RPO/RTO hoặc snapshot nguyên tử. Tệp nhật ký riêng trên main trả 404; dùng roadmap hiện hữu trên nhánh. Không merge main vì có thể kích hoạt production.
- Rollback: revert commit kiểm thử và bàn giao trên nhánh. Tiếp theo: xác minh CI đúng SHA, hồi quy thay đổi đồng thời và tiếp tục PR #51.

## 17/12/2026 — 18:55 GMT+7 — P0/P5 đường dẫn CV đa nền tảng
- Vai trò logic cùng phiên: A01, A02, A11, A17, A19, A21, A24.
- Main 2072ce5fc0a9fed815c2d3a711a1176e665cd936; PR #46, #49, #51 mở dạng nháp. Nhánh dev/cv-storage-integrity; SHA trước 54dad187d0f3d53e0e02a58e7e92a2f64bb4a48e; SHA mã 17c748d6b490ae84e016a511913800f9df97cbd5.
- Tệp tests/cv-storage-integrity.test.mjs: hồi quy tên tệp chứa dấu gạch chéo ngược trên POSIX, xác nhận đường dẫn hợp lệ sau khi loại bỏ tệp lỗi; bỏ qua ca này trên Windows do dấu phân cách hệ thống. Không thêm phụ thuộc.
- CI pull_request SHA trước #46: 4/4 thành công; #49 SHA 9c1be8ca79230452954bc939743b002cb2253d6b: 4/4; #51 SHA a3416f6aefa53e55fe718c3e815b8fb88d764678: 5/5. Chưa xác minh required checks, chưa chạy ca mới hoặc CI SHA mới. Không gặp lỗi ghi mã.
- Quyết định ưu tiên hồi quy đường dẫn đa nền tảng; chưa kiểm thử thay thế đồng thời, Storage staging, RPO/RTO hoặc snapshot nguyên tử. Base #46 khác main; không merge main tự triển khai. Rollback revert commit kiểm thử và bàn giao. Tiếp theo xác minh CI đúng SHA, chuyển sang PR #51 và kiểm tra nhánh tích hợp an toàn.


## 21/12/2026 — P0/P5: tăng kiểm thử liên kết tượng trưng tệp CV, PR #46
- SHA trước: `37c4cc40ae25f9ff285b75cfbce851c4c8cd1b7a`; commit mới: `f31948eb660a98bec74c5aea28405bf630b96644`; nhánh `dev/cv-storage-integrity`.
- Tệp `tests/cv-storage-integrity.test.mjs`: bổ sung fixture liên kết tượng trưng trỏ tới tệp CV ngoài thư mục bản sao; xác nhận manifest từ chối liên kết, sau khi gỡ liên kết thư mục bản sao rỗng và tệp ngoài vẫn độc lập. Bỏ qua Windows do quyền tạo symlink tệp không đồng nhất trên runner.
- Đây là kiểm thử bổ sung cho P0 toàn vẹn bản sao CV; không đọc Storage thật, không thay đổi CV người dùng, không migration hoặc dịch vụ trả phí.
- CI SHA trước có 4 workflow thành công; chưa chạy ca mới hoặc xác minh CI SHA mới. Chưa có bằng chứng Storage staging, RPO/RTO hay snapshot nguyên tử.
- Rollback: revert commit kiểm thử. Tiếp theo xác minh CI trên SHA mới, sau đó tiếp tục P0/P3 PR #51. Không merge/deploy production.
