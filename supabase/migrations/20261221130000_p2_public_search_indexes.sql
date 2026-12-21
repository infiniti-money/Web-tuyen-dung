-- P2: chỉ mục có điều kiện cho các nhánh truy vấn việc làm công khai.
-- Áp dụng trên staging trước; đo EXPLAIN (ANALYZE, BUFFERS) trước khi cân nhắc production.
-- Không tạo chỉ mục lặp lại khóa chính companies(id).
create index if not exists jobs_public_recent_idx
  on public.jobs (created_at desc, id asc)
  where status = 'published';

-- Hai bộ lọc thường dùng được tách riêng để PostgreSQL có thể chọn index phù hợp.
create index if not exists jobs_public_location_recent_idx
  on public.jobs (location, created_at desc, id asc)
  where status = 'published';

create index if not exists jobs_public_industry_recent_idx
  on public.jobs (industry, created_at desc, id asc)
  where status = 'published';
