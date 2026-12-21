# Nhật ký phát triển — Hưng Yên Jobs

## 21/12/2026 — P0 sao lưu/phục hồi CV ngoại tuyến
- Vai trò logic thực hiện trong lượt: A01 điều phối, A03 kiến trúc, A11 CV, A17 bảo mật, A19 kiểm thử, A21 CI, A24 tài liệu. Đây là phân vai công việc, không phải 7 tiến trình độc lập.
- Cơ sở: nhánh phát triển tạo từ `main` tại `2072ce5fc0a9fed815c2d3a711a1176e665cd936`.
- Mã: `scripts/cv-storage-manifest.mjs` tạo manifest SHA-256; `scripts/cv-storage-backup.mjs` thực hiện backup/verify/restore cho thư mục CV đã xuất, kiểm tra symlink, không ghi đè đích và xác minh nội dung trước/sau sao chép.
- Kiểm thử: `tests/cv-storage-backup.test.mjs` gồm round-trip, sửa nội dung, từ chối ghi đè, đường dẫn lồng nhau và symlink; tích hợp vào `.github/workflows/validate.yml`.
- Tài liệu: `docs/CV-BACKUP-RESTORE.md` mô tả lệnh, phạm vi và giới hạn.
- An toàn: chỉ xử lý thư mục xuất/cô lập và fixture tổng hợp; không kết nối Supabase Storage, không tải CV thật, không ghi/xóa production, không chạy migration.
- Giới hạn: chưa có snapshot nguyên tử, lịch backup, delta sync, kiểm thử Storage staging, RPO/RTO hoặc diễn tập phục hồi thật. Không tuyên bố P0 CV đã nghiệm thu.
- Rollback: revert PR; không cần migration.
- Tiếp theo: chạy CI đúng SHA, sửa lỗi, sau đó tích hợp quy trình xuất/nhập Storage staging có phê duyệt và đối soát.
