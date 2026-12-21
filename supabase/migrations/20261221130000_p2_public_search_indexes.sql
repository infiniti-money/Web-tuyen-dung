-- P2: chỉ mục có điều kiện cho luồng tìm kiếm công khai và hồ sơ đã duyệt.
-- Chạy trên staging trước; không áp dụng trực tiếp production khi chưa đo EXPLAIN ANALYZE.
create index if not exists jobs_public_recent_idx
  on public.jobs (created_at desc, id asc)
  where status = 'published';

create index if not exists companies_approved_lookup_idx
  on public.companies (id)
  where status = 'approved';
