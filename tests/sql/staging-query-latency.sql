-- Đo độ trễ truy vấn bên trong PostgreSQL, loại thời gian khởi tạo tiến trình psql.
-- Chỉ chạy trên fixture tổng hợp 100.000 việc làm trong CI; không dùng production.
\set ON_ERROR_STOP on
set statement_timeout='180s';
set role anon;
create temporary table qa_query_latency (
  query_name text not null,
  elapsed_ms double precision not null
) on commit preserve rows;

do $benchmark$
declare
  started_at timestamptz;
  elapsed double precision;
  result jsonb;
  iteration integer;
begin
  -- Làm nóng cache trước khi ghi mẫu.
  for iteration in 1..3 loop
    perform public.search_public_jobs_v2(p_keyword=>'nhan vien kiem thu',p_page=>1);
    perform public.search_public_jobs_v2(
      p_keyword=>'nhan vien kiem thu',p_location=>'Hưng Yên',p_industry=>'Kho vận',p_page=>1
    );
  end loop;

  for iteration in 1..20 loop
    started_at := clock_timestamp();
    result := public.search_public_jobs_v2(p_keyword=>'nhan vien kiem thu',p_page=>1);
    elapsed := extract(epoch from clock_timestamp()-started_at)*1000;
    if (result->>'total')::integer <> 100000 or jsonb_array_length(result->'items') <> 12 then
      raise exception 'Kết quả truy vấn duyệt tin không đúng fixture 100.000';
    end if;
    insert into qa_query_latency values ('duyet_tin', elapsed);

    started_at := clock_timestamp();
    result := public.search_public_jobs_v2(
      p_keyword=>'nhan vien kiem thu',p_location=>'Hưng Yên',p_industry=>'Kho vận',p_page=>1
    );
    elapsed := extract(epoch from clock_timestamp()-started_at)*1000;
    if (result->>'total')::integer <> 100000 or jsonb_array_length(result->'items') <> 12 then
      raise exception 'Kết quả truy vấn lọc địa điểm/ngành nghề không đúng fixture 100.000';
    end if;
    insert into qa_query_latency values ('loc_nganh', elapsed);
  end loop;
end;
$benchmark$;

\o qa-postgres-query-latency.json
with summary as (
  select query_name,count(*) as samples,
    percentile_cont(0.50) within group (order by elapsed_ms) as p50_ms,
    percentile_cont(0.95) within group (order by elapsed_ms) as p95_ms,
    max(elapsed_ms) as max_ms
  from qa_query_latency group by query_name
)
select jsonb_pretty(jsonb_build_object(
  'dataset_rows',100000,
  'samples_per_query',20,
  'timing_scope','server-side function execution; excludes psql process startup',
  'queries',jsonb_object_agg(query_name,jsonb_build_object(
    'samples',samples,'p50_ms',round(p50_ms::numeric,2),
    'p95_ms',round(p95_ms::numeric,2),'max_ms',round(max_ms::numeric,2)
  ))
)) from summary;
\o
reset role;
reset statement_timeout;
