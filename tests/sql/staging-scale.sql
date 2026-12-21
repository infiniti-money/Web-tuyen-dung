-- Run AFTER 10,005 fixture backup and restore. 100,000 matching public jobs, not production.
insert into public.jobs(id,company_id,title,description,requirements,location,industry,salary_min,salary_max,status,created_at)
select gen_random_uuid(),'10000000-0000-4000-8000-000000000001','Nhân viên kiểm thử '||n,'','','Hưng Yên','Kho vận',10,15,'published',now()+n*interval '1 second' from generate_series(10006,100000) n;
analyze public.jobs;
set statement_timeout='30s';
set role anon;
\timing on
select (public.search_public_jobs_v2(p_keyword=>'nhan vien kiem thu',p_page=>8334)->>'total')::int as measured_scale_total;
do $scale$declare last_page jsonb; first_page jsonb;begin
 last_page=public.search_public_jobs_v2(p_keyword=>'nhan vien kiem thu',p_page=>8334);
 if (last_page->>'total')::int<>100000 or jsonb_array_length(last_page->'items')<>4 then raise exception '100k last page mismatch';end if;
 first_page=public.search_public_jobs_v2(p_keyword=>'nhan vien kiem thu',p_page=>1,p_salary=>'10to15');
 if (first_page->>'total')::int<>100000 or jsonb_array_length(first_page->'items')<>12 then raise exception '100k filtered page mismatch';end if;
 if exists(select 1 from jsonb_array_elements(first_page->'items') x where x?'search_text') then raise exception 'internal field exposed';end if;
end;$scale$;
\timing off
reset role;
reset statement_timeout;
