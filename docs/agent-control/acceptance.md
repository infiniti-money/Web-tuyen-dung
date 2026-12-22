# 27 tiêu chí nghiệm thu (chưa đánh dấu đạt)

## P0 — Ổn định
- [ ] P0.1 Kiểm tra PR và SHA — cần bằng chứng CI hoặc staging
- [ ] P0.2 CI đầy đủ — cần bằng chứng CI hoặc staging
- [ ] P0.3 Benchmark A/B — cần bằng chứng CI hoặc staging

## P1 — Liquid Glass
- [ ] P1.1 Hệ thống thiết kế — cần bằng chứng CI hoặc staging
- [ ] P1.2 Responsive sáng/tối — cần bằng chứng CI hoặc staging
- [ ] P1.3 Kiểm thử trình duyệt — cần bằng chứng CI hoặc staging

## P2 — Dữ liệu
- [ ] P2.1 EXPLAIN ANALYZE — cần bằng chứng CI hoặc staging
- [ ] P2.2 P50/P95 đối chứng — cần bằng chứng CI hoặc staging
- [ ] P2.3 RLS và tải đồng thời — cần bằng chứng CI hoặc staging

## P3 — Bảo mật
- [ ] P3.1 Chống spam — cần bằng chứng CI hoặc staging
- [ ] P3.2 Nhật ký kiểm duyệt — cần bằng chứng CI hoặc staging
- [ ] P3.3 Kiểm tra quyền và XSS — cần bằng chứng CI hoặc staging

## P4 — Phỏng vấn
- [ ] P4.1 Đặt đổi hủy lịch — cần bằng chứng CI hoặc staging
- [ ] P4.2 Thông báo hai chiều — cần bằng chứng CI hoặc staging
- [ ] P4.3 Kiểm thử xung đột — cần bằng chứng CI hoặc staging

## P5 — CV
- [ ] P5.1 Mẫu CV — cần bằng chứng CI hoặc staging
- [ ] P5.2 Xem trước — cần bằng chứng CI hoặc staging
- [ ] P5.3 Kiểm thử PDF — cần bằng chứng CI hoặc staging

## P6 — Dashboard
- [ ] P6.1 Biểu đồ — cần bằng chứng CI hoặc staging
- [ ] P6.2 Bộ lọc thời gian — cần bằng chứng CI hoặc staging
- [ ] P6.3 Xuất báo cáo — cần bằng chứng CI hoặc staging

## P7 — PWA SEO
- [ ] P7.1 Cache an toàn — cần bằng chứng CI hoặc staging
- [ ] P7.2 SEO — cần bằng chứng CI hoặc staging
- [ ] P7.3 Accessibility — cần bằng chứng CI hoặc staging

## P8 — Phát hành
- [ ] P8.1 Staging độc lập — cần bằng chứng CI hoặc staging
- [ ] P8.2 Backup và restore CV/DB — cần bằng chứng CI hoặc staging
- [ ] P8.3 CI và rollback v2.5 — cần bằng chứng CI hoặc staging


## Bằng chứng bổ sung 22/12/2026 — PR #65 / A–D

Các checkbox nghiệm thu phía trên vẫn để mở cho đến khi có bằng chứng toàn sản phẩm. Bằng chứng tự động và giới hạn hiện tại:

- P0.1/P0.2: code SHA `d6e2fddec20a195ef73d5a822c03c5606d01b848`, Validate PASS; Pages deploy và Supabase Preview skipped có chủ đích.
- P2.1/P2.2/P2.3: PostgreSQL staging PASS với fixture tổng hợp, 100.000 việc làm, EXPLAIN ANALYZE, tải đồng thời, A/B và kiểm soát lạm dụng. Chưa có benchmark dữ liệu production đại diện.
- P3.3: kiểm thử hợp đồng policy và metadata RLS hiện hành; chưa có kiểm thử JWT hai tài khoản trên Supabase staging độc lập.
- P5.3: kiểm thử chữ ký, MIME và giới hạn PDF; backup Storage thật chưa chạy.
- P7.1/P7.3: Service Worker không cache HTML/API/CV/phiên; WebKit viewport iPhone/iPad và Chromium offline fallback PASS. Chưa có Safari/VoiceOver thiết bị thật.
- P8.2: PostgreSQL backup/restore fixture PASS; Supabase Storage backup/restore workflow completed nhưng skipped vì thiếu staging secrets. Chưa có RPO/RTO.
- P8.3: dựng lại và kiểm tra artifact main cũ trong worktree tạm PASS; chưa rollback production.
