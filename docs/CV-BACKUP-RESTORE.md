# Sao lưu và phục hồi CV — Supabase Storage

## Phạm vi và ranh giới an toàn

Bucket nguồn ứng dụng là `candidate-cvs`, private, chỉ nhận PDF và giới hạn 5 MiB. Công cụ `scripts/cv-storage-supabase.mjs` dùng Supabase Storage REST API bằng service-role key chỉ từ tiến trình máy chủ/runner được bảo vệ. Không đưa key vào frontend, log, artifact hoặc commit.

Project `hung-yen-jobs` hiện được kết nối là môi trường đang hoạt động; không dùng project này làm staging và không chạy backup/restore lên đó. Lệnh chỉ chạy khi `HYJOBS_STORAGE_ENV=staging`, project ref khớp hostname và ref không trùng project production đã biết.

## Chuẩn bị staging

1. Cấp một Supabase staging project riêng, không sao chép CV thật hoặc dữ liệu người dùng.
2. Tạo bucket private `candidate-cvs` và bucket private rỗng `candidate-cvs-restore`, cùng giới hạn 5 MiB và MIME `application/pdf`.
3. Dùng service-role key riêng của staging qua secret manager của runner. Không lưu key vào GitHub artifact, file cấu hình hoặc dòng lệnh.
4. Đặt biến môi trường: `HYJOBS_STORAGE_ENV=staging`, `HYJOBS_STORAGE_STAGING_PROJECT_REF`, `HYJOBS_SUPABASE_URL`, `HYJOBS_SUPABASE_SERVICE_ROLE_KEY`, `HYJOBS_CV_STORAGE_BUCKET=candidate-cvs`.

## Sao lưu, xác minh và phục hồi

```bash
node scripts/cv-storage-supabase.mjs backup /secure-external-path/cv-backup-2026-12-22
node scripts/cv-storage-supabase.mjs verify /secure-external-path/cv-backup-2026-12-22
```

Phục hồi chỉ vào bucket đích riêng, đã tạo sẵn và rỗng:

```bash
HYJOBS_CV_STORAGE_RESTORE_BUCKET=candidate-cvs-restore
HYJOBS_STORAGE_RESTORE_CONFIRM=RESTORE_TO_EMPTY_STAGING_BUCKET
node scripts/cv-storage-supabase.mjs restore /secure-external-path/cv-backup-2026-12-22
```

Trong PowerShell, đặt biến bằng `$env:TEN_BIEN='gia_tri'` trước khi chạy. Không truyền secret như tham số dòng lệnh.

Công cụ liệt kê phân trang/đệ quy, từ chối đường dẫn không an toàn, đối tượng trùng, tệp không phải PDF hoặc vượt 5 MiB; tải dữ liệu ra ngoài repository, tạo manifest SHA-256, kích thước, MIME và ETag/thời điểm cập nhật; đối chiếu danh mục trước/sau sao lưu; từ chối bucket đích đã có đối tượng; upload với `x-upsert: false`; tải lại từng CV để đối chiếu SHA-256. Không ghi đè, không xóa nguồn.

Nếu restore lỗi giữa chừng, bucket đích có thể chứa một phần dữ liệu. Giữ bucket cô lập, không cho ứng dụng sử dụng; rà soát và làm sạch thủ công sau khi có phê duyệt.

## Kiểm thử

`tests/cv-storage-supabase.test.mjs` dùng Storage API giả lập và CV PDF tổng hợp. Đây không phải bằng chứng đã kết nối project Supabase staging thật.

## RPO/RTO và điều kiện nghiệm thu

Chưa tuyên bố RPO/RTO. Cần chạy backup và restore trên staging, kiểm tra số đối tượng, tổng byte, hash từng đối tượng, quyền bucket sau phục hồi và khả năng tải CV bằng hai tài khoản tổng hợp. Đặt lịch backup sau khi có runner/secret an toàn và retention được phê duyệt. Không dùng GitHub artifact làm kho CV backup.

## Rollback ứng dụng

Không dùng lệnh restore CV để rollback ứng dụng. Rollback mã theo runbook release riêng; dữ liệu CV không bị xóa hoặc thay đổi khi rollback.


## Workflow staging có kiểm soát

Workflow thủ công `.github/workflows/cv-storage-staging-qa.yml` chỉ backup dữ liệu trong tiền tố fixture cố định `00000000-0000-4000-8000-000000000001/`. Nếu bucket nguồn có bất kỳ đối tượng ngoài fixture, lệnh sẽ dừng trước khi tải CV. Workflow không upload backup thành artifact và xóa thư mục tạm của runner khi kết thúc.

Cần cấu hình GitHub Environment `staging` với variable `HYJOBS_STORAGE_STAGING_PROJECT_REF` và secrets `HYJOBS_SUPABASE_URL`, `HYJOBS_SUPABASE_SERVICE_ROLE_KEY`. Cần chuẩn bị bucket private `candidate-cvs` chỉ có CV fixture và bucket private rỗng `candidate-cvs-restore`. Không dùng bucket production. Workflow chưa được chạy khi chưa có project và secrets staging.
