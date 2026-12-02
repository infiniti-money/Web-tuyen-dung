# Hưng Yên Jobs — Antigravity × Codex

Chỉ repository `infiniti-money/Web-tuyen-dung`. 24 vai trò logic tại `docs/agent-control/registry.json`. Dùng roadmap và checklist tại cùng thư mục. Không giả định agent độc lập hoặc đã chạy công cụ khi chưa xác minh.

## production-safety
Không ghi/xóa production, thay secrets, bật flags, chạy migration production, gửi thông báo thật hoặc đưa PII vào artifact. Chỉ fixture/staging đã xác minh. Không thêm dịch vụ trả phí.

## merge-gate
Đọc main và PR mở trước. Chỉ merge đúng SHA, base hiện hành, không conflict, mọi required check và workflow áp dụng đạt; không bypass branch protection. Deploy skipped chỉ khi thiết kế PR quy định. Xác minh deploy đúng commit.

## development-quality
Chỉ đọc tệp liên quan, ưu tiên P0–P3, viết mã thực tế và kiểm thử theo workflow hiện hành. UI và báo cáo tiếng Việt. Không tự kết luận lừa đảo từ tín hiệu. Không giả định 24 tiến trình độc lập.

## Kiểm thử
Đối chiếu workflow hiện hành; chạy `node --test tests/smoke.test.mjs`, `node scripts/build-pages.mjs`, SQL fixture và Playwright phù hợp. Chạy `python3 scripts/validate-hyjobs-agent-kit.py`. Báo PR, commit, CI, rollback, giới hạn bằng tiếng Việt.
