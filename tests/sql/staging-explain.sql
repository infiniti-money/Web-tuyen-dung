-- EXPLAIN ANALYZE trên PostgreSQL fixture 100.000 việc làm; chỉ dữ liệu tổng hợp.
-- Không kết nối Supabase và không chạy trên production.
set statement_timeout='30s';
set role anon;
\o qa-postgres-explain-browse.txt
EXPLAIN (ANALYZE, BUFFERS, SETTINGS, SUMMARY, FORMAT TEXT)
SELECT j.id,j.title,j.created_at,c.name
FROM public.jobs j
JOIN public.companies c ON c.id=j.company_id
WHERE j.status='published' AND c.status='approved'
ORDER BY j.created_at DESC,j.id ASC
LIMIT 12;
\o qa-postgres-explain-location.txt
EXPLAIN (ANALYZE, BUFFERS, SETTINGS, SUMMARY, FORMAT TEXT)
SELECT j.id,j.title,j.created_at,c.name
FROM public.jobs j
JOIN public.companies c ON c.id=j.company_id
WHERE j.status='published' AND c.status='approved'
  AND j.location='Hưng Yên' AND j.industry='Kho vận'
ORDER BY j.created_at DESC,j.id ASC
LIMIT 12;
\o
reset role;
reset statement_timeout;
