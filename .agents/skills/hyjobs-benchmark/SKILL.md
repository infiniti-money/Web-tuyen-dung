---
name: hyjobs-benchmark
description: "benchmark cho Hưng Yên Jobs"
---
# Quy trình
Dùng fixture PostgreSQL độc lập, đối chứng cùng runner và dữ liệu, kiểm tra parity, P50/P95, EXPLAIN ANALYZE. Không tự kích hoạt SQL production.
Tuân thủ AGENTS.md và báo bằng chứng thực tế.
