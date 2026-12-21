# Sao lưu và phục hồi CV ngoại tuyến

## Phạm vi

Công cụ tạo bản sao có manifest SHA-256 từ **thư mục CV đã được xuất/cô lập**. Công cụ không tự đăng nhập, tải dữ liệu hoặc thay đổi Supabase Storage; việc xuất dữ liệu phải được người vận hành thực hiện qua quy trình được phê duyệt. Không đưa tệp CV thật vào CI hoặc fixture.

## Lệnh

```bash
node scripts/cv-storage-backup.mjs backup <thu-muc-nguon> <thu-muc-ban-sao>
node scripts/cv-storage-backup.mjs verify <thu-muc-ban-sao>
node scripts/cv-storage-backup.mjs restore <thu-muc-ban-sao> <thu-muc-phuc-hoi>
```

- Bản sao lưu gồm thư mục `files/` và `manifest.json` (SHA-256, kích thước, đường dẫn tương đối).
- Lệnh `verify` tính lại manifest, phát hiện tệp thiếu hoặc bị thay đổi.
- Lệnh `restore` xác minh toàn bộ bản sao trước khi chép ra thư mục đích.
- Không ghi đè thư mục đích đã tồn tại; không chấp nhận symlink/junction trong cây CV.
- Dữ liệu được chép vào thư mục tạm cùng filesystem rồi đổi tên để giảm rủi ro bản sao dở dang.
- Nếu nguồn thay đổi trong lúc sao lưu, công cụ từ chối bản sao.

## Giới hạn

Đây là bản sao ngoại tuyến của thư mục đã xuất, không phải snapshot nguyên tử của Supabase Storage. Công cụ không đặt lịch sao lưu, không đồng bộ delta, không xóa dữ liệu nguồn và không bảo đảm RPO/RTO. Cần kiểm thử staging với quy trình xuất/nhập được phê duyệt, quyền truy cập thực, dung lượng, phục hồi thử và đối soát trước khi coi P0 CV đã nghiệm thu.
