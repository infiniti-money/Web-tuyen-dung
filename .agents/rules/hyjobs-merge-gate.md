---
trigger: always_on
description: "merge-gate"
---
# Quy tắc
Đọc main và PR mở trước. Chỉ merge đúng SHA, base hiện hành, không conflict, mọi required check và workflow áp dụng đạt; không bypass branch protection. Deploy skipped chỉ khi thiết kế PR quy định. Xác minh deploy đúng commit.
Tham chiếu AGENTS.md.
